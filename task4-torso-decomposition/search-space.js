import { hypervolume, paretoStaircase } from './evaluation.js';
import { MAX_WIDTH } from './problem.js';

// A candidate is a vector with one real "bias" per vertex. A greedy decoder turns it into a
// permutation: it repeatedly eliminates the vertex with the smallest (current degree + bias).
// Every bias vector therefore gives a valid permutation, so no repair step is needed, and
// the zero vector gives the classic min-degree ordering.
export function createSearchSpace(graph) {
  const { n } = graph;
  const adjacency = adjacencyLists(graph);

  return {
    initial: () => new Float64Array(n),

    // fitness = hypervolume of all the (width, threshold) trade-offs of the permutation.
    evaluate(bias) {
      const { permutation, degrees } = decode(graph, bias);
      const points = degrees ? paretoStaircase(degrees) : [{ width: MAX_WIDTH + 1, threshold: 0 }];
      return { bias, permutation, points, fitness: hypervolume(points, n) };
    },

    // Shifts the bias of a connected region, which moves the whole region earlier or later.
    // The region size (1 .. n/3) and the shift (1 .. 100) are drawn on a logarithmic scale.
    neighbour(bias, random) {
      const result = bias.slice();
      const shift = (random.next() < 0.5 ? -1 : 1) * 100 ** random.next();
      for (const vertex of randomRegion(adjacency, random)) result[vertex] += shift;
      return result;
    },

    // Copies a connected region from the second parent into the first.
    crossover(first, second, random) {
      const child = first.slice();
      for (const vertex of randomRegion(adjacency, random)) child[vertex] = second[vertex];
      return child;
    },
  };
}

// Breadth-first search from a random vertex, stopped at a random size.
function randomRegion(adjacency, random) {
  const n = adjacency.length;
  const size = Math.ceil((n / 3) ** random.next());
  const region = [random.int(n)];
  const seen = new Set(region);
  for (let head = 0; head < region.length && region.length < size; head++) {
    for (const v of adjacency[region[head]]) {
      if (seen.has(v) || region.length >= size) continue;
      seen.add(v);
      region.push(v);
    }
  }
  return region;
}

function adjacencyLists({ n, words, matrix }) {
  const hasEdge = (u, v) => (matrix[u * words + (v >> 5)] >>> (v & 31)) & 1;
  return Array.from({ length: n }, (_, u) => Array.from({ length: n }, (_, v) => v).filter((v) => hasEdge(u, v)));
}

function countBits(x) {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

// The elimination process of evaluation.js, except that the order is chosen on the way.
// `degrees` is null if an outdegree exceeds the cap of the challenge.
export function decode({ n, words, matrix }, bias) {
  const work = matrix.slice();
  const key = Float64Array.from(bias); // current degree + bias
  for (let u = 0; u < n; u++) {
    for (let w = 0; w < words; w++) key[u] += countBits(work[u * words + w]);
  }
  const remaining = Int32Array.from({ length: n }, (_, v) => v);
  const permutation = new Int32Array(n);
  const degrees = new Int32Array(n);
  const neighbours = new Int32Array(n);
  const usedWords = new Int32Array(words); // the words of the row that are not zero

  for (let i = 0; i < n; i++) {
    let best = 0;
    for (let j = 1; j < n - i; j++) if (key[remaining[j]] < key[remaining[best]]) best = j;
    const vertex = remaining[best];
    remaining[best] = remaining[n - i - 1];
    remaining[n - i - 1] = vertex;
    permutation[i] = vertex;

    const row = vertex * words;
    let degree = 0;
    let used = 0;
    for (let w = 0; w < words; w++) {
      let bits = work[row + w];
      if (bits !== 0) usedWords[used++] = w;
      while (bits !== 0) {
        neighbours[degree++] = (w << 5) + (31 - Math.clz32(bits & -bits));
        bits &= bits - 1;
      }
    }
    if (degree > MAX_WIDTH) return { permutation: null, degrees: null };
    degrees[i] = degree;

    for (let k = 0; k < degree; k++) {
      const u = neighbours[k];
      const target = u * words;
      let added = 0;
      for (let j = 0; j < used; j++) {
        const w = usedWords[j];
        const fresh = work[row + w] & ~work[target + w];
        if (fresh === 0) continue;
        work[target + w] |= fresh;
        added += countBits(fresh);
      }
      work[target + (u >> 5)] &= ~(1 << (u & 31)); // no self-loop
      work[target + (vertex >> 5)] &= ~(1 << (vertex & 31)); // the vertex is gone
      key[u] += added - 2; // `added` includes the self-loop, and one neighbour disappeared
    }
  }
  return { permutation, degrees };
}
