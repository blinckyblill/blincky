import test from 'node:test';
import assert from 'node:assert/strict';
import {cornerTrim,cornerTrimFaces,validCornerTrim} from '../corner-trim.js';
import {footprintsOverlap} from '../geometry.js';
const part={type:'cornerInset90'};
const size=[.9,.72,.9];
test('two right-angle fillers meet without overlapping and leave separate fronts',()=>{
  const fit=cornerTrim({...part,cornerTrim:{a:60,b:90}},size);
  assert.equal(fit.a,.06);
  assert.equal(fit.b,.09);
  const {a,b,doorA,doorB}=cornerTrimFaces(fit,size);
  assert.ok(Math.abs(a.z+a.d/2-(b.z-b.d/2))<1e-8);
  const parts=[a,b,doorA,doorB];
  for (let i=0;i<parts.length;i++)
    for (let k=i+1;k<parts.length;k++)
      assert.equal(footprintsOverlap([parts[i]],[parts[k]],0),false);
  assert.ok(Math.abs(b.d+.022-fit.b)<1e-9);
});
test('preserves generic corners and rejects invalid imports or a trim that consumes a front',()=>{
  assert.equal(cornerTrim({type:'corner90'},size),null);
  assert.equal(validCornerTrim({type:'corner90'},size),true);
  assert.equal(validCornerTrim({type:'corner90',cornerTrim:{a:50,b:50}},size),false);
  assert.equal(validCornerTrim(part,size),true);
  assert.equal(validCornerTrim({...part,cornerTrim:null},size),false);
  assert.equal(validCornerTrim({...part,cornerTrim:{a:50.5,b:50}},size),false);
  assert.equal(validCornerTrim({...part,cornerTrim:{a:309,b:70}},size),false);
  assert.equal(validCornerTrim({...part,cornerTrim:{a:60,b:50}},[.65,.72,.9]),false);
});
