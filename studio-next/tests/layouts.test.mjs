import test from 'node:test';
import assert from 'node:assert/strict';
import {starterCandidates} from '../layouts.js';
import {footprintsOverlap, itemFootprints, rotatedExtent, tiles, verticalOverlap} from '../geometry.js';
import {fixtureCutout, validFixtures} from '../fixtures.js';
import {buildSurfaces} from '../surfaces.js';
import {openingBlocker} from '../openings.js';

const c = (w, h, d, k) => [k, w, h, d, k];
const catalog = {
  base60: c(0.6, 0.72, 0.56, 'door'),
  dish60: c(0.6, 0.84, 0.56, 'dish'),
  draw60: c(0.6, 0.72, 0.56, 'draw'),
  oven60: c(0.6, 0.72, 0.56, 'oven'),
  fridge60: c(0.6, 1.9, 0.6, 'fridge'),
  hood60: c(0.6, 0.65, 0.48, 'wallHood'),
  corner90: c(0.9, 0.72, 0.9, 'corner'),
  cornerInset90: c(0.9, 0.72, 0.9, 'corner'),
};
const dims = a => catalog[a.type].slice(1, 4);
const kind = a => catalog[a.type][4];
const footprints = a => itemFootprints(a, dims(a), kind(a));
const heights = a => kind(a).startsWith('wall') ? [1.55, 1.55 + dims(a)[1]]
  : [0, dims(a)[1] + (['fridge', 'dish'].includes(kind(a)) ? 0 : 0.158)];
const within = (value, limit) => value <= limit + 1e-8;
const room = {w: 4.6, d: 3.8};

function validatePlan(plan, room) {
  for (const [i, a] of plan.entries()) {
    const [w, d] = rotatedExtent(a, dims(a));
    assert.ok(within(Math.abs(a.x) + w / 2, room.w / 2));
    assert.ok(within(Math.abs(a.z) + d / 2, room.d / 2));
    assert.ok(validFixtures(a, dims(a), kind(a)));
    for (const b of plan.slice(i + 1)) {
      if (verticalOverlap(heights(a), heights(b))) assert.equal(footprintsOverlap(footprints(a), footprints(b)), false);
    }
  }
}

test('editable L offers all corners and places all necessary components without collisions', () => {
  const snapshot = JSON.stringify(room);
  const candidates = starterCandidates('L', room, catalog, {color: '#111111', top: 'black'}, 15);
  assert.equal(candidates.length, 8);
  assert.deepEqual([...new Set(candidates.map(a => a[0].r))], [0, 1, 2, 3]);
  assert.deepEqual(candidates[0].map(a => a.id), [16, 17, 18, 19, 20, 21, 22, 23]);
  for (const candidate of candidates) {
    validatePlan(candidate, room);
    assert.deepEqual(candidate.map(a => a.type).sort(),
      ['base60','base60','corner90','dish60','draw60','fridge60','hood60','oven60']);
    assert.ok(candidate.every(a => a.top === 'black' && a.color === '#111111'));
    const sink = candidate.find(a => a.fixtures?.primary === 'sink-single');
    assert.equal(sink.fixtures.faucet, 'tap');
    const hob = candidate.find(a => a.fixtures?.primary === 'hob');
    assert.ok(fixtureCutout(hob, dims(hob), kind(hob)));
    const hood = candidate.find(a => a.type === 'hood60');
    assert.equal(hood.r, hob.r);
    assert.notEqual(hood.r, sink.r);
  }
  assert.equal(JSON.stringify(room), snapshot);
  candidates[0][1].fixtures.primary = 'test';
  assert.equal(candidates[1].some(a => a.fixtures?.primary === 'test'), false);
});

test('both L arms produce an uninterrupted countertop at their cabinet joins, with two real cutouts', () => {
  const [a] = starterCandidates('l', room, catalog);
  const tops = [];
  buildSurfaces(a, dims, catalog, {oak: '#a80'}, (...args) => {
    if (args[7]?.kind === 'worktop') tops.push(args[7].boundsMm);
  }, {worktopOverhang: 0, worktopBackOverhang: 0});
  const total = tops.reduce((sum, r) => sum + (r.x1-r.x0)*(r.z1-r.z0), 0);
  assert.equal(total, 900*900 - 340*340 + 5*600*560 - 460*380 - 540*460);
  const covers = (localX, localZ) => {
    const x = localX - 2300, z = localZ - 1900;
    return tops.some(t => x > t.x0 && x < t.x1 && z > t.z0 && z < t.z1);
  };
  assert.ok(covers(897, 100) && covers(903, 100));
  assert.ok(covers(100, 897) && covers(100, 903));
  assert.equal(covers(800, 800), false); // corner notch
  assert.equal(covers(1200, 275), false); // sink
  assert.equal(covers(275, 1200), false); // hob
});

