import { FAMILIES, dims } from './catalog.js?v=8';
import { ensureRoom, layoutWalls, setWallLen, setWallAngle, applyShape, addWall, blocksZones } from './room.js?v=8';

export function defaultState() {
  return {
    v: 1,
    room: { W: 3800, D: 3400, H: 2600, walls: { A: true, B: true, C: false }, island: { on: false, x: 900, z: 2300, len: 2400 } },
    s: { plinth: 100, wallTop: 2200, worktopT: 38, front: 'kasjmier', style: 'vlak', handle: 'stang-zwart', worktop: 'eiken', wall: 'warmwit', floor: 'eiken' },
    items: [],
  };
}
let uidN = 1;
export const uid = () => 'k' + (Date.now() % 100000).toString(36) + (uidN++).toString(36);

export function runGeom(st, r) {
  const geom = ensureRoom(st);
  if (r === 'I') {
    const island = st.room.island;
    return { o: [island.x, island.z], dir: [1, 0], n: [0, -1], len: island.len };
  }
  const w = geom.find(g => g.id === r);
  if (!w) return { o: [0, 0], dir: [1, 0], n: [0, 1], len: st.room.W || 1000 };
  return { o: w.o, dir: w.dir, n: w.n, len: w.len };
}
export function roomGeom(st) { return ensureRoom(st); }
export function activeRuns(st) {
  const geom = ensureRoom(st);
  const r = geom.filter(w => w.cabs).map(w => w.id);
  if (st.room.island.on) r.push('I');
  return r;
}
function openingBlocks(st, it) {
  const zones = zonesOf(FAMILIES[it.f].layer);
  const d = FAMILIES[it.f].layer === 'wall' ? dims(it, st.s) : null;
  return (st.room.openings || []).filter(op => {
    if (op.wall !== it.r || !blocksZones(op).some(z => zones.includes(z))) return false;
    if (op.kind === 'window' && d) {
      const y0 = op.sill || 0, y1 = y0 + (op.h || 1200);
      if (d.y + d.h <= y0 + 1 || d.y >= y1 - 1) return false;
    }
    return true;
  }).map(op => [op.p, op.p + op.w]);
}
// bezette verticale zones
export const zonesOf = layer => layer === 'base' ? ['floor'] : layer === 'wall' ? ['upper'] : layer === 'ceiling' ? ['ceiling'] : ['floor', 'upper'];
const shareZone = (a, b) => zonesOf(FAMILIES[a.f].layer).some(z => zonesOf(FAMILIES[b.f].layer).includes(z));

// rechthoek in plattegrond (mm): [x0,z0,x1,z1]
export function footprint(st, it) {
  const g = runGeom(st, it.r); const d = dims(it, st.s).d + 20;
  const a = [g.o[0] + g.dir[0] * it.p, g.o[1] + g.dir[1] * it.p];
  const b = [a[0] + g.dir[0] * it.w + g.n[0] * d, a[1] + g.dir[1] * it.w + g.n[1] * d];
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
}
const ov = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;

