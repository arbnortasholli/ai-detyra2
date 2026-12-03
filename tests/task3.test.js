import assert from 'node:assert/strict';
import test from 'node:test';
import { verifySolution } from '../task3-killer-sudoku/constraints.js';
import { solveKillerSudoku } from '../task3-killer-sudoku/csp.js';
import { hard, unsolvable, classic } from '../task3-killer-sudoku/sample-puzzle.js';

test('every configuration finds the same, valid solution', () => {
  const found = new Set();
  for (const inference of ['none', 'forward-checking', 'propagation']) {
    for (const lcv of [false, true]) {
      const { status, solutions } = solveKillerSudoku(classic, { mrv: inference !== 'none', lcv, inference });
      assert.equal(status, 'SOLVED');
      assert.ok(Object.values(verifySolution(classic, solutions[0])).every(Boolean));
      found.add(solutions[0].join(''));
    }
  }
  assert.equal(found.size, 1);
});

test('the hard puzzle has exactly one solution', () => {
  const { solutions, limitReached } = solveKillerSudoku(hard, { maxSolutions: 2 });
  assert.equal(solutions.length, 1);
  assert.equal(limitReached, false);
  assert.ok(Object.values(verifySolution(hard, solutions[0])).every(Boolean));
});

test('reports puzzles without a solution, and respects given digits', () => {
  assert.equal(solveKillerSudoku(unsolvable).status, 'NO_SOLUTION');
  const withGiven = (digit) => ({ ...classic, grid: classic.grid.map((row, r) => (r ? row : [digit, ...row.slice(1)])) });
  assert.equal(solveKillerSudoku(withGiven(2)).status, 'SOLVED');
  assert.equal(solveKillerSudoku(withGiven(1)).status, 'NO_SOLUTION');
});

test('rejects cages that do not cover the grid', () => {
  assert.throws(() => solveKillerSudoku({ ...classic, cages: classic.cages.slice(1) }), /cover/);
});
