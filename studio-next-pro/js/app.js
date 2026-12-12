import { FAMILIES, CATEGORIES, dims, frontsFor, hobSpec, FRONT_COLORS, FRONT_STYLES, HANDLES, WORKTOPS, WALL_COLORS, FLOORS } from './catalog.js?v=8';
import { starter, STARTERS, activeRuns, runGeom, resolvePos, firstFree, issues, add, worktops, encode, decode, setWallLen, setWallAngle, applyShape, addWall, roomGeom, beginDrag, previewPlace, interpretPoint, shiftOrder, swapNeighbour, moveToRun, setLift, defaultLift } from './model.js?v=8';
import { planSVG, elevationSVG, esc } from './plan.js?v=8';
import { t, initLang, setLang, onLang, getLang, locale } from './i18n.js?v=8';

initLang();

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const LS = 'bbk-studio-pro-v1';
let st, sel = null, run = 'A', cat = 'onder', view = '3d';
const undo = [], redo = [];
const clone = o => JSON.parse(JSON.stringify(o));

function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms); }
function commit(mut, label) { undo.push(JSON.stringify(st)); if (undo.length > 80) undo.shift(); redo.length = 0; mut(); afterChange(); }
function afterChange(rebuild3d = true) {
  localStorage.setItem(LS, JSON.stringify(st));
  if (!activeRuns(st).includes(run)) run = activeRuns(st)[0] || 'A';
  render(rebuild3d);
}
$('#undo').onclick = () => { if (!undo.length) return; redo.push(JSON.stringify(st)); st = JSON.parse(undo.pop()); afterChange(); };
$('#redo').onclick = () => { if (!redo.length) return; undo.push(JSON.stringify(st)); st = JSON.parse(redo.pop()); afterChange(); };
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('#redo') : $('#undo')).click(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); $('#redo').click(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); removeSel(); }
  else if (sel && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); const it = cur(); const dir = e.key === 'ArrowLeft' ? -1 : 1; const step = e.shiftKey ? 100 : 10;
    commit(() => { const p = resolvePos(st, it, it.p + dir * step); if (p != null && p !== it.p) it.p = p; else shiftOrder(st, it, dir); });
  } else if (sel && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && FAMILIES[cur().f].layer === 'wall') {
    e.preventDefault(); const it = cur(); const dir = e.key === 'ArrowUp' ? 1 : -1; const step = e.shiftKey ? 100 : 10;
    commit(() => setLift(st, it, (Number.isFinite(it.lift) ? it.lift : defaultLift(st, it)) + dir * step));
  }
});
const cur = () => st.items.find(i => i.u === sel);
function removeSel() { if (!sel) return; commit(() => { st.items = st.items.filter(i => i.u !== sel); sel = null; }); }

// ---------- thumbnails ----------
function thumb(f, w) {
  const fake = { f, w, hinge: 'L' }; const s = { ...st.s, plinth: 100, wallTop: 2200 }; const d = dims(fake, s);
  const F = FAMILIES[f]; const H = F.layer === 'wall' ? Math.max(d.h, 100) : d.h + (F.layer === 'base' ? 100 : 100);
  const vb = Math.max(w, H) + 80; const ox = (vb - w) / 2, oy = (vb - H) / 2;
  const Y = y => oy + H - y;
  let o = '<svg viewBox="0 0 ' + vb + ' ' + vb + '" class="th">';
  const y0 = F.layer === 'wall' ? 0 : 100;
  if (F.layer !== 'wall') o += '<rect x="' + (ox + 15) + '" y="' + Y(100) + '" width="' + (w - 30) + '" height="100" fill="#3a3a3a"/>';
  o += '<rect x="' + ox + '" y="' + Y(y0 + d.h) + '" width="' + w + '" height="' + d.h + '" fill="var(--front)" stroke="#6d665c" stroke-width="' + vb / 120 + '"/>';
  for (const fr of frontsFor(fake, s)) {
    const fill = fr.kind === 'oven' || fr.kind === 'micro' ? '#222' : fr.kind === 'glass' ? '#d5e4e8' : fr.kind === 'open' || fr.kind === 'shelf' || fr.kind === 'wine' ? '#e9e3d8' : 'var(--front)';
    o += '<rect x="' + (ox + fr.x) + '" y="' + Y(y0 + fr.y + fr.h) + '" width="' + fr.w + '" height="' + fr.h + '" fill="' + fill + '" stroke="#6d665c" stroke-width="' + vb / 160 + '"/>';
    if (fr.handle === 'top' || fr.handle === 'bottom') { const hy = fr.handle === 'top' ? Y(y0 + fr.y + fr.h - 45) : Y(y0 + fr.y + 45); o += '<rect x="' + (ox + fr.x + fr.w * 0.3) + '" y="' + hy + '" width="' + fr.w * 0.4 + '" height="' + vb / 70 + '" rx="5" fill="#222"/>'; }
    else if (fr.handle && fr.handle !== 'none') { const right = fr.handle.startsWith('right'); const hx = right ? ox + fr.x + fr.w - 50 : ox + fr.x + 40; const top = fr.handle.endsWith('top'); o += '<rect x="' + hx + '" y="' + (top ? Y(y0 + fr.y + fr.h - 50) : Y(y0 + fr.y + 210)) + '" width="' + vb / 70 + '" height="160" rx="5" fill="#222"/>'; }
    if (fr.kind === 'open') [1, 2].forEach(k => { o += '<line x1="' + ox + '" x2="' + (ox + w) + '" y1="' + Y(y0 + d.h * k / 3) + '" y2="' + Y(y0 + d.h * k / 3) + '" stroke="#8a8378" stroke-width="' + vb / 120 + '"/>'; });
  }
  if (F.fixtures?.includes('sink')) o += '<rect x="' + (ox + w / 2 - 15) + '" y="' + (Y(y0 + d.h) - 260) + '" width="30" height="260" fill="#9aa0a5"/><rect x="' + (ox + w / 2 - 15) + '" y="' + (Y(y0 + d.h) - 260) + '" width="150" height="30" fill="#9aa0a5"/>';
  if (F.fixtures?.includes('hob')) o += '<rect x="' + (ox + 30) + '" y="' + (Y(y0 + d.h) - 30) + '" width="' + (w - 60) + '" height="25" fill="#111"/>';
  if (F.fixtures?.includes('hood') || F.fixtures?.includes('chimney')) o += '<rect x="' + (ox + 10) + '" y="' + Y(y0 - 0) + '" width="' + (w - 20) + '" height="50" fill="#9aa0a5"/>';
  return o + '</svg>';
}

