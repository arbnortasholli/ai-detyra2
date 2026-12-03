// Simulated annealing: always accepts a better neighbour, and accepts a worse one with
// probability exp(-loss / temperature). The temperature falls geometrically.
export function simulatedAnnealing(space, random, { evaluations, startTemperature = 300, endTemperature = 1 }) {
  let current = space.evaluate(space.initial());
  let best = current;
  for (let i = 1; i < evaluations; i++) {
    const temperature = startTemperature * (endTemperature / startTemperature) ** (i / evaluations);
    const candidate = space.evaluate(space.neighbour(current.bias, random));
    const loss = current.fitness - candidate.fitness;
    if (loss <= 0 || random.next() < Math.exp(-loss / temperature)) current = candidate;
    if (current.fitness > best.fitness) best = current;
  }
  return best;
}