test('straight starter tries all four walls and preserves movable, independent appliances', () => {
  const candidates = starterCandidates('straight', room, catalog);
  assert.deepEqual([...new Set(candidates.map(a => a[0].r))], [0, 1, 2, 3]);
  for (const a of candidates) {
    validatePlan(a, room);
    assert.equal(a.length, 7);
    assert.ok(a.every(b => b.r === a[0].r));
    assert.ok(a.some(b => b.type === 'oven60'));
    assert.ok(a.some(b => b.type === 'dish60'));
    assert.equal(a.find(b => b.fixtures?.primary === 'sink-single').fixtures.faucet, 'tap');
  }
});

test('straight alternatives can route around a door and avoid covering its band', () => {
  const opening = {type: 'door', id: 1, offset: 0.2, width: 0.9, height: 2.1, wall: 'back', sill: 0};
  const r = {w: 5.5, d: 2.4, openings: [opening]};
  const a = starterCandidates('straight', r, catalog).filter(a => a[0].r === 0);
  const blocker = openingBlocker(r, opening);
  const blocked = b => footprintsOverlap(footprints(b), [blocker.footprint]) && verticalOverlap(heights(b), blocker.vertical);
  assert.ok(a.some(plan => plan.some(blocked)));
  assert.ok(a.some(plan => !plan.some(blocked)));
});

test('too-small room, invalid preset, malformed entries and undersized fixtures fail without partial plans', () => {
  assert.deepEqual(starterCandidates('straight', {w: 2.4, d: 2.6}, catalog), []);
  assert.deepEqual(starterCandidates('L', {w: 2.4, d: 2.6}, catalog), []);
  assert.deepEqual(starterCandidates('U', room, catalog), []);
  assert.deepEqual(starterCandidates('L', room, {...catalog, hood60: undefined}), []);
  assert.deepEqual(starterCandidates('straight', room, {...catalog, base60: c(0.42, 0.72, 0.56, 'door')}), []);
});

test('both trimmed L options mirror the actual footprint and keep fixtures on matching runs', () => {
  const left=starterCandidates('L-fill-left',room,catalog);
  const right=starterCandidates('L-fill-right',room,catalog);
  assert.equal(left.length,8);
  assert.equal(right.length,8);
  assert.equal(left[0].find(a=>a.fixtures?.primary==='sink-single').r,1);
  assert.equal(right[0].find(a=>a.fixtures?.primary==='sink-single').r,3);
  assert.equal(left[0].find(a=>a.fixtures?.primary==='hob').r,0);
  assert.equal(right[0].find(a=>a.fixtures?.primary==='hob').r,0);
  const members=(p,reflect=false)=>p.map(a=>[a.type,...tiles(footprints(a).map(f=>{
    const x=reflect?-f.x:f.x,z=f.z,mm=Math.round;
    return {x0:mm((x-f.w/2)*1000),x1:mm((x+f.w/2)*1000),
      z0:mm((z-f.d/2)*1000),z1:mm((z+f.d/2)*1000)};
  }))]);
  for (let i=0;i<8;i++) {
    validatePlan(left[i],room);
    validatePlan(right[i],room);
    const original=left[i], mirrored=right[i];
    assert.equal(original[0].type,'cornerInset90');
    assert.deepEqual(members(mirrored),members(original,true));
    const surfaces = (plan) => {
      const area={worktop:0,plinth:0};
      buildSurfaces(plan,dims,catalog,{oak:'#a80'},(...a)=>{
        const b=a[7].boundsMm;
        area[a[7].kind]+=(b.x1-b.x0)*(b.z1-b.z0);
      });
      return area;
    };
    assert.deepEqual(surfaces(original),surfaces(mirrored));
  }
});
