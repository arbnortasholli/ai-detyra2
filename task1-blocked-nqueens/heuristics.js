import { atMostOne, exactlyOne } from '../task2-sat-seating/constraints.js';
import { SatSolver } from '../task2-sat-seating/sat-solver.js';
import { Formula } from '../task2-sat-seating/variables.js';

// Every heuristic maps a state to an estimate of the remaining cost, where placing one queen
// costs 1. The exact remaining cost is (n - placed) if the state can be completed, else
// Infinity. A heuristic is therefore admissible if it returns Infinity only for dead ends.

const remainingQueens = (state) => state.queens.length - state.placed;

// Heuristic 0 (baseline): h = 0 turns A* into uniform-cost search.
export const zero = () => 0;

// Heuristic 1: counts the queens still to be placed. Admissible.
export const queensLeft = remainingQueens;

// Heuristic 2: additionally detects an empty row or column with no available square. Admissible.
export function deadLines(state) {
  const columns = new Set(state.queens.filter((column) => column >= 0));
  for (const row of state.available) {
    if (row?.length === 0) return Infinity;
    row?.forEach((column) => columns.add(column));
  }
  return columns.size < state.queens.length ? Infinity : remainingQueens(state);
}

// Heuristic 3: ignores the diagonals between future queens. What remains is a bipartite
// matching between rows and columns; without a perfect matching there is no solution. Admissible.
export function rowColumnMatching(state) {
  const rowOfColumn = new Map();
  const tryMatch = (row, visited) => {
    for (const column of state.available[row]) {
      if (visited.has(column)) continue;
      visited.add(column);
      if (!rowOfColumn.has(column) || tryMatch(rowOfColumn.get(column), visited)) {
        rowOfColumn.set(column, row);
        return true;
      }
    }
    return false;
  };
  const matched = state.available.every((columns, row) => columns === null || tryMatch(row, new Set()));
  return matched ? remainingQueens(state) : Infinity;
}

// Heuristic 4: a row with few available squares is risky, so it adds 1 / |available squares|.
// It overestimates on purpose, hence it is NOT admissible.
export function congestion(state) {
  return state.available.reduce((sum, columns) => sum + (columns === null ? 0 : 1 + 1 / columns.length), 0);
}

// Heuristic 5 (proposed, based on Task 2): encodes the board as SAT with the encodings of
// Task 2 and runs the unit propagation of the Task 2 solver under the queens placed so far.
// A contradiction proves that the state is a dead end. Admissible.
export function createSatHeuristic(problem) {
  const { formula, x } = buildQueensFormula(problem);
  const solver = new SatSolver(formula);
  return (state) => {
    const assumptions = state.queens.flatMap((column, row) => (column < 0 ? [] : [x[row][column]]));
    return solver.isRefutedByPropagation(assumptions) ? Infinity : remainingQueens(state);
  };
}

// The maximum of admissible heuristics is admissible and dominates each of them.
export function createCombinedHeuristic(problem) {
  const sat = createSatHeuristic(problem);
  return (state) => Math.max(rowColumnMatching(state), sat(state));
}

export function buildQueensFormula({ n, blocked }) {
  const formula = new Formula();
  const x = blocked.map((cells) => cells.map(() => formula.newVariable()));
  const diagonals = new Map();
  const addTo = (key, literal) => diagonals.set(key, [...(diagonals.get(key) ?? []), literal]);
  for (let row = 0; row < n; row++) {
    exactlyOne(formula, x[row]);
    exactlyOne(formula, x.map((cells) => cells[row])); // column number `row`
    for (let column = 0; column < n; column++) {
      if (blocked[row][column]) formula.addClause(-x[row][column]);
      addTo(`down ${row - column}`, x[row][column]);
      addTo(`up ${row + column}`, x[row][column]);
    }
  }
  for (const diagonal of diagonals.values()) atMostOne(formula, diagonal);
  return { formula, x };
}

// Factories, because the SAT heuristics need to prepare a formula for each problem.
export const heuristics = {
  'h0 zero (uniform-cost)': { admissible: true, create: () => zero },
  'h1 queens left': { admissible: true, create: () => queensLeft },
  'h2 dead lines': { admissible: true, create: () => deadLines },
  'h3 matching': { admissible: true, create: () => rowColumnMatching },
  'h4 congestion': { admissible: false, create: () => congestion },
  'h5 SAT propagation': { admissible: true, create: createSatHeuristic },
  'h6 max(h3, h5)': { admissible: true, create: createCombinedHeuristic },
};
