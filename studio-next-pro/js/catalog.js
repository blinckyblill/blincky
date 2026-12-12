// Catalogus Kitchen Studio Pro. Alle maten in millimeters. Geen prijzen.
export const CARCASS_H = 720;
export const BASE_D = 560;   // korpus diepte onderkast
export const FRONT_T = 19;   // front dikte
export const WALL_D = 330;
export const TALL_D = 560;

export const CATEGORIES = [
  { id: 'onder' },
  { id: 'boven' },
  { id: 'hoog' },
  { id: 'apparaat' },
  { id: 'overig' },
];

// layer: base = op de vloer onder werkblad, wall = boven, tall = vloer tot bovenlijn
export const FAMILIES = {
  'base-door':   { cat: 'onder', layer: 'base', short: 'OD', widths: [300, 400, 450, 500, 600, 800, 900, 1000], def: 600, layout: 'door' },
  'base-drawers':{ cat: 'onder', layer: 'base', short: 'OL', widths: [400, 500, 600, 800, 900, 1000, 1200], def: 800, layout: 'drawers3' },
  'base-pan':    { cat: 'onder', layer: 'base', short: 'OP', widths: [600, 800, 900, 1000, 1200], def: 900, layout: 'drawers2' },
  'base-sink':   { cat: 'apparaat', layer: 'base', short: 'SP', widths: [600, 800, 900, 1000], def: 800, layout: 'sink', fixtures: ['sink', 'tap'] },
  'base-hob':    { cat: 'apparaat', layer: 'base', short: 'KP', widths: [600, 800, 900], def: 800, layout: 'drawers2', fixtures: ['hob'] },
  'base-oven':   { cat: 'apparaat', layer: 'base', short: 'OO', widths: [600, 800, 900], def: 600, layout: 'oven-under', hob: 'opt' },
  'base-dw':     { cat: 'apparaat', layer: 'base', short: 'VW', widths: [450, 600], def: 600, layout: 'dw' },
  'base-blind':  { cat: 'overig', layer: 'base', short: 'BH', widths: [1000, 1100, 1200], def: 1100, layout: 'blind' },
  'base-open':   { cat: 'overig', layer: 'base', short: 'OK', widths: [200, 300, 400], def: 300, layout: 'open' },
  'filler':      { cat: 'overig', layer: 'base', short: 'PS', widths: [20, 30, 50, 70, 100, 150], def: 20, layout: 'filler', free: [10, 300] },
  'wall-door':   { cat: 'boven', layer: 'wall', short: 'BD', widths: [300, 400, 450, 500, 600, 800, 900, 1000], def: 600, layout: 'wdoor', h: 720 },
  'wall-flap':   { cat: 'boven', layer: 'wall', short: 'BK', widths: [600, 800, 900, 1000, 1200], def: 900, layout: 'flap', h: 360 },
  'wall-hood':   { cat: 'apparaat', layer: 'wall', short: 'AK', widths: [600, 900], def: 600, layout: 'hood', h: 360, fixtures: ['hood'] },
  'wall-open':   { cat: 'boven', layer: 'wall', short: 'BO', widths: [300, 400, 600, 800], def: 600, layout: 'open', h: 720 },
  'wall-shelf':  { cat: 'boven', layer: 'wall', short: 'WP', widths: [600, 800, 1000, 1200], def: 800, layout: 'shelf', h: 40, depth: 250 },
  'wall-filler': { cat: 'overig', layer: 'wall', short: 'PB', widths: [20, 30, 50, 70, 100], def: 20, layout: 'filler', h: 720, free: [10, 300] },
  'tall-fridge': { cat: 'apparaat', layer: 'tall', short: 'HK', widths: [600], def: 600, layout: 'fridge' },
  'tall-oven':   { cat: 'apparaat', layer: 'tall', short: 'HO', widths: [600], def: 600, layout: 'tall-oven' },
  'tall-pantry': { cat: 'hoog', layer: 'tall', short: 'HV', widths: [300, 400, 450, 500, 600], def: 600, layout: 'tall-doors' },
  'tall-broom':  { cat: 'hoog', layer: 'tall', short: 'HL', widths: [450, 600], def: 600, layout: 'tall-doors' },
  // Hoek: stelmaat langs de wand × 650 mm retour. 1150 = deur 50 cm, 1250 = deur 60 cm.
  'tall-filler': { cat: 'overig', layer: 'tall', short: 'PH', widths: [20, 30, 50, 70, 100], def: 20, layout: 'filler', free: [10, 300] },
  'corner-fill-base': { cat: 'overig', layer: 'base', short: 'CP', widths: [20, 30, 50, 70, 100], def: 20, layout: 'filler', free: [10, 300], cornerPair: true },
  'corner-fill-wall': { cat: 'overig', layer: 'wall', short: 'CW', widths: [20, 30, 50, 70, 100], def: 20, layout: 'filler', h: 720, free: [10, 300], cornerPair: true },
  'base-corner': { cat: 'overig', layer: 'base', short: 'HC', widths: [1150, 1250], def: 1250, layout: 'corner-base', depth: 650, options: ['plateau', 'shelf'] },
  'wall-corner': { cat: 'boven', layer: 'wall', short: 'HX', widths: [600, 650], def: 650, layout: 'corner-wall', h: 910, square: true },
  'base-drawer-door': { cat: 'onder', layer: 'base', short: 'LD', widths: [300, 400, 450, 500, 600], def: 600, layout: 'drawer-door' },
  'base-drawers4': { cat: 'onder', layer: 'base', short: 'L4', widths: [300, 400, 450, 500, 600, 800, 900, 1000, 1200], def: 600, layout: 'drawers4' },
  'base-pullout': { cat: 'onder', layer: 'base', short: 'AP', widths: [150, 200, 300], def: 200, layout: 'pullout' },
  'base-waste': { cat: 'apparaat', layer: 'base', short: 'AV', widths: [450, 600], def: 600, layout: 'waste' },
  'base-sink-drawers': { cat: 'apparaat', layer: 'base', short: 'SD', widths: [600, 800, 900, 1000], def: 800, layout: 'sink-drawers', fixtures: ['sink', 'tap'] },
  'wall-glass': { cat: 'boven', layer: 'wall', short: 'VG', widths: [300, 400, 450, 500, 600, 800, 900], def: 600, layout: 'glass', h: 720 },
  'wall-tall': { cat: 'boven', layer: 'wall', short: 'HT', widths: [300, 400, 500, 600, 800, 900], def: 600, layout: 'wdoor', h: 900 },
  'wall-micro': { cat: 'apparaat', layer: 'wall', short: 'MG', widths: [600], def: 600, layout: 'micro', h: 450 },
  'tall-oven-one': { cat: 'apparaat', layer: 'tall', short: 'OS', widths: [600], def: 600, layout: 'oven-one' },
  'tall-cooler': { cat: 'apparaat', layer: 'tall', short: 'KR', widths: [600], def: 600, layout: 'cooler' },
  'tall-freezer': { cat: 'apparaat', layer: 'tall', short: 'VZ', widths: [600], def: 600, layout: 'cooler' },
  'tall-sbs': { cat: 'apparaat', layer: 'tall', short: 'AM', widths: [900, 1000], def: 900, layout: 'sbs' },
  'tall-glass': { cat: 'hoog', layer: 'tall', short: 'GV', widths: [400, 500, 600], def: 500, layout: 'tall-glass' },
  'base-wine': { cat: 'onder', layer: 'base', short: 'WJ', widths: [150, 300, 400], def: 300, layout: 'wine' },
  'panel-base': { cat: 'overig', layer: 'base', short: 'ZU', widths: [20], def: 20, layout: 'filler', noTop: true },
  'panel-wall': { cat: 'overig', layer: 'wall', short: 'ZB', widths: [20], def: 20, layout: 'filler', h: 720, noTop: true },
  'panel-tall': { cat: 'overig', layer: 'tall', short: 'ZH', widths: [20], def: 20, layout: 'filler', noTop: true },
  'panel-island': { cat: 'overig', layer: 'base', short: 'EI', widths: [600, 900, 1200, 1800, 2400], def: 1200, layout: 'filler', depth: 20, noTop: true },
  'wall-chimney': { cat: 'apparaat', layer: 'wall', short: 'SK', widths: [600, 900, 1000], def: 900, layout: 'chimney', h: 720, depth: 480, fixtures: ['chimney'] },
  'base-washer': { cat: 'apparaat', layer: 'base', short: 'WM', widths: [600], def: 600, layout: 'washer' },
  'tall-fridge-oven': { cat: 'apparaat', layer: 'tall', short: 'KF', widths: [600], def: 600, layout: 'fridge-oven' },
  'ceiling-panel': { cat: 'overig', layer: 'ceiling', short: 'PC', widths: [300, 400, 500, 600, 800, 900, 1200], def: 600, layout: 'soffit', depth: 560, options: ['vent', 'plain'] },
};

