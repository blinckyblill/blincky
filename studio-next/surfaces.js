import {cornerLegDepth, rect, tiles} from './geometry.js';
import {fixtureCutout} from './fixtures.js';

// Generic visual defaults. CAD/production values must come from the selected
// product, measured room and selected finish/appliance specifications.
export const PREVIEW_SURFACES = Object.freeze({
  plinthHeight: 0.12,
  plinthRecess: 0.075,
  plinthBackRecess: 0.005,
  worktopThickness: 0.038,
  worktopOverhang: 0.0375,
  worktopBackOverhang: 0.0075,
});

const TOP_KINDS = new Set(['door', 'door2', 'draw', 'drawerDoor', 'nicheBase', 'sink', 'oven', 'hob', 'corner', 'blind', 'dish', 'openBase']);
const fixed = value => Math.round(value * 1000);
const finiteOr = (value, fallback) => Number.isFinite(value) ? value : fallback;
const resolve = (option, item, fallback) => finiteOr(typeof option === 'function' ? option(item) : option, fallback);
const limited = (value, max) => Math.max(0, Math.min(value, max));

// +Z is the front on a straight module. In an L-corner both sides of the
// internal notch are front faces. The arm ends keep the cabinet joint planes.
function outline(w, d, kind, leg, front, back) {
  if (kind !== 'corner') {
    return [[-w / 2, w / 2, -d / 2 - back, d / 2 + front]];
  }
  const frontX = Math.min(w / 2, -w / 2 + leg + front);
  const frontZ = Math.min(d / 2, -d / 2 + leg + front);
  return [
    [-w / 2 - back, w / 2, -d / 2 - back, frontZ],
    [-w / 2 - back, frontX, frontZ, d / 2],
  ];
}

function asRects(item, bounds) {
  return bounds
    .filter(([x0, x1, z0, z1]) => x1 > x0 && z1 > z0)
    .map(([x0, x1, z0, z1]) => rect(item, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0));
}

function componentCutout(item, kind, width, height, depth) {
  const defaultHole = kind === 'sink' ? {x: 0, z: 0.02, width: width * 0.54, depth: depth * 0.46}
    : kind === 'hob' ? {x: 0, z: 0.01, width: width * 0.84, depth: depth * 0.70} : null;
  const hole = fixtureCutout(item, [width,height,depth], kind) ?? (item.cutout === undefined ? defaultHole : item.cutout);
  if (!hole || !Number.isFinite(hole.width) || !Number.isFinite(hole.depth)
      || hole.width <= 0 || hole.depth <= 0) return null;
  return rect(item, finiteOr(hole.x, 0), finiteOr(hole.z, 0), hole.width, hole.depth);
}

// Backwards-compatible renderer callback: emit(w,h,d,x,y,z,color [,metadata]).
// Model units are metres. Custom parameters can be values or per-item functions.
export function buildSurfaces(items, dimensions, catalog, colors, emit, options = {}) {
  const groups = new Map();
  const holesByPlane = new Map();
  const settings = {...PREVIEW_SURFACES, ...options};
  const get = (key, item) => resolve(settings[key], item, PREVIEW_SURFACES[key]);
  const group = (kind, height, thickness, finish, color) => {
    const y = fixed(height), h = fixed(thickness), key = JSON.stringify([kind, y, h, finish]);
    if (h <= 0) return null;
    if (!groups.has(key)) groups.set(key, {kind, y, h, finish, color, rects: []});
    return groups.get(key);
  };

  for (const item of items) {
    const kind = catalog[item.type]?.[4];
    if (!kind || !(item.surfaceSupport ?? (item.type === "fitFiller" || TOP_KINDS.has(kind)))) continue;
    const [w, h, d] = dimensions(item);
    if (![w, h, d, item.x, item.z].every(Number.isFinite) || Math.min(w, h, d) <= 0) continue;
    const leg = kind === 'corner' ? cornerLegDepth(w, d, resolve(options.cornerLeg, item, 0.56)) : 0;
    const kick = Math.max(0, get('plinthHeight', item));
    const topY = h + (kind === 'dish' ? 0 : kick);
    const finish = Object.hasOwn(colors, item.top) ? item.top : 'oak';
    const top = group('worktop', topY, get('worktopThickness', item), finish, colors[finish] ?? '#aa8258');
    if (top) {
      top.rects.push(...asRects(item, outline(w, d, kind, leg,
        Math.max(0, get('worktopOverhang', item)), Math.max(0, get('worktopBackOverhang', item)))));
      const hole = componentCutout(item, kind, w, h, d);
      if (hole) {
        if (!holesByPlane.has(top.y)) holesByPlane.set(top.y, []);
        holesByPlane.get(top.y).push(hole);
      }
    }

    // Freestanding dishwasher preview reaches the floor; there is no cabinet
    // plinth under it. A modeled integrated dishwasher can opt in explicitly.
    if (item.plinthSupport ?? kind !== 'dish') {
      const plinth = group('plinth', 0, kick, 'kick', '#353733');
      const usableDepth = kind === 'corner' ? leg : d;
      const back = limited(get('plinthBackRecess', item), usableDepth / 4);
      const front = limited(get('plinthRecess', item), usableDepth / 2);
      plinth?.rects.push(...asRects(item, outline(w, d, kind, leg, -front, -back)));
    }
  }

  for (const g of groups.values()) {
    const holes = g.kind === 'worktop' ? holesByPlane.get(g.y) : [];
    for (const t of tiles(g.rects, holes)) {
      emit((t.x1 - t.x0) / 1000, g.h / 1000, (t.z1 - t.z0) / 1000,
        (t.x0 + t.x1) / 2000, (g.y + g.h / 2) / 1000, (t.z0 + t.z1) / 2000,
        g.color, {kind: g.kind, finish: g.finish, boundsMm: t});
    }
  }
}
