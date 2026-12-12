// WebXR voor Meta Quest 3: immersive-ar (passthrough) met immersive-vr als terugval.
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { t } from './i18n.js?v=8';
import { planesToRoom } from './room.js?v=8';

export async function xrSupport() {
  if (!navigator.xr || !window.isSecureContext) return { ar: false, vr: false };
  const [ar, vr] = await Promise.all(['immersive-ar', 'immersive-vr'].map(m => navigator.xr.isSessionSupported(m).catch(() => false)));
  return { ar, vr };
}

export function setupXR(S, getState, toast) {
  const { T, renderer, scene, world, room, shadowFloor, dimsGroup } = S;
  renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  let mode = null, session = null, hitSource = null, placed = false;
  const MM = 0.001;
  // kitchen-anker: world wordt geroteerd/verschoven via pivot
  const pivot = new T.Group(); // pivot in XR-ruimte; world hangt eronder
  const reticle = new T.Mesh(new T.RingGeometry(0.12, 0.15, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#f2b544' }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);
  const marker = new T.Mesh(new T.CircleGeometry(0.25, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#f2b544', transparent: true, opacity: 0.6 })); marker.visible = false; scene.add(marker);
  const floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const cmf = new XRControllerModelFactory(), hmf = new XRHandModelFactory();
  const ctrls = [];
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1)]), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }));
    line.scale.z = 4; c.add(line); c.userData.line = line;
    c.addEventListener('connected', e => { c.userData.src = e.data; line.visible = !e.data.hand; });
    c.addEventListener('disconnected', () => { c.userData.src = null; });
    c.addEventListener('selectstart', () => onSelectStart(c)); c.addEventListener('selectend', () => onSelectEnd(c));
    c.addEventListener('squeezestart', () => { c.userData.squeeze = { yaw: yawOf(c), rot: pivot.rotation.y }; });
    c.addEventListener('squeezeend', () => { c.userData.squeeze = null; });
    scene.add(c);
    const grip = renderer.xr.getControllerGrip(i); grip.add(cmf.createControllerModel(grip)); scene.add(grip);
    const hand = renderer.xr.getHand(i); hand.add(hmf.createHandModel(hand, 'mesh')); scene.add(hand);
    ctrls.push(c);
  }
  const tmpM = new T.Matrix4(), tmpV = new T.Vector3(), tmpQ = new T.Quaternion(), tmpE = new T.Euler();
  function yawOf(o) { o.getWorldQuaternion(tmpQ); tmpE.setFromQuaternion(tmpQ, 'YXZ'); return tmpE.y; }
  function floorHit(c) {
    tmpM.identity().extractRotation(c.matrixWorld);
    const r = new T.Ray(new T.Vector3().setFromMatrixPosition(c.matrixWorld), new T.Vector3(0, 0, -1).applyMatrix4(tmpM));
    const p = new T.Vector3(); return r.intersectPlane(floorPlane, p) ? p : null;
  }
  let lastTap = 0;
  function controllerRay(c) {
    const origin = new T.Vector3().setFromMatrixPosition(c.matrixWorld);
    c.getWorldQuaternion(tmpQ);
    const dir = new T.Vector3(0, 0, -1).applyQuaternion(tmpQ).normalize();
    return new T.Raycaster(origin, dir);
  }
  function onSelectStart(c) {
    if (mode === 'ar' && !placed) { placeAt(reticle.visible ? new T.Vector3().setFromMatrixPosition(reticle.matrix) : null); return; }
    if (placed && S.pickAlongRay && S.targetFromRay) {
      const ray = controllerRay(c);
      const hit = S.pickAlongRay(ray);
      const u = hit?.object.userData.u;
      if (u) { c.userData.item = u; S.hooks.onSelect?.(u); S.hooks.onDrag?.(u, S.targetFromRay(ray, u)); return; }
    }
    const p = floorHit(c); if (!p) return;
    if (mode === 'ar') { c.userData.drag = { p0: p, pos0: pivot.position.clone(), t: performance.now() }; }
    else c.userData.tele = true;
  }
  function onSelectEnd(c) {
    if (c.userData.item) { c.userData.item = null; S.hooks.onDragEnd?.(); return; }
    if (c.userData.drag) { const d = c.userData.drag; c.userData.drag = null;
      if (performance.now() - d.t < 250 && pivot.position.distanceTo(d.pos0) < 0.03) { // korte tik
        if (performance.now() - lastTap < 500) { pivot.rotation.y += Math.PI / 4; lastTap = 0; } else lastTap = performance.now(); }
      return; }
    if (c.userData.tele) { c.userData.tele = false; marker.visible = false; const p = floorHit(c); if (!p) return;
      // teleport: verschuif de wereld zodat punt p onder de gebruiker komt
      const cam = renderer.xr.getCamera(); const head = new T.Vector3().setFromMatrixPosition(cam.matrixWorld);
      pivot.position.x += head.x - p.x; pivot.position.z += head.z - p.z; }
  }
  function placeAt(p) {
    const cam = renderer.xr.getCamera(); const head = new T.Vector3().setFromMatrixPosition(cam.matrixWorld);
    if (!p) { const dir = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); dir.y = 0; dir.normalize(); p = head.clone().addScaledVector(dir, 2.2); p.y = 0; }
    pivot.position.set(p.x, p.y, p.z);
    pivot.rotation.y = Math.atan2(head.x - p.x, head.z - p.z); // voorkant naar de gebruiker
    pivot.visible = true; placed = true; reticle.visible = false;
    if (hitSource) { hitSource.cancel?.(); hitSource = null; }
    toast(t('xr.placed'));
  }

  function attachWorld(st) {
    // keuken-oorsprong naar midden-voor van de achterwand-lijn zodat draaien rond de keuken gebeurt
    const W = st.room.W * MM, D = st.room.D * MM;
    scene.add(pivot); pivot.add(world);
    if (mode === 'ar') { world.position.set(-W / 2, 0, -0.35); }
    else { world.position.set(-W / 2, 0, -(D - 1.3)); }
  }
  function detachWorld() { scene.add(world); world.position.set(0, 0, 0); scene.remove(pivot); pivot.position.set(0, 0, 0); pivot.rotation.set(0, 0, 0); }

  let prevBg;
  async function start(preferred) {
    const sup = await xrSupport();
    const m = preferred || (sup.ar ? 'ar' : sup.vr ? 'vr' : null);
    if (!m) { toast(t('xr.need')); return; }
    const opt = m === 'ar'
      ? { requiredFeatures: ['local-floor'], optionalFeatures: ['hit-test', 'hand-tracking', 'plane-detection'] }
      : { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] };
    try { session = await navigator.xr.requestSession('immersive-' + m, opt); }
    catch (e) { if (m === 'ar' && sup.vr) return start('vr'); toast(t('xr.fail')); return; }
    mode = m; placed = m === 'vr';
    const st = getState(); attachWorld(st);
    prevBg = scene.background;
    if (m === 'ar') { scene.background = null; room.visible = false; shadowFloor.visible = true; pivot.visible = false; }
    else { pivot.visible = true; }
    dimsGroup.visible = false;
    renderer.xr.setFoveation?.(1);
    await renderer.xr.setSession(session);
    if (m === 'ar' && session.requestHitTestSource) {
      try { const vs = await session.requestReferenceSpace('viewer'); hitSource = await session.requestHitTestSource({ space: vs }); } catch { hitSource = null; }
      if (!hitSource) placeAt(null);
    }
    session.addEventListener('end', () => {
      session = null; hitSource = null; mode = null; reticle.visible = false; marker.visible = false;
      scene.background = prevBg; room.visible = true; shadowFloor.visible = false; dimsGroup.visible = true; detachWorld();
      S.resize();
    });
  }

  const SNAP = Math.PI / 12; const turnLock = [false, false];
  S.tickers.add((t, frame) => {
    if (!session) return;
    if (mode === 'ar' && !placed && hitSource && frame) {
      const res = frame.getHitTestResults(hitSource); const ref = renderer.xr.getReferenceSpace();
      if (res.length) { const pose = res[0].getPose(ref); reticle.visible = true; reticle.matrix.fromArray(pose.transform.matrix); } else reticle.visible = false;
    }
    ctrls.forEach((c, i) => {
      if (c.userData.item && S.targetFromRay) { S.hooks.onDrag?.(c.userData.item, S.targetFromRay(controllerRay(c), c.userData.item)); return; }
      if (c.userData.drag) { const p = floorHit(c); if (p) { const d = c.userData.drag; pivot.position.set(d.pos0.x + p.x - d.p0.x, d.pos0.y, d.pos0.z + p.z - d.p0.z); } }
      if (c.userData.tele) { const p = floorHit(c); marker.visible = !!p; if (p) marker.position.copy(p); }
      if (c.userData.squeeze && placed) { pivot.rotation.y = c.userData.squeeze.rot + (yawOf(c) - c.userData.squeeze.yaw); }
      const gp = c.userData.src?.gamepad; if (!gp || !placed) return;
      const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0; const ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
      const hand = c.userData.src.handedness;
      if (hand === 'right') { // draaien in stappen van 15 graden
        if (Math.abs(ax) > 0.7 && !turnLock[i]) { turnLock[i] = true; rotateAroundUser(ax > 0 ? -SNAP : SNAP); }
        if (Math.abs(ax) < 0.3) turnLock[i] = false;
      } else if (hand === 'left' && (Math.abs(ax) > 0.15 || Math.abs(ay) > 0.15)) { // lopen / verschuiven
        const cam = renderer.xr.getCamera(); const f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); f.y = 0; f.normalize();
        const r = new T.Vector3(-f.z, 0, f.x); const v = 0.025;
        const mv = f.multiplyScalar(-ay * v).add(r.multiplyScalar(ax * v));
        if (mode === 'vr') pivot.position.sub(mv); else pivot.position.add(mv);
      }
    });
  });
  function rotateAroundUser(a) {
    if (mode === 'ar') { pivot.rotation.y += a; return; }
    const cam = renderer.xr.getCamera(); const head = new T.Vector3().setFromMatrixPosition(cam.matrixWorld); head.y = 0;
    const off = pivot.position.clone().sub(head); off.applyAxisAngle(new T.Vector3(0, 1, 0), a); pivot.position.copy(head.add(off)); pivot.rotation.y += a;
  }
  return { start, end: () => session?.end(), get active() { return !!session; } };
}

