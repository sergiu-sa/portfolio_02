import { coil } from './coil.js';

describe('coil', () => {
  it('draws one turn per target step and lights one per tap', () => {
    const c = coil(8, 5);
    expect(c.turns).toHaveLength(8);
    expect(c.turns.filter((t) => t.lit)).toHaveLength(5);
  });

  it('never lights more turns than it has', () => {
    expect(coil(8, 12).turns.filter((t) => t.lit)).toHaveLength(8);
  });

  it('produces drawable paths, even for a target of one', () => {
    for (const c of [coil(8, 5), coil(1, 0)]) {
      for (const t of c.turns) expect(t.d).toMatch(/^M/);
      expect(c.edgePath).toMatch(/^M.*Z$/);
      expect(JSON.stringify(c)).not.toMatch(/NaN/);
    }
  });
});