// Vind een vrije positie zo dicht mogelijk bij 'want'
export function resolvePos(st, it, want) {
  const len = runGeom(st, it.r).len;
  const others = st.items.filter(o => o !== it && o.u !== it.u && o.r === it.r && shareZone(o, it)).map(o => [o.p, o.p + o.w]).concat(openingBlocks(st, it)).sort((a, b) => a[0] - b[0]);
  // kandidaten: want, en randen van buren / wand
  let p = Math.round(want / 10) * 10;
  const snaps = [0, len - it.w]; others.forEach(([a, b]) => { snaps.push(b, a - it.w); });
  for (const sp of snaps) if (Math.abs(sp - want) < 60) { p = sp; break; }
  const free = q => q >= -0.5 && q + it.w <= len + 0.5 && others.every(([a, b]) => q + it.w <= a + 0.5 || q >= b - 0.5);
  if (free(p)) return p;
  const cands = snaps.filter(free).sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
  return cands.length ? cands[0] : null;
}
export function firstFree(st, it) {
  const len = runGeom(st, it.r).len;
  const others = st.items.filter(o => o.r === it.r && shareZone(o, it)).map(o => [o.p, o.p + o.w]).concat(openingBlocks(st, it)).sort((a, b) => a[0] - b[0]);
  let start = 0;
  // in hoek: vrijhouden wat de kasten op de achterwand de kamer in steken
  if ((it.r === 'B' || it.r === 'C') && st.room.walls.A) {
    for (const o of st.items) {
      if (o.r !== 'A' || !shareZone(o, it)) continue;
      const d = dims(o, st.s).d;
      const hit = it.r === 'B' ? o.p < d + 30 : o.p + o.w > st.room.W - d - 30;
      if (hit) start = Math.max(start, d + 20);
    }
  }
  let q = start;
  for (const [a, b] of others) { if (q + it.w <= a) return q; q = Math.max(q, b); }
  return q + it.w <= len ? q : null;
}

export function issues(st) {
  const out = []; const runs = activeRuns(st);
  st.items.forEach(it => {
    if (!runs.includes(it.r)) out.push({ u: it.u, k: 'issue.off' });
    else if (it.p < -1 || it.p + it.w > runGeom(st, it.r).len + 1) out.push({ u: it.u, k: 'issue.out' });
  });
  for (let i = 0; i < st.items.length; i++) for (let j = i + 1; j < st.items.length; j++) {
    const a = st.items[i], b = st.items[j];
    if (shareZone(a, b) && ov(footprint(st, a), footprint(st, b))) out.push({ u: b.u, k: a.r !== b.r ? 'issue.corner' : 'issue.overlap' });
  }
  st.items.forEach(it => {
    if (openingBlocks(st, it).some(([a, b]) => it.p < b - 1 && it.p + it.w > a + 1)) out.push({ u: it.u, k: 'issue.open' });
    if (FAMILIES[it.f].layer === 'wall' && FAMILIES[it.f].layout !== 'shelf') {
      const y = dims(it, st.s).y;
      if (y < st.s.plinth + 720 + st.s.worktopT + 450) out.push({ u: it.u, k: 'issue.low' });
    }
  });
  return out;
}

