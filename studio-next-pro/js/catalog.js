// Catalogus Kitchen Studio Pro. Alle maten in millimeters. Geen prijzen.
export const CARCASS_H = 720;
export const BASE_D = 560;   // korpus diepte onderkast
export const FRONT_T = 19;   // front dikte
export const WALL_D = 330;
export const TALL_D = 560;

export const CATEGORIES = [
  { id: 'onder', label: 'Onderkasten' },
  { id: 'boven', label: 'Bovenkasten' },
  { id: 'hoog', label: 'Hoge kasten' },
  { id: 'apparaat', label: 'Apparatuur' },
  { id: 'overig', label: 'Hoek & passtukken' },
];

// layer: base = op de vloer onder werkblad, wall = boven, tall = vloer tot bovenlijn
export const FAMILIES = {
  'base-door':   { cat: 'onder', layer: 'base', label: 'Onderkast met deur', short: 'OD', widths: [300, 400, 450, 500, 600, 800, 900, 1000], def: 600, layout: 'door' },
  'base-drawers':{ cat: 'onder', layer: 'base', label: 'Ladekast, 3 laden', short: 'OL', widths: [400, 500, 600, 800, 900, 1000, 1200], def: 800, layout: 'drawers3' },
  'base-pan':    { cat: 'onder', layer: 'base', label: 'Pannenlades, 2 laden', short: 'OP', widths: [600, 800, 900, 1000, 1200], def: 900, layout: 'drawers2' },
  'base-sink':   { cat: 'apparaat', layer: 'base', label: 'Spoelkast met spoelbak en kraan', short: 'SP', widths: [600, 800, 900, 1000], def: 800, layout: 'sink', fixtures: ['sink', 'tap'] },
  'base-hob':    { cat: 'apparaat', layer: 'base', label: 'Kookplaatkast met inductie', short: 'KP', widths: [600, 800, 900], def: 800, layout: 'drawers2', fixtures: ['hob'] },
  'base-oven':   { cat: 'apparaat', layer: 'base', label: 'Onderkast met oven', short: 'OO', widths: [600], def: 600, layout: 'oven-under' },
  'base-dw':     { cat: 'apparaat', layer: 'base', label: 'Vaatwasser, volledig integreerbaar', short: 'VW', widths: [450, 600], def: 600, layout: 'dw' },
  'base-blind':  { cat: 'overig', layer: 'base', label: 'Blinde hoekkast', short: 'BH', widths: [1000, 1100, 1200], def: 1100, layout: 'blind' },
  'base-open':   { cat: 'overig', layer: 'base', label: 'Open onderkast', short: 'OK', widths: [200, 300, 400], def: 300, layout: 'open' },
  'filler':      { cat: 'overig', layer: 'base', label: 'Passtuk onder', short: 'PS', widths: [30, 50, 70, 100, 150], def: 50, layout: 'filler' },
  'wall-door':   { cat: 'boven', layer: 'wall', label: 'Bovenkast met deur', short: 'BD', widths: [300, 400, 450, 500, 600, 800, 900, 1000], def: 600, layout: 'wdoor', h: 720 },
  'wall-flap':   { cat: 'boven', layer: 'wall', label: 'Klepkast', short: 'BK', widths: [600, 800, 900, 1000, 1200], def: 900, layout: 'flap', h: 360 },
  'wall-hood':   { cat: 'apparaat', layer: 'wall', label: 'Afzuigkast met vlakscherm-kap', short: 'AK', widths: [600, 900], def: 600, layout: 'hood', h: 360, fixtures: ['hood'] },
  'wall-open':   { cat: 'boven', layer: 'wall', label: 'Open wandkast', short: 'BO', widths: [300, 400, 600, 800], def: 600, layout: 'open', h: 720 },
  'wall-shelf':  { cat: 'boven', layer: 'wall', label: 'Wandplank', short: 'WP', widths: [600, 800, 1000, 1200], def: 800, layout: 'shelf', h: 40, depth: 250 },
  'wall-filler': { cat: 'overig', layer: 'wall', label: 'Passtuk boven', short: 'PB', widths: [30, 50, 70, 100], def: 50, layout: 'filler', h: 720 },
  'tall-fridge': { cat: 'apparaat', layer: 'tall', label: 'Hoge kast met inbouw koel-vriescombinatie', short: 'HK', widths: [600], def: 600, layout: 'fridge' },
  'tall-oven':   { cat: 'apparaat', layer: 'tall', label: 'Hoge kast met oven en combi-magnetron', short: 'HO', widths: [600], def: 600, layout: 'tall-oven' },
  'tall-pantry': { cat: 'hoog', layer: 'tall', label: 'Hoge voorraadkast', short: 'HV', widths: [300, 400, 450, 500, 600], def: 600, layout: 'tall-doors' },
  'tall-broom':  { cat: 'hoog', layer: 'tall', label: 'Hoge kast met binnenlades', short: 'HL', widths: [450, 600], def: 600, layout: 'tall-doors' },
};

