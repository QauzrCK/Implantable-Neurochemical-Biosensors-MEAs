#!/usr/bin/env node
'use strict';

/**
 * paper/build_bib.js
 *
 * Loads PRIMARY_REFS (35 verified entries) from js/refs_export.js,
 * validates BibTeX syntax and key uniqueness, generates paper/references.bib,
 * and audits all \cite{...} keys in paper/main.tex.
 *
 * Exits 0 ONLY when:
 *   - All 35 PRIMARY_REFS entries are valid BibTeX with zero duplicate keys
 *   - paper/references.bib is generated cleanly
 *   - 100% of \cite{...} keys in paper/main.tex resolve to paper/references.bib
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '..');
const REFS_JS_PATH = path.join(ROOT_DIR, 'js', 'refs_export.js');
const BIB_OUT_PATH = path.join(__dirname, 'references.bib');
const TEX_PATH = path.join(__dirname, 'main.tex');

function loadPrimaryRefs(refsJsPath) {
  if (!fs.existsSync(refsJsPath)) {
    throw new Error(`Source file not found: ${refsJsPath}`);
  }
  const src = fs.readFileSync(refsJsPath, 'utf8');
  const sandbox = {};
  vm.runInNewContext(
    `${src}\n;this.__PRIMARY_REFS__ = PRIMARY_REFS;`,
    sandbox,
    { filename: refsJsPath }
  );
  if (!Array.isArray(sandbox.__PRIMARY_REFS__)) {
    throw new Error('PRIMARY_REFS is not an array in js/refs_export.js');
  }
  return sandbox.__PRIMARY_REFS__;
}

function checkBalancedBraces(text) {
  let depth = 0;
  let inEscaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inEscaped) {
      inEscaped = false;
      continue;
    }
    if (ch === '\\') {
      inEscaped = true;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function validateBibEntry(entry, index) {
  const errors = [];
  const raw = String(entry && entry.bibtex ? entry.bibtex : '').trim();
  if (!raw) {
    return { key: null, raw, errors: [`Entry #${index + 1} (id=${entry && entry.id}): missing bibtex field`] };
  }

  const headerMatch = raw.match(/^@([a-zA-Z]+)\s*\{\s*([A-Za-z0-9_.:-]+)\s*,/);
  if (!headerMatch) {
    errors.push(`Entry #${index + 1} (id=${entry.id}): invalid BibTeX header`);
    return { key: null, raw, errors };
  }

  const entryType = headerMatch[1].toLowerCase();
  const key = headerMatch[2];
  const allowedTypes = new Set([
    'article', 'inproceedings', 'proceedings', 'book', 'incollection',
    'inbook', 'phdthesis', 'mastersthesis', 'techreport', 'misc', 'unpublished'
  ]);
  if (!allowedTypes.has(entryType)) {
    errors.push(`Entry ${key}: unsupported BibTeX type @${entryType}`);
  }

  if (!raw.endsWith('}')) {
    errors.push(`Entry ${key}: does not end with closing brace '}'`);
  }

  if (!checkBalancedBraces(raw)) {
    errors.push(`Entry ${key}: unbalanced braces`);
  }

  const requiredFields = ['author', 'title', 'year'];
  for (const field of requiredFields) {
    const re = new RegExp(`\\b${field}\\s*=\\s*[\\{\\"]`, 'i');
    if (!re.test(raw)) {
      errors.push(`Entry ${key}: missing required field '${field}'`);
    }
  }

  return { key, raw, errors };
}

function stripLatexComments(texSource) {
  return texSource
    .split(/\r?\n/)
    .map(line => {
      let out = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
          break;
        }
        out += line[i];
      }
      return out;
    })
    .join('\n');
}

function extractTexCitations(texSource) {
  const cleaned = stripLatexComments(texSource);
  const citeRegex = /\\cite[a-zA-Z]*\s*(?:\[[^\]]*\]\s*)*\{([^}]*)\}/g;
  const allKeys = [];
  let match;
  while ((match = citeRegex.exec(cleaned)) !== null) {
    const rawGroup = match[1];
    const parts = rawGroup
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    for (const k of parts) {
      allKeys.push(k);
    }
  }
  return allKeys;
}

function main() {
  const refs = loadPrimaryRefs(REFS_JS_PATH);
  const errors = [];
  const seenKeys = new Set();
  const validEntries = [];

  if (refs.length !== 35) {
    errors.push(`Expected 35 PRIMARY_REFS entries, found ${refs.length}`);
  }

  refs.forEach((entry, idx) => {
    const { key, raw, errors: entryErrors } = validateBibEntry(entry, idx);
    if (entryErrors.length > 0) {
      errors.push(...entryErrors);
      return;
    }
    if (seenKeys.has(key)) {
      errors.push(`Duplicate BibTeX key detected: '${key}'`);
      return;
    }
    seenKeys.add(key);
    validEntries.push({ key, raw });
  });

  const header = [
    '% =============================================================================',
    '% references.bib — Auto-generated from js/refs_export.js (PRIMARY_REFS)',
    `% Entries: ${validEntries.length} verified primary literature citations`,
    '% Generator: node paper/build_bib.js',
    '% =============================================================================',
    ''
  ].join('\n');

  const bibContent = header + validEntries.map(e => e.raw).join('\n\n') + '\n';
  fs.writeFileSync(BIB_OUT_PATH, bibContent, 'utf8');

  let totalCiteOccurrences = 0;
  let uniqueCitedKeys = new Set();
  const brokenKeys = [];

  if (!fs.existsSync(TEX_PATH)) {
    errors.push(`Manuscript file not found: ${TEX_PATH}`);
  } else {
    const texSource = fs.readFileSync(TEX_PATH, 'utf8');
    const citedList = extractTexCitations(texSource);
    totalCiteOccurrences = citedList.length;
    uniqueCitedKeys = new Set(citedList);

    if (totalCiteOccurrences === 0) {
      errors.push('paper/main.tex contains zero \\cite{...} commands');
    }

    for (const k of uniqueCitedKeys) {
      if (!seenKeys.has(k)) {
        brokenKeys.push(k);
      }
    }
    if (brokenKeys.length > 0) {
      errors.push(`Unresolved \\cite{} keys in paper/main.tex (${brokenKeys.length}): ${brokenKeys.join(', ')}`);
    }
  }

  const uncitedKeys = [...seenKeys].filter(k => !uniqueCitedKeys.has(k));

  console.log('=== NeuroStat / IEEE TBioCAS BibTeX Builder & Citation Auditor ===');
  console.log(`Source registry  : ${path.relative(ROOT_DIR, REFS_JS_PATH)}`);
  console.log(`Generated BibTeX : ${path.relative(ROOT_DIR, BIB_OUT_PATH)}`);
  console.log(`Valid BibTeX     : ${validEntries.length}/${refs.length} entries (0 duplicates)`);
  console.log(`Manuscript file  : ${path.relative(ROOT_DIR, TEX_PATH)}`);
  console.log(`Citations found  : ${totalCiteOccurrences} total occurrences, ${uniqueCitedKeys.size}/${seenKeys.size} unique keys cited`);
  console.log(`Broken \\cite{}   : ${brokenKeys.length}`);
  if (uncitedKeys.length > 0) {
    console.log(`Uncited keys     : ${uncitedKeys.join(', ')}`);
  }

  if (errors.length > 0) {
    console.error('\nVALIDATION FAILED:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('\nPASS: 35/35 valid BibTeX entries and 0 broken \\cite{} keys.');
  process.exit(0);
}

main();
