/**
 * ============================================================================
 * NeuroStat-USB v1.0 — Deterministic 100 kHz USB FSCV Potentiostat Firmware
 * ============================================================================
 * MCU:       ESP32-S3-WROOM-1-N8R2 (240 MHz Dual-Core, Native USB-CDC)
 * DAC:       TI DAC8563SDSCR (Dual 16-bit SPI, VREFIN = 4.096V, Gain = 1)
 *            - Ch-A: Precision FSCV Waveform (62.500 uV/LSB, exact integer step)
 *            - Ch-B: Hardware Analog Background Subtraction (ABS via 2.00 MOhm)
 * TIA Mux:   TI TMUX1104DGSR (100 kOhm / 1.00 MOhm / 4.02 MOhm / 10.0 MOhm)
 * ADC:       TI ADS8860IDGSR (16-bit 1 MSPS True-SAR SPI, VREF = 4.096V)
 * Host UI:   Chrome / Edge WebSerial Studio (index.html#module-8, 921600 baud)
 *
 * SAFETY NOTICE: Benchtop in-vitro / dummy-cell research instrument ONLY.
 * ============================================================================
 */

#include <Arduino.h>
#include <SPI.h>
#include <WiFi.h>
#include <math.h>

// ---- Pin Assignments (Matches hardware/kicad_netlist_pinout.md) ----
static constexpr int PIN_SPI_SCLK   = 12;
static constexpr int PIN_SPI_MOSI   = 11;
static constexpr int PIN_SPI_MISO   = 13;
static constexpr int PIN_DAC_SYNC_N = 10;
static constexpr int PIN_ADC_CONVST = 14;
static constexpr int PIN_TIA_SEL_A0 = 4;
static constexpr int PIN_TIA_SEL_A1 = 5;
static constexpr int PIN_CELL_EN    = 6;

// ---- Ratiometric Analog Constants (REF5040 = 4.096000 V) ----
static constexpr float    VREF_VOLTS    = 4.096f;
static constexpr float    VGND_VOLTS    = 2.048f;
static constexpr uint16_t CODE_VGND     = 32768; // Exact 2.0480 V (E_cell = 0.000 V)
static constexpr uint16_t CODE_HOLD_M04 = 39168; // Exact 2.4480 V (E_cell = -0.400 V)
static constexpr uint16_t CODE_PEAK_P13 = 11968; // Exact 0.7480 V (E_cell = +1.300 V)
static constexpr float    R_ABS_OHMS    = 2.00e6f;

static constexpr float TIA_RF_OHMS[4] = {
  100.0e3f,   // GAIN 0: +-20.48 uA (Macro SPCE)
  1.00e6f,    // GAIN 1: +-2,048 nA (Wide CFME)
  4.02e6f,    // GAIN 2: +-509.5 nA (Sweet-Spot 7 um CFME @ 400 V/s)
  10.0e6f     // GAIN 3: +-204.8 nA (Low-Noise / Hardware ABS)
};

// ---- Timing & Buffer Sizing (100 kHz ISR = 10.0 us tick, 10 Hz rep = 10,000 ticks) ----
static constexpr uint32_t ISR_HZ          = 100000;
static constexpr uint32_t REP_TICKS       = 10000; // 100.0 ms (10.0 Hz FSCV)
static constexpr uint16_t MAX_SWEEP_TICKS = 3400;  // Max for 100 V/s (34.0 ms)
static constexpr uint16_t STREAM_POINTS   = 170;   // Downsampled 170 pts/frame (~20 mV resolution)

// ---- Runtime Configuration & Ping-Pong Acquisition Buffers ----
volatile bool     g_streaming     = false;
volatile bool     g_simMode       = true;  // Defaults to SIM so bare DevKit works immediately!
volatile bool     g_absEnabled    = false;
volatile uint8_t  g_gainIdx       = 2;     // Default GAIN 2 (4.02 MOhm)
volatile uint16_t g_scanRateVs    = 400;   // 100, 200, or 400 V/s
volatile uint16_t g_halfTicks     = 425;   // 425 up + 425 down = 850 ticks @ 400 V/s
volatile uint16_t g_stepLsb       = 64;    // Exact 64 LSB/tick @ 400 V/s
volatile uint32_t g_tickInPeriod  = 0;
volatile uint32_t g_sweepCounter  = 0;
volatile uint8_t  g_writeBank     = 0;
volatile bool     g_frameReady    = false;