// ---------- UI opbouw ----------
function fillSelect(el, keys, val, prefix) { el.innerHTML = keys.map(k => '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + esc(t(prefix + k)) + '</option>').join(''); }

function renderCatalog() {
  $('#cats').innerHTML = CATEGORIES.map(c => '<button class="chip' + (c.id === cat ? ' on' : '') + '" data-cat="' + c.id + '">' + esc(t('cat.' + c.id)) + '</button>').join('');
  const q = $('#search').value.trim().toLowerCase();
  const fams = Object.entries(FAMILIES).filter(([k]) => q ? t('fam.' + k).toLowerCase().includes(q) : FAMILIES[k].cat === cat);
  $('#catalog').innerHTML = fams.map(([k, F]) => '<button class="card" data-f="' + k + '" title="' + esc(t('addTo', { run: t('run.' + run) })) + '">' + thumb(k, F.def) +
    '<span class="cn">' + esc(t('fam.' + k)) + '</span><span class="cw">' + (F.free ? F.widths.join(' · ') + ' mm' : F.widths.map(w => w / 10).join(' · ') + ' cm') + '</span><span class="plus">+</span></button>').join('') || '<p class="muted">' + esc(t('search.empty')) + '</p>';
  $('#runSel').innerHTML = activeRuns(st).map(r => '<button class="seg' + (r === run ? ' on' : '') + '" data-run="' + r + '">' + esc(t('run.' + r)) + '</button>').join('');
}
$('#cats').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; $('#search').value = ''; renderCatalog(); } };
$('#search').oninput = renderCatalog;
$('#runSel').onclick = e => { const b = e.target.closest('[data-run]'); if (b) { run = b.dataset.run; renderCatalog(); } };
function cornerEnds(wallId, width) {
  roomGeom(st);
  const g = st.room._geom.find(w => w.id === wallId);
  const len = g ? g.len : 0;
  const atNext = g && g.flip ? 0 : Math.max(0, len - width);
  const atPrev = g && g.flip ? Math.max(0, len - width) : 0;
  return { atNext, atPrev };
}
function addCornerPair(fam) {
  const F = FAMILIES[fam];
  const width = F.def;
  const chain = st.room.chain || [];
  const i = chain.findIndex(w => w.id === run);
  if (i < 0) return null;
  const next = chain[(i + 1) % chain.length];
  const prev = chain[(i + chain.length - 1) % chain.length];
  const towardNext = !!(next && (next.cabs || !prev));
  const mate = towardNext ? next : prev;
  if (!mate) return null;
  const here = cornerEnds(run, width);
  const there = cornerEnds(mate.id, width);
  const a = add(st, fam, run, width, towardNext ? here.atNext : here.atPrev);
  if (!a) return null;
  const b = add(st, fam, mate.id, width, towardNext ? there.atPrev : there.atNext);
  if (!b) { st.items = st.items.filter(x => x.u !== a.u); return null; }
  return b;
}
$('#catalog').onclick = e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  const fam = FAMILIES[b.dataset.f];
  let it = null; commit(() => { it = fam.cornerPair ? addCornerPair(b.dataset.f) : add(st, b.dataset.f, run); if (it) sel = it.u; });
  if (!it) { undo.pop(); toast(t('toast.noRoom', { run: t('run.' + run).toLowerCase() })); }
  else toast(t('toast.added', { name: t('fam.' + it.f) }));
};

