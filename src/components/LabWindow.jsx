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
export default function LabWindow({ entries, active, dir = 0, onSwipe }) {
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
      // open while the mouse rests on it or the keyboard is on it, so losing
      // one of the two doesn't fold the window shut under the other
      let pointer = false;
      let keyboard = false;
      const sync = () => engine.setHover(pointer || keyboard);
      const enter = (e) => {
        pointer = e.pointerType !== 'touch';
        sync();
      };
      const leave = () => {
        pointer = false;
        sync();
      };
      const focus = () => {
        keyboard = link.matches(':focus-visible');
        sync();
      };
      const blur = () => {
        keyboard = false;
        sync();
      };
      link.addEventListener('pointerenter', enter);
      link.addEventListener('pointerleave', leave);
      link.addEventListener('focus', focus);
      link.addEventListener('blur', blur);
      stopMotion = () => {
        watch.kill();
        gsap.ticker.remove(tick);
        link.removeEventListener('pointerenter', enter);
        link.removeEventListener('pointerleave', leave);
        link.removeEventListener('focus', focus);
        link.removeEventListener('blur', blur);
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
      engineRef.current?.setActive(active, dir);
    }
  }, [active, dir]);

  // a sideways swipe on a touch screen changes the entry; the tap that ends it
  // must not also follow the link
  useEffect(() => {
    const link = linkRef.current;
    let startX = null;
    let swiped = false;
    // a browser may send no click after a swipe, so any new press clears it
    const down = (e) => {
      swiped = false;
      if (e.pointerType !== 'touch') return;
      startX = e.clientX;
    };
    const key = () => {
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
    link.addEventListener('keydown', key);
    return () => {
      link.removeEventListener('pointerdown', down);
      link.removeEventListener('pointerup', up);
      link.removeEventListener('pointercancel', cancel);
      link.removeEventListener('click', click);
      link.removeEventListener('keydown', key);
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
