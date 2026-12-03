import assert from 'node:assert/strict';
import test from 'node:test';
import { aStar } from '../task1-blocked-nqueens/astar.js';
import {
  createProblem, createRandomProblem, initialState, isValidSolution, parseInstance, placeQueen,
} from '../task1-blocked-nqueens/board.js';
import { buildQueensFormula, heuristics } from '../task1-blocked-nqueens/heuristics.js';
import { SatSolver } from '../task2-sat-seating/sat-solver.js';

// Exact remaining cost, by exhaustive search.
function exactCost(state, n) {
  if (state.placed === n) return 0;
  const row = state.queens.indexOf(-1);
  return Math.min(Infinity, ...state.available[row].map((c) => 1 + exactCost(placeQueen(state, row, c), n)));
}

test('parses and solves the example of the reference website', () => {
  const problem = parseInstance('num(1). num(2). num(3). num(4). block(1,1). block(2,2). block(4,3).');
  const { queens } = aStar(problem, heuristics['h6 max(h3, h5)'].create(problem));
  assert.ok(isValidSolution(problem, queens));
  assert.deepEqual(queens, [2, 0, 3, 1]);
});

test('every heuristic agrees with the SAT solver on solvability', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const problem = createRandomProblem(7, 0.5, seed);
    const solvable = new SatSolver(buildQueensFormula(problem).formula).solve().status === 'SAT';
    for (const [name, { create }] of Object.entries(heuristics)) {
      for (const rowOrder of ['fixed', 'mrv']) {
        const result = aStar(problem, create(problem), { rowOrder });
        assert.equal(result.status, solvable ? 'SOLVED' : 'UNSOLVABLE', `${name}, seed ${seed}`);
        if (solvable) assert.ok(isValidSolution(problem, result.queens));
      }
    }
  }
});

test('heuristics marked admissible never overestimate, on every reachable state', () => {
  let overestimates = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const problem = createRandomProblem(6, 0.3, seed);
    const functions = Object.values(heuristics).map(({ admissible, create }) => ({ admissible, h: create(problem) }));
    const visit = (state) => {
      const exact = exactCost(state, problem.n);
      for (const { admissible, h } of functions) {
        if (admissible) assert.ok(h(state) <= exact);
        else if (h(state) > exact) overestimates++;
      }
      const row = state.queens.indexOf(-1);
      if (row >= 0) for (const column of state.available[row]) visit(placeQueen(state, row, column));
    };
    visit(initialState(problem));
  }
  assert.ok(overestimates > 0, 'congestion is expected to overestimate');
});

test('rejects invalid input', () => {
  assert.throws(() => createProblem(0, []));
  assert.throws(() => createProblem(4, [[4, 0]]));
});
