import {
  GRID,
  edges,
  cover,
  paneRegion,
  replyFrame,
  openWeights,
  springStep,
} from './windowGrid.js';

const CHANGE_MS = 1350;
const IDLE_AFTER_MS = 6000;
const BREATH_MS = 1900;

function loadImage(url, onLoad) {
  const img = new Image();
  img.decoding = 'async';
  img.onload = onLoad;
  img.src = url;
  return img;
}

const filled = (n, value) => Array.from({ length: n }, () => value);

// Draws the Lab window on a canvas: an entry's picture behind a grid of bars,
// each pane showing its own slice. It never reads the clock or schedules frames;
// the caller runs tick(now) once a frame while the window is on screen.
export function createLabWindow(
  canvas,
  {
    pictures,
    active = 0,
    narrow = false,
    reduced = false,
    colors = { bar: '#1a1712', ground: '#121410' },
    load = loadImage,
  },
) {
  const ctx = canvas.getContext('2d');
  const images = new Map();
  let dead = false;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let cols, rows, cw, rh, cv, rv, from, to, mix, boost;
  let current = active;
  let hover = false;
  let still = 0;
  let change = null;
  let breath = null;
  let lastNow = null;
  let quietSince = 0;
  let wasMoving = false;

  function image(entry) {
    const url = pictures[entry][narrow ? 'tall' : 'wide'];
    if (!images.has(url)) {
      images.set(
        url,
        load(url, () => {
          if (!dead) draw();
        }),
      );
    }
    return images.get(url);
  }

  function build() {
    ({ cols, rows } = narrow ? GRID.narrow : GRID.wide);
    cw = filled(cols, 1);
    rh = filled(rows, 1);
    cv = filled(cols, 0);
    rv = filled(rows, 0);
    from = filled(cols * rows, current);
    to = filled(cols * rows, current);
    mix = filled(cols * rows, 1);
    boost = filled(cols * rows, 1);
    change = null;
    breath = null;
    pictures.forEach((_, i) => image(i));
  }

  function paint(entry, region, x, y, w, h, alpha) {
    const img = image(entry);
    if (!img.complete || !img.naturalWidth) return;
    const { bw, bh, ox, oy } = cover(img.naturalWidth, img.naturalHeight, W, H);
    const kx = img.naturalWidth / bw;
    const ky = img.naturalHeight / bh;
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      img,
      (region.x - ox) * kx,
      (region.y - oy) * ky,
      region.w * kx,
      region.h * ky,
      x,
      y,
      w,
      h,
    );
  }

  function draw() {
    if (dead || !W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.ground;
    ctx.fillRect(0, 0, W, H);

    const xs = edges(cw, W);
    const ys = edges(rh, H);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = xs[c];
        const y = ys[r];
        const w = xs[c + 1] - x;
        const h = ys[r + 1] - y;
        if (w < 0.5 || h < 0.5) continue;
        const region = paneRegion({
          c,
          r,
          cols,
          rows,
          x,
          y,
          w,
          h,
          W,
          H,
          still,
          boost: boost[i],
        });
        if (mix[i] < 1) paint(from[i], region, x, y, w, h, 1);
        if (mix[i] > 0) paint(to[i], region, x, y, w, h, mix[i]);
      }
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.bar;
    const bar = narrow ? 2.5 : 3;
    for (let c = 1; c < cols; c++) ctx.fillRect(xs[c] - bar / 2, 0, bar, H);
    for (let r = 1; r < rows; r++) ctx.fillRect(0, ys[r] - bar / 2, W, bar);
  }

  function finishChange() {
    if (!change) return;
    from.fill(current);
    to.fill(current);
    mix.fill(1);
    boost.fill(1);
    change = null;
  }

  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    draw();
  }

  function tick(now) {
    const dt =
      lastNow === null
        ? 1 / 60
        : Math.min(0.034, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const tc = filled(cols, 1);
    const tr = filled(rows, 1);
    let moving = false;

    if (change) {
      const t = Math.min(1, (now - change.start) / CHANGE_MS);
      const frame = replyFrame(t, { cols, rows, dir: change.dir });
      frame.colDelta.forEach((d, c) => (tc[c] += d));
      frame.rowDelta.forEach((d, r) => (tr[r] += d));
      mix = frame.mix;
      boost = frame.boost;
      if (t < 1) moving = true;
      else {
        finishChange();
        quietSince = now;
      }
    } else if (hover) {
      const open = openWeights(cols, rows);
      open.cols.forEach((w, c) => (tc[c] = w));
      open.rows.forEach((w, r) => (tr[r] = w));
    } else if (!reduced) {
      if (!breath && now - quietSince > IDLE_AFTER_MS) {
        breath = { c: 1 + Math.floor(Math.random() * (cols - 1)), start: now };
      }
      if (breath) {
        const bt = (now - breath.start) / BREATH_MS;
        if (bt < 1) {
          const e = Math.sin(Math.PI * bt);
          tc[breath.c - 1] += 0.36 * e;
          tc[breath.c] -= 0.22 * e;
          moving = true;
        } else {
          breath = null;
          quietSince = now;
        }
      }
    }

    const wantStill = hover && !change ? 1 : 0;
    still += (wantStill - still) * (1 - Math.pow(0.0008, dt));
    if (Math.abs(wantStill - still) > 0.002) moving = true;

    for (const [x, v, target] of [
      [cw, cv, tc],
      [rh, rv, tr],
    ]) {
      for (let i = 0; i < x.length; i++) {
        [x[i], v[i]] = springStep(x[i], v[i], target[i], dt);
        if (Math.abs(target[i] - x[i]) > 0.002 || Math.abs(v[i]) > 0.002) {
          moving = true;
        }
      }
    }

    // one more frame after the motion stops, so the window rests exactly in place
    if (moving || wasMoving) draw();
    wasMoving = moving;
    return moving;
  }

  function setActive(i, dir) {
    if (i === current && !change) return;
    finishChange();
    const prev = current;
    current = i;
    breath = null;
    quietSince = lastNow ?? 0;
    if (reduced || prev === i) {
      from.fill(i);
      to.fill(i);
      mix.fill(1);
      draw();
      return;
    }
    from.fill(prev);
    to.fill(i);
    mix.fill(0);
    boost.fill(1);
    change = { start: lastNow ?? 0, dir: dir || Math.sign(i - prev) };
    wasMoving = true;
  }

  function setHover(on) {
    if (reduced || hover === on) return;
    hover = on;
    breath = null;
    quietSince = lastNow ?? 0;
    wasMoving = true;
  }

  function setNarrow(value) {
    if (value === narrow) return;
    narrow = value;
    build();
    resize();
  }

  function destroy() {
    dead = true;
  }

  build();
  resize();
  return { tick, setActive, setHover, setNarrow, resize, destroy };
}