uint16_t g_adcPingPong[2][MAX_SWEEP_TICKS];
uint16_t g_dacAbsLut[MAX_SWEEP_TICKS];     // Precomputed Ch-B ABS DAC codes

// ---- Virtual Cell State (Used when g_simMode == true) ----
volatile float g_simCdlNf     = 1.0f;
volatile float g_simBolusDaNm = 0.0f;
volatile float g_simBasalDaNm = 50.0f;

SPIClass g_fspi(FSPI);
hw_timer_t* g_timer = nullptr;
String g_cmdLine;

// ---- Low-Level Fast DAC8563 24-Bit Write ----
static inline void IRAM_ATTR dac8563WriteFast(uint8_t cmd, uint16_t data) {
  GPIO.out_w1tc = (1UL << PIN_DAC_SYNC_N);
  g_fspi.transfer(cmd);
  g_fspi.transfer(static_cast<uint8_t>(data >> 8));
  g_fspi.transfer(static_cast<uint8_t>(data & 0xFF));
  GPIO.out_w1ts = (1UL << PIN_DAC_SYNC_N);
}

// ---- Low-Level Fast ADS8860 16-Bit Conversion & Read ----
static inline uint16_t IRAM_ATTR ads8860SampleFast() {
  // Rising edge on CONVST starts 710 ns SAR conversion (3-wire mode)
  GPIO.out_w1ts = (1UL << PIN_ADC_CONVST);
  // ~750 ns delay @ 240 MHz (~180 CPU cycles)
  for (volatile int d = 0; d < 42; ++d) { __asm__ __volatile__("nop"); }
  GPIO.out_w1tc = (1UL << PIN_ADC_CONVST);
  return g_fspi.transfer16(0x0000);
}

// ---- Hardware Multiplexer Gain Switch ----
void applyHardwareGain(uint8_t idx) {
  idx = idx & 0x03;
  g_gainIdx = idx;
  digitalWrite(PIN_TIA_SEL_A0, (idx & 0x01) ? HIGH : LOW);
  digitalWrite(PIN_TIA_SEL_A1, (idx & 0x02) ? HIGH : LOW);
}

// ---- Configure Scan Rate (Exact Ratiometric Integer Steps!) ----
void applyScanRate(uint16_t rateVs) {
  uint16_t cleanRate = 400;
  uint16_t halfTicks = 425;
  uint16_t stepLsb   = 64;
  if (rateVs <= 120) {
    cleanRate = 100; halfTicks = 1700; stepLsb = 16;
  } else if (rateVs <= 260) {
    cleanRate = 200; halfTicks = 850;  stepLsb = 32;
  }
  noInterrupts();
  g_scanRateVs   = cleanRate;
  g_halfTicks    = halfTicks;
  g_stepLsb      = stepLsb;
  g_tickInPeriod = 0;
  interrupts();
}

