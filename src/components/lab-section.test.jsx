import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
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
      <LabSection entries={entries} />
    </MemoryRouter>,
  );
}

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
    for (const [name, href] of [
      [/guide/i, taplog.guide],
      [/code/i, taplog.repo],
    ]) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noreferrer');
      expect(link).toHaveTextContent('(opens in a new tab)');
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
});
