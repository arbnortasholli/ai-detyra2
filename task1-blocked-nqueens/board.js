import { createRandom } from '../shared/random.js';

// A problem is { n, blocked } where blocked[row][column] is a boolean (0-based indices).
export function createProblem(n, blockedCells) {
  if (!Number.isInteger(n) || n < 1) throw new Error('n must be a positive integer');
  const blocked = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [row, column] of blockedCells) {
    if (blocked[row]?.[column] === undefined) throw new Error(`Cell (${row}, ${column}) is outside the board`);
    blocked[row][column] = true;
  }
  return { n, blocked };
}

// Parses the ASP Competition format: "num(1). ... num(N). block(row,column)." (1-based).
export function parseInstance(text) {
  const n = [...text.matchAll(/\bnum\(\s*(\d+)\s*\)\./g)].length;
  const cells = [...text.matchAll(/\bblock\(\s*(\d+)\s*,\s*(\d+)\s*\)\./g)]
    .map(([, row, column]) => [row - 1, column - 1]);
  return createProblem(n, cells);
}

export function createRandomProblem(n, blockedRatio, seed) {
  const random = createRandom(seed);
  const cells = [];
  for (let row = 0; row < n; row++) {
    for (let column = 0; column < n; column++) {
      if (random.next() < blockedRatio) cells.push([row, column]);
    }
  }
  return createProblem(n, cells);
}

// A search state. `queens[row]` is the queen's column, or -1 while the row is empty.
// `available[row]` lists the columns that are neither blocked nor attacked (null once placed).
export function initialState({ n, blocked }) {
  return {
    placed: 0,
    queens: Array(n).fill(-1),
    available: blocked.map((cells) => cells.flatMap((isBlocked, column) => (isBlocked ? [] : [column]))),
  };
}

export function placeQueen(state, row, column) {
  const queens = state.queens.slice();
  queens[row] = column;
  const available = state.available.map((columns, r) => {
    if (r === row || columns === null) return null;
    const distance = Math.abs(r - row);
    return columns.filter((c) => c !== column && Math.abs(c - column) !== distance);
  });
  return { placed: state.placed + 1, queens, available };
}

// Checks a solution directly against the problem statement.
export function isValidSolution({ n, blocked }, queens) {
  if (queens.length !== n) return false;
  return queens.every((column, row) =>
    column >= 0 && column < n && !blocked[row][column]
    && queens.every((other, r) =>
      r === row || (other !== column && Math.abs(other - column) !== Math.abs(r - row))));
}

export function formatBoard({ blocked }, queens) {
  return blocked.map((cells, row) =>
    cells.map((isBlocked, column) => (queens[row] === column ? 'Q' : isBlocked ? '#' : '.')).join(' ')).join('\n');
}

// The output format required by the ASP Competition.
export const formatAtoms = (queens) =>
  queens.map((column, row) => `queen(${row + 1},${column + 1}).`).join(' ');
