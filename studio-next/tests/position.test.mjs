import test from 'node:test';
import assert from 'node:assert/strict';
import {againstWall, atRoomCoordinates, toRoomMillimetres} from '../position.js';
const room={w:4.2,d:3.2}, item={x:0,z:0,r:0}, dims=[.6,.72,.56];
test('coordinates are entered from left/back in millimetres and preserve half millimetres',()=>{
  const result=atRoomCoordinates(item,room,678.5,280,3);
  assert.deepEqual(toRoomMillimetres(result,room),{x:678.5,z:280});
  assert.equal(result.r,3);
  assert.equal(atRoomCoordinates(item,room,NaN,280,3),null);
  assert.equal(atRoomCoordinates(item,room,300,280,4),null);
});
test('wall alignment faces inward on all four walls',()=>{
  for(const [wall,axis,value,turn] of [
    ['back','z',-1.32,0],['left','x',-1.82,1],['front','z',1.32,2],['right','x',1.82,3],
  ]){
    const result=againstWall(item,room,dims,wall);
    assert.ok(Math.abs(result[axis]-value)<1e-10);
    assert.equal(result.r,turn);
  }
  assert.equal(againstWall(item,room,[5,.72,.56],'back'),null);
});
