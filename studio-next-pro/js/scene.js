import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { FAMILIES, dims, frontsFor, hobSpec, hobBurners, FRONT_COLORS, WORKTOPS, WALL_COLORS, FRONT_T } from './catalog.js?v=8';
import { runGeom, activeRuns, worktops, roomGeom, interpretPoint } from './model.js?v=8';

const MM = 0.001;
// ---------- procedurele texturen ----------
function canvasTex(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; return t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function wood(base, dark) { return canvasTex(512, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 160; i++) { const y = rnd() * n; g.strokeStyle = dark; g.globalAlpha = 0.05 + rnd() * 0.12; g.lineWidth = 0.5 + rnd() * 2.5; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= n; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 3 + (rnd() - .5) * 2); g.stroke(); }
  g.globalAlpha = 1; }); }
function marble() { return canvasTex(1024, (g, n) => {
  g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 26; i++) { let x = rnd() * n, y = rnd() * n; g.strokeStyle = i % 3 ? '#b8b4ad' : '#8e8a84'; g.globalAlpha = .15 + rnd() * .35; g.lineWidth = .6 + rnd() * 1.8; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 40; k++) { x += (rnd() - .3) * 40; y += (rnd() - .5) * 30; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; }); }
function speckle(base, cols, count, rmax) { return canvasTex(512, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < count; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = .3 + rnd() * .6; const r = .5 + rnd() * rmax; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; }); }
function planks(base) { return canvasTex(1024, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n); const pw = n / 6; for (let i = 0; i < 6; i++) { for (let j = 0; j < 3; j++) { const off = (i % 2) * n / 6; g.fillStyle = base; g.globalAlpha = 1; g.fillRect(i * pw, j * n / 3 + off, pw, n / 3);
    g.fillStyle = '#000'; g.globalAlpha = rnd() * .08; g.fillRect(i * pw, j * n / 3 + off, pw, n / 3);
    for (let k = 0; k < 25; k++) { g.globalAlpha = .06; g.fillRect(i * pw + rnd() * pw, j * n / 3 + off, 1, n / 3); } } }
  g.globalAlpha = .35; g.strokeStyle = '#5d4630'; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, n); g.stroke(); } g.globalAlpha = 1; }); }
function tiles() { return canvasTex(512, (g, n) => { g.fillStyle = '#a9a8a4'; g.fillRect(0, 0, n, n); g.fillStyle = '#b5b4b0'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * n / 2 + 2, j * n / 2 + 2, n / 2 - 4, n / 2 - 4); }); }

