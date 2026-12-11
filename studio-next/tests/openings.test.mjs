import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOM_HEIGHT, WALLS, OPENING_DEFAULTS, wallLength, validateOpenings, wallTiles,
  openingCenter, openingBlocker,
} from '../openings.js';
import {footprintsOverlap, verticalOverlap} from '../geometry.js';

const room = {w: 4, d: 3};
const example = (wall, type = 'door', data = {}) => ({id: 1, type, wall, offset: 0.3, ...OPENING_DEFAULTS[type], ...data});
const nearly = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≈ ${expected}`);
const contains = (wall, x, y) => wall.some(t => x > t.offset && x < t.offset + t.width && y > t.sill && y < t.sill + t.height);
const area = wall => wall.reduce((sum, t) => sum + t.width * t.height, 0);

test('width and depth wall axes respect plan coordinates on all four walls', () => {
  assert.deepEqual(WALLS.map(wall => wallLength(room, wall)), [4, 4, 3, 3]);
  const centers = WALLS.map(w => openingCenter(room, example(w, 'door', {offset: 0.5, width: 1, height: 2})));
  assert.deepEqual(centers, [
    {x: -1, y: 1, z: -1.5},
    {x: -1, y: 1, z: 1.5},
    {x: -2, y: 1, z: -0.5},
    {x: 2, y: 1, z: -0.5},
  ]);
});

test('openings outside room, off the legal wall axis or above the top are rejected', () => {
  assert.equal(validateOpenings(room, [example('front', 'door', {offset: 3.1})]), null);
  assert.equal(validateOpenings(room, [example('right', 'door', {offset: 2.101})]), 'out-of-bounds');
  assert.equal(validateOpenings(room, [example('front', 'door', {offset: -0.1})]), 'out-of-bounds');
  assert.equal(validateOpenings(room, [example('front', 'window', {height: 1.8})]), 'out-of-bounds');
  assert.equal(validateOpenings(room, [example('front', 'window', {sill: -0.01})]), 'out-of-bounds');
  assert.equal(validateOpenings({w: NaN, d: 3}, []), 'invalid-room');
  assert.equal(validateOpenings({w: 4, d: 3, height: 2.05}, [example('front')]), 'out-of-bounds');
  assert.equal(validateOpenings(room, [example('east')]), 'invalid-opening');
  assert.equal(validateOpenings(room, [example('front', 'door', {sill: 0.01})]), 'invalid-opening');
  assert.equal(validateOpenings(room, [example('front', 'door', {width: Infinity})]), 'invalid-opening');
  assert.equal(validateOpenings(room, [example('front', 'door', {width: 0})]), 'invalid-opening');
  assert.equal(validateOpenings(room, {}), 'invalid-opening');
});

test('same-wall overlapping windows/doors are rejected, but touches and stacked openings are allowed', () => {
  const door = example('back', 'door', {offset: 0, width: 1});
  assert.equal(validateOpenings(room, [door, example('back', 'window', {id: 2, offset: 0.99})]), 'overlap');
  assert.equal(validateOpenings(room, [door, example('back', 'window', {id: 2, offset: 1})]), null);
  assert.equal(validateOpenings(room, [door, example('front', 'window', {id: 2, offset: 0})]), null);
  assert.equal(validateOpenings(room, [door, example('back', 'window', {id: '2', offset: 0, sill: 2.1, height: 0.4})]), null);
  assert.equal(validateOpenings(room, [door, example('left', 'window', {id: '1'})]), 'duplicate-id');
});

test('wall drawing keeps sill below a window, removes full-height door opening, and preserves unaffected wall', () => {
  const hole = example('back', 'door', {offset: 0.2, width: 0.9});
  const window = example('back', 'window', {id: 2, offset: 1.8});
  const cut = wallTiles(room, 'back', [hole, window]);
  assert.ok(cut.every(t => t.width > 0 && t.height > 0));
  nearly(area(cut), ROOM_HEIGHT * room.w - hole.width * hole.height - window.width * window.height);
  assert.equal(contains(cut, 0.5, 0.05), false);
  assert.equal(contains(cut, 0.5, 2.2), true);
  assert.equal(contains(cut, 2.1, 0.3), true);
  assert.equal(contains(cut, 2.1, 1.2), false);
  assert.equal(contains(cut, 2.1, 2.2), true);
  assert.deepEqual(wallTiles(room, 'right', [hole, window]), [{offset: 0, width: 3, sill: 0, height: ROOM_HEIGHT}]);
});

test('fully open span and adjacent openings do not emit negative or zero-size rectangles', () => {
  assert.deepEqual(wallTiles(room, 'back', [example('back', 'door', {offset: 0, width: room.w, height: ROOM_HEIGHT})]), []);
  const a = example('back', 'window', {offset: 0, width: 2});
  const b = example('back', 'window', {id: 2, offset: 2, width: 2});
  assert.equal(validateOpenings(room, [a, b]), null);
  const cut = wallTiles(room, 'back', [a, b]);
  assert.equal(cut.length, 2);
  nearly(area(cut), room.w * (ROOM_HEIGHT - a.height));
});

test('blocker hugs the inside face of each wall with an exact 2cm band', () => {
  for (const w of WALLS) {
    const opening = example(w, 'door', {offset: 0.5, width: 1, height: 2});
    const p = openingBlocker(room, opening).footprint;
    if (w === 'back' || w === 'front') {
      nearly(p.d, 0.02);
      nearly(p.w, 1);
      nearly(p.z, w === 'back' ? -1.49 : 1.49);
      nearly(p.x, -1);
    } else {
      nearly(p.w, 0.02);
      nearly(p.d, 1);
      nearly(p.x, w === 'left' ? -1.99 : 1.99);
      nearly(p.z, -0.5);
    }
    assert.deepEqual(openingBlocker(room, opening).vertical, [0, 2]);
  }
});

test('window band prevents covering the opening, not placing below sill or standing away from its wall', () => {
  const a = example('back', 'window', {offset: 1.4});
  const block = openingBlocker(room, a);
  const unit = {x: 0, z: -1.2, w: 0.6, d: 0.6};
  assert.equal(footprintsOverlap([block.footprint], [unit]), true);
  assert.equal(verticalOverlap(block.vertical, [0, 0.855]), false);
  assert.equal(verticalOverlap(block.vertical, [1.4, 2.05]), true);
  assert.equal(footprintsOverlap([block.footprint], [{...unit, z: -1.179}]), false);
  assert.equal(openingBlocker(room, a, 0), null);
  assert.equal(openingBlocker(room, {...a, offset: -0.001}), null);
});
