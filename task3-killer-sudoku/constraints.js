// Cells are numbered 0..80 (row * 9 + column). A domain is a 9-bit mask: bit d-1 means
// that digit d is still possible.
export const ALL_DIGITS = 0b111111111;
export const bit = (digit) => 1 << (digit - 1);
export const digitsOf = (mask) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => mask & bit(digit));
export const SIZE = Array.from({ length: 512 }, (_, mask) => digitsOf(mask).length);
const SUM = Array.from({ length: 512 }, (_, mask) => digitsOf(mask).reduce((a, b) => a + b, 0));

const range = (n) => Array.from({ length: n }, (_, i) => i);

// The 27 standard Sudoku constraints: 9 rows, 9 columns and 9 boxes.
export const UNITS = [
  ...range(9).map((r) => range(9).map((c) => r * 9 + c)),
  ...range(9).map((c) => range(9).map((r) => r * 9 + c)),
  ...range(9).map((b) => range(9).map((i) =>
    (Math.floor(b / 3) * 3 + Math.floor(i / 3)) * 9 + (b % 3) * 3 + (i % 3))),
];

// Builds the constraint network: which cells must differ, and the cage of each cell.
export function buildConstraints(puzzle) {
  const cages = puzzle.cages.map(({ sum, cells }) => {
    const indices = cells.map(([row, column]) => row * 9 + column);
    const combinations = range(512).filter((mask) => SIZE[mask] === cells.length && SUM[mask] === sum);
    return { sum, cells: indices, combinations };
  });
  const cageOf = [];
  for (const cage of cages) for (const cell of cage.cells) cageOf[cell] = cage;
  const peers = range(81).map((cell) => {
    const related = new Set([...UNITS.filter((unit) => unit.includes(cell)).flat(), ...cageOf[cell].cells]);
    related.delete(cell);
    return [...related];
  });
  return { cages, cageOf, peers };
}

// Digits each cage cell may still take, given the cage sum. A combination of distinct digits
// is usable if it covers every cell's domain and contains every digit that is already fixed.
export function allowedCageDigits(cage, domains) {
  let allowed = 0;
  for (const combination of cage.combinations) {
    let usable = true;
    for (const cell of cage.cells) {
      if ((domains[cell] & combination) === 0) {
        usable = false;
        break;
      }
    }
    if (usable) allowed |= combination;
  }
  return allowed;
}

export function validatePuzzle({ grid, cages }) {
  if (grid?.length !== 9 || grid.some((row) => row.length !== 9
    || row.some((digit) => !Number.isInteger(digit) || digit < 0 || digit > 9))) {
    throw new Error('grid must be 9x9 with digits 0-9 (0 = empty)');
  }
  if (!Array.isArray(cages)) throw new Error('cages must be an array');
  const seen = new Set();
  for (const { sum, cells } of cages) {
    if (!Number.isInteger(sum) || sum < 1 || !cells?.length) throw new Error('Every cage needs a sum and cells');
    for (const [row, column] of cells) {
      if (grid[row]?.[column] === undefined) throw new Error(`Cell (${row}, ${column}) is outside the grid`);
      if (seen.has(row * 9 + column)) throw new Error(`Cell (${row}, ${column}) belongs to two cages`);
      seen.add(row * 9 + column);
    }
  }
  if (seen.size !== 81) throw new Error(`The cages cover ${seen.size} of 81 cells`);
}

// Checks a completed grid directly against the rules, without using the solver's domains.
export function verifySolution(puzzle, solution) {
  const isPermutation = (unit) => new Set(unit.map((cell) => solution[cell])).size === 9;
  const cageDigits = puzzle.cages.map(({ cells }) => cells.map(([r, c]) => solution[r * 9 + c]));
  return {
    'all cells contain a digit 1-9': solution.length === 81 && solution.every((d) => d >= 1 && d <= 9),
    'rows contain 1-9': UNITS.slice(0, 9).every(isPermutation),
    'columns contain 1-9': UNITS.slice(9, 18).every(isPermutation),
    '3x3 boxes contain 1-9': UNITS.slice(18).every(isPermutation),
    'cage sums are correct':
      cageDigits.every((digits, i) => digits.reduce((a, b) => a + b, 0) === puzzle.cages[i].sum),
    'no digit repeats inside a cage': cageDigits.every((digits) => new Set(digits).size === digits.length),
    'given digits are kept': puzzle.grid.flat().every((digit, cell) => digit === 0 || digit === solution[cell]),
  };
}