export function createScene(host) {
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer(); labels.domElement.className = 'labels3d'; host.appendChild(labels.domElement);

  const scene = new T.Scene();
  const bg = new T.Color('#e9e6e0'); scene.background = bg;
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new T.PerspectiveCamera(42, 1, 0.05, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 1; controls.maxDistance = 14;

  const hemi = new T.HemisphereLight('#fffaf2', '#8a8174', 0.9); scene.add(hemi);
  const sun = new T.DirectionalLight('#fff4e5', 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -5; sun.shadow.camera.right = sun.shadow.camera.top = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);

  // world = alles wat in XR verplaatst wordt; room = wanden/vloer; kitchen = kasten
  const world = new T.Group(); scene.add(world);
  const room = new T.Group(); world.add(room);
  const kitchen = new T.Group(); world.add(kitchen);
  const dimsGroup = new T.Group(); world.add(dimsGroup);
  const shadowFloor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.35 })); shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.receiveShadow = true; shadowFloor.visible = false; world.add(shadowFloor);

  const tex = {};
  const getTex = k => tex[k] || (tex[k] = { oak: () => wood('#c39a68', '#6b4a2a'), walnut: () => wood('#6f4b34', '#2b1a10'), marble, concrete: () => speckle('#9b9994', ['#86847f', '#b3b1ac', '#7a7873'], 2500, 2), granite: () => speckle('#1c1c1e', ['#3a3a3c', '#55555a', '#0e0e0f', '#777'], 4000, 1.4), terrazzo: () => speckle('#e6e0d6', ['#c46f4f', '#6b8f7a', '#e2b45a', '#8a8f99', '#333'], 700, 7), planks: () => planks('#b68b5e'), tiles }[k]());
  const mats = {};
  function frontMat(s) {
    const F = FRONT_COLORS[s.front]; const key = 'f' + s.front;
    if (!mats[key]) mats[key] = new T.MeshPhysicalMaterial({ color: F.wood ? '#ffffff' : F.color, map: F.wood ? getTex(F.wood) : null, roughness: F.rough, clearcoat: F.wood ? 0.15 : 0.05, clearcoatRoughness: 0.6 });
    return mats[key];
  }
  const M = {
    carcass: new T.MeshStandardMaterial({ color: '#efece6', roughness: 0.7 }),
    inner: new T.MeshStandardMaterial({ color: '#e4dfd6', roughness: 0.8 }),
    plinth: new T.MeshStandardMaterial({ color: '#2b2b2c', roughness: 0.6 }),
    steel: new T.MeshStandardMaterial({ color: '#c9cbcd', metalness: 1, roughness: 0.28 }),
    black: new T.MeshStandardMaterial({ color: '#141414', metalness: 0.4, roughness: 0.35 }),
    blackHandle: new T.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.6, roughness: 0.45 }),
    brass: new T.MeshStandardMaterial({ color: '#c8a35a', metalness: 1, roughness: 0.3 }),
    glass: new T.MeshPhysicalMaterial({ color: '#0d0e10', metalness: 0.2, roughness: 0.08, clearcoat: 1 }),
    iron: new T.MeshStandardMaterial({ color: '#2a2c2e', metalness: 0.55, roughness: 0.42 }),
    zone: new T.MeshBasicMaterial({ color: '#8d9196' }),
    vitrine: new T.MeshPhysicalMaterial({ color: '#e7eef0', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }),
    sel: new T.MeshBasicMaterial({ color: '#c98b2b', transparent: true, opacity: 0.18, depthWrite: false }),
    drop: new T.MeshBasicMaterial({ color: '#e3b864' }),
    bad: new T.MeshBasicMaterial({ color: '#d0402b', transparent: true, opacity: 0.3, depthWrite: false }),
  };
  function topMat(s) { const W = WORKTOPS[s.worktop]; const k = 't' + s.worktop; if (!mats[k]) { const m = getTex(W.tex); mats[k] = new T.MeshPhysicalMaterial({ color: W.tex === 'oak' ? '#fff' : '#fff', map: m, roughness: W.rough, clearcoat: W.tex === 'marble' || W.tex === 'granite' ? 0.6 : 0.1, clearcoatRoughness: 0.2 }); } return mats[k]; }

  const box = (w, h, d, mat, x, y, z, parent, cast = true) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };

  function handleMesh(f, s, parent, z) {
    if (s.handle === 'greeploos' || f.handle === 'none') return;
    const X = f.x * MM, Y = f.y * MM, W = f.w * MM, H = f.h * MM;
    const mat = s.handle === 'stang-rvs' ? M.steel : s.handle === 'knop-messing' ? M.brass : M.blackHandle;
    let hx, hy, vertical = false;
    if (f.handle === 'top') { hx = X + W / 2; hy = Y + H - 0.04; }
    else if (f.handle === 'bottom') { hx = X + W / 2; hy = Y + 0.04; }
    else { const [side, v] = f.handle.split('-'); hx = side === 'right' ? X + W - 0.04 : X + 0.04; hy = v === 'top' ? Y + H - Math.min(0.12, H * 0.25) : Y + Math.min(0.12, H * 0.25); vertical = true; }
    if (s.handle === 'knop-messing') { const k = new T.Mesh(new T.CylinderGeometry(0.012, 0.014, 0.03, 20), mat); k.rotation.x = Math.PI / 2; k.position.set(hx, hy, z + 0.015); k.castShadow = true; parent.add(k); return; }
    const len = vertical ? 0.16 : Math.min(0.32, W * 0.6);
    const bar = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, len, 12), mat); if (!vertical) bar.rotation.z = Math.PI / 2; bar.position.set(hx, hy, z + 0.028); bar.castShadow = true; parent.add(bar);
    for (const o of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.028, 8), mat); p.rotation.x = Math.PI / 2; p.position.set(hx + (vertical ? 0 : o * len * 0.42), hy + (vertical ? o * len * 0.42 : 0), z + 0.014); parent.add(p); }
  }

  function buildCabinet(it, s) {
    const F = FAMILIES[it.f]; const d = dims(it, s); const g = new T.Group();
    const w = d.w * MM, h = d.h * MM, dp = d.d * MM, y0 = d.y * MM;
    const inner = new T.Group(); inner.position.set(-w / 2, y0, 0); g.add(inner);
    const fm = frontMat(s);
    if (F.layout === 'shelf') { box(w, h, dp, fm, w / 2, h / 2, dp / 2, inner); return g; }
    const t = 0.018;
    const isOpen = F.layout === 'open';
    const cm = isOpen ? fm : M.carcass;
    box(t, h, dp, cm, t / 2, h / 2, dp / 2, inner); box(t, h, dp, cm, w - t / 2, h / 2, dp / 2, inner);
    box(w - 2 * t, t, dp, cm, w / 2, t / 2, dp / 2, inner); box(w - 2 * t, t, dp, cm, w / 2, h - t / 2, dp / 2, inner);
    box(w - 2 * t, h - 2 * t, 0.008, M.inner, w / 2, h / 2, 0.004, inner, false);
    if (isOpen) { for (let k = 1; k < (h > 0.5 ? 3 : 2); k++) box(w - 2 * t, t, dp - 0.02, fm, w / 2, h * k / (h > 0.5 ? 3 : 2), dp / 2, inner); }
    if ((F.layer === 'base' || F.layer === 'tall') && dp > 0.08) box(w - 0.004, s.plinth * MM, 0.016, M.plinth, w / 2, -s.plinth * MM / 2, dp - 0.05, inner, false);
    const zf = dp + FRONT_T * MM / 2;
    for (const f of frontsFor(it, s)) {
      if (f.kind === 'open' || f.kind === 'shelf') continue;
      const X = f.x * MM, Y = f.y * MM, W = f.w * MM, H = f.h * MM;
      if (f.kind === 'soffit') {
        box(W, H, FRONT_T * MM, fm, X + W / 2, Y + H / 2, zf, inner);
        if (it.interior !== 'plain') {
          for (let k = 0; k < 6; k++) box(Math.max(0.05, W * 0.62), 0.006, 0.008, M.plinth, X + W / 2, Y + H * 0.25 + k * 0.016, dp + FRONT_T * MM + 0.004, inner, false);
        }
        continue;
      }
      if (f.kind === 'glass') {
        box(W, 0.02, FRONT_T * MM, fm, X + W / 2, Y + 0.01, zf, inner, false);
        box(W, 0.02, FRONT_T * MM, fm, X + W / 2, Y + H - 0.01, zf, inner, false);
        box(0.02, H, FRONT_T * MM, fm, X + 0.01, Y + H / 2, zf, inner, false);
        box(0.02, H, FRONT_T * MM, fm, X + W - 0.01, Y + H / 2, zf, inner, false);
        box(Math.max(0.02, W - 0.04), Math.max(0.02, H - 0.04), 0.004, M.vitrine, X + W / 2, Y + H / 2, dp + 0.012, inner, false);
        handleMesh(f, s, inner, dp + FRONT_T * MM);
        continue;
      }
      if (f.kind === 'wine') {
        for (let k = 1; k <= 4; k++) box(w - 0.04, 0.012, 0.08, fm, w / 2, h * k / 5, dp - 0.04, inner, false);
        continue;
      }
      if (f.kind === 'waste' || f.kind === 'washer') {
        box(W, H, FRONT_T * MM, fm, X + W / 2, Y + H / 2, zf, inner);
        handleMesh(f, s, inner, dp + FRONT_T * MM);
        if (f.kind === 'washer') {
          const ring = new T.Mesh(new T.TorusGeometry(Math.min(W, H) * 0.28, 0.008, 10, 28), M.steel);
          ring.position.set(X + W / 2, Y + H * 0.48, dp + 0.03); inner.add(ring);
        } else {
          [-0.22, 0.22].forEach(dx => { const bin = new T.Mesh(new T.CylinderGeometry(0.09, 0.1, 0.28, 16), M.steel); bin.position.set(w / 2 + dx * Math.min(1, w / 0.6), 0.2, dp * 0.45); inner.add(bin); });
        }
        continue;
      }
      if (f.kind === 'oven' || f.kind === 'micro') {
        box(W, H, FRONT_T * MM, M.black, X + W / 2, Y + H / 2, zf, inner);
        box(W - 0.06, H * 0.55, 0.004, M.glass, X + W / 2, Y + H * 0.42, dp + FRONT_T * MM + 0.002, inner, false);
        box(W, 0.07, 0.006, M.steel, X + W / 2, Y + H - 0.045, dp + FRONT_T * MM + 0.003, inner, false);
        const bar = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, W * 0.8, 12), M.steel); bar.rotation.z = Math.PI / 2; bar.position.set(X + W / 2, Y + H - 0.11, dp + 0.05); inner.add(bar);
        continue;
      }
      const p = box(W, H, FRONT_T * MM, fm, X + W / 2, Y + H / 2, zf, inner);
      if (s.style === 'shaker' && (f.kind === 'door' || f.kind === 'flap' || f.kind === 'dw' || f.kind === 'drawer') && W > 0.2 && H > 0.12) {
        const r = Math.min(0.065, H * 0.22), z2 = dp + FRONT_T * MM + 0.004;
        box(W, r, 0.008, fm, X + W / 2, Y + r / 2, z2, inner); box(W, r, 0.008, fm, X + W / 2, Y + H - r / 2, z2, inner);
        box(r, H - 2 * r, 0.008, fm, X + r / 2, Y + H / 2, z2, inner); box(r, H - 2 * r, 0.008, fm, X + W - r / 2, Y + H / 2, z2, inner);
      }
      if (s.style === 'lamel' && f.kind !== 'drawer' && W > 0.1) {
        const n = Math.floor(W / 0.035); for (let k = 1; k < n; k++) box(0.004, H - 0.01, 0.003, M.plinth, X + k * W / n, Y + H / 2, dp + FRONT_T * MM + 0.0005, inner, false);
      }
      handleMesh(f, s, inner, dp + FRONT_T * MM);
    }
    if (F.fixtures?.includes('hood')) { box(w - 0.02, 0.05, 0.3, M.steel, w / 2, -0.025, dp - 0.15, inner); }
    if (F.layout === 'corner-base' && it.interior !== 'shelf') {
      [0.22, 0.48].forEach(yy => { const disc = new T.Mesh(new T.CylinderGeometry(Math.min(w, dp) * 0.28, Math.min(w, dp) * 0.28, 0.012, 28), M.steel); disc.position.set(w * 0.34, yy, dp * 0.48); inner.add(disc); });
    }
    if (F.layout === 'corner-base' && it.interior === 'shelf') box(w * 0.55, 0.016, dp * 0.7, M.inner, w * 0.32, h * 0.45, dp * 0.4, inner, false);
    if (F.fixtures?.includes('chimney')) {
      box(w * 0.92, 0.06, Math.min(dp, 0.5), M.steel, w / 2, h * 0.22, dp * 0.55, inner);
      box(w * 0.28, h * 0.72, 0.22, M.steel, w / 2, h * 0.62, dp * 0.35, inner);
    }
    g.userData.top = y0 + h;
    return g;
  }

  function drawHob(g, spec, top) {
    const hw = spec.w * MM, hd = 0.52, zc = 0.31;
    box(hw, 0.008, hd, M.glass, 0, top + 0.006, zc, g, false);
    const z0 = zc - hd / 2;
    for (const b of hobBurners(spec.w)) {
      const x = (b.x - 0.5) * hw, z = z0 + b.z * hd, rad = Math.max(0.045, b.r * Math.min(hw, hd));
      if (spec.kind === 'gas') {
        const cap = new T.Mesh(new T.CylinderGeometry(rad * 0.7, rad * 0.78, 0.014, 24), M.brass);
        cap.position.set(x, top + 0.016, z); cap.castShadow = true; g.add(cap);
        const head = new T.Mesh(new T.CylinderGeometry(rad * 0.38, rad * 0.38, 0.008, 16), M.black);
        head.position.set(x, top + 0.026, z); g.add(head);
        const len = rad * 2.5;
        const bx = new T.Mesh(new T.BoxGeometry(len, 0.01, 0.014), M.iron);
        bx.position.set(x, top + 0.034, z); bx.castShadow = true; g.add(bx);
        const bz = new T.Mesh(new T.BoxGeometry(0.014, 0.01, len), M.iron);
        bz.position.set(x, top + 0.034, z); bz.castShadow = true; g.add(bz);
      } else {
        const ring = new T.Mesh(new T.RingGeometry(rad * 0.72, rad * 0.88, 40), M.zone);
        ring.rotation.x = -Math.PI / 2; ring.position.set(x, top + 0.011, z); g.add(ring);
        const inner = new T.Mesh(new T.RingGeometry(rad * 0.28, rad * 0.4, 28), M.zone);
        inner.rotation.x = -Math.PI / 2; inner.position.set(x, top + 0.011, z); g.add(inner);
      }
    }
  }

  function buildFixtures(it, s, g) {
    const F = FAMILIES[it.f]; const d = dims(it, s);
    const top = (s.plinth + 720 + s.worktopT) * MM; const w = d.w * MM;
    const hob = hobSpec(it);
    if (!F.fixtures?.includes('sink') && !hob) return;
    if (F.fixtures?.includes('sink')) {
      const sw = Math.min(w - 0.16, 0.76), sd = 0.44, z = 0.3;
      box(sw, 0.004, sd, M.steel, 0, top + 0.002, z, g, false);
      const bowl = new T.Mesh(new T.BoxGeometry(sw - 0.06, 0.006, sd - 0.06), new T.MeshStandardMaterial({ color: '#8d9093', metalness: 1, roughness: 0.4 })); bowl.position.set(0, top + 0.004, z); g.add(bowl);
      const tap = new T.Group(); tap.position.set(0, top, 0.08); g.add(tap);
      const base = new T.Mesh(new T.CylinderGeometry(0.022, 0.025, 0.06, 20), M.steel); base.position.y = 0.03; tap.add(base);
      const col = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.28, 16), M.steel); col.position.y = 0.17; col.castShadow = true; tap.add(col);
      const arc = new T.Mesh(new T.TorusGeometry(0.09, 0.011, 10, 24, Math.PI), M.steel); arc.rotation.y = -Math.PI / 2; arc.position.set(0, 0.31, 0.09); arc.castShadow = true; tap.add(arc);
      const sp = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 0.06, 12), M.steel); sp.position.set(0, 0.29, 0.18); tap.add(sp);
    }
    if (hob) drawHob(g, hob, top);
  }

  let pickables = [];
  let state = null, selected = null, badSet = new Set();
  function placeGroup(g, st, it) {
    const R = runGeom(st, it.r);
    const c = [R.o[0] + R.dir[0] * (it.p + it.w / 2), R.o[1] + R.dir[1] * (it.p + it.w / 2)];
    g.position.set(c[0] * MM, 0, c[1] * MM); g.rotation.y = Math.atan2(R.n[0], R.n[1]);
  }

  function clear(gr) { for (const c of [...gr.children]) { gr.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.element) o.element.remove(); }); } }

  function rebuild(st, sel, bad) {
    state = st; selected = sel; badSet = new Set(bad || []);
    clear(kitchen); clear(room); clear(dimsGroup); pickables = [];
    const s = st.s; const { H } = st.room; const hh = H * MM;
    const geom = roomGeom(st);
    const fk = s.floor === 'eiken' ? 'planks' : s.floor === 'tegel' ? 'tiles' : 'concrete';
    const ft = getTex(fk).clone(); ft.needsUpdate = true;
    const shape = new T.Shape();
    if (geom.length) {
      shape.moveTo(geom[0].a[0] * MM, geom[0].a[1] * MM);
      geom.forEach(w => shape.lineTo(w.b[0] * MM, w.b[1] * MM));
      shape.closePath();
    }
    const floor = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshStandardMaterial({ map: ft, roughness: fk === 'tiles' ? 0.5 : 0.75, side: T.DoubleSide }));
    floor.rotation.x = Math.PI / 2; floor.receiveShadow = true; floor.userData.floor = true; room.add(floor);
    const wm = new T.MeshStandardMaterial({ color: WALL_COLORS[s.wall], roughness: 0.95, side: T.DoubleSide });
    const openWall = new T.MeshStandardMaterial({ color: WALL_COLORS[s.wall], roughness: 0.95, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide });
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const w of geom) {
      for (const p of [w.a, w.b]) { minX = Math.min(minX, p[0]); minZ = Math.min(minZ, p[1]); maxX = Math.max(maxX, p[0]); maxZ = Math.max(maxZ, p[1]); }
      const len = Math.max(0.05, w.len * MM);
      const m = new T.Mesh(new T.PlaneGeometry(len, hh), w.cabs ? wm : openWall);
      const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
      m.position.set(mid[0] * MM, hh / 2, mid[1] * MM);
      m.rotation.y = Math.atan2(w.n[0], w.n[1]);
      m.receiveShadow = true; room.add(m);
    }
    for (const op of st.room.openings || []) {
      const R = runGeom(st, op.wall);
      const y0 = (op.kind === 'window' ? (op.sill || 0) : op.kind === 'radiator' ? 80 : 0) * MM;
      const h = (op.h || (op.kind === 'window' ? 1200 : op.kind === 'radiator' ? 500 : 2100)) * MM;
      const col = op.kind === 'window' ? 0xc5dbe6 : op.kind === 'door' ? 0xc9843a : op.kind === 'radiator' ? 0xe7e4de : 0x6e6a64;
      const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.6 });
      const boxm = new T.Mesh(new T.BoxGeometry(op.w * MM, h, Math.max(0.04, (op.d || 150) * MM)), mat);
      const mid = op.p + op.w / 2;
      boxm.position.set((R.o[0] + R.dir[0] * mid) * MM, y0 + h / 2, (R.o[1] + R.dir[1] * mid) * MM);
      boxm.rotation.y = Math.atan2(R.n[0], R.n[1]);
      boxm.position.x += R.n[0] * 0.04; boxm.position.z += R.n[1] * 0.04;
      room.add(boxm);
    }
    const bw = (isFinite(minX) ? maxX - minX : st.room.W) * MM, bd = (isFinite(minZ) ? maxZ - minZ : st.room.D) * MM;
    shadowFloor.scale.set(bw + 2, bd + 2, 1);
    shadowFloor.position.set(((isFinite(minX) ? minX : 0) * MM + bw / 2), 0.001, ((isFinite(minZ) ? minZ : 0) * MM + bd / 2));

    for (const it of st.items) {
      if (it._hide || !activeRuns(st).includes(it.r)) continue;
      const g = buildCabinet(it, s); buildFixtures(it, s, g); placeGroup(g, st, it); g.userData.u = it.u;
      g.traverse(o => { if (o.isMesh) { o.userData.u = it.u; pickables.push(o); } });
      if (it.u === sel || badSet.has(it.u)) {
        const d = dims(it, s); const hl = new T.Mesh(new T.BoxGeometry(d.w * MM + 0.01, d.h * MM + 0.01, d.d * MM + 0.05), badSet.has(it.u) ? M.bad : M.sel);
        hl.position.set(0, d.y * MM + d.h * MM / 2, d.d * MM / 2 + 0.02); hl.raycast = () => {}; g.add(hl);
      }
      kitchen.add(g);
    }
    if (st.drop && (st.drop.kind === 'insert' || st.drop.kind === 'swap') && st.drop.run) {
      const R = runGeom(st, st.drop.run);
      const at = st.drop.at || 0;
      const mark = new T.Mesh(new T.BoxGeometry(0.04, 0.9, 0.06), M.drop);
      const mid = at;
      mark.position.set((R.o[0] + R.dir[0] * mid) * MM, 1.1, (R.o[1] + R.dir[1] * mid) * MM);
      mark.position.x += R.n[0] * 0.32; mark.position.z += R.n[1] * 0.32;
      mark.rotation.y = Math.atan2(R.n[0], R.n[1]);
      kitchen.add(mark);
    }
    // werkbladen
    for (const seg of worktops(st)) {
      const R = runGeom(st, seg.r); const t = s.worktopT * MM;
      const len = seg.len * MM, dep = seg.depth * MM;
      const m = new T.Mesh(new T.BoxGeometry(len, t, dep), topMat(s)); m.castShadow = m.receiveShadow = true;
      const mid = seg.a + seg.len / 2; const back = seg.r === 'I' ? -0.33 : 0;
      const g = new T.Group(); g.add(m); m.position.set(0, (s.plinth + 720) * MM + t / 2, back + dep / 2);
      const map = m.material.map; if (map) { m.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? dep : len); }); }
      placeGroup(g, st, { r: seg.r, p: seg.a, w: seg.len });
      g.position.set(...[R.o[0] + R.dir[0] * mid, 0, R.o[1] + R.dir[1] * mid].map((v, i) => i === 1 ? 0 : v * MM));
      kitchen.add(g);
    }
    // kookeiland zitgedeelte: geen extra
    camTarget(st);
    if (showDims) buildDims(st);
  }
  let showDims = true;
  function buildDims(st) {
    const s = st.s; const lineMat = new T.LineBasicMaterial({ color: '#7a5b2a' });
    for (const r of activeRuns(st)) {
      const R = runGeom(st, r); const its = st.items.filter(i => i.r === r && FAMILIES[i.f].layer !== 'wall').sort((a, b) => a.p - b.p);
      if (!its.length) continue;
      const off = (r === 'I' ? -1 : 1) * 0.68; const y = 0.02;
      const pts = []; const at = p => new T.Vector3((R.o[0] + R.dir[0] * p) * MM + R.n[0] * off, y, (R.o[1] + R.dir[1] * p) * MM + R.n[1] * off);
      for (const it of its) { pts.push(at(it.p), at(it.p + it.w));
        const lab = document.createElement('div'); lab.className = 'dimlab'; lab.textContent = Math.round(it.w / 10);
        const o = new CSS2DObject(lab); o.position.copy(at(it.p + it.w / 2)); dimsGroup.add(o); }
      const geo = new T.BufferGeometry().setFromPoints(pts); dimsGroup.add(new T.LineSegments(geo, lineMat));
      const ticks = []; its.forEach(it => [it.p, it.p + it.w].forEach(p => { const a = at(p); ticks.push(a.clone().add(new T.Vector3(R.n[0] * .03, 0, R.n[1] * .03)), a.clone().add(new T.Vector3(-R.n[0] * .03, 0, -R.n[1] * .03))); }));
      dimsGroup.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(ticks), lineMat));
    }
  }
  let framed = null, viewKind = '3d';
  function camTarget(st, force) {
    const key = st.room.W + 'x' + st.room.D;
    if (framed === key && !force) return; framed = key;
    const w = st.room.W * MM, d = st.room.D * MM;
    controls.target.set(w / 2, 0.9, d * 0.35);
    camera.position.set(w * 0.5 + w * 0.35, 2.3, d + Math.max(w, d) * 0.55);
    const k = Math.max(1, 1.25 / Math.max(camera.aspect, 0.3)); camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);
    sun.position.set(w * 0.8, 4.5, d + 2.5); sun.target.position.set(w / 2, 0, d / 2);
    controls.update();
  }
  function view(kind) {
    viewKind = kind || '3d';
    const w = state.room.W * MM, d = state.room.D * MM;
    if (kind === 'front') { camera.position.set(w / 2, 1.3, d + Math.max(w, 3) * 0.9); controls.target.set(w / 2, 1.2, 0); }
    else if (kind === 'top') { camera.position.set(w / 2, Math.max(w, d) * 1.6, d / 2 + 0.01); controls.target.set(w / 2, 0, d / 2); }
    else { framed = null; camTarget(state); }
    controls.update();
  }

  let lastSize = { w: 0, h: 0 };
  function resize() {
    const r = host.getBoundingClientRect(); if (!r.width) return;
    const w = Math.round(r.width), h = Math.round(r.height);
    if (Math.abs(w - lastSize.w) < 2 && Math.abs(h - lastSize.h) < 2) return;
    lastSize = { w, h };
    renderer.setSize(w, h, false); labels.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (state && !renderer.xr.isPresenting) { framed = null; camTarget(state); }
  }
  new ResizeObserver(resize).observe(host); resize();

  // ---------- selectie en slepen ----------
  const ray = new T.Raycaster(); const ndc = new T.Vector2();
  const hooks = { onSelect: () => {}, onDrag: () => {}, onDragEnd: () => {} };
  let drag = null;
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray;
  }
  function rayTarget(ray, it) {
    if (!state || !it) return { remove: true };
    const hits = [];
    const runs = activeRuns(state).slice();
    if (!runs.includes('I')) runs.push('I');
    for (const r of runs) {
      const R = runGeom(state, r);
      const n = new T.Vector3(R.n[0], 0, R.n[1]);
      if (n.lengthSq() < 0.2) continue;
      const plane = new T.Plane().setFromNormalAndCoplanarPoint(n, new T.Vector3(R.o[0] * MM, 1, R.o[1] * MM));
      const pt = new T.Vector3();
      if (!ray.ray.intersectPlane(plane, pt)) continue;
      if (pt.clone().sub(ray.ray.origin).dot(ray.ray.direction) <= 0) continue;
      if (pt.y < -0.2 || pt.y > state.room.H * MM + 0.3) continue;
      hits.push({ dist: pt.distanceTo(ray.ray.origin), x: pt.x / MM, z: pt.z / MM, y: pt.y / MM });
    }
    const floor = new T.Vector3();
    if (ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), floor) && floor.clone().sub(ray.ray.origin).dot(ray.ray.direction) > 0) {
      hits.push({ dist: floor.distanceTo(ray.ray.origin) + (viewKind === 'front' ? 8 : 0), x: floor.x / MM, z: floor.z / MM, y: null });
    }
    hits.sort((a, b) => a.dist - b.dist);
    const best = hits[0];
    if (!best) return { remove: true };
    return interpretPoint(state, it, best.x, best.z, best.y);
  }
  function rayFromEvent(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray;
  }
  renderer.domElement.addEventListener('pointerdown', ev => {
    if (renderer.xr.isPresenting || ev.button > 0) return;
    const hit = rayFromEvent(ev).intersectObjects(pickables, false)[0];
    const u = hit?.object.userData.u || null;
    hooks.onSelect(u);
    if (!u) return;
    ev.stopPropagation();
    ev.preventDefault();
    drag = { u, moved: false, id: ev.pointerId };
    controls.enabled = false;
    renderer.domElement.setPointerCapture(ev.pointerId);
  }, true);
  renderer.domElement.addEventListener('pointermove', ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const it = state?.items.find(i => i.u === drag.u);
    if (!it) return;
    drag.moved = true;
    hooks.onDrag(drag.u, rayTarget(rayFromEvent(ev), it));
  });
  const endDrag = ev => { if (!drag || (ev && ev.pointerId !== drag.id)) return; controls.enabled = true; if (drag.moved) hooks.onDragEnd(drag.u); drag = null; };
  renderer.domElement.addEventListener('pointerup', endDrag);
  renderer.domElement.addEventListener('pointercancel', endDrag);

  const tickers = new Set();
  renderer.setAnimationLoop((t, frame) => {
    if (!renderer.xr.isPresenting) controls.update();
    tickers.forEach(f => f(t, frame));
    renderer.render(scene, camera);
    if (!renderer.xr.isPresenting) labels.render(scene, camera);
  });

  return {
    T, renderer, scene, camera, controls, world, room, kitchen, dimsGroup, shadowFloor, bg, hooks, tickers,
    rebuild, view, resize,
    targetFromRay(raycaster, u) { const it = state?.items.find(i => i.u === u); return rayTarget(raycaster, it); },
    pickAlongRay(raycaster) { return raycaster.intersectObjects(pickables, false)[0] || null; },
    setDims(v) { showDims = v; if (state) rebuild(state, selected, [...badSet]); },
    snapshot(w = 1600, h = 1000) {
      const old = [renderer.getSize(new T.Vector2()), camera.aspect];
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dimsGroup.visible = false;
      renderer.render(scene, camera); const url = renderer.domElement.toDataURL('image/jpeg', 0.9);
      dimsGroup.visible = true; renderer.setSize(old[0].x, old[0].y); camera.aspect = old[1]; camera.updateProjectionMatrix(); resize(); return url;
    },
  };
}
