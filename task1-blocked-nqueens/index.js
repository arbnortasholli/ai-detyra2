// Usage: node index.js [instance file in ASP Competition format]
import { readFileSync } from 'node:fs';
import { aStar } from './astar.js';
import { createProblem, formatAtoms, formatBoard, isValidSolution, parseInstance } from './board.js';
import { heuristics } from './heuristics.js';

function report(title, problem) {
  console.log(`\n=== ${title} (n = ${problem.n}) ===`);
  const result = aStar(problem, heuristics['h6 max(h3, h5)'].create(problem), { maxTimeMs: 60_000 });
  console.log(`${result.status}: expanded ${result.expanded}, generated ${result.generated}, ${result.timeMs.toFixed(1)} ms`);
  if (result.status === 'UNSOLVABLE') console.log('No valid placement exists for this instance.');
  if (result.status === 'LIMIT') console.log('The search budget ran out; solvability is undecided.');
  if (result.status !== 'SOLVED') return;
  console.log(formatBoard(problem, result.queens));
  console.log(formatAtoms(result.queens));
  console.log(`Cost: ${result.cost}. Valid: ${isValidSolution(problem, result.queens)}`);
}

try {
  const file = process.argv[2];
  if (file) {
    report(file, parseInstance(readFileSync(file, 'utf8')));
  } else {
    const example = readFileSync(new URL('data/example-4.dat', import.meta.url), 'utf8');
    report('Example from the reference website', parseInstance(example));
    report('Unsolvable example', createProblem(4, [[0, 1], [0, 2]]));
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