const layerOf = it => FAMILIES[it.f].layer;
export function matesOf(st, it, run = it.r) {
  return st.items.filter(o => o !== it && o.u !== it.u && !o._hide && o.r === run && layerOf(o) === layerOf(it)).sort((a, b) => a.p - b.p);
}
function hitsOpening(st, it) {
  return openingBlocks(st, it).some(([a, b]) => it.p < b - 1 && it.p + it.w > a + 1);
}
function pack(st, items, anchor, len) {
  const width = items.reduce((s, o) => s + o.w, 0);
  if (width > len + 1) return false;
  let p = Math.max(0, Math.min(Math.round(anchor), len - width));
  const prev = items.map(o => [o.r, o.p]);
  for (const o of items) { o.p = Math.round(p); p += o.w; }
  if (items.some(o => hitsOpening(st, o))) { items.forEach((o, i) => { o.r = prev[i][0]; o.p = prev[i][1]; }); return false; }
  return true;
}
export function wallRange(st, it) {
  const F = FAMILIES[it.f];
  const h = F.h || 720;
  const ceil = st.s.roomH || st.room.H || 2600;
  const wt = st.s.plinth + 720 + st.s.worktopT;
  const min = F.layout === 'shelf' ? wt + 20 : wt + 400;
  const max = Math.max(min, ceil - h);
  return { min, max, h, def: st.s.wallTop - h };
}
export function defaultLift(st, it) { return wallRange(st, it).def; }
export function snapLift(st, it, y, sticky = false) {
  const r = wallRange(st, it);
  let v = Math.round(y / 10) * 10;
  if (sticky) {
    const snaps = [r.def];
    for (const o of st.items) {
      if (o === it || o.u === it.u || o.r !== it.r || layerOf(o) !== 'wall') continue;
      const od = dims(o, st.s);
      snaps.push(od.y, od.y + od.h - r.h);
    }
    for (const s of snaps) if (Math.abs(s - y) <= 30) { v = Math.round(s); break; }
  }
  return Math.max(r.min, Math.min(r.max, v));
}
export function setLift(st, it, y, sticky = false) {
  if (layerOf(it) !== 'wall') return;
  it.lift = snapLift(st, it, y, sticky);
}
function overlaps(items) {
  const s = items.slice().sort((a, b) => a.p - b.p);
  for (let i = 1; i < s.length; i++) if (s[i].p < s[i - 1].p + s[i - 1].w - 1) return true;
  return false;
}
// Zet de kast op een wand: midden op een buur wisselt de plek, anders schuift de rij op.
export function placeAlong(st, it, run, along, anchor) {
  const len = runGeom(st, run).len;
  const mates = matesOf(st, it, run);
  const hit = mates.find(o => along >= o.p + o.w * 0.15 && along < o.p + o.w * 0.85);
  if (hit) {
    const ip = it.p, ir = it.r, hp = hit.p, hr = hit.r;
    it.r = hr; it.p = hp; hit.r = ir; hit.p = ip;
    const group = [it, hit, ...matesOf(st, it), ...matesOf(st, hit)];
    const uniq = [...new Map(group.map(o => [o.u, o])).values()];
    const bad = hitsOpening(st, it) || hitsOpening(st, hit) || uniq.some(o => overlaps(uniq.filter(x => x.r === o.r && layerOf(x) === layerOf(o))));
    if (bad) {
      it.r = run; hit.r = run; it.p = hp; hit.p = ip;
      const order = [it, ...mates].sort((a, b) => a.p - b.p);
      if (!pack(st, order, Math.min(ip, hp), len)) { it.r = ir; it.p = ip; hit.r = hr; hit.p = hp; return null; }
    }
    return { kind: 'swap', run: it.r, u: hit.u, at: it.p };
  }
  const order = mates.slice();
  let idx = order.findIndex(o => along < o.p + o.w / 2);
  if (idx < 0) idx = order.length;
  order.splice(idx, 0, it);
  const use = anchor != null ? anchor : (mates.length ? Math.min(...mates.map(o => o.p)) : Math.max(0, along - it.w / 2));
  it.r = run;
  if (!pack(st, order, use, len)) return null;
  return { kind: 'insert', run, at: it.p };
}
export function beginDrag(st, it) {
  const mates = matesOf(st, it);
  return {
    run: it.r,
    anchor: Math.min(it.p, ...(mates.length ? mates.map(o => o.p) : [it.p])),
    snapshot: JSON.parse(JSON.stringify(st)),
  };
}
function restoreDrag(st, drag) {
  const snap = drag.snapshot;
  if (st.room.island && snap.room.island) st.room.island.on = snap.room.island.on;
  const by = new Map(snap.items.map(o => [o.u, o]));
  for (const o of st.items) {
    const s = by.get(o.u); if (!s) continue;
    o.p = s.p; o.r = s.r;
    if (Number.isFinite(s.lift)) o.lift = s.lift; else delete o.lift;
    delete o._hide;
  }
}
export function previewPlace(st, it, drag, target) {
  restoreDrag(st, drag);
  if (!target || target.remove) { it._hide = true; return { kind: 'remove' }; }
  if (target.run === 'I' && st.room.island) st.room.island.on = true;
  if (drag.run !== target.run) {
    const left = matesOf(st, it, drag.run);
    if (left.length) pack(st, left, drag.anchor, runGeom(st, drag.run).len);
  }
  const res = placeAlong(st, it, target.run, target.along, drag.run === target.run ? drag.anchor : null);
  if (!res) { restoreDrag(st, drag); return { kind: 'blocked' }; }
  if (target.lift != null && layerOf(it) === 'wall') it.lift = snapLift(st, it, target.lift, true);
  return res;
}
export function interpretPoint(st, it, x, z, yMm) {
  let best = null;
  const runs = activeRuns(st).slice();
  if (!runs.includes('I')) runs.push('I');
  for (const r of runs) {
    const R = runGeom(st, r);
    if (!R || !R.len) continue;
    const along = (x - R.o[0]) * R.dir[0] + (z - R.o[1]) * R.dir[1];
    const off = (x - R.o[0]) * R.n[0] + (z - R.o[1]) * R.n[1];
    if (along < -280 || along > R.len + 280) continue;
    const dist = Math.abs(off);
    const limit = r === 'I' ? 700 : 520;
    if (dist < limit && (!best || dist < best.dist)) best = { run: r, along, dist };
  }
  if (!best) return { remove: true };
  const out = { run: best.run, along: best.along };
  if (yMm != null && layerOf(it) === 'wall') out.lift = yMm;
  return out;
}
export function shiftOrder(st, it, dir) {
  const mates = [it, ...matesOf(st, it)].sort((a, b) => a.p - b.p);
  const i = mates.indexOf(it), j = i + dir;
  if (j < 0 || j >= mates.length) {
    const p = resolvePos(st, it, it.p + dir * 10);
    if (p != null) it.p = p;
    return;
  }
  const order = mates.slice();
  order.splice(i, 1); order.splice(j, 0, it);
  pack(st, order, Math.min(...mates.map(o => o.p)), runGeom(st, it.r).len);
}
export function swapNeighbour(st, it, dir) {
  const mates = [it, ...matesOf(st, it)].sort((a, b) => a.p - b.p);
  const o = mates[mates.indexOf(it) + dir];
  if (!o) return false;
  const ip = it.p, op = o.p;
  it.p = op; o.p = ip;
  if (overlaps(mates) || hitsOpening(st, it) || hitsOpening(st, o)) {
    const order = mates.slice().sort((a, b) => a.p - b.p);
    if (!pack(st, order, Math.min(ip, op), runGeom(st, it.r).len)) { it.p = ip; o.p = op; return false; }
  }
  return true;
}
export function moveToRun(st, it, run) {
  if (run !== 'I' && !activeRuns(st).includes(run)) return false;
  if (run === 'I' && st.room.island) st.room.island.on = true;
  const prev = [it.r, it.p];
  const mates = matesOf(st, it, run);
  const len = runGeom(st, run).len;
  const end = mates.length ? mates[mates.length - 1].p + mates[mates.length - 1].w : 0;
  const saved = st.items;
  st.items = saved.filter(o => o !== it);
  it.r = run;
  let p = end + it.w <= len + 1 ? end : firstFree(st, it);
  st.items = saved;
  if (p == null) { it.r = prev[0]; it.p = prev[1]; return false; }
  it.p = p;
  if (hitsOpening(st, it)) { it.r = prev[0]; it.p = prev[1]; return false; }
  return true;
}