// ---- Deterministic 100.000 kHz Hardware Timer Interrupt ----
void IRAM_ATTR onFscvTick() {
  if (!g_streaming) return;

  const uint32_t tick      = g_tickInPeriod;
  const uint16_t halfTicks = g_halfTicks;
  const uint16_t fullTicks = halfTicks * 2;

  if (tick < fullTicks) {
    // 1. Compute exact ratiometric DAC-A code
    uint16_t codeA;
    if (tick <= halfTicks) {
      codeA = CODE_HOLD_M04 - static_cast<uint16_t>(tick * g_stepLsb);
    } else {
      codeA = CODE_PEAK_P13 + static_cast<uint16_t>((tick - halfTicks) * g_stepLsb);
    }

    if (!g_simMode) {
      // Write DAC-A (0x18 = Write DAC-A & Update)
      dac8563WriteFast(0x18, codeA);
      // Optional Hardware Analog Background Subtraction on DAC-B (0x19)
      if (g_absEnabled) {
        dac8563WriteFast(0x19, g_dacAbsLut[tick]);
      }
      // 2x oversampled ADS8860 acquisition
      const uint32_t s0 = ads8860SampleFast();
      const uint32_t s1 = ads8860SampleFast();
      g_adcPingPong[g_writeBank][tick] = static_cast<uint16_t>((s0 + s1) >> 1);
    } else {
      // Virtual Dummy-Cell + Dopamine Loopback Engine (exact physics in integer/float fast math)
      const bool anodic = (tick < halfTicks);
      const float frac = anodic
        ? (static_cast<float>(tick) / static_cast<float>(halfTicks))
        : (static_cast<float>(tick - halfTicks) / static_cast<float>(halfTicks));
      const float eCell = anodic ? (-0.40f + 1.70f * frac) : (1.30f - 1.70f * frac);

      const float ibgNomNa = g_simCdlNf * static_cast<float>(g_scanRateVs);
      const float rcTurn = anodic
        ? (1.0f - expf(-(eCell + 0.40f) / 0.065f))
        : -(1.0f - expf(-(1.30f - eCell) / 0.065f));
      const float iBgNa = ibgNomNa * rcTurn * (1.0f + 0.10f * (eCell + 0.40f));

      const float totalDaNm = g_simBasalDaNm + g_simBolusDaNm;
      const float peakOxNa = 13.0f * (totalDaNm / 1000.0f) * sqrtf(static_cast<float>(g_scanRateVs) / 400.0f);
      float iRedoxNa = 0.0f;
      if (anodic) {
        const float d = (eCell - 0.60f) / 0.16f;
        iRedoxNa = peakOxNa * expf(-d * d);
      } else {
        const float d = (eCell - (-0.20f)) / 0.18f;
        iRedoxNa = -0.62f * peakOxNa * expf(-d * d);
      }

      // Pseudo-Gaussian LCG thermal noise (~25 pArms)
      static uint32_t rng = 0x12345678u;
      rng = rng * 1664525u + 1013904223u;
      const float noiseNa = (static_cast<int32_t>(rng >> 16) - 32768) * (0.0000018f);

      const float iAbsNa = g_absEnabled ? (anodic ? 0.94f * ibgNomNa : -0.94f * ibgNomNa) : 0.0f;
      const float rf = TIA_RF_OHMS[g_gainIdx];
      float vTia = VGND_VOLTS + (iBgNa + iRedoxNa - iAbsNa + noiseNa) * 1.0e-9f * rf;
      if (vTia < 0.0f) vTia = 0.0f;
      if (vTia > VREF_VOLTS) vTia = VREF_VOLTS;

      g_adcPingPong[g_writeBank][tick] = static_cast<uint16_t>((vTia / VREF_VOLTS) * 65535.0f);
    }

    // End of active sweep: return WE to -0.400 V holding & swap ping-pong bank
    if (tick + 1 == fullTicks) {
      if (!g_simMode) {
        dac8563WriteFast(0x18, CODE_HOLD_M04);
        if (g_absEnabled) dac8563WriteFast(0x19, CODE_VGND);
      }
      g_writeBank = g_writeBank ^ 1;
      g_sweepCounter++;
      g_frameReady = true;
    }
  }

  g_tickInPeriod = (tick + 1 >= REP_TICKS) ? 0 : (tick + 1);
}

// ---- Latch Current Sweep into DAC-B Analog Background Subtraction LUT ----
void latchAnalogBackgroundLut() {
  const uint8_t readBank = g_writeBank ^ 1;
  const uint16_t fullTicks = g_halfTicks * 2;
  const float rf = TIA_RF_OHMS[g_gainIdx];
  for (uint16_t k = 0; k < fullTicks; ++k) {
    const float vAdc = (static_cast<float>(g_adcPingPong[readBank][k]) / 65535.0f) * VREF_VOLTS;
    const float iMeasAmp = (vAdc - VGND_VOLTS) / rf;
    // Inject 95% of measured background through R_ABS = 2.00 MOhm so 10 MOhm TIA stays unclipped
    float vAbs = VGND_VOLTS + (0.95f * iMeasAmp * R_ABS_OHMS);
    if (vAbs < 0.05f) vAbs = 0.05f;
    if (vAbs > VREF_VOLTS - 0.05f) vAbs = VREF_VOLTS - 0.05f;
    g_dacAbsLut[k] = static_cast<uint16_t>((vAbs / VREF_VOLTS) * 65535.0f);
  }
}

