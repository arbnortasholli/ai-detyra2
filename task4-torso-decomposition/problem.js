import { readFileSync } from 'node:fs';

export const MAX_WIDTH = 500; // wider solutions are scored as width 501 by the challenge

export function loadGraph(path) {
  return parseGraph(readFileSync(path, 'utf8'));
}

// Parses an edge list ("u v" per line) into a bit matrix: one row of 32-bit words per vertex.
export function parseGraph(text) {
  const edges = text.trim().split('\n').map((line) => line.trim().split(/\s+/).map(Number));
  if (edges.some((edge) => edge.length !== 2 || edge.some((v) => !Number.isInteger(v) || v < 0))) {
    throw new Error('Every line must contain two vertex numbers');
  }
  const n = edges.reduce((max, [u, v]) => Math.max(max, u, v), 0) + 1;
  const words = Math.ceil(n / 32);
  const matrix = new Int32Array(n * words);
  for (const [u, v] of edges) {
    if (u === v) continue;
    matrix[u * words + (v >> 5)] |= 1 << (v & 31);
    matrix[v * words + (u >> 5)] |= 1 << (u & 31);
  }
  return { n, words, matrix };
}

export function isPermutation(n, permutation) {
  return permutation.length === n && new Set(permutation).size === n
    && permutation.every((v) => Number.isInteger(v) && v >= 0 && v < n);
}
