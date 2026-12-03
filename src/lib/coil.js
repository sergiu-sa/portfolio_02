// taplog's NFC inlay in a 100 x 100 box: `target` turns of a rounded-square spiral
// wound from the chip outward, inside a die-cut edge. The goal-habit geometry from
// https://github.com/sergiu-sa/taplog/blob/main/lib/coil.ts, without spill turns.

const EDGE = 12;
const EDGE_R = 16.7;
const OUTER = 15;
const BAND = 23;
const JOG_Y = 54;
const BRIDGE_Y = 46;
const CHIP = 43;

function turnPath(a, next) {
  const b = 100 - a;
  const r = Math.max(EDGE_R - (a - EDGE), 1.5);
  const arc = (x, y) => `A${r} ${r} 0 0 1 ${x} ${y}`;
  // Up the left side, clockwise round, back up the left side, then jog out to `next`.
  return (
    `M${a} ${JOG_Y}V${a + r}${arc(a + r, a)}H${b - r}${arc(b, a + r)}V${b - r}` +
    `${arc(b - r, b)}H${a + r}${arc(a, b - r)}V${JOG_Y + (a - next)}L${next} ${JOG_Y}`
  );
}

const edgePath =
  `M${EDGE + EDGE_R} ${EDGE}H${100 - EDGE - EDGE_R}` +
  `A${EDGE_R} ${EDGE_R} 0 0 1 ${100 - EDGE} ${EDGE + EDGE_R}V${100 - EDGE - EDGE_R}` +
  `A${EDGE_R} ${EDGE_R} 0 0 1 ${100 - EDGE - EDGE_R} ${100 - EDGE}H${EDGE + EDGE_R}` +
  `A${EDGE_R} ${EDGE_R} 0 0 1 ${EDGE} ${100 - EDGE - EDGE_R}V${EDGE + EDGE_R}` +
  `A${EDGE_R} ${EDGE_R} 0 0 1 ${EDGE + EDGE_R} ${EDGE}Z`;

export function coil(target, count) {
  const lit = Math.min(Math.max(count, 0), target);
  const pitch = target > 1 ? Math.min(BAND / (target - 1), 9) : 0;
  const insets = Array.from(
    { length: target },
    (_, k) => OUTER + (target - 1 - k) * pitch,
  );
  // The last turn ends in a short tail to the bridge, just inside the edge.
  const tail = (i) => Math.max(insets[i] - Math.min(pitch || 2, 2), EDGE + 0.6);
  const ends = insets.map((_, i) => (i + 1 < target ? insets[i + 1] : tail(i)));
  const turns = insets.map((a, i) => ({
    d: turnPath(a, ends[i]),
    lit: i < lit,
  }));

  return {
    turns,
    edgePath,
    lead: `M${CHIP} ${JOG_Y}H${insets[0]}`,
    bridge: `M${ends[target - 1]} ${JOG_Y}V${BRIDGE_Y}H${CHIP}`,
    // The lit turns as one path, for the glint that runs along them.
    current: turns
      .slice(0, lit)
      .map((t, i) => (i ? t.d.replace(/^M[^V]+/, '') : t.d))
      .join(''),
    stroke: {
      lit: Math.min(2.6, (pitch || 6) * 0.45),
      unlit: Math.min(1, (pitch || 6) * 0.22),
    },
  };
}
