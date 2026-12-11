#!/usr/bin/env node
// Dev-only tool, not part of the shipped game - never called from index.html,
// never runs on a phone. A general "mad lib" form filler over a local Ollama
// model: give it a spec (which fields to fill, in what order, with what
// prompt template) and a list of entities, and it fills each unlocked field
// per entity, validating and deduping as it goes. Same shape as the
// world/area/room generator in klein-bottle (src/core/generator.py +
// assistant.py's fill_field/fill_form), just a plain Node script instead of
// Python/Tkinter/SQLite, and generalized instead of hardcoded to one kind.
//
// Usage:
//   node tools/ollama-form-filler.js <spec.json> [--out=tools/output/filled-form.json] [--host=http://localhost:11434]
//
// Spec file shape:
// {
//   "model": "qwen2.5:7b",                 // default model for every field
//   "entities": [                           // the things being filled in
//     { "id": "area-1", "kind": "area", "name": "", "shortDesc": "", "...": "any pre-set fields" }
//   ],
//   "fields": [                             // filled in this order, left to right across all entities
//     {
//       "field": "name",                    // property name written onto the entity
//       "prompt": "Invent a short street name for a {kind} called nothing yet. Reply with just the name.",
//       "maxWords": 3,                      // reject anything longer (after cleanup)
//       "validate": "^[A-Za-z][A-Za-z '-]{1,24}$", // optional regex the cleaned value must match
//       "unique": true,                     // optional: reject duplicates across entities (case-insensitive)
//       "pickFrom": null,                   // optional: array of options; model must pick one verbatim
//       "model": null,                      // optional: override the spec-level model for this field
//       "maxAttempts": 5                    // optional: retries per entity before giving up
//     }
//   ]
// }
//
// Prompt templates may reference {id}, {kind}, and any already-filled field
// on that entity (e.g. {name}, {shortDesc}) - unknown placeholders are left
// intact rather than throwing, same as klein-bottle's _safe_format.

const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = { specPath: null, out: null, host: 'http://localhost:11434' };
  for (const a of argv) {
    const m = a.match(/^--(\w+)=(.+)$/);
    if (m) {
      if (m[1] === 'out') args.out = m[2];
      else if (m[1] === 'host') args.host = m[2];
      continue;
    }
    if (!args.specPath) args.specPath = a;
  }
  return args;
}

function safeFormat(template, values) {
  return template.replace(/\{(\w+)\}/g, function (match, key) {
    return Object.prototype.hasOwnProperty.call(values, key) && values[key] != null
      ? String(values[key])
      : match;
  });
}

function cleanLine(raw) {
  return String(raw || '')
    .split('\n')[0] // only ever take the first line - models love adding a second "explanation" line
    .replace(/^[\s\-*\d.)]+/, '')
    .replace(/["'`]/g, '')
    .trim();
}

function wordCount(s) {
  return s.split(/\s+/).filter(Boolean).length;
}

async function callOllama(host, model, prompt) {
  const res = await fetch(host + '/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: model, prompt: prompt, stream: false })
  });
  if (!res.ok) throw new Error('Ollama request failed: ' + res.status + ' ' + res.statusText);
  const data = await res.json();
  return String(data.response || '');
}

async function fillField(host, fieldSpec, defaultModel, entity, usedValues) {
  const model = fieldSpec.model || defaultModel;
  const maxAttempts = fieldSpec.maxAttempts || 5;
  const validateRe = fieldSpec.validate ? new RegExp(fieldSpec.validate) : null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let prompt = safeFormat(fieldSpec.prompt, entity);
    if (fieldSpec.pickFrom) {
      prompt += '\nPick exactly one of these, reply with just that exact text: ' + fieldSpec.pickFrom.join(', ');
    }
    if (fieldSpec.unique && usedValues.size > 0) {
      prompt += '\nDo not reuse any of these: ' + Array.from(usedValues).slice(-60).join(', ') + '.';
    }

    let raw;
    try {
      raw = await callOllama(host, model, prompt);
    } catch (err) {
      console.error('  [' + entity.id + '.' + fieldSpec.field + '] attempt ' + attempt + ' failed: ' + err.message);
      continue;
    }

    const cleaned = cleanLine(raw);
    if (!cleaned) continue;
    if (fieldSpec.maxWords && wordCount(cleaned) > fieldSpec.maxWords) continue;
    if (validateRe && !validateRe.test(cleaned)) continue;
    if (fieldSpec.pickFrom && !fieldSpec.pickFrom.some(function (o) { return o.toLowerCase() === cleaned.toLowerCase(); })) continue;
    if (fieldSpec.unique && usedValues.has(cleaned.toLowerCase())) continue;

    if (fieldSpec.unique) usedValues.add(cleaned.toLowerCase());
    return cleaned;
  }
  return null;
}

async function fillForm(host, spec) {
  const usedByField = {};
  for (const fieldSpec of spec.fields) {
    usedByField[fieldSpec.field] = new Set();
  }

  for (const entity of spec.entities) {
    for (const fieldSpec of spec.fields) {
      if (fieldSpec.skipIfSet && entity[fieldSpec.field]) continue;
      process.stdout.write('Filling ' + entity.id + '.' + fieldSpec.field + '... ');
      const value = await fillField(host, fieldSpec, spec.model, entity, usedByField[fieldSpec.field]);
      entity[fieldSpec.field] = value;
      console.log(value === null ? 'FAILED (left null)' : JSON.stringify(value));
    }
  }
  return spec.entities;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.specPath) {
    console.error('Usage: node tools/ollama-form-filler.js <spec.json> [--out=path] [--host=url]');
    process.exit(1);
  }
  const spec = JSON.parse(fs.readFileSync(args.specPath, 'utf8'));
  if (!spec.model) spec.model = 'qwen2.5:7b';

  console.log('Filling ' + spec.entities.length + ' entities x ' + spec.fields.length + ' fields with ' + spec.model + '...\n');
  const filled = await fillForm(args.host, spec);

  const outPath = args.out || path.join(__dirname, 'output', 'filled-form.json');
  const outDir = path.dirname(outPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(filled, null, 2) + '\n');

  console.log('\nWrote filled entities to ' + outPath);
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
