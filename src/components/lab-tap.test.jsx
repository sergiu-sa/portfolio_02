import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LabTap from './LabTap.jsx';
import { lab } from '../data.js';

const item = lab[0];

function renderBand() {
  return render(
    <MemoryRouter>
      <LabTap item={item} />
    </MemoryRouter>,
  );
}

describe('LabTap', () => {
  it('titles the scene and leaves the name and links to its page', () => {
    renderBand();
    expect(
      screen.getByRole('heading', { level: 2, name: 'One tap, one turn' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The Lab' })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('walks through the four steps in order', () => {
    renderBand();
    const steps = within(screen.getByRole('list', { name: /how .* works/i }))
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(steps).toHaveLength(4);
    item.steps.forEach((s, i) => expect(steps[i]).toContain(s.title));
  });

  it('shows the counted screen and the rest of the app', () => {
    renderBand();
    expect(screen.getByAltText(item.scene.after.alt)).toBeInTheDocument();
    for (const f of item.scene.fan) {
      expect(screen.getByAltText(f.alt)).toBeInTheDocument();
    }
  });

  it('loads the main phone up front and the fanned screens lazily', () => {
    const { container } = renderBand();
    const main = container.querySelectorAll('.lab-tap__phone img');
    const fan = container.querySelectorAll('.lab-tap__fan img');
    expect(main).toHaveLength(2);
    expect(fan).toHaveLength(item.scene.fan.length);
    main.forEach((img) => expect(img).toHaveAttribute('loading', 'eager'));
    fan.forEach((img) => expect(img).toHaveAttribute('loading', 'lazy'));
  });

  it('is a still frame when motion is reduced', () => {
    const { container } = renderBand();
    const band = container.querySelector('.lab-tap');
    expect(band).not.toHaveClass('is-live');
    expect(band).toHaveClass('is-counted');
    for (const li of band.querySelectorAll('.lab-tap__steps li')) {
      expect(li).toHaveClass('is-on');
    }
  });
});
