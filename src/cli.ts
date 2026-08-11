import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { bucketResponses, parseBucketSize } from './dedupe.ts';
import type { ResponseRecord } from './dedupe.ts';

export interface CliOptions {
  file: string;
  bucket: number;
  threshold: number;
  summary: boolean;
}

export class HelpRequested extends Error {}

export function isResponseRecord(value: unknown): value is ResponseRecord {
  return typeof value === 'object' && value !== null && typeof (value as { response?: unknown }).response === 'string';
}

export function parseJsonl(text: string): ResponseRecord[] {
  const records: ResponseRecord[] = [];
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed.length === 0) continue;
    let value: unknown;
    try {
      value = JSON.parse(trimmed);
    } catch {
      throw new Error(`line ${index + 1}: invalid JSON`);
    }
    if (!isResponseRecord(value)) {
      throw new Error(`line ${index + 1}: response must be a string`);
    }
    records.push(value);
  }
  return records;
}

export function parseCli(argv: string[]): CliOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      bucket: { type: 'string', default: '3' },
      threshold: { type: 'string', default: '0.72' },
      summary: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false }
    }
  });
  if (values.help) throw new HelpRequested();
  const file = positionals[0];
  if (!file) throw new Error('usage: rdedupe <responses.jsonl> [--bucket 3] [--threshold 0.72] [--summary]');
  const bucket = parseBucketSize(values.bucket);
  const threshold = Number(values.threshold);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new Error('threshold must be between 0 and 1');
  }
  return { file, bucket, threshold, summary: values.summary === true };
}

export function formatSummary(buckets: ReturnType<typeof bucketResponses>): string {
  const total = buckets.reduce((sum, bucket) => sum + bucket.members.length, 0);
  const lines = [`buckets: ${buckets.length}`, `responses: ${total}`];
  for (const bucket of buckets) {
    lines.push(`bucket ${bucket.index}: ${bucket.members.length} response(s)`);
  }
  return lines.join('\n');
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    const options = parseCli(argv);
    const text = readFileSync(options.file, 'utf8');
    const records = parseJsonl(text);
    const buckets = bucketResponses(records, { bucketSize: options.bucket, threshold: options.threshold });
    for (const bucket of buckets) {
      process.stdout.write(`${JSON.stringify(bucket.representative)}\n`);
    }
    if (options.summary) {
      process.stderr.write(`${formatSummary(buckets)}\n`);
    }
    return 0;
  } catch (error) {
    if (error instanceof HelpRequested) {
      process.stdout.write('usage: rdedupe <responses.jsonl> [--bucket 3] [--threshold 0.72] [--summary]\n');
      return 0;
    }
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`rdedupe: ${message}\n`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = main();
}