// ---- Soft Slew-Rate Power-On Ramp (0.00V -> -0.40V over 50 ms) ----
void initDac8563Safe() {
  dac8563WriteFast(0x28, 0x0001); // Full software reset
  delay(2);
  dac8563WriteFast(0x38, 0x0000); // Disable internal 2.5V ref -> use external 4.096V REF5040
  dac8563WriteFast(0x02, 0x0003); // Gain = 1 on both Ch-A & Ch-B (0 .. 4.096V ratiometric)
  dac8563WriteFast(0x30, 0x0003); // Enable /LDAC software transparent mode
  dac8563WriteFast(0x19, CODE_VGND);
  for (uint16_t c = CODE_VGND; c <= CODE_HOLD_M04; c += 128) {
    dac8563WriteFast(0x18, c);
    delayMicroseconds(750);
  }
  dac8563WriteFast(0x18, CODE_HOLD_M04);
}

// ---- Parse Host Commands from Chrome/Edge WebSerial ----
void handleSerialCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  if (cmd.length() == 0) return;

  if (cmd == "START") {
    g_streaming = true;
    Serial.println("{\"ack\":\"START\",\"status\":\"streaming\"}");
  } else if (cmd == "STOP") {
    g_streaming = false;
    if (!g_simMode) {
      dac8563WriteFast(0x18, CODE_HOLD_M04);
      dac8563WriteFast(0x19, CODE_VGND);
    }
    Serial.println("{\"ack\":\"STOP\",\"status\":\"idle\"}");
  } else if (cmd == "MODE HW") {
    g_simMode = false;
    Serial.println("{\"ack\":\"MODE\",\"mode\":\"HW\"}");
  } else if (cmd == "MODE SIM") {
    g_simMode = true;
    Serial.println("{\"ack\":\"MODE\",\"mode\":\"SIM\"}");
  } else if (cmd.startsWith("GAIN ")) {
    uint8_t idx = static_cast<uint8_t>(cmd.substring(5).toInt());
    applyHardwareGain(idx);
    Serial.printf("{\"ack\":\"GAIN\",\"gain\":%u,\"rf_ohm\":%.0f}\n", g_gainIdx, TIA_RF_OHMS[g_gainIdx]);
  } else if (cmd.startsWith("RATE ")) {
    uint16_t r = static_cast<uint16_t>(cmd.substring(5).toInt());
    applyScanRate(r);
    Serial.printf("{\"ack\":\"RATE\",\"rate\":%u}\n", g_scanRateVs);
  } else if (cmd == "ABS ON") {
    latchAnalogBackgroundLut();
    g_absEnabled = true;
    Serial.println("{\"ack\":\"ABS\",\"abs\":true}");
  } else if (cmd == "ABS OFF") {
    g_absEnabled = false;
    if (!g_simMode) dac8563WriteFast(0x19, CODE_VGND);
    Serial.println("{\"ack\":\"ABS\",\"abs\":false}");
  } else if (cmd.startsWith("BOLUS ")) {
    g_simBolusDaNm += cmd.substring(6).toFloat();
    Serial.printf("{\"ack\":\"BOLUS\",\"bolus_nM\":%.1f}\n", g_simBolusDaNm);
  } else if (cmd == "PING" || cmd == "STATUS") {
    Serial.printf("{\"device\":\"NeuroStat-USB-v1.0\",\"mode\":\"%s\",\"streaming\":%s,\"rate\":%u,\"gain\":%u,\"abs\":%s}\n",
      g_simMode ? "SIM" : "HW",
      g_streaming ? "true" : "false",
      g_scanRateVs,
      g_gainIdx,
      g_absEnabled ? "true" : "false");
  }
}

