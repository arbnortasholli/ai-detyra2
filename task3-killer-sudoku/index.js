// Usage: node index.js [puzzle.json]     (default: the sample puzzles)
import { readFileSync } from 'node:fs';
import { verifySolution } from './constraints.js';
import { solveKillerSudoku } from './csp.js';
import { hard, unsolvable, classic } from './sample-puzzle.js';

const CONFIGURATIONS = {
  'backtracking only': { mrv: false, inference: 'none' },
  'forward checking': { mrv: false, inference: 'forward-checking' },
  'forward checking + MRV': { mrv: true, inference: 'forward-checking' },
  'propagation': { mrv: false, inference: 'propagation' },
  'propagation + MRV': { mrv: true, inference: 'propagation' },
  'propagation + MRV + LCV': { mrv: true, lcv: true, inference: 'propagation' },
};

function printGrid(solution) {
  for (let row = 0; row < 9; row++) {
    const digits = solution.slice(row * 9, row * 9 + 9);
    console.log([0, 3, 6].map((start) => digits.slice(start, start + 3).join(' ')).join(' | '));
    if (row === 2 || row === 5) console.log('------+-------+------');
  }
}

function report(name, puzzle) {
  console.log(`\n=== Puzzle: ${name} ===`);
  const { status, solutions, limitReached } = solveKillerSudoku(puzzle, { maxSolutions: 2 });
  if (status === 'NO_SOLUTION') console.log('The puzzle has no solution.');
  if (status === 'LIMIT') console.log('The search budget ran out; solvability is undecided.');
  if (status === 'SOLVED') {
    printGrid(solutions[0]);
    for (const [check, passed] of Object.entries(verifySolution(puzzle, solutions[0]))) {
      console.log(`${passed ? 'OK  ' : 'FAIL'} ${check}`);
    }
    if (solutions.length > 1) console.log('Warning: the puzzle has more than one solution.');
    else console.log(`Unique solution: ${limitReached ? 'undecided' : 'yes'}`);
  }
  const rows = {};
  for (const [configuration, options] of Object.entries(CONFIGURATIONS)) {
    const start = performance.now();
    const result = solveKillerSudoku(puzzle, options);
    rows[configuration] = {
      status: result.status,
      nodes: result.nodes,
      backtracks: result.backtracks,
      'time (ms)': Number((performance.now() - start).toFixed(1)),
    };
  }
  console.table(rows);
}

try {
  const file = process.argv[2];
  if (file) {
    report(file, JSON.parse(readFileSync(file, 'utf8')));
  } else {
    report('classic', classic);
    report('hard', hard);
    report('unsolvable', unsolvable);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
