import fs from 'node:fs';
import path from 'node:path';

// Netlify reads public/_redirects top down and stops at the first match, so the
// proxy for the live posters must come before the catch-all that serves the app.
const rules = fs
  .readFileSync(path.join(process.cwd(), 'public/_redirects'), 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split(/\s+/));

describe('public/_redirects', () => {
  it('proxies /lab-live/ to the lab, ahead of the app fallback', () => {
    const proxy = rules.findIndex(([from]) => from === '/lab-live/*');
    const app = rules.findIndex(([from]) => from === '/*');
    expect(rules[proxy]).toEqual([
      '/lab-live/*',
      'https://oltenks-lab.vercel.app/:splat',
      '200',
    ]);
    expect(rules[app]).toEqual(['/*', '/index.html', '200']);
    expect(proxy).toBeLessThan(app);
  });
});
