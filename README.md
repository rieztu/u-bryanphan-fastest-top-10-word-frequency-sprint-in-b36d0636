# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for [Fastest Top-10 Word Frequency Sprint](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) on make.fun.

## Problem

Read ASCII text (lowercase `a-z` words separated by whitespace) and print
the 10 most frequent words, one per line as `<word> <count>`, ordered by
count descending and then lexicographically ascending. If there are fewer
than 10 unique words, print them all. Scoring: pass every hidden test in
under 0.75s with the smallest total CPU time.

Example input:

```text
beta alpha beta gamma alpha beta
delta alpha
```

Output:

```text
alpha 3
beta 3
delta 1
gamma 1
```

## Approach

`main.mjs` (mirrored byte-for-byte as `main.ts`, plain JavaScript with no
TypeScript-only syntax so Node 22 type-stripping runs it as-is; `main.py`
is an equivalent fallback) uses only built-in modules:

- **One read, one pass.** The whole input is read as a single buffer and
  its bytes are scanned once. Words are `a-z` and every separator is
  whitespace (byte `<= 32`), so the scan needs no regex, no decoding and
  no splitting; each word is hashed (djb2) while it is scanned.
- **No string allocation per word.** Counts live in a custom
  open-addressing hash table over typed arrays, keyed by
  `(hash, length, bytes at the first occurrence)`. A repeated word is
  recognised by comparing bytes in the original buffer, so strings are
  only materialised for distinct words that can reach the top 10. The
  table doubles (rehashing from stored hashes) past 50% load.
- **No full sort.** Only the best 10 entries are kept, in a min-heap
  whose root is the current worst kept entry (lowest count; on a tie,
  the lexicographically largest word). Most distinct words are rejected
  by a single count comparison instead of paying `O(V log V)` to sort
  the entire vocabulary; the final 10 are sorted for output.

## I/O

- If `/input/<id>.in` exists, each such file is solved to
  `/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR/<id>.out` when that
  environment variable is set).
- Otherwise the program reads stdin and writes stdout (a file path may
  also be passed as the first argument).

## Run

```sh
printf 'beta alpha beta gamma alpha beta\ndelta alpha\n' | node main.mjs
printf 'beta alpha beta gamma alpha beta\ndelta alpha\n' | node main.ts
```
