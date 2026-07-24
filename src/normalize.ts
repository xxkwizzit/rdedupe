const MARKS = /[\u0300-\u036f]/g;
const NON_WORD = /[^\p{L}\p{N}\s]+/gu;
const SPACES = /\s+/g;

export function normalizeText(value: string): string {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(MARKS, '')
    .toLowerCase()
    .replace(NON_WORD, ' ')
    .replace(SPACES, ' ')
    .trim();
}

export function tokenize(value: string): string[] {
  const normalized = normalizeText(value);
  return normalized.length === 0 ? [] : normalized.split(' ');
}

export function shingles(tokens: string[], size: number): Set<string> {
  const width = Math.max(1, Math.trunc(size));
  if (tokens.length === 0) return new Set();
  if (tokens.length <= width) return new Set([tokens.join(' ')]);
  const out = new Set<string>();
  for (let i = 0; i <= tokens.length - width; i += 1) {
    out.add(tokens.slice(i, i + width).join(' '));
  }
  return out;
}

export function jaccard(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 && right.size === 0) return 1;
  if (left.size === 0 || right.size === 0) return 0;
  const [small, large] = left.size <= right.size ? [left, right] : [right, left];
  let overlap = 0;
  for (const item of small) {
    if (large.has(item)) overlap += 1;
  }
  return overlap / (left.size + right.size - overlap);
}
