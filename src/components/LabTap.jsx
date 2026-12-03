import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Phone from './Phone.jsx';
import Sticker from './Sticker.jsx';

gsap.registerPlugin(ScrollTrigger);

const WIDE = '(min-width: 761px) and (prefers-reduced-motion: no-preference)';
const NARROW = '(max-width: 760px) and (prefers-reduced-motion: no-preference)';

// Scroll progress where each step takes over, and where the tap lands.
const stepAt = (p) => (p < 0.2 ? 0 : p < 0.42 ? 1 : p < 0.6 ? 2 : 3);
const TAP = 0.36;

// The fanned-out hand at the end: each phone's centre (% of the scene's width) and tilt.
const HAND = {
  main: [62, 2],
  fan: [
    [14, -6],
    [38, -2],
    [86, 6],
  ],
};

const pad = (n) => String(n).padStart(2, '0');

// taplog told as the moment it is used, at the top of its lab page.
// Without motion it is one still frame; with motion, scroll plays the tap.
export default function LabTap({ item }) {
  const { scene } = item;
  const rootRef = useRef(null);
  const [live, setLive] = useState(false);
  const [step, setStep] = useState(0);
  const [counted, setCounted] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const mm = gsap.matchMedia(root);

    mm.add({ wide: WIDE, narrow: NARROW }, (context) => {
      const { wide } = context.conditions;
      // The live layout must be in place before ScrollTrigger measures it,
      // so the class goes on now and React's render catches up after.
      root.classList.add('is-live');
      setLive(true);

      const sceneEl = root.querySelector('.lab-tap__scene');
      const W = () => sceneEl.offsetWidth;
      const phone = root.querySelector('.lab-tap__phone');
      const fans = root.querySelectorAll('.lab-tap__fan');
      const rings = root.querySelectorAll('.lab-tap__ring');
      // Where the phones start, as their centres in % of the scene.
      const home = wide ? { fan: 43, main: 77 } : { fan: 44, main: 76 };
      const scale = wide ? 0.82 : 0.66;

      gsap.set(phone, { x: 0, y: -30, rotation: 7 });
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: ({ progress }) => {
            setStep(stepAt(progress));
            setCounted(progress > TAP);
          },
        },
      });

      tl.to(
        phone,
        {
          x: () => (wide ? -0.34 : -0.32) * W(),
          y: 0,
          rotation: 0,
          duration: 0.34,
        },
        0.04,
      )
        .fromTo(
          rings,
          { scale: 0.6 },
          {
            // 1.6 keeps the rings inside the scene; any wider and they cross the steps
            scale: 1.6,
            duration: 0.2,
            stagger: 0.05,
            ease: 'power1.out',
            immediateRender: false,
          },
          0.34,
        )
        .to(
          rings,
          { opacity: 0.9, duration: 0.03, stagger: 0.05, ease: 'none' },
          0.34,
        )
        .to(
          rings,
          { opacity: 0, duration: 0.15, stagger: 0.05, ease: 'none' },
          0.38,
        )
        .to(
          phone.querySelector('[data-shot="1"]'),
          { opacity: 1, duration: 0.05, ease: 'none' },
          0.37,
        )
        .to(
          '.lab-tap__sticker',
          { opacity: 0, scale: 0.8, duration: 0.14 },
          0.62,
        )
        .to(
          phone,
          {
            x: () => ((HAND.main[0] - home.main) / 100) * W(),
            rotation: HAND.main[1],
            scale,
            duration: 0.2,
          },
          0.62,
        );
      fans.forEach((fan, i) => {
        const [centre, tilt] = HAND.fan[i];
        tl.fromTo(
          fan,
          { x: 0, rotation: 0, scale, opacity: 0 },
          {
            x: () => ((centre - home.fan) / 100) * W(),
            rotation: tilt,
            scale,
            opacity: 1,
            duration: 0.2,
            immediateRender: false,
          },
          0.66,
        );
      });
      if (wide) {
        tl.to(
          '.lab-tap__label',
          { opacity: 1, duration: 0.08, stagger: 0.02 },
          0.84,
        );
      }
      // Pad the timeline to a length of 1, so its time reads as scroll progress.
      tl.to({}, { duration: 1 - tl.duration() });

      // Web fonts can land after this measures, rewrapping the text above
      // and moving the band down; measure again once they are in.
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        root.classList.remove('is-live');
        setLive(false);
      };
    });

    return () => mm.revert();
  }, []);

  const still = !live;

  return (
    <section
      ref={rootRef}
      className={`lab-tap${live ? ' is-live' : ''}${still || counted ? ' is-counted' : ''}`}
      aria-labelledby="lab-tap-title"
    >
      <div className="lab-tap__pin">
        <div className="lab-tap__grid">
          <div className="lab-tap__copy">
            <div className="lab-tap__head">
              <h2 className="lab-tap__title" id="lab-tap-title">
                {scene.title}
              </h2>
            </div>

            <ol
              className="lab-tap__steps"
              aria-label={`How ${item.name} works`}
            >
              {item.steps.map((s, i) => (
                <li
                  key={s.title}
                  className={still || i === step ? 'is-on' : undefined}
                  aria-current={live && i === step ? 'step' : undefined}
                  data-n={pad(i + 1)}
                >
                  <b>{s.title}</b>
                  <span>{s.text}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lab-tap__scene">
            <Sticker
              className="lab-tap__sticker"
              target={scene.sticker.target}
              count={scene.sticker.count}
            />
            <span className="lab-tap__ring" aria-hidden="true" />
            <span className="lab-tap__ring" aria-hidden="true" />
            {scene.fan.map((shot, i) => (
              <Phone
                key={shot.src}
                className="lab-tap__fan"
                data-fan={i}
                shots={[shot]}
              >
                <p className="lab-tap__label" aria-hidden="true">
                  {shot.label}
                </p>
              </Phone>
            ))}
            {/* on a phone this screen is the page's largest paint, so it can't wait */}
            <Phone
              className="lab-tap__phone"
              loading="eager"
              shots={[{ src: scene.before.src, alt: '' }, scene.after]}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