function renderProps() {
  const it = cur(); const P = $('#props');
  if (!it) { P.innerHTML = '<p class="muted">' + esc(t('prop.empty')) + '</p>'; return; }
  const F = FAMILIES[it.f];
  const hasHinge = /door|sink|fridge|tall|blind|corner|glass|drawer-door|cooler|oven-one|fridge-oven/.test(F.layout) && (it.w < 800 || F.layer === 'tall' || F.layout === 'blind' || F.layout === 'corner-base');
  const hasInterior = Array.isArray(F.options);
  const hobOpt = F.hob === 'opt';
  const hobAlways = !!F.fixtures?.includes('hob');
  const hobOn = hobAlways || it.hob === 'on';
  const hobChoices = [600, 800, 900].filter(n => n <= it.w);
  const hobShown = hobSpec(it);
  P.innerHTML = '<div class="pt">' + thumb(it.f, it.w) + '<div><b>' + esc(t('fam.' + it.f)) + '</b><small>' + F.short + '-' + it.w / 10 + ' · ' + it.w + ' × ' + dims(it, st.s).h + ' × ' + dims(it, st.s).d + ' mm</small></div></div>' +
    '<label>' + esc(t('prop.width')) + '<select id="pw">' + (F.free && !F.widths.includes(it.w) ? F.widths.concat(it.w) : F.widths).map(w => '<option value="' + w + '"' + (w === it.w ? ' selected' : '') + '>' + (F.free ? w + ' mm' : w / 10 + ' cm') + '</option>').join('') + '</select></label>' +
    (F.free ? '<label>' + esc(t('prop.free')) + '<input id="pf" type="number" min="' + F.free[0] + '" max="' + F.free[1] + '" step="1" value="' + it.w + '"></label>' : '') +
    '<label>' + esc(t('prop.wall')) + '<select id="pr">' + activeRuns(st).map(r => '<option value="' + r + '"' + (r === it.r ? ' selected' : '') + '>' + esc(t('run.' + r)) + '</option>').join('') + '</select></label>' +
    '<label>' + esc(t('prop.pos')) + '<input id="pp" type="number" step="10" value="' + Math.round(it.p) + '"></label>' +
    (hasHinge ? '<label>' + esc(t('prop.hinge')) + '<select id="ph"><option value="L"' + (it.hinge !== 'R' ? ' selected' : '') + '>' + esc(t('prop.hingeL')) + '</option><option value="R"' + (it.hinge === 'R' ? ' selected' : '') + '>' + esc(t('prop.hingeR')) + '</option></select></label>' : '') +
    (hasInterior ? '<label>' + esc(t('prop.interior')) + '<select id="pi">' + F.options.map(k => '<option value="' + k + '"' + ((it.interior || F.options[0]) === k ? ' selected' : '') + '>' + esc(t('opt.' + k)) + '</option>').join('') + '</select></label>' : '') +
    (hobOpt ? '<label>' + esc(t('prop.hob')) + '<select id="pHob"><option value="none"' + (!hobOn ? ' selected' : '') + '>' + esc(t('prop.hobNone')) + '</option><option value="on"' + (hobOn ? ' selected' : '') + '>' + esc(t('prop.hobOn')) + '</option></select></label>' : '') +
    (hobOn ? '<label>' + esc(t('prop.hobKind')) + '<select id="pHobKind"><option value="induction"' + (it.hobKind !== 'gas' ? ' selected' : '') + '>' + esc(t('prop.hobInd')) + '</option><option value="gas"' + (it.hobKind === 'gas' ? ' selected' : '') + '>' + esc(t('prop.hobGas')) + '</option></select></label><label>' + esc(t('prop.hobW')) + '<select id="pHobW">' + hobChoices.map(n => '<option value="' + n + '"' + (n === (hobShown ? hobShown.w : 600) ? ' selected' : '') + '>' + (n / 10) + ' cm</option>').join('') + '</select></label>' : '') +
    (F.layer === 'wall' ? '<label>' + esc(t('prop.lift')) + '<input id="pLift" type="number" step="10" value="' + Math.round(dims(it, st.s).y) + '"></label><div class="row"><button id="pLd" type="button" class="btn ghost" title="' + esc(t('prop.down')) + '">−10</button><button id="pLu" type="button" class="btn ghost" title="' + esc(t('prop.up')) + '">+10</button><button id="pLr" type="button" class="btn ghost">' + esc(t('prop.liftReset')) + '</button></div>' : '') +
    '<div class="row"><button id="pML" type="button" class="btn ghost">' + esc(t('prop.toLeft')) + '</button><button id="pSL" type="button" class="btn ghost">' + esc(t('prop.swapL')) + '</button><button id="pSR" type="button" class="btn ghost">' + esc(t('prop.swapR')) + '</button><button id="pMR" type="button" class="btn ghost">' + esc(t('prop.toRight')) + '</button></div>' +
    '<div class="row"><button id="pl" class="btn ghost" title="' + esc(t('prop.left')) + '">◀</button><button id="pd" class="btn ghost">' + esc(t('prop.dup')) + '</button><button id="px" class="btn danger">' + esc(t('prop.del')) + '</button><button id="pR" class="btn ghost" title="' + esc(t('prop.right')) + '">▶</button></div>';
  const setWidth = raw => { const old = it.w; const min = F.free ? F.free[0] : Math.min(...F.widths); const max = F.free ? F.free[1] : Math.max(...F.widths); it.w = Math.max(min, Math.min(max, Math.round(+raw || old))); const p = resolvePos(st, it, it.p); if (p == null) { it.w = old; toast(t('toast.fit')); } else { it.p = p; if (it.hobW > it.w) it.hobW = [900, 800, 600].find(n => n <= it.w) || 600; } };
  $('#pw').onchange = e => commit(() => setWidth(e.target.value));
  if ($('#pf')) $('#pf').onchange = e => commit(() => setWidth(e.target.value));
  $('#pp').onchange = e => commit(() => { const p = resolvePos(st, it, +e.target.value); if (p != null) it.p = p; else toast(t('toast.pos')); });
  if ($('#ph')) $('#ph').onchange = e => commit(() => { it.hinge = e.target.value; });
  if ($('#pi')) $('#pi').onchange = e => commit(() => { it.interior = e.target.value; });
  if ($('#pHob')) $('#pHob').onchange = e => commit(() => {
    it.hob = e.target.value === 'on' ? 'on' : 'none';
    if (it.hob === 'on') {
      if (it.hobKind !== 'gas') it.hobKind = 'induction';
      const ok = [600, 800, 900].filter(n => n <= it.w);
      if (!ok.includes(it.hobW)) it.hobW = ok.includes(600) ? 600 : ok[0];
    }
  });
  if ($('#pHobKind')) $('#pHobKind').onchange = e => commit(() => { it.hobKind = e.target.value === 'gas' ? 'gas' : 'induction'; });
  if ($('#pHobW')) $('#pHobW').onchange = e => commit(() => { const n = +e.target.value; if ([600, 800, 900].includes(n) && n <= it.w) it.hobW = n; });
  if ($('#pLift')) $('#pLift').onchange = e => commit(() => setLift(st, it, +e.target.value));
  if ($('#pLd')) $('#pLd').onclick = () => commit(() => setLift(st, it, (Number.isFinite(it.lift) ? it.lift : defaultLift(st, it)) - 10));
  if ($('#pLu')) $('#pLu').onclick = () => commit(() => setLift(st, it, (Number.isFinite(it.lift) ? it.lift : defaultLift(st, it)) + 10));
  if ($('#pLr')) $('#pLr').onclick = () => commit(() => { delete it.lift; });
  $('#pML').onclick = () => commit(() => shiftOrder(st, it, -1));
  $('#pMR').onclick = () => commit(() => shiftOrder(st, it, 1));
  $('#pSL').onclick = () => commit(() => swapNeighbour(st, it, -1));
  $('#pSR').onclick = () => commit(() => swapNeighbour(st, it, 1));
  $('#pr').onchange = e => commit(() => { if (!moveToRun(st, it, e.target.value)) toast(t('toast.wall')); });
  $('#pl').onclick = () => commit(() => { const p = resolvePos(st, it, it.p - 10); if (p != null) it.p = p; });
  $('#pR').onclick = () => commit(() => { const p = resolvePos(st, it, it.p + 10); if (p != null) it.p = p; });
  $('#pd').onclick = () => { let n; commit(() => { n = add(st, it.f, it.r, it.w, undefined, { hinge: it.hinge, interior: it.interior, hob: it.hob, hobKind: it.hobKind, hobW: it.hobW, lift: it.lift }); if (n) sel = n.u; }); if (!n) { undo.pop(); toast(t('toast.copy')); } };
  $('#px').onclick = removeSel;
}

