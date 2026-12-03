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

const LAB_KEYS = [
  'id',
  'ref',
  'name',
  'year',
  'status',
  'line',
  'steps',
  'scene',
  'gallery',
  'galleryTitle',
  'brief',
  'stack',
  'guide',
  'repo',
  'plateImg',
  'kind',
  'windowImg',
];
const TONES = ['blue', 'purple', 'amber', 'light', 'black'];

const labImages = (item) => [
  item.scene.before.src,
  item.scene.after.src,
  ...item.scene.fan.map((f) => f.src),
  ...item.gallery.map((g) => g.src),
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

  it('every lab entry carries exactly the keys its pages read', () => {
    for (const item of lab) {
      expect(Object.keys(item).sort(), item.id).toEqual([...LAB_KEYS].sort());
    }
  });

  it('walks through exactly four steps, each with a title and text', () => {
    for (const item of lab) {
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
      const seen = [item.scene.after, ...item.scene.fan, ...item.gallery];
      for (const shot of seen) expect(shot.alt).toBeTruthy();
      for (const tile of item.gallery) {
        expect(TONES).toContain(tile.tone);
        expect(['phone', 'laptop']).toContain(tile.device);
      }
    }
  });

  it('links its guide and code over https', () => {
    for (const item of lab) {
      expect(item.guide).toMatch(/^https:\/\//);
      expect(item.repo).toMatch(/^https:\/\//);
    }
  });

  it('labById resolves every entry', () => {
    expect(Object.keys(labById)).toHaveLength(lab.length);
    for (const item of lab) expect(labById[item.id]).toBe(item);
  });
});
