import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXTURES, withFixture, validFixtures, fixtureCutout, fixtureParts } from '../fixtures.js';

const host = {type:'base60', x:.3, z:.2, r:1};
const base = [.6,.72,.56], wide = [.8,.72,.56];

test('adding or clearing a sink is transactional and preserves host transform', () => {
  const next = withFixture(host,'primary','sink-single',base,'door');
  assert.deepEqual(next,{...host,fixtures:{primary:'sink-single'}});
  assert.equal(host.fixtures, undefined);
  assert.deepEqual(withFixture(next,'primary',null,base,'door'),host);
});

test('preview defaults check edge extents and forbid unsupported hosts', () => {
  assert.equal(withFixture(host,'primary','sink-double',base,'door'),null);
  assert.ok(withFixture(host,'primary','sink-double',wide,'door2'));
  assert.ok(withFixture(host,'primary','hob',base,'drawerDoor'));
  for (const kind of ['corner','wall','tall','sink','hob','dish','fridge','oven']) {
    assert.equal(withFixture(host,'primary','sink-single',base,kind),null,kind);
  }
  assert.equal(withFixture({...host,surfaceSupport:false},'primary','hob',base,'door'),null);
  assert.equal(withFixture(host,'primary','sink-single',[.6,.72,.4],'door'),null);
});

test('a faucet is independent but cannot overlap a hob or sit on a sink rim', () => {
  const sink = withFixture(host,'primary','sink-single',base,'door');
  assert.ok(withFixture(host,'faucet','tap',base,'worktop'));
  const both = withFixture(sink,'faucet','tap',base,'door');
  assert.deepEqual(both.fixtures,{primary:'sink-single',faucet:'tap'});
  assert.equal(withFixture(both,'primary','hob',base,'door'),null);
  assert.equal(withFixture(sink,'faucet','tap',[.6,.72,.52],'door'),null);
  assert.deepEqual(withFixture(both,'primary',null,base,'door').fixtures,{faucet:'tap'});
});

test('edit and import reject unknown ids, slots, malformed payloads and bad size', () => {
  assert.equal(withFixture(host,'primary','tap',base,'door'),null);
  assert.equal(withFixture(host,'faucet','unknown',base,'door'),null);
  assert.equal(withFixture(host,'unknown','tap',base,'door'),null);
  assert.equal(validFixtures({...host,fixtures:{primary:'__proto__'}},base,'door'),false);
  assert.equal(validFixtures({...host,fixtures:{primary:null}},base,'door'),false);
  assert.equal(validFixtures({...host,fixtures:[]},base,'door'),false);
  assert.equal(validFixtures({...host,fixtures:{primary:'hob'}},[NaN,.72,.56],'door'),false);
});

test('cutout and geometry are local to the same host and wholly generic', () => {
  const installed = withFixture(host,'primary','sink-double',wide,'door2');
  const hole = fixtureCutout(installed,wide,'door2');
  assert.deepEqual(hole,{x:0,z:.025,w:.70,d:.4,width:.70,depth:.4});
  assert.deepEqual(fixtureCutout({...installed,x:5,z:2,r:3},wide,'door2'),hole);
  const items = fixtureParts(installed,wide,'door2');
  assert.ok(items.some(box => box.y < -.10));
  assert.ok(items.every(box => box.w>0 && box.h>0 && box.d>0));
  assert.deepEqual(fixtureParts({...installed,x:5,z:2,r:3},wide,'door2'),items);
  assert.match(FIXTURES['sink-double'].ro,/generică/);
});
