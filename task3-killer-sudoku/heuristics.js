import { SIZE, bit, digitsOf } from './constraints.js';

// MRV: choose the unassigned cell with the fewest remaining values. Ties are broken by the
// degree heuristic: the cell that constrains the most unassigned cells.
export function selectByMrv({ domains, assigned }, { peers }) {
  const degree = (cell) => peers[cell].reduce((count, peer) => count + (assigned[peer] ? 0 : 1), 0);
  let best = -1;
  let bestDegree = -1;
  for (let cell = 0; cell < 81; cell++) {
    if (assigned[cell] || (best >= 0 && SIZE[domains[cell]] > SIZE[domains[best]])) continue;
    const cellDegree = degree(cell);
    if (best < 0 || SIZE[domains[cell]] < SIZE[domains[best]] || cellDegree > bestDegree) {
      best = cell;
      bestDegree = cellDegree;
    }
  }
  return best;
}

export const selectFirst = ({ assigned }) => assigned.indexOf(0);

// LCV: try first the value that removes the fewest options from the related cells.
export function orderByLcv({ domains, assigned }, { peers }, cell) {
  const eliminated = (digit) =>
    peers[cell].reduce((count, peer) => count + (!assigned[peer] && domains[peer] & bit(digit) ? 1 : 0), 0);
  return digitsOf(domains[cell])
    .map((digit) => ({ digit, cost: eliminated(digit) }))
    .sort((a, b) => a.cost - b.cost)
    .map(({ digit }) => digit);
}
