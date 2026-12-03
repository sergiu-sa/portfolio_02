import fs from 'node:fs';
import path from 'node:path';
import {
  evidence,
  archive,
  allEvidence,
  evidenceById,
  faces,
  subjectPhoto,
  recordPhoto,
  idPhoto,
  priorCase,
  subjectName,
  wiretap,
  lab,
  labById,
} from './data.js';

const REQUIRED_KEYS = [
  'id',
  'ref',
  'codename',
  'project',
  'summary',
  'tags',
  'heroImg',
  'plateImg',
];

describe('evidence schema', () => {
  it('ships the three required home projects', () => {
    expect(evidence).toHaveLength(3);
  });

  it('every record carries the keys pages depend on', () => {
    for (const item of allEvidence) {
      for (const key of REQUIRED_KEYS) {
        expect(item, `${item.id} missing ${key}`).toHaveProperty(key);
      }
    }
  });

  it('teasers stay within the 130-char limit', () => {
    for (const item of allEvidence) {
      expect(
        item.summary.length,
        `${item.id} teaser too long`,
      ).toBeLessThanOrEqual(130);
    }
  });

  it('ids are unique across home + archive', () => {
    const ids = allEvidence.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every project file page has its own exhibits + before/after, all pointing at real asset paths', () => {
    for (const item of allEvidence) {
      expect(
        Array.isArray(item.exhibits),
        `${item.id} missing exhibits[]`,
      ).toBe(true);
      expect(item.exhibits.length).toBeGreaterThan(0);
      for (const ex of item.exhibits)
        expect(ex.src).toMatch(/^\/assets\/projects\//);

      expect(item.compare, `${item.id} missing compare`).toBeTruthy();
      expect(item.compare.before.src).toMatch(/^\/assets\/projects\//);
      expect(item.compare.after.src).toMatch(/^\/assets\/projects\//);
    }
  });
});

describe('evidenceById lookup', () => {
  it('resolves every record by id', () => {
    expect(Object.keys(evidenceById)).toHaveLength(allEvidence.length);
    for (const item of allEvidence) {
      expect(evidenceById[item.id]).toBe(item);
    }
  });

  it('allEvidence is home evidence followed by archive', () => {
    expect(allEvidence).toEqual([...evidence, ...archive]);
  });
});

describe('portrait references', () => {
  it('faces list points only at collage assets', () => {
    expect(faces.length).toBeGreaterThan(0);
    for (const src of faces) {
      expect(src).toMatch(/^\/assets\/collage\/face\d{2}\.webp$/);
    }
  });

  it('subject + record portraits are within the available face set', () => {
    expect(faces).toContain(subjectPhoto);
    expect(faces).toContain(recordPhoto);
  });

  it('id portrait points at a collage asset', () => {
    expect(idPhoto).toMatch(/^\/assets\/collage\/.+\.webp$/);
  });
});

describe('home content', () => {
  it('every redact phrase is an exact substring of its summary', () => {
    for (const item of allEvidence) {
      for (const phrase of item.redact ?? []) {
        expect(
          item.summary,
          `${item.id}: "${phrase}" not found in summary`,
        ).toContain(phrase);
      }
    }
  });

  it('each home exhibit declares at least one redact phrase', () => {
    for (const item of evidence) {
      expect(Array.isArray(item.redact), `${item.id} missing redact[]`).toBe(
        true,
      );
      expect(item.redact.length).toBeGreaterThan(0);
    }
  });

  it('priorCase has a live link and at least one asset frame', () => {
    expect(priorCase.url).toMatch(/^https?:\/\//);
    expect(priorCase.frames.length).toBeGreaterThan(0);
    for (const frame of priorCase.frames) {
      expect(frame).toMatch(/^\/assets\//);
    }
  });

  it('subjectName carries the full name to redact', () => {
    expect(subjectName.full).toBeTruthy();
  });

  it('wiretap reels carry a unique id and ref, and a linkable profile', () => {
    expect(wiretap.profile).toMatch(/^https:\/\//);
    expect(wiretap.reels.length).toBeGreaterThan(0);

    const ids = wiretap.reels.map((r) => r.id);
    const refs = wiretap.reels.map((r) => r.ref);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(refs).size).toBe(refs.length);

    for (const reel of wiretap.reels) {
      expect(reel.name).toBeTruthy();
      // bare Spotify playlist id — the embed URL is built around it
      expect(reel.id).toMatch(/^[A-Za-z0-9]+$/);
    }
  });
});

// What every lab entry carries, then what each section of its page reads.
const LAB_KEYS = [
  'id',
  'ref',
  'name',
  'year',
  'status',
  'kind',
  'line',
  'face',
  'links',
  'sections',
  'plateImg',
  'windowImg',
];
const SECTION_KEYS = {
  tap: ['steps', 'scene'],
  gallery: ['galleryTitle', 'gallery'],
  poster: ['poster'],
  built: ['brief', 'stack'],
};
const POSTER_KEYS = ['title', 'note', 'still', 'live', 'keys'];
const TONES = ['blue', 'purple', 'amber', 'light', 'black'];

const has = (item, section) => item.sections.includes(section);
const srcSetFiles = (srcSet) =>
  srcSet.split(',').map((s) => s.trim().split(' ')[0]);

const labImages = (item) => [
  ...(has(item, 'tap')
    ? [
        item.scene.before.src,
        item.scene.after.src,
        ...item.scene.fan.map((f) => f.src),
      ]
    : []),
  ...(has(item, 'gallery') ? item.gallery.map((g) => g.src) : []),
  ...(has(item, 'poster')
    ? [item.poster.still.src, ...srcSetFiles(item.poster.still.srcSet)]
    : []),
  item.plateImg,
  item.windowImg.wide,
  item.windowImg.tall,
];

describe('lab schema', () => {
  it('lab ids are unique and never reuse a case file id', () => {
    const ids = lab.map((l) => l.id);
    expect(lab.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(evidenceById[id]).toBeUndefined();
  });

  it('every lab entry carries exactly the keys its sections read', () => {
    for (const item of lab) {
      expect(item.sections.length, item.id).toBeGreaterThan(0);
      for (const section of item.sections) {
        expect(Object.keys(SECTION_KEYS), item.id).toContain(section);
      }
      const want = [
        ...LAB_KEYS,
        ...item.sections.flatMap((section) => SECTION_KEYS[section]),
      ];
      expect(Object.keys(item).sort(), item.id).toEqual(want.sort());
    }
  });

  it('the tap scene walks through exactly four steps, each with a title and text', () => {
    for (const item of lab.filter((l) => has(l, 'tap'))) {
      expect(item.steps).toHaveLength(4);
      for (const step of item.steps) {
        expect(step.title).toBeTruthy();
        expect(step.text).toBeTruthy();
      }
    }
  });

  it('every lab image is a real file under /assets/lab/', () => {
    for (const item of lab) {
      for (const src of labImages(item)) {
        expect(src).toMatch(/^\/assets\/lab\//);
        expect(
          fs.existsSync(path.join(process.cwd(), 'public', src)),
          `${src} is missing from public/`,
        ).toBe(true);
      }
    }
  });

  it('every lab image a reader sees has alt text, and every block a known look', () => {
    for (const item of lab) {
      const seen = [
        ...(has(item, 'tap') ? [item.scene.after, ...item.scene.fan] : []),
        ...(has(item, 'gallery') ? item.gallery : []),
        ...(has(item, 'poster') ? [item.poster.still] : []),
      ];
      for (const shot of seen) expect(shot.alt, item.id).toBeTruthy();
      for (const tile of has(item, 'gallery') ? item.gallery : []) {
        expect(TONES).toContain(tile.tone);
        expect(['phone', 'laptop']).toContain(tile.device);
      }
    }
  });

  it('links out over https, each link a label and an address', () => {
    for (const item of lab) {
      expect(item.links.length, item.id).toBeGreaterThan(0);
      for (const link of item.links) {
        expect(Object.keys(link).sort()).toEqual(['href', 'label']);
        expect(link.label).toBeTruthy();
        expect(link.href).toMatch(/^https:\/\//);
      }
    }
  });

  it('names each entry in a face its page can draw, with every letter plotted for Sixfold', () => {
    const glyphs = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'src/lib/sixfold-glyphs.json')),
    ).glyphs;
    for (const item of lab) {
      expect(['schibsted', 'sixfold'], item.id).toContain(item.face);
      if (item.face !== 'sixfold') continue;
      for (const ch of item.name.replace(/ /g, '')) {
        expect(
          glyphs[ch],
          `${item.id}: no Sixfold glyph for "${ch}"`,
        ).toBeTruthy();
      }
    }
  });

  it('runs each poster from this site, with its keys and a still to show first', () => {
    for (const item of lab.filter((l) => has(l, 'poster'))) {
      const { poster } = item;
      expect(Object.keys(poster).sort()).toEqual([...POSTER_KEYS].sort());
      expect(poster.title).toBeTruthy();
      expect(poster.note).toBeTruthy();
      // same origin, through the proxy, so the page can press the sketch's keys
      expect(poster.live).toMatch(/^\/lab-live\/.+\/$/);
      expect(poster.still.src).toBeTruthy();
      const keys = poster.keys.map((k) => k.key);
      expect(new Set(keys).size).toBe(keys.length);
      for (const k of poster.keys) {
        expect(Object.keys(k).sort()).toEqual(['key', 'label']);
        expect(k.key).toMatch(/^[0-9a-z]$/);
        expect(k.label).toBeTruthy();
      }
    }
  });

  it('labById resolves every entry', () => {
    expect(Object.keys(labById)).toHaveLength(lab.length);
    for (const item of lab) expect(labById[item.id]).toBe(item);
  });
});