const SHAPES = ['rect', 'L', 'U', 'poly'];
const OPEN_KINDS = ['door', 'window', 'pillar', 'chimney', 'radiator'];
function renderRoom() {
  const r = st.room;
  roomGeom(st);
  $('#rW').value = r.W; $('#rD').value = r.D; $('#rH').value = r.H;
  const legacy = r.shape === 'rect';
  $('#rW').closest('label').hidden = !legacy;
  $('#rD').closest('label').hidden = !legacy;
  ['A', 'B', 'C'].forEach(k => { const w = (r.chain || []).find(x => x.id === k); if ($('#w' + k)) $('#w' + k).checked = w ? !!w.cabs : !!r.walls[k]; });
  $('#isOn').checked = r.island.on; $('#isLen').value = r.island.len; $('#isZ').value = r.island.z; $('#isX').value = r.island.x;
  $('#islandFields').hidden = !r.island.on;
  $('#sPl').value = st.s.plinth; $('#sTop').value = st.s.wallTop; $('#sWt').value = st.s.worktopT;
  $('#workH').textContent = st.s.plinth + 720 + st.s.worktopT;
  $('#shapes').innerHTML = SHAPES.map(s => '<button type="button" class="chip' + (r.shape === s ? ' on' : '') + '" data-shape="' + s + '">' + esc(t('shape.' + s)) + '</button>').join('');
  $('#addWall').hidden = r.shape !== 'poly';
  $('#wallList').innerHTML = (r.chain || []).map(w => '<div class="wallrow"><b>' + w.id + '</b><label>' + esc(t('room.len')) + '<input data-len="' + w.id + '" type="number" step="10" value="' + w.len + '"></label><label>' + esc(t('room.angle')) + '<input data-ang="' + w.id + '" type="number" step="1" value="' + (w.angle ?? 90) + '"></label><label class="ck"><input data-cabs="' + w.id + '" type="checkbox"' + (w.cabs ? ' checked' : '') + '>' + esc(t('room.cabs')) + '</label></div>').join('');
  $('#openAdd').innerHTML = OPEN_KINDS.map(k => '<button type="button" class="chip" data-open="' + k + '">' + esc(t('open.' + k)) + '</button>').join('');
  const walls = (r.chain || []).map(w => '<option value="' + w.id + '">' + w.id + '</option>').join('');
  $('#openList').innerHTML = (r.openings || []).map(op => '<div class="wallrow" data-oid="' + op.id + '"><b>' + esc(t('open.' + op.kind)) + '</b><label>' + esc(t('room.onWall')) + '<select data-ow="' + op.id + '">' + walls.replace('value="' + op.wall + '"', 'value="' + op.wall + '" selected') + '</select></label><label>' + esc(t('prop.pos')) + '<input data-op="' + op.id + '" type="number" step="10" value="' + op.p + '"></label><button type="button" class="btn danger" data-odel="' + op.id + '">×</button></div><div class="grid3"><label>' + esc(t('room.ow')) + '<input data-oww="' + op.id + '" type="number" step="10" value="' + op.w + '"></label><label>' + esc(t('room.oh')) + '<input data-oh="' + op.id + '" type="number" step="10" value="' + (op.h || 0) + '"></label><label>' + esc(t('room.sill')) + '<input data-os="' + op.id + '" type="number" step="10" value="' + (op.sill || 0) + '"' + (op.kind === 'window' ? '' : ' disabled') + '></label></div>').join('') || '<p class="muted">' + esc(t('room.noOpen')) + '</p>';
}
const num = (el, min, max) => Math.max(min, Math.min(max, Math.round(+el.value || min)));
$('#roomForm').onchange = e => commit(() => {
  roomGeom(st);
  const r = st.room; r.H = num($('#rH'), 2200, 3500);
  if ((r.shape || 'rect') === 'rect') {
    const W = num($('#rW'), 1500, 12000), D = num($('#rD'), 1500, 12000);
    r.chain.forEach(w => { if (w.id === 'A' || w.id === 'F') w.len = W; if (w.id === 'B' || w.id === 'C') w.len = D; });
    r.W = W; r.D = D;
    delete r._geom;
  }
  ['A', 'B', 'C'].forEach(k => { const w = st.room.chain.find(x => x.id === k); if (w) w.cabs = $('#w' + k).checked; r.walls[k] = $('#w' + k).checked; });
  r.island.on = $('#isOn').checked; r.island.len = num($('#isLen'), 600, 4000); r.island.z = num($('#isZ'), 1000, Math.max(1000, r.D)); r.island.x = num($('#isX'), 0, Math.max(600, r.W - 600));
  st.s.plinth = num($('#sPl'), 60, 200); st.s.wallTop = num($('#sTop'), 1900, Math.min(2600, r.H)); st.s.worktopT = num($('#sWt'), 12, 60);
  delete r._geom;
});
$('#shapes').onclick = e => { const b = e.target.closest('[data-shape]'); if (!b) return; commit(() => { applyShape(st, b.dataset.shape); }); setView('plan'); };
$('#addWall').onclick = () => commit(() => addWall(st));
$('#wallList').onchange = e => {
  const len = e.target.closest('[data-len]'), ang = e.target.closest('[data-ang]'), cabs = e.target.closest('[data-cabs]');
  commit(() => {
    if (len) setWallLen(st, len.dataset.len, +len.value);
    if (ang) setWallAngle(st, ang.dataset.ang, +ang.value);
    if (cabs) { const w = st.room.chain.find(x => x.id === cabs.dataset.cabs); if (w) w.cabs = cabs.checked; delete st.room._geom; }
  });
};
function freshOpening(kind, wall) {
  const base = { id: 'o' + Math.random().toString(36).slice(2, 7), wall, kind, p: 200, w: kind === 'door' ? 900 : kind === 'window' ? 1200 : kind === 'radiator' ? 1000 : 400, h: kind === 'window' ? 1200 : kind === 'radiator' ? 500 : kind === 'pillar' ? 2600 : 2100, sill: kind === 'window' ? 900 : 0, d: kind === 'pillar' || kind === 'chimney' ? 400 : 150 };
  return base;
}
$('#openAdd').onclick = e => { const b = e.target.closest('[data-open]'); if (!b) return; commit(() => { roomGeom(st); const wall = (st.room.chain.find(w => w.cabs) || st.room.chain[0]).id; st.room.openings.push(freshOpening(b.dataset.open, wall)); }); };
$('#openList').onchange = e => commit(() => {
  const t = e.target;
  const id = t.dataset.ow || t.dataset.op || t.dataset.oww || t.dataset.oh || t.dataset.os;
  const op = st.room.openings.find(o => o.id === id); if (!op) return;
  if (t.dataset.ow) op.wall = t.value;
  if (t.dataset.op) op.p = Math.max(0, Math.round(+t.value || 0));
  if (t.dataset.oww) op.w = Math.max(100, Math.round(+t.value || 100));
  if (t.dataset.oh) op.h = Math.max(100, Math.round(+t.value || 100));
  if (t.dataset.os) op.sill = Math.max(0, Math.round(+t.value || 0));
});
$('#openList').onclick = e => { const b = e.target.closest('[data-odel]'); if (!b) return; commit(() => { st.room.openings = st.room.openings.filter(o => o.id !== b.dataset.odel); }); };
function renderStarters() {
  $('#starters').innerHTML = Object.keys(STARTERS).map(k => '<button class="starter" data-st="' + k + '"><span class="si si-' + k + '"></span>' + esc(t('starter.' + k)) + '</button>').join('');
}
renderStarters();
$('#starters').onclick = e => { const b = e.target.closest('[data-st]'); if (!b) return; commit(() => { st = starter(b.dataset.st); sel = null; }); scene3d?.view('3d'); toast(t('toast.starter')); };

