import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const POLL_MS = 250;
const GIVE_UP_MS = 15000;
const LOADING = 'Loading the poster';
const RUNNING = 'The poster is running';
const STOPPED = 'The poster stopped';
const FAILED = "The live poster didn't load. Try running it again.";

// The sketch in the frame once it has drawn a frame, or null: while it loads,
// and if the frame ever comes from another site, which the page can't reach.
function sketchIn(frame) {
  try {
    const win = frame?.contentWindow;
    return win && win.frameCount > 0 && typeof win.press === 'function'
      ? win
      : null;
  } catch {
    return null;
  }
}

// a string, not an array: the poll sets it four times a second, and an
// unchanged string lets React skip the render
const litIn = (sketch, keys) =>
  keys
    .filter((k) => sketch.isOn?.(k.key))
    .map((k) => k.key)
    .join('');

// A poster that opens as a still and runs live when asked. The live sketch is
// served from this site, so the keys under it can call the sketch's own press().
export default function LabPoster({ item }) {
  const { poster } = item;
  const [mode, setMode] = useState('still');
  const [lit, setLit] = useState('');
  const [said, setSaid] = useState('');
  const sectionRef = useRef(null);
  const frameRef = useRef(null);
  const runRef = useRef(null);
  const stopRef = useRef(null);
  const waiting = useRef([]);
  const focusAfter = useRef(null);
  // time spent waiting for the first frame; it starts over once the frame's
  // page has loaded, because on a slow line the picture and font come after
  const waited = useRef(0);

  const load = () => {
    setSaid(LOADING);
    setMode('loading');
  };

  const run = () => {
    focusAfter.current = 'stop';
    load();
  };

  const stop = () => {
    waiting.current = [];
    focusAfter.current = 'run';
    setLit('');
    setSaid('');
    setMode('still');
  };

  // keys pressed before the sketch is ready run it and wait, in order, so the
  // first press after it's ready still comes last
  const press = (key) => {
    const sketch = sketchIn(frameRef.current);
    if (!sketch) {
      waiting.current.push(key);
      if (mode === 'still') load();
      return;
    }
    for (const k of waiting.current.splice(0)) sketch.press(k);
    sketch.press(key);
    setLit(litIn(sketch, poster.keys));
  };

  const onKeyDown = (e) => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (!poster.keys.some((k) => k.key === key)) return;
    e.preventDefault();
    press(key);
  };

  useEffect(() => {
    const to = focusAfter.current;
    focusAfter.current = null;
    if (to === 'stop') stopRef.current?.focus();
    if (to === 'run') runRef.current?.focus();
  }, [mode]);

  // The sketch says which keys are on, and the loop changes them by itself.
  // A live frame with no sketch left in it was sent elsewhere by a link inside.
  useEffect(() => {
    if (mode === 'still') return;
    // back to the still by itself; focus on the frame or on Stop would
    // otherwise drop to the page
    const halt = (why) => {
      const lost = [frameRef.current, stopRef.current];
      waiting.current = [];
      focusAfter.current = lost.includes(document.activeElement) ? 'run' : null;
      setLit('');
      setSaid(why);
      setMode('still');
    };
    waited.current = 0;
    const every = setInterval(() => {
      // a hidden tab doesn't draw, so it doesn't count toward giving up
      if (document.hidden) return;
      const sketch = sketchIn(frameRef.current);
      if (!sketch) {
        waited.current += POLL_MS;
        if (mode === 'live') halt(STOPPED);
        else if (waited.current >= GIVE_UP_MS) halt(FAILED);
        return;
      }
      if (mode === 'loading') {
        setMode('live');
        setSaid(RUNNING);
      }
      for (const k of waiting.current.splice(0)) sketch.press(k);
      setLit(litIn(sketch, poster.keys));
    }, POLL_MS);
    return () => clearInterval(every);
  }, [mode, poster.keys]);

  // a frame from this site keeps drawing off screen, so the sketch pauses there
  useEffect(() => {
    if (mode !== 'live') return;
    const watch = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        const sketch = sketchIn(frameRef.current);
        if (self.isActive) sketch?.loop?.();
        else sketch?.noLoop?.();
      },
    });
    // onToggle only fires on a change, so a poster that went live off screen
    // pauses here
    if (!watch.isActive) sketchIn(frameRef.current)?.noLoop?.();
    return () => watch.kill();
  }, [mode]);

  const state = { still: 'STILL', loading: 'LOADING', live: 'LIVE' }[mode];

  return (
    <section ref={sectionRef} className="lab-poster" data-reveal>
      <div className={`lab-poster__print${mode === 'live' ? ' is-live' : ''}`}>
        <img
          src={poster.still.src}
          srcSet={poster.still.srcSet}
          sizes="(max-width: 1180px) 92vw, 1092px"
          alt={poster.still.alt}
          width="1552"
          height="1008"
          fetchPriority="high"
          decoding="async"
        />
        {/* the frame is invisible until the sketch draws, and takes no focus till then */}
        {mode !== 'still' && (
          <iframe
            ref={frameRef}
            src={poster.live}
            title={`${item.name}, running live`}
            allow="camera 'none'; microphone 'none'"
            inert={mode !== 'live'}
            onLoad={() => (waited.current = 0)}
          />
        )}
        {mode === 'still' && (
          <button
            ref={runRef}
            type="button"
            className="lab-poster__run"
            onClick={run}
          >
            <span className="lab-poster__dot" aria-hidden="true" />
            Run the poster
          </button>
        )}
        {mode === 'loading' && (
          <span className="lab-poster__wait" aria-hidden="true">
            {LOADING}
          </span>
        )}
        {/* one status that is always there, so every change to it is read out;
            only a failed load is also shown */}
        <p
          className={said === FAILED ? 'lab-poster__fail' : 'sr-only'}
          role="status"
          aria-live="polite"
        >
          {said}
        </p>
      </div>

      <div
        className="sheet lab-poster__deck"
        role="group"
        aria-labelledby="lab-keys-title"
        onKeyDown={onKeyDown}
      >
        <div className="plate-head">
          <h2 className="section-title" id="lab-keys-title">
            {poster.title}
          </h2>
          <span className="kicker">
            {item.ref} · {item.kind} · {state}
          </span>
        </div>
        <div className="lab-poster__bar">
          <p className="lab-poster__note">{poster.note}</p>
          {mode !== 'still' && (
            <button
              ref={stopRef}
              type="button"
              className="btn btn--ghost"
              onClick={stop}
            >
              Stop
            </button>
          )}
        </div>
        <div className="lab-poster__keys">
          {poster.keys.map((k) => (
            <button
              key={k.key}
              type="button"
              className="lab-key"
              aria-pressed={lit.includes(k.key)}
              onClick={() => press(k.key)}
            >
              <kbd>{k.key}</kbd> {k.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
