// WebXR sensing and placement. All distances are in metres.
// Room estimates are design aids, not installation measurements.
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const finite = (...n) => n.every(Number.isFinite);
const dot = (p, v) => p.x * v.x + p.z * v.z;
function rotate({x, y, z}, q) {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return {
    x: x + q.w * tx + q.y * tz - q.z * ty,
    y: y + q.w * ty + q.z * tx - q.x * tz,
    z: z + q.w * tz + q.x * ty - q.y * tx,
  };
}
function signedArea(points) {
  return points.reduce((a, p, i) => {
    const n = points[(i + 1) % points.length];
    return a + p.x * n.z - n.x * p.z;
  }, 0) / 2;
}

export function scanPlanes(frame, ref) {
  if (!frame || !ref) return [];
  let planes;
  try { planes = frame.detectedPlanes; } catch { return []; }
  const out = [];
  for (const plane of planes ?? []) {
    try {
      const t = frame.getPose(plane.planeSpace, ref)?.transform;
      if (!t) continue;
      const {x, y, z} = t.position, q = t.orientation;
      if (!finite(x, y, z, q.x, q.y, q.z, q.w) || Math.abs(Math.hypot(q.x,q.y,q.z,q.w)-1) > 0.02) continue;
      const polygon = Array.from(plane.polygon ?? []);
      if (polygon.length < 3 || polygon.some(p => !finite(p.x, p.y, p.z))) continue;
      const normal = rotate({x:0, y:1, z:0}, q);
      const points = polygon.map(p => {
        const r = rotate(p, q);
        return {x:x+r.x, y:y+r.y, z:z+r.z};
      });
      out.push({x, y, z, normalY:normal.y, normal, points,
        area: Math.abs(signedArea(polygon)),
        orientation: plane.orientation, semanticLabel: plane.semanticLabel});
    } catch { /* A missing pose for one plane should not hide the rest. */ }
  }
  return out;
}

export function floorCandidate(planes, eyeY) {
  const candidates = planes.filter(p => Math.abs(p.normalY) > 0.94 && p.area > 0.8 &&
    p.y < eyeY - 0.55 && p.y > eyeY - 2.7 && (!p.semanticLabel || p.semanticLabel === 'floor'));
  return candidates.sort((a,b) => Number(b.semanticLabel === 'floor') - Number(a.semanticLabel === 'floor') ||
    a.y - b.y || b.area - a.area)[0] ?? null;
}

function bounds(points, u, v) {
  const a = points.map(p => dot(p,u)), b = points.map(p => dot(p,v));
  return {loU:Math.min(...a), hiU:Math.max(...a), loV:Math.min(...b), hiV:Math.max(...b)};
}

// A floor alone may describe only part of the room. Require a near rectangular
// floor and independent support from one observed wall on each of its four sides.
export function measureRectangularRoom(planes, eyeY) {
  const floor = floorCandidate(planes, eyeY);
  if (!floor?.points || floor.points.length < 4 || Math.abs(floor.normalY) < 0.99) return null;
  let best;
  const pts = floor.points;
  for (let i=0; i<pts.length; i++) {
    const next = pts[(i+1) % pts.length];
    const dx = next.x-pts[i].x, dz = next.z-pts[i].z, length = Math.hypot(dx,dz);
    if (length < 0.45) continue;
    const u = {x:dx/length,z:dz/length}, v = {x:-u.z,z:u.x};
    const b = bounds(pts,u,v);
    const width=b.hiU-b.loU, depth=b.hiV-b.loV, area=width*depth;
    if (width < 1 || depth < 1 || area < 2) continue;
    if (!best || area < best.area-1e-8) best={...b,width,depth,area,u,v};
  }
  if (!best || Math.abs(signedArea(pts))/best.area < .97) return null;

  const {loU,hiU,loV,hiV,u,v,width,depth,area}=best;
  const walls = planes.filter(p => p !== floor && p.normal && Math.abs(p.normalY) < 0.08 &&
    p.points?.length >= 3 && p.area >= 0.75 && (!p.semanticLabel || p.semanticLabel === 'wall' || p.semanticLabel === 'invisible_wall'));
  const sides=[
    {along:v, perp:u, lo:loV, hi:hiV, face:loU}, {along:v, perp:u, lo:loV, hi:hiV, face:hiU},
    {along:u, perp:v, lo:loU, hi:hiU, face:loV}, {along:u, perp:v, lo:loU, hi:hiU, face:hiV},
  ];
  const matched=new Set();
  for (const {along,perp,lo,hi,face} of sides) {
    const wall=walls.find(w => {
      if (matched.has(w) || Math.abs(dot(w.normal,perp)) < 0.985) return false;
      const bottom=Math.min(...w.points.map(p=>p.y));
      const top=Math.max(...w.points.map(p=>p.y));
      const b=bounds(w.points,along,perp);
      return Math.max(Math.abs(b.loV-face),Math.abs(b.hiV-face)) <= 0.13 &&
        bottom <= floor.y+0.20 && top >= floor.y+1.30 &&
        Math.min(b.hiU,hi)-Math.max(b.loU,lo) >= (hi-lo)*0.55;
    });
    if (!wall) return null;
    matched.add(wall);
  }
  const midU=(loU+hiU)/2, midV=(loV+hiV)/2;
  return {width,depth,area,center:{x:midU*u.x+midV*v.x,y:floor.y,z:midU*u.z+midV*v.z},
    yaw:Math.atan2(-u.z,u.x)};
}

