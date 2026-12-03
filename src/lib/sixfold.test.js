import { plotGlyphs, dotSizes } from './sixfold.js';

describe('plotGlyphs', () => {
  it('plots one group per letter of oltenkS_lab', () => {
    const { glyphs } = plotGlyphs('oltenkS_lab');
    expect(glyphs).toHaveLength(11);
    glyphs.forEach((g, i) => expect(g.index).toBe(i));
  });

  it('places each glyph one advance after the last', () => {
    const e = plotGlyphs('oltenkS_lab').glyphs[3];
    const xs = [...e.ghost, ...e.lit, ...e.segments.flat()].map(([x]) => x);
    expect(Math.min(...xs)).toBeCloseTo(17.25, 5);
    expect(Math.max(...xs)).toBeCloseTo(21.25, 5);
  });

  it('frames the whole mark with half a unit to spare', () => {
    const [x, y, w, h] = plotGlyphs('oltenkS_lab').viewBox;
    expect(x).toBeCloseTo(0.25, 5);
    expect(y).toBeCloseTo(-0.5, 5);
    expect(w).toBeCloseTo(60, 5);
    expect(h).toBeCloseTo(5.330127, 5);
  });

  it('draws every line of the numbers', () => {
    const lines = plotGlyphs('01').glyphs.flatMap((g) => g.segments);
    expect(lines).toHaveLength(10);
  });

  it('skips characters the glyph data lacks, keeping their space', () => {
    const { glyphs } = plotGlyphs('0ø1');
    expect(glyphs.map((g) => g.index)).toEqual([0, 2]);
  });
});

describe('dotSizes', () => {
  it('keeps dots and lines at least 1.5 px when the mark is small', () => {
    const s = dotSizes(5);
    expect(s.lit).toBeCloseTo(0.3, 5);
    expect(s.stroke).toBeCloseTo(0.3, 5);
  });

  it('scales dots with the mark when it is large', () => {
    const s = dotSizes(20);
    expect(s.lit).toBeCloseTo(0.17, 5);
    expect(s.ghost).toBeCloseTo(0.14, 5);
  });
});
