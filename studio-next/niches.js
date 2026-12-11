import { bruynzeelReferenceAppliances } from './catalog-bruynzeel.js';

// A source height is a published nominal opening height, not a measured
// opening, permitted fit tolerance, case offset or technical installation spec.
const definitions = Object.freeze([
  ['oven', 'oven', 'ovenNicheHeightMm'],
  ['fridge', 'refrigerator', 'refrigeratorNicheHeightMm'],
  ['combi', 'combi', 'combiNicheHeightMm'],
]);
const axes = ['width', 'height', 'depth'];
const fields = new Set([...axes, 'bottom', 'model']);
const positive = value => typeof value === 'number' && Number.isFinite(value) && value > 0;
const offset = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validRange = value => Array.isArray(value) && value.length === 2 &&
  value.every(positive) && value[0] <= value[1];

export function nicheSlots(record) {
  return definitions.flatMap(([id, family, field]) => {
    const heightMm = record?.details?.[field];
    return positive(heightMm) ? [{id, family, heightMm}] : [];
  });
}

export function nicheModels(slot) {
  return bruynzeelReferenceAppliances.filter(model =>
    model.family === slot?.family && axes.some(axis => {
      const field = model.installationMm?.[axis];
      return positive(field) || validRange(field);
    }));
}

// Do not accept custom/foreign spec objects as verified models; a supplied
// object resolves only by its model code from the matching verified family.
function verifiedModel(slot, model) {
  const id = typeof model === 'string' ? model : model?.model;
  return nicheModels(slot).find(candidate => candidate.model === id);
}

const amount = (measurements, axis, slot) => {
  if (positive(measurements?.[axis])) return {actualMm: measurements[axis], source: 'measured'};
  if (axis === 'height' && measurements?.height === undefined && positive(slot?.heightMm))
    return {actualMm: slot.heightMm, source: 'nominal'};
  return {actualMm: null, source: 'missing'};
};

export function compareNiche(slot, measurements, model = measurements?.model) {
  const spec = verifiedModel(slot, model);
  const comparison = {};
  for (const axis of axes) {
    const actual = amount(measurements, axis, slot);
    const raw = spec?.installationMm?.[axis];
    const requiredMm = positive(raw) || validRange(raw) ? raw : null;
    const inRange = requiredMm === null || actual.actualMm === null ? null
      : Array.isArray(requiredMm)
        ? actual.actualMm >= requiredMm[0] && actual.actualMm <= requiredMm[1]
        : actual.actualMm === requiredMm;
    comparison[axis] = {...actual, requiredMm, status: inRange === null ? 'missing' : inRange ? 'matches' : 'out-of-range'};
  }
  const statuses = Object.values(comparison).map(axis => axis.status);
  return {
    status: statuses.includes('out-of-range') ? 'out-of-range'
      : statuses.includes('missing') ? 'missing' : 'matches',
    axes: comparison,
  };
}

function drawable(slot, entry) {
  const height = amount(entry, 'height', slot);
  return positive(entry.width) && positive(entry.depth) && offset(entry.bottom) && height.actualMm !== null
    ? {slot: slot.id, width: entry.width, height: height.actualMm, depth: entry.depth,
        bottom: entry.bottom, heightSource: height.source, model: entry.model ?? null}
    : null;
}

function readNichePlan(item, record) {
  const plan = item?.nichePlan;
  if (plan === undefined) return [];
  if (!object(plan)) return null;
  const slots = new Map(nicheSlots(record).map(slot => [slot.id, slot]));
  const parts = [];
  if (Object.keys(plan).length === 0) return parts;
  const bounds = record?.dimensionsMm;
  if (!positive(bounds?.width) || !positive(bounds?.height) || !positive(bounds?.depth)) return null;
  for (const [id, entry] of Object.entries(plan)) {
    const slot = slots.get(id);
    if (!slot || !object(entry) ||
        Object.keys(entry).some(field => !fields.has(field)) ||
        axes.some(axis => Object.hasOwn(entry, axis) && (!positive(entry[axis]) || entry[axis] > bounds[axis])) ||
        (Object.hasOwn(entry, 'bottom') && (!offset(entry.bottom) || entry.bottom >= bounds.height)) ||
        (Object.hasOwn(entry, 'model') && (typeof entry.model !== 'string' || !verifiedModel(slot, entry.model)))) return null;
    const height = amount(entry, 'height', slot).actualMm;
    if (offset(entry.bottom) && positive(height) && entry.bottom + height > bounds.height) return null;
    const part = drawable(slot, entry);
    if (part) parts.push(part);
  }
  // Drawn openings centered on the same host have a common horizontal area.
  // Vertically touching edges are permitted; real installation still needs
  // separate checks for dividers, support material and clearances.
  parts.sort((a, b) => a.bottom - b.bottom);
  for (let i = 1; i < parts.length; i++) {
    if (parts[i].bottom < parts[i - 1].bottom + parts[i - 1].height) return null;
  }
  return parts;
}

export function validNichePlan(item, record) {
  return readNichePlan(item, record) !== null;
}

export function nichePreviewParts(item, record) {
  return readNichePlan(item, record) ?? [];
}
