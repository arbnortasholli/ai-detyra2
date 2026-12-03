import { createRandom } from '../shared/random.js';

// 100 guests M1..M100. The first `maleCount` ids are male, the rest are female.
function createGuests(maleCount) {
  return Array.from({ length: 100 }, (_, i) => ({ id: `M${i + 1}`, gender: i < maleCount ? 'M' : 'F' }));
}

const base = { tableCount: 10, seatsPerTable: 10, maxGenderDifference: 3 };

const standard = {
  ...base,
  guests: createGuests(53),
  apart: [
    ['M1', 'M2'], ['M1', 'M3'], ['M2', 'M3'], ['M4', 'M60'], ['M5', 'M61'], ['M6', 'M7'],
    ['M8', 'M70'], ['M9', 'M71'], ['M10', 'M11'], ['M12', 'M80'], ['M13', 'M81'], ['M14', 'M15'],
    ['M20', 'M90'], ['M21', 'M91'], ['M22', 'M23'], ['M30', 'M99'], ['M31', 'M100'], ['M32', 'M33'],
    ['M54', 'M55'], ['M56', 'M57'],
  ],
  together: [
    ['M1', 'M54'], ['M2', 'M55'], ['M3', 'M56'], ['M16', 'M62', 'M63'], ['M17', 'M64'],
    ['M18', 'M19', 'M65', 'M66'], ['M24', 'M25', 'M26', 'M27', 'M28'], ['M40', 'M85'],
  ],
};

// Many random incompatibilities. Solvability is not known in advance.
function createDense(pairCount, seed) {
  const random = createRandom(seed);
  const groupOf = new Map(standard.together.flatMap((group, g) => group.map((id) => [id, g])));
  const pairs = new Map();
  while (pairs.size < pairCount) {
    const a = 1 + random.int(100);
    const b = 1 + random.int(100);
    const sameGroup = groupOf.has(`M${a}`) && groupOf.get(`M${a}`) === groupOf.get(`M${b}`);
    if (a < b && !sameGroup) pairs.set(`${a}-${b}`, [`M${a}`, `M${b}`]);
  }
  return { ...standard, apart: [...pairs.values()] };
}

export const scenarios = {
  standard,
  dense: createDense(600, 7),
  // M1-M2 and M2-M3 sit together, but M1 and M3 must be apart.
  contradiction: { ...standard, together: [['M1', 'M2'], ['M2', 'M3']], apart: [['M1', 'M3']] },
  // 11 guests who are all pairwise incompatible cannot fit at 10 tables.
  pigeonhole: {
    ...standard,
    together: [],
    apart: Array.from({ length: 11 }, (_, i) => i + 1)
      .flatMap((a, _, all) => all.filter((b) => b > a).map((b) => [`M${a}`, `M${b}`])),
  },
  // At most 6 males fit at each table, so at most 60 in total.
  tooManyMales: { ...standard, guests: createGuests(65), apart: [], together: [] },
};
