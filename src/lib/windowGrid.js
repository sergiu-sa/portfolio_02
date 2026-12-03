// The Lab window's grid: how wide each column and row is, what part of the
// picture each pane shows, and "reply", the change from one entry to the next.

export const GRID = {
  wide: { cols: 5, rows: 3 },
  narrow: { cols: 3, rows: 4 },
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const bump = (t, a, b) =>
  t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a));

export function edges(weights, size) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  const out = [0];
  weights.forEach((w, i) => out.push(out[i] + (w / total) * size));
  return out;
}

// The picture scaled to cover the whole window, centred.
export function cover(imgW, imgH, W, H) {
  const ratio = imgW / imgH;
  let bw = W;
  let bh = W / ratio;
  if (bh < H) {
    bh = H;
    bw = H * ratio;
  }
  return { bw, bh, ox: (W - bw) / 2, oy: (H - bh) / 2 };
}

// At rest a pane shows its own slice of the picture. A pane that grows magnifies
// that slice rather than showing more, so the picture breaks into pieces that
// don't quite agree. `still` blends toward exactly what is behind the pane, as
// through an open window.
export function paneRegion({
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
  still = 0,
  boost = 1,
}) {
  const w0 = W / cols;
  const h0 = H / rows;
  const zoom = Math.max(1, w / w0, h / h0) * boost;
  const sliceX = (c + 0.5) * w0;
  const sliceY = (r + 0.5) * h0;
  const cx = sliceX + (x + w / 2 - sliceX) * still;
  const cy = sliceY + (y + h / 2 - sliceY) * still;
  const sw = w / zoom + (w - w / zoom) * still;
  const sh = h / zoom + (h - h / zoom) * still;
  return { x: cx - sw / 2, y: cy - sh / 2, w: sw, h: sh };
}

// One moment (t from 0 to 1) of the change. The half on the side you are heading
// to moves and turns over first; the other half answers with the mirrored move.
// Deltas are added to each column's and row's resting weight of 1; mix is how far
// each pane (index r * cols + c) has turned to the new entry.
export function replyFrame(t, { cols, rows, dir }) {
  const midCol = (cols - 1) / 2;
  const midRow = (rows - 1) / 2;
  const colDelta = [];
  const rowDelta = [];
  const mix = [];
  const boost = [];

  for (let c = 0; c < cols; c++) {
    const off = c - midCol;
    const d = Math.abs(off);
    const caller = off !== 0 && off > 0 === dir > 0;
    const start = off === 0 ? 0.55 : caller ? 0 : 0.3;
    const shape = d >= 2 ? 1.25 : d >= 1 ? -0.45 : 0.55;
    colDelta[c] = bump(t, start, Math.min(1, start + 0.5)) * shape;
    for (let r = 0; r < rows; r++) {
      const at = start + 0.1 + 0.05 * d + 0.05 * Math.abs(r - midRow);
      const m = clamp01((t - at) / 0.18);
      mix[r * cols + c] = m;
      boost[r * cols + c] = 1 + 0.18 * Math.sin(Math.PI * m);
    }
  }
  const swell = bump(t, 0, 0.9);
  for (let r = 0; r < rows; r++) {
    rowDelta[r] = swell * (Math.abs(r - midRow) < 0.6 ? 0.35 : -0.1);
  }
  return { colDelta, rowDelta, mix, boost };
}

// The window opened: the bars fold into the frame and leave the middle clear.
export function openWeights(cols, rows) {
  const open = (n) =>
    Array.from({ length: n }, (_, i) =>
      Math.abs(i - (n - 1) / 2) < 0.6 ? 14 : 0.08,
    );
  return { cols: open(cols), rows: open(rows) };
}

// Critically damped, so a bar glides to where it is going and never bounces.
export function springStep(x, v, target, dt, k = 40) {
  const damping = 2 * Math.sqrt(k);
  const next = v + (k * (target - x) - damping * v) * dt;
  return [x + next * dt, next];
}
