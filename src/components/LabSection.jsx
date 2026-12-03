import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import LabWindow from './LabWindow.jsx';
import SixfoldMark from './SixfoldMark.jsx';
import { labIntro } from '../data.js';

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pad = (n) => String(n).padStart(2, '0');

function EntryLabel({ item, index, plotKey, heading = false }) {
  return (
    <>
      <SixfoldMark
        text={pad(index + 1)}
        className="lab-section__num"
        step={70}
        plotKey={plotKey}
      />
      {heading ? (
        <h3 className="lab-section__name">{item.name}</h3>
      ) : (
        <span className="lab-section__name">{item.name}</span>
      )}
      <span className="lab-section__kind">
        {item.kind} · {item.year}
      </span>
    </>
  );
}

function Panel({ item, ...rest }) {
  return (
    <div className="lab-section__panel" {...rest}>
      <p className="lab-section__line">{item.line}</p>
      <div className="lab-section__links">
        <Link className="btn" to={`/lab/${item.id}`}>
          OPEN ENTRY{' '}
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </Link>
        {[
          ['GUIDE', item.guide],
          ['CODE', item.repo],
        ].map(([label, href]) => (
          <a
            key={label}
            className="btn btn--ghost"
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            {label}{' '}
            <span className="arrow" aria-hidden="true">
              ↗
            </span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ))}
      </div>
    </div>
  );
}

// The home page's Lab: personal projects, one window that each entry plays
// through, and below it one tab per entry (just the entry, while there is one).
export default function LabSection({ entries }) {
  const [active, setActive] = useState(0);
  // which way the visitor moved: wrapping past the last tab is still forward
  const [dir, setDir] = useState(0);
  const [plays, setPlays] = useState(() => entries.map(() => 0));
  const sectionRef = useRef(null);
  const tabsRef = useRef([]);
  const markerRef = useRef(null);
  const shownRef = useRef(0);
  const many = entries.length > 1;

  const select = useCallback(
    (i, focus, toward) => {
      if (focus) tabsRef.current[i]?.focus();
      if (i === active) return;
      setDir(toward ?? Math.sign(i - active));
      setActive(i);
      setPlays((p) => p.map((n, j) => (j === i ? n + 1 : n)));
    },
    [active],
  );

  const onKeyDown = (e, i) => {
    const last = entries.length - 1;
    const next = i === last ? 0 : i + 1;
    const prev = i === 0 ? last : i - 1;
    const move = {
      ArrowRight: [next, 1],
      ArrowDown: [next, 1],
      ArrowLeft: [prev, -1],
      ArrowUp: [prev, -1],
      Home: [0, -1],
      End: [last, 1],
    }[e.key];
    if (!move) return;
    e.preventDefault();
    select(move[0], true, move[1]);
  };

  // one marker for all the tabs, so it can slide from the old tab to the new one
  useLayoutEffect(() => {
    if (!many) return;
    const place = () => {
      const tab = tabsRef.current[active];
      if (!tab || !markerRef.current) return;
      markerRef.current.style.width = `${tab.offsetWidth}px`;
      markerRef.current.style.transform = `translateX(${tab.offsetLeft}px)`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active, many]);

  // the new entry's text slides in from the side the window turned toward
  useEffect(() => {
    const before = shownRef.current;
    shownRef.current = active;
    if (REDUCED || before === active || !many) return;
    const panel = sectionRef.current.querySelector(
      `#lab-panel-${entries[active].id}`,
    );
    const from = dir > 0 ? 18 : -18;
    panel?.animate?.(
      [
        { opacity: 0, transform: `translateX(${from}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    );
  }, [active, dir, entries, many]);

  const onSwipe = (toward) =>
    select(
      Math.min(entries.length - 1, Math.max(0, active + toward)),
      false,
      toward,
    );

  return (
    <section
      ref={sectionRef}
      className="sheet lab-section"
      data-reveal
      aria-labelledby="lab-title"
    >
      <div className="lab-section__head">
        <div className="lab-section__titles">
          <span className="kicker kicker--lead">Personal projects</span>
          <h2 className="lab-section__title" id="lab-title">
            <span className="sr-only">The Lab</span>
            <SixfoldMark
              text="oltenkS_lab"
              className="lab-section__mark"
              twinkle
            />
          </h2>
        </div>
        <p className="lab-section__intro">{labIntro}</p>
      </div>

      <LabWindow entries={entries} active={active} onSwipe={onSwipe} />

      {many ? (
        <>
          <div
            className="lab-section__tabs"
            role="tablist"
            aria-label="Lab entries"
          >
            <span
              ref={markerRef}
              className="lab-section__marker"
              aria-hidden="true"
            />
            {entries.map((item, i) => (
              <button
                key={item.id}
                ref={(el) => (tabsRef.current[i] = el)}
                type="button"
                role="tab"
                id={`lab-tab-${item.id}`}
                aria-controls={`lab-panel-${item.id}`}
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                className="lab-section__tab"
                onClick={() => select(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <EntryLabel item={item} index={i} plotKey={plays[i]} />
              </button>
            ))}
          </div>
          {entries.map((item, i) => (
            <Panel
              key={item.id}
              item={item}
              role="tabpanel"
              id={`lab-panel-${item.id}`}
              aria-labelledby={`lab-tab-${item.id}`}
              hidden={i !== active}
            />
          ))}
        </>
      ) : (
        <>
          <div className="lab-section__row">
            <EntryLabel item={entries[0]} index={0} heading />
          </div>
          <Panel item={entries[0]} />
        </>
      )}
    </section>
  );
}
