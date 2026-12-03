// Usage: node index.js [scenario name | path to a JSON file]     (default: all scenarios)
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  buildSeatingFormula, findGenderInfeasibility, validateProblem, verifySeating,
} from './constraints.js';
import { SatSolver } from './sat-solver.js';
import { scenarios } from './sample-data.js';

export function solveSeating(problem, options) {
  validateProblem(problem);
  const reason = findGenderInfeasibility(problem);
  if (reason) return { status: 'UNSAT', reason };

  const { formula, x } = buildSeatingFormula(problem);
  const solver = new SatSolver(formula);
  const { status, model } = solver.solve(options);
  const tables = model && Array.from({ length: problem.tableCount }, (_, t) =>
    problem.guests.filter((_, i) => model[x[i][t]]).map((guest) => guest.id));
  return {
    status,
    tables,
    stats: { variables: formula.variableCount, clauses: formula.clauses.length, ...solver.stats },
  };
}

function report(name, problem) {
  console.log(`\n=== Scenario: ${name} ===`);
  const start = performance.now();
  const { status, tables, stats, reason } = solveSeating(problem);
  console.log(`Result: ${status} (${(performance.now() - start).toFixed(0)} ms)`);
  if (stats) console.log(Object.entries(stats).map(([key, value]) => `${key}: ${value}`).join(', '));
  if (reason) console.log(`Reason (arithmetic pre-check): ${reason}`);
  if (status === 'UNSAT') console.log('No valid seating exists: the instance is unsatisfiable.');
  if (status === 'UNKNOWN') console.log('The conflict budget ran out; satisfiability is undecided.');
  if (status !== 'SAT') return;

  const genderOf = new Map(problem.guests.map((guest) => [guest.id, guest.gender]));
  tables.forEach((ids, t) => {
    const males = ids.filter((id) => genderOf.get(id) === 'M').length;
    console.log(`T${t + 1}`.padEnd(4), `M=${males} F=${ids.length - males} |`, ids.join(', '));
  });
  for (const [check, passed] of Object.entries(verifySeating(problem, tables))) {
    console.log(`${passed ? 'OK  ' : 'FAIL'} ${check}`);
  }
}

function main(argument) {
  if (!argument) {
    for (const [name, problem] of Object.entries(scenarios)) report(name, problem);
  } else if (Object.hasOwn(scenarios, argument)) {
    report(argument, scenarios[argument]);
  } else if (existsSync(argument)) {
    report(argument, JSON.parse(readFileSync(argument, 'utf8')));
  } else {
    throw new Error(`No scenario or file named "${argument}". Scenarios: ${Object.keys(scenarios).join(', ')}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    main(process.argv[2]);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
