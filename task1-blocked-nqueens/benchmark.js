// Compares A* with every heuristic on the same instances.
import { readFileSync } from 'node:fs';
import { SatSolver } from '../task2-sat-seating/sat-solver.js';
import { aStar } from './astar.js';
import { createRandomProblem, isValidSolution, parseInstance } from './board.js';
import { buildQueensFormula, heuristics } from './heuristics.js';

const CASES = [
  { n: 8, blocked: 0.2, seed: 1 }, { n: 8, blocked: 0.6, seed: 1 },
  { n: 10, blocked: 0.4, seed: 1 }, { n: 12, blocked: 0.3, seed: 1 },
  { n: 12, blocked: 0.5, seed: 1 }, { n: 16, blocked: 0.6, seed: 1 },
  { n: 20, blocked: 0.6, seed: 1 },
];
const REPETITIONS = 5;

const median = (values) => values.sort((a, b) => a - b)[values.length >> 1];

function measure(problem, create, options, repetitions = REPETITIONS) {
  const times = [];
  let result;
  for (let i = 0; i < repetitions; i++) {
    const start = performance.now(); // includes building the formula for the SAT heuristics
    result = aStar(problem, create(problem), options);
    times.push(performance.now() - start);
  }
  if (result.queens && !isValidSolution(problem, result.queens)) throw new Error('Invalid solution');
  return {
    status: result.status,
    cost: result.cost ?? '-',
    expanded: result.expanded,
    generated: result.generated,
    'max open': result.maxOpen,
    'time (ms)': Number(median(times).toFixed(2)),
  };
}

for (const { n, blocked, seed } of CASES) {
  const problem = createRandomProblem(n, blocked, seed);
  const { status } = new SatSolver(buildQueensFormula(problem).formula).solve();
  console.log(`\nn = ${n}, blocked = ${blocked * 100}%, seed = ${seed}. Independent SAT check: ${status}`);
  console.table(Object.fromEntries(
    Object.entries(heuristics).map(([name, { create }]) => [name, measure(problem, create)])));
}

console.log('\nOfficial ASP Competition instances (48x48), MRV row order, limit 60 s per run');
const official = {};
for (const index of [1, 2, 3]) {
  const problem = parseInstance(readFileSync(new URL(`data/asp-48-${index}.dat`, import.meta.url), 'utf8'));
  for (const name of ['h3 matching', 'h5 SAT propagation']) {
    const options = { rowOrder: 'mrv', maxTimeMs: 60_000, maxGenerated: Infinity };
    official[`asp-48-${index} / ${name}`] = measure(problem, heuristics[name].create, options, 1);
  }
}
console.table(official);
