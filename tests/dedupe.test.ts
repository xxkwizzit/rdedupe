import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText, tokenize, shingles, jaccard } from '../src/normalize.ts';
import { bucketResponses, parseBucketSize } from '../src/dedupe.ts';
import { parseJsonl } from '../src/cli.ts';
import type { ResponseRecord } from '../src/dedupe.ts';

test('normalize strips punctuation and case', () => {
  assert.equal(normalizeText('Hello, WORLD!'), 'hello world');
});

test('normalize removes diacritics', () => {
  assert.equal(normalizeText('Café déjà vu'), 'cafe deja vu');
});

test('tokenize handles empty input', () => {
  assert.deepEqual(tokenize('   '), []);
});

test('shingles keeps short text intact', () => {
  const set = shingles(['a', 'b'], 3);
  assert.deepEqual([...set], ['a b']);
});

test('shingles builds overlapping windows', () => {
  const set = shingles(['a', 'b', 'c', 'd'], 3);
  assert.deepEqual([...set].sort(), ['a b c', 'b c d']);
});

test('jaccard scores identical sets', () => {
  assert.equal(jaccard(new Set(['a', 'b']), new Set(['a', 'b'])), 1);
});

test('jaccard handles empty sets', () => {
  assert.equal(jaccard(new Set(), new Set()), 1);
  assert.equal(jaccard(new Set(['a']), new Set()), 0);
});

test('parseBucketSize defaults to three', () => {
  assert.equal(parseBucketSize(undefined), 3);
});

test('parseBucketSize rejects zero', () => {
  assert.throws(() => parseBucketSize(0), /between 1 and 12/);
});

test('bucketResponses groups near duplicates', () => {
  const records: ResponseRecord[] = [
    { id: 'a', response: 'The archive is ready for download.' },
    { id: 'b', response: 'The archive is ready for download!' },
    { id: 'c', response: 'A different answer about logs.' }
  ];
  const buckets = bucketResponses(records, { bucketSize: 3, threshold: 0.7 });
  assert.equal(buckets.length, 2);
  assert.equal(buckets[0].members.length, 2);
  assert.equal(buckets[1].members.length, 1);
});

test('parseJsonl reads valid records', () => {
  const records = parseJsonl('{"response":"one"}\n{"response":"two"}\n');
  assert.equal(records.length, 2);
});

test('parseJsonl reports bad response fields', () => {
  assert.throws(() => parseJsonl('{"response": 1}\n'), /line 1/);
});
