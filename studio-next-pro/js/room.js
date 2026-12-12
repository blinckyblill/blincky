// Room polygon, openings and Quest plane conversion. Lengths are millimetres.
// angle is the interior corner at the end of a wall. 90 is a normal corner, 270 folds back.

const LETTERS = 'ABCDEFGHJKLMNOPQRSTUVWXYZ';

export function nextWallId(chain) {
  const used = new Set(chain.map(w => w.id));
  for (const c of LETTERS) if (!used.has(c)) return c;
  return 'Z' + chain.length;
}

export function rectChain(W, D, flags = {}) {
  return [
    { id: 'A', len: W, angle: 90, cabs: flags.A !== false },
    { id: 'C', len: D, angle: 90, cabs: !!flags.C },
    { id: 'F', len: W, angle: 90, cabs: false },
    { id: 'B', len: D, angle: 90, cabs: flags.B !== false, flip: true },
  ];
}

export function shapeChain(shape, W = 3800, D = 3400, flags = {}) {
  if (shape === 'L') return [
    { id: 'A', len: 5000, angle: 90, cabs: true },
    { id: 'C', len: 1600, angle: 90, cabs: true },
    { id: 'D', len: 3000, angle: 270, cabs: true },
    { id: 'E', len: 1600, angle: 90, cabs: true },
    { id: 'G', len: 2000, angle: 90, cabs: true },
    { id: 'B', len: 3200, angle: 90, cabs: true },
  ];
  if (shape === 'U') return [
    { id: 'A', len: 4800, angle: 90, cabs: true },
    { id: 'C', len: 3000, angle: 90, cabs: true },
    { id: 'F', len: 1600, angle: 90, cabs: false },
    { id: 'E', len: 1400, angle: 270, cabs: true },
    { id: 'D', len: 1600, angle: 270, cabs: true },
    { id: 'G', len: 1400, angle: 90, cabs: true },
    { id: 'H', len: 1600, angle: 90, cabs: false },
    { id: 'B', len: 3000, angle: 90, cabs: true },
  ];
  return rectChain(W, D, flags);
}

export function layoutWalls(chain) {
  let x = 0, z = 0, hdg = 0;
  const out = chain.map(w => {
    const turn = (180 - (w.angle ?? 90)) * Math.PI / 180;
    const dir = [Math.cos(hdg), Math.sin(hdg)];
    const left = [-dir[1], dir[0]];
    const a = [x, z];
    x += dir[0] * w.len;
    z += dir[1] * w.len;
    const b = [x, z];
    const wall = { ...w, a, b, o: [...a], dir: [...dir], n: [...left], len: w.len };
    hdg += turn;
    return wall;
  });
  for (const w of out) {
    if (!w.flip) continue;
    w.o = [...w.b];
    w.dir = [-w.dir[0], -w.dir[1]];
  }
  return out;
}

export function closureError(chain) {
  const g = layoutWalls(chain);
  if (!g.length) return Infinity;
  const end = g[g.length - 1].b;
  return Math.hypot(end[0] - g[0].a[0], end[1] - g[0].a[1]);
}

export function roomBounds(geom) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const w of geom) for (const p of [w.a, w.b]) {
    minX = Math.min(minX, p[0]); minZ = Math.min(minZ, p[1]);
    maxX = Math.max(maxX, p[0]); maxZ = Math.max(maxZ, p[1]);
  }
  if (!isFinite(minX)) return { minX: 0, minZ: 0, maxX: 1000, maxZ: 1000, W: 1000, D: 1000 };
  return { minX, minZ, maxX, maxZ, W: Math.max(1, maxX - minX), D: Math.max(1, maxZ - minZ) };
}

export function ensureRoom(st) {
  const r = st.room;
  if (!r.chain) {
    r.shape = 'rect';
    r.chain = rectChain(r.W || 3800, r.D || 3400, r.walls || {});
  }
  if (!r.openings) r.openings = [];
  r.chain.forEach(w => { if (w.angle == null) w.angle = 90; if (w.cabs == null) w.cabs = false; });
  const geom = layoutWalls(r.chain);
  const box = roomBounds(geom);
  if (r.shape === 'rect') {
    const A = r.chain.find(w => w.id === 'A');
    const depth = r.chain.find(w => w.id === 'B') || r.chain.find(w => w.id === 'C');
    if (A) r.W = A.len;
    if (depth) r.D = depth.len;
  } else {
    r.W = Math.round(box.W);
    r.D = Math.round(box.D);
  }
  if (!r.walls) r.walls = { A: true, B: true, C: false };
  for (const id of ['A', 'B', 'C']) {
    const w = r.chain.find(x => x.id === id);
    if (w) r.walls[id] = !!w.cabs;
  }
  r._geom = geom;
  if (st.s) st.s.roomH = r.H || 2600;
  return geom;
}

