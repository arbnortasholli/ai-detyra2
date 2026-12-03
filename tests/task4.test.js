import assert from 'node:assert/strict';
import test from 'node:test';
import { createRandom } from '../shared/random.js';
import {
  buildSubmission, eliminationDegrees, evaluateDecisionVector, hypervolume, paretoStaircase, selectBestPoints,
} from '../task4-torso-decomposition/evaluation.js';
import { geneticAlgorithm } from '../task4-torso-decomposition/genetic-algorithm.js';
import { loadGraph, parseGraph } from '../task4-torso-decomposition/problem.js';
import { createSearchSpace } from '../task4-torso-decomposition/search-space.js';
import { simulatedAnnealing } from '../task4-torso-decomposition/simulated-annealing.js';

const example = parseGraph('0 1\n0 2\n1 6\n2 8\n3 8\n3 9\n4 5\n4 6\n4 7');
const easy = loadGraph(new URL('../task4-torso-decomposition/data/easy.gr', import.meta.url));

test('reproduces the worked example of the challenge (size 4, width 2)', () => {
  const vector = [0, 1, 2, 4, 5, 3, 6, 8, 9, 7, 6];
  assert.deepEqual(evaluateDecisionVector(example, vector), { width: 2, threshold: 6 });
});

test('an invalid permutation receives the official penalty', () => {
  const vector = [0, 0, 2, 4, 5, 3, 6, 8, 9, 7, 6];
  assert.deepEqual(evaluateDecisionVector(example, vector), { width: 501, threshold: 10 });
});

test('hypervolume matches a direct count of dominated unit squares', () => {
  const random = createRandom(3);
  for (let round = 0; round < 50; round++) {
    const points = Array.from({ length: 5 }, () => ({ width: random.int(12), threshold: random.int(12) }));
    let expected = 0;
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) if (points.some((p) => p.width <= x && p.threshold <= y)) expected++;
    }
    assert.equal(hypervolume(points, 10), expected);
  }
});

test('point selection matches brute force', () => {
  const points = paretoStaircase(Int32Array.from([9, 4, 8, 3, 6, 5, 2, 4, 1, 3, 1, 0]));
  let best = 0;
  for (let mask = 0; mask < 2 ** points.length; mask++) {
    const subset = points.filter((_, i) => (mask >> i) & 1);
    if (subset.length <= 3) best = Math.max(best, hypervolume(subset, 12));
  }
  assert.equal(hypervolume(selectBestPoints(points, 12, 3), 12), best);
});

test('the decoder agrees with the independent evaluation for random candidates', () => {
  const space = createSearchSpace(easy);
  const random = createRandom(1);
  let bias = space.initial();
  for (let i = 0; i < 20; i++) {
    bias = space.neighbour(bias, random);
    const { permutation, points } = space.evaluate(bias);
    assert.deepEqual(points, paretoStaircase(eliminationDegrees(easy, permutation)));
  }
});

test('both metaheuristics improve on the greedy baseline with valid solutions', () => {
  const space = createSearchSpace(easy);
  const baseline = space.evaluate(space.initial()).fitness;
  for (const algorithm of [simulatedAnnealing, geneticAlgorithm]) {
    const best = algorithm(space, createRandom(1), { evaluations: 500 });
    assert.ok(best.fitness > baseline);
    assert.ok(buildSubmission(easy, best).valid);
  }
});
