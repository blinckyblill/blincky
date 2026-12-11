import test from 'node:test';
import assert from 'node:assert/strict';
import {
  backAligned, cornerLegDepth, footprintParts, footprintsOverlap,
  itemFootprints, quarterTurn, rect, rotatePlan, rotatedExtent, tiles, verticalOverlap,
} from '../geometry.js';
import {buildSurfaces} from '../surfaces.js';

const nearly = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≈ ${expected}`);
const area = rs => rs.reduce((sum, r) => sum + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
const range = (x0, x1, z0, z1) => ({x0, x1, z0, z1});
const includes = (rs, x, z) => rs.some(r => r.x0 < x && r.x1 > x && r.z0 < z && r.z1 > z);
const item = (type, x = 0, z = 0, r = 0, extra = {}) => ({type, x, z, r, top: 'oak', ...extra});
const spec = (kind, w = 0.6, h = 0.72, d = 0.56) => [kind, w, h, d, kind];
const catalog = {
  base: spec('door'),
  sink: spec('sink'),
  hob: spec('hob'),
  corner: spec('corner', 1, 0.72, 1),
  tall: spec('tall', 0.6, 2.08),
  fridge60: spec('fridge',0.6,1.9,0.6),
  fridge90: spec('fridge',0.9,1.85,0.72),
  washer60: spec('laundry',0.6,0.85,0.58),
  underCool60: spec('fridge',0.6,0.84,0.57),
  loose: spec('worktop',0.6,0.038,0.605),
  nicheTower: spec('nicheTower',0.6,2.08,0.566),
  dish60: spec('dish',0.6,0.84,0.56),
  dishwasher: spec('dish', 0.6, 0.84, 0.56),
  open: spec('openBase'),
  verified: spec('door', 0.6, 0.78, 0.566),
};
const colors = {oak: '#a80', black: '#111'};
const dimensions = a => catalog[a.type].slice(1, 4);
function surfaces(items, options) {
  const out = [];
  buildSurfaces(items, dimensions, catalog, colors,
    (w, h, d, x, y, z, color, meta) => out.push({w, h, d, x, y, z, color, ...meta}), options);
  return out;
}
const boxes = (ts, type) => ts.filter(t => t.kind === type);
const bounds = (ts, type) => boxes(ts, type).map(t => t.boundsMm);

test('all quarter turns use the same local-to-world convention as the Three.js renderer', () => {
  assert.deepEqual([0, 1, 2, 3].map(r => rotatePlan(1, 2, r)), [[1, 2], [2, -1], [-1, -2], [-2, 1]]);
  assert.equal(quarterTurn(-1), 3);
  assert.deepEqual(rotatedExtent({r: -1}, [0.6, 0.72, 0.56]), [0.56, 0.6]);
  assert.deepEqual(rect({x: 1, z: 2, r: 1}, 0.1, 0.2, 0.6, 0.4), range(1000, 1400, 1600, 2200));
});

test('back alignment matches cabinet backs at every orientation and preserves other fields', () => {
  for (const r of [0, 1, 2, 3]) {
    const base = {x: 1.21, z: -0.75, r};
    const upper = backAligned({x: 9, z: 9, r: 0, id: 11}, base, [0.6, 0.65, 0.34], [0.6, 0.78, 0.566]);
    const [baseX, baseZ] = rotatePlan(0, -0.566 / 2, r);
    const [upperX, upperZ] = rotatePlan(0, -0.34 / 2, r);
    nearly(base.x + baseX, upper.x + upperX);
    nearly(base.z + baseZ, upper.z + upperZ);
    assert.equal(upper.r, r);
    assert.equal(upper.id, 11);
  }
});

test('side touching is allowed, but overlap beyond preview tolerance is detected', () => {
  const size = [0.6, 0.72, 0.56];
  const base = itemFootprints(item('base'), size, 'door');
  const at = x => itemFootprints(item('base', x), size, 'door');
  assert.equal(footprintsOverlap(base, at(0.6)), false);
  assert.equal(footprintsOverlap(base, at(0.599)), false);
  assert.equal(footprintsOverlap(base, at(0.598)), true);
  assert.equal(verticalOverlap([0, 0.84], [0.84, 1.5]), false);
  assert.equal(verticalOverlap([0, 0.84], [0.835, 1.5]), true);
});

test('an L-corner occupies both arms but not the missing corner through four rotations', () => {
  const tiny = [0.08, 0.1, 0.08];
  for (const r of [0, 1, 2, 3]) {
    const size = [1, 0.72, 1];
    const c = {x: 1, z: 2, r};
    const parts = itemFootprints(c, size, 'corner');
    const on = (x, z) => {
      const [rx, rz] = rotatePlan(x, z, r);
      return itemFootprints({x: c.x + rx, z: c.z + rz, r}, tiny, 'door');
    };
    assert.equal(footprintsOverlap(parts, on(0.3, 0.3)), false);
    assert.equal(footprintsOverlap(parts, on(-0.2, 0.3)), true);
    assert.equal(footprintsOverlap(parts, on(0.3, -0.2)), true);
    assert.equal(area(footprintParts(1, 1, 'corner').map(parts => rect(c, ...parts))), 806400);
  }
  assert.ok(cornerLegDepth(0.5, 0.4, 0.56) < 0.4);
});

test('union removes duplicate area, merges vertically and hollows only the cutout', () => {
  assert.deepEqual(tiles([range(0, 600, 0, 200), range(0, 600, 200, 400)]), [range(0, 600, 0, 400)]);
  const two = [range(0, 600, 0, 560), range(500, 1200, 0, 560)];
  const hole = range(250, 450, 180, 400);
  const clipped = tiles(two, [hole]);
  assert.equal(area(clipped), 1200 * 560 - 200 * 220);
  assert.equal(includes(clipped, 350, 190), false);
  assert.equal(includes(clipped, 350, 150), true);
  assert.deepEqual(tiles(two, [range(80, 90, 800, 900)]), [range(0, 1200, 0, 560)]);
});

test('adjacent equal-height modules produce continuous worktop and plinth spans', () => {
  const result = surfaces([item('base'), item('base', 0.6), item('open', 1.2)]);
  const tops = boxes(result, 'worktop');
  const plinths = boxes(result, 'plinth');
  assert.equal(tops.length, 1);
  assert.equal(plinths.length, 1);
  nearly(tops[0].w, 1.8);
  nearly(tops[0].h, 0.038);
  nearly(tops[0].y - tops[0].h / 2, 0.84);
  nearly(plinths[0].w, 1.8);
  nearly(plinths[0].y - plinths[0].h / 2, 0);
});

test('two millimetres of genuine gap are not filled; different finish and top height do not merge', () => {
  const gap = surfaces([item('base'), item('base', 0.602)]);
  assert.equal(boxes(gap, 'worktop').length, 2);
  assert.equal(boxes(gap, 'plinth').length, 2);
  const stepped = surfaces([item('base'), item('verified', 0.6), item('base', -0.6, 0, 0, {top: 'black'})]);
  assert.equal(boxes(stepped, 'worktop').length, 3);
  const kick = bounds(stepped, 'plinth');
  assert.equal(area(kick), 1200 * 480 + 600 * 486);
  assert.ok(kick.some(r => r.x0 === -900 && r.x1 === 900)); // Common span remains continuous.
  assert.ok(kick.some(r => r.x0 === 300 && r.x1 === 900)); // Deeper carcass changes only an edge.
});

test('sink and hob cutouts remain open in a multi-module countertop', () => {
  const noOverhang = {worktopOverhang: 0, worktopBackOverhang: 0};
  const all = [item('base', -0.6), item('sink'), item('hob', 0.6)];
  const tops = bounds(surfaces(all, noOverhang), 'worktop');
  assert.equal(includes(tops, 0, 30), false);
  assert.equal(includes(tops, 600, 30), false);
  assert.equal(includes(tops, -600, 30), true);
  assert.equal(includes(tops, 0, -230), true);
  assert.equal(area(tops), 1800 * 560 - 324 * 258 - 504 * 392);
  const custom = bounds(surfaces([item('sink', 1, 1, 1, {cutout: {x: 0.1, z: 0.12, width: 0.2, depth: 0.1}})], noOverhang), 'worktop');
  assert.equal(includes(custom, 1120, 900), false);
  assert.equal(includes(custom, 1000, 700 + 10), true);
  assert.equal(area(custom), 600 * 560 - 200 * 100);
});

test('L-top and plinth turn correctly; adding straight extensions does not fill the notch', () => {
  const noOverhang = {worktopOverhang: 0, worktopBackOverhang: 0};
  const straight = [item('corner'), item('base', 0.8, -0.22), item('base', -0.22, 0.8, 1)];
  const out = surfaces(straight, noOverhang);
  const top = bounds(out, 'worktop');
  const kick = bounds(out, 'plinth');
  assert.equal(area(top), 806400 + 2 * 600 * 560);
  assert.equal(includes(top, 350, 350), false);
  assert.equal(includes(top, -290, 550), true);
  assert.equal(includes(top, 550, -290), true);
  assert.equal(includes(kick, 350, 350), false);
  assert.equal(includes(kick, 550, -290), true);
  assert.equal(includes(kick, -290, 550), true);
  const rotated = straight.map(a => {
    const [x, z] = rotatePlan(a.x, a.z, 3);
    return {...a, x, z, r: a.r + 3};
  });
  assert.equal(area(bounds(surfaces(rotated, noOverhang), 'worktop')), area(top));
  assert.equal(area(bounds(surfaces(rotated, noOverhang), 'plinth')), area(kick));
});

test('configured plinth height controls cabinet top levels; dishwasher joins only at matching height', () => {
  const v = surfaces([item('verified'), item('tall', -0.6)], {
    plinthHeight: () => 0.1,
    worktopThickness: () => 0.032,
  });
  assert.equal(boxes(v, 'worktop').length, 1);
  nearly(boxes(v, 'worktop')[0].y - 0.016, 0.88);
  nearly(boxes(v, 'plinth')[0].h, 0.1);
  const dishwasher = surfaces([item('base'), item('dishwasher', 0.6)]);
  assert.equal(boxes(dishwasher, 'worktop').length, 1);
  nearly(boxes(dishwasher, 'worktop')[0].w, 1.2);
  nearly(boxes(dishwasher, 'plinth')[0].w, 0.6);
});

test('independent sink selection cuts the generated worktop on a rotated host', () => {
  const support=item('base',1.2,.8,1,{fixtures:{primary:'sink-single'}});
  const top=bounds(surfaces([support],{worktopOverhang:0,worktopBackOverhang:0}),'worktop');
  assert.equal(area(top),600*560-460*380);
  assert.equal(includes(top,1225,800),false);
  assert.equal(includes(top,950,800),true);
});

test('straight starter has one continuous kick across base, integrated dishwasher and fridge column in every rotation', () => {
  for (const r of [0,1,2,3]) {
    const shift=(type,x,z)=>{
      const [rx,rz]=rotatePlan(x,z,r);
      return item(type,rx,rz,r);
    };
    const kitchen = [shift('fridge60',-.6,.3),shift('dish60',0,.28),shift('base',.6,.28)];
    const all=surfaces(kitchen);
    const kick=boxes(all,'plinth');
    assert.equal(kick.length,1);
    nearly(r%2 ? kick[0].d : kick[0].w,1.8);
    nearly(r%2 ? kick[0].w : kick[0].d,.48);
    const tops=boxes(all,'worktop');
    assert.equal(tops.length,1);
    nearly(r%2 ? tops[0].d : tops[0].w,1.2);
    nearly(tops[0].y-tops[0].h/2,.84);
  }
});

test('free-standing washer and fridge are open to the floor; integrated washer can opt in', () => {
  const clean=[item('fridge90',-.75,.36),item('washer60',0,.29),item('base',.6,.28)];
  assert.deepEqual(bounds(surfaces(clean),'plinth'),[range(300,900,5,485)]);
  clean[1].plinthSupport=true;
  assert.deepEqual(bounds(surfaces(clean),'plinth'),[range(-300,900,5,485)]);
  assert.equal(boxes(surfaces(clean),'worktop').length,1); // no phantom top on laundry
  assert.deepEqual(bounds(surfaces([item('dish60',0,.28,0,{plinthSupport:false})]),'plinth'),[]);
  assert.deepEqual(bounds(surfaces([item('fridge60',0,.3,0,{plinthSupport:false})]),'plinth'),[]);
});

test('generic and verified tall cabinets get a plinth but no countertop', () => {
  const isolated=[item('tall',0,.28),item('nicheTower',.6,.294)];
  const all=surfaces(isolated,{plinthHeight:a=>a.type==='tall'?.12:.17,plinthDepth:a=>a.type==='nicheTower'?.588:.56});
  assert.equal(boxes(all,'worktop').length,0);
  assert.deepEqual(boxes(all,'plinth').map(a=>a.h),[.12,.17]);
  assert.deepEqual(boxes(all,'plinth')[1].boundsMm,range(300,900,5,513));
});

test('a two-millimetre gap is not bridged when the fridge neighbours differ in depth', () => {
  const all=surfaces([item('fridge60',0,.3),item('base',.602,.28)]);
  const kick=bounds(all,'plinth');
  assert.equal(kick.length,2);
  assert.ok(kick.some(r=>r.x0===-300 && r.x1===300 && r.z1===525));
  assert.ok(kick.some(r=>r.x0===302 && r.x1===902 && r.z1===485));
});

test('undercounter fridge joins both surrounding tops and plinths in all four orientations', () => {
  for (const r of [0,1,2,3]) {
    const shift=(type,x,z)=>{
      const [rx,rz]=rotatePlan(x,z,r);
      return item(type,rx,rz,r);
    };
    const kitchen = [shift('base',-.6,.28),shift('underCool60',0,.285),shift('base',.6,.28)];
    const all=surfaces(kitchen);
    const kick=boxes(all,'plinth');
    assert.equal(kick.length,1);
    nearly(r%2 ? kick[0].d : kick[0].w,1.8);
    const tops=boxes(all,'worktop');
    // The rectangle tiling may split a depth step differently after rotation.
    for(const x of [-899,-301,-299,0,299,301,899]){
      const [rx,rz]=rotatePlan(x,200,r);
      assert.ok(tops.some(({boundsMm:b})=>b.x0<=rx&&rx<=b.x1&&b.z0<=rz&&rz<=b.z1));
    }
    assert.ok(tops.every(p=>Math.abs(p.y-p.h/2-.84)<1e-8));
  }
});

test('standalone undercounter fridge override removes its automatic surfaces, while manual top suppresses only automatic top',()=>{
  const automatic = item('underCool60',0,.285);
  const freestanding = {...automatic,plinthSupport:false};
  assert.deepEqual(surfaces([freestanding]),[]);
  const manual = item('loose',0,.3,0,{mount:.84});
  const result = surfaces([automatic,manual]);
  assert.equal(boxes(result,'worktop').length,0);
  assert.equal(boxes(result,'plinth').length,1);
  // A separate fridge column never receives a countertop over it.
  assert.equal(boxes(surfaces([item('fridge60',0,.3)]),'worktop').length,0);
});
