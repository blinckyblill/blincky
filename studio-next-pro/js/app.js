import { FAMILIES, CATEGORIES, dims, frontsFor, FRONT_COLORS, FRONT_STYLES, HANDLES, WORKTOPS, WALL_COLORS, FLOORS } from './catalog.js';
import { defaultState, starter, STARTERS, RUN_LABELS, activeRuns, runGeom, resolvePos, firstFree, issues, add, worktops, encode, decode } from './model.js';
import { planSVG, elevationSVG, esc } from './plan.js';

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
  else if (sel && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const it = cur(); const step = e.shiftKey ? 100 : 10; commit(() => { const p = resolvePos(st, it, it.p + (e.key === 'ArrowLeft' ? -step : step)); if (p != null) it.p = p; }); }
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
    const fill = fr.kind === 'oven' || fr.kind === 'micro' ? '#222' : fr.kind === 'open' || fr.kind === 'shelf' ? '#e9e3d8' : 'var(--front)';
    o += '<rect x="' + (ox + fr.x) + '" y="' + Y(y0 + fr.y + fr.h) + '" width="' + fr.w + '" height="' + fr.h + '" fill="' + fill + '" stroke="#6d665c" stroke-width="' + vb / 160 + '"/>';
    if (fr.handle === 'top' || fr.handle === 'bottom') { const hy = fr.handle === 'top' ? Y(y0 + fr.y + fr.h - 45) : Y(y0 + fr.y + 45); o += '<rect x="' + (ox + fr.x + fr.w * 0.3) + '" y="' + hy + '" width="' + fr.w * 0.4 + '" height="' + vb / 70 + '" rx="5" fill="#222"/>'; }
    else if (fr.handle && fr.handle !== 'none') { const right = fr.handle.startsWith('right'); const hx = right ? ox + fr.x + fr.w - 50 : ox + fr.x + 40; const top = fr.handle.endsWith('top'); o += '<rect x="' + hx + '" y="' + (top ? Y(y0 + fr.y + fr.h - 50) : Y(y0 + fr.y + 210)) + '" width="' + vb / 70 + '" height="160" rx="5" fill="#222"/>'; }
    if (fr.kind === 'open') [1, 2].forEach(k => { o += '<line x1="' + ox + '" x2="' + (ox + w) + '" y1="' + Y(y0 + d.h * k / 3) + '" y2="' + Y(y0 + d.h * k / 3) + '" stroke="#8a8378" stroke-width="' + vb / 120 + '"/>'; });
  }
  if (F.fixtures?.includes('sink')) o += '<rect x="' + (ox + w / 2 - 15) + '" y="' + (Y(y0 + d.h) - 260) + '" width="30" height="260" fill="#9aa0a5"/><rect x="' + (ox + w / 2 - 15) + '" y="' + (Y(y0 + d.h) - 260) + '" width="150" height="30" fill="#9aa0a5"/>';
  if (F.fixtures?.includes('hob')) o += '<rect x="' + (ox + 30) + '" y="' + (Y(y0 + d.h) - 30) + '" width="' + (w - 60) + '" height="25" fill="#111"/>';
  if (F.fixtures?.includes('hood')) o += '<rect x="' + (ox + 10) + '" y="' + Y(y0 - 0) + '" width="' + (w - 20) + '" height="50" fill="#9aa0a5"/>';
  return o + '</svg>';
}