void setup() {
  // 1. Kill RF radios immediately for picovolt/picoamp analog silence
  WiFi.mode(WIFI_OFF);
  btStop();

  Serial.begin(921600);

  pinMode(PIN_DAC_SYNC_N, OUTPUT); digitalWrite(PIN_DAC_SYNC_N, HIGH);
  pinMode(PIN_ADC_CONVST, OUTPUT); digitalWrite(PIN_ADC_CONVST, LOW);
  pinMode(PIN_TIA_SEL_A0, OUTPUT);
  pinMode(PIN_TIA_SEL_A1, OUTPUT);
  pinMode(PIN_CELL_EN,    OUTPUT); digitalWrite(PIN_CELL_EN, HIGH);

  for (uint16_t k = 0; k < MAX_SWEEP_TICKS; ++k) g_dacAbsLut[k] = CODE_VGND;

  applyHardwareGain(2);
  applyScanRate(400);

  g_fspi.begin(PIN_SPI_SCLK, PIN_SPI_MISO, PIN_SPI_MOSI, -1);
  g_fspi.beginTransaction(SPISettings(40000000, MSBFIRST, SPI_MODE1));
  initDac8563Safe();

  // 2. Start deterministic 100.000 kHz Hardware Timer (80 MHz APB / 80 = 1 MHz -> alarm at 10 ticks)
  g_timer = timerBegin(0, 80, true);
  timerAttachInterrupt(g_timer, &onFscvTick, true);
  timerAlarmWrite(g_timer, 10, true);
  timerAlarmEnable(g_timer);
}

void loop() {
  // 1. Non-blocking WebSerial command parser
  while (Serial.available() > 0) {
    char ch = static_cast<char>(Serial.read());
    if (ch == '\n' || ch == '\r') {
      if (g_cmdLine.length() > 0) {
        handleSerialCommand(g_cmdLine);
        g_cmdLine = "";
      }
    } else if (g_cmdLine.length() < 96) {
      g_cmdLine += ch;
    }
  }

  // 2. Stream completed 10 Hz FSCV frame as compact JSON line to WebSerial Dashboard
  if (g_frameReady) {
    g_frameReady = false;

    // Physiological exponential reuptake decay in SIM mode (~2.2 s tau at 10 Hz)
    if (g_simMode && g_simBolusDaNm > 0.05f) {
      g_simBolusDaNm *= 0.955f;
    }

    const uint8_t  readBank  = g_writeBank ^ 1;
    const uint16_t fullTicks = g_halfTicks * 2;
    const uint16_t stride    = fullTicks / STREAM_POINTS; // e.g., 850 / 170 = 5 ticks (50 us)
    const float    rf        = TIA_RF_OHMS[g_gainIdx];

    uint16_t peakAdcDev = 0;
    String line;
    line.reserve(1800);
    line += "{\"seq\":";
    line += String(g_sweepCounter);
    line += ",\"mode\":\"";
    line += (g_simMode ? "SIM" : "HW");
    line += "\",\"rate\":";
    line += String(g_scanRateVs);
    line += ",\"gain\":";
    line += String(g_gainIdx);
    line += ",\"abs\":";
    line += (g_absEnabled ? "1" : "0");
    line += ",\"i\":[";

    for (uint16_t p = 0; p < STREAM_POINTS; ++p) {
      // Boxcar-average `stride` contiguous samples for additional +3.5 dB anti-alias SNR!
      uint32_t acc = 0;
      const uint16_t base = p * stride;
      for (uint16_t s = 0; s < stride; ++s) {
        const uint16_t code = g_adcPingPong[readBank][base + s];
        const uint16_t dev  = (code >= CODE_VGND) ? (code - CODE_VGND) : (CODE_VGND - code);
        if (dev > peakAdcDev) peakAdcDev = dev;
        acc += code;
      }
      const float vAvg = (static_cast<float>(acc) / static_cast<float>(stride) / 65535.0f) * VREF_VOLTS;
      const float iNa  = ((vAvg - VGND_VOLTS) / rf) * 1.0e9f;
      if (p > 0) line += ',';
      line += String(iNa, 2);
    }

    const float fsPct = (static_cast<float>(peakAdcDev) / 32768.0f) * 100.0f;
    line += "],\"fs\":";
    line += String(fsPct, 1);
    line += "}\n";

    Serial.print(line);
  }
}
