// LabSection and LabWindow read reduced motion once on import, and the test
// setup reports it on, so these tests turn motion on before anything is imported.
// The window's engine is a stand-in that records what the section asks of it.
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import LabSection from './LabSection.jsx';
import { createLabWindow } from '../lib/labWindow.js';
import { lab } from '../data.js';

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

vi.mock('../lib/labWindow.js', () => ({ createLabWindow: vi.fn() }));

const taplog = lab[0];
const second = {
  ...taplog,
  id: 'second',
  name: 'second entry',
  line: 'Second line.',
};

const engine = {
  tick: vi.fn(),
  setActive: vi.fn(),
  setHover: vi.fn(),
  setNarrow: vi.fn(),
  resize: vi.fn(),
  destroy: vi.fn(),
};

function renderSection(entries) {
  return render(
    <MemoryRouter>
      <LabSection entries={entries} />
    </MemoryRouter>,
  );
}

// where the panel slid in from, by its first keyframe
const slidFrom = () =>
  Element.prototype.animate.mock.calls.at(-1)[0][0].transform;

describe('LabSection with motion on', () => {
  beforeEach(() => {
    Object.values(engine).forEach((fn) => fn.mockClear());
    createLabWindow.mockReturnValue(engine);
    // a context, so the window builds its engine instead of showing the still
    HTMLCanvasElement.prototype.getContext = () => ({});
    vi.spyOn(ScrollTrigger, 'create').mockReturnValue({ kill() {} });
    Element.prototype.animate = vi.fn();
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
    delete Element.prototype.animate;
    vi.restoreAllMocks();
  });

  it('turns the window and slides the text forward when the arrows wrap past the last tab', async () => {
    const user = userEvent.setup();
    renderSection([taplog, second]);
    const [first, last] = screen.getAllByRole('tab');
    await user.click(last);
    expect(engine.setActive).toHaveBeenLastCalledWith(1, 1);
    expect(slidFrom()).toBe('translateX(18px)');

    await user.keyboard('{ArrowRight}');
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(engine.setActive).toHaveBeenLastCalledWith(0, 1);
    expect(slidFrom()).toBe('translateX(18px)');
  });

  it('turns the window and slides the text back when the arrows wrap past the first tab', async () => {
    const user = userEvent.setup();
    renderSection([taplog, second]);
    const [first, last] = screen.getAllByRole('tab');
    first.focus();
    await user.keyboard('{ArrowLeft}');
    expect(last).toHaveAttribute('aria-selected', 'true');
    expect(engine.setActive).toHaveBeenLastCalledWith(1, -1);
    expect(slidFrom()).toBe('translateX(-18px)');
  });

  it('stays open while it has keyboard focus, after the mouse leaves', () => {
    renderSection([taplog, second]);
    const win = screen.getByRole('link', { name: 'Open taplog' });
    fireEvent.pointerEnter(win, { pointerType: 'mouse' });
    win.focus();
    fireEvent.pointerLeave(win, { pointerType: 'mouse' });
    expect(engine.setHover).not.toHaveBeenCalledWith(false);
    win.blur();
    expect(engine.setHover).toHaveBeenLastCalledWith(false);
  });

  it('stays open while the mouse rests on it, after keyboard focus leaves', () => {
    renderSection([taplog, second]);
    const win = screen.getByRole('link', { name: 'Open taplog' });
    win.focus();
    fireEvent.pointerEnter(win, { pointerType: 'mouse' });
    win.blur();
    expect(engine.setHover).not.toHaveBeenCalledWith(false);
    fireEvent.pointerLeave(win, { pointerType: 'mouse' });
    expect(engine.setHover).toHaveBeenLastCalledWith(false);
  });
});