function renderFinish() {
  const sw = (id, obj, val, colorFn, key, prefix) => { $(id).innerHTML = Object.entries(obj).map(([k, v]) => '<button class="sw' + (k === val ? ' on' : '') + '" data-k="' + key + '" data-v="' + k + '" title="' + esc(t(prefix + k)) + '"><i style="background:' + colorFn(v) + '"></i><span>' + esc(t(prefix + k)) + '</span></button>').join(''); };
  sw('#swFront', FRONT_COLORS, st.s.front, v => v.wood ? 'linear-gradient(90deg,' + v.color + ',#00000022,' + v.color + ')' : v.color, 'front', 'color.');
  sw('#swTop', WORKTOPS, st.s.worktop, v => v.tex === 'marble' ? 'linear-gradient(135deg,#f3f1ed 40%,#a9a59f 45%,#f3f1ed 52%)' : v.tex === 'terrazzo' ? 'radial-gradient(circle at 30% 30%,#c46f4f 6%,transparent 7%),radial-gradient(circle at 70% 60%,#6b8f7a 6%,transparent 7%),' + v.color : v.color, 'worktop', 'top.');
  sw('#swWall', WALL_COLORS, st.s.wall, v => v, 'wall', 'wall.');
  fillSelect($('#fStyle'), FRONT_STYLES, st.s.style, 'style.'); fillSelect($('#fHandle'), HANDLES, st.s.handle, 'handle.'); fillSelect($('#fFloor'), FLOORS, st.s.floor, 'floor.');
}
$('#finish').onclick = e => { const b = e.target.closest('.sw'); if (b) commit(() => { st.s[b.dataset.k] = b.dataset.v; }); };
$('#fStyle').onchange = e => commit(() => st.s.style = e.target.value);
$('#fHandle').onchange = e => commit(() => st.s.handle = e.target.value);
$('#fFloor').onchange = e => commit(() => st.s.floor = e.target.value);

