import {
  GRID,
  edges,
  cover,
  paneRegion,
  replyFrame,
  openWeights,
  springStep,
} from './windowGrid.js';

describe('edges', () => {
  it('splits a length in proportion to the weights', () => {
    expect(edges([1, 1, 2], 100)).toEqual([0, 25, 50, 100]);
  });
});

describe('cover', () => {
  it('fills a tall window with a wide picture by its height', () => {
    const c = cover(2000, 1125, 301, 379);
    expect(c.bh).toBe(379);
    expect(c.oy).toBe(0);
    expect(c.bw).toBeCloseTo(673.78, 2);
    expect(c.ox).toBeCloseTo(-186.39, 2);
  });

  it('fills a wide window with a tall picture by its width', () => {
    const c = cover(1000, 1250, 970, 441);
    expect(c.bw).toBe(970);
    expect(c.ox).toBe(0);
    expect(c.bh).toBeCloseTo(1212.5, 5);
    expect(c.oy).toBeCloseTo(-385.75, 5);
  });
});

describe('paneRegion', () => {
  const pane = { c: 0, r: 0, cols: 5, rows: 3, W: 970, H: 441 };

  it('shows its own slice when the grid is at rest', () => {
    expect(paneRegion({ ...pane, x: 0, y: 0, w: 194, h: 147 })).toEqual({
      x: 0,
      y: 0,
      w: 194,
      h: 147,
    });
  });

  it('magnifies its slice when the pane is widened', () => {
    expect(paneRegion({ ...pane, x: 0, y: 0, w: 388, h: 147 })).toEqual({
      x: 0,
      y: 36.75,
      w: 194,
      h: 73.5,
    });
  });

  it('shows exactly what is behind it when the window is opened', () => {
    expect(
      paneRegion({ ...pane, c: 1, x: 200, y: 0, w: 300, h: 147, still: 1 }),
    ).toEqual({ x: 200, y: 0, w: 300, h: 147 });
  });
});

describe('replyFrame', () => {
  const grids = [GRID.wide, GRID.narrow];

  it('starts on the old entry and ends on the new, at rest', () => {
    for (const g of grids) {
      for (const dir of [1, -1]) {
        const start = replyFrame(0, { ...g, dir });
        const end = replyFrame(1, { ...g, dir });
        expect(start.mix.every((m) => m === 0)).toBe(true);
        expect(start.mix).toHaveLength(g.cols * g.rows);
        expect(end.mix.every((m) => m === 1)).toBe(true);
        for (const d of [...end.colDelta, ...end.rowDelta]) {
          expect(Math.abs(d)).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('turns the side you head to first, and the other side answers', () => {
    const mixAt = (dir) => replyFrame(0.4, { cols: 5, rows: 3, dir }).mix;
    const column = (mix, c) => [0, 1, 2].map((r) => mix[r * 5 + c]);

    const right = mixAt(1);
    for (const c of [3, 4]) {
      for (const m of column(right, c)) expect(m).toBeGreaterThan(0.5);
    }
    for (const c of [0, 1]) {
      for (const m of column(right, c)) expect(m).toBe(0);
    }

    const left = mixAt(-1);
    for (const c of [0, 1]) {
      for (const m of column(left, c)) expect(m).toBeGreaterThan(0.5);
    }
    for (const c of [3, 4]) {
      for (const m of column(left, c)) expect(m).toBe(0);
    }
  });
});

describe('openWeights', () => {
  it('gives the middle column and row almost all the window', () => {
    expect(openWeights(5, 3)).toEqual({
      cols: [0.08, 0.08, 14, 0.08, 0.08],
      rows: [0.08, 14, 0.08],
    });
  });

  it('opens both middle rows when the row count is even', () => {
    expect(openWeights(3, 4).rows).toEqual([0.08, 14, 14, 0.08]);
  });
});

describe('springStep', () => {
  it('settles on its target without overshooting', () => {
    for (const dt of [1 / 120, 1 / 60, 0.034]) {
      let x = 0;
      let v = 0;
      let highest = 0;
      for (let i = 0; i < Math.ceil(4 / dt); i++) {
        [x, v] = springStep(x, v, 1, dt);
        highest = Math.max(highest, x);
      }
      expect(highest).toBeLessThanOrEqual(1 + 1e-6);
      expect(Math.abs(x - 1)).toBeLessThan(1e-3);
    }
  });
});