function planePoint(matrix, x, y) {
  const X = x * matrix[0] + y * matrix[4] + matrix[12];
  const Y = x * matrix[1] + y * matrix[5] + matrix[13];
  const Z = x * matrix[2] + y * matrix[6] + matrix[14];
  return { x: X, y: Y, z: Z };
}

export async function scanRoom(S) {
  if (!navigator.xr || !S?.renderer) return { error: 'no-xr' };
  let session;
  try {
    session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['local-floor'],
      optionalFeatures: ['plane-detection', 'mesh-detection', 'hit-test'],
    });
  } catch { return { error: 'no-session' }; }
  const { renderer, scene, T, tickers } = S;
  const hintCanvas = document.createElement('canvas'); hintCanvas.width = 1024; hintCanvas.height = 128;
  const g = hintCanvas.getContext('2d'); g.fillStyle = '#1f1d1a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.font = '48px sans-serif'; g.fillText(t('scan.hint'), 24, 78);
  const hint = new T.Mesh(new T.PlaneGeometry(0.8, 0.1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(hintCanvas), transparent: true }));
  hint.position.set(0, 0, -1); scene.add(hint);
  let latest = [];
  let saw = false;
  const ref = await session.requestReferenceSpace('local-floor');
  const ticker = (_time, frame) => {
    const cam = renderer.xr.getCamera(); hint.position.set(0, 0.2, -1.2); hint.quaternion.copy(cam.quaternion);
    if (!frame || !frame.detectedPlanes) return;
    const batch = [];
    for (const plane of frame.detectedPlanes) {
      const pose = frame.getPose(plane.planeSpace, ref);
      if (!pose || !plane.polygon) continue;
      const m = pose.transform.matrix;
      batch.push({ semanticLabel: plane.semanticLabel || '', orientation: plane.orientation || '', polygon: [...plane.polygon].map(p => planePoint(m, p.x, p.y)) });
    }
    if (batch.length) { saw = true; latest = batch; }
  };
  tickers.add(ticker);
  try { await renderer.xr.setSession(session); } catch { tickers.delete(ticker); scene.remove(hint); try { await session.end(); } catch { /* already ended */ } return { error: 'no-session' }; }
  await new Promise(r => setTimeout(r, 4500));
  tickers.delete(ticker); scene.remove(hint);
  try { await session.end(); } catch { /* ended */ }
  if (!saw) return { error: 'no-planes' };
  const room = planesToRoom(latest);
  return room.error ? { error: room.error } : { room };
}
