import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createLabWindow } from '../lib/labWindow.js';

gsap.registerPlugin(ScrollTrigger);

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NARROW = '(max-width: 760px)';
const SWIPE_PX = 40;

// The Lab's window: a link to the shown entry, drawn on a canvas where one is
// available, otherwise the entry's picture as a plain image.
export default function LabWindow({ entries, active, onSwipe }) {
  const linkRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const shownRef = useRef(active);
  const swipeRef = useRef(onSwipe);
  const item = entries[active];

  useEffect(() => {
    swipeRef.current = onSwipe;
  });

  useLayoutEffect(() => {
    const link = linkRef.current;
    const canvas = canvasRef.current;
    if (!canvas.getContext('2d')) return;

    const narrow = window.matchMedia(NARROW);
    const engine = createLabWindow(canvas, {
      pictures: entries.map((e) => e.windowImg),
      active: shownRef.current,
      narrow: narrow.matches,
      reduced: REDUCED,
      colors: {
        bar:
          getComputedStyle(link).getPropertyValue('--ink').trim() || '#1a1712',
        ground: '#121410',
      },
    });
    engineRef.current = engine;
    link.classList.add('has-canvas');

    const onNarrow = (e) => engine.setNarrow(e.matches);
    narrow.addEventListener('change', onNarrow);
    const resizes =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => engine.resize());
    resizes?.observe(canvas);

    let stopMotion = () => {};
    if (!REDUCED) {
      const tick = (time) => engine.tick(time * 1000);
      // the window only runs while some of it is on screen
      const watch = ScrollTrigger.create({
        trigger: link,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => {
          if (self.isActive) gsap.ticker.add(tick);
          else gsap.ticker.remove(tick);
        },
      });
      const open = (e) => {
        if (e.pointerType !== 'touch') engine.setHover(true);
      };
      const close = () => engine.setHover(false);
      const focus = () => {
        if (link.matches(':focus-visible')) engine.setHover(true);
      };
      link.addEventListener('pointerenter', open);
      link.addEventListener('pointerleave', close);
      link.addEventListener('focus', focus);
      link.addEventListener('blur', close);
      stopMotion = () => {
        watch.kill();
        gsap.ticker.remove(tick);
        link.removeEventListener('pointerenter', open);
        link.removeEventListener('pointerleave', close);
        link.removeEventListener('focus', focus);
        link.removeEventListener('blur', close);
      };
    }

    return () => {
      stopMotion();
      resizes?.disconnect();
      narrow.removeEventListener('change', onNarrow);
      link.classList.remove('has-canvas');
      engine.destroy();
      engineRef.current = null;
    };
  }, [entries]);

  useEffect(() => {
    const before = shownRef.current;
    shownRef.current = active;
    if (before !== active) {
      engineRef.current?.setActive(active, Math.sign(active - before));
    }
  }, [active]);

  // a sideways swipe on a touch screen changes the entry; the tap that ends it
  // must not also follow the link
  useEffect(() => {
    const link = linkRef.current;
    let startX = null;
    let swiped = false;
    const down = (e) => {
      if (e.pointerType !== 'touch') return;
      startX = e.clientX;
      swiped = false;
    };
    const up = (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > SWIPE_PX) {
        swiped = true;
        swipeRef.current?.(dx < 0 ? 1 : -1);
      }
    };
    const cancel = () => {
      startX = null;
    };
    const click = (e) => {
      if (!swiped) return;
      e.preventDefault();
      swiped = false;
    };
    link.addEventListener('pointerdown', down);
    link.addEventListener('pointerup', up);
    link.addEventListener('pointercancel', cancel);
    link.addEventListener('click', click);
    return () => {
      link.removeEventListener('pointerdown', down);
      link.removeEventListener('pointerup', up);
      link.removeEventListener('pointercancel', cancel);
      link.removeEventListener('click', click);
    };
  }, []);

  return (
    <Link ref={linkRef} className="lab-window" to={`/lab/${item.id}`}>
      <picture className="lab-window__still">
        <source media={NARROW} srcSet={item.windowImg.tall} />
        <img
          src={item.windowImg.wide}
          alt=""
          width="2000"
          height="1125"
          loading="lazy"
          decoding="async"
        />
      </picture>
      <canvas ref={canvasRef} aria-hidden="true" />
      <span className="lab-window__open" aria-hidden="true">
        Open {item.name} <span className="arr">→</span>
      </span>
      <span className="sr-only">Open {item.name}</span>
    </Link>
  );
}