export function setWallLen(st, id, len) {
  const r = st.room;
  const w = r.chain.find(x => x.id === id);
  if (!w) return;
  const n = Math.max(400, Math.min(12000, Math.round(len / 10) * 10));
  if (r.shape === 'rect' && (id === 'A' || id === 'F')) {
    r.chain.forEach(x => { if (x.id === 'A' || x.id === 'F') x.len = n; });
  } else if (r.shape === 'rect' && (id === 'B' || id === 'C')) {
    r.chain.forEach(x => { if (x.id === 'B' || x.id === 'C') x.len = n; });
  } else w.len = n;
  delete r._geom;
}

export function setWallAngle(st, id, angle) {
  const w = st.room.chain.find(x => x.id === id);
  if (!w) return;
  w.angle = Math.max(30, Math.min(330, Math.round(angle)));
  st.room.shape = 'poly';
  delete st.room._geom;
}

export function applyShape(st, shape) {
  const r = st.room;
  const flags = {};
  (r.chain || []).forEach(w => { flags[w.id] = w.cabs; });
  if (!r.chain) Object.assign(flags, r.walls || {});
  r.shape = shape === 'poly' ? 'poly' : shape;
  if (shape === 'poly') {
    if (!r.chain) r.chain = rectChain(r.W || 3800, r.D || 3400, flags);
    r.shape = 'poly';
  } else r.chain = shapeChain(shape, r.W || 3800, r.D || 3400, flags);
  r.openings = (r.openings || []).filter(op => r.chain.some(w => w.id === op.wall));
  delete r._geom;
  ensureRoom(st);
}

export function addWall(st) {
  ensureRoom(st);
  st.room.shape = 'poly';
  st.room.chain.push({ id: nextWallId(st.room.chain), len: 1200, angle: 90, cabs: true });
  delete st.room._geom;
}

export function blocksZones(op) {
  if (op.kind === 'window') return ['upper'];
  if (op.kind === 'radiator') return ['floor'];
  return ['floor', 'upper'];
}

function labelOf(p) {
  return String(p.semanticLabel || '').toLowerCase().replace(/[_\s]+/g, ' ').trim();
}
function cls(p) {
  const s = labelOf(p);
  if (s.includes('window')) return 'window';
  if (s.includes('door')) return 'door';
  if (s.includes('floor')) return 'floor';
  if (s.includes('ceiling')) return 'ceiling';
  if (s === 'wall') return 'wall';
  return '';
}
function centroid(poly) {
  const c = { x: 0, y: 0, z: 0 };
  poly.forEach(p => { c.x += p.x; c.y += p.y; c.z += p.z; });
  c.x /= poly.length; c.y /= poly.length; c.z /= poly.length;
  return c;
}
function wallMeasure(poly) {
  const c = centroid(poly);
  let best = 0, tang = [1, 0];
  for (let i = 0; i < poly.length; i++) for (let j = i + 1; j < poly.length; j++) {
    const dx = poly[j].x - poly[i].x, dz = poly[j].z - poly[i].z, d = dx * dx + dz * dz;
    if (d > best) { best = d; tang = [dx, dz]; }
  }
  const L = Math.hypot(tang[0], tang[1]) || 1;
  tang = [tang[0] / L, tang[1] / L];
  const ys = poly.map(p => p.y);
  const proj = poly.map(p => p.x * tang[0] + p.z * tang[1]);
  const minP = Math.min(...proj), maxP = Math.max(...proj);
  const length = maxP - minP;
  const mid = (minP + maxP) / 2;
  const anchor = { x: c.x - tang[0] * (c.x * tang[0] + c.z * tang[1] - mid), z: c.z - tang[1] * (c.x * tang[0] + c.z * tang[1] - mid) };
  const start = { x: anchor.x - tang[0] * length / 2, z: anchor.z - tang[1] * length / 2 };
  return { c, tang, length, start, minY: Math.min(...ys), maxY: Math.max(...ys) };
}