// ---------- UI opbouw ----------
function fillSelect(el, obj, val, labelFn = v => v) { el.innerHTML = Object.entries(obj).map(([k, v]) => '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + esc(labelFn(v)) + '</option>').join(''); }

function renderCatalog() {
  $('#cats').innerHTML = CATEGORIES.map(c => '<button class="chip' + (c.id === cat ? ' on' : '') + '" data-cat="' + c.id + '">' + c.label + '</button>').join('');
  const q = $('#search').value.trim().toLowerCase();
  const fams = Object.entries(FAMILIES).filter(([k, F]) => q ? F.label.toLowerCase().includes(q) : F.cat === cat);
  $('#catalog').innerHTML = fams.map(([k, F]) => '<button class="card" data-f="' + k + '" title="Toevoegen aan ' + RUN_LABELS[run] + '">' + thumb(k, F.def) +
    '<span class="cn">' + esc(F.label) + '</span><span class="cw">' + F.widths.map(w => w / 10).join(' · ') + ' cm</span><span class="plus">+</span></button>').join('') || '<p class="muted">Niets gevonden.</p>';
  $('#runSel').innerHTML = activeRuns(st).map(r => '<button class="seg' + (r === run ? ' on' : '') + '" data-run="' + r + '">' + RUN_LABELS[r] + '</button>').join('');
}
$('#cats').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; $('#search').value = ''; renderCatalog(); } };
$('#search').oninput = renderCatalog;
$('#runSel').onclick = e => { const b = e.target.closest('[data-run]'); if (b) { run = b.dataset.run; renderCatalog(); } };
$('#catalog').onclick = e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  let it = null; commit(() => { it = add(st, b.dataset.f, run); if (it) sel = it.u; });
  if (!it) { undo.pop(); toast('Geen ruimte meer op de ' + RUN_LABELS[run].toLowerCase() + '. Kies een smallere kast of een andere wand.'); }
  else toast(FAMILIES[it.f].label + ' toegevoegd. Sleep om te verplaatsen.');
};

function renderProps() {
  const it = cur(); const P = $('#props');
  if (!it) { P.innerHTML = '<p class="muted">Klik op een kast in 3D of in de plattegrond om hem aan te passen. Sleep om te verplaatsen; kasten klikken vanzelf tegen elkaar en tegen de wand.</p>'; return; }
  const F = FAMILIES[it.f];
  const hasHinge = /door|sink|fridge|tall|blind/.test(F.layout) && (it.w < 800 || F.layer === 'tall' || F.layout === 'blind');
  P.innerHTML = '<div class="pt">' + thumb(it.f, it.w) + '<div><b>' + esc(F.label) + '</b><small>' + F.short + '-' + it.w / 10 + ' · ' + it.w + ' × ' + dims(it, st.s).h + ' × ' + dims(it, st.s).d + ' mm</small></div></div>' +
    '<label>Breedte<select id="pw">' + F.widths.map(w => '<option value="' + w + '"' + (w === it.w ? ' selected' : '') + '>' + w / 10 + ' cm</option>').join('') + '</select></label>' +
    '<label>Wand<select id="pr">' + activeRuns(st).map(r => '<option value="' + r + '"' + (r === it.r ? ' selected' : '') + '>' + RUN_LABELS[r] + '</option>').join('') + '</select></label>' +
    '<label>Positie vanaf begin wand (mm)<input id="pp" type="number" step="10" value="' + Math.round(it.p) + '"></label>' +
    (hasHinge ? '<label>Draairichting<select id="ph"><option value="L"' + (it.hinge !== 'R' ? ' selected' : '') + '>Scharnier links</option><option value="R"' + (it.hinge === 'R' ? ' selected' : '') + '>Scharnier rechts</option></select></label>' : '') +
    '<div class="row"><button id="pl" class="btn ghost" title="10 mm naar links">◀</button><button id="pd" class="btn ghost">Dupliceren</button><button id="px" class="btn danger">Verwijderen</button><button id="pR" class="btn ghost" title="10 mm naar rechts">▶</button></div>';
  $('#pw').onchange = e => commit(() => { const old = it.w; it.w = +e.target.value; const p = resolvePos(st, it, it.p); if (p == null) { it.w = old; toast('Past niet op deze plek.'); } else it.p = p; });
  $('#pr').onchange = e => commit(() => { const old = [it.r, it.p]; it.r = e.target.value; const p = firstFree(st, it); if (p == null) { [it.r, it.p] = old; toast('Geen ruimte op die wand.'); } else it.p = p; });
  $('#pp').onchange = e => commit(() => { const p = resolvePos(st, it, +e.target.value); if (p != null) it.p = p; else toast('Op die positie staat al iets.'); });
  if ($('#ph')) $('#ph').onchange = e => commit(() => { it.hinge = e.target.value; });
  $('#pl').onclick = () => commit(() => { const p = resolvePos(st, it, it.p - 10); if (p != null) it.p = p; });
  $('#pR').onclick = () => commit(() => { const p = resolvePos(st, it, it.p + 10); if (p != null) it.p = p; });
  $('#pd').onclick = () => { let n; commit(() => { n = add(st, it.f, it.r, it.w, undefined, { hinge: it.hinge }); if (n) sel = n.u; }); if (!n) { undo.pop(); toast('Geen ruimte voor een kopie.'); } };
  $('#px').onclick = removeSel;
}