function horizontalTransform(p) {
  const q = p?.orientation, v = p?.position;
  return !!(q && v && finite(v.x,v.y,v.z,q.x,q.y,q.z,q.w) &&
    1-2*(q.x*q.x+q.z*q.z) > 0.94);
}

export function createARPlacement({onPose=()=>{},onStatus=()=>{},storage,storageKey='blincky-studio-next-ar-anchor',
  now=()=>Date.now(), wait=sleep, RigidTransform=globalThis.XRRigidTransform}={}) {
  let session, ref, source, anchor, endHandler, revision=0, operation=0, began=0, captureTried=false, sawPlanes=false;
  let anchorMode='session', tracking=true;
  const status=(code,detail)=>onStatus(code,detail);
  const dispose=(a)=>{try {a?.delete();} catch {}};
  const valid=(r,o)=>!!session && r===revision && (o===undefined || o===operation);
  const localStore=()=> storage===undefined ? globalThis.localStorage : storage;
  const saved=()=>{try{return localStore()?.getItem(storageKey)||null;}catch{return null;}};
  async function deletePersistent(s,handle) {
    if (handle && typeof s.deletePersistentAnchor==='function') await s.deletePersistentAnchor(handle);
  }

  function resetPlacement() { operation++; dispose(anchor); anchor=null; anchorMode='session'; tracking=true; }
  function stop() {
    revision++;
    resetPlacement();
    try {source?.cancel();} catch {}
    if(session && endHandler) session.removeEventListener?.('end',endHandler);
    session=ref=source=endHandler=null;
    captureTried=sawPlanes=false;
  }

  async function start(s,base) {
    stop();
    if (!s || !base) return false;
    session=s; ref=base; began=now();
    const r=revision;
    endHandler=()=>{if(valid(r))stop();};
    s.addEventListener?.('end',endHandler);
    if (typeof s.requestHitTestSource!=='function') {status('unsupported');return false;}
    try {
      const space=await s.requestReferenceSpace('viewer');
      if(!valid(r))return false;
      const requested=await s.requestHitTestSource({space,entityTypes:['plane']});
      if(!valid(r)){try {requested.cancel();} catch {} return false;}
      source=requested;status('ready');return true;
    } catch(e) {if(valid(r))status('unsupported',e?.name);return false;}
  }

  function horizontalHit(frame) {
    if (!frame || !source || !ref) return null;
    try {
      for(const hit of frame.getHitTestResults(source) ?? []) {
        const pose=hit.getPose(ref)?.transform;
        if(horizontalTransform(pose))return {hit,pose};
      }
    } catch {}
    return null;
  }

  function update(frame) {
    if (!session || !frame || !ref) return null;
    if (anchor) {
      let pose=null;
      try { pose=frame.getPose(anchor.anchorSpace,ref)?.transform; } catch {}
      if (pose) {
        if(!tracking){tracking=true;onStatus(anchorMode);}
        onPose(pose);
      } else if (tracking) { tracking=false;onStatus('tracking-lost'); }
    }
    try { if ((frame.detectedPlanes?.size ?? frame.detectedPlanes?.length ?? 0) > 0) sawPlanes=true; } catch {}
    return horizontalHit(frame)?.pose ?? null;
  }

  function placementTransform(pose,yaw) {
    if (!Number.isFinite(yaw) || typeof RigidTransform!=='function') return pose;
    return new RigidTransform(pose.position,{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)});
  }

  // This method must run on the currently active XRFrame, such as a select event frame.
  async function place(frame,{yaw,persist=false}={}) {
    if(!session || !ref || !source) {status('unsupported');return false;}
    const target=horizontalHit(frame);
    if(!target){status('no-hit');return false;}
    const r=revision,o=++operation,s=session;
    const pose=placementTransform(target.pose,yaw);
    dispose(anchor);anchor=null;anchorMode='session';tracking=true;
    onPose(pose);status('unanchored');
    try {
      // Prefer frame.createAnchor so the caller's calibrated heading is preserved.
      // Fallback to the hit result's native orientation if this browser only exposes that API.
      const created= typeof frame.createAnchor==='function'
        ? await frame.createAnchor(pose,ref)
        : !Number.isFinite(yaw) && typeof target.hit.createAnchor==='function'
          ? await target.hit.createAnchor() : null;
      if(!valid(r,o)){dispose(created);return false;}
      if(!created)return true;
      anchor=created;
      status('session');
      if(!persist)return true;
      if(typeof created.requestPersistentHandle!=='function' || typeof s.restorePersistentAnchor!=='function'){
        onStatus('persistence-unavailable');return true;
      }
      let handle;
      try {
        handle=await created.requestPersistentHandle();
        if(!valid(r,o)){await deletePersistent(s,handle).catch(()=>{});return false;}
        if(typeof handle!=='string' || !handle)throw new Error('Empty anchor handle');
        const previous=saved(), store=localStore();
        if(!store)throw new Error('Storage unavailable');
        store.setItem(storageKey,handle);
        anchorMode='persistent';status('persistent');
        if(previous && previous!==handle)await deletePersistent(s,previous).catch(()=>{});
      } catch {
        if(handle)await deletePersistent(s,handle).catch(()=>{});
        if(valid(r,o))onStatus('persistence-unavailable');
      }
    } catch(e) {
      if(valid(r,o))onStatus('anchor-unavailable',e?.name);
    }
    return valid(r,o);
  }

  async function restore() {
    if(!session || typeof session.restorePersistentAnchor!=='function'){onStatus('persistence-unavailable'); return false;}
    const handle=saved();
    if(!handle){onStatus('no-saved-anchor');return false;}
    const r=revision,o=++operation;
    try{
      const restored=await session.restorePersistentAnchor(handle);
      if(!valid(r,o)){dispose(restored);return false;}
      if(!restored)throw new Error('No restored anchor');
      dispose(anchor);anchor=restored;anchorMode='persistent';tracking=false;
      status('restoring');
      return true;
    }catch(e){if(valid(r,o))onStatus('restore-failed',e?.name);return false;}
  }

  async function clearSaved() {
    const handle=saved();
    if(!handle){onStatus('no-saved-anchor');return false;}
    const s=session, r=revision;
    if(!s || typeof s.deletePersistentAnchor!=='function'){onStatus('persistence-unavailable'); return false;}
    try{
      await deletePersistent(s,handle);
      if(!valid(r) || saved()!==handle)return false;
      localStore().removeItem(storageKey);
      anchorMode='session';
      onStatus('anchor-cleared');return true;
    }catch(e){if(valid(r))onStatus('persistence-unavailable',e?.name);return false;}
  }

  async function captureRoom() {
    if(!session || typeof session.initiateRoomCapture!=='function'){onStatus('capture-unsupported');return false;}
    if(captureTried){onStatus('capture-already-requested');return false;}
    const s=session,r=revision;
    const delay=Math.max(0,2800-(now()-began));
    if(delay){onStatus('capture-waiting');await wait(delay);}
    if(!valid(r))return false;
    if(captureTried)return false;
    if(sawPlanes){onStatus('capture-existing');return false;}
    captureTried=true;
    try{
      const request=s.initiateRoomCapture();
      onStatus('capture-requested');
      await request;
      return valid(r);
    }catch(e){if(valid(r))onStatus('capture-failed',e?.name);return false;}
  }
  return {start,stop,update,place,captureRoom,restore,clearSaved,resetPlacement};
}
