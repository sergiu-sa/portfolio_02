import {
  render,
  screen,
  within,
  waitFor,
  fireEvent,
  act,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import LabPage from './LabPage.jsx';
import { labById } from '../data.js';

const item = labById.taplog;
const symmetry = labById.symmetry;
const keyName = (k) => `${k.key} ${k.label}`;

// What the poster's sketch leaves on its window once it runs: press() does what
// a key does, isOn() says whether a key is on, frameCount counts drawn frames.
function fakeSketch(win, { frames = 1 } = {}) {
  const on = new Set(['0']);
  win.frameCount = frames;
  win.press = vi.fn((k) => {
    if (k === '0' || /[1-5]/.test(k)) {
      for (const m of ['0', '1', '2', '3', '4', '5']) on.delete(m);
      on.add(k);
    } else if (on.has(k)) on.delete(k);
    else on.add(k);
  });
  win.isOn = (k) => on.has(k);
  win.noLoop = vi.fn();
  win.loop = vi.fn();
  return win;
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/lab/:id" element={<LabPage />} />
        <Route path="/ledger" element={<div>LEDGER ROUTE</div>} />
        <Route path="/" element={<div>HOME ROUTE</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LabPage', () => {
  it('renders the project name as the page heading', () => {
    renderAt('/lab/taplog');
    expect(
      screen.getByRole('heading', { level: 1, name: item.name }),
    ).toBeInTheDocument();
  });

  it('opens with the tap scene', () => {
    renderAt('/lab/taplog');
    expect(
      screen.getByRole('heading', { level: 2, name: 'One tap, one turn' }),
    ).toBeInTheDocument();
    for (const shot of item.scene.fan) {
      expect(screen.getByAltText(shot.alt)).toBeInTheDocument();
    }
    expect(screen.getAllByRole('list', { name: /how .* works/i })).toHaveLength(
      1,
    );
  });

  it('walks through the four steps', () => {
    renderAt('/lab/taplog');
    const steps = within(
      screen.getByRole('list', { name: /how .* works/i }),
    ).getAllByRole('listitem');
    expect(steps).toHaveLength(4);
  });

  it('titles the gallery from the entry', () => {
    const was = item.galleryTitle;
    // another entry's title, swapped in for one render
    item.galleryTitle = 'Inside the poster';
    try {
      renderAt('/lab/taplog');
      expect(
        screen.getByRole('heading', { level: 2, name: 'Inside the poster' }),
      ).toBeInTheDocument();
    } finally {
      item.galleryTitle = was;
    }
  });

  it('captions every gallery block', () => {
    renderAt('/lab/taplog');
    for (const tile of item.gallery) {
      expect(screen.getByText(tile.title)).toBeInTheDocument();
      expect(screen.getByAltText(tile.alt)).toBeInTheDocument();
    }
  });

  it('prints the write-up and the stack', () => {
    renderAt('/lab/taplog');
    for (const para of item.brief) {
      expect(screen.getByText(para)).toBeInTheDocument();
    }
    for (const tool of item.stack) {
      expect(screen.getByText(tool)).toBeInTheDocument();
    }
  });

  it("links out to the entry's own links in a new tab", () => {
    for (const entry of [item, symmetry]) {
      const { unmount } = renderAt(`/lab/${entry.id}`);
      for (const { label, href } of entry.links) {
        const links = screen.getAllByRole('link', {
          name: (name) => name.toLowerCase().startsWith(label.toLowerCase()),
        });
        expect(links.length).toBeGreaterThan(0);
        for (const link of links) {
          expect(link).toHaveAttribute('href', href);
          expect(link).toHaveAttribute('target', '_blank');
          expect(link).toHaveAttribute('rel', 'noreferrer');
          expect(link).toHaveTextContent('(opens in a new tab)');
          expect(link.querySelector('.arrow')).toHaveAttribute(
            'aria-hidden',
            'true',
          );
        }
      }
      unmount();
    }
  });

  it('sends an unknown lab id to the ledger', () => {
    renderAt('/lab/nope');
    expect(screen.getByText('LEDGER ROUTE')).toBeInTheDocument();
  });

  it('sends an id that only every object has to the ledger', () => {
    renderAt('/lab/constructor');
    expect(screen.getByText('LEDGER ROUTE')).toBeInTheDocument();
  });

  it('names the tab after the project', () => {
    renderAt('/lab/taplog');
    expect(document.title).toBe('taplog // Sergiu Sarbu');
  });
});

describe('LabPage for a poster', () => {
  const { poster } = symmetry;
  const frameTitle = `${symmetry.name}, running live`;
  const statusOf = (container) =>
    within(container.querySelector('.lab-poster')).getByRole('status');
  // the poster running, with a sketch in its frame that the poll has seen
  function goLive() {
    fireEvent.click(screen.getByRole('button', { name: /run the poster/i }));
    const sketch = fakeSketch(screen.getByTitle(frameTitle).contentWindow);
    act(() => vi.advanceTimersByTime(250));
    return sketch;
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens on the poster, with no tap scene and no gallery', () => {
    const { container } = renderAt('/lab/symmetry');
    expect(screen.getByAltText(poster.still.alt)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: /how .* works/i })).toBeNull();
    expect(container.querySelector('.lab-bento')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 2, name: "How it's built" }),
    ).toBeInTheDocument();
  });

  it("plots the poster's name in Sixfold and keeps it as text for screen readers", () => {
    renderAt('/lab/symmetry');
    const h1 = screen.getByRole('heading', { level: 1, name: symmetry.name });
    expect(h1.querySelector('svg.sixfold')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('lists the keys under the poster, as buttons', () => {
    renderAt('/lab/symmetry');
    const keys = screen.getByRole('group', { name: poster.title });
    for (const k of poster.keys) {
      expect(
        within(keys).getByRole('button', { name: keyName(k) }),
      ).toBeInTheDocument();
    }
  });

  it('runs the live poster only when asked', async () => {
    const user = userEvent.setup();
    renderAt('/lab/symmetry');
    expect(document.querySelector('iframe')).toBeNull();
    await user.click(screen.getByRole('button', { name: /run the poster/i }));
    expect(screen.getByTitle(`${symmetry.name}, running live`)).toHaveAttribute(
      'src',
      poster.live,
    );
    expect(screen.getByRole('button', { name: /stop/i })).toHaveFocus();
  });

  it("presses the sketch's own keys from the buttons and lights the ones that are on", async () => {
    const user = userEvent.setup();
    renderAt('/lab/symmetry');
    await user.click(screen.getByRole('button', { name: /run the poster/i }));
    const sketch = fakeSketch(
      screen.getByTitle(`${symmetry.name}, running live`).contentWindow,
    );
    const reply = screen.getByRole('button', { name: '2 reply' });
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: keyName(poster.keys[0]) }),
      ).toHaveAttribute('aria-pressed', 'true'),
    );
    await user.click(reply);
    expect(sketch.press).toHaveBeenLastCalledWith('2');
    await waitFor(() => expect(reply).toHaveAttribute('aria-pressed', 'true'));
  });

  it('takes the keys typed while a key button has focus', async () => {
    const user = userEvent.setup();
    renderAt('/lab/symmetry');
    await user.click(screen.getByRole('button', { name: /run the poster/i }));
    const sketch = fakeSketch(
      screen.getByTitle(`${symmetry.name}, running live`).contentWindow,
    );
    screen.getByRole('button', { name: '2 reply' }).focus();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: keyName(poster.keys[0]) }),
      ).toHaveAttribute('aria-pressed', 'true'),
    );
    await user.keyboard('d');
    expect(sketch.press).toHaveBeenLastCalledWith('d');
  });

  it('runs the poster from a key, and presses that key once the poster is ready', () => {
    vi.useFakeTimers();
    renderAt('/lab/symmetry');
    fireEvent.click(screen.getByRole('button', { name: '3 waves' }));
    const sketch = fakeSketch(screen.getByTitle(frameTitle).contentWindow, {
      frames: 0,
    });
    act(() => vi.advanceTimersByTime(1000));
    expect(sketch.press).not.toHaveBeenCalled();
    sketch.frameCount = 1;
    act(() => vi.advanceTimersByTime(250));
    expect(sketch.press).toHaveBeenCalledWith('3');
  });

  it('presses a key that waited for the load before a key pressed once the poster is ready', () => {
    vi.useFakeTimers();
    renderAt('/lab/symmetry');
    fireEvent.click(screen.getByRole('button', { name: '3 waves' }));
    // the sketch is ready, and the poll hasn't seen it yet
    const sketch = fakeSketch(screen.getByTitle(frameTitle).contentWindow);
    fireEvent.click(screen.getByRole('button', { name: '4 swing' }));
    act(() => vi.advanceTimersByTime(250));
    expect(sketch.press.mock.calls.map(([k]) => k)).toEqual(['3', '4']);
    expect(screen.getByRole('button', { name: '4 swing' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('presses every key pressed while the poster loads, in order', () => {
    vi.useFakeTimers();
    renderAt('/lab/symmetry');
    for (const k of ['d', 'r']) {
      const { label } = poster.keys.find((p) => p.key === k);
      fireEvent.click(screen.getByRole('button', { name: `${k} ${label}` }));
    }
    const sketch = fakeSketch(screen.getByTitle(frameTitle).contentWindow);
    act(() => vi.advanceTimersByTime(250));
    expect(sketch.press.mock.calls.map(([k]) => k)).toEqual(['d', 'r']);
  });

  it('ignores a key held down, which would switch a toggle on and off', () => {
    vi.useFakeTimers();
    renderAt('/lab/symmetry');
    const sketch = goLive();
    const key = screen.getByRole('button', { name: 'd tunnel' });
    fireEvent.keyDown(key, { key: 'd' });
    fireEvent.keyDown(key, { key: 'd', repeat: true });
    expect(sketch.press.mock.calls).toEqual([['d']]);
  });

  it('says what the poster is doing in one status line that is always there', () => {
    vi.useFakeTimers();
    const { container } = renderAt('/lab/symmetry');
    const status = statusOf(container);
    expect(status).toHaveTextContent(/^$/);
    fireEvent.click(screen.getByRole('button', { name: /run the poster/i }));
    expect(status).toHaveTextContent('Loading the poster');
    fakeSketch(screen.getByTitle(frameTitle).contentWindow);
    act(() => vi.advanceTimersByTime(250));
    expect(status).toHaveTextContent('The poster is running');
    fireEvent.click(screen.getByRole('button', { name: /stop/i }));
    expect(status).toHaveTextContent(/^$/);
  });

  it('goes back to the still when a link inside the poster takes its frame elsewhere', () => {
    vi.useFakeTimers();
    const { container } = renderAt('/lab/symmetry');
    const sketch = goLive();
    screen.getByTitle(frameTitle).focus();
    // the page the frame went to has no sketch on it
    delete sketch.press;
    act(() => vi.advanceTimersByTime(250));
    expect(document.querySelector('iframe')).toBeNull();
    expect(
      screen.getByRole('button', { name: /run the poster/i }),
    ).toHaveFocus();
    expect(statusOf(container)).toHaveTextContent('The poster stopped');
  });

  it('gives up after 15 seconds without a sketch, and says so', () => {
    vi.useFakeTimers();
    const { container } = renderAt('/lab/symmetry');
    fireEvent.click(screen.getByRole('button', { name: /run the poster/i }));
    act(() => vi.advanceTimersByTime(14000));
    expect(document.querySelector('iframe')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1500));
    expect(document.querySelector('iframe')).toBeNull();
    const failed = "The live poster didn't load. Try running it again.";
    expect(screen.getByText(failed, { selector: 'p' })).toBeInTheDocument();
    expect(statusOf(container)).toHaveTextContent(failed);
  });

  it('gives a poster whose page has loaded another 15 seconds to draw', () => {
    vi.useFakeTimers();
    renderAt('/lab/symmetry');
    fireEvent.click(screen.getByRole('button', { name: /run the poster/i }));
    act(() => vi.advanceTimersByTime(10000));
    fireEvent.load(screen.getByTitle(frameTitle));
    act(() => vi.advanceTimersByTime(14000));
    expect(document.querySelector('iframe')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1500));
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('keeps the frame out of reach while it is invisible, until the sketch has drawn', () => {
    vi.useFakeTimers();
    renderAt('/lab/symmetry');
    fireEvent.click(screen.getByRole('button', { name: /run the poster/i }));
    const frame = screen.getByTitle(frameTitle);
    expect(frame).toHaveAttribute('inert');
    fakeSketch(frame.contentWindow);
    act(() => vi.advanceTimersByTime(250));
    expect(frame).not.toHaveAttribute('inert');
  });

  it('pauses the sketch while the poster is off screen', () => {
    vi.useFakeTimers();
    let watch;
    vi.spyOn(ScrollTrigger, 'create').mockImplementation((vars) => {
      watch = vars;
      return { isActive: true, kill() {} };
    });
    renderAt('/lab/symmetry');
    const sketch = goLive();
    watch.onToggle({ isActive: false });
    expect(sketch.noLoop).toHaveBeenCalledTimes(1);
    watch.onToggle({ isActive: true });
    expect(sketch.loop).toHaveBeenCalledTimes(1);
  });

  it('pauses at once if the visitor scrolled away while the poster loaded', () => {
    vi.useFakeTimers();
    vi.spyOn(ScrollTrigger, 'create').mockReturnValue({
      isActive: false,
      kill() {},
    });
    renderAt('/lab/symmetry');
    const sketch = goLive();
    expect(sketch.noLoop).toHaveBeenCalledTimes(1);
  });

  it('names the keys once: the group, not a second region around the poster', () => {
    renderAt('/lab/symmetry');
    expect(
      screen.getByRole('group', { name: poster.title }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: poster.title })).toBeNull();
  });

  it('stops the poster and goes back to the still', async () => {
    const user = userEvent.setup();
    renderAt('/lab/symmetry');
    await user.click(screen.getByRole('button', { name: /run the poster/i }));
    await user.click(screen.getByRole('button', { name: /stop/i }));
    expect(document.querySelector('iframe')).toBeNull();
    expect(
      screen.getByRole('button', { name: /run the poster/i }),
    ).toHaveFocus();
  });
});