function renderRoom() {
  const r = st.room;
  $('#rW').value = r.W; $('#rD').value = r.D; $('#rH').value = r.H;
  ['A', 'B', 'C'].forEach(k => $('#w' + k).checked = r.walls[k]);
  $('#isOn').checked = r.island.on; $('#isLen').value = r.island.len; $('#isZ').value = r.island.z; $('#isX').value = r.island.x;
  $('#islandFields').hidden = !r.island.on;
  $('#sPl').value = st.s.plinth; $('#sTop').value = st.s.wallTop; $('#sWt').value = st.s.worktopT;
  $('#workH').textContent = st.s.plinth + 720 + st.s.worktopT;
}
const num = (el, min, max) => Math.max(min, Math.min(max, Math.round(+el.value || min)));
$('#roomForm').onchange = e => commit(() => {
  const r = st.room; r.W = num($('#rW'), 1500, 9000); r.D = num($('#rD'), 1500, 9000); r.H = num($('#rH'), 2200, 3500);
  ['A', 'B', 'C'].forEach(k => r.walls[k] = $('#w' + k).checked);
  r.island.on = $('#isOn').checked; r.island.len = num($('#isLen'), 600, 4000); r.island.z = num($('#isZ'), 1000, r.D); r.island.x = num($('#isX'), 0, r.W - 600);
  st.s.plinth = num($('#sPl'), 60, 200); st.s.wallTop = num($('#sTop'), 1900, Math.min(2600, r.H)); st.s.worktopT = num($('#sWt'), 12, 60);
});
$('#starters').innerHTML = Object.entries(STARTERS).map(([k, v]) => '<button class="starter" data-st="' + k + '"><span class="si si-' + k + '"></span>' + v.label + '</button>').join('');
$('#starters').onclick = e => { const b = e.target.closest('[data-st]'); if (!b) return; commit(() => { st = starter(b.dataset.st); sel = null; }); scene3d?.view('3d'); toast('Startontwerp geplaatst. Pas alles vrij aan.'); };

function renderFinish() {
  const sw = (id, obj, val, colorFn, key) => { $(id).innerHTML = Object.entries(obj).map(([k, v]) => '<button class="sw' + (k === val ? ' on' : '') + '" data-k="' + key + '" data-v="' + k + '" title="' + esc(v.label || v[0] || v) + '"><i style="background:' + colorFn(v) + '"></i><span>' + esc(v.label || v[0] || v) + '</span></button>').join(''); };
  sw('#swFront', FRONT_COLORS, st.s.front, v => v.wood ? 'linear-gradient(90deg,' + v.color + ',#00000022,' + v.color + ')' : v.color, 'front');
  sw('#swTop', WORKTOPS, st.s.worktop, v => v.tex === 'marble' ? 'linear-gradient(135deg,#f3f1ed 40%,#a9a59f 45%,#f3f1ed 52%)' : v.tex === 'terrazzo' ? 'radial-gradient(circle at 30% 30%,#c46f4f 6%,transparent 7%),radial-gradient(circle at 70% 60%,#6b8f7a 6%,transparent 7%),' + v.color : v.color, 'worktop');
  sw('#swWall', WALL_COLORS, st.s.wall, v => v[1], 'wall');
  fillSelect($('#fStyle'), FRONT_STYLES, st.s.style); fillSelect($('#fHandle'), HANDLES, st.s.handle); fillSelect($('#fFloor'), FLOORS, st.s.floor);
}
$('#finish').onclick = e => { const b = e.target.closest('.sw'); if (b) commit(() => { st.s[b.dataset.k] = b.dataset.v; }); };
$('#fStyle').onchange = e => commit(() => st.s.style = e.target.value);
$('#fHandle').onchange = e => commit(() => st.s.handle = e.target.value);
$('#fFloor').onchange = e => commit(() => st.s.floor = e.target.value);

