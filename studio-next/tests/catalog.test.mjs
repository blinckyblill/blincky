import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bruynzeelById, bruynzeelEntries, bruynzeelLayouts, bruynzeelRecords,
  bruynzeelReferenceAppliances, validateBruynzeelCatalog,
} from '../catalog-bruynzeel.js';

test('legacy 700 and newer 780 have different verified plinth options', () => {
  assert.deepEqual(bruynzeelLayouts[700].plinthOptionsMm, [170, 220]);
  assert.deepEqual(bruynzeelLayouts[780].plinthOptionsMm, [100, 130]);
  assert.equal(bruynzeelLayouts[780].moduleHeightMm, 130);
  assert.equal(bruynzeelById['bz-wall-door-600x650'].dimensionsMm.height, 650);
  assert.equal(bruynzeelById['bz-wall-door-600x650'].system, null);
});

test('placeable preview adapters convert mm to metres and never include incomplete products', () => {
  assert.deepEqual(bruynzeelEntries['bz780-base-door-600'].slice(1), [0.6, 0.78, 0.566, 'door']);
  assert.deepEqual(bruynzeelEntries['bz700-sink-door-600'].slice(1), [0.6, 0.7, 0.566, 'door']);
  assert.ok(!Object.hasOwn(bruynzeelEntries, 'bz780-le-mans-1000'));
  assert.ok(!Object.hasOwn(bruynzeelEntries, 'bz-laminate-custom-600x32'));
  assert.equal(Object.keys(bruynzeelEntries).length, bruynzeelRecords.filter(r => r.kind).length);
});

test('catalog retains total vs carcass depth, door width, and unknowns separately', () => {
  const corner = bruynzeelById['bz780-le-mans-1000'];
  const oven = bruynzeelById['bz780-oven-base-600'];
  assert.equal(corner.dimensionsMm.width, 1000);
  assert.equal(corner.details.doorWidthMm, 600);
  assert.equal(oven.dimensionsMm.depth, 566);
  assert.equal(oven.overallDepthMm, 588);
  assert.equal(bruynzeelById['bz780-base-door-600'].overallDepthMm, null);
  const liner = bruynzeelById['bz-sink-liner-5675'];
  assert.equal(liner.dimensionsMm.width, 567.5);
  assert.equal(liner.details.compatibleCarcassWidthMm, 600);
});

test('model-specific installation dimensions are distinct from physical equipment', () => {
  const dishwasher = bruynzeelReferenceAppliances.find(a => a.model === 'VW549M');
  const hob = bruynzeelReferenceAppliances.find(a => a.model === 'KI1160ZT');
  assert.equal(dishwasher.dimensionsMm.width, 598);
  assert.deepEqual(dishwasher.dimensionsMm.height, [815, 865]);
  assert.deepEqual(dishwasher.installationMm.height, [820, 880]);
  assert.equal(hob.dimensionsMm.width, 590);
  assert.equal(hob.installationMm.width, 560);
  assert.ok(bruynzeelReferenceAppliances.every(a => a.source.startsWith('https://etna.nl/') && a.fidelity === 'inventory-only'));
});

test('rejects duplicate IDs, wrong system dimensions and missing sources', () => {
  assert.equal(validateBruynzeelCatalog(), true);
  const source = bruynzeelById['bz780-base-door-600'];
  assert.throws(() => validateBruynzeelCatalog([source, source]), /duplicated/i);
  assert.throws(() => validateBruynzeelCatalog([{...source, system: 700}]), /height mismatch/i);
  assert.throws(() => validateBruynzeelCatalog([{...source, source: ''}]), /provenance/i);
  assert.throws(() => validateBruynzeelCatalog([{...source, dimensionsMm: {...source.dimensionsMm, depth: null}}]), /fidelity/i);
});
