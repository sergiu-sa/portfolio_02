// Sixfold, the dot-and-line face drawn for the lab, plotted from its glyph data
// (SIL OFL 1.1, see public/fonts/sixfold/OFL.txt). Each glyph is lines between
// fixed points of a hexagon lattice, plus the hollow points it leaves unused.
import data from './sixfold-glyphs.json';

const HEIGHT = 4.330127; // the lattice's lowest row, where descenders end
const PAD = 0.5;
// one line of the mark to the next: every point, the i's dot included, sits
// inside the lattice, so this is its height plus a gap of about half of it
const LINE = 6.5;

// A newline starts the next line back at the left; a space takes the face's
// own word gap, narrower than a glyph.
export function plotGlyphs(text) {
  const glyphs = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let x = 0;
  let line = 0;

  Array.from(text).forEach((ch, index) => {
    if (ch === '\n') {
      x = 0;
      line += 1;
      return;
    }
    const g = data.glyphs[ch];
    if (!g) {
      x += ch === ' ' ? data.space : data.advance;
      return;
    }
    const ox = x + data.advance / 2;
    const oy = line * LINE;
    const shift = ([px, py]) => [px + ox, py + oy];
    const glyph = {
      index,
      ghost: g.ghost.map(shift),
      lit: g.lit.map(shift),
      segments: g.segments.map((s) => s.map(shift)),
    };
    for (const [px] of [
      ...glyph.ghost,
      ...glyph.lit,
      ...glyph.segments.flat(),
    ]) {
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
    }
    glyphs.push(glyph);
    x += data.advance;
  });

  return {
    viewBox: [
      minX - PAD,
      -PAD,
      maxX - minX + 2 * PAD,
      HEIGHT + line * LINE + 2 * PAD,
    ],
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
