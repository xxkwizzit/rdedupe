import { jaccard, shingles, tokenize } from './normalize.ts';

export interface ResponseRecord {
  id?: string;
  prompt?: string;
  response: string;
  model?: string;
  [key: string]: unknown;
}

export interface Bucket {
  index: number;
  representative: ResponseRecord;
  members: ResponseRecord[];
  signature: Set<string>;
}

export interface BucketOptions {
  bucketSize?: number;
  threshold?: number;
}

export function parseBucketSize(raw: string | number | undefined): number {
  if (raw === undefined) return 3;
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 12) {
    throw new Error('bucket size must be an integer between 1 and 12');
  }
  return value;
}

export function clampThreshold(value: number): number {
  if (!Number.isFinite(value)) return 0.72;
  return Math.min(1, Math.max(0, value));
}

export function similarity(left: string, right: string, bucketSize: number): number {
  return jaccard(shingles(tokenize(left), bucketSize), shingles(tokenize(right), bucketSize));
}

export function bucketResponses(records: ResponseRecord[], options: BucketOptions = {}): Bucket[] {
  const bucketSize = parseBucketSize(options.bucketSize);
  const threshold = clampThreshold(options.threshold ?? 0.72);
  const buckets: Bucket[] = [];
  for (const record of records) {
    const signature = shingles(tokenize(record.response), bucketSize);
    let best: Bucket | undefined;
    let bestScore = 0;
    for (const bucket of buckets) {
      const score = jaccard(signature, bucket.signature);
      if (score > bestScore) {
        bestScore = score;
        best = bucket;
      }
    }
    if (best && bestScore >= threshold) {
      best.members.push(record);
    } else {
      buckets.push({
        index: buckets.length + 1,
        representative: record,
        members: [record],
        signature
      });
    }
  }
  return buckets;
}