// ---------- stuklijst ----------
function partsList() {
  const groups = new Map();
  for (const it of st.items) { if (!activeRuns(st).includes(it.r)) continue; const d = dims(it, st.s); const key = it.f + '|' + it.w + '|' + (it.hinge || ''); const F = FAMILIES[it.f];
    if (!groups.has(key)) groups.set(key, { code: F.short + '-' + it.w / 10 + (it.hinge === 'R' ? 'R' : ''), name: F.label, size: it.w + ' × ' + d.h + ' × ' + d.d, n: 0, runs: new Set() });
    const g = groups.get(key); g.n++; g.runs.add(it.r); }
  const rows = [...groups.values()].sort((a, b) => a.code.localeCompare(b.code));
  const wt = worktops(st).map(w => ({ code: 'WB', name: 'Werkblad ' + WORKTOPS[st.s.worktop].label.toLowerCase() + ' (' + RUN_LABELS[w.r].toLowerCase() + ')', size: Math.round(w.len) + ' × ' + w.depth + ' × ' + st.s.worktopT, n: 1, runs: new Set([w.r]) }));
  const plinth = st.items.filter(i => FAMILIES[i.f].layer !== 'wall' && activeRuns(st).includes(i.r)).reduce((a, i) => a + i.w, 0);
  const extra = plinth ? [{ code: 'PL', name: 'Plint (zwart)', size: 'totaal ' + plinth + ' mm × ' + st.s.plinth, n: 1, runs: new Set() }] : [];
  return [...rows, ...wt, ...extra];
}
function renderSummary() {
  const rows = partsList();
  $('#parts').innerHTML = '<table><thead><tr><th>Code</th><th>Omschrijving</th><th>B × H × D (mm)</th><th>Aantal</th></tr></thead><tbody>' +
    rows.map(r => '<tr><td>' + r.code + '</td><td>' + esc(r.name) + '</td><td>' + r.size + '</td><td>' + r.n + '</td></tr>').join('') + '</tbody></table>';
  const s = st.s;
  $('#specs').innerHTML = [['Fronten', FRONT_COLORS[s.front].label + ', ' + FRONT_STYLES[s.style].toLowerCase()], ['Greep', HANDLES[s.handle]], ['Werkblad', WORKTOPS[s.worktop].label + ', ' + s.worktopT + ' mm'], ['Werkhoogte', (s.plinth + 720 + s.worktopT) + ' mm'], ['Bovenlijn kasten', s.wallTop + ' mm'], ['Ruimte', st.room.W + ' × ' + st.room.D + ' × ' + st.room.H + ' mm']]
    .map(([a, b]) => '<div><span>' + a + '</span><b>' + esc(b) + '</b></div>').join('');
}

function renderIssues() {
  const list = issues(st); const el = $('#issues');
  el.hidden = !list.length;
  el.innerHTML = list.length ? '<b>' + list.length + ' aandachtspunt' + (list.length > 1 ? 'en' : '') + '</b> ' + list.slice(0, 3).map(i => '<button data-u="' + i.u + '">' + esc(i.t) + '</button>').join('') : '';
  return list.map(i => i.u);
}
$('#issues').onclick = e => { const b = e.target.closest('[data-u]'); if (b) { sel = b.dataset.u; render(true); } };

