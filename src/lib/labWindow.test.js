import { createLabWindow } from './labWindow.js';

const PICS = [
  { wide: '/a-wide.webp', tall: '/a-tall.webp' },
  { wide: '/b-wide.webp', tall: '/b-tall.webp' },
];

// Pictures that are loaded, still loading, or blocked. A blocked or 404 picture
// counts as complete with no size, and a browser throws if asked to draw it.
const loaded = (url) => ({
  src: url,
  complete: true,
  naturalWidth: 2000,
  naturalHeight: 1125,
});
const loading = (url) => ({
  src: url,
  complete: false,
  naturalWidth: 0,
  naturalHeight: 0,
});
const blocked = (url) => ({
  src: url,
  complete: true,
  naturalWidth: 0,
  naturalHeight: 0,
});

// A canvas whose 2D context records every picture it is asked to draw.
function fakeCanvas() {
  const calls = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '',
    imageSmoothingQuality: 'low',
    setTransform() {},
    fillRect() {},
    drawImage(img, sx, sy, sw, sh, dx, dy, dw) {
      calls.push({ src: img.src, alpha: this.globalAlpha, dx, dw });
    },
  };
  const canvas = {
    clientWidth: 970,
    clientHeight: 441,
    width: 0,
    height: 0,
    getContext: () => ctx,
  };
  return { canvas, calls };
}

function run(win, from, to) {
  for (let t = from + 16; t <= to; t += 16) win.tick(t);
}

const allShow = (calls, src) =>
  calls.every((c) => c.src === src && c.alpha === 1);

describe('createLabWindow', () => {
  it('ends a change with every pane on the new entry', () => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, { pictures: PICS, load: loaded });
    win.tick(0);
    win.setActive(1, 1);
    run(win, 0, 1400);
    calls.length = 0;
    win.resize();
    expect(calls).toHaveLength(15);
    expect(allShow(calls, '/b-wide.webp')).toBe(true);
  });

  it('shows both entries part way through a change', () => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, { pictures: PICS, load: loaded });
    win.tick(0);
    win.setActive(1, 1);
    run(win, 0, 500);
    calls.length = 0;
    win.tick(516);
    expect(new Set(calls.map((c) => c.src))).toEqual(
      new Set(['/a-wide.webp', '/b-wide.webp']),
    );
  });

  it('lands on the latest pick when a change interrupts a change', () => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, { pictures: PICS, load: loaded });
    win.tick(0);
    win.setActive(1, 1);
    run(win, 0, 300);
    win.setActive(0, -1);
    run(win, 300, 1700);
    calls.length = 0;
    win.resize();
    expect(calls).toHaveLength(15);
    expect(allShow(calls, '/a-wide.webp')).toBe(true);
  });

  it('keeps the active entry when it switches to the phone grid mid-change', () => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, { pictures: PICS, load: loaded });
    win.tick(0);
    win.setActive(1, 1);
    run(win, 0, 300);
    calls.length = 0;
    win.setNarrow(true);
    expect(calls).toHaveLength(12);
    expect(allShow(calls, '/b-tall.webp')).toBe(true);
  });

  it('opens onto almost the whole picture on hover, and closes again', () => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, { pictures: PICS, load: loaded });
    win.tick(0);
    win.setHover(true);
    run(win, 0, 2000);
    calls.length = 0;
    win.resize();
    expect(Math.max(...calls.map((c) => c.dw))).toBeGreaterThan(900);

    win.setHover(false);
    run(win, 2000, 4000);
    calls.length = 0;
    win.resize();
    for (const c of calls) expect(c.dw).toBeCloseTo(194, 0);
  });

  it('swaps at once when motion is reduced', () => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, {
      pictures: PICS,
      load: loaded,
      reduced: true,
    });
    calls.length = 0;
    win.setActive(1, 1);
    expect(calls).toHaveLength(15);
    expect(allShow(calls, '/b-wide.webp')).toBe(true);
  });

  it.each([
    ['loading', loading],
    ['blocked', blocked],
  ])('never throws or draws while its pictures are %s', (_, load) => {
    const { canvas, calls } = fakeCanvas();
    const win = createLabWindow(canvas, { pictures: PICS, load });
    expect(() => {
      win.tick(0);
      win.setActive(1, 1);
      run(win, 0, 320);
    }).not.toThrow();
    expect(calls).toHaveLength(0);
  });
});
