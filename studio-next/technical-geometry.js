import {quarterTurn, rotatePlan} from './geometry.js';

export const ELEVATION_WALLS = Object.freeze(['back', 'left', 'front', 'right']);
export const MAX_BACK_GAP_MM = 30;
const EPS = 1e-8;
const roomHeight = room => room.height ?? room.h ?? 2.65;
const mm = value => Math.round(value * 1000) || 0;
const metres = value => value / 1000;
const measure = value => Number.isFinite(value) && value > 0;
const topKinds = new Set([
  'door', 'door2', 'draw', 'drawerDoor', 'nicheBase', 'sink', 'oven',
  'hob', 'corner', 'blind', 'dish', 'openBase', 'filler',
]);

function validRect(rect) {
  return rect && [rect.x0, rect.x1, rect.z0, rect.z1].every(Number.isFinite)
    && rect.x1 > rect.x0 && rect.z1 > rect.z0;
}

function fromFootprint(p) {
  if (!p || ![p.x, p.z].every(Number.isFinite) || !measure(p.w) || !measure(p.d)) return null;
  return {x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2};
}

function fromPart(part) {
  const given = Array.isArray(part.footprints) ? part.footprints.map(fromFootprint).filter(validRect) : [];
  if (given.length) return given;
  const odd = quarterTurn(part.r) % 2;
  const box = fromFootprint({x: part.x, z: part.z, w: odd ? part.depth : part.width, d: odd ? part.width : part.depth});
  return box ? [box] : [];
}

function planRectMm(room, r) {
  return {
    x0: mm(r.x0 + room.w / 2), x1: mm(r.x1 + room.w / 2),
    z0: mm(r.z0 + room.d / 2), z1: mm(r.z1 + room.d / 2),
  };
}

function surfaceRect(surface) {
  if (validRect(surface.boundsMm)) {
    const {x0, x1, z0, z1} = surface.boundsMm;
    return {x0: metres(x0), x1: metres(x1), z0: metres(z0), z1: metres(z1)};
  }
  return fromFootprint(surface);
}

function intersect(a, b) {
  const r = {x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), z0: Math.max(a.z0, b.z0), z1: Math.min(a.z1, b.z1)};
  return r.x1-r.x0 > EPS && r.z1-r.z0 > EPS ? r : null;
}

function wallLength(room, wall) { return wall === 0 || wall === 2 ? room.w : room.d; }

function gapAt(room, wall, r) {
  switch (wall) {
    case 0: return r.z0 + room.d / 2;
    case 1: return r.x0 + room.w / 2;
    case 2: return room.d / 2 - r.z1;
    default: return room.w / 2 - r.x1;
  }
}

// All elevations are read left to right while facing the wall from inside.
function spanAt(room, wall, r) {
  switch (wall) {
    case 0: return [r.x0 + room.w / 2, r.x1 + room.w / 2];
    case 1: return [room.d / 2-r.z1, room.d / 2-r.z0];
    case 2: return [room.w / 2-r.x1, room.w / 2-r.x0];
    default: return [r.z0 + room.d / 2, r.z1 + room.d / 2];
  }
}

function extent(room, wall, rects) {
  const spans = rects.map(r => spanAt(room, wall, r));
  return [Math.min(...spans.map(s => s[0])), Math.max(...spans.map(s => s[1]))];
}

function allowedGap(gap) {
  return gap >= -0.001 - EPS && gap <= metres(MAX_BACK_GAP_MM) + EPS;
}

function primaryGap(room, wall, part, rects) {
  if (measure(part.attachDepth) && [part.x, part.z].every(Number.isFinite)) {
    const [dx,dz] = rotatePlan(0,-part.attachDepth/2,wall);
    const x = part.x + dx, z = part.z + dz;
    return gapAt(room,wall,{x0:x,x1:x,z0:z,z1:z});
  }
  return Math.min(...rects.map(r => gapAt(room,wall,r)));
}

function attachedWalls(room, part, rects) {
  const facing = quarterTurn(part.r);
  const out = [];
  if (allowedGap(primaryGap(room,facing,part,rects))) out.push(facing);
  if (part.kind === 'corner' && rects.length > 1) {
    // An L-corner's return front also has a wall-backed arm, on its left.
    const side = (facing + 1) % 4;
    if (allowedGap(Math.min(...rects.map(r => gapAt(room,side,r))))) out.push(side);
  }
  return out;
}

function inputMm(part) {
  const result = {...part};
  for (const key of ['x','z','width','depth','bottom','height','attachDepth'])
    if (Number.isFinite(result[key])) result[key] = mm(result[key]);
  if (Array.isArray(part.footprints)) result.footprints = part.footprints.map(p => ({
    ...p, x: mm(p.x), z:mm(p.z), w:mm(p.w), d:mm(p.d),
  }));
  return result;
}