export function famOf(item) { return FAMILIES[item.f]; }

// Hoogte en diepte van een kast, afhankelijk van instellingen
export function dims(item, s) {
  const F = FAMILIES[item.f];
  if (F.layer === 'base') return { w: item.w, h: CARCASS_H, d: F.layout === 'filler' ? BASE_D : BASE_D, y: s.plinth };
  if (F.layer === 'tall') return { w: item.w, h: s.wallTop - s.plinth, d: TALL_D, y: s.plinth };
  const h = F.h || 720;
  return { w: item.w, h, d: F.depth || WALL_D, y: s.wallTop - h };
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
    case 'oven-under': out.push({ x: g / 2, y: g / 2, w: w - g, h: 140 - g, kind: 'drawer', handle: 'top' }); out.push({ x: g / 2, y: 140 + g / 2, w: w - g, h: h - 140 - g, kind: 'oven', handle: 'top' }); break;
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
  }
  return out;
}

export const FRONT_COLORS = {
  'wit':        { label: 'Zijdemat wit', color: '#f1efea', rough: 0.55 },
  'kasjmier':   { label: 'Kasjmier', color: '#d9cdb9', rough: 0.6 },
  'salie':      { label: 'Saliegroen', color: '#9aa58e', rough: 0.6 },
  'nachtblauw': { label: 'Nachtblauw', color: '#28364a', rough: 0.5 },
  'antraciet':  { label: 'Antraciet', color: '#3a3c3f', rough: 0.55 },
  'zwart':      { label: 'Mat zwart', color: '#1d1d1e', rough: 0.7 },
  'eiken':      { label: 'Eiken naturel', color: '#c19a6b', wood: 'oak', rough: 0.65 },
  'noten':      { label: 'Notenhout', color: '#6e4a33', wood: 'walnut', rough: 0.6 },
};
export const FRONT_STYLES = { vlak: 'Vlak (modern)', shaker: 'Kader (landelijk)', lamel: 'Verticale lamellen' };
export const HANDLES = { 'stang-zwart': 'Stang mat zwart', 'stang-rvs': 'Stang RVS', 'knop-messing': 'Knop messing', 'greeploos': 'Greeploos (push-to-open)' };
export const WORKTOPS = {
  'eiken':    { label: 'Massief eiken', color: '#b98f5e', tex: 'oak', rough: 0.55 },
  'marmer':   { label: 'Wit marmerlook', color: '#eeece8', tex: 'marble', rough: 0.25 },
  'beton':    { label: 'Betonlook', color: '#9a9893', tex: 'concrete', rough: 0.8 },
  'graniet':  { label: 'Zwart graniet', color: '#1c1c1d', tex: 'granite', rough: 0.3 },
  'terrazzo': { label: 'Terrazzo', color: '#e3ddd3', tex: 'terrazzo', rough: 0.45 },
};
export const WALL_COLORS = { warmwit: ['Warm wit', '#ece8e1'], grijs: ['Lichtgrijs', '#d7d6d2'], klei: ['Klei', '#c9b29a'], groen: ['Diepgroen', '#55614f'] };
export const FLOORS = { eiken: 'Eiken planken', tegel: 'Grijze tegel 60×60', beton: 'Gietvloer' };