export function planesToRoom(planes) {
  if (!planes || !planes.length) return { error: 'no-planes' };
  const walls = [], openings = [];
  let ceilingY = null;
  for (const p of planes) {
    const k = cls(p);
    const poly = p.polygon || [];
    if (poly.length < 3) continue;
    if (k === 'ceiling') ceilingY = centroid(poly).y;
    else if (k === 'wall') walls.push(wallMeasure(poly));
    else if (k === 'door' || k === 'window') openings.push({ kind: k === 'door' ? 'door' : 'window', ...wallMeasure(poly) });
  }
  if (walls.length < 3) return { error: 'no-planes' };
  const segs = walls.map(w => ({
    a: [w.start.x, w.start.z],
    b: [w.start.x + w.tang[0] * w.length, w.start.z + w.tang[1] * w.length],
    length: w.length, minY: w.minY, maxY: w.maxY, c: w.c,
  }));
  const used = new Set([0]);
  const loop = [segs[0]];
  let tip = segs[0].b;
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (let n = 1; n < segs.length; n++) {
    let best = -1, bestD = 1e9, flip = false;
    segs.forEach((s, i) => {
      if (used.has(i)) return;
      const da = dist(tip, s.a), db = dist(tip, s.b);
      if (da < bestD) { bestD = da; best = i; flip = false; }
      if (db < bestD) { bestD = db; best = i; flip = true; }
    });
    if (best < 0) break;
    used.add(best);
    const s = segs[best];
    if (flip) { const t = s.a; s.a = s.b; s.b = t; }
    loop.push(s);
    tip = s.b;
  }
  const direction = s => {
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = Math.hypot(dx, dz) || 1;
    return [dx / L, dz / L];
  };
  let dirs = loop.map(direction);
  let spin = 0;
  dirs.forEach((d, i) => { const n = dirs[(i + 1) % dirs.length]; spin += Math.atan2(d[0] * n[1] - d[1] * n[0], d[0] * n[0] + d[1] * n[1]); });
  if (spin < 0) {
    loop.reverse();
    loop.forEach(s => { const t = s.a; s.a = s.b; s.b = t; });
    dirs = loop.map(direction);
  }
  const chain = loop.map((w, i) => {
    const d = dirs[i], n = dirs[(i + 1) % dirs.length];
    const turn = Math.atan2(d[0] * n[1] - d[1] * n[0], d[0] * n[0] + d[1] * n[1]) * 180 / Math.PI;
    let angle = Math.round(180 - turn);
    while (angle < 30) angle += 360;
    while (angle > 330) angle -= 360;
    angle = Math.max(30, Math.min(330, angle));
    return { id: LETTERS[i] || ('W' + i), len: Math.max(400, Math.round(w.length * 1000)), angle, cabs: true };
  });
  const laid = layoutWalls(chain);
  const mapped = openings.map(op => {
    let best = null, bestD = 1e9;
    for (const w of laid) {
      const ax = op.c.x * 1000 - w.a[0], az = op.c.z * 1000 - w.a[1];
      const along = ax * (w.b[0] - w.a[0]) / w.len + az * (w.b[1] - w.a[1]) / w.len;
      const px = w.a[0] + (w.b[0] - w.a[0]) * (along / w.len), pz = w.a[1] + (w.b[1] - w.a[1]) * (along / w.len);
      const dist = Math.hypot(op.c.x * 1000 - px, op.c.z * 1000 - pz);
      if (dist < bestD) { bestD = dist; best = { wall: w.id, along, len: w.len }; }
    }
    if (!best || bestD > 800) return null;
    const width = Math.round(op.length * 1000);
    const height = Math.max(200, Math.round((op.maxY - op.minY) * 1000));
    const p = Math.max(0, Math.min(best.len - width, Math.round(best.along - width / 2)));
    const opening = { id: 'o' + Math.round(Math.random() * 1e6).toString(36), wall: best.wall, kind: op.kind, p, w: width, h: height, sill: 0, d: 120 };
    if (op.kind === 'window') opening.sill = Math.max(0, Math.round(op.minY * 1000));
    return opening;
  }).filter(Boolean);
  const H = ceilingY != null ? Math.max(2200, Math.min(3500, Math.round(ceilingY * 1000))) : Math.max(2200, Math.min(3500, Math.round(Math.max(...walls.map(w => w.maxY)) * 1000)));
  return { H, chain, openings: mapped, shape: 'poly' };
}
