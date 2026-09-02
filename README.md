# rdedupe

Deduplicate model responses in JSONL files by comparing normalized token shingles. Useful when log archives contain repeated answers from retries, fallbacks, or temperature reruns.

## Behavior
- Normalizes case, punctuation, whitespace, and diacritics before comparison.
- Builds token shingles of width `--bucket` (default 3).
- Compares each response with existing bucket representatives using Jaccard similarity.
- Adds a response to a bucket when similarity is at least `--threshold` (default 0.72).
- Prints one representative JSON object per bucket to stdout.
- `--summary` writes bucket counts to stderr.

## Usage
```sh
node --experimental-strip-types src/cli.ts responses.jsonl --bucket 3
```

Sample input:
```json
{"id":"a","response":"The archive is ready."}
{"id":"b","response":"the archive is ready"}
{"id":"c","response":"Try another export."}
```

Sample output:
```json
{"id":"a","response":"The archive is ready."}
{"id":"c","response":"Try another export."}
```

## Edge cases
- Blank lines in the input are ignored.
- Missing or non-string `response` fields stop the run with a line number.
- Very short responses can collapse into one bucket when their shingle sets match.
- Threshold must be between 0 and 1; bucket size must be between 1 and 12.
- Duplicate ids are not treated specially; only response text drives bucketing.

## Development
```sh
npm test
```

The tests use the built-in `node:test` runner and need no install step beyond Node 22.
