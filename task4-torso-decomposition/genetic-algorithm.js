// Steady-state genetic algorithm: each child replaces the worst individual if it is better,
// so the best individual is never lost (elitism).
export function geneticAlgorithm(space, random, { evaluations, populationSize = 20, crossoverRate = 0.5 }) {
  const population = [space.evaluate(space.initial())];
  while (population.length < Math.min(populationSize, evaluations)) {
    population.push(space.evaluate(space.neighbour(space.initial(), random)));
  }
  const byFitness = (a, b) => b.fitness - a.fitness;
  const tournament = () => {
    const a = population[random.int(population.length)];
    const b = population[random.int(population.length)];
    return a.fitness >= b.fitness ? a : b;
  };
  for (let i = population.length; i < evaluations; i++) {
    let genes = tournament().bias;
    if (random.next() < crossoverRate) genes = space.crossover(genes, tournament().bias, random);
    const child = space.evaluate(space.neighbour(genes, random));
    population.sort(byFitness);
    // Duplicates in fitness are rejected to preserve diversity.
    const isNew = population.every((individual) => individual.fitness !== child.fitness);
    if (isNew && child.fitness > population.at(-1).fitness) population[population.length - 1] = child;
  }
  return population.sort(byFitness)[0];
}
