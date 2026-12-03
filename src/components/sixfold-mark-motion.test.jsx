// SixfoldMark reads reduced motion once on import, and the test setup reports
// it on, so these tests turn motion on before anything is imported.
import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SixfoldMark from './SixfoldMark.jsx';

vi.hoisted(() => {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
});

const frames = (n) =>
  new Promise((done) => {
    const step = (left) =>
      left ? requestAnimationFrame(() => step(left - 1)) : done();
    step(n);
  });

describe('SixfoldMark with motion on', () => {
  beforeEach(() => {
    // jsdom puts everything at the top of the page, where the scroll reveal
    // plots at once; holding it off shows what the mark does on its own
    vi.spyOn(ScrollTrigger, 'create').mockReturnValue({ kill() {} });
  });

  afterEach(() => vi.restoreAllMocks());

  it('waits for the scroll even when StrictMode runs its effects twice', async () => {
    const { container } = render(
      <StrictMode>
        <SixfoldMark text="01" plotKey={0} />
      </StrictMode>,
    );
    await frames(2);
    expect(container.querySelector('svg')).not.toHaveClass('is-plotting');
  });

  it('plots again when its key changes', async () => {
    const view = render(<SixfoldMark text="01" plotKey={0} />);
    view.rerender(<SixfoldMark text="01" plotKey={1} />);
    await frames(2);
    expect(view.container.querySelector('svg')).toHaveClass('is-plotting');
  });
});
