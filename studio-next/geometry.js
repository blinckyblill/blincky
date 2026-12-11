// Plan coordinates are metres; integer millimetres are used to union surfaces.
export const GEOMETRY_TOLERANCE = 0.001;
const DEFAULT_CORNER_LEG = 0.56; // Generic preview, not a supplier specification.
const mm = value => Math.round(value * 1000);

export function quarterTurn(value = 0) {
  return ((Math.round(value) % 4) + 4) % 4;
}

export function rotatePlan(x, z, turns) {
  switch (quarterTurn(turns)) {
    case 1: return [z, -x];
    case 2: return [-x, -z];
    case 3: return [-z, x];
    default: return [x, z];
  }
}

export function cornerLegDepth(width, depth, requested = DEFAULT_CORNER_LEG) {
  const size = Math.min(width, depth);
  const input = Number.isFinite(requested) && requested > 0 ? requested : DEFAULT_CORNER_LEG;
  return Math.min(input, size * 0.95);
}

export function footprintParts(width, depth, kind, cornerLeg) {
  if (kind !== 'corner') return [[0, 0, width, depth]];
  const leg = cornerLegDepth(width, depth, cornerLeg);
  return [
    [0, (leg - depth) / 2, width, leg],
    [(leg - width) / 2, leg / 2, leg, depth - leg],
  ];
}

export function rotatedExtent(item, [width, , depth]) {
  return quarterTurn(item.r) % 2 ? [depth, width] : [width, depth];
}

export function worldRect(item, x, z, width, depth) {
  const [offsetX, offsetZ] = rotatePlan(x, z, item.r);
  const [w, d] = rotatedExtent(item, [width, 0, depth]);
  return {x: item.x + offsetX, z: item.z + offsetZ, w, d};
}

export function itemFootprints(item, [width, , depth], kind, cornerLeg) {
  return footprintParts(width, depth, kind, cornerLeg).map(parts => worldRect(item, ...parts));
}

export function backAligned(item, base, [, , depth], [, , baseDepth]) {
  const [x, z] = rotatePlan(0, (depth - baseDepth) / 2, base.r);
  return {...item, x: base.x + x, z: base.z + z, r: quarterTurn(base.r)};
}

const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
const significant = (value, tolerance) => value > tolerance + 1e-9;

export function verticalOverlap([a0, a1], [b0, b1], tolerance = GEOMETRY_TOLERANCE) {
  return significant(overlap(a0, a1, b0, b1), tolerance);
}

export function footprintsOverlap(first, second, tolerance = GEOMETRY_TOLERANCE) {
  return first.some(p => second.some(q =>
    significant(overlap(p.x - p.w / 2, p.x + p.w / 2, q.x - q.w / 2, q.x + q.w / 2), tolerance)
    && significant(overlap(p.z - p.d / 2, p.z + p.d / 2, q.z - q.d / 2, q.z + q.d / 2), tolerance)));
}

export function rect(item, ...parts) {
  const {x, z, w, d} = worldRect(item, ...parts);
  return {x0: mm(x - w / 2), x1: mm(x + w / 2), z0: mm(z - d / 2), z1: mm(z + d / 2)};
}

const nonempty = r => r.x0 < r.x1 && r.z0 < r.z1;
const contains = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;

// Horizontal runs merge vertically too, so arbitrary polygon/fixture edges
// do not split otherwise continuous slabs. No tolerance bridges a real gap.
export function tiles(rects, holes = []) {
  rects = rects.filter(nonempty);
  holes = holes.filter(nonempty);
  const all = [...rects, ...holes];
  const edges = axis => [...new Set(all.flatMap(r => [r[axis + '0'], r[axis + '1']]))].sort((a, b) => a - b);
  const xs = edges('x');
  const zs = edges('z');
  const finished = [];
  let previous = new Map();
  for (let j = 0; j < zs.length - 1; j++) {
    const z0 = zs[j], z1 = zs[j + 1], z = (z0 + z1) / 2;
    const row = new Map();
    let start = null;
    const positives = rects.filter(r => r.z0 < z && r.z1 > z);
    const negatives = holes.filter(r => r.z0 < z && r.z1 > z);
    for (let i = 0; i < xs.length; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      const filled = i < xs.length - 1
        && positives.some(r => contains(r, x, z))
        && !negatives.some(r => contains(r, x, z));
      if (filled) {
        start ??= xs[i];
      } else if (start !== null) {
        const x1 = xs[i];
        const key = `${start}:${x1}`;
        const merged = previous.get(key);
        if (merged) {
          merged.z1 = z1;
          previous.delete(key);
          row.set(key, merged);
        } else {
          row.set(key, {x0: start, x1, z0, z1});
        }
        start = null;
      }
    }
    finished.push(...previous.values());
    previous = row;
  }
  return finished.concat([...previous.values()]);
}
