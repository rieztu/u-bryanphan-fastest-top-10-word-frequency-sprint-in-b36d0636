import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

// Top-10 word frequency: input is ASCII, lowercase a-z words separated by
// whitespace. Output "<word> <count>" lines, count descending, then word
// ascending (lexicographic). Fewer than 10 unique words -> print them all.
//
// Fast path: read the whole input once as a Buffer and scan its bytes in a
// single pass, hashing each word (djb2) as it is scanned. Counts live in a
// custom open-addressing hash table over typed arrays keyed by
// (hash, length, bytes at the first occurrence), so a repeated word costs
// no string allocation at all -- strings are only materialised for the
// handful of distinct words that can reach the top 10.

function solve(buf) {
  const n = buf.length;
  let cap = 1024;
  while (cap < 65536 && cap < (n >> 4)) cap <<= 1;
  // starts[i] holds first-occurrence offset + 1 (0 = empty slot).
  let starts = new Uint32Array(cap);
  let lens = new Uint32Array(cap);
  let cnts = new Uint32Array(cap);
  let hashes = new Int32Array(cap);
  let distinct = 0;

  const grow = () => {
    const os = starts, ol = lens, oc = cnts, oh = hashes;
    cap <<= 1;
    starts = new Uint32Array(cap);
    lens = new Uint32Array(cap);
    cnts = new Uint32Array(cap);
    hashes = new Int32Array(cap);
    const mask = cap - 1;
    for (let i = 0; i < os.length; i++) {
      const st = os[i];
      if (!st) continue;
      let idx = oh[i] & mask;
      while (starts[idx]) idx = (idx + 1) & mask;
      starts[idx] = st; lens[idx] = ol[i]; cnts[idx] = oc[i]; hashes[idx] = oh[i];
    }
  };

  let s = -1; // start offset of the word being scanned, -1 between words
  let h = 0;
  // Words are a-z (codes 97-122); every separator is whitespace (<= 32).
  // The i === n iteration acts as a final separator for a trailing word.
  for (let i = 0; i <= n; i++) {
    const c = i < n ? buf[i] : 32;
    if (c > 32) {
      if (s < 0) { s = i; h = 5381; }
      h = ((h << 5) + h + c) | 0;
    } else if (s >= 0) {
      const len = i - s;
      const mask = cap - 1;
      let idx = h & mask;
      for (;;) {
        const st = starts[idx];
        if (!st) {
          starts[idx] = s + 1; lens[idx] = len; cnts[idx] = 1; hashes[idx] = h;
          if (++distinct * 2 > cap) grow();
          break;
        }
        if (hashes[idx] === h && lens[idx] === len) {
          let eq = true;
          const base = st - 1;
          for (let j = 0; j < len; j++) {
            if (buf[base + j] !== buf[s + j]) { eq = false; break; }
          }
          if (eq) { cnts[idx]++; break; }
        }
        idx = (idx + 1) & mask;
      }
      s = -1;
    }
  }

  // Keep only the best 10 in a min-heap whose root is the current worst
  // kept entry (lowest count; on a tie, lexicographically largest word).
  // Most distinct words are rejected by one count comparison, without
  // materialising their string or sorting the whole vocabulary.
  const heap = []; // entries are [word, count]
  const worse = (a, b) => a[1] < b[1] || (a[1] === b[1] && a[0] > b[0]);
  for (let i = 0; i < cap; i++) {
    if (!starts[i]) continue;
    const c = cnts[i];
    if (heap.length < 10) {
      heap.push([buf.toString('latin1', starts[i] - 1, starts[i] - 1 + lens[i]), c]);
      let j = heap.length - 1;
      while (j > 0) {
        const p = (j - 1) >> 1;
        if (!worse(heap[j], heap[p])) break;
        const t = heap[j]; heap[j] = heap[p]; heap[p] = t;
        j = p;
      }
    } else if (c >= heap[0][1]) {
      const w = buf.toString('latin1', starts[i] - 1, starts[i] - 1 + lens[i]);
      if (c > heap[0][1] || w < heap[0][0]) {
        heap[0] = [w, c];
        let j = 0;
        for (;;) {
          let m = j;
          const l = j * 2 + 1, r = l + 1;
          if (l < heap.length && worse(heap[l], heap[m])) m = l;
          if (r < heap.length && worse(heap[r], heap[m])) m = r;
          if (m === j) break;
          const t = heap[j]; heap[j] = heap[m]; heap[m] = t;
          j = m;
        }
      }
    }
  }
  heap.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  let out = '';
  for (let i = 0; i < heap.length; i++) out += heap[i][0] + ' ' + heap[i][1] + '\n';
  return out;
}

// File mode when the harness provides /input/<id>.in; otherwise stdin.
let files = null;
try {
  files = readdirSync('/input').filter((f) => f.endsWith('.in'));
} catch {
  files = null;
}

if (files && files.length > 0) {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  mkdirSync(outDir, { recursive: true });
  for (const f of files) {
    const out = solve(readFileSync('/input/' + f));
    writeFileSync(outDir + '/' + f.slice(0, -3) + '.out', out);
  }
} else if (process.argv[2]) {
  process.stdout.write(solve(readFileSync(process.argv[2])));
} else {
  process.stdout.write(solve(readFileSync(0)));
}
