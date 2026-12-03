import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import LabSection from './LabSection.jsx';
import { lab } from '../data.js';

const taplog = lab[0];
const second = {
  ...taplog,
  id: 'second',
  name: 'second entry',
  line: 'Second line.',
  windowImg: {
    wide: '/assets/lab/second/window-wide.webp',
    tall: '/assets/lab/second/window-tall.webp',
  },
};
const third = { ...second, id: 'third', name: 'third entry', line: 'Third.' };

function renderSection(entries) {
  return render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<LabSection entries={entries} />} />
        <Route path="/lab/:id" element={<div>LAB ENTRY ROUTE</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

// a finger dragged sideways across the window, from one x to another
function swipe(from, to, pointerType = 'touch') {
  const win = document.querySelector('.lab-window');
  fireEvent.pointerDown(win, { pointerType, clientX: from });
  fireEvent.pointerUp(win, { pointerType, clientX: to });
  return win;
}

const shown = () =>
  screen.getByRole('tab', { selected: true }).textContent.includes('second')
    ? 'second'
    : 'taplog';

describe('LabSection', () => {
  it('names the section and links the window to the entry', () => {
    renderSection([taplog]);
    expect(
      screen.getByRole('heading', { level: 2, name: 'The Lab' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open taplog' })).toHaveAttribute(
      'href',
      '/lab/taplog',
    );
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 3, name: taplog.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(taplog.line)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open entry/i })).toHaveAttribute(
      'href',
      '/lab/taplog',
    );
    for (const { label, href } of taplog.links) {
      const link = screen.getByRole('link', {
        name: (name) => name.toLowerCase().startsWith(label.toLowerCase()),
      });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noreferrer');
      expect(link).toHaveTextContent('(opens in a new tab)');
      expect(link.querySelector('.arrow')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    }
  });

  it('shows the still picture when there is no canvas', () => {
    const { container } = renderSection([taplog]);
    expect(container.querySelector('.lab-window img')).toHaveAttribute(
      'src',
      taplog.windowImg.wide,
    );
    expect(container.querySelector('.lab-window')).not.toHaveClass(
      'has-canvas',
    );
  });

  it('gives each entry a tab, the first selected', () => {
    renderSection([taplog, second]);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveTextContent(taplog.line);
  });

  it('shows the picked entry and points the window at it', async () => {
    const user = userEvent.setup();
    const { container } = renderSection([taplog, second]);
    await user.click(screen.getByRole('tab', { name: /second entry/i }));
    expect(screen.getByRole('tab', { name: /second entry/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Second line.');
    expect(
      screen.getByText(taplog.line).closest('[role="tabpanel"]'),
    ).not.toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Open second entry' }),
    ).toHaveAttribute('href', '/lab/second');
    expect(container.querySelector('.lab-window img')).toHaveAttribute(
      'src',
      second.windowImg.wide,
    );
  });

  it('moves between tabs with the arrow keys, Home and End', async () => {
    const user = userEvent.setup();
    renderSection([taplog, second, third]);
    const [a, b, c] = screen.getAllByRole('tab');
    a.focus();
    await user.keyboard('{ArrowRight}');
    expect(b).toHaveFocus();
    expect(b).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{End}');
    expect(c).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(a).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(c).toHaveFocus();
    await user.keyboard('{Home}');
    expect(a).toHaveFocus();
    expect(a).toHaveAttribute('aria-selected', 'true');
  });

  it('swipes to the next entry leftward and back rightward, past 40 px only', () => {
    renderSection([taplog, second]);
    swipe(200, 170);
    expect(shown()).toBe('taplog');
    swipe(200, 150);
    expect(shown()).toBe('second');
    swipe(150, 200);
    expect(shown()).toBe('taplog');
  });

  it('stops at the first and the last entry', () => {
    renderSection([taplog, second]);
    swipe(150, 200);
    expect(shown()).toBe('taplog');
    swipe(200, 150);
    swipe(200, 150);
    expect(shown()).toBe('second');
  });

  it('leaves a mouse drag alone', () => {
    renderSection([taplog, second]);
    swipe(200, 100, 'mouse');
    expect(shown()).toBe('taplog');
  });

  it('does not follow the link at the end of a swipe, only on a tap', () => {
    renderSection([taplog, second]);
    fireEvent.click(swipe(200, 150));
    expect(screen.queryByText('LAB ENTRY ROUTE')).toBeNull();
    fireEvent.click(swipe(200, 195));
    expect(screen.getByText('LAB ENTRY ROUTE')).toBeInTheDocument();
  });

  // a browser may send no click at all after a swipe
  it('follows the next mouse or keyboard click after a swipe that ended without one', () => {
    const inputs = {
      mouse: (win) => fireEvent.pointerDown(win, { pointerType: 'mouse' }),
      keyboard: (win) => fireEvent.keyDown(win, { key: 'Enter' }),
    };
    for (const [input, start] of Object.entries(inputs)) {
      const { unmount } = renderSection([taplog, second]);
      const win = swipe(200, 150);
      start(win);
      fireEvent.click(win);
      expect(screen.queryByText('LAB ENTRY ROUTE'), input).not.toBeNull();
      unmount();
    }
  });
});