function renderPlan(bad) {
  $('#plan').innerHTML = planSVG(st, sel, bad);
}
// slepen in plattegrond
(() => {
  const host = $('#plan'); let drag = null;
  const toMM = ev => { const svg = host.querySelector('svg'); const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  host.addEventListener('pointerdown', ev => {
    const g = ev.target.closest('[data-u]'); sel = g ? g.dataset.u : null;
    if (g) { const it = cur(); const R = runGeom(st, it.r); const p = toMM(ev); drag = { it, R, s: p[0] * R.dir[0] + p[1] * R.dir[1], p0: it.p, moved: false, snap: JSON.stringify(st) }; host.setPointerCapture(ev.pointerId); }
    render(true);
  });
  host.addEventListener('pointermove', ev => {
    if (!drag) return; const p = toMM(ev); const want = drag.p0 + (p[0] * drag.R.dir[0] + p[1] * drag.R.dir[1]) - drag.s;
    const q = resolvePos(st, drag.it, want); if (q != null && q !== drag.it.p) { drag.moved = true; drag.it.p = q; renderPlan(renderIssues()); }
  });
  const end = () => { if (drag?.moved) { undo.push(drag.snap); redo.length = 0; afterChange(); } drag = null; };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
})();

// ---------- stappen en views ----------
function setStep(n) { $$('.step').forEach(b => b.classList.toggle('on', b.dataset.step === n)); $$('.pane').forEach(p => p.hidden = p.dataset.pane !== n); if (n === '4') renderSummary(); }
$('#steps').onclick = e => { const b = e.target.closest('.step'); if (b) setStep(b.dataset.step); };
$$('[data-next]').forEach(b => b.onclick = () => setStep(b.dataset.next));
function setView(v) { view = v; $$('.vbtn').forEach(b => b.classList.toggle('on', b.dataset.view === v)); $('#plan').hidden = v !== 'plan'; $('#stage').classList.toggle('hidden3d', v === 'plan'); if (v !== 'plan' && scene3d) scene3d.view(v); }
$('#views').onclick = e => { const b = e.target.closest('.vbtn'); if (b) { if (!scene3d && b.dataset.view !== 'plan') return toast('3D is op dit apparaat niet beschikbaar.'); setView(b.dataset.view); } };
$('#dimsT').onchange = e => scene3d?.setDims(e.target.checked);

function render(rebuild3d = true) {
  renderRoom(); renderCatalog(); renderProps(); renderFinish();
  const bad = renderIssues(); renderPlan(bad);
  if (scene3d && rebuild3d) scene3d.rebuild(st, sel, bad);
  $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length;
  $('#count').textContent = st.items.length + ' onderdelen';
  if (!$('[data-pane="4"]').hidden) renderSummary();
}

// ---------- opslaan / delen ----------
$('#saveBtn').onclick = () => { const name = prompt('Naam van dit ontwerp:', 'Mijn keuken ' + new Date().toLocaleDateString('nl-NL')); if (!name) return; const all = JSON.parse(localStorage.getItem(LS + '-saved') || '{}'); all[name] = { at: Date.now(), st }; localStorage.setItem(LS + '-saved', JSON.stringify(all)); toast('Opgeslagen op dit apparaat als "' + name + '".'); };
$('#loadBtn').onclick = () => {
  const all = JSON.parse(localStorage.getItem(LS + '-saved') || '{}'); const names = Object.keys(all);
  const dlg = $('#loadDlg'); $('#loadList').innerHTML = names.length ? names.map(n => '<li><button class="btn ghost" data-n="' + esc(n) + '">' + esc(n) + '<small>' + new Date(all[n].at).toLocaleString('nl-NL') + '</small></button><button class="btn danger" data-del="' + esc(n) + '">×</button></li>').join('') : '<li class="muted">Nog geen opgeslagen ontwerpen op dit apparaat.</li>';
  dlg.showModal();
};
$('#loadList').onclick = e => {
  const all = JSON.parse(localStorage.getItem(LS + '-saved') || '{}');
  const b = e.target.closest('[data-n]'), d = e.target.closest('[data-del]');
  if (b) { commit(() => { st = clone(all[b.dataset.n].st); sel = null; }); $('#loadDlg').close(); toast('Ontwerp geladen.'); }
  if (d) { delete all[d.dataset.del]; localStorage.setItem(LS + '-saved', JSON.stringify(all)); $('#loadBtn').click(); }
};
$('#shareBtn').onclick = async () => {
  const url = location.origin + location.pathname + '#d=' + encode(st);
  try { await navigator.clipboard.writeText(url); toast('Deellink gekopieerd. Iedereen met de link ziet dit ontwerp.'); }
  catch { prompt('Kopieer deze link:', url); }
};
$('#newBtn').onclick = () => commit(() => { st = starter('leeg'); sel = null; });

// ---------- PDF / montageblad ----------
$('#pdfBtn').onclick = () => {
  const img = scene3d ? scene3d.snapshot() : '';
  const runs = activeRuns(st).filter(r => st.items.some(i => i.r === r));
  const date = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const head = t => '<header class="ph"><div><b>BlinckyBill</b> Keukens</div><div>' + t + '</div><div>' + date + '</div></header>';
  const foot = '<footer class="pf">Indicatief ontwerp. Maten, inbouwapparatuur, ventilatie en aansluitingen worden bij het inmeten gecontroleerd. Prijs op aanvraag.</footer>';
  $('#print').innerHTML =
    '<section class="pg">' + head('Keukenontwerp') + (img ? '<img class="pimg" src="' + img + '">' : '') + '<div class="pspecs">' + $('#specs').innerHTML + '</div>' + foot + '</section>' +
    '<section class="pg">' + head('Plattegrond') + planSVG(st, null, []) + foot + '</section>' +
    runs.map(r => '<section class="pg">' + head('Montageblad · ' + RUN_LABELS[r] + ' (maten vanaf begin wand)') + elevationSVG(st, r) + foot + '</section>').join('') +
    '<section class="pg">' + head('Stuklijst') + $('#parts').innerHTML + foot + '</section>';
  setTimeout(() => print(), 300);
};

// ---------- start ----------
let scene3d = null, xr = null;
function load() {
  const m = location.hash.match(/#d=([\w-]+)/);
  if (m) { try { st = decode(m[1]); history.replaceState(null, '', location.pathname); toast('Gedeeld ontwerp geopend.'); return; } catch { toast('Deze deellink is ongeldig.'); } }
  try { const s = JSON.parse(localStorage.getItem(LS)); if (s && s.v === 1) { st = s; return; } } catch {}
  st = starter('L');
}
load();
(async () => {
  try {
    const { createScene } = await import('./scene.js');
    scene3d = createScene($('#stage'));
  } catch (e) { console.warn('3D niet beschikbaar', e); scene3d = null; }
  if (!scene3d) { $('#no3d').hidden = false; setView('plan'); render(false); return; }
  scene3d.hooks.onSelect = u => { sel = u; render(true); };
  let dragSnap = null;
  scene3d.hooks.onDrag = (u, want) => { const it = st.items.find(i => i.u === u); if (!dragSnap) dragSnap = JSON.stringify(st); const q = resolvePos(st, it, want); if (q != null && q !== it.p) { it.p = q; scene3d.rebuild(st, sel, renderIssues()); renderPlan([]); } };
  scene3d.hooks.onDragEnd = () => { if (dragSnap) { undo.push(dragSnap); redo.length = 0; dragSnap = null; afterChange(); } };
  render(true);
  try {
    const { setupXR, xrSupport } = await import('./xr.js');
    xr = setupXR(scene3d, () => st, toast);
    const sup = await xrSupport();
    const b = $('#xrBtn'); b.hidden = false;
    b.querySelector('span').textContent = sup.ar ? 'Bekijk in AR' : sup.vr ? 'Bekijk in VR' : 'Bekijk in VR/AR';
    b.onclick = () => (sup.ar || sup.vr) ? xr.start() : $('#xrDlg').showModal();
  } catch (e) { console.warn('XR niet beschikbaar', e); }
})();
render(false);
