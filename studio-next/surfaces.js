import {cornerLegDepth, rect, rotatePlan, tiles} from './geometry.js';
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
const INTEGRATED_DEFAULT = new Set(['dish60','dish45','fridge60','underCool60']);
const CHOICE_TYPES = new Set([...INTEGRATED_DEFAULT,'washer60','dryer60','fridge90']);
const TALL_KINDS = new Set(['tall','nicheTower']);
export const applianceToeKickChoice = type => CHOICE_TYPES.has(type);
export const applianceToeKick = item => applianceToeKickChoice(item.type)
  && (item.plinthSupport ?? INTEGRATED_DEFAULT.has(item.type));
export const underCounterTop = item => item.type === 'underCool60' && applianceToeKick(item);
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

  const manualTops = items.filter(a=>catalog[a.type]?.[4]==='worktop').map(a=>{
    const [w,,d]=dimensions(a);
    return {box:rect(a,0,0,w,d),y:finiteOr(options.worktopMount?.(a),finiteOr(a.mount,.84))};
  });
  const sharesManualTop = (item,w,d,y)=>{
    const footprint=rect(item,0,0,w,d);
    return manualTops.some(({box,y:level})=> level>=y-.001 && level<=y+.15 &&
      box.x0<=footprint.x0+1 && box.x1>=footprint.x1-1 &&
      box.z0<=footprint.z0+1 && box.z1>=footprint.z1-1);
  };

  const supports = [];
  for (const item of items) {
    const kind = catalog[item.type]?.[4];
    if (!kind) continue;
    const [w, h, d] = dimensions(item);
    if (![w, h, d, item.x, item.z].every(Number.isFinite) || Math.min(w, h, d) <= 0) continue;
    const underCounter = underCounterTop(item);
    const topSupport = item.surfaceSupport ?? (underCounter || item.type === 'fitFiller' || TOP_KINDS.has(kind));
    const leg = kind === 'corner' ? cornerLegDepth(w, d, resolve(options.cornerLeg, item, 0.56)) : 0;
    const kick = Math.max(0, get('plinthHeight', item));
    if (topSupport && (!underCounter || !sharesManualTop(item,w,d,h))) {
      const topY = h + (kind === 'dish' || underCounter ? 0 : kick);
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
    }

    // Worktop support and toe-kick support are independent. Integrated
    // floor-standing appliances reserve a plinth zone; a tall column
    // has a toe-kick but must never add a countertop above its top.
    const appliance = applianceToeKickChoice(item.type);
    const tall = TALL_KINDS.has(kind);
    const base = topSupport && kind !== 'dish';
    if (!(appliance ? applianceToeKick(item) : (item.plinthSupport ?? (tall || base)))) continue;
    const depth = finiteOr(options.plinthDepth?.(item),d);
    const usableDepth = kind === 'corner' ? leg : depth;
    const back = limited(get('plinthBackRecess', item), usableDepth / 4);
    const front = limited(get('plinthRecess', item), usableDepth / 2);
    const [x,z] = rotatePlan(item.x,item.z,-item.r);
    supports.push({item,kind,w,depth,leg,kick,x,z,back,front,extend:appliance || tall});
  }

  for (const a of supports) {
    const plinth = group('plinth',0,a.kick,'kick','#353733');
    let front = a.front;
    if (a.extend) {
      // If a deeper fridge/column touches the standard run, align its
      // visible face to the neighbour without changing the cabinet envelope.
      // Keep genuine gaps, turns, height steps and different back lines.
      const linked = [a], visited = new Set(linked);
      for (let i=0; i<linked.length; i++) {
        const b=linked[i];
        if (!b.extend && b!==a) continue;
        for (const c of supports) {
          if (visited.has(c) || c.kind==='corner' || ((a.item.r-c.item.r)%4)!==0 ||
              fixed(a.kick)!==fixed(c.kick) ||
              Math.abs(b.z-b.depth/2 - (c.z-c.depth/2)) > 0.00100001 ||
              Math.abs(Math.abs(b.x-c.x) - (b.w+c.w)/2) > 0.00050001) continue;
          visited.add(c);
          linked.push(c);
        }
      }
      const recessedPlane = Math.min(...linked.map(b=>b.z + b.depth/2 - b.front));
      front = Math.max(front,Math.min(a.depth-a.back-0.001,a.z+a.depth/2-recessedPlane));
    }
    plinth?.rects.push(...asRects(a.item,outline(a.w,a.depth,a.kind,a.leg,-front,-a.back)));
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
