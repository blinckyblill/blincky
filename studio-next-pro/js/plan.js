import { FAMILIES, dims, frontsFor, hobSpec, hobBurners } from './catalog.js?v=8';
import { runGeom, activeRuns, worktops, roomGeom } from './model.js?v=8';
import { t } from './i18n.js?v=8';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function dimLine(x1, y1, x2, y2, label, off, vertical) {
  // maatlijn met pijltjes; off verschuift loodrecht
  const ox = vertical ? off : 0, oy = vertical ? 0 : off;
  const a = [x1 + ox, y1 + oy], b = [x2 + ox, y2 + oy];
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const t = 'stroke="#7a5b2a" stroke-width="6"';
  return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" ' + t + '/>' +
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + a[0] + '" y2="' + a[1] + '" stroke="#b9a37f" stroke-width="3"/>' +
    '<line x1="' + x2 + '" y1="' + y2 + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#b9a37f" stroke-width="3"/>' +
    [a, b].map(p => '<line x1="' + (p[0] - 22) + '" y1="' + (p[1] + 22) + '" x2="' + (p[0] + 22) + '" y2="' + (p[1] - 22) + '" ' + t + '/>').join('') +
    '<text x="' + mx + '" y="' + my + '" ' + (vertical ? 'transform="rotate(-90 ' + mx + ' ' + my + ')" ' : '') + 'dy="-18" text-anchor="middle" class="dt">' + label + '</text>';
}

