import { useLayoutEffect, useRef } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Chrome from '../components/Chrome.jsx';
import CustodyFooter from '../components/CustodyFooter.jsx';
import Phone from '../components/Phone.jsx';
import LabTap from '../components/LabTap.jsx';
import { labById } from '../data.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

gsap.registerPlugin(ScrollTrigger);

const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pad = (n) => String(n).padStart(2, '0');

function OutLinks({ item }) {
  return (
    <div className="lab-page__links">
      {[
        ['Guide', item.guide],
        ['Code', item.repo],
      ].map(([label, href]) => (
        <a
          key={label}
          className="btn btn--ghost"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {label} <span className="arrow">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}

function Tile({ tile }) {
  return (
    <figure className={`lab-tile lab-tile--${tile.tone}`}>
      <figcaption>
        <b>{tile.title}</b>
        <span>{tile.text}</span>
      </figcaption>
      {tile.device === 'laptop' ? (
        <div className="lab-tile__laptop">
          <img
            src={tile.src}
            alt={tile.alt}
            width="1440"
            height="900"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        <Phone
          className={tile.tone === 'light' ? 'lab-phone--light' : ''}
          shots={[tile]}
        />
      )}
    </figure>
  );
}

export default function LabPage() {
  const { id } = useParams();
  // own keys only: a plain object also answers to "constructor" and "toString"
  const item = Object.hasOwn(labById, id) ? labById[id] : undefined;
  useDocumentTitle(item && item.name);
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (REDUCED || !item) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 28,
          autoAlpha: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        });
      });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }, rootRef);
    return () => ctx.revert();
  }, [item]);

  if (!item) return <Navigate to="/ledger" replace />;

  return (
    <div ref={rootRef} className="stage lab-page">
      <Chrome status={`LAB ${item.ref} OPEN`} />
      <main className="deck">
        <section className="sheet lab-page__head" data-reveal>
          <Link to="/" className="backlink">
            ← RETURN HOME
          </Link>
          <p className="kicker kicker--lead">
            LAB · {item.ref} · {item.year}
          </p>
          <h1 className="lab-page__name">{item.name}</h1>
          <p className="lab-page__line">{item.line}</p>
          <OutLinks item={item} />
        </section>

        <LabTap item={item} />

        <section
          className="sheet"
          aria-labelledby="lab-gallery-title"
          data-reveal
        >
          <div className="plate-head">
            <h2 className="section-title" id="lab-gallery-title">
              {item.galleryTitle}
            </h2>
            <span className="kicker">
              {item.ref} · {pad(item.gallery.length)} SCREENS
            </span>
          </div>
          <div className="lab-bento">
            {item.gallery.map((tile) => (
              <Tile key={tile.src} tile={tile} />
            ))}
          </div>
        </section>

        <section
          className="sheet"
          aria-labelledby="lab-built-title"
          data-reveal
        >
          <div className="report">
            <div className="report__main">
              <h2 className="section-title" id="lab-built-title">
                How it's built
              </h2>
              {item.brief.map((p, i) => (
                <p className="report__p" key={i}>
                  {p}
                </p>
              ))}
            </div>
            <aside className="report__meta">
              <div className="kicker" style={{ marginBottom: 10 }}>
                STACK
              </div>
              <ul className="lab-page__stack">
                {item.stack.map((tool) => (
                  <li className="chip" key={tool}>
                    {tool}
                  </li>
                ))}
              </ul>
              <OutLinks item={item} />
            </aside>
          </div>
        </section>

        <div className="sheet" data-reveal>
          <CustodyFooter stamp="LOGGED" />
        </div>
      </main>
    </div>
  );
}
