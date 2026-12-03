// A CDCL SAT solver: DPLL (decide + unit propagation + backtrack) extended with clause
// learning, non-chronological backtracking, VSIDS activities and restarts.
//
// Internal literal encoding: variable v is 2v when positive and 2v+1 when negated,
// so `literal ^ 1` is the negation and `literal >> 1` is the variable.
const encode = (literal) => (literal > 0 ? 2 * literal : -2 * literal + 1);

const UNASSIGNED = -1;

export class SatSolver {
  constructor({ variableCount, clauses }) {
    this.variableCount = variableCount;
    this.value = new Int8Array(2 * variableCount + 2).fill(UNASSIGNED); // value of each literal
    this.level = new Int32Array(variableCount + 1);
    this.reason = new Array(variableCount + 1).fill(null);
    this.savedPhase = new Int8Array(variableCount + 1); // last value of each variable
    this.watches = Array.from({ length: 2 * variableCount + 2 }, () => []);
    this.trail = []; // assigned literals in chronological order
    this.levelStarts = []; // trail length at the start of every decision level
    this.propagated = 0;
    this.order = new ActivityHeap(variableCount);
    this.stats = { decisions: 0, conflicts: 0, propagations: 0, restarts: 0 };
    this.unsatisfiable = !clauses.every((clause) => this.addClause(clause))
      || this.propagate() !== null;
  }

  addClause(clause) {
    const literals = [...new Set(clause.map(encode))];
    if (literals.some((literal) => literals.includes(literal ^ 1))) return true; // tautology
    if (literals.length === 0) return false;
    if (literals.length === 1) {
      if (this.value[literals[0]] === UNASSIGNED) this.assign(literals[0], null);
      return this.value[literals[0]] === 1;
    }
    this.watch(literals);
    return true;
  }

  // The first two literals of a clause are watched: a clause can only become unit or
  // conflicting when one of its watched literals becomes false.
  watch(clause) {
    this.watches[clause[0]].push(clause);
    this.watches[clause[1]].push(clause);
  }

  assign(literal, reason) {
    this.value[literal] = 1;
    this.value[literal ^ 1] = 0;
    this.level[literal >> 1] = this.levelStarts.length;
    this.reason[literal >> 1] = reason;
    this.trail.push(literal);
  }

  // Unit propagation. Returns a conflicting clause, or null.
  propagate() {
    const { value, trail } = this;
    while (this.propagated < trail.length) {
      const falseLiteral = trail[this.propagated++] ^ 1;
      this.stats.propagations++;
      const watching = this.watches[falseLiteral];
      let kept = 0;
      for (let i = 0; i < watching.length; i++) {
        const clause = watching[i];
        if (clause[0] === falseLiteral) {
          clause[0] = clause[1];
          clause[1] = falseLiteral;
        }
        if (value[clause[0]] !== 1) {
          let k = 2;
          while (k < clause.length && value[clause[k]] === 0) k++;
          if (k < clause.length) { // found a replacement watch
            clause[1] = clause[k];
            clause[k] = falseLiteral;
            this.watches[clause[1]].push(clause);
            continue;
          }
          if (value[clause[0]] === 0) { // conflict: keep the remaining watches and stop
            while (i < watching.length) watching[kept++] = watching[i++];
            watching.length = kept;
            return clause;
          }
          this.assign(clause[0], clause);
        }
        watching[kept++] = clause;
      }
      watching.length = kept;
    }
    return null;
  }

  backtrack(targetLevel) {
    if (this.levelStarts.length <= targetLevel) return;
    const start = this.levelStarts[targetLevel];
    for (let i = this.trail.length - 1; i >= start; i--) {
      const literal = this.trail[i];
      this.value[literal] = this.value[literal ^ 1] = UNASSIGNED;
      this.savedPhase[literal >> 1] = literal & 1 ? 0 : 1;
      this.order.insert(literal >> 1);
    }
    this.trail.length = start;
    this.levelStarts.length = targetLevel;
    this.propagated = start;
  }

  // First-UIP conflict analysis: resolves the conflict backwards along the trail until one
  // literal of the current level remains. That literal becomes learned[0].
  analyze(conflict) {
    const currentLevel = this.levelStarts.length;
    const seen = new Set();
    const learned = [0];
    let open = 0;
    let index = this.trail.length - 1;
    let clause = conflict;
    let pivot = -1;
    do {
      for (const literal of clause) {
        const variable = literal >> 1;
        if (literal === pivot || seen.has(variable) || this.level[variable] === 0) continue;
        seen.add(variable);
        this.order.bump(variable);
        if (this.level[variable] === currentLevel) open++;
        else learned.push(literal);
      }
      while (!seen.has(this.trail[index] >> 1)) index--;
      pivot = this.trail[index--];
      clause = this.reason[pivot >> 1];
      open--;
    } while (open > 0);
    learned[0] = pivot ^ 1;
    this.order.decay();
    return learned;
  }

