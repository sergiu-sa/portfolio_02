import { useId } from 'react';
import { coil } from '../lib/coil.js';

const CHIP = { x: 43, y: 43, width: 14, height: 14, rx: 2.5 };

// taplog's sticker, drawn as its coil. The turn after the count is marked
// `data-next`, so the band can light it when the tap lands.
export default function Sticker({ target, count, className = '' }) {
  const c = coil(target, count);
  // The chip and the bridge's insulation are cut out of the coil, not painted
  // over it: the stage behind the sticker is grain, which no flat fill matches.
  const uid = useId();
  const underChip = `${uid}-chip`;
  const underBridge = `${uid}-bridge`;
  return (
    <svg
      className={`lab-sticker ${className}`.trim()}
      viewBox="0 0 100 100"
      style={{ '--w': c.stroke.lit, '--w0': c.stroke.unlit }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id={underChip}>
          <rect width="100" height="100" fill="#fff" />
          <rect {...CHIP} fill="#000" />
        </mask>
        <mask id={underBridge}>
          <rect width="100" height="100" fill="#fff" />
          <path d={c.bridge} fill="none" stroke="#000" strokeWidth="4.2" />
        </mask>
      </defs>
      <g mask={`url(#${underChip})`}>
        <g mask={`url(#${underBridge})`}>
          <path className="lab-sticker__edge" d={c.edgePath} />
          {c.turns.map((t, i) => (
            <path
              key={i}
              className="lab-sticker__turn"
              d={t.d}
              pathLength="1"
              data-lit={t.lit || undefined}
              data-next={i === count || undefined}
            />
          ))}
          <path className="lab-sticker__lead" d={c.lead} />
        </g>
        <path className="lab-sticker__bridge" d={c.bridge} />
      </g>
      <rect className="lab-sticker__chip" {...CHIP} />
      <path className="lab-sticker__glint" d={c.current} pathLength="1" />
    </svg>
  );
}