export const add = (st, f, r, w, p, extra = {}) => { const it = { u: uid(), f, r, w: w || FAMILIES[f].def, p: 0, ...extra }; const q = p ?? firstFree(st, it); if (q == null) return null; it.p = q; st.items.push(it); return it; };

export const STARTERS = {
  recht: { build(st) {
    st.room.walls = { A: true, B: false, C: false }; st.room.island.on = false; st.room.W = 3600;
    let p = 0; const put = (f, w, r = 'A') => { add(st, f, r, w, p); p += w; };
    put('tall-fridge', 600); put('base-drawers', 600); put('base-hob', 800); put('base-pan', 600); put('base-sink', 800); put('base-dw', 600);
    add(st, 'wall-door', 'A', 600, 600); add(st, 'wall-hood', 'A', 800, 1200); add(st, 'wall-door', 'A', 600, 2000); add(st, 'wall-door', 'A', 800, 2600);
  } },
  L: { build(st) {
    st.room.walls = { A: true, B: true, C: false }; st.room.island.on = false; st.room.W = 3800; st.room.D = 3400;
    let p = 0; const put = (f, w) => { add(st, f, 'A', w, p); p += w; };
    put('base-blind', 1100); put('base-drawers', 600); put('base-hob', 800); put('base-pan', 600); put('tall-oven', 600);
    add(st, 'wall-door', 'A', 600, 600); add(st, 'wall-hood', 'A', 800, 1700); add(st, 'wall-door', 'A', 600, 2500);
    let q = 600; const putB = (f, w) => { add(st, f, 'B', w, q); q += w; };
    putB('base-dw', 600); putB('base-sink', 800); putB('base-drawers', 600); putB('tall-fridge', 600);
    add(st, 'wall-shelf', 'B', 1200, 1050);
  } },
  U: { build(st) {
    st.room.walls = { A: true, B: true, C: true }; st.room.island.on = false; st.room.W = 3200; st.room.D = 3200;
    let p = 0; const put = (f, w) => { add(st, f, 'A', w, p); p += w; };
    put('base-drawers', 600); put('base-drawers', 400); put('base-sink', 1000); put('base-dw', 600); put('base-drawers', 600);
    add(st, 'wall-door', 'A', 600, 0); add(st, 'wall-open', 'A', 400, 600); add(st, 'wall-door', 'A', 600, 2000); add(st, 'wall-door', 'A', 600, 2600);
    let q = 600; ['base-pan:600', 'base-hob:900', 'base-drawers:600'].forEach(x => { const [f, w] = x.split(':'); add(st, f, 'B', +w, q); q += +w; });
    add(st, 'wall-hood', 'B', 900, 1200);
    q = 600; ['base-door:600', 'base-oven:600', 'tall-fridge:600', 'tall-pantry:600'].forEach(x => { const [f, w] = x.split(':'); add(st, f, 'C', +w, q); q += +w; });
  } },
  eiland: { build(st) {
    st.room.walls = { A: true, B: false, C: false }; st.room.W = 4200; st.room.D = 4200; st.room.island = { on: true, x: 1000, z: 2500, len: 2400 };
    let p = 0; const put = (f, w) => { add(st, f, 'A', w, p); p += w; };
    put('tall-fridge', 600); put('tall-oven', 600); put('tall-pantry', 600); put('base-drawers', 600); put('base-sink', 1000); put('base-dw', 600);
    add(st, 'wall-shelf', 'A', 1200, 2500);
    p = 0; ['base-drawers:600', 'base-hob:900', 'base-pan:900'].forEach(x => { const [f, w] = x.split(':'); add(st, f, 'I', +w, p); p += +w; });
  } },
  leeg: { build(st) { st.room.walls = { A: true, B: true, C: true }; } },
  raam: { build(st) {
    st.room.walls = { A: true, B: true, C: false }; st.room.island.on = false;
    st.room.W = 4200; st.room.D = 3200; st.room.H = 2600;
    st.s.wallTop = 2200; st.s.plinth = 100;
    st.room.openings = [{ id: 'win1', wall: 'A', kind: 'window', p: 1400, w: 1000, h: 1000, sill: 950, d: 120 }];
    const put = (f, w, p, r = 'A', extra) => add(st, f, r, w, p, extra);
    put('base-blind', 1100, 0, 'A', { hinge: 'L' });
    put('filler', 20, 1100);
    put('base-sink', 800, 1120);
    put('base-door', 600, 1920);
    put('base-door', 500, 2520);
    put('tall-fridge-oven', 600, 3120, 'A', { hinge: 'L' });
    put('ceiling-panel', 600, 3120, 'A', { interior: 'vent' });
    put('wall-door', 600, 800);
    put('wall-door', 600, 2500);
    put('base-hob', 800, 600, 'B');
    put('base-drawers', 600, 1400, 'B');
    put('base-door', 600, 2000, 'B');
    put('wall-door', 600, 700, 'B');
    put('wall-door', 800, 1400, 'B');
  } },
};

