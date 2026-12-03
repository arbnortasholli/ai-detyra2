const emptyGrid = () => Array.from({ length: 9 }, () => Array(9).fill(0));

// Cells are [row, column], counted from 0.
export const classic = {
  grid: emptyGrid(),
  cages: [
    { sum: 3, cells: [[0, 0], [0, 1]] },
    { sum: 15, cells: [[0, 2], [0, 3], [0, 4]] },
    { sum: 22, cells: [[0, 5], [1, 4], [1, 5], [2, 4]] },
    { sum: 4, cells: [[0, 6], [1, 6]] },
    { sum: 16, cells: [[0, 7], [1, 7]] },
    { sum: 15, cells: [[0, 8], [1, 8], [2, 8], [3, 8]] },
    { sum: 25, cells: [[1, 0], [1, 1], [2, 0], [2, 1]] },
    { sum: 17, cells: [[1, 2], [1, 3]] },
    { sum: 9, cells: [[2, 2], [2, 3], [3, 3]] },
    { sum: 8, cells: [[2, 5], [3, 5], [4, 5]] },
    { sum: 20, cells: [[2, 6], [2, 7], [3, 6]] },
    { sum: 6, cells: [[3, 0], [4, 0]] },
    { sum: 14, cells: [[3, 1], [3, 2]] },
    { sum: 17, cells: [[3, 4], [4, 4], [5, 4]] },
    { sum: 17, cells: [[3, 7], [4, 6], [4, 7]] },
    { sum: 13, cells: [[4, 1], [4, 2], [5, 1]] },
    { sum: 20, cells: [[4, 3], [5, 3], [6, 3]] },
    { sum: 12, cells: [[4, 8], [5, 8]] },
    { sum: 27, cells: [[5, 0], [6, 0], [7, 0], [8, 0]] },
    { sum: 6, cells: [[5, 2], [6, 1], [6, 2]] },
    { sum: 20, cells: [[5, 5], [6, 5], [6, 6]] },
    { sum: 6, cells: [[5, 6], [5, 7]] },
    { sum: 10, cells: [[6, 4], [7, 3], [7, 4], [8, 3]] },
    { sum: 14, cells: [[6, 7], [6, 8], [7, 7], [7, 8]] },
    { sum: 8, cells: [[7, 1], [8, 1]] },
    { sum: 16, cells: [[7, 2], [8, 2]] },
    { sum: 15, cells: [[7, 5], [7, 6]] },
    { sum: 13, cells: [[8, 4], [8, 5], [8, 6]] },
    { sum: 17, cells: [[8, 7], [8, 8]] },
  ],
};

// Generated from a random completed grid, with cages of up to 4 cells. The solver proves that
// its solution is unique (see index.js).
export const hard = {
  grid: emptyGrid(),
  cages: [
    { sum: 24, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
    { sum: 13, cells: [[0, 2], [0, 3], [1, 2]] },
    { sum: 16, cells: [[0, 4], [0, 5], [0, 6]] },
    { sum: 9, cells: [[0, 7], [1, 7]] },
    { sum: 21, cells: [[0, 8], [1, 8], [2, 7], [2, 8]] },
    { sum: 12, cells: [[1, 3], [1, 4]] },
    { sum: 22, cells: [[1, 5], [1, 6], [2, 4], [2, 5]] },
    { sum: 14, cells: [[2, 0], [3, 0], [3, 1]] },
    { sum: 21, cells: [[2, 1], [2, 2], [3, 2], [4, 2]] },
    { sum: 12, cells: [[2, 3], [3, 3]] },
    { sum: 18, cells: [[2, 6], [3, 5], [3, 6], [3, 7]] },
    { sum: 9, cells: [[3, 4], [4, 4]] },
    { sum: 7, cells: [[3, 8], [4, 8]] },
    { sum: 9, cells: [[4, 0], [4, 1]] },
    { sum: 18, cells: [[4, 3], [5, 2], [5, 3], [6, 3]] },
    { sum: 19, cells: [[4, 5], [5, 4], [5, 5]] },
    { sum: 18, cells: [[4, 6], [5, 6], [5, 7], [6, 6]] },
    { sum: 7, cells: [[4, 7]] },
    { sum: 8, cells: [[5, 0], [5, 1]] },
    { sum: 18, cells: [[5, 8], [6, 7], [6, 8]] },
    { sum: 18, cells: [[6, 0], [6, 1], [7, 0]] },
    { sum: 17, cells: [[6, 2], [7, 1], [7, 2], [8, 2]] },
    { sum: 16, cells: [[6, 4], [6, 5], [7, 4]] },
    { sum: 7, cells: [[7, 3], [8, 3]] },
    { sum: 12, cells: [[7, 5], [8, 5], [8, 6]] },
    { sum: 13, cells: [[7, 6], [7, 7], [7, 8]] },
    { sum: 10, cells: [[8, 0], [8, 1]] },
    { sum: 4, cells: [[8, 4]] },
    { sum: 13, cells: [[8, 7], [8, 8]] },
  ],
};

// The same as `classic`, but two cage sums are changed so that no solution exists.
export const unsolvable = {
  ...classic,
  cages: classic.cages.map((cage, i) => {
    if (i === 0) return { ...cage, sum: 4 };
    if (i === 1) return { ...cage, sum: 14 };
    return cage;
  }),
};