  learn(clause) {
    if (clause.length === 1) {
      this.backtrack(0);
      this.assign(clause[0], null);
      return;
    }
    // Backjump to the second highest level of the clause, where it becomes unit.
    let second = 1;
    for (let i = 2; i < clause.length; i++) {
      if (this.level[clause[i] >> 1] > this.level[clause[second] >> 1]) second = i;
    }
    [clause[1], clause[second]] = [clause[second], clause[1]];
    this.backtrack(this.level[clause[1] >> 1]);
    this.watch(clause);
    this.assign(clause[0], clause);
  }

  // Returns { status: 'SAT' | 'UNSAT' | 'UNKNOWN', model }, where model[v] is a boolean.
  // UNKNOWN means that the conflict budget ran out, never that no solution exists.
  solve({ maxConflicts = 500_000 } = {}) {
    this.backtrack(0);
    let restartLimit = 100;
    let conflictsSinceRestart = 0;
    while (!this.unsatisfiable) {
      const conflict = this.propagate();
      if (conflict) {
        if (this.levelStarts.length === 0) {
          this.unsatisfiable = true;
          break;
        }
        this.stats.conflicts++;
        conflictsSinceRestart++;
        this.learn(this.analyze(conflict));
        if (this.stats.conflicts >= maxConflicts) return { status: 'UNKNOWN', model: null };
      } else if (conflictsSinceRestart >= restartLimit) {
        this.stats.restarts++;
        conflictsSinceRestart = 0;
        restartLimit *= 1.1;
        this.backtrack(0);
      } else {
        const variable = this.nextVariable();
        if (variable === 0) {
          const model = Array.from({ length: this.variableCount + 1 }, (_, v) => this.value[2 * v] === 1);
          return { status: 'SAT', model };
        }
        this.stats.decisions++;
        this.levelStarts.push(this.trail.length);
        this.assign(2 * variable + (this.savedPhase[variable] ? 0 : 1), null);
      }
    }
    return { status: 'UNSAT', model: null };
  }

  nextVariable() {
    while (this.order.size > 0) {
      const variable = this.order.pop();
      if (this.value[2 * variable] === UNASSIGNED) return variable;
    }
    return 0;
  }

  // True if unit propagation alone refutes the formula under the given assumptions.
  // This is sound (a refutation is a proof) but incomplete. Task 1 uses it as a heuristic.
  isRefutedByPropagation(assumptions) {
    this.backtrack(0);
    if (this.unsatisfiable) return true;
    this.levelStarts.push(this.trail.length);
    let refuted = false;
    for (const assumption of assumptions) {
      const literal = encode(assumption);
      if (this.value[literal] === UNASSIGNED) this.assign(literal, null);
      else if (this.value[literal] === 0) refuted = true;
    }
    refuted = refuted || this.propagate() !== null;
    this.backtrack(0);
    return refuted;
  }
}

// Binary max-heap of variables ordered by activity (the VSIDS heuristic): variables that
// appear in recent conflicts are selected first.
class ActivityHeap {
  constructor(variableCount) {
    this.activity = new Float64Array(variableCount + 1);
    this.increment = 1;
    this.items = Array.from({ length: variableCount }, (_, i) => i + 1);
    this.position = Int32Array.from({ length: variableCount + 1 }, (_, v) => v - 1);
  }

  get size() {
    return this.items.length;
  }

  insert(variable) {
    if (this.position[variable] >= 0) return;
    this.position[variable] = this.items.length;
    this.items.push(variable);
    this.siftUp(this.items.length - 1);
  }

  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    this.position[top] = -1;
    if (this.items.length > 0) {
      this.place(0, last);
      this.siftDown(0);
    }
    return top;
  }

  bump(variable) {
    this.activity[variable] += this.increment;
    if (this.activity[variable] > 1e100) {
      for (let v = 1; v < this.activity.length; v++) this.activity[v] *= 1e-100;
      this.increment *= 1e-100;
    }
    if (this.position[variable] >= 0) this.siftUp(this.position[variable]);
  }

  decay() {
    this.increment /= 0.95;
  }

  place(index, variable) {
    this.items[index] = variable;
    this.position[variable] = index;
  }

  siftUp(index) {
    const variable = this.items[index];
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (this.activity[this.items[parent]] >= this.activity[variable]) break;
      this.place(index, this.items[parent]);
      index = parent;
    }
    this.place(index, variable);
  }

  siftDown(index) {
    const variable = this.items[index];
    for (;;) {
      let child = 2 * index + 1;
      if (child >= this.items.length) break;
      if (child + 1 < this.items.length
        && this.activity[this.items[child + 1]] > this.activity[this.items[child]]) child++;
      if (this.activity[this.items[child]] <= this.activity[variable]) break;
      this.place(index, this.items[child]);
      index = child;
    }
    this.place(index, variable);
  }
}
