import {tiles} from './geometry.js';

// Generic editable defaults for drawing, not catalogue or construction specs.
export const ROOM_HEIGHT = 2.65;
export const WALLS = Object.freeze(['back', 'front', 'left', 'right']);
export const OPENING_DEFAULTS = Object.freeze({
  door: Object.freeze({width: 0.9, height: 2.1, sill: 0}),
  window: Object.freeze({width: 1.2, height: 1.0, sill: 0.9}),
});

const EPS = 1e-9;
const validLength = value => Number.isFinite(value) && value > 0;
const roomHeight = room => room?.height ?? ROOM_HEIGHT;
const xWall = wall => wall === 'back' || wall === 'front';
const validRoom = room => validLength(room?.w) && validLength(room?.d) && validLength(roomHeight(room));

export function wallLength(room, wall) {
  if (!validRoom(room) || !WALLS.includes(wall)) return NaN;
  return xWall(wall) ? room.w : room.d;
}

function validId(id) {
  return (typeof id === 'string' && id.trim().length > 0)
    || (typeof id === 'number' && Number.isSafeInteger(id) && id > 0);
}

function openingError(room, opening) {
  if (!opening || !validId(opening.id) || !Object.hasOwn(OPENING_DEFAULTS, opening.type)
    || !WALLS.includes(opening.wall) || !validLength(opening.width) || !validLength(opening.height)
    || !Number.isFinite(opening.offset) || !Number.isFinite(opening.sill)
    || (opening.type === 'door' && opening.sill !== 0)) return 'invalid-opening';
  if (opening.offset < 0 || opening.sill < 0
    || opening.offset + opening.width > wallLength(room, opening.wall) + EPS
    || opening.sill + opening.height > roomHeight(room) + EPS) return 'out-of-bounds';
  return null;
}

function overlaps(a, b) {
  return a.wall === b.wall
    && Math.min(a.offset + a.width, b.offset + b.width) - Math.max(a.offset, b.offset) > EPS
    && Math.min(a.sill + a.height, b.sill + b.height) - Math.max(a.sill, b.sill) > EPS;
}

// Returns null on success, otherwise a stable error key for localized UI.
export function validateOpenings(room, openings = []) {
  if (!validRoom(room)) return 'invalid-room';
  if (!Array.isArray(openings)) return 'invalid-opening';
  const previous = [];
  const ids = new Set();
  for (const opening of openings) {
    const error = openingError(room, opening);
    if (error) return error;
    const id = String(opening.id);
    if (ids.has(id)) return 'duplicate-id';
    if (previous.some(other => overlaps(opening, other))) return 'overlap';
    ids.add(id);
    previous.push(opening);
  }
  return null;
}

// Side walls use increasing Z; front/back use increasing X, consistently in
// plan (not left-to-right as seen while facing each wall from inside).
function pointOnWall(room, wall, offset, y, inset = 0) {
  switch (wall) {
    case 'back': return {x: offset - room.w / 2, y, z: -room.d / 2 + inset};
    case 'front': return {x: offset - room.w / 2, y, z: room.d / 2 - inset};
    case 'left': return {x: -room.w / 2 + inset, y, z: offset - room.d / 2};
    case 'right': return {x: room.w / 2 - inset, y, z: offset - room.d / 2};
    default: return null;
  }
}

export function openingCenter(room, opening) {
  if (!validRoom(room) || openingError(room, opening)) return null;
  return pointOnWall(room, opening.wall, opening.offset + opening.width / 2, opening.sill + opening.height / 2);
}

export function wallTiles(room, wall, openings = []) {
  const width = wallLength(room, wall), height = roomHeight(room);
  if (!Number.isFinite(width) || !Array.isArray(openings)) return [];
  // In the rectangle-union kernel z represents the vertical axis of this wall.
  const relevant = openings.filter(o => o?.wall === wall && !openingError(room, o));
  const holes = relevant.map(o => ({
    x0: o.offset, x1: Math.min(width, o.offset + o.width),
    z0: o.sill, z1: Math.min(height, o.sill + o.height),
  }));
  return tiles([{x0: 0, x1: width, z0: 0, z1: height}], holes)
    .filter(r => r.x1 - r.x0 > EPS && r.z1 - r.z0 > EPS)
    .map(r => ({
      offset: r.x0, width: r.x1 - r.x0,
      sill: r.z0, height: r.z1 - r.z0,
    }));
}

// The inward band only prevents occupying the opening itself. It is not a
// door swing or a code-compliant passage/egress clearance calculation.
export function openingBlocker(room, opening, margin = 0.02) {
  if (!validRoom(room) || openingError(room, opening) || !validLength(margin)) return null;
  const alongX = xWall(opening.wall);
  const inward = Math.min(margin, alongX ? room.d : room.w);
  const {x, z} = pointOnWall(room, opening.wall, opening.offset + opening.width / 2, 0, inward / 2);
  return {
    footprint: {x, z, w: alongX ? opening.width : inward, d: alongX ? inward : opening.width},
    vertical: [opening.sill, opening.sill + opening.height],
  };
}
