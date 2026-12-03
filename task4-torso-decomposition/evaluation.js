import { MAX_WIDTH, isPermutation } from './problem.js';

// Simulates the elimination process: every vertex is removed in order, and its remaining
// neighbours are connected to each other. degrees[i] is the outdegree of the i-th vertex.
// Returns null as soon as an outdegree exceeds the cap of the challenge.
export function eliminationDegrees({ n, words, matrix }, permutation) {
  const work = matrix.slice();
  const degrees = new Int32Array(n);
  const neighbours = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const vertex = permutation[i];
    const row = vertex * words;
    let degree = 0;
    for (let w = 0; w < words; w++) {
      let bits = work[row + w];
      while (bits !== 0) {
        neighbours[degree++] = (w << 5) + (31 - Math.clz32(bits & -bits));
        bits &= bits - 1;
      }
    }
    if (degree > MAX_WIDTH) return null;
    degrees[i] = degree;
    for (let k = 0; k < degree; k++) {
      const u = neighbours[k];
      const target = u * words;
      for (let w = 0; w < words; w++) work[target + w] |= work[row + w];
      work[target + (u >> 5)] &= ~(1 << (u & 31)); // no self-loop
      work[target + (vertex >> 5)] &= ~(1 << (vertex & 31)); // the vertex is gone
    }
  }
  return degrees;
}

// The official objectives of one decision vector [p1, ..., pn, t]: both are minimised.
export function evaluateDecisionVector(graph, vector) {
  const permutation = vector.slice(0, -1);
  const t = vector.at(-1);
  if (!isPermutation(graph.n, permutation)) return { width: MAX_WIDTH + 1, threshold: graph.n };
  const degrees = eliminationDegrees(graph, permutation);
  return { width: degrees ? degrees.subarray(t).reduce((a, b) => Math.max(a, b), 0) : MAX_WIDTH + 1, threshold: t };
}

// All useful (width, threshold) pairs of one permutation: for each width, the smallest t.
// Computed in one pass from the right, so one elimination yields a whole Pareto staircase.
export function paretoStaircase(degrees) {
  const points = [];
  let width = 0;
  for (let t = degrees.length - 1; t >= 0; t--) {
    width = Math.max(width, degrees[t]);
    if (points.at(-1)?.width === width) points.at(-1).threshold = t;
    else points.push({ width, threshold: t });
  }
  return points;
}

// Area dominated by the points, up to the official reference point (n, n). Higher is better.
export function hypervolume(points, n) {
  const sorted = [...points].sort((a, b) => a.width - b.width || a.threshold - b.threshold);
  let area = 0;
  let threshold = n;
  for (const point of sorted) {
    if (point.width >= n || point.threshold >= threshold) continue;
    area += (n - point.width) * (threshold - point.threshold);
    threshold = point.threshold;
  }
  return area;
}

// A submission may hold at most 20 decision vectors. Chooses the subset of points with the
// largest hypervolume by dynamic programming. The points must come from paretoStaircase.
export function selectBestPoints(points, n, limit = 20) {
  let layer = points.map((point) => ({ area: (n - point.width) * (n - point.threshold), chosen: [point] }));
  let best = layer.reduce((a, b) => (b.area > a.area ? b : a));
  for (let count = 2; count <= Math.min(limit, points.length); count++) {
    layer = points.map((point, i) => {
      let top = null;
      let area = -Infinity;
      for (let j = 0; j < i; j++) {
        const value = layer[j].area + (n - point.width) * (points[j].threshold - point.threshold);
        if (value > area) {
          area = value;
          top = layer[j];
        }
      }
      return { area, chosen: top ? [...top.chosen, point] : [] };
    });
    best = layer.reduce((a, b) => (b.area > a.area ? b : a), best);
  }
  return best.chosen;
}

// Builds the decision vectors of a candidate and scores them with the official objectives,
// independently of the values that the search computed.
export function buildSubmission(graph, candidate) {
  if (!candidate.permutation) return { vectors: [], score: 0, valid: false };
  const points = selectBestPoints(candidate.points, graph.n);
  const vectors = points.map(({ threshold }) => [...candidate.permutation, threshold]);
  const objectives = vectors.map((vector) => evaluateDecisionVector(graph, vector));
  const valid = vectors.length <= 20
    && objectives.every(({ width, threshold }, i) =>
      width <= MAX_WIDTH && width === points[i].width && threshold === points[i].threshold);
  return { vectors, score: hypervolume(objectives, graph.n), valid };
}
