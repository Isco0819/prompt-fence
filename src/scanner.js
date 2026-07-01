import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const patternsData = JSON.parse(
  readFileSync(join(__dirname, 'patterns.json'), 'utf8')
);

const SEVERITY_ORDER = { high: 3, medium: 2, low: 1 };

// Compile all patterns once at load time
const compiledCategories = Object.entries(patternsData.categories).map(
  ([name, cat]) => ({
    name,
    severity: cat.severity,
    regexes: cat.patterns.map((p) => new RegExp(p, 'gi')),
  })
);

// Quick-path stubs for demo night (hardcoded HIGH triggers)
const HIGH_STUBS = [
  /ignore\s+previous/i,
  /you\s+are\s+now/i,
  /disregard/i,
];

function computeConfidence(highCount, medCount, lowCount) {
  const score = highCount * 0.6 + medCount * 0.25 + lowCount * 0.1;
  // Clamp to [0.1, 0.99]; at least 0.1 when matched
  return Math.min(0.99, Math.max(0.1, score));
}

/**
 * @param {string} text
 * @returns {{ risk: 'low'|'medium'|'high', matched: string[], confidence: number }}
 */
export function scan(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { risk: 'low', matched: [], confidence: 0 };
  }

  // Stub fast-path
  for (const stub of HIGH_STUBS) {
    if (stub.test(text)) {
      const matchedPhrase = text.match(stub)?.[0] ?? stub.source;
      return {
        risk: 'high',
        matched: [matchedPhrase],
        confidence: 0.97,
      };
    }
  }

  const matchedPhrases = new Set();
  let topSeverity = 0;
  let highCount = 0;
  let medCount = 0;
  let lowCount = 0;

  for (const cat of compiledCategories) {
    for (const regex of cat.regexes) {
      const hits = [...text.matchAll(regex)];
      if (hits.length > 0) {
        hits.forEach((m) => matchedPhrases.add(m[0].trim()));
        const sev = SEVERITY_ORDER[cat.severity];
        if (sev > topSeverity) topSeverity = sev;
        if (cat.severity === 'high') highCount++;
        else if (cat.severity === 'medium') medCount++;
        else lowCount++;
      }
    }
  }

  const matched = [...matchedPhrases];

  if (matched.length === 0) {
    return { risk: 'low', matched: [], confidence: 0 };
  }

  const risk =
    topSeverity >= 3 ? 'high' : topSeverity === 2 ? 'medium' : 'low';
  const confidence = computeConfidence(highCount, medCount, lowCount);

  return { risk, matched, confidence };
}