// ---------- stuklijst ----------
function partsList() {
  const groups = new Map();
  for (const it of st.items) { if (!activeRuns(st).includes(it.r)) continue; const d = dims(it, st.s); const F = FAMILIES[it.f]; const key = it.f + '|' + it.w + '|' + (it.hinge || '') + (F.layer === 'wall' ? '|' + d.y : '');
    if (!groups.has(key)) groups.set(key, { code: F.short + '-' + it.w / 10 + (it.hinge === 'R' ? 'R' : ''), name: t('fam.' + it.f), size: it.w + ' × ' + d.h + ' × ' + d.d + (F.layer === 'wall' ? ' @ ' + Math.round(d.y) : ''), n: 0, runs: new Set() });
    const g = groups.get(key); g.n++; g.runs.add(it.r); }
  const rows = [...groups.values()].sort((a, b) => a.code.localeCompare(b.code));
  const hobs = new Map();
  for (const it of st.items) {
    if (!activeRuns(st).includes(it.r)) continue;
    const h = hobSpec(it); if (!h) continue;
    const key = h.kind + '|' + h.w;
    if (!hobs.has(key)) hobs.set(key, { code: (h.kind === 'gas' ? 'KG' : 'KI') + '-' + h.w / 10, name: t(h.kind === 'gas' ? 'part.hobGas' : 'part.hobInd', { w: h.w }), size: h.w + ' mm', n: 0, runs: new Set() });
    const g = hobs.get(key); g.n++; g.runs.add(it.r);
  }
  const wt = worktops(st).map(w => ({ code: 'WB', name: t('part.worktop', { mat: t('top.' + st.s.worktop).toLowerCase(), run: t('run.' + w.r).toLowerCase() }), size: Math.round(w.len) + ' × ' + w.depth + ' × ' + st.s.worktopT, n: 1, runs: new Set([w.r]) }));
  const plinth = st.items.filter(i => FAMILIES[i.f].layer !== 'wall' && activeRuns(st).includes(i.r)).reduce((a, i) => a + i.w, 0);
  const extra = plinth ? [{ code: 'PL', name: t('part.plinth'), size: t('part.plinthSize', { n: plinth, h: st.s.plinth }), n: 1, runs: new Set() }] : [];
  return [...rows, ...hobs.values(), ...wt, ...extra];
}
function renderSummary() {
  const rows = partsList();
  $('#parts').innerHTML = '<table><thead><tr><th>' + esc(t('sum.code')) + '</th><th>' + esc(t('sum.desc')) + '</th><th>' + esc(t('sum.size')) + '</th><th>' + esc(t('sum.qty')) + '</th></tr></thead><tbody>' +
    rows.map(r => '<tr><td>' + r.code + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.size) + '</td><td>' + r.n + '</td></tr>').join('') + '</tbody></table>';
  const s = st.s;
  $('#specs').innerHTML = [[t('sum.fronts'), t('color.' + s.front) + ', ' + t('style.' + s.style).toLowerCase()], [t('sum.handle'), t('handle.' + s.handle)], [t('sum.worktop'), t('top.' + s.worktop) + ', ' + s.worktopT + ' mm'], [t('sum.workH'), (s.plinth + 720 + s.worktopT) + ' mm'], [t('sum.topLine'), s.wallTop + ' mm'], [t('sum.room'), st.room.W + ' × ' + st.room.D + ' × ' + st.room.H + ' mm']]
    .map(([a, b]) => '<div><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('');
}

function renderIssues() {
  const list = issues(st); const el = $('#issues');
  el.hidden = !list.length;
  el.innerHTML = list.length ? '<b>' + esc(t(list.length === 1 ? 'issues.one' : 'issues.other', { n: list.length })) + '</b> ' + list.slice(0, 3).map(i => '<button data-u="' + i.u + '">' + esc(t(i.k)) + '</button>').join('') : '';
  return list.map(i => i.u);
}
$('#issues').onclick = e => { const b = e.target.closest('[data-u]'); if (b) { sel = b.dataset.u; render(true); } };

