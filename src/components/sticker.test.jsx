import { render } from '@testing-library/react';
import Sticker from './Sticker.jsx';
import { coil } from '../lib/coil.js';
import { lab } from '../data.js';

const { target, count } = lab[0].scene.sticker;

describe('Sticker', () => {
  it('cuts its gaps out of the coil instead of painting them the ground colour', () => {
    const { container } = render(<Sticker target={target} count={count} />);
    const masks = [...container.querySelectorAll('mask')];
    const underBridge = masks.find((m) =>
      [...m.querySelectorAll('path')].some(
        (p) => p.getAttribute('d') === coil(target, count).bridge,
      ),
    );
    const underChip = masks.find((m) =>
      m.querySelector('rect[x="43"][y="43"]'),
    );
    expect(underBridge).toBeDefined();
    expect(underChip).toBeDefined();

    const cutBy = (mask) =>
      container.querySelector(`[mask="url(#${mask.id})"]`);
    const bridge = container.querySelector('.lab-sticker__bridge');
    for (const part of container.querySelectorAll(
      '.lab-sticker__edge, .lab-sticker__turn, .lab-sticker__lead',
    )) {
      expect(cutBy(underBridge)).toContainElement(part);
      expect(cutBy(underChip)).toContainElement(part);
    }
    expect(cutBy(underBridge)).not.toContainElement(bridge);
    expect(cutBy(underChip)).toContainElement(bridge);
    expect(container.querySelector('.lab-sticker__insulation')).toBeNull();
  });
});
