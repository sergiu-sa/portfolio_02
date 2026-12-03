import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import LabPage from './LabPage.jsx';
import { labById } from '../data.js';

const item = labById.taplog;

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

  it('links out to the guide and the code in a new tab', () => {
    renderAt('/lab/taplog');
    for (const [name, href] of [
      [/guide/i, item.guide],
      [/code/i, item.repo],
    ]) {
      for (const link of screen.getAllByRole('link', { name })) {
        expect(link).toHaveAttribute('href', href);
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noreferrer');
      }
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
