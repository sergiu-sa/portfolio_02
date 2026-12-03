import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { plotGlyphs, dotSizes } from '../lib/sixfold.js';

gsap.registerPlugin(ScrollTrigger);

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Sizes for a mark about 10 px per unit, until it is measured.
const START = dotSizes(10);

function plot(svg) {
  svg.classList.remove('is-plotting');
  svg.classList.add('is-armed');
  // commit the hidden state first, or the transitions have nothing to run from
  svg.getBoundingClientRect();
  requestAnimationFrame(() => {
    svg.classList.add('is-plotting');
    svg.classList.remove('is-armed');
  });
}

// A word drawn in Sixfold: the hollow points appear, the lit points pop, then the
// lines draw between them. Decorative only, so its text must be given another way.
export default function SixfoldMark({
  text,
  className = '',
  step = 45,
  plotKey,
  twinkle = false,
}) {
  const ref = useRef(null);
  const { viewBox, glyphs } = useMemo(() => plotGlyphs(text), [text]);

  useLayoutEffect(() => {
    const svg = ref.current;
    const size = () => {
      const width = svg.getBoundingClientRect().width;
      if (!width) return;
      const s = dotSizes(width / viewBox[2]);
      svg
        .querySelectorAll('.sixfold__dot')
        .forEach((c) => c.setAttribute('r', s.lit));
      svg
        .querySelectorAll('.sixfold__ghost')
        .forEach((c) => c.setAttribute('r', s.ghost));
      svg.style.setProperty('--sw', s.stroke);
      svg.style.setProperty('--gw', s.ghostStroke);
    };
    size();
    const resizes =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(size);
    resizes?.observe(svg);
    if (REDUCED) return () => resizes?.disconnect();

    svg.classList.add('is-armed');
    const reveal = ScrollTrigger.create({
      trigger: svg,
      start: 'top 90%',
      once: true,
      onEnter: () => plot(svg),
    });
    return () => {
      resizes?.disconnect();
      reveal.kill();
    };
  }, [viewBox]);

  // compares keys rather than skipping the first run: StrictMode runs effects
  // twice in dev, and a mount flag would plot before the scroll does
  const lastKey = useRef(plotKey);
  useEffect(() => {
    if (lastKey.current === plotKey) return;
    lastKey.current = plotKey;
    if (!REDUCED) plot(ref.current);
  }, [plotKey]);

  useEffect(() => {
    if (!twinkle || REDUCED) return;
    const svg = ref.current;
    let onScreen = false;
    const watch = ScrollTrigger.create({
      trigger: svg,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        onScreen = self.isActive;
      },
    });
    const lights = new Set();
    const every = setInterval(() => {
      if (!onScreen || document.hidden) return;
      const ghosts = svg.querySelectorAll('.sixfold__ghost');
      const ghost = ghosts[Math.floor(Math.random() * ghosts.length)];
      if (!ghost) return;
      ghost.classList.add('is-lit');
      const off = setTimeout(() => {
        ghost.classList.remove('is-lit');
        lights.delete(off);
      }, 1400);
      lights.add(off);
    }, 1700);
    return () => {
      clearInterval(every);
      lights.forEach(clearTimeout);
      watch.kill();
    };
  }, [twinkle]);

  return (
    <svg
      ref={ref}
      className={`sixfold ${className}`.trim()}
      viewBox={viewBox.join(' ')}
      style={{ '--step': `${step}ms` }}
      aria-hidden="true"
      focusable="false"
    >
      {glyphs.map((g) => (
        <g key={g.index} style={{ '--i': g.index }}>
          {g.ghost.map(([x, y]) => (
            <circle
              key={`${x} ${y}`}
              className="sixfold__ghost"
              cx={x}
              cy={y}
              r={START.ghost}
            />
          ))}
          {g.segments.map(([[x1, y1], [x2, y2]], j) => (
            <path
              key={`${x1} ${y1} ${x2} ${y2}`}
              className="sixfold__line"
              d={`M${x1} ${y1}L${x2} ${y2}`}
              pathLength="1"
              style={{ '--j': j }}
            />
          ))}
          {g.lit.map(([x, y]) => (
            <circle
              key={`${x} ${y}`}
              className="sixfold__dot"
              cx={x}
              cy={y}
              r={START.lit}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
