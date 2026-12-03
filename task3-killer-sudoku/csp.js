import {
  ALL_DIGITS, SIZE, UNITS, allowedCageDigits, bit, buildConstraints, digitsOf, validatePuzzle,
} from './constraints.js';
import { orderByLcv, selectByMrv, selectFirst } from './heuristics.js';

const DEFAULTS = {
  mrv: true, // choose the cell with the fewest values
  lcv: false, // order the values by how little they constrain others
  inference: 'propagation', // 'none' | 'forward-checking' | 'propagation'
  maxSolutions: 1, // use 2 to test uniqueness
  maxNodes: 5_000_000,
};

// Returns { status: 'SOLVED' | 'NO_SOLUTION' | 'LIMIT', solutions, nodes, backtracks }.
export function solveKillerSudoku(puzzle, options = {}) {
  validatePuzzle(puzzle);
  const settings = { ...DEFAULTS, ...options };
  const network = buildConstraints(puzzle);
  const result = { solutions: [], nodes: 0, backtracks: 0 };
  let limitReached = false;

  // Returns true when the search should stop.
  function search(state) {
    if (result.nodes >= settings.maxNodes) {
      limitReached = true;
      return true;
    }
    result.nodes++;
    const cell = settings.mrv ? selectByMrv(state, network) : selectFirst(state);
    if (cell < 0) {
      result.solutions.push(Array.from(state.domains, (domain) => digitsOf(domain)[0]));
      return result.solutions.length >= settings.maxSolutions;
    }
    const values = settings.lcv ? orderByLcv(state, network, cell) : digitsOf(state.domains[cell]);
    for (const digit of values) {
      const child = assign(state, cell, digit, network, settings.inference);
      if (child && search(child)) return true;
      result.backtracks++;
    }
    return false;
  }

  const root = createRoot(puzzle, network, settings.inference);
  if (root) search(root);
  const status = result.solutions.length > 0 ? 'SOLVED' : limitReached ? 'LIMIT' : 'NO_SOLUTION';
  return { status, limitReached, ...result };
}

function createRoot(puzzle, network, inference) {
  let state = { domains: new Uint16Array(81).fill(ALL_DIGITS), assigned: new Uint8Array(81) };
  if (inference !== 'none') { // initial domains: only digits that fit some cage combination
    for (const cage of network.cages) {
      const allowed = allowedCageDigits(cage, state.domains);
      for (const cell of cage.cells) state.domains[cell] &= allowed;
    }
    if (state.domains.includes(0)) return null;
  }
  if (inference === 'propagation' && !propagate(state.domains, network, state.domains.keys())) return null;
  for (const [cell, digit] of puzzle.grid.flat().entries()) {
    if (digit === 0) continue;
    if (!(state.domains[cell] & bit(digit))) return null;
    state = assign(state, cell, digit, network, inference);
    if (!state) return null;
  }
  return state;
}

// Assigns a digit on a copy of the state. Returns null if a constraint is violated.
function assign(state, cell, digit, network, inference) {
  const child = { domains: state.domains.slice(), assigned: state.assigned.slice() };
  child.domains[cell] = bit(digit);
  child.assigned[cell] = 1;
  if (inference === 'none') return isConsistent(child, cell, network) ? child : null;
  if (inference === 'forward-checking') return forwardCheck(child, cell, network) ? child : null;
  return propagate(child.domains, network, [cell]) ? child : null;
}

// Plain backtracking: compares the new value with the cells assigned earlier.
function isConsistent({ domains, assigned }, cell, { peers, cageOf }) {
  if (peers[cell].some((peer) => assigned[peer] && domains[peer] === domains[cell])) return false;
  const cage = cageOf[cell];
  let sum = 0;
  let open = 0;
  for (const member of cage.cells) {
    if (assigned[member]) sum += digitsOf(domains[member])[0];
    else open++;
  }
  return open === 0 ? sum === cage.sum : sum < cage.sum;
}

// Forward checking: removes inconsistent values from the unassigned neighbours, one step only.
function forwardCheck({ domains, assigned }, cell, { peers, cageOf }) {
  for (const peer of peers[cell]) {
    domains[peer] &= ~domains[cell];
    if (domains[peer] === 0) return false;
  }
  const cage = cageOf[cell];
  const allowed = allowedCageDigits(cage, domains);
  for (const member of cage.cells) {
    if (!assigned[member]) domains[member] &= allowed;
    if ((domains[member] & allowed) === 0) return false;
  }
  return true;
}

// Constraint propagation: repeats the inference for every changed cell until nothing changes
// (a fixpoint, as in AC-3), and also finds digits with a single possible place in a unit.
function propagate(domains, { peers, cageOf }, changedCells) {
  const queue = new Set(changedCells);
  const restrict = (cell, mask) => {
    const reduced = domains[cell] & mask;
    if (reduced !== domains[cell]) {
      domains[cell] = reduced;
      queue.add(cell);
    }
    return reduced !== 0;
  };

  while (queue.size > 0) {
    for (const cell of queue) { // cells added during the loop are visited too
      queue.delete(cell);
      if (SIZE[domains[cell]] === 1) {
        for (const peer of peers[cell]) if (!restrict(peer, ~domains[cell])) return false;
      }
      const allowed = allowedCageDigits(cageOf[cell], domains);
      for (const member of cageOf[cell].cells) if (!restrict(member, allowed)) return false;
    }
    for (const unit of UNITS) {
      let once = 0;
      let twice = 0;
      for (const cell of unit) {
        twice |= once & domains[cell];
        once |= domains[cell];
      }
      if (once !== ALL_DIGITS) return false; // some digit has no place left
      const single = once & ~twice;
      for (const cell of unit) {
        if (domains[cell] & single && !restrict(cell, single)) return false;
      }
    }
  }
  return true;
}
