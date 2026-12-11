import test from 'node:test';
import assert from 'node:assert/strict';
import { scanPlanes, floorCandidate, measureRectangularRoom, createARPlacement } from '../ar.js';

class Transform {
  constructor(position={x:0,y:0,z:0}, orientation={x:0,y:0,z:0,w:1}) {
    this.position=position;this.orientation=orientation;
  }
}
const pose=(x=0,y=0,z=0)=>new Transform({x,y,z});
const deferred=()=>{let resolve,reject;const promise=new Promise((res,rej)=>{resolve=res;reject=rej;});return {promise,resolve,reject};};
function fakeSession() {
  const handlers=new Map();
  const result={source:{cancelled:false,cancel(){this.cancelled=true;}},captureCalls:0,
    requestReferenceSpace:async type=>{assert.equal(type,'viewer');return 'viewer-space';},
    requestHitTestSource:async opts=>{assert.equal(opts.space,'viewer-space');return result.source;},
    initiateRoomCapture:async()=>{result.captureCalls++;},
    addEventListener:(type,fn)=>handlers.set(type,fn), removeEventListener:(type)=>handlers.delete(type),
    end:()=>handlers.get('end')?.(),
  };
  return result;
}
const floorHit=pose(1,0,-2);
const wallHit=new Transform({x:1,y:0,z:1},{x:0,y:0,z:Math.SQRT1_2,w:Math.SQRT1_2});
function fakeAnchor(handle='one') {
  return {anchorSpace:'anchor-space',deleted:false,delete(){this.deleted=true;},requestPersistentHandle:async()=>handle};
}
function fakeFrame(hits,extras={}) {
  return {getHitTestResults:()=>hits.map(t=>({getPose:()=>({transform:t})})),...extras};
}
function storage(items=[]) {
  const map=new Map(items);
  return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
function logOptions(options={}) {
  const codes=[],poses=[];
  return {codes,poses,controller:createARPlacement({RigidTransform:Transform,storage:storage(),
    onStatus:k=>codes.push(k),onPose:t=>poses.push(t),...options})};
}
const rectangle=(w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([x,z])=>({x,y:0,z}));
const plainFloor=(semanticLabel='floor')=>({y:0,area:12,normalY:1,points:rectangle(4,3),semanticLabel});
function room() {
  const wall=(a,b,n)=>({normalY:0,normal:n,area:7,semanticLabel:'wall',points:[{...a,y:0},{...b,y:0},{...b,y:2.4},{...a,y:2.4}]});
  return [plainFloor(),
    wall({x:-2,z:-1.5},{x:-2,z:1.5},{x:1,z:0}), wall({x:2,z:-1.5},{x:2,z:1.5},{x:-1,z:0}),
    wall({x:-2,z:-1.5},{x:2,z:-1.5},{x:0,z:1}), wall({x:-2,z:1.5},{x:2,z:1.5},{x:0,z:-1})];
}

test('reads healthy plane poses even if another plane lost tracking',()=>{
  const result=scanPlanes({detectedPlanes:new Set([{planeSpace:1},{planeSpace:2,polygon:rectangle(4,3),semanticLabel:'floor'}]),
    getPose:s=>{if(s===1)throw Error('not tracked');return {transform:pose(2,.05,-2)};}},'ref');
  assert.equal(result.length,1);
  assert.equal(result[0].area,12);
  assert.deepEqual(result[0].points[0],{x:0,y:.05,z:-3.5});
  assert.equal(floorCandidate([{...result[0],y:-.1,semanticLabel:'table'},...result],1.6),result[0]);
});

test('refuses partial or nonrectangular room estimates',()=>{
  assert.equal(measureRectangularRoom(room().slice(0,4),1.6),null);
  const pts=room();pts[0].points[1].x-=1;
  assert.equal(measureRectangularRoom(pts,1.6),null);
  assert.equal(measureRectangularRoom([plainFloor()],1.6),null);
});

test('estimates validated room width/depth independently of yaw',()=>{
  const yaw=.55, c=Math.cos(yaw),s=Math.sin(yaw), rot=p=>({...p,x:p.x*c+p.z*s,z:-p.x*s+p.z*c});
  const planes=room().map(p=>({...p,points:p.points.map(rot),normal:p.normal&&rot(p.normal)}));
  const result=measureRectangularRoom(planes,1.6);
  assert.ok(result);
  assert.ok(Math.abs(result.width-4)<1e-10);
  assert.ok(Math.abs(result.depth-3)<1e-10);
  assert.ok(Math.abs(result.yaw-yaw)<1e-10);
});

test('picks horizontal hit after vertical hit and reports real session anchor',async()=>{
  const {controller,codes,poses}=logOptions(), s=fakeSession(), a=fakeAnchor();
  assert.equal(await controller.start(s,'ref'),true);
  const anchored=pose(1.05,0,-1.98);
  const frame=fakeFrame([wallHit,floorHit],{
    createAnchor:async (t,ref)=>{assert.equal(ref,'ref');assert.equal(t.position,floorHit.position);assert.equal(t.orientation.y,Math.sin(.3));return a;},
    getPose:space=>{assert.equal(space,'anchor-space');return {transform:anchored};}
  });
  assert.equal(await controller.place(frame,{yaw:.6}),true);
  assert.deepEqual(codes,['ready','unanchored','session']);
  assert.equal(controller.update(frame),floorHit);
  assert.equal(poses.at(-1),anchored);
  controller.resetPlacement();assert.ok(a.deleted);
  s.end();assert.ok(s.source.cancelled);
});

test('reports no hit and supports unanchored fallback',async()=>{
  const {controller,codes,poses}=logOptions();
  await controller.start(fakeSession(),'ref');
  assert.equal(await controller.place(fakeFrame([wallHit])),false);
  assert.equal(await controller.place(fakeFrame([floorHit],{createAnchor:async()=>{throw new DOMException('Denied','NotAllowedError');}})),true);
  assert.deepEqual(codes,['ready','no-hit','unanchored','anchor-unavailable']);
  assert.deepEqual(poses,[floorHit]);
});

test('drops late anchors from earlier sessions',async()=>{
  const {controller,codes}=logOptions(), s=fakeSession(), t=fakeSession(), late=deferred(), a=fakeAnchor();
  await controller.start(s,'ref');
  const pending=controller.place(fakeFrame([floorHit],{createAnchor:()=>late.promise}));
  await controller.start(t,'ref');
  late.resolve(a);
  assert.equal(await pending,false);
  assert.ok(a.deleted && s.source.cancelled && !t.source.cancelled);
  assert.deepEqual(codes,['ready','unanchored','ready']);
});

test('discards late hit sources after session end',async()=>{
  const {controller,codes}=logOptions(), s=fakeSession(), late=deferred();
  s.requestHitTestSource=()=>late.promise;
  const pending=controller.start(s,'ref');
  await Promise.resolve();
  s.end();
  late.resolve(s.source);
  assert.equal(await pending,false);
  assert.ok(s.source.cancelled);
  assert.deepEqual(codes,[]);
});

test('persists, replaces and restores one explicit anchor; reports lost and recovered tracking',async()=>{
  const key='project', store=storage([[key,'previous']]), s=fakeSession(), prior=[], restored=fakeAnchor('new');
  const {controller,codes,poses}=logOptions({storage:store,storageKey:key});
  s.deletePersistentAnchor=async h=>prior.push(h);
  s.restorePersistentAnchor=async h=>{assert.equal(h,'new');return restored;};
  await controller.start(s,'ref');
  const first=fakeAnchor('new');
  assert.equal(await controller.place(fakeFrame([floorHit],{createAnchor:async()=>first}),{persist:true}),true);
  assert.equal(store.getItem(key),'new');assert.deepEqual(prior,['previous']);
  assert.equal(codes.at(-1),'persistent');
  assert.equal(await controller.restore(),true);assert.ok(first.deleted);
  assert.equal(codes.at(-1),'restoring');
  controller.update(fakeFrame([], {getPose:()=>({transform:floorHit})}));
  assert.equal(poses.at(-1),floorHit);
  assert.equal(codes.at(-1),'persistent');
  controller.update(fakeFrame([], {getPose:()=>null}));
  assert.equal(codes.at(-1),'tracking-lost');
  assert.equal(await controller.clearSaved(),true);
  assert.deepEqual(prior,['previous','new']);assert.equal(store.getItem(key),undefined);
});

test('preserves active session placement when persistent storage throws',async()=>{
  const a=fakeAnchor('new'),s=fakeSession(), deleted=[];
  s.restorePersistentAnchor=async()=>a;
  s.deletePersistentAnchor=async handle=>deleted.push(handle);
  const {controller,codes}=logOptions({storage:{getItem:()=>null,setItem:()=>{throw Error('disabled');}}});
  await controller.start(s,'ref');
  assert.equal(await controller.place(fakeFrame([floorHit],{createAnchor:async()=>a}),{persist:true}),true);
  assert.deepEqual(codes,['ready','unanchored','session','persistence-unavailable']);
  assert.deepEqual(deleted,['new']);assert.equal(a.deleted,false);
});

test('capture waits for room data and does not prompt when planes become available',async()=>{
  const s=fakeSession(), d=deferred();
  const {controller,codes}=logOptions({now:()=>0,wait:ms=>{assert.equal(ms,2800);return d.promise;}});
  await controller.start(s,'ref');
  const capture=controller.captureRoom();
  assert.equal(codes.at(-1),'capture-waiting');
  controller.update(fakeFrame([],{detectedPlanes:new Set([{}])}));
  d.resolve();
  assert.equal(await capture,false);
  assert.equal(codes.at(-1),'capture-existing');assert.equal(s.captureCalls,0);
});

test('capture triggers at most once in the current session',async()=>{
  const s=fakeSession(), {controller,codes}=logOptions({now:()=>0,wait:async()=>{}});
  await controller.start(s,'ref');
  assert.equal(await controller.captureRoom(),true);
  assert.equal(await controller.captureRoom(),false);
  assert.deepEqual(codes,['ready','capture-waiting','capture-requested','capture-already-requested']);
  assert.equal(s.captureCalls,1);
});
