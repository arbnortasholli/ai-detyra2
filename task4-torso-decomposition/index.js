// Usage: node index.js [easy|medium|hard] [evaluations per run] [runs]
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRandom } from '../shared/random.js';
import { buildSubmission } from './evaluation.js';
import { geneticAlgorithm } from './genetic-algorithm.js';
import { loadGraph } from './problem.js';
import { createSearchSpace } from './search-space.js';
import { simulatedAnnealing } from './simulated-annealing.js';

// `leader` is the best score on the public ESA leaderboard, read on 2026-12-03.
const GRAPHS = {
  easy: { id: 'small-graph', leader: 1829919 },
  medium: { id: 'medium-graph', leader: 1745122 },
  hard: { id: 'large-graph', leader: 5493062 },
};

const ALGORITHMS = {
  'greedy min-degree (baseline)': { run: (space) => space.evaluate(space.initial()), deterministic: true },
  'simulated annealing': { run: simulatedAnnealing },
  'genetic algorithm': { run: geneticAlgorithm },
};

function main([name = 'easy', evaluationsText = '1000', runsText = '3']) {
  const evaluations = Number(evaluationsText);
  const runs = Number(runsText);
  if (!Object.hasOwn(GRAPHS, name)) throw new Error(`Unknown graph "${name}". Use easy, medium or hard`);
  if (!Number.isInteger(evaluations) || evaluations < 1) throw new Error('evaluations must be a positive integer');
  if (!Number.isInteger(runs) || runs < 1) throw new Error('runs must be a positive integer');

  const { id, leader } = GRAPHS[name];
  const graph = loadGraph(new URL(`data/${name}.gr`, import.meta.url));
  const space = createSearchSpace(graph);
  console.log(`\nGraph "${name}" (${id}): ${graph.n} vertices, ${evaluations} evaluations per run, ${runs} runs`);

  const rows = {};
  let best = null;
  for (const [algorithm, { run, deterministic }] of Object.entries(ALGORITHMS)) {
    const start = performance.now();
    const candidates = Array.from({ length: deterministic ? 1 : runs }, (_, i) =>
      run(space, createRandom(i + 1), { evaluations }));
    const seconds = (performance.now() - start) / 1000 / candidates.length;
    const submissions = candidates.map((candidate) => buildSubmission(graph, candidate));
    const scores = submissions.map((submission) => submission.score);
    const top = submissions.reduce((a, b) => (b.score > a.score ? b : a));
    if (!best || top.score > best.score) best = top;
    rows[algorithm] = {
      'best score': top.score,
      'average score': Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      '% of leader': Number(((100 * top.score) / leader).toFixed(2)),
      iterations: deterministic ? 1 : evaluations,
      'time per run (s)': Number(seconds.toFixed(2)),
      valid: submissions.every((submission) => submission.valid),
    };
  }
  console.table(rows);

  const directory = fileURLToPath(new URL('../results/', import.meta.url));
  mkdirSync(directory, { recursive: true });
  const submission = [{ decisionVector: best.vectors, problem: id, challenge: 'spoc-3-torso-decompositions' }];
  writeFileSync(`${directory}torso-${id}.json`, JSON.stringify(submission));
  console.log(`Best solution (${best.vectors.length} decision vectors) saved to results/torso-${id}.json`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
