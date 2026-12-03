// A CNF formula under construction. Literals follow the DIMACS convention:
// variable v is written as v, its negation as -v. Variables start at 1.
export class Formula {
  constructor() {
    this.variableCount = 0;
    this.clauses = [];
    this.alwaysTrue = this.newVariable();
    this.addClause(this.alwaysTrue);
  }

  newVariable() {
    return ++this.variableCount;
  }

  addClause(...literals) {
    this.clauses.push(literals);
  }
}

// X[i][j] is true if and only if guest i sits at table j.
export function createSeatingVariables(formula, guestCount, tableCount) {
  return Array.from({ length: guestCount }, () =>
    Array.from({ length: tableCount }, () => formula.newVariable()));
}