export function planSVG(st, sel, bad = [], forPrint = false) {
  const { W, D } = st.room; const pad = 650; const s = st.s;
  let o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (-pad) + ' ' + (-pad) + ' ' + (W + 2 * pad) + ' ' + (D + 2 * pad) + '" class="plansvg">';
  o += '<style>.dt{font:600 90px Inter,system-ui,sans-serif;fill:#5e4520}.lb{font:600 70px Inter,system-ui,sans-serif;fill:#333}.rl{font:700 80px Inter,system-ui,sans-serif;fill:#9a8a70;letter-spacing:4px}</style>';
  const geom = roomGeom(st);
  const poly = geom.map(w => w.a[0] + ',' + w.a[1]).join(' ');
  o += '<polygon points="' + poly + '" fill="#faf8f4"/>';
  for (const w of geom) {
    const col = w.cabs ? '#3b3a38' : '#cfcac2';
    o += '<line data-wall="' + w.id + '" x1="' + w.a[0] + '" y1="' + w.a[1] + '" x2="' + w.b[0] + '" y2="' + w.b[1] + '" stroke="' + col + '" stroke-width="70" stroke-linecap="square"/>';
    const mx = (w.a[0] + w.b[0]) / 2, my = (w.a[1] + w.b[1]) / 2;
    const ox = -w.n[0] * 220, oy = -w.n[1] * 220;
    o += '<text data-wall="' + w.id + '" x="' + (mx + ox) + '" y="' + (my + oy) + '" text-anchor="middle" class="dt">' + w.id + ' ' + Math.round(w.len) + '</text>';
  }
  for (const op of st.room.openings || []) {
    const R = runGeom(st, op.wall); if (!R) continue;
    const x1 = R.o[0] + R.dir[0] * op.p, y1 = R.o[1] + R.dir[1] * op.p;
    const x2 = x1 + R.dir[0] * op.w, y2 = y1 + R.dir[1] * op.w;
    const col = op.kind === 'window' ? '#7eb6d6' : op.kind === 'door' ? '#c9843a' : '#888';
    o += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="36"/>';
    const px = (x1 + x2) / 2 + R.n[0] * (op.d || 200) / 2, py = (y1 + y2) / 2 + R.n[1] * (op.d || 200) / 2;
    if (op.kind !== 'door' && op.kind !== 'window') o += '<circle cx="' + px + '" cy="' + py + '" r="80" fill="' + col + '"/>';
  }
  // werkbladen
  for (const seg of worktops(st)) {
    const R = runGeom(st, seg.r); const back = seg.r === 'I' ? -330 : 0;
    const p1 = [R.o[0] + R.dir[0] * seg.a + R.n[0] * back, R.o[1] + R.dir[1] * seg.a + R.n[1] * back];
    const p2 = [R.o[0] + R.dir[0] * seg.b + R.n[0] * (back + seg.depth), R.o[1] + R.dir[1] * seg.b + R.n[1] * (back + seg.depth)];
    o += '<rect x="' + Math.min(p1[0], p2[0]) + '" y="' + Math.min(p1[1], p2[1]) + '" width="' + Math.abs(p2[0] - p1[0]) + '" height="' + Math.abs(p2[1] - p1[1]) + '" fill="#e8dcc6" stroke="#b49a70" stroke-width="8"/>';
  }
  const order = st.items.slice().sort((a, b) => (FAMILIES[a.f].layer === 'wall') - (FAMILIES[b.f].layer === 'wall'));
  for (const it of order) {
    if (it._hide || !activeRuns(st).includes(it.r)) continue;
    const F = FAMILIES[it.f]; const R = runGeom(st, it.r); const d = dims(it, s).d;
    const p1 = [R.o[0] + R.dir[0] * it.p, R.o[1] + R.dir[1] * it.p];
    const p2 = [p1[0] + R.dir[0] * it.w + R.n[0] * d, p1[1] + R.dir[1] * it.w + R.n[1] * d];
    const x = Math.min(p1[0], p2[0]), y = Math.min(p1[1], p2[1]), w = Math.abs(p2[0] - p1[0]), h = Math.abs(p2[1] - p1[1]);
    const isW = F.layer === 'wall'; const isSel = it.u === sel, isBad = bad.includes(it.u);
    const fill = isW ? 'none' : F.layer === 'tall' ? '#d8d2c8' : '#ffffff';
    const swapping = st.drop?.kind === 'swap' && st.drop.u === it.u;
    const stroke = isBad ? '#d0402b' : (isSel || swapping) ? '#c98b2b' : isW ? '#8a8378' : '#4a4743';
    o += '<g data-u="' + it.u + '" class="pi' + (isW ? ' pw' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" fill-opacity="' + (isW ? 0 : 1) + '" stroke="' + stroke + '" stroke-width="' + (isSel || isBad ? 22 : 10) + '"' + (isW ? ' stroke-dasharray="40 25"' : '') + '/>';
    // voorkant markering
    const f1 = [p1[0] + R.n[0] * d, p1[1] + R.n[1] * d], f2 = [f1[0] + R.dir[0] * it.w, f1[1] + R.dir[1] * it.w];
    if (!isW) o += '<line x1="' + f1[0] + '" y1="' + f1[1] + '" x2="' + f2[0] + '" y2="' + f2[1] + '" stroke="' + stroke + '" stroke-width="24"/>';
    if (F.fixtures?.includes('sink')) o += '<rect x="' + (x + w / 2 - Math.min(w - 160, 760) / 2 * (R.dir[0] ? 1 : 0.6)) + '" y="' + (y + h / 2 - 220 * (R.dir[0] ? 1 : 1.6)) + '" width="' + (R.dir[0] ? Math.min(w - 160, 760) : 440) + '" height="' + (R.dir[0] ? 440 : Math.min(h - 160, 760)) + '" rx="40" fill="#cfd3d6" stroke="#8d9093" stroke-width="8"/>';
    const hob = hobSpec(it);
    if (hob) {
      const alongX = Math.abs(R.dir[0]) >= Math.abs(R.dir[1]);
      const plateW = alongX ? hob.w : Math.min(w, 520);
      const plateH = alongX ? Math.min(h, 520) : hob.w;
      const px = alongX ? x + (w - hob.w) / 2 : x + (w - plateW) / 2;
      const py = alongX ? y + (h - plateH) / 2 : y + (h - hob.w) / 2;
      o += '<rect x="' + px + '" y="' + py + '" width="' + plateW + '" height="' + plateH + '" rx="18" fill="#16181a" stroke="#3a3a3a" stroke-width="6"/>';
      for (const b of hobBurners(hob.w)) {
        const cx = px + b.x * plateW, cy = py + b.z * plateH, rad = b.r * Math.min(plateW, plateH);
        o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '" fill="none" stroke="' + (hob.kind === 'gas' ? '#c8a35a' : '#9aa0a6') + '" stroke-width="8"/>';
        if (hob.kind === 'gas') {
          o += '<line x1="' + (cx - rad * 1.45) + '" y1="' + cy + '" x2="' + (cx + rad * 1.45) + '" y2="' + cy + '" stroke="#6a6e72" stroke-width="7"/>';
          o += '<line x1="' + cx + '" y1="' + (cy - rad * 1.45) + '" x2="' + cx + '" y2="' + (cy + rad * 1.45) + '" stroke="#6a6e72" stroke-width="7"/>';
        }
      }
    }
    if (F.layout === 'corner-base' && it.interior !== 'shelf') o += '<circle cx="' + (x + w * 0.35) + '" cy="' + (y + h * 0.45) + '" r="' + Math.min(w, h) * 0.22 + '" fill="none" stroke="#8a8378" stroke-width="8"/>';
    if (F.layout === 'wine') [0.3, 0.5, 0.7].forEach(k => { o += '<circle cx="' + (x + w / 2) + '" cy="' + (y + h * k) + '" r="' + Math.min(w, h) * 0.12 + '" fill="none" stroke="#6d665c" stroke-width="6"/>'; });
    if (F.layout === 'waste') [-1, 1].forEach(s => { o += '<circle cx="' + (x + w / 2 + s * w * 0.18) + '" cy="' + (y + h / 2) + '" r="' + Math.min(w, h) * 0.16 + '" fill="#d5d8da" stroke="#8d9093" stroke-width="6"/>'; });
    if (F.layout === 'washer') o += '<circle cx="' + (x + w / 2) + '" cy="' + (y + h / 2) + '" r="' + Math.min(w, h) * 0.28 + '" fill="none" stroke="#333" stroke-width="8"/>';
    if (F.layout === 'glass' || F.layout === 'tall-glass') o += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + (y + h) + '" stroke="#9bb" stroke-width="6"/>';
    if (F.fixtures?.includes('chimney')) o += '<rect x="' + (x + w * 0.3) + '" y="' + (y + h * 0.25) + '" width="' + w * 0.4 + '" height="' + h * 0.5 + '" fill="#c9cbcd" stroke="#666" stroke-width="6"/>';
    if (!isW && w > 220 && h > 220) o += '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 25) + '" text-anchor="middle" class="lb">' + F.short + ' ' + Math.round(it.w / 10) + '</text>';
    o += '</g>';
  }
  if (st.drop && st.drop.kind === 'insert' && st.drop.run) {
    const R = runGeom(st, st.drop.run);
    const p = st.drop.at || 0;
    const a = [R.o[0] + R.dir[0] * p, R.o[1] + R.dir[1] * p];
    const b = [a[0] + R.n[0] * 680, a[1] + R.n[1] * 680];
    o += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#e3b864" stroke-width="26"/>';
  }
  // maatketens per wand
  for (const r of activeRuns(st)) {
    const R = runGeom(st, r); const its = st.items.filter(i => i.r === r && FAMILIES[i.f].layer !== 'wall').sort((a, b) => a.p - b.p);
    const pts = [0]; its.forEach(i => pts.push(i.p, i.p + i.w)); pts.push(R.len);
    const uniq = [...new Set(pts.map(p => Math.round(p)))].sort((a, b) => a - b);
    for (let k = 0; k < uniq.length - 1; k++) {
      const a = uniq[k], b = uniq[k + 1]; if (b - a < 5) continue;
      if (r === 'A') o += dimLine(a, -100, b, -100, Math.round(b - a), -180, false);
      if (r === 'B') o += dimLine(-100, a, -100, b, Math.round(b - a), -180, true);
      if (r === 'C') o += dimLine(W + 100, a, W + 100, b, Math.round(b - a), 180, true);
      if (r === 'I') o += dimLine(R.o[0] + a, R.o[1] + 680, R.o[0] + b, R.o[1] + 680, Math.round(b - a), 140, false);
    }
  }
  o += dimLine(0, -100, W, -100, esc(t('plan.total', { n: W })), -420, false);
  o += dimLine(W + 100, 0, W + 100, D, esc(t('plan.total', { n: D })), 420, true);
  o += '<text x="' + W / 2 + '" y="' + (D + 260) + '" text-anchor="middle" class="rl">' + esc(t('plan.caption')) + '</text>';
  return o + '</svg>';
}

export function elevationSVG(st, r) {
  const s = st.s; const R = runGeom(st, r); const H = st.room.H; const pad = 300;
  const its = st.items.filter(i => i.r === r && !i._hide);
  let o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (-pad) + ' ' + (-pad) + ' ' + (R.len + 2 * pad) + ' ' + (H + 2 * pad + 200) + '" class="elevsvg"><style>.dt{font:600 70px Inter,system-ui,sans-serif;fill:#5e4520}.lb{font:600 56px Inter,system-ui,sans-serif;fill:#333}</style>';
  const Y = y => H - y; // vloer onderaan
  o += '<rect x="0" y="0" width="' + R.len + '" height="' + H + '" fill="#faf8f4" stroke="#ccc" stroke-width="6"/>';
  for (const seg of worktops(st).filter(w => w.r === r)) o += '<rect x="' + seg.a + '" y="' + Y(s.plinth + 720 + s.worktopT) + '" width="' + seg.len + '" height="' + s.worktopT + '" fill="#b49a70"/>';
  for (const it of its) {
    const F = FAMILIES[it.f]; const d = dims(it, s);
    if (F.layer !== 'wall') o += '<rect x="' + (it.p + 20) + '" y="' + Y(s.plinth) + '" width="' + (it.w - 40) + '" height="' + s.plinth + '" fill="#3a3a3a"/>';
    o += '<rect x="' + it.p + '" y="' + Y(d.y + d.h) + '" width="' + it.w + '" height="' + d.h + '" fill="#fff" stroke="#444" stroke-width="6"/>';
    for (const f of frontsFor(it, s)) {
      if (f.kind === 'open' || f.kind === 'shelf') continue;
      const fill = f.kind === 'oven' || f.kind === 'micro' ? '#2a2a2a' : f.kind === 'blind' ? '#eee' : f.kind === 'glass' ? '#d5e4e8' : f.kind === 'washer' || f.kind === 'waste' ? '#eceae4' : '#f4efe6';
      o += '<rect x="' + (it.p + f.x) + '" y="' + Y(d.y + f.y + f.h) + '" width="' + f.w + '" height="' + f.h + '" fill="' + fill + '" stroke="#777" stroke-width="4"/>';
      if (f.kind === 'door' && f.handle !== 'none') { const hingeLeft = f.handle.startsWith('right'); const x0 = it.p + f.x, x1 = x0 + f.w, y0 = Y(d.y + f.y), y1 = Y(d.y + f.y + f.h);
        const hx = hingeLeft ? x0 : x1, ox = hingeLeft ? x1 : x0; o += '<polyline points="' + ox + ',' + y0 + ' ' + hx + ',' + (y0 + y1) / 2 + ' ' + ox + ',' + y1 + '" fill="none" stroke="#bbb" stroke-width="4" stroke-dasharray="20 14"/>'; }
    }
    o += '<text x="' + (it.p + it.w / 2) + '" y="' + (Y(d.y + d.h / 2) + 20) + '" text-anchor="middle" class="lb">' + F.short + (it.w >= 300 ? ' ' + Math.round(it.w / 10) : '') + '</text>';
    if (F.layer === 'wall') o += '<text x="' + (it.p + it.w / 2) + '" y="' + (Y(d.y) + 70) + '" text-anchor="middle" class="lb">' + Math.round(d.y) + '</text>';
    const hob = hobSpec(it);
    if (hob && F.layer === 'base') {
      const x0 = it.p + (it.w - hob.w) / 2;
      const top = s.plinth + 720 + s.worktopT;
      o += '<rect x="' + x0 + '" y="' + (Y(top) - 24) + '" width="' + hob.w + '" height="22" fill="#16181a"/>';
      if (hob.kind === 'gas') hobBurners(hob.w).forEach(b => {
        const cx = x0 + b.x * hob.w;
        o += '<line x1="' + (cx - 36) + '" y1="' + (Y(top) - 24) + '" x2="' + (cx + 36) + '" y2="' + (Y(top) - 2) + '" stroke="#8a8e92" stroke-width="4"/>';
      });
    }
  }
  const pts = new Set([0, R.len]); its.forEach(i => { pts.add(i.p); pts.add(i.p + i.w); });
  const arr = [...pts].map(Math.round).sort((a, b) => a - b);
  for (let k = 0; k < arr.length - 1; k++) if (arr[k + 1] - arr[k] > 5) o += dimLine(arr[k], H + 10, arr[k + 1], H + 10, arr[k + 1] - arr[k], 120, false);
  o += dimLine(R.len, H, R.len, H - (s.plinth + 720 + s.worktopT), s.plinth + 720 + s.worktopT, 150, true);
  o += dimLine(R.len, H, R.len, H - s.wallTop, s.wallTop, 260, true);
  return o + '</svg>';
}
export { esc };