export function starter(key) { const st = defaultState(); STARTERS[key].build(st); return st; }

// werkbladsegmenten per wand
export function worktops(st) {
  const res = [];
  for (const r of activeRuns(st)) {
    const its = st.items.filter(i => i.r === r && FAMILIES[i.f].layer === 'base' && !FAMILIES[i.f].noTop).sort((a, b) => a.p - b.p);
    let seg = null;
    for (const it of its) { if (seg && it.p <= seg.b + 1) seg.b = Math.max(seg.b, it.p + it.w); else { seg = { r, a: it.p, b: it.p + it.w }; res.push(seg); } }
  }
  // hoekoverlap: B/C werkblad starten achter het werkblad van A
  const aSegs = res.filter(s => s.r === 'A');
  res.forEach(s => {
    if (s.r === 'B' && aSegs.some(a => a.a < 640) && s.a < 640) s.a = 640;
    if (s.r === 'C' && aSegs.some(a => a.b > st.room.W - 640) && s.a < 640) s.a = 640;
  });
  return res.filter(s => s.b - s.a > 20).map(s => ({ ...s, len: s.b - s.a, depth: s.r === 'I' ? 950 : 640 }));
}

// Oude studio-snapshots (meters, type/x/z) naar dit model. Onbekende types vallen weg.
const LEGACY_FAM = [
  [/wallFill/i, 'wall-filler'], [/tallFill/i, 'tall-filler'], [/fitFiller|^fill/i, 'filler'],
  [/blind/i, 'base-blind'], [/^corner/i, 'base-corner'], [/^sink/i, 'base-sink'],
  [/^dish/i, 'base-dw'], [/^oven/i, 'base-oven'], [/^hob/i, 'base-hob'],
  [/towerFridge|^fridge/i, 'tall-fridge'], [/towerOven|towerCombi/i, 'tall-oven'],
  [/^tall/i, 'tall-pantry'], [/^hood/i, 'wall-hood'], [/wallShelf/i, 'wall-shelf'],
  [/^lift|wallLift/i, 'wall-flap'], [/wallHigh/i, 'wall-tall'], [/^wall/i, 'wall-door'],
  [/fourDraw/i, 'base-drawers4'], [/twoDraw|^draw/i, 'base-drawers'],
  [/^pull/i, 'base-pullout'], [/^island/i, 'base-drawers'], [/^base/i, 'base-door'],
];
function legacyFamily(type) {
  const name = String(type || '');
  for (const [re, f] of LEGACY_FAM) if (re.test(name)) return f;
  return null;
}
function legacyWidth(type, size, fam) {
  const F = FAMILIES[fam];
  let mm = Array.isArray(size) && Number.isFinite(size[0]) ? Math.round(size[0] * 1000) : 0;
  if (!mm) { const m = String(type).match(/(\d{2,3})$/); if (m) mm = +m[1] * 10; }
  if (!F) return mm || 600;
  if (F.free) return Math.max(F.free[0], Math.min(F.free[1], mm || F.def));
  if (F.widths.includes(mm)) return mm;
  return F.widths.slice().sort((a, b) => Math.abs(a - (mm || F.def)) - Math.abs(b - (mm || F.def)))[0];
}
function importLegacy(raw) {
  const st = defaultState();
  st.room.W = Math.max(400, Math.min(12000, Math.round(raw.w * 1000)));
  st.room.D = Math.max(400, Math.min(12000, Math.round(raw.d * 1000)));
  st.room.H = Math.max(1800, Math.min(4500, Math.round((raw.height || 2.6) * 1000)));
  st.room.walls = { A: false, B: false, C: false };
  st.room.island.on = false;
  const pending = [];
  let iMin = Infinity, iMax = -Infinity, iZ = null;
  for (const a of raw.items) {
    const f = legacyFamily(a?.type);
    if (!f || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
    const w = legacyWidth(a.type, a.size, f);
    const depth = Array.isArray(a.size) && Number.isFinite(a.size[2]) ? a.size[2] : (/^wall|hood|lift/i.test(String(a.type)) ? 0.32 : 0.56);
    const r = ((a.r || 0) % 4 + 4) % 4;
    const cx = (a.x + raw.w / 2) * 1000;
    const cz = (a.z + raw.d / 2) * 1000;
    const hinge = a.hinge === 'right' ? 'R' : 'L';
    let wall = 'A', p = cx - w / 2, near = true;
    if (r === 0) { wall = 'A'; p = cx - w / 2; near = (a.z - depth / 2 + raw.d / 2) < 0.25; }
    else if (r === 1) { wall = 'B'; p = cz - w / 2; near = (a.x - depth / 2 + raw.w / 2) < 0.25; }
    else if (r === 2) { wall = 'F'; p = st.room.W - cx - w / 2; near = (raw.d / 2 - a.z - depth / 2) < 0.25; }
    else { wall = 'C'; p = cz - w / 2; near = (raw.w / 2 - a.x - depth / 2) < 0.25; }
    if (!near) { iMin = Math.min(iMin, cx - w / 2); iMax = Math.max(iMax, cx + w / 2); iZ = cz; pending.push({ f, r: 'I', w, cx, hinge }); continue; }
    if (wall === 'A' || wall === 'B' || wall === 'C') st.room.walls[wall] = true;
    pending.push({ f, r: wall, w, p, hinge });
  }
  if (iZ != null) {
    st.room.island.on = true;
    st.room.island.x = Math.max(0, Math.round(iMin));
    st.room.island.len = Math.max(600, Math.round(iMax - iMin));
    st.room.island.z = Math.max(400, Math.round(iZ));
  }
  ensureRoom(st);
  if (pending.some(it => it.r === 'F')) { const fw = st.room.chain.find(w => w.id === 'F'); if (fw) fw.cabs = true; delete st.room._geom; }
  for (const it of pending) {
    if (it.r === 'I') it.p = it.cx - it.w / 2 - st.room.island.x;
    const len = runGeom(st, it.r).len;
    const p = Math.max(0, Math.min(Math.round(it.p), Math.max(0, len - it.w)));
    st.items.push({ u: uid(), f: it.f, r: it.r, w: it.w, p, hinge: it.hinge });
  }
  const wallOf = { back: 'A', left: 'B', right: 'C', front: 'F' };
  st.room.openings = [];
  for (const o of raw.openings || []) {
    const wall = wallOf[o?.wall];
    if (!wall || !Number.isFinite(o.offset) || !Number.isFinite(o.width)) continue;
    const ww = Math.round(o.width * 1000), off = Math.round(o.offset * 1000);
    const len = runGeom(st, wall).len;
    st.room.openings.push({
      id: 'o' + (st.room.openings.length + 1), wall,
      kind: o.type === 'door' ? 'door' : 'window',
      p: Math.max(0, wall === 'F' ? len - off - ww : off),
      w: ww, h: Math.round((o.height || 1) * 1000), sill: Math.round((o.sill || 0) * 1000), d: 120,
    });
  }
  ensureRoom(st);
  return st;
}

// compacte deel-link
export function encode(st) {
  const copy = JSON.parse(JSON.stringify(st));
  delete copy.drop;
  copy.items.forEach(i => delete i._hide);
  const json = JSON.stringify(copy);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(str) {
  let b = str.replace(/-/g, '+').replace(/_/g, '/');
  if (b.length % 4) b += '='.repeat(4 - (b.length % 4));
  const st = JSON.parse(decodeURIComponent(escape(atob(b))));
  if (st && st.v === 1 && Array.isArray(st.items)) {
    st.items = st.items.filter(i => i && FAMILIES[i.f]);
    ensureRoom(st);
    return st;
  }
  if (st && st.version === 1 && Array.isArray(st.items) && Number.isFinite(st.w) && Number.isFinite(st.d)) return importLegacy(st);
  throw new Error('ongeldig');
}
export { setWallLen, setWallAngle, applyShape, addWall, layoutWalls };