export function famOf(item) { return FAMILIES[item.f]; }

// Hoogte en diepte van een kast, afhankelijk van instellingen
export function dims(item, s) {
  const F = FAMILIES[item.f];
  if (F.layer === 'base') return { w: item.w, h: CARCASS_H, d: F.square ? item.w : (F.depth || BASE_D), y: s.plinth };
  if (F.layer === 'tall') return { w: item.w, h: s.wallTop - s.plinth, d: F.depth || TALL_D, y: s.plinth };
  if (F.layer === 'ceiling') {
    const roomH = s.roomH || 2600;
    const h = Math.max(40, roomH - s.wallTop);
    return { w: item.w, h, d: F.depth || TALL_D, y: s.wallTop };
  }
  const h = F.h || 720;
  const wt = (s.plinth || 0) + 720 + (s.worktopT || 0);
  const ceil = s.roomH || 2600;
  const min = F.layout === 'shelf' ? wt + 20 : wt + 400;
  const max = Math.max(min, ceil - h);
  const y = Number.isFinite(item.lift) ? Math.max(min, Math.min(max, item.lift)) : s.wallTop - h;
  return { w: item.w, h, d: F.square ? item.w : (F.depth || WALL_D), y };
}

// Fronten in mm, oorsprong linksonder van de kastvoorzijde.
// kind: door | drawer | oven | micro | dw | panel | open | blind | flap | shelf
export function frontsFor(item, s) {
  const F = FAMILIES[item.f];
  const { w, h } = dims(item, s);
  const g = 3; // voeg
  const out = [];
  const hinge = item.hinge || 'L';
  const rows = (fr, kind = 'drawer') => { // fracties van onder naar boven
    let y = 0;
    fr.forEach(f => { const hh = h * f; out.push({ x: g / 2, y: y + g / 2, w: w - g, h: hh - g, kind, handle: 'top' }); y += hh; });
  };
  const doors = (y0, hh, n, handleV) => {
    if (n === 1) out.push({ x: g / 2, y: y0 + g / 2, w: w - g, h: hh - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + handleV });
    else for (let i = 0; i < 2; i++) out.push({ x: i * w / 2 + g / 2, y: y0 + g / 2, w: w / 2 - g, h: hh - g, kind: 'door', handle: (i === 0 ? 'right' : 'left') + handleV });
  };
  switch (F.layout) {
    case 'door': doors(0, h, w >= 800 ? 2 : 1, '-top'); break;
    case 'sink': doors(0, h, w >= 800 ? 2 : 1, '-top'); break;
    case 'drawers3': rows([0.4, 0.4, 0.2]); break;
    case 'drawers2': rows([0.5, 0.5]); break;
    case 'oven-under': {
      const ow = Math.min(w, 600), side = (w - ow) / 2;
      const stack = x => {
        out.push({ x: x + g / 2, y: g / 2, w: ow - g, h: 140 - g, kind: 'drawer', handle: 'top' });
        out.push({ x: x + g / 2, y: 140 + g / 2, w: ow - g, h: h - 140 - g, kind: 'oven', handle: 'top' });
      };
      if (side > 8) {
        out.push({ x: g / 2, y: g / 2, w: side - g, h: h - g, kind: 'panel', handle: 'none' });
        stack(side);
        out.push({ x: side + ow + g / 2, y: g / 2, w: side - g, h: h - g, kind: 'panel', handle: 'none' });
      } else stack(0);
      break;
    }
    case 'dw': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'dw', handle: 'top' }); break;
    case 'blind': { const dw = 450; const left = hinge === 'R';
      out.push({ x: (left ? 0 : w - dw) + g / 2, y: g / 2, w: dw - g, h: h - g, kind: 'door', handle: (left ? 'right' : 'left') + '-top' });
      out.push({ x: (left ? dw : 0) + g / 2, y: g / 2, w: w - dw - g, h: h - g, kind: 'blind', handle: 'none' }); break; }
    case 'open': out.push({ x: 0, y: 0, w, h, kind: 'open', handle: 'none' }); break;
    case 'shelf': out.push({ x: 0, y: 0, w, h, kind: 'shelf', handle: 'none' }); break;
    case 'filler': out.push({ x: 0, y: 0, w, h, kind: 'panel', handle: 'none' }); break;
    case 'wdoor': doors(0, h, w >= 800 ? 2 : 1, '-bottom'); break;
    case 'flap': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'flap', handle: 'bottom' }); break;
    case 'hood': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'flap', handle: 'bottom' }); break;
    case 'fridge': { const a = h * 0.42, b = h * 0.42; out.push({ x: g / 2, y: g / 2, w: w - g, h: a - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-top' });
      out.push({ x: g / 2, y: a + g / 2, w: w - g, h: b - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-bottom' });
      out.push({ x: g / 2, y: a + b + g / 2, w: w - g, h: h - a - b - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-bottom' }); break; }
    case 'tall-oven': { const d1 = 300, ov = 595, mi = 455; let y = 0;
      [[d1, 'drawer'], [d1, 'drawer'], [ov, 'oven'], [mi, 'micro']].forEach(([hh, k]) => { out.push({ x: g / 2, y: y + g / 2, w: w - g, h: hh - g, kind: k, handle: 'top' }); y += hh; });
      out.push({ x: g / 2, y: y + g / 2, w: w - g, h: h - y - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-bottom' }); break; }
    case 'tall-doors': { const a = Math.min(h - 400, 1300); out.push({ x: g / 2, y: g / 2, w: w - g, h: a - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-top' });
      out.push({ x: g / 2, y: a + g / 2, w: w - g, h: h - a - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-bottom' }); break; }
    case 'corner-base': { const door = item.w >= 1200 ? 600 : 500; const left = hinge !== 'R';
      out.push({ x: (left ? w - door : 0) + g / 2, y: g / 2, w: door - g, h: h - g, kind: 'door', handle: (left ? 'left' : 'right') + '-top' });
      out.push({ x: (left ? 0 : door) + g / 2, y: g / 2, w: w - door - g, h: h - g, kind: 'blind', handle: 'none' }); break; }
    case 'corner-wall': doors(0, h, 1, '-bottom'); break;
    case 'drawer-door': { const dh = 160; out.push({ x: g / 2, y: h - dh + g / 2, w: w - g, h: dh - g, kind: 'drawer', handle: 'top' }); doors(0, h - dh, w >= 800 ? 2 : 1, '-top'); break; }
    case 'drawers4': rows([0.25, 0.25, 0.25, 0.25]); break;
    case 'pullout': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'drawer', handle: 'top' }); break;
    case 'waste': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'waste', handle: 'top' }); break;
    case 'sink-drawers': rows([0.5, 0.5]); break;
    case 'glass': doors(0, h, w >= 800 ? 2 : 1, '-bottom'); out.forEach(f => { if (f.kind === 'door') f.kind = 'glass'; }); break;
    case 'micro': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'micro', handle: 'none' }); break;
    case 'oven-one': { const dh = 300, ov = 595; out.push({ x: g / 2, y: g / 2, w: w - g, h: dh - g, kind: 'drawer', handle: 'top' }); out.push({ x: g / 2, y: dh + g / 2, w: w - g, h: ov - g, kind: 'oven', handle: 'none' }); out.push({ x: g / 2, y: dh + ov + g / 2, w: w - g, h: h - dh - ov - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-bottom' }); break; }
    case 'cooler': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'door', handle: (hinge === 'L' ? 'right' : 'left') + '-top' }); break;
    case 'sbs': for (let i = 0; i < 2; i++) out.push({ x: i * w / 2 + g / 2, y: g / 2, w: w / 2 - g, h: h - g, kind: 'door', handle: (i === 0 ? 'right' : 'left') + '-top' }); break;
    case 'tall-glass': { const a = Math.min(h - 400, 1300); out.push({ x: g / 2, y: g / 2, w: w - g, h: a - g, kind: 'glass', handle: (hinge === 'L' ? 'right' : 'left') + '-top' }); out.push({ x: g / 2, y: a + g / 2, w: w - g, h: h - a - g, kind: 'glass', handle: (hinge === 'L' ? 'right' : 'left') + '-bottom' }); break; }
    case 'wine': out.push({ x: 0, y: 0, w, h, kind: 'wine', handle: 'none' }); break;
    case 'chimney': out.push({ x: g / 2, y: g / 2, w: w - g, h: h * 0.45 - g, kind: 'panel', handle: 'none' }); break;
    case 'washer': out.push({ x: g / 2, y: g / 2, w: w - g, h: h - g, kind: 'washer', handle: 'top' }); break;
    case 'fridge-oven': {
      const oven = 595, topWant = 480;
      let fridge = h - oven - topWant;
      if (fridge < 880) fridge = Math.max(700, h - oven - 320);
      const top = h - fridge - oven;
      const side = hinge === 'L' ? 'right' : 'left';
      out.push({ x: g / 2, y: g / 2, w: w - g, h: fridge - g, kind: 'door', handle: side + '-top' });
      out.push({ x: g / 2, y: fridge + g / 2, w: w - g, h: oven - g, kind: 'oven', handle: 'none' });
      out.push({ x: g / 2, y: fridge + oven + g / 2, w: w - g, h: top - g, kind: 'door', handle: side + '-bottom' });
      break;
    }
    case 'soffit': out.push({ x: 0, y: 0, w, h, kind: 'soffit', handle: 'none' }); break;
  }
  return out;
}

// Kookplaat op een kast. Ontbreekt het veld, dan blijft een oud ontwerp zoals het was:
// oven zonder plaat, kookplaatkast op inductie in de kastbreedte.
export function hobSpec(item) {
  const F = FAMILIES[item.f];
  if (!F) return null;
  const always = !!F.fixtures?.includes('hob');
  if (F.hob !== 'opt' && !always) return null;
  if (!always && item.hob !== 'on') return null;
  const kind = item.hobKind === 'gas' ? 'gas' : 'induction';
  const choices = [600, 800, 900].filter(n => n <= item.w + 0.5);
  let w = item.hobW;
  if (!choices.includes(w)) {
    if (always && item.hobW == null) w = choices.includes(item.w) ? item.w : (choices[choices.length - 1] || 600);
    else w = choices.includes(600) ? 600 : (choices[0] || 600);
  }
  return { kind, w };
}

// Posities als fractie van de plaat. 600 mm: vier pitten. 800 en 900: vijf.
export function hobBurners(width) {
  if (width >= 800) return [
    { x: 0.22, z: 0.30, r: 0.12 },
    { x: 0.22, z: 0.72, r: 0.15 },
    { x: 0.50, z: 0.50, r: 0.16 },
    { x: 0.78, z: 0.30, r: 0.12 },
    { x: 0.78, z: 0.72, r: 0.15 },
  ];
  return [
    { x: 0.28, z: 0.30, r: 0.15 },
    { x: 0.28, z: 0.70, r: 0.17 },
    { x: 0.72, z: 0.30, r: 0.15 },
    { x: 0.72, z: 0.70, r: 0.17 },
  ];
}

export const FRONT_COLORS = {
  'wit':        { color: '#f1efea', rough: 0.55 },
  'kasjmier':   { color: '#d9cdb9', rough: 0.6 },
  'salie':      { color: '#9aa58e', rough: 0.6 },
  'nachtblauw': { color: '#28364a', rough: 0.5 },
  'antraciet':  { color: '#3a3c3f', rough: 0.55 },
  'zwart':      { color: '#1d1d1e', rough: 0.7 },
  'eiken':      { color: '#c19a6b', wood: 'oak', rough: 0.65 },
  'noten':      { color: '#6e4a33', wood: 'walnut', rough: 0.6 },
};
export const FRONT_STYLES = ['vlak', 'shaker', 'lamel'];
export const HANDLES = ['stang-zwart', 'stang-rvs', 'knop-messing', 'greeploos'];
export const WORKTOPS = {
  'eiken':    { color: '#b98f5e', tex: 'oak', rough: 0.55 },
  'marmer':   { color: '#eeece8', tex: 'marble', rough: 0.25 },
  'beton':    { color: '#9a9893', tex: 'concrete', rough: 0.8 },
  'graniet':  { color: '#1c1c1d', tex: 'granite', rough: 0.3 },
  'terrazzo': { color: '#e3ddd3', tex: 'terrazzo', rough: 0.45 },
};
export const WALL_COLORS = { warmwit: '#ece8e1', grijs: '#d7d6d2', klei: '#c9b29a', groen: '#55614f' };
export const FLOORS = ['eiken', 'tegel', 'beton'];
