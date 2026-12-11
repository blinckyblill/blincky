import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinetMeasures, dimensionText} from '../cabinet-measures.js';
test('uses cabinet axes and keeps verified overall depth distinct from carcass depth',()=>{
  const sizes=cabinetMeasures([.6,.78,.566],{kind:'nicheBase',overallDepthMm:588});
  assert.deepEqual(sizes,{w:600,h:780,d:566,overallDepth:588});
  assert.equal(dimensionText(sizes),'600 × 780 × 566');
});
test('does not present a filler geometry envelope as a material depth',()=>{
  const filler=cabinetMeasures([.035,.72,.56],{kind:'filler'});
  assert.equal(dimensionText(filler,'×'),'35×720×—');
  assert.equal(filler.overallDepth,null);
});
