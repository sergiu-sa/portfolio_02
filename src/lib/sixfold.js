// Sixfold, the dot-and-line face drawn for the lab, plotted from its glyph data
// (SIL OFL 1.1, https://github.com/sergiu-sa/lab_oltenkS). Each glyph is lines
// between fixed points of a hexagon lattice, plus the hollow points it leaves unused.
import data from './sixfold-glyphs.json';

const HEIGHT = 4.330127; // the lattice's lowest row, where descenders end
const PAD = 0.5;

export function plotGlyphs(text) {
  const glyphs = [];
  let minX = Infinity;
  let maxX = -Infinity;

  Array.from(text).forEach((ch, index) => {
    const g = data.glyphs[ch];
    if (!g) return;
    const ox = index * data.advance + data.advance / 2;
    const shift = ([x, y]) => [x + ox, y];
    const glyph = {
      index,
      ghost: g.ghost.map(shift),
      lit: g.lit.map(shift),
      segments: g.segments.map((s) => s.map(shift)),
    };
    for (const [x] of [
      ...glyph.ghost,
      ...glyph.lit,
      ...glyph.segments.flat(),
    ]) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    glyphs.push(glyph);
  });

  return {
    viewBox: [minX - PAD, -PAD, maxX - minX + 2 * PAD, HEIGHT + 2 * PAD],
    glyphs,
  };
}

// Sizes in glyph units for a mark drawn at `u` pixels per unit: dots and lines
// never drop below about 1.5 px, so a small mark stays legible.
export function dotSizes(u) {
  return {
    lit: Math.max(1.5, 0.17 * u) / u,
    ghost: Math.max(1.3, 0.14 * u) / u,
    stroke: Math.max(1.5, 0.15 * u) / u,
    ghostStroke: Math.max(0.9, 0.045 * u) / u,
  };
}