function openingOn(room, wall, opening, height) {
  if (!opening || opening.wall !== ELEVATION_WALLS[wall]
    || !measure(opening.width) || !measure(opening.height)
    || ![opening.offset, opening.sill].every(Number.isFinite)) return null;
  const len = wallLength(room, wall);
  const start = opening.offset, end = start + opening.width;
  const bottom = opening.sill, top = bottom + opening.height;
  if (start < -EPS || end > len + EPS || bottom < -EPS || top > height + EPS) return null;
  const [from,to] = wall === 1 || wall === 2 ? [len-end,len-start] : [start,end];
  return {id: opening.id, type: opening.type, from:mm(from), to:mm(to), bottom:mm(bottom), top:mm(top)};
}

function mergeSurfaceSpans(spans) {
  const bySection = new Map();
  for (const s of spans) {
    const key = `${s.kind}:${s.bottom}:${s.top}`;
    if (!bySection.has(key)) bySection.set(key,[]);
    bySection.get(key).push(s);
  }
  const out = [];
  for (const group of bySection.values()) {
    let run = null;
    for (const s of group.sort((a,b) => a.from - b.from || a.to - b.to)) {
      if (run && s.from <= run.to) run.to = Math.max(run.to,s.to);
      else {
        run = {...s};
        out.push(run);
      }
    }
  }
  return out.sort((a,b) => a.bottom-b.bottom || a.from-b.from || a.to-b.to);
}

function generatedSurfaceSpans(room, wall, surfaces, attached) {
  const spans = [];
  for (const surface of surfaces) {
    if (!surface || !['worktop','plinth'].includes(surface.kind) || !Number.isFinite(surface.y) || !measure(surface.h)) continue;
    const rect = surfaceRect(surface);
    if (!rect) continue;
    const bottom = surface.y - surface.h/2, top = surface.y + surface.h/2;
    for (const {part,rects} of attached) {
      // Only overlap actual plan supports. This excludes island-only tiles and
      // does not insert fictitious toe kick between non-touching cabinets.
      if (surface.kind === 'worktop' && (!(part.surfaceSupport ?? topKinds.has(part.kind))
          || bottom < part.bottom + part.height - 0.001 - EPS
          || bottom > part.bottom + part.height + 0.001 + EPS)) continue;
      if (surface.kind === 'plinth' && (part.bottom > top + 0.001 + EPS
          || part.kind?.startsWith('wall') || part.kind === 'worktop' || part.plinthSupport === false)) continue;
      for (const r of rects) {
        const clipped = intersect(rect,r);
        if (!clipped) continue;
        const [from,to] = spanAt(room,wall,clipped).map(mm);
        if (to > from) spans.push({kind:surface.kind,from,to,bottom:mm(bottom),top:mm(top)});
      }
    }
  }
  return mergeSurfaceSpans(spans);
}

const byHorizontal = (a,b) => a.from-b.from || a.bottom-b.bottom || a.to-b.to;

// Positions/dimensions are metres in caller data. The drawing data is mm,
// with plan rectangles measured from the back-left room corner and elevation
// offsets from the viewer's left. Part centers retain their model origin.
// Parts not backed by a facing wall stay in the plan.
export function technicalData(room,parts = [],surfaces = []) {
  if (!room || !measure(room.w) || !measure(room.d) || !measure(roomHeight(room))) throw new RangeError('Invalid technical drawing room dimensions');
  const h = roomHeight(room), plan = [], unassigned = [];
  const assignments = ELEVATION_WALLS.map(() => []);
  const walls = ELEVATION_WALLS.map((wall,i) => ({
    wall, width:mm(wallLength(room,i)), height:mm(h), parts:[], surfaces:[],
    openings: (Array.isArray(room.openings) ? room.openings : [])
      .map(o => openingOn(room,i,o,h)).filter(Boolean).sort(byHorizontal),
  }));
  for (const part of parts) {
    if (!part || !Number.isFinite(part.bottom) || !measure(part.height)) continue;
    const rects = fromPart(part);
    if (!rects.length) continue;
    const output = inputMm(part);
    plan.push({
      ...output,
      upper: part.kind?.startsWith('wall') ?? false,
      aboveCeiling: part.bottom + part.height > h + EPS,
      rects: rects.map(r => planRectMm(room,r)),
    });
    const matches = attachedWalls(room,part,rects);
    if (!matches.length) unassigned.push(part.id);
    for (const i of matches) {
      const [from,to] = extent(room,i,rects);
      walls[i].parts.push({...output,from:mm(from),to:mm(to),bottom:mm(part.bottom),top:mm(part.bottom+part.height)});
      assignments[i].push({part,rects});
    }
  }
  for (const [i,wall] of walls.entries()) {
    wall.parts.sort(byHorizontal);
    wall.surfaces = generatedSurfaceSpans(room,i,surfaces,assignments[i]);
  }
  return {w:mm(room.w),d:mm(room.d),h:mm(h),walls,plan,unassigned};
}
