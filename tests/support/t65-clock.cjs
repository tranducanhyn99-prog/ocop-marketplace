// Test-only clock loaded into the unmodified production CLI process.
const RealDate = Date;
const fixed = Number(process.env.T65_NOW);
if (!Number.isFinite(fixed)) throw new Error('T65_NOW is required');
global.Date = class extends RealDate {
  constructor(...args) { super(...(args.length ? args : [fixed])); }
  static now() { return fixed; }
};
