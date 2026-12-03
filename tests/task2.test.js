import assert from 'node:assert/strict';
import test from 'node:test';
import { createRandom } from '../shared/random.js';
import { cardinalityBetween, verifySeating } from '../task2-sat-seating/constraints.js';
import { solveSeating } from '../task2-sat-seating/index.js';
import { scenarios } from '../task2-sat-seating/sample-data.js';
import { SatSolver } from '../task2-sat-seating/sat-solver.js';
import { Formula } from '../task2-sat-seating/variables.js';

test('the solver agrees with brute force on random 3-SAT formulas', () => {
  const random = createRandom(1);
  const seen = new Set();
  for (let round = 0; round < 500; round++) {
    const variableCount = 8;
    const clauses = Array.from({ length: 25 + random.int(20) }, () =>
      Array.from({ length: 3 }, () => (1 + random.int(variableCount)) * (random.int(2) ? 1 : -1)));
    const satisfies = (value) => clauses.every((clause) => clause.some((l) => value(Math.abs(l)) === (l > 0)));
    let expected = 'UNSAT';
    for (let mask = 0; mask < 2 ** variableCount; mask++) {
      if (satisfies((v) => Boolean((mask >> (v - 1)) & 1))) expected = 'SAT';
    }
    const { status, model } = new SatSolver({ variableCount, clauses }).solve();
    assert.equal(status, expected);
    if (model) assert.ok(satisfies((v) => model[v]));
    seen.add(status);
  }
  assert.equal(seen.size, 2, 'both outcomes must be covered');
});

test('the cardinality encoding accepts exactly the allowed counts', () => {
  for (let mask = 0; mask < 64; mask++) {
    const formula = new Formula();
    const literals = Array.from({ length: 6 }, () => formula.newVariable());
    cardinalityBetween(formula, literals, 2, 4);
    literals.forEach((literal, i) => formula.addClause((mask >> i) & 1 ? literal : -literal));
    const count = literals.filter((_, i) => (mask >> i) & 1).length;
    assert.equal(new SatSolver(formula).solve().status, count >= 2 && count <= 4 ? 'SAT' : 'UNSAT');
  }
});

test('satisfiable scenarios give seatings that pass every check', () => {
  for (const name of ['standard', 'dense']) {
    const { status, tables } = solveSeating(scenarios[name]);
    assert.equal(status, 'SAT');
    assert.ok(Object.values(verifySeating(scenarios[name], tables)).every(Boolean));
  }
});

test('impossible scenarios are reported as unsatisfiable', () => {
  for (const name of ['contradiction', 'pigeonhole', 'tooManyMales']) {
    assert.equal(solveSeating(scenarios[name]).status, 'UNSAT');
  }
});

test('rejects invalid input', () => {
  assert.throws(() => solveSeating({ ...scenarios.standard, apart: [['M1', 'M999']] }), /Unknown guest/);
  assert.throws(() => solveSeating({ ...scenarios.standard, tableCount: 9 }), /cannot fill/);
});
