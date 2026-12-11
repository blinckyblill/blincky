// Independently modelled, generic preview fixtures. Dimensions are schematic
// metres, not manufacturer specifications or installation instructions.
const make = (slot, nl, ro, width, depth, cutoutWidth, cutoutDepth) =>
  Object.freeze({slot, nl, ro, width, depth, cutoutWidth, cutoutDepth});

export const FIXTURES = Object.freeze({
  'sink-single': make('primary', 'Enkele spoelbak (generiek)', 'Chiuvetă simplă (generică)', .50, .42, .46, .38),
  'sink-double': make('primary', 'Dubbele spoelbak (generiek)', 'Chiuvetă dublă (generică)', .74, .44, .70, .40),
  hob: make('primary', 'Kookplaat (generiek)', 'Plită (generică)', .58, .50, .54, .46),
  tap: make('faucet', 'Kraan (generiek)', 'Baterie (generică)', .05, .05, null, null),
});
const SLOTS = new Set(['primary', 'faucet']);
const HOSTS = new Set(['door', 'door2', 'draw', 'drawerDoor', 'openBase', 'worktop']);
const fixture = id => typeof id === 'string' && Object.hasOwn(FIXTURES, id) ? FIXTURES[id] : null;
const validDims = dims => Array.isArray(dims) && dims.length === 3 && dims.every(x => Number.isFinite(x) && x > 0);
const centerZ = p => p === 'hob' ? .005 : .025;
const faucetZ = dims => -dims[2] / 2 + .055;
const epsilon = 1e-8;

export function validFixtures(item, dims, kind) {
  const values = item?.fixtures;
  if (values === undefined) return true;
  if (!values || typeof values !== 'object' || Array.isArray(values)) return false;
  const keys = Object.keys(values);
  if (!keys.every(slot => SLOTS.has(slot) && fixture(values[slot])?.slot === slot)) return false;
  if (keys.length === 0) return true;
  if (!HOSTS.has(kind) || item.surfaceSupport === false || !validDims(dims)) return false;
  const [w,, d] = dims;
  const primary = fixture(values.primary), faucet = fixture(values.faucet);
  if (primary && (primary.width + .02 > w + epsilon
    || Math.abs(centerZ(values.primary)) + primary.depth / 2 + .02 > d / 2 + epsilon)) return false;
  if (!faucet) return true;
  if (values.primary === 'hob' || w < .18 || d < .24) return false;
  // Do not place the stem on the sink rim. This is a geometric preview
  // constraint only, not a plumbing clearance rule.
  return !primary || faucetZ(dims) + faucet.depth / 2 + .005 <= centerZ(values.primary) - primary.depth / 2 + epsilon;
}

// Pure, transactional edit. Null means the new selection cannot be applied.
// Removing an existing slot uses id=null; no fixture properties survive clear.
export function withFixture(item, slot, id, dims, kind) {
  if (!item || !SLOTS.has(slot) || (id !== null && fixture(id)?.slot !== slot)) return null;
  const next = {...item};
  const values = {...item.fixtures};
  if (id === null) delete values[slot];
  else values[slot] = id;
  if (Object.keys(values).length) next.fixtures = values;
  else delete next.fixtures;
  return validFixtures(next, dims, kind) ? next : null;
}

// Cutout through the supporting worktop, in host space. width/depth aliases
// match surfaces.js' existing custom-cutout descriptor.
export function fixtureCutout(item, dims, kind) {
  const id = item?.fixtures?.primary;
  const spec = fixture(id);
  if (!spec || !validFixtures(item, dims, kind)) return null;
  const w = spec.cutoutWidth, d = spec.cutoutDepth;
  return {x: 0, z: centerZ(id), w, d, width: w, depth: d};
}

// Host-local visual boxes, measured from finished top (+Z is the front).
// Integrator can put the boxes in the host's group so quarter turns and drag
// transforms automatically apply to fixture parts and cutout together.
export function fixtureParts(item, dims, kind) {
  if (!item?.fixtures || !validFixtures(item, dims, kind)) return [];
  const out = [];
  const part = (x,y,z,w,h,d,color,metal=0) => out.push({x,y,z,w,h,d,color,metal});
  const id = item.fixtures.primary;
  if (id === 'hob') {
    const {width:w, depth:d} = FIXTURES.hob, z = centerZ(id);
    part(0,.004,z,w,.008,d,'#202326',.22);
    for (const x of [-.14,.14]) for (const rear of [-.12,.10]) {
      part(x,.0085,z+rear,.116,.001,.116,'#3b3e40',.18);
      part(x,.0091,z+rear,.096,.001,.096,'#202326',.22);
    }
  } else if (id === 'sink-single' || id === 'sink-double') {
    const {width:w, depth:d, cutoutWidth:cw, cutoutDepth:cd} = FIXTURES[id];
    const z = centerZ(id), rimX=(w-cw)/2, rimZ=(d-cd)/2;
    const steel='#a7adb0', basin='#5d656a', thickness=.012;
    for (const side of [-1,1]) {
      part(side*(cw+rimX)/2,.003,z,rimX,.006,d,steel,.47);
      part(0,.003,z+side*(cd+rimZ)/2,cw,.006,rimZ,steel,.47);
      part(side*(cw-thickness)/2,-.07,z,thickness,.14,cd,basin,.30);
      part(0,-.07,z+side*(cd-thickness)/2,cw,.14,thickness,basin,.30);
    }
    part(0,-.145,z,cw,.01,cd,basin,.32);
    if (id === 'sink-double') {
      part(0,-.067,z,.022,.146,cd,steel,.46);
      for (const x of [-cw/4,cw/4]) part(x,-.139,z,.038,.002,.038,'#343c40',.25);
    } else part(0,-.139,z,.043,.002,.043,'#343c40',.25);
  }
  if (item.fixtures.faucet === 'tap') {
    const z = faucetZ(dims), chrome='#bcc1c2';
    part(0,.005,z,.05,.01,.05,chrome,.64);
    part(0,.101,z,.024,.2,.024,chrome,.64);
    part(0,.200,z+.061,.024,.024,.146,chrome,.64);
    part(0,.182,z+.126,.024,.034,.024,chrome,.64);
  }
  return out;
}
