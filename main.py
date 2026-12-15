#!/usr/bin/env python3
"""Fallback entrypoint with the same logic as main.mjs / main.ts.

Reads ASCII lowercase words separated by whitespace, prints the 10 most
frequent as "<word> <count>", count descending then word ascending.
File mode: /input/<id>.in -> <MAKEFUN_OUTPUT_DIR or /output>/<id>.out.
Otherwise stdin -> stdout (or a file path given as argv[1]).
"""
import os
import sys
from collections import Counter
from heapq import nsmallest


def solve(data: bytes) -> bytes:
    counts = Counter(data.split())
    top = nsmallest(10, counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return b"".join(word + b" " + str(count).encode() + b"\n" for word, count in top)


def main() -> None:
    files = []
    try:
        files = [f for f in os.listdir("/input") if f.endswith(".in")]
    except OSError:
        files = []
    if files:
        out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR") or "/output"
        os.makedirs(out_dir, exist_ok=True)
        for name in files:
            with open(os.path.join("/input", name), "rb") as fh:
                out = solve(fh.read())
            with open(os.path.join(out_dir, name[:-3] + ".out"), "wb") as fh:
                fh.write(out)
    elif len(sys.argv) > 1:
        with open(sys.argv[1], "rb") as fh:
            sys.stdout.buffer.write(solve(fh.read()))
    else:
        sys.stdout.buffer.write(solve(sys.stdin.buffer.read()))


if __name__ == "__main__":
    main()
