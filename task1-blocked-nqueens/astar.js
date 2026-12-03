import { initialState, placeQueen } from './board.js';

// A* over partial placements. Each step places one queen, at cost 1, in one chosen row.
// Every row needs a queen, so branching on a single row loses no solution. Each placement
// is reached by exactly one path: the search space is a tree and needs no closed list.
//
// rowOrder: 'fixed' = top to bottom, 'mrv' = the row with the fewest available squares.
// Returns status 'SOLVED', 'UNSOLVABLE' (proved by exhaustion) or 'LIMIT' (undecided).
export function aStar(problem, heuristic, { rowOrder = 'fixed', maxGenerated = 300_000, maxTimeMs = Infinity } = {}) {
  const start = performance.now();
  const stats = { expanded: 0, generated: 0, maxOpen: 0 };
  const open = new PriorityQueue();

  const push = (state) => {
    stats.generated++;
    const h = heuristic(state);
    if (h === Infinity) return; // proved dead end
    open.push({ state, h, f: state.placed + h, id: stats.generated });
    stats.maxOpen = Math.max(stats.maxOpen, open.size);
  };
  const finish = (status, state) => ({
    status, queens: state?.queens ?? null, cost: state?.placed ?? null, ...stats, timeMs: performance.now() - start,
  });

  push(initialState(problem));
  while (open.size > 0) {
    const { state } = open.pop();
    if (state.placed === problem.n) return finish('SOLVED', state);
    if (stats.generated >= maxGenerated || performance.now() - start > maxTimeMs) return finish('LIMIT');
    stats.expanded++;
    const row = selectRow(state, rowOrder);
    for (const column of state.available[row]) push(placeQueen(state, row, column));
  }
  return finish('UNSOLVABLE');
}

function selectRow({ available }, rowOrder) {
  let best = -1;
  for (let row = 0; row < available.length; row++) {
    if (available[row] === null) continue;
    if (rowOrder === 'fixed') return row;
    if (best < 0 || available[row].length < available[best].length) best = row;
  }
  return best;
}

// Lowest f first; ties prefer the lowest h (closest to a goal), then the newest node.
const comesBefore = (a, b) => (a.f - b.f || a.h - b.h || b.id - a.id) < 0;

class PriorityQueue {
  items = [];

  get size() {
    return this.items.length;
  }

  push(item) {
    const { items } = this;
    let index = items.length;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!comesBefore(item, items[parent])) break;
      items[index] = items[parent];
      index = parent;
    }
    items[index] = item;
  }

  pop() {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (items.length === 0) return top;
    let index = 0;
    for (;;) {
      let child = 2 * index + 1;
      if (child >= items.length) break;
      if (child + 1 < items.length && comesBefore(items[child + 1], items[child])) child++;
      if (!comesBefore(items[child], last)) break;
      items[index] = items[child];
      index = child;
    }
    items[index] = last;
    return top;
  }
}
