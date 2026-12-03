import { render } from '@testing-library/react';
import SixfoldMark from './SixfoldMark.jsx';

describe('SixfoldMark', () => {
  it('draws one group per glyph, hidden from screen readers', () => {
    const { container } = render(<SixfoldMark text="oltenkS_lab" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelectorAll(':scope > g')).toHaveLength(11);
  });

  it('draws every line of the glyph data', () => {
    const { container } = render(<SixfoldMark text="01" />);
    expect(container.querySelectorAll('path.sixfold__line')).toHaveLength(10);
  });

  it('stays fully drawn when motion is reduced', () => {
    const { container } = render(<SixfoldMark text="oltenkS_lab" twinkle />);
    expect(container.querySelector('.is-armed, .is-plotting')).toBeNull();
  });
});
