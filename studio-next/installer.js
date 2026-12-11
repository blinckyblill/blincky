import { wallLength } from "./openings.js";

const turns = { back: 0, left: 1, front: 2, right: 3 };
const whole = (v) => Number.isInteger(v) && v >= 0;
const metres = (v) => v / 1000;
const close = (a, b) => Math.abs(a - b) <= 0.00001;
const validId = (v) => Number.isSafeInteger(v) && v > 0;
export const CHECKS = ["handles", "fillers", "seal", "led", "hood", "services"];
export const CHECK_STATES = ["todo", "checked", "na"];
export const wallForTurn = (r) =>
  Object.keys(turns).find((key) => turns[key] === r);

// Left/right as seen facing the wall from inside, not globally in the plan.
function local(room, wall, { x, z }, d) {
  switch (wall) {
    case "back":
      return [room.w / 2 + x, room.d / 2 + z - d / 2];
    case "left":
      return [room.d / 2 - z, room.w / 2 + x - d / 2];
    case "front":
      return [room.w / 2 - x, room.d / 2 - z - d / 2];
    case "right":
      return [room.d / 2 + z, room.w / 2 - x - d / 2];
    default:
      return [NaN, NaN];
  }
}

function aligned(room, wall, centreMm, depth) {
  const x = metres(centreMm) - room.w / 2;
  const z = metres(centreMm) - room.d / 2;
  const dx = (room.w - depth) / 2,
    dz = (room.d - depth) / 2;
  const pos = {
    back: [x, -dz],
    left: [-dx, -z],
    front: [-x, dz],
    right: [dx, z],
  }[wall];
  return { x: pos[0], z: pos[1], r: turns[wall] };
}

export function wallRun(room, wall, pieces, selectedId) {
  const edgeTolerance = 1.001;
  const rows = pieces
    .filter((p) => p.r === turns[wall])
    .map((p) => {
      const [u, gap] = local(room, wall, p, p.d);
      return {
        ...p,
        from: u * 1000 - p.w * 500,
        to: u * 1000 + p.w * 500,
        gap,
      };
    })
    .filter((p) => Math.abs(p.gap) <= 0.005001)
    .sort((a, b) => a.from - b.from || a.id - b.id);
  let l = rows.findIndex((p) => p.id === selectedId),
    r = l;
  if (l === -1) return [];
  while (l > 0 && Math.abs(rows[l - 1].to - rows[l].from) <= edgeTolerance) l--;
  while (
    r < rows.length - 1 &&
    Math.abs(rows[r].to - rows[r + 1].from) <= edgeTolerance
  )
    r++;
  return rows.slice(l, r + 1);
}

export function fitWall(room, wall, pieces, from, to, override = null) {
  const length = Math.round(wallLength(room, wall) * 1000);
  if (
    !Number.isFinite(length) ||
    !whole(from) ||
    !whole(to) ||
    to <= from ||
    to > length
  )
    return { error: "bounds" };
  if (!pieces.length || !pieces[0].endSupport || !pieces.at(-1).endSupport)
    return { error: "run" };
  // Do not round individual measurements silently, or rounded widths could overlap.
  const widths = pieces.map((p) => Math.round(p.w * 1000));
  if (
    pieces.some((p, i) => !close(p.w, metres(widths[i]))) ||
    widths.some((w) => w < 1)
  )
    return { error: "run" };
  const total = widths.reduce((a, b) => a + b, 0),
    slack = to - from - total;
  if (slack < 0) return { error: "short" };
  const left = override ?? Math.floor(slack / 2),
    right = slack - left;
  if (!whole(left) || !whole(right)) return { error: "offset" };
  if ([left, right].some((n) => n > 600)) return { error: "large" };
  let start = from + left;
  const moves = pieces.map((p, i) => {
    const pos = aligned(room, wall, start + widths[i] / 2, p.d);
    start += widths[i];
    return { id: p.id, ...pos };
  });
  const ends = [left, right].map((w, i) => {
    if (w === 0) return null;
    const p = i ? pieces.at(-1) : pieces[0];
    return {
      ...aligned(room, wall, i ? to - w / 2 : from + w / 2, p.d),
      size: [metres(w), p.h, p.renderDepth ?? p.d],
      // A render-depth variant retains its back against the wall, not its front.
      ...(p.renderDepth && p.renderDepth !== p.d
        ? aligned(room, wall, i ? to - w / 2 : from + w / 2, p.renderDepth)
        : {}),
      kick: Math.round(p.y * 1000),
    };
  });
  return { total, left, right, moves, ends };
}

export function validInstaller(s) {
  if (s === undefined) return true;
  if (
    !s ||
    typeof s !== "object" ||
    Array.isArray(s) ||
    Object.keys(s).some((k) => !["runs", "checks"].includes(k))
  )
    return false;
  const { runs, checks } = s;
  if (
    !runs ||
    !checks ||
    Array.isArray(runs) ||
    Array.isArray(checks) ||
    typeof runs !== "object" ||
    typeof checks !== "object"
  )
    return false;
  const used = new Set();
  for (const [wall, r] of Object.entries(runs)) {
    if (
      !Object.hasOwn(turns, wall) ||
      !r ||
      !whole(r.from) ||
      !whole(r.to) ||
      r.to <= r.from ||
      r.to > 10000 ||
      !whole(r.left) ||
      r.left > r.to - r.from ||
      !validId(r.revision) ||
      !Array.isArray(r.ids) ||
      r.ids.length === 0 ||
      r.ids.length > 200 ||
      !Array.isArray(r.ends) ||
      r.ends.length !== 2
    )
      return false;
    for (const id of [...r.ids, ...r.ends.filter((v) => v !== null)]) {
      if (!validId(id) || used.has(id)) return false;
      used.add(id);
    }
  }
  return Object.entries(checks).every(
    ([key, v]) => CHECKS.includes(key) && CHECK_STATES.includes(v),
  );
}

export function describeWall(room, wall, run, models, pieces) {
  if (!run || pieces.some((p) => !p) || pieces.length !== run.ids.length)
    return null;
  const proposed = fitWall(room, wall, pieces, run.from, run.to, run.left);
  if (proposed.error) return null;
  const matches = (expected, actual) =>
    actual &&
    expected.r === actual.r &&
    close(expected.x, actual.x) &&
    close(expected.z, actual.z);
  const byId = new Map(models.map((a) => [a.id, a]));
  if (!proposed.moves.every((p) => matches(p, byId.get(p.id)))) return null;
  for (let i = 0; i < 2; i++) {
    const expected = proposed.ends[i],
      actual = byId.get(run.ends[i]);
    if (
      expected
        ? !matches(expected, actual) ||
          actual.type !== "fitFiller" ||
          expected.kick !== actual.kick ||
          !expected.size.every((v, k) => close(v, actual.size[k]))
        : run.ends[i] !== null
    )
      return null;
  }
  let x = run.from;
  const ids = [
    ...(run.ends[0] === null ? [] : [run.ends[0]]),
    ...run.ids,
    ...(run.ends[1] === null ? [] : [run.ends[1]]),
  ];
  const rows = ids.map((id) => {
    const a = byId.get(id),
      p = pieces.find((p) => p.id === id);
    const [w, h, y, d] = p
      ? [p.w, p.h, p.y, p.d]
      : [a.size[0], a.size[1], a.kick / 1000, a.size[2]];
    const row = {
      id,
      type: a.type,
      x,
      w: Math.round(w * 1000),
      h: Math.round(h * 1000),
      y: Math.round(y * 1000),
      d: Math.round(d * 1000),
    };
    x += row.w;
    return row;
  });
  return { ...proposed, rows };
}