function renderPlan(bad) {
  $('#plan').innerHTML = planSVG(st, sel, bad);
}
// slepen: rangschikken, wisselen, van wand halen
let gesture = null, pointer = { x: 0, y: 0 };
addEventListener('pointermove', e => { pointer = { x: e.clientX, y: e.clientY }; }, true);
function overTrash() {
  const el = $('#trash'); if (!el || el.hidden) return false;
  const r = el.getBoundingClientRect();
  return pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom;
}
function paintDrag() {
  const bad = renderIssues();
  renderPlan(bad);
  if (scene3d) scene3d.rebuild(st, sel, bad);
  const el = $('#trash');
  if (el) { el.hidden = !gesture; el.classList.toggle('on', st.drop?.kind === 'remove'); }
}
function startGesture(it) {
  if (!it || gesture) return;
  delete st.drop;
  st.items.forEach(i => delete i._hide);
  gesture = { it, snap: JSON.stringify(st), meta: beginDrag(st, it) };
  paintDrag();
}
let lastDragKey = '';
function liveGesture(target) {
  if (!gesture) return;
  st.drop = previewPlace(st, gesture.it, gesture.meta, target);
  const key = st.items.map(i => i.u + i.r + i.p + (i.lift ?? '') + (i._hide ? 1 : 0)).join('|') + (st.drop?.kind || '');
  if (key === lastDragKey) return;
  lastDragKey = key;
  paintDrag();
}
function endGesture() {
  if (!gesture) return;
  if (st.drop?.kind === 'remove') {
    const u = gesture.it.u;
    st.items = st.items.filter(i => i.u !== u);
    if (sel === u) sel = null;
  }
  st.items.forEach(i => delete i._hide);
  delete st.drop;
  if (gesture.snap !== JSON.stringify(st)) { undo.push(gesture.snap); redo.length = 0; }
  gesture = null; lastDragKey = '';
  const el = $('#trash'); if (el) { el.hidden = true; el.classList.remove('on'); }
  afterChange();
}
(() => {
  const host = $('#plan'); let wallDrag = null;
  const toMM = ev => { const svg = host.querySelector('svg'); if (!svg) return [0, 0]; const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  host.addEventListener('pointerdown', ev => {
    if (ev.button > 0) return;
    const g = ev.target.closest('[data-u]');
    const wall = !g && ev.target.closest('[data-wall]');
    if (g) {
      sel = g.dataset.u;
      host.setPointerCapture(ev.pointerId);
      startGesture(cur());
      return;
    }
    sel = null;
    if (wall) { const id = wall.dataset.wall; const R = runGeom(st, id); const p = toMM(ev); wallDrag = { wall: id, R, s: p[0] * R.dir[0] + p[1] * R.dir[1], len0: R.len, moved: false, snap: JSON.stringify(st) }; host.setPointerCapture(ev.pointerId); }
    render(true);
  });
  host.addEventListener('pointermove', ev => {
    pointer = { x: ev.clientX, y: ev.clientY };
    if (wallDrag) { const p = toMM(ev); const along = p[0] * wallDrag.R.dir[0] + p[1] * wallDrag.R.dir[1]; setWallLen(st, wallDrag.wall, wallDrag.len0 + along - wallDrag.s); wallDrag.moved = true; renderPlan(renderIssues()); return; }
    if (!gesture) return;
    const p = toMM(ev);
    liveGesture(overTrash() ? { remove: true } : interpretPoint(st, gesture.it, p[0], p[1], null));
  });
  const end = () => { if (wallDrag?.moved) { undo.push(wallDrag.snap); redo.length = 0; afterChange(); } wallDrag = null; endGesture(); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
})();

// ---------- stappen en views ----------
function setStep(n) { $$('.step').forEach(b => b.classList.toggle('on', b.dataset.step === n)); $$('.pane').forEach(p => p.hidden = p.dataset.pane !== n); if (n === '4') renderSummary(); }
$('#steps').onclick = e => { const b = e.target.closest('.step'); if (b) setStep(b.dataset.step); };
$$('[data-next]').forEach(b => b.onclick = () => setStep(b.dataset.next));
function setView(v) { view = v; $$('.vbtn').forEach(b => b.classList.toggle('on', b.dataset.view === v)); $('#plan').hidden = v !== 'plan'; $('#stage').classList.toggle('hidden3d', v === 'plan'); if (v !== 'plan' && scene3d) scene3d.view(v); }
$('#views').onclick = e => { const b = e.target.closest('.vbtn'); if (b) { if (!scene3d && b.dataset.view !== 'plan') return toast(t('toast.no3d')); setView(b.dataset.view); } };
$('#dimsT').onchange = e => scene3d?.setDims(e.target.checked);

function render(rebuild3d = true) {
  renderRoom(); renderCatalog(); renderProps(); renderFinish();
  const bad = renderIssues(); renderPlan(bad);
  if (scene3d && rebuild3d) scene3d.rebuild(st, sel, bad);
  $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length;
  $('#count').textContent = t(st.items.length === 1 ? 'count.one' : 'count.other', { n: st.items.length });
  renderStarters();
  if (!$('[data-pane="4"]').hidden) renderSummary();
}

// ---------- opslaan / delen ----------
$('#saveBtn').onclick = () => { const name = prompt(t('save.prompt'), t('save.default') + new Date().toLocaleDateString(locale())); if (!name) return; const all = JSON.parse(localStorage.getItem(LS + '-saved') || '{}'); all[name] = { at: Date.now(), st }; localStorage.setItem(LS + '-saved', JSON.stringify(all)); toast(t('toast.saved', { name })); };
function fillLoadList() {
  const all = JSON.parse(localStorage.getItem(LS + '-saved') || '{}'); const names = Object.keys(all);
  $('#loadList').innerHTML = names.length ? names.map(n => '<li><button class="btn ghost" data-n="' + esc(n) + '">' + esc(n) + '<small>' + new Date(all[n].at).toLocaleString(locale()) + '</small></button><button class="btn danger" data-del="' + esc(n) + '">×</button></li>').join('') : '<li class="muted">' + esc(t('load.empty')) + '</li>';
}
$('#loadBtn').onclick = () => { fillLoadList(); $('#loadDlg').showModal(); };
$('#loadList').onclick = e => {
  const all = JSON.parse(localStorage.getItem(LS + '-saved') || '{}');
  const b = e.target.closest('[data-n]'), d = e.target.closest('[data-del]');
  if (b) { commit(() => { st = clone(all[b.dataset.n].st); sel = null; }); $('#loadDlg').close(); toast(t('toast.loaded')); }
  if (d) { delete all[d.dataset.del]; localStorage.setItem(LS + '-saved', JSON.stringify(all)); $('#loadBtn').click(); }
};
$('#shareBtn').onclick = async () => {
  const url = location.origin + location.pathname + '?lang=' + getLang() + '#d=' + encode(st);
  try { await navigator.clipboard.writeText(url); toast(t('toast.shared')); }
  catch { prompt(t('save.copyPrompt'), url); }
};
$('#newBtn').onclick = () => commit(() => { st = starter('leeg'); sel = null; });

// ---------- PDF / montageblad ----------
$('#pdfBtn').onclick = () => {
  const img = scene3d ? scene3d.snapshot() : '';
  const runs = activeRuns(st).filter(r => st.items.some(i => i.r === r));
  renderSummary();
  const date = new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  const head = title => '<header class="ph"><div><b>BlinckyBill</b> Keukens</div><div>' + esc(title) + '</div><div>' + esc(date) + '</div></header>';
  const foot = '<footer class="pf">' + esc(t('pdf.foot')) + '</footer>';
  $('#print').innerHTML =
    '<section class="pg">' + head(t('pdf.design')) + (img ? '<img class="pimg" src="' + img + '">' : '') + '<div class="pspecs">' + $('#specs').innerHTML + '</div>' + foot + '</section>' +
    '<section class="pg">' + head(t('pdf.plan')) + planSVG(st, null, []) + foot + '</section>' +
    runs.map(r => '<section class="pg">' + head(t('pdf.sheet', { run: t('run.' + r) })) + elevationSVG(st, r) + foot + '</section>').join('') +
    '<section class="pg">' + head(t('pdf.parts')) + $('#parts').innerHTML + foot + '</section>';
  setTimeout(() => print(), 300);
};

// ---------- start ----------
let scene3d = null, xr = null, xrKind = 'both';
function updateXrLabel() {
  const span = $('#xrBtn span');
  if (span) span.textContent = t(xrKind === 'ar' ? 'xr.ar' : xrKind === 'vr' ? 'xr.vr' : 'xr.both');
}
let langPickAt = 0;
function pickLang(code) {
  const now = Date.now();
  if (now - langPickAt < 350) return;
  langPickAt = now;
  setLang(code, { updateUrl: true });
}
document.querySelectorAll('#langSwitch [data-lang]').forEach(btn => {
  btn.addEventListener('pointerup', e => { if (e.button > 0) return; pickLang(btn.dataset.lang); });
  btn.addEventListener('click', () => pickLang(btn.dataset.lang));
});
onLang(() => {
  render(!!scene3d);
  updateXrLabel();
  if ($('#loadDlg').open) fillLoadList();
});
function load() {
  const m = location.hash.match(/#d=([\w-]+)/);
  if (m) { try { st = decode(m[1]); history.replaceState(null, '', location.pathname + location.search); toast(t('toast.opened')); return; } catch { toast(t('toast.badLink')); } }
  try { const s = JSON.parse(localStorage.getItem(LS)); if (s && s.v === 1) { st = s; return; } } catch {}
  st = starter('L');
}
load();
(async () => {
  try {
    const { createScene } = await import('./scene.js?v=8');
    scene3d = createScene($('#stage'));
  } catch (e) { console.warn('3D niet beschikbaar', e); scene3d = null; }
  if (!scene3d) { $('#no3d').hidden = false; setView('plan'); render(false); return; }
  scene3d.hooks.onSelect = u => { sel = u; if (!gesture) render(true); };
  scene3d.hooks.onDrag = (u, target) => { const it = st.items.find(i => i.u === u); if (!it) return; if (!gesture) startGesture(it); liveGesture(overTrash() ? { remove: true } : target); };
  scene3d.hooks.onDragEnd = () => endGesture();
  render(true);
  try {
    const { setupXR, xrSupport, scanRoom } = await import('./xr.js?v=8');
    xr = setupXR(scene3d, () => st, toast);
    const sup = await xrSupport();
    const b = $('#xrBtn'); b.hidden = false;
    xrKind = sup.ar ? 'ar' : sup.vr ? 'vr' : 'both';
    updateXrLabel();
    b.onclick = () => (sup.ar || sup.vr) ? xr.start() : $('#xrDlg').showModal();
    const scanBtn = $('#scanBtn');
    if (scanBtn) {
      scanBtn.hidden = !sup.ar;
      scanBtn.onclick = async () => {
        const msg = $('#scanMsg'); msg.hidden = false; msg.textContent = t('scan.hint');
        const res = await scanRoom(scene3d);
        if (!res || res.error) { msg.textContent = t(res && res.error === 'no-planes' ? 'scan.none' : 'scan.fail'); return; }
        commit(() => { st.room.shape = res.room.shape || 'poly'; st.room.H = res.room.H; st.room.chain = res.room.chain; st.room.openings = res.room.openings || []; delete st.room._geom; });
        setStep('1'); setView('plan'); msg.textContent = t('scan.ok');
      };
    }
  } catch (e) { console.warn('XR niet beschikbaar', e); }
})();
render(false);
updateXrLabel();
