import {rotatePlan, rotatedExtent} from './geometry.js';
import {validFixtures} from './fixtures.js';
import {TRIMMED_CORNER_TYPE} from './corner-trim.js';

// User-editable planning examples, not product specs or installation plans.
const SINK = Object.freeze({type: 'base60', fixtures: Object.freeze({primary: 'sink-single', faucet: 'tap'})});
const DISH = Object.freeze({type: 'dish60'});
const PREP = Object.freeze({type: 'draw60'});
const HOB = Object.freeze({type: 'base60', fixtures: Object.freeze({primary: 'hob'}), hood: true});
const OVEN = Object.freeze({type: 'oven60'});
const FRIDGE = Object.freeze({type: 'fridge60'});
const REAR = [SINK, DISH, PREP];
const RETURN = [HOB, OVEN, FRIDGE];
const STRAIGHT = [FRIDGE, DISH, SINK, PREP, HOB, OVEN];
const WALLS = ['back', 'left', 'front', 'right'];
const EPS = 1e-8;

function dimensions(catalog, type) {
  const entry = catalog?.[type];
  if (!Array.isArray(entry) || !entry.slice(1, 4).every(n => Number.isFinite(n) && n > 0) || entry.length < 5) return null;
  return entry.slice(1, 4);
}

function appendRun(target, catalog, parts, start, side = false) {
  let offset = start;
  for (const part of parts) {
    const [w, , d] = dimensions(catalog, part.type);
    const center = offset + w / 2;
    const axis = side ? {x: d / 2, z: center, r: 1} : {x: center, z: d / 2, r: 0};
    target.push({...part, ...axis});
    if (part.hood) {
      const [, , depth] = dimensions(catalog, 'hood60');
      // Backs touch the same wall, even though upper and lower depths differ.
      target.push({type: 'hood60', ...axis, ...(side ? {x: depth / 2} : {z: depth / 2})});
    }
    offset += w;
  }
}

function lShape(catalog, reverse, type = 'corner90') {
  const [width, , depth] = dimensions(catalog, type);
  const units = [{type, x: width / 2, z: depth / 2, r: 0}];
  appendRun(units, catalog, reverse ? RETURN : REAR, width);
  appendRun(units, catalog, reverse ? REAR : RETURN, depth, true);
  return units;
}

function fitExtent(items, catalog) {
  let along = 0, inward = 0;
  for (const a of items) {
    const [w, d] = rotatedExtent(a, dimensions(catalog, a.type));
    along = Math.max(along, a.x + w / 2);
    inward = Math.max(inward, a.z + d / 2);
  }
  return {along, inward};
}

function origin(room, rotation) {
  switch (rotation) {
    case 0: return [-room.w / 2, -room.d / 2];
    case 1: return [-room.w / 2, room.d / 2];
    case 2: return [room.w / 2, room.d / 2];
    default: return [room.w / 2, -room.d / 2];
  }
}

function straightOffsets(room, rotation, wall, span) {
  const slack = Math.max(0, wall - span);
  const out = [];
  const add = value => {
    if (value >= -EPS && value <= slack + EPS && !out.some(n => Math.abs(n - value) < EPS))
      out.push(Math.max(0, Math.min(slack, value)));
  };
  add(slack / 2);
  add(0);
  add(slack);
  for (const opening of Array.isArray(room.openings) ? room.openings : []) {
    if (opening?.wall !== WALLS[rotation] || !Number.isFinite(opening.offset) || !Number.isFinite(opening.width)) continue;
    const begin = rotation === 1 || rotation === 2 ? wall - opening.offset - opening.width : opening.offset;
    const end = begin + opening.width;
    add(begin - span);
    add(end);
  }
  // Also try intermediate positions: a window may block just the hood or fridge
  // but leave counters below the sill. The caller tests actual collisions.
  const steps = Math.min(20, Math.ceil(slack / 0.15));
  for (let i = 1; i < steps; i++) add(slack * i / steps);
  return out;
}

function transform(units, room, rotation, shift, finish, startingId) {
  const [x0, z0] = origin(room, rotation);
  return units.map((a, i) => {
    const [x, z] = rotatePlan(a.x + shift, a.z, rotation);
    return {
      id: startingId + i + 1,
      type: a.type,
      x: x0 + x,
      z: z0 + z,
      r: (a.r + rotation) % 4,
      color: finish?.color ?? '#d5c9b6',
      top: finish?.top ?? 'oak',
      handle: finish?.handle ?? 'black',
      hinge: 'left',
      ...(a.fixtures ? {fixtures: {...a.fixtures}} : {}),
    };
  });
}

// Produces choices only; does not mutate any project. The editor must reject
// candidates that hit openings or other project constraints before applying.
export function starterCandidates(preset, room, catalog, finish, startingId = 0) {
  const name = typeof preset === 'string' ? preset.toLowerCase() : '';
  const trimmed = name === 'l-fill-left' || name === 'l-fill-right';
  const corner = trimmed ? TRIMMED_CORNER_TYPE : 'corner90';
  if (!['straight', 'l'].includes(name) && !trimmed) return [];
  if (!Number.isFinite(room?.w) || !Number.isFinite(room?.d)
      || room.w <= 0 || room.d <= 0 || !Number.isSafeInteger(startingId)
      || startingId < 0 || startingId > Number.MAX_SAFE_INTEGER - 8) return [];
  const needs = [...STRAIGHT.map(a => a.type), 'hood60', ...(name === 'straight' ? [] : [corner])];
  if (needs.some(type => !dimensions(catalog, type))) return [];
  if ([SINK, HOB].some(a => !validFixtures(a, dimensions(catalog, a.type), catalog[a.type][4]))) return [];

  const candidates = [];
  for (let rotation = 0; rotation < 4; rotation++) {
    const w = rotation % 2 ? room.d : room.w;
    const d = rotation % 2 ? room.w : room.d;
    for (const reverse of trimmed ? [true, false] : [false, true]) {
      const units = name === 'straight' ? [] : lShape(catalog, reverse, corner);
      if (name === 'straight') appendRun(units, catalog, reverse ? [...STRAIGHT].reverse() : STRAIGHT, 0);
      const {along, inward} = fitExtent(units, catalog);
      if (along > w + EPS || inward > d + EPS) continue;
      const shifts = name === 'straight' ? straightOffsets(room, rotation, w, along) : [0];
      for (const shift of shifts) {
        const layout = transform(units, room, rotation, shift, finish, startingId);
        // Reflection reverses headings; for the equal-arm L, it also swaps the arms.
        candidates.push(name === 'l-fill-right' ? layout.map(a => ({
          ...a, x:-a.x, r: (4+(a.type === corner ? 3 : 0)-a.r)%4, hinge:'right',
        })) : layout);
      }
    }
  }
  return candidates;
}
