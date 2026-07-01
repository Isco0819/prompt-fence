#!/usr/bin/env node
import { readFileSync } from 'fs';
import { scan } from './scanner.js';

const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

function color(c, text) {
  return process.stdout.isTTY ? `${COLORS[c]}${text}${COLORS.reset}` : text;
}

function riskColor(risk) {
  if (risk === 'high') return color('red', risk.toUpperCase());
  if (risk === 'medium') return color('yellow', risk.toUpperCase());
  return color('green', risk.toUpperCase());
}

function printReport(result, source) {
  console.log('');
  console.log(color('bold', `PromptFence Scan Report`));
  if (source) console.log(color('gray', `Source: ${source}`));
  console.log(`Risk:       ${riskColor(result.risk)}`);
  console.log(`Confidence: ${color('cyan', (result.confidence * 100).toFixed(0) + '%')}`);
  if (result.matched.length > 0) {
    console.log(`Matched:`);
    result.matched.forEach((m) => console.log(`  ${color('gray', '»')} ${m}`));
  } else {
    console.log(color('green', 'No suspicious patterns detected.'));
  }
  console.log('');
}

function usage() {
  console.error(`
Usage:
  npx prompt-fence scan '<text>'        Scan inline text
  npx prompt-fence check --file <path>  Scan file (exit 0=clean, 1=threat)
`);
  process.exit(2);
}

const [, , command, ...rest] = process.argv;

if (command === 'scan') {
  const text = rest.join(' ');
  if (!text) {
    console.error('Error: provide text to scan.');
    usage();
  }
  const result = scan(text);
  printReport(result);
  process.exit(0);
}

if (command === 'check') {
  const fileFlag = rest.indexOf('--file');
  if (fileFlag === -1 || !rest[fileFlag + 1]) {
    console.error('Error: --file <path> required.');
    usage();
  }
  const filePath = rest[fileFlag + 1];
  let text;
  try {
    text = readFileSync(filePath, 'utf8');
  } catch {
    console.error(`Error: cannot read file "${filePath}"`);
    process.exit(2);
  }
  const result = scan(text);
  printReport(result, filePath);
  // CI exit codes: 0 = clean or low, 1 = medium or high
  process.exit(result.risk === 'low' ? 0 : 1);
}

usage();
