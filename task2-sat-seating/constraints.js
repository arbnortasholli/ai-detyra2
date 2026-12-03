import { Formula, createSeatingVariables } from './variables.js';

// ---------- Generic CNF encodings ----------

export function atLeastOne(formula, literals) {
  formula.addClause(...literals);
}

export function atMostOne(formula, literals) {
  for (let i = 0; i < literals.length; i++) {
    for (let j = i + 1; j < literals.length; j++) formula.addClause(-literals[i], -literals[j]);
  }
}

export function exactlyOne(formula, literals) {
  atLeastOne(formula, literals);
  atMostOne(formula, literals);
}

// min <= (number of true literals) <= max, encoded with a sequential counter.
// The auxiliary variable current[k] means "at least k of the literals seen so far are true":
//   current[k] <=> previous[k] OR (literal AND previous[k-1])
export function cardinalityBetween(formula, literals, min, max) {
  const T = formula.alwaysTrue;
  let previous = [T, ...Array(max + 1).fill(-T)];
  for (const literal of literals) {
    const current = [T];
    for (let k = 1; k <= max + 1; k++) {
      const s = formula.newVariable();
      current.push(s);
      formula.addClause(-previous[k], s);
      formula.addClause(-literal, -previous[k - 1], s);
      formula.addClause(-s, previous[k], literal);
      formula.addClause(-s, previous[k - 1]);
    }
    previous = current;
  }
  formula.addClause(previous[min]);
  formula.addClause(-previous[max + 1]);
}

// ---------- The seating problem ----------

// |male - female| <= d and male + female = c  =>  (c - d) / 2 <= male <= (c + d) / 2
export function maleRange({ seatsPerTable, maxGenderDifference }) {
  return {
    min: Math.max(0, Math.ceil((seatsPerTable - maxGenderDifference) / 2)),
    max: Math.min(seatsPerTable, Math.floor((seatsPerTable + maxGenderDifference) / 2)),
  };
}

export function buildSeatingFormula(problem) {
  const { guests, tableCount, seatsPerTable, apart, together } = problem;
  const formula = new Formula();
  const x = createSeatingVariables(formula, guests.length, tableCount);
  const indexOf = new Map(guests.map((guest, i) => [guest.id, i]));
  const males = guests.flatMap((guest, i) => (guest.gender === 'M' ? [i] : []));
  const range = maleRange(problem);

  // 1. Every guest sits at exactly one table.
  for (const row of x) exactlyOne(formula, row);

  for (let t = 0; t < tableCount; t++) {
    // 2. Every table has exactly `seatsPerTable` guests.
    cardinalityBetween(formula, x.map((row) => row[t]), seatsPerTable, seatsPerTable);
    // 3. Gender balance, expressed as bounds on the number of male guests.
    cardinalityBetween(formula, males.map((i) => x[i][t]), range.min, range.max);
    // 4. Pairs that cannot sit together: NOT (a at t AND b at t).
    for (const [a, b] of apart) {
      formula.addClause(-x[indexOf.get(a)][t], -x[indexOf.get(b)][t]);
    }
    // 5. Groups that must sit together: (a at t) <=> (b at t) for consecutive members.
    for (const group of together) {
      for (let k = 1; k < group.length; k++) {
        const a = x[indexOf.get(group[k - 1])][t];
        const b = x[indexOf.get(group[k])][t];
        formula.addClause(-a, b);
        formula.addClause(-b, a);
      }
    }
  }

  // 6. Symmetry breaking. Tables are interchangeable, so guests that are pairwise apart
  //    can be pinned to tables 1, 2, 3, ... without losing any solution (up to renaming).
  findApartClique(problem).slice(0, tableCount)
    .forEach((id, t) => formula.addClause(x[indexOf.get(id)][t]));

  return { formula, x };
}

// Greedy search for a set of guests who are all pairwise apart.
function findApartClique({ guests, apart }) {
  const enemies = new Map(guests.map((guest) => [guest.id, new Set()]));
  for (const [a, b] of apart) {
    enemies.get(a).add(b);
    enemies.get(b).add(a);
  }
  const clique = [];
  const ordered = guests.map((g) => g.id).sort((a, b) => enemies.get(b).size - enemies.get(a).size);
  for (const id of ordered) {
    if (clique.every((member) => enemies.get(id).has(member))) clique.push(id);
  }
  return clique;
}

// ---------- Input validation and independent verification ----------

export function validateProblem(problem) {
  const { guests, tableCount, seatsPerTable, maxGenderDifference, apart, together } = problem;
  if (!Array.isArray(guests) || !Array.isArray(apart) || !Array.isArray(together)) {
    throw new Error('guests, apart and together must be arrays');
  }
  for (const [name, value] of Object.entries({ tableCount, seatsPerTable, maxGenderDifference })) {
    if (!Number.isInteger(value) || value < 0) throw new Error(`${name} must be a non-negative integer`);
  }
  if (guests.length !== tableCount * seatsPerTable) {
    throw new Error(`${guests.length} guests cannot fill ${tableCount} tables of ${seatsPerTable}`);
  }
  const ids = new Set(guests.map((guest) => guest.id));
  if (ids.size !== guests.length) throw new Error('Guest ids must be unique');
  if (guests.some((guest) => guest.gender !== 'M' && guest.gender !== 'F')) {
    throw new Error("Guest gender must be 'M' or 'F'");
  }
  if (apart.some((pair) => pair.length !== 2 || pair[0] === pair[1])) {
    throw new Error('Every "apart" entry must contain two different guests');
  }
  for (const id of [...apart, ...together].flat()) {
    if (!ids.has(id)) throw new Error(`Unknown guest: ${id}`);
  }
}

// Counting arguments are exponentially hard for resolution-based SAT solvers, so the total
// number of males is checked arithmetically. Returns a reason, or null if the total is fine.
export function findGenderInfeasibility(problem) {
  const males = problem.guests.filter((guest) => guest.gender === 'M').length;
  const { min, max } = maleRange(problem);
  const low = min * problem.tableCount;
  const high = max * problem.tableCount;
  if (min <= max && males >= low && males <= high) return null;
  return `${males} male guests in total, but the gender rule allows only ${low} to ${high}`;
}

// Checks the decoded seating directly against the problem statement, without using the CNF.
export function verifySeating(problem, tables) {
  const { guests, tableCount, seatsPerTable, maxGenderDifference, apart, together } = problem;
  const genderOf = new Map(guests.map((guest) => [guest.id, guest.gender]));
  const tableOf = new Map(tables.flatMap((ids, t) => ids.map((id) => [id, t])));
  const difference = (ids) =>
    Math.abs(ids.reduce((sum, id) => sum + (genderOf.get(id) === 'M' ? 1 : -1), 0));
  return {
    'every guest sits at exactly one table':
      tables.flat().length === guests.length && guests.every((guest) => tableOf.has(guest.id)),
    [`every table has exactly ${seatsPerTable} guests`]:
      tables.length === tableCount && tables.every((ids) => ids.length === seatsPerTable),
    [`gender difference is at most ${maxGenderDifference}`]:
      tables.every((ids) => difference(ids) <= maxGenderDifference),
    'incompatible guests are separated':
      apart.every(([a, b]) => tableOf.get(a) !== tableOf.get(b)),
    'groups sit together':
      together.every((group) => group.every((id) => tableOf.get(id) === tableOf.get(group[0]))),
  };
}
