#!/usr/bin/env node
// Dev-only tool, not part of the shipped game. Builds a big, deduped list
// of dog names for CONFIG.dogNamePool by repeatedly asking a local Ollama
// model for a batch of names and keeping only the ones not already seen.
//
// Usage:
//   node tools/gen-dog-names.js <count> [--model=qwen2.5:7b] [--batch=40] [--host=http://localhost:11434]
//
// Prints the final list as a ready-to-paste JS array and writes it to
// tools/output/dog-names.json.

const fs = require('fs');
const path = require('path');

// Names already shipped in index.html's CONFIG.dogNamePool - excluded so
// the tool only ever adds genuinely new names.
const EXISTING_NAMES = [
  'Barnaby', 'Mochi', 'Pixel', 'Biscuit', 'Roo', 'Winston', 'Pip', 'Duke',
  'Churro', 'Freya', 'Oslo', 'Clover', 'Waffles', 'Pepper', 'Milo', 'Sunny',
  'Otis', 'Hazel', 'Toby', 'Maple', 'Ziggy', 'Louie', 'Poppy', 'Hank'
];

function parseArgs(argv) {
  const args = { count: 150, model: 'qwen2.5:7b', batch: 40, host: 'http://localhost:11434', maxAttempts: 20 };
  for (const a of argv) {
    if (/^\d+$/.test(a)) { args.count = parseInt(a, 10); continue; }
    const m = a.match(/^--(\w+)=(.+)$/);
    if (m) {
      const key = m[1];
      const val = m[2];
      if (key === 'model') args.model = val;
      else if (key === 'batch') args.batch = parseInt(val, 10);
      else if (key === 'host') args.host = val;
      else if (key === 'maxAttempts') args.maxAttempts = parseInt(val, 10);
    }
  }
  return args;
}

function cleanLine(line) {
  return line
    .replace(/^[\s\-*\d.)]+/, '') // strip leading bullets/numbering
    .replace(/["'`]/g, '')
    .replace(/\s*[-:].*$/, '') // drop any trailing "- note" the model adds anyway
    .trim();
}

// Real dog names are short. Capping length at 10 rejects the compound
// mutations a model falls back on once it runs out of fresh ideas
// (e.g. "Hazelwoodside", "Jacksonvillewoodside") while keeping every
// genuine short name.
function isValidName(name) {
  return /^[A-Za-z][A-Za-z '-]{1,9}$/.test(name);
}

function titleCase(name) {
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
}

async function requestBatch(host, model, batchSize, alreadyHave) {
  const avoidList = Array.from(alreadyHave).slice(-120).join(', '); // keep the prompt from growing unbounded
  const prompt =
    'List ' + batchSize + ' distinct, cozy/charming first names suitable for pet dogs in a small-town ' +
    'pet-waste-removal business game (friendly neighborhood pets, not edgy or cartoonish). Mix of classic ' +
    'dog names, food-themed names, human-style names used for pets, and a few playful/whimsical ones. ' +
    'Do not repeat any of these already-used names: ' + avoidList + '. ' +
    'No numbering, no explanations, no categories - just the names, one per line, nothing else.';

  const res = await fetch(host + '/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: model, prompt: prompt, stream: false })
  });
  if (!res.ok) {
    throw new Error('Ollama request failed: ' + res.status + ' ' + res.statusText);
  }
  const data = await res.json();
  return String(data.response || '').split('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const seen = new Set(EXISTING_NAMES.map(function (n) { return n.toLowerCase(); }));
  const result = [];

  console.log('Generating ' + args.count + ' new dog names with ' + args.model + ' (batches of ' + args.batch + ')...');

  let attempts = 0;
  while (result.length < args.count && attempts < args.maxAttempts) {
    attempts += 1;
    const stillNeeded = args.count - result.length;
    const batchSize = Math.min(args.batch, stillNeeded + 10); // ask for a few extra to absorb dupes/rejects
    let lines;
    try {
      lines = await requestBatch(args.host, args.model, batchSize, seen);
    } catch (err) {
      console.error('Attempt ' + attempts + ' failed: ' + err.message);
      continue;
    }

    let addedThisRound = 0;
    for (const rawLine of lines) {
      if (result.length >= args.count) break;
      const cleaned = cleanLine(rawLine);
      if (!cleaned || !isValidName(cleaned)) continue;
      const normalized = titleCase(cleaned);
      const key = normalized.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(normalized);
      addedThisRound += 1;
    }
    console.log('  attempt ' + attempts + ': +' + addedThisRound + ' new (total ' + result.length + '/' + args.count + ')');
  }

  if (result.length < args.count) {
    console.warn('Stopped after ' + attempts + ' attempts with only ' + result.length + '/' + args.count + ' names - the model may be running out of fresh ideas. Raise --maxAttempts or lower the target count.');
  }

  const outDir = path.join(__dirname, 'output');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'dog-names.json');
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');

  console.log('\nWrote ' + result.length + ' names to ' + outPath);
  console.log('\nReady-to-paste array (new names only - append to CONFIG.dogNamePool):\n');
  console.log(JSON.stringify(result));
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
