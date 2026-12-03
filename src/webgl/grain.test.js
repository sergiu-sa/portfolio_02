import { initGrain } from './grain.js';

// A WebGL context that accepts every call and counts the frames drawn.
function fakeGL({ compiles = true } = {}) {
  const draws = [];
  const loseContext = vi.fn();
  const gl = new Proxy(
    {},
    {
      get(_, key) {
        if (key === 'drawArrays') return () => draws.push(1);
        if (key === 'getShaderParameter' || key === 'getProgramParameter')
          return () => compiles;
        if (key === 'getExtension') return () => ({ loseContext });
        if (typeof key === 'string' && key === key.toUpperCase()) return 0;
        return () => ({});
      },
    },
  );
  return { gl, draws, loseContext };
}

function canvasWith(gl) {
  const canvas = document.createElement('canvas');
  canvas.getContext = () => gl;
  return canvas;
}

// Stands in for gsap.ticker: run() calls every listener as a 60 Hz screen would.
function fakeTicker() {
  const fns = new Set();
  return {
    add: (fn) => fns.add(fn),
    remove: (fn) => fns.delete(fn),
    run(from, to) {
      for (let f = Math.round(from * 60); f <= Math.round(to * 60); f++)
        fns.forEach((fn) => fn(f / 60));
    },
    get size() {
      return fns.size;
    },
  };
}

// MutationObserver reports on a microtask
const settle = () => new Promise((r) => setTimeout(r, 0));
const root = document.documentElement;

beforeEach(() => root.removeAttribute('data-theme'));

describe('initGrain — moving film grain over the stage', () => {
  it('never asks for WebGL under reduced motion', () => {
    const canvas = document.createElement('canvas');
    canvas.getContext = vi.fn();
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: true });

    expect(canvas.getContext).not.toHaveBeenCalled();
    expect(ticker.size).toBe(0);
    expect(canvas).not.toHaveClass('is-on');
    stop();
  });

  it('draws 24 frames a second in the dark theme, like film', () => {
    const { gl, draws } = fakeGL();
    const canvas = canvasWith(gl);
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: false });

    ticker.run(0, 1);

    expect(draws.length).toBeGreaterThanOrEqual(24);
    expect(draws.length).toBeLessThanOrEqual(25);
    expect(canvas).toHaveClass('is-on');
    stop();
  });

  it('stops drawing while the lights are on, and starts again when they go off', async () => {
    const { gl, draws } = fakeGL();
    const canvas = canvasWith(gl);
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: false });
    ticker.run(0, 0.5);

    root.setAttribute('data-theme', 'light');
    await settle();
    const lit = draws.length;
    ticker.run(0.5, 2);

    expect(draws.length).toBe(lit);
    expect(ticker.size).toBe(0);
    expect(canvas).not.toHaveClass('is-on');

    root.removeAttribute('data-theme');
    await settle();
    ticker.run(2, 3);

    // back at 24 a second, not a burst to make up for the dark spell
    expect(draws.length - lit).toBeGreaterThanOrEqual(24);
    expect(draws.length - lit).toBeLessThanOrEqual(25);
    expect(canvas).toHaveClass('is-on');
    stop();
  });

  it('waits when the page opens with the lights on', async () => {
    root.setAttribute('data-theme', 'light');
    const { gl, draws } = fakeGL();
    const canvas = canvasWith(gl);
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: false });
    ticker.run(0, 1);

    expect(draws).toHaveLength(0);
    expect(canvas).not.toHaveClass('is-on');

    root.removeAttribute('data-theme');
    await settle();
    ticker.run(1, 2);

    expect(draws.length).toBeGreaterThan(0);
    stop();
  });

  it('stays hidden when WebGL is missing', () => {
    const canvas = canvasWith(null);
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: false });

    expect(ticker.size).toBe(0);
    expect(canvas).not.toHaveClass('is-on');
    stop();
  });

  it('stays hidden when the shader fails to compile', () => {
    const { gl, draws } = fakeGL({ compiles: false });
    const canvas = canvasWith(gl);
    const ticker = fakeTicker();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const stop = initGrain(canvas, { ticker, reduced: false });
    ticker.run(0, 1);

    expect(draws).toHaveLength(0);
    expect(canvas).not.toHaveClass('is-on');
    warn.mockRestore();
    stop();
  });

  it('hides and stops for good when the WebGL context is lost', async () => {
    const { gl, draws } = fakeGL();
    const canvas = canvasWith(gl);
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: false });
    ticker.run(0, 0.5);
    expect(draws.length).toBeGreaterThan(0);
    expect(canvas).toHaveClass('is-on');

    canvas.dispatchEvent(new Event('webglcontextlost'));
    const lost = draws.length;
    root.setAttribute('data-theme', 'light');
    await settle();
    root.removeAttribute('data-theme');
    await settle();
    ticker.run(0.5, 2);

    expect(draws.length).toBe(lost);
    expect(ticker.size).toBe(0);
    expect(canvas).not.toHaveClass('is-on');
    stop();
  });

  it('lets go of the ticker and the theme on cleanup, but keeps the context for the next mount', async () => {
    const { gl, draws, loseContext } = fakeGL();
    const canvas = canvasWith(gl);
    const ticker = fakeTicker();
    const stop = initGrain(canvas, { ticker, reduced: false });
    ticker.run(0, 0.5);
    expect(ticker.size).toBe(1);

    stop();
    expect(canvas).not.toHaveClass('is-on');
    expect(loseContext).not.toHaveBeenCalled();
    root.setAttribute('data-theme', 'light');
    await settle();
    root.removeAttribute('data-theme');
    await settle();
    const after = draws.length;
    ticker.run(0.5, 2);

    expect(draws.length).toBe(after);
    expect(ticker.size).toBe(0);
  });
});
