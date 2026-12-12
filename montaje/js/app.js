import { buildInvoicePdf } from './pdf.js';
import { paymentQrDataUrl } from './qr.js';
import { presentInvoice } from './present.js';
import { createBackend, backendMode } from './drive.js';
import {
  buildImportPlan,
  detectKind,
  fieldLabel,
  fieldsFor,
  parseCsv,
  parseUbl,
  suggestMapping,
} from './import.js';
import {
  addDays,
  calculateInvoice,
  clientIdConfigured,
  diffDays,
  displayStatus,
  formatCents,
  formatDutchDate,
  formatEUR,
  formatIban,
  formatNumber,
  invoiceNumberFromFilename,
  isoToday,
  normalizeKey,
  parseEuro,
  reconcileCounter,
  sequenceOf,
  totalsOf,
  yearOf,
} from './money.js';

const STATUS_LABEL = { concept: 'Concept', sent: 'De încasat', paid: 'Plătită', overdue: 'Restantă' };
const HISTORY_LABEL = {
  created: 'Factură creată',
  updated: 'Factură modificată',
  pdf: 'PDF salvat în Drive',
  email: 'E-mail pregătit',
  share: 'Link distribuit',
  sent: 'Marcată ca trimisă',
  paid: 'Marcată ca plătită',
  imported: 'Importată',
  attachment: 'PDF original atașat',
};

const state = {
  gate: 'boot',
  config: null,
  backend: null,
  user: null,
  deniedEmail: '',
  error: '',
  data: null,
  section: 'dashboard',
  viewId: '',
  editor: null,
  filters: { q: '', status: 'all', sort: 'date', period: 'all', clientId: '', view: 'list' },
  clientQuery: '',
  clientSort: 'name',
  productQuery: '',
  importDraft: null,
  toast: '',
  busy: '',
  menu: false,
  logoData: null,
  logoUrl: '../blinckybill-premium-logo.png',
};

let dirty = false;
let ignoreHash = false;

const DEFAULT_SETTINGS = {
  companyName: 'BlinckyBill',
  addressLine1: 'Galentijnsedam 5',
  addressLine2: '4411DA Rilland',
  country: 'Nederland',
  vatId: 'NL004448778B52',
  kvk: '87621193',
  phone: '0616698106',
  email: 'contactblinckybill@gmail.com',
  iban: 'NL66INGB0709539185',
  bic: '',
  paymentQr: true,
  paymentTermDays: 30,
  nextSequence: 41,
  detailsConfirmed: false,
  logoFileId: '',
};

function field(form, name) {
  return form.querySelector(`[name="${name}"]`);
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function uid() { return crypto.randomUUID(); }
function today() { return isoToday(); }
function termDays() { return Number(state.data && state.data.settings.paymentTermDays) || 30; }

function blankLine(vat) {
  return { id: uid(), description: '', qty: '1', unit: 'Stk', unitPrice: '', vat: vat || '21', productId: '' };
}

function blankEditor() {
  const day = today();
  return {
    id: '',
    number: '',
    sequence: 0,
    status: 'concept',
    priceMode: 'excl',
    defaultVat: '21',
    clientId: '',
    deliveryDate: day,
    invoiceDate: day,
    dueDate: addDays(day, termDays()),
    dueTouched: false,
    deliveryTouched: false,
    notes: '',
    lines: [blankLine('21')],
    duplicateOf: '',
    pdfFileId: '',
    attachmentFileId: '',
    attachmentName: '',
    imported: false,
    history: [],
    createdAt: '',
  };
}

function editorFromInvoice(inv) {
  return {
    id: inv.id,
    number: inv.number,
    sequence: inv.sequence || sequenceOf(inv.number),
    status: inv.status || 'concept',
    priceMode: inv.priceMode || 'excl',
    defaultVat: commonVat(inv.lines || []),
    clientId: inv.clientId || '',
    deliveryDate: inv.deliveryDate || inv.invoiceDate || today(),
    invoiceDate: inv.invoiceDate || today(),
    dueDate: inv.dueDate || addDays(inv.invoiceDate || today(), termDays()),
    dueTouched: true,
    deliveryTouched: true,
    notes: inv.notes || '',
    lines: (inv.lines && inv.lines.length ? inv.lines : [blankLine('21')]).map((line) => ({
      id: line.id || uid(),
      description: line.description || '',
      qty: String(line.qty ?? '1').replace('.', ','),
      unit: line.unit || 'Stk',
      unitPrice: line.unitPrice === 0 || line.unitPrice ? String(line.unitPrice).replace('.', ',') : '',
      vat: line.vat || '21',
      productId: line.productId || '',
    })),
    duplicateOf: '',
    pdfFileId: inv.pdfFileId || '',
    attachmentFileId: inv.attachmentFileId || '',
    attachmentName: inv.attachmentName || '',
    imported: !!inv.imported,
    history: inv.history || [],
    createdAt: inv.createdAt || '',
  };
}

function commonVat(lines) {
  const keys = [...new Set((lines || []).map((line) => line.vat || '21'))];
  return keys.length === 1 ? keys[0] : '21';
}

function stamp(action, detail) {
  return { at: new Date().toISOString(), action, detail: detail || '' };
}

function toast(message) {
  state.toast = message;
  const host = document.getElementById('toast');
  if (host) host.outerHTML = toastHtml();
  else render();
  setTimeout(() => {
    if (state.toast === message) {
      state.toast = '';
      const node = document.getElementById('toast');
      if (node) node.remove();
    }
  }, 4200);
}

function toastHtml() {
  return state.toast ? `<div class="toast" id="toast" role="status">${esc(state.toast)}</div>` : '';
}

function vatOptions(selected) {
  return [
    ['21', '21%'],
    ['9', '9%'],
    ['0', '0%'],
    ['verlegd', 'BTW verlegd'],
  ].map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join('');
}

function priceForMode(exclEuros, vat, mode) {
  const rate = vat === '21' ? 0.21 : vat === '9' ? 0.09 : 0;
  if (mode !== 'incl' || !rate) return exclEuros;
  return Math.round(exclEuros * (1 + rate) * 100) / 100;
}

function clientById(id) {
  return (state.data.clients || []).find((client) => client.id === id) || null;
}

function invoiceById(id) {
  return (state.data.invoices || []).find((inv) => inv.id === id) || null;
}

async function loadLogo() {
  if (state.logoData) return state.logoData;
  try {
    let url = '../blinckybill-premium-logo.png';
    if (state.data && state.data.settings.logoFileId) {
      const blob = await state.backend.downloadFile(state.data.settings.logoFileId);
      url = URL.createObjectURL(blob);
      state.logoUrl = url;
    }
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d').drawImage(img, 0, 0);
    state.logoData = { dataUrl: canvas.toDataURL('image/png'), width: img.naturalWidth, height: img.naturalHeight };
    return state.logoData;
  } catch (err) {
    return null;
  }
}

function paperHtml(inv) {
  const view = presentInvoice(inv, state.data.settings);
  const company = view.company;
  const rows = company.rows.map(([label, value]) => `<div><span class="lab">${esc(label)}</span><span>${esc(value)}</span></div>`).join('');
  const clientLines = view.client.lines.map((line) => `<div>${esc(line)}</div>`).join('');
  const ids = view.client.ids.map(([label, value]) => `<div><span class="lab">${esc(label)}</span><b>${esc(value)}</b></div>`).join('');
  const body = (view.lines.length ? view.lines : [{
    description: view.linesMissing ? 'Geïmporteerde factuur' : '',
    qtyUnit: '',
    unitPrice: '',
    excl: view.totalExcl,
  }]).map((line) => `<tr>
    <td>${esc(line.description)}</td>
    <td class="num">${esc(line.qtyUnit)}</td>
    <td class="num">${esc(line.unitPrice)}</td>
    <td class="num">${esc(line.excl)}</td>
  </tr>`).join('');
  const vat = view.vatRows.map((row) => `<div class="muted-row"><span>${esc(row.label)}</span><span>${row.note ? '' : esc(formatEUR(row.cents))}</span></div>`).join('');
  const box = view.paymentBox;
  const qr = box.showQr ? paymentQrDataUrl(inv, state.data.settings) : '';
  const boxText = [box.headline, box.scan, box.transfer, box.note].filter(Boolean).map((line, index, all) => {
    const cls = index === 0 && box.headline ? 'lead' : (line === box.note ? 'fine' : '');
    return `<p class="${cls}">${esc(line)}</p>`;
  }).join('');
  const pay = boxText ? `<section class="paybox">${qr ? `<img src="${qr}" alt="SEPA-betaalcode">` : ''}<div>${boxText}</div></section>` : '';
  return `<article class="paper" lang="nl">
    <div class="paper-head">
      <div class="factuur-title"><h2>Factuur</h2><div>Nr ${esc(view.number || '—')}</div></div>
      <div class="paper-co"><strong class="co-name">${esc(company.name)}</strong><div class="co-strong">${esc(company.street)}</div><div class="co-strong">${esc(company.city)}</div><div>${esc(company.country)}</div>${rows}</div>
      <img class="co-logo" src="${esc(state.logoUrl)}" alt="BlinckyBill">
    </div>
    <div class="paper-mid">
      <div><div class="voor">Factuur voor:</div><div class="client-name">${esc(view.client.name)}</div>${clientLines}${ids}</div>
      <div class="boxes">
        <div class="box"><small>Leverdatum</small><b>${esc(view.delivery)}</b></div>
        <div class="box"><small>Factuurdatum</small><b>${esc(view.invoiceDate)}</b></div>
        <div class="box"><small>Vervaldatum</small><b>${esc(view.due)}</b></div>
        <div class="box"><small>Te betalen</small><b>${esc(view.totalDue)}</b></div>
        <div class="box wide"><small>IBAN</small><b>${esc(view.iban)}</b></div>
      </div>
    </div>
    <table>
      <thead><tr><th>Omschrijving</th><th class="num">Aantal</th><th class="num">Prijs p.e.</th><th class="num">Excl. BTW</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
    <div class="paper-mid totals-row">
      <div class="notes"><span>Opmerkingen</span><div>${esc(view.notes)}</div></div>
      <div class="totals">
        <div class="muted-row"><span>Totaal excl. BTW</span><span>${esc(view.totalExcl)}</span></div>
        ${vat}
        <div class="due"><span>Te betalen</span><span>${esc(view.totalDue)}</span></div>
      </div>
    </div>
    ${pay}
    <footer class="paper-foot"><span>${esc(view.footer)}</span><span>Pagina 1 / 1</span></footer>
  </article>`;
}

function previewFrame(inv) {
  return `<div class="paper-frame" data-paper-frame>${paperHtml(inv)}</div>`;
}

function draftInvoice() {
  const ed = state.editor;
  const client = clientById(ed.clientId) || { name: '', address: '', country: '', vat: '', kbo: '', email: '' };
  const calc = calculateInvoice(ed);
  const year = yearOf(ed.invoiceDate || today());
  const seq = ed.sequence || reconcileCounter(state.data.settings, state.data.invoices);
  return {
    number: ed.number || formatNumber(year, seq),
    priceMode: ed.priceMode,
    client,
    deliveryDate: ed.deliveryDate,
    invoiceDate: ed.invoiceDate,
    dueDate: ed.dueDate,
    notes: ed.notes,
    lines: calc.lines,
    totals: calc,
  };
}

function fitPaper() {
  document.querySelectorAll('[data-paper-frame]').forEach((frame) => {
    const paper = frame.querySelector('.paper');
    if (!paper) return;
    paper.style.transform = 'none';
    const scale = Math.min(1, frame.clientWidth / paper.offsetWidth);
    paper.style.transform = `scale(${scale})`;
    frame.style.height = `${paper.offsetHeight * scale}px`;
  });
}

function shell(content) {
  const mode = backendMode();
  const activeFor = { panou: ['dashboard'], facturi: ['invoices', 'editor', 'view'], clienti: ['clients'], produse: ['products'], setari: ['settings'], import: ['import'] };
  const item = (hash, label) => `<a href="#/${hash}" class="${(activeFor[hash] || []).includes(state.section) ? 'active' : ''}">${label}</a>`;
  const sectionName = { dashboard: 'panou', invoices: 'facturi', editor: 'facturi', view: 'facturi', clients: 'clienti', products: 'produse', settings: 'setari', import: 'import' };
  return `<div class="shell">
    ${mode !== 'google' ? '<div class="mockbar">Mod de probă local — datele nu ajung în Google Drive și nu există pe site-ul public.</div>' : ''}
    <header class="top">
      <a class="brand" href="#/panou"><img src="../logo-emblem.webp" alt="" width="42" height="42"><span><strong>BlinckyBill</strong><small>Facturi</small></span></a>
      <div class="who"><span>${esc(state.user && state.user.email)}</span><button class="btn ghost" type="button" data-action="sign-out" style="min-height:36px;padding:6px 10px">Ieșire</button></div>
    </header>
    <nav class="nav" aria-label="Secțiuni">
      ${item('panou', 'Panou')}
      ${item('facturi', 'Facturi')}
      ${item('clienti', 'Clienți')}
      ${item('produse', 'Produse')}
      ${item('setari', 'Setări')}
      ${item('import', 'Import')}
    </nav>
    <main class="main" id="main" data-section="${sectionName[state.section] || ''}">${content}</main>
  </div>${toastHtml()}`;
}

function render() {
  const app = document.getElementById('app');
  if (!app) return;
  const active = document.activeElement;
  const focusId = active && active.id;
  const caret = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
  if (state.gate === 'boot') app.innerHTML = '<div class="gate"><p>Se încarcă…</p></div>';
  else if (state.gate === 'signin') app.innerHTML = signinHtml();
  else if (state.gate === 'denied') app.innerHTML = deniedHtml();
  else if (state.gate === 'ready') {
    const views = {
      dashboard: dashboardHtml,
      invoices: invoicesHtml,
      editor: editorHtml,
      view: viewHtml,
      clients: clientsHtml,
      products: productsHtml,
      settings: settingsHtml,
      import: importHtml,
    };
    app.innerHTML = shell((views[state.section] || dashboardHtml)());
    fitPaper();
    if (focusId) {
      const next = document.getElementById(focusId);
      if (next) {
        next.focus();
        if (caret != null && next.setSelectionRange) {
          const pos = Math.min(caret, next.value.length);
          next.setSelectionRange(pos, pos);
        }
      }
    }
  }
}

function signinHtml() {
  const ready = clientIdConfigured(state.config.googleClientId);
  return `<div class="gate"><section class="card">
    <img src="../logo-emblem.webp" alt="" width="64" height="64">
    <p class="eyebrow">BlinckyBill</p>
    <h1>Facturi</h1>
    <p class="muted">Secțiune doar pentru administrator. Datele stau în Google Drive-ul contului conectat, nu pe site.</p>
    ${state.error ? `<p class="warn">${esc(state.error)}</p>` : ''}
    <button class="btn primary full" type="button" data-action="sign-in" ${ready ? '' : 'disabled'}>Conectare cu Google</button>
    ${ready ? '' : `<div class="warn"><strong>Lipsește ID-ul OAuth.</strong> Completează <code>googleClientId</code> în <code>montaje/config.js</code>, apoi publică din nou site-ul.</div>
    <ol class="steps">
      <li>Deschide <a href="https://console.cloud.google.com/" target="_blank" rel="noopener">Google Cloud Console</a> și creează un proiect, de exemplu „BlinckyBill Facturi”.</li>
      <li>API-uri și servicii → Bibliotecă → activează „Google Drive API”.</li>
      <li>Ecran de consimțământ OAuth: External. Pune numele aplicației și e-mailul proprietarului. La utilizatori de test adaugă contul cu care se va conecta. Aplicația poate rămâne în modul Testing.</li>
      <li>La domenii adaugă openid, email și <code>https://www.googleapis.com/auth/drive.file</code>.</li>
      <li>Credențiale → Creare credențiale → ID client OAuth → Aplicație web. La origini JavaScript autorizate pune exact <code>https://blinckybillkeukens.nl</code>. Nu e nevoie de URI de redirecționare.</li>
      <li>Copiază Client ID în <code>montaje/config.js</code>, la <code>googleClientId</code>.</li>
      <li>Confirmă lista <code>allowedEmails</code>. Acum este precompletat <code>contactblinckybill@gmail.com</code> — verifică că acesta este contul Google al proprietarului. Aceeași adresă trebuie să fie și utilizator de test.</li>
    </ol>`}
  </section></div>`;
}

function deniedHtml() {
  return `<div class="gate"><section class="card">
    <p class="eyebrow">BlinckyBill</p>
    <h1>Acces interzis</h1>
    <p>Contul ${esc(state.deniedEmail || 'folosit')} nu poate deschide această secțiune.</p>
    <p class="muted">Nu s-a citit nimic din Drive. Doar adresele din lista de acces pot intra.</p>
    <button class="btn primary" type="button" data-action="sign-in">Încearcă alt cont</button>
  </section></div>`;
}

function statusBadge(inv) {
  const key = displayStatus(inv, today());
  return `<span class="badge ${key}">${STATUS_LABEL[key]}</span>`;
}

function dueHint(inv) {
  const key = displayStatus(inv, today());
  if (key === 'paid' || key === 'concept' || !inv.dueDate) return '';
  const days = diffDays(today(), inv.dueDate);
  if (days >= 0) return `${days} zile până la scadență`;
  return `${-days} zile întârziere`;
}

function filteredInvoices() {
  const f = state.filters;
  const list = (state.data.invoices || []).filter((inv) => {
    const key = displayStatus(inv, today());
    if (f.status !== 'all' && key !== f.status) return false;
    if (f.clientId && inv.clientId !== f.clientId) return false;
    if (f.period !== 'all' && !inPeriod(inv.invoiceDate, f.period)) return false;
    if (f.q) {
      const blob = [inv.number, inv.client && inv.client.name, inv.notes, ...(inv.lines || []).map((line) => line.description)].join(' ').toLowerCase();
      if (!blob.includes(f.q.trim().toLowerCase())) return false;
    }
    return true;
  });
  list.sort((a, b) => {
    if (f.sort === 'amount') return totalsOf(b).incl - totalsOf(a).incl;
    if (f.sort === 'number') return (b.sequence || sequenceOf(b.number)) - (a.sequence || sequenceOf(a.number));
    return String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || ''));
  });
  return list;
}

function inPeriod(iso, period) {
  if (!iso) return false;
  const now = today();
  if (period === 'month') return iso.slice(0, 7) === now.slice(0, 7);
  if (period === '30') {
    const days = diffDays(iso, now);
    return days >= 0 && days <= 30;
  }
  if (period === 'quarter') {
    const [y, m] = now.split('-').map(Number);
    const [iy, im] = iso.split('-').map(Number);
    return iy === y && Math.floor((im - 1) / 3) === Math.floor((m - 1) / 3);
  }
  return true;
}

function dashboardHtml() {
  const invoices = state.data.invoices || [];
  const open = invoices.filter((inv) => ['sent', 'overdue'].includes(displayStatus(inv, today())));
  const overdue = invoices.filter((inv) => displayStatus(inv, today()) === 'overdue');
  const concepts = invoices.filter((inv) => inv.status === 'concept');
  const month = invoices.filter((inv) => inPeriod(inv.invoiceDate, 'month'));
  const sum = (list) => list.reduce((total, inv) => total + totalsOf(inv).incl, 0);
  const recent = [...invoices].sort((a, b) => String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || ''))).slice(0, 6);
  return `<p class="eyebrow">Panou</p><h1>La zi</h1>
  <div class="grid stats">
    <article class="panel"><span class="muted">Neîncasat</span><strong>${esc(formatEUR(sum(open)))}</strong><span class="muted">${open.length} facturi</span></article>
    <article class="panel"><span class="muted">Restante</span><strong>${esc(formatEUR(sum(overdue)))}</strong><span class="muted">${overdue.length} facturi</span></article>
    <article class="panel"><span class="muted">Concept</span><strong>${concepts.length}</strong><span class="muted">neemise</span></article>
    <article class="panel"><span class="muted">Facturat luna aceasta</span><strong>${esc(formatEUR(sum(month)))}</strong><span class="muted">${month.length} facturi</span></article>
  </div>
  <div class="row" style="margin:16px 0">
    <button class="btn primary" type="button" data-action="new-invoice">Factură nouă</button>
    <a class="btn ghost" href="#/import">Importă din eFaktura</a>
  </div>
  <h2>Facturi recente</h2>
  <div class="list">${recent.map(invoiceCard).join('') || '<p class="muted">Încă nu există facturi. Următorul număr este ' + esc(formatNumber(yearOf(today()), state.data.settings.nextSequence)) + '.</p>'}</div>`;
}

function invoiceCard(inv) {
  const name = inv.client && inv.client.name ? inv.client.name : 'Fără client';
  return `<button class="item" type="button" data-action="open-invoice" data-id="${esc(inv.id)}">
    <div class="top-line"><strong>${esc(inv.number)}</strong>${statusBadge(inv)}</div>
    <div>${esc(name)}</div>
    <div class="meta"><span class="muted">${esc(formatDutchDate(inv.invoiceDate))} · ${esc(dueHint(inv))}</span><strong>${esc(formatEUR(totalsOf(inv).incl))}</strong></div>
  </button>`;
}

function invoicesHtml() {
  const chips = [['all', 'Toate'], ['concept', 'Concept'], ['sent', 'De încasat'], ['overdue', 'Restante'], ['paid', 'Plătite']];
  const clients = state.data.clients || [];
  const list = filteredInvoices();
  return `<div class="spread"><div><p class="eyebrow">Facturi</p><h1>Lista</h1></div><button class="btn primary" type="button" data-action="new-invoice">Factură nouă</button></div>
  <label class="field">Caută<input id="invoiceSearch" value="${esc(state.filters.q)}" placeholder="Număr, client, descriere"></label>
  <div class="chips">${chips.map(([id, label]) => `<button class="chip ${state.filters.status === id ? 'active' : ''}" type="button" data-action="filter-status" data-status="${id}">${label}</button>`).join('')}</div>
  <div class="row">
    <label class="field">Perioadă<select id="period">${opt(state.filters.period, [['all', 'Toate'], ['month', 'Luna aceasta'], ['30', 'Ultimele 30 de zile'], ['quarter', 'Trimestrul acesta']])}</select></label>
    <label class="field">Client<select id="clientFilter"><option value="">Toți</option>${clients.map((c) => `<option value="${esc(c.id)}" ${state.filters.clientId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="field">Sortare<select id="sort">${opt(state.filters.sort, [['date', 'Dată'], ['number', 'Număr'], ['amount', 'Sumă']])}</select></label>
    <label class="field">Afișare<select id="listView">${opt(state.filters.view, [['list', 'Listă'], ['cards', 'Carduri']])}</select></label>
  </div>
  <p class="muted">${list.length} facturi · următorul număr ${esc(formatNumber(yearOf(today()), state.data.settings.nextSequence))}</p>
  <div class="list ${state.filters.view}">${list.map(invoiceCard).join('') || '<p class="muted">Nimic de arătat pentru filtrul acesta.</p>'}</div>`;
}

function opt(current, pairs) {
  return pairs.map(([value, label]) => `<option value="${value}" ${current === value ? 'selected' : ''}>${label}</option>`).join('');
}

function linesHtml(ed) {
  const products = state.data.products || [];
  return ed.lines.map((line, index) => {
    const hint = lineHint(line, ed.priceMode);
    return `<div class="line">
      <label class="field">Produs salvat<select name="product-${esc(line.id)}"><option value="">Scrie linia manual</option>${products.map((p) => `<option value="${esc(p.id)}" ${line.productId === p.id ? 'selected' : ''}>${esc(p.name)} · ${esc(p.unit || 'Stk')}</option>`).join('')}</select></label>
      <div class="line-grid">
        <label class="field grow">Descriere<input name="desc-${esc(line.id)}" value="${esc(line.description)}" placeholder="Keukenmontage"></label>
        <label class="field">Cantitate<input name="qty-${esc(line.id)}" inputmode="decimal" value="${esc(line.qty)}"></label>
        <label class="field">Unitate<input name="unit-${esc(line.id)}" list="unit-list" value="${esc(line.unit)}" placeholder="Stk sau Uur"></label>
        <label class="field">Preț unitar<input name="price-${esc(line.id)}" inputmode="decimal" value="${esc(line.unitPrice)}"></label>
        <label class="field">BTW<select name="vat-${esc(line.id)}">${vatOptions(line.vat)}</select></label>
        <button class="btn danger" type="button" data-action="remove-line" data-id="${esc(line.id)}" aria-label="Șterge linia ${index + 1}">Șterge</button>
      </div>
      <p class="hint">${esc(hint)}</p>
    </div>`;
  }).join('');
}

function lineHint(line, mode) {
  const calc = calculateInvoice({ priceMode: mode, lines: [line] });
  const row = calc.lines[0];
  return `fără BTW ${formatEUR(row.excl)} · BTW ${formatEUR(row.vatAmount)} · de plată ${formatEUR(row.incl)}`;
}

function editorHtml() {
  const ed = state.editor || blankEditor();
  state.editor = ed;
  const clients = state.data.clients || [];
  const year = yearOf(ed.invoiceDate || today());
  const seq = ed.sequence || reconcileCounter(state.data.settings, state.data.invoices);
  const number = ed.number || formatNumber(year, seq);
  return `<p class="eyebrow">${ed.id ? 'Modifică factura' : 'Factură nouă'}</p>
  <div class="spread"><h1>${esc(number)}</h1><a class="btn ghost" href="#/facturi">Înapoi la listă</a></div>
  ${ed.duplicateOf ? `<p class="warn">Copie după ${esc(ed.duplicateOf)}. Primește număr nou la salvare.</p>` : ''}
  <div class="split">
    <form id="editorForm">
      <div id="editorErrors"></div>
      <label class="field">Client<select name="clientId"><option value="">Alege</option>${clients.map((c) => `<option value="${esc(c.id)}" ${ed.clientId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <details><summary>Client nou, fără să părăsești factura</summary>
        <label class="field">Nume<input name="newName"></label>
        <label class="field">Adresă<textarea name="newAddress" placeholder="Stradă&#10;Cod și localitate"></textarea></label>
        <label class="field">Țară<input name="newCountry" value="Nederland"></label>
        <label class="field">BTW<input name="newVat"></label>
        <label class="field">KBO, pentru clienți belgieni<input name="newKbo"></label>
        <label class="field">E-mail<input name="newEmail" type="email"></label>
        <button class="btn ghost" type="button" data-action="quick-client">Salvează clientul</button>
      </details>
      <div class="line-grid">
        <label class="field">Data livrării<input type="date" name="deliveryDate" value="${esc(ed.deliveryDate)}"></label>
        <label class="field">Data facturii<input type="date" name="invoiceDate" value="${esc(ed.invoiceDate)}"></label>
        <label class="field">Scadență<input type="date" name="dueDate" value="${esc(ed.dueDate)}"></label>
      </div>
      <p class="hint">Scadența pornește la ${termDays()} de zile după data facturii, până o schimbi.</p>
      <label class="field">Prețurile introduse sunt<select name="priceMode">${opt(ed.priceMode, [['excl', 'fără BTW'], ['incl', 'cu BTW']])}</select>
        <span class="hint">Schimbarea reinterpretă sumele, nu le convertește. Pe factură apar mereu sumele fără BTW.</span></label>
      <label class="field">BTW pentru toate liniile<select name="defaultVat">${vatOptions(ed.defaultVat)}</select>
        <span class="hint">Poți corecta apoi o singură linie. La BTW verlegd, numărul de BTW al clientului apare pe factură.</span></label>
      <div class="row"><h2>Linii</h2><button class="btn ghost" type="button" data-action="add-line">Adaugă linie</button></div>
      <datalist id="unit-list"><option value="Stk"><option value="Uur"><option value="m"><option value="m²"><option value="set"></datalist>
      <div class="lines" id="lines">${linesHtml(ed)}</div>
      <label class="field">Observații, apar la Opmerkingen<textarea name="notes">${esc(ed.notes)}</textarea></label>
      <div class="actionbar"><button class="btn primary full" type="button" data-action="save-invoice" ${state.busy ? 'disabled' : ''}>${state.busy || 'Salvează în Drive'}</button></div>
    </form>
    <div id="preview">${previewFrame(draftInvoice())}</div>
  </div>`;
}

function viewHtml() {
  const inv = invoiceById(state.viewId);
  if (!inv) return `<p>Factura nu există.</p><a href="#/facturi">Înapoi</a>`;
  const history = (inv.history || []).slice().reverse().map((item) => `<li><strong>${esc(HISTORY_LABEL[item.action] || item.action)}</strong><div class="muted">${esc(new Date(item.at).toLocaleString('ro-RO'))}${item.detail ? ` · ${esc(item.detail)}` : ''}</div></li>`).join('');
  const fileNote = inv.attachmentFileId ? 'PDF-ul original din export este în Drive.' : (inv.pdfFileId ? 'PDF-ul generat este în Drive.' : 'Nu există încă un PDF în Drive.');
  return `<p class="eyebrow">Factură</p>
  <div class="spread"><h1>${esc(inv.number)}</h1>${statusBadge(inv)}</div>
  <p class="muted">${esc(inv.client && inv.client.name)} · ${esc(dueHint(inv))} · ${fileNote}</p>
  ${previewFrame(inv)}
  <details class="history" ${state.menu ? '' : ''}><summary>Istoricul facturii</summary><ul>${history || '<li class="muted">Nicio înregistrare.</li>'}</ul></details>
  <div class="actionbar">
    <button class="btn primary full" type="button" data-action="email-invoice" data-id="${esc(inv.id)}">Trimite prin e-mail</button>
    <div class="trio">
      <button class="btn ghost" type="button" data-action="download-invoice" data-id="${esc(inv.id)}">Descarcă PDF</button>
      <button class="btn ghost" type="button" data-action="share-invoice" data-id="${esc(inv.id)}">Distribuie</button>
      <div class="menu"><button class="btn ghost" type="button" data-action="toggle-menu" aria-label="Mai multe">⋮</button>
        ${state.menu ? `<div class="menu-pop">
          <button type="button" data-action="edit-invoice" data-id="${esc(inv.id)}">Editează</button>
          <button type="button" data-action="duplicate-invoice" data-id="${esc(inv.id)}">Duplică</button>
          <button type="button" data-action="mark-sent" data-id="${esc(inv.id)}">Marchează trimisă</button>
          <button type="button" data-action="mark-paid" data-id="${esc(inv.id)}">Marchează plătită</button>
          <button type="button" data-action="regen-pdf" data-id="${esc(inv.id)}">Salvează din nou PDF în Drive</button>
          <button type="button" data-action="pick-attachment" data-id="${esc(inv.id)}">Încarcă PDF-ul original</button>
          <button type="button" data-action="delete-invoice" data-id="${esc(inv.id)}">Șterge</button>
        </div>` : ''}
      </div>
    </div>
    <input id="attachmentInput" type="file" accept="application/pdf" hidden>
  </div>`;
}

function clientStats(client) {
  const list = (state.data.invoices || []).filter((inv) => inv.clientId === client.id || (inv.client && normalizeKey(inv.client.name) === normalizeKey(client.name) && inv.client.vat === client.vat));
  const sorted = [...list].sort((a, b) => String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || '')));
  const total = list.reduce((sum, inv) => sum + totalsOf(inv).incl, 0);
  const due = list.filter((inv) => ['sent', 'overdue'].includes(displayStatus(inv, today()))).reduce((sum, inv) => sum + totalsOf(inv).incl, 0);
  return { last: sorted[0], total, due };
}

function clientsHtml() {
  const q = state.clientQuery.trim().toLowerCase();
  let list = (state.data.clients || []).filter((client) => !q || `${client.name} ${client.vat} ${client.email} ${client.address}`.toLowerCase().includes(q));
  list = list.map((client) => ({ client, stats: clientStats(client) }));
  if (state.clientSort === 'total') list.sort((a, b) => b.stats.total - a.stats.total);
  else if (state.clientSort === 'due') list.sort((a, b) => b.stats.due - a.stats.due);
  else list.sort((a, b) => a.client.name.localeCompare(b.client.name, 'ro'));
  const editing = state.editingClient;
  return `<div class="spread"><div><p class="eyebrow">Clienți</p><h1>Clienți salvați</h1></div><button class="btn primary" type="button" data-action="edit-client" data-id="">Client nou</button></div>
  <label class="field">Caută<input id="clientSearch" value="${esc(state.clientQuery)}" placeholder="Nume, BTW, e-mail"></label>
  <label class="field">Sortare<select id="clientSort">${opt(state.clientSort, [['name', 'Nume'], ['total', 'Valoare facturi'], ['due', 'De încasat']])}</select></label>
  ${editing ? clientFormHtml(editing) : ''}
  <div class="list">${list.map(({ client, stats }) => `<article class="item">
    <div class="top-line"><strong>${esc(client.name)}</strong><span class="muted">${esc(client.country || '')}</span></div>
    <div class="muted">${esc(client.vat || 'fără BTW')}${client.kbo ? ` · KBO ${esc(client.kbo)}` : ''}${client.email ? ` · ${esc(client.email)}` : ''}</div>
    <div class="meta"><span>Ultima: ${stats.last ? esc(stats.last.number) : '—'}</span><span>Total ${esc(formatEUR(stats.total))}</span></div>
    <div class="meta"><span>De încasat ${esc(formatEUR(stats.due))}</span><span class="row"><button class="btn ghost" type="button" data-action="edit-client" data-id="${esc(client.id)}">Editează</button><button class="btn danger" type="button" data-action="delete-client" data-id="${esc(client.id)}">Șterge</button></span></div>
  </article>`).join('') || '<p class="muted">Niciun client salvat.</p>'}</div>`;
}

function clientFormHtml(client) {
  return `<form class="panel" id="clientForm">
    <h2>${client.id ? 'Editează clientul' : 'Client nou'}</h2>
    <input type="hidden" name="id" value="${esc(client.id || '')}">
    <label class="field">Nume<input name="name" required value="${esc(client.name || '')}"></label>
    <label class="field">Adresă<textarea name="address">${esc(client.address || '')}</textarea></label>
    <label class="field">Țară<input name="country" value="${esc(client.country || '')}"></label>
    <label class="field">Număr BTW / TVA<input name="vat" value="${esc(client.vat || '')}"></label>
    <label class="field">Număr KBO, pentru clienți belgieni<input name="kbo" value="${esc(client.kbo || '')}"></label>
    <label class="field">E-mail<input name="email" type="email" value="${esc(client.email || '')}"></label>
    <div class="row"><button class="btn primary" type="button" data-action="save-client">Salvează</button><button class="btn ghost" type="button" data-action="cancel-client">Renunță</button></div>
  </form>`;
}

function productsHtml() {
  const q = state.productQuery.trim().toLowerCase();
  const list = (state.data.products || []).filter((product) => !q || product.name.toLowerCase().includes(q));
  const editing = state.editingProduct;
  return `<div class="spread"><div><p class="eyebrow">Produse și servicii</p><h1>Listă de prețuri</h1></div><button class="btn primary" type="button" data-action="edit-product" data-id="">Adaugă</button></div>
  <p class="muted">La o factură nouă, alegi produsul și se completează unitatea, prețul și BTW.</p>
  ${(state.data.products || []).length ? '' : `<div class="row">
    <button class="btn ghost" type="button" data-action="seed-product" data-name="Keukenmontage" data-unit="Stk">Adaugă Keukenmontage / Stk</button>
    <button class="btn ghost" type="button" data-action="seed-product" data-name="Service" data-unit="Uur">Adaugă Service / Uur</button>
  </div>`}
  <label class="field">Caută<input id="productSearch" value="${esc(state.productQuery)}"></label>
  ${editing ? productFormHtml(editing) : ''}
  <div class="list">${list.map((product) => `<article class="item">
    <div class="top-line"><strong>${esc(product.name)}</strong><span>${esc(formatEUR(Math.round((Number(product.unitPrice) || 0) * 100)))} / ${esc(product.unit || 'Stk')}</span></div>
    <div class="muted">BTW ${esc(product.vat === 'verlegd' ? 'verlegd' : `${product.vat || '21'}%`)} · preț fără BTW</div>
    <div class="row"><button class="btn ghost" type="button" data-action="edit-product" data-id="${esc(product.id)}">Editează</button><button class="btn danger" type="button" data-action="delete-product" data-id="${esc(product.id)}">Șterge</button></div>
  </article>`).join('') || '<p class="muted">Niciun produs salvat. Poți începe cu Keukenmontage pe bucată și Service pe oră, apoi pui prețul.</p>'}</div>`;
}

function productFormHtml(product) {
  return `<form class="panel" id="productForm">
    <h2>${product.id ? 'Editează' : 'Produs sau serviciu'}</h2>
    <input type="hidden" name="id" value="${esc(product.id || '')}">
    <label class="field">Nume<input name="name" required value="${esc(product.name || '')}"></label>
    <label class="field">Unitate implicită<input name="unit" list="unit-list" value="${esc(product.unit || 'Stk')}"></label>
    <datalist id="unit-list"><option value="Stk"><option value="Uur"><option value="m"><option value="m²"><option value="set"></datalist>
    <label class="field">Preț unitar fără BTW<input name="unitPrice" inputmode="decimal" value="${esc(product.unitPrice ?? '')}"></label>
    <label class="field">BTW implicit<select name="vat">${vatOptions(product.vat || '21')}</select></label>
    <div class="row"><button class="btn primary" type="button" data-action="save-product">Salvează</button><button class="btn ghost" type="button" data-action="cancel-product">Renunță</button></div>
  </form>`;
}

function settingsHtml() {
  const s = state.data.settings;
  const next = formatNumber(yearOf(today()), s.nextSequence || 41);
  return `<p class="eyebrow">Setări</p><h1>Firmă și facturi</h1>
  ${s.detailsConfirmed ? '' : `<div class="warn"><strong>Datele firmei sunt completate din facturile existente.</strong> Le poți corecta aici înainte de prima factură nouă. BIC-ul rămâne gol până îl confirmi.</div>`}
  <form id="settingsForm" class="panel">
    <label class="field">Nume<input name="companyName" value="${esc(s.companyName || '')}"></label>
    <label class="field">Adresă, rând 1<input name="addressLine1" value="${esc(s.addressLine1 || '')}"></label>
    <label class="field">Adresă, rând 2<input name="addressLine2" value="${esc(s.addressLine2 || '')}"></label>
    <label class="field">Țară<input name="country" value="${esc(s.country || '')}"></label>
    <label class="field">BTW-id<input name="vatId" value="${esc(s.vatId || '')}"></label>
    <label class="field">KvK<input name="kvk" value="${esc(s.kvk || '')}"></label>
    <label class="field">Telefon<input name="phone" value="${esc(s.phone || '')}"></label>
    <label class="field">E-mail<input name="email" type="email" value="${esc(s.email || '')}"></label>
    <label class="field">IBAN<input name="iban" value="${esc(s.iban || '')}"></label>
    <label class="field">BIC, opțional<input name="bic" value="${esc(s.bic || '')}" maxlength="11" autocapitalize="characters"><span class="hint">Poți lăsa gol. Pentru ING Nederland este de obicei INGBNL2A; completează-l doar după ce l-ai verificat.</span></label>
    <label class="field"><input type="checkbox" name="paymentQr" ${s.paymentQr === false ? '' : 'checked'} style="width:auto"> Cod QR de plată pe factură (SEPA / EPC)<span class="hint">Dispare când factura e plătită, suma e 0 sau lipsește IBAN-ul.</span></label>
    <label class="field">Zile până la scadență<input name="paymentTermDays" inputmode="numeric" value="${esc(s.paymentTermDays || 30)}"></label>
    <label class="field">Următorul număr<input name="nextNumber" value="${esc(next)}"><span class="hint">Acum urmează ${esc(next)}, după 2026/0040. Anul din număr este anul datei facturii. Numărul crește cu 1 la fiecare factură salvată.</span></label>
    <label class="field">Logo pe factură<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"><span class="hint">Dacă nu încarci altul, se folosește logo-ul de pe site.</span></label>
    <label class="field"><input type="checkbox" name="detailsConfirmed" ${s.detailsConfirmed ? 'checked' : ''} style="width:auto"> Am verificat datele firmei</label>
    <button class="btn primary" type="button" data-action="save-settings">Salvează setările</button>
  </form>
  <p style="margin-top:16px"><a href="#/import">Importă clienți, produse și facturi</a></p>`;
}

function importHtml() {
  const draft = state.importDraft;
  return `<p class="eyebrow">Import</p><h1>Adu datele din eFaktura</h1>
  <div class="panel"><p>Pe paginile publice ale aplicației actuale apar aceste exporturi, nu un CSV separat de clienți sau produse:</p>
  <ul>
    <li>Din lista de facturi, exportul unui interval: fișier Excel (XLS) sau o arhivă ZIP cu PDF-uri.</li>
    <li>Rezumatul Excel este descris pentru pachetul PRO și pentru panoul contabilului.</li>
    <li>Facturile pot exista și ca XML, formatul UBL.</li>
  </ul>
  <p class="muted">Aici citești fișierul doar în browser, verifici coloanele, apoi salvezi în Drive. Duplicatele, același număr de factură, același BTW sau nume de client, același produs și aceeași unitate, sunt sărite. Contorul continuă după cel mai mare număr importat.</p>
  <label class="field">Fișier CSV, XLS, XLSX, XML sau ZIP<input id="importFile" type="file" accept=".csv,.txt,.xls,.xlsx,.xml,.zip,application/zip,text/csv"></label>
  </div>
  ${draft ? importPreviewHtml(draft) : ''}`;
}

function importPreviewHtml(draft) {
  if (draft.error) return `<p class="warn">${esc(draft.error)}</p>`;
  if (draft.pdfOnly) {
    return `<div class="panel"><p>${draft.pdfs.length} PDF-uri, fără tabel de sume.</p>
      <p class="muted">Încarcă și Excelul sau XML-ul ca să apară sumele. PDF-urile al căror nume conține numărul pot fi atașate facturilor deja salvate.</p>
      <button class="btn primary" type="button" data-action="attach-existing">Atașează PDF-urile recunoscute</button></div>`;
  }
  const headers = (draft.rows[0] || []);
  const mapping = draft.mapping || {};
  const fields = fieldsFor(draft.kind);
  const mapTable = `<table class="map"><thead><tr><th>Câmp</th><th>Coloană din fișier</th></tr></thead><tbody>${fields.map((field) => `<tr><td>${esc(fieldLabel(field))}</td><td><select data-map="${esc(field)}"><option value="-1">—</option>${headers.map((header, index) => `<option value="${index}" ${Number(mapping[field]) === index ? 'selected' : ''}>${esc(header || `Coloana ${index + 1}`)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>`;
  const plan = currentPlan();
  const previewRows = (plan.invoices || []).slice(0, 8).map((inv) => `<tr><td>${esc(inv.number)}</td><td>${esc(inv.client.name)}</td><td>${esc(formatDutchDate(inv.invoiceDate))}</td><td>${esc(inv.lines.length ? `${inv.lines.length} linii` : formatEUR((inv.totals && inv.totals.incl) || 0))}</td><td>nou</td></tr>`).join('');
  const clientRows = (plan.clients || []).slice(0, 8).map((client) => `<tr><td>${esc(client.name)}</td><td>${esc(client.vat)}</td><td>nou</td></tr>`).join('');
  const productRows = (plan.products || []).slice(0, 8).map((product) => `<tr><td>${esc(product.name)}</td><td>${esc(product.unit)}</td><td>${esc(product.unitPrice)}</td></tr>`).join('');
  return `<div class="panel">
    ${draft.sheets && draft.sheets.length > 1 ? `<label class="field">Foaie<select id="importSheet">${draft.sheets.map((sheet, index) => `<option value="${index}" ${draft.sheetIndex === index ? 'selected' : ''}>${esc(sheet.name)}</option>`).join('')}</select></label>` : ''}
    <label class="field">Ce imporți<select id="importKind">${opt(draft.kind, [['invoices', 'Facturi'], ['clients', 'Clienți'], ['products', 'Produse']])}</select></label>
    ${draft.ubl ? '<p class="muted">XML-ul UBL a fost recunoscut, fără mapare de coloane.</p>' : `<div class="scroll">${mapTable}</div>`}
    ${draft.kind === 'invoices' ? `<label class="field">Stare dacă lipsește din fișier<select id="importStatus">${opt(draft.defaultStatus, [['sent', 'Trimisă'], ['paid', 'Plătită'], ['concept', 'Concept']])}</select></label>
      <label class="field"><input id="createClients" type="checkbox" ${draft.createClients ? 'checked' : ''} style="width:auto"> Creează și clienții găsiți în facturi</label>
      <label class="field"><input id="createProducts" type="checkbox" ${draft.createProducts ? 'checked' : ''} style="width:auto"> Creează produse din liniile facturilor</label>` : ''}
    <h2>Previzualizare</h2>
    <p class="muted">${(plan.invoices || []).length} facturi noi, ${(plan.clients || []).length} clienți noi, ${(plan.products || []).length} produse noi, ${plan.skipped.length} duplicate sărite. Următorul număr: ${esc(formatNumber(yearOf(today()), plan.nextSequence))}.</p>
    ${plan.warnings.map((warning) => `<p class="warn">${esc(warning)}</p>`).join('')}
    <div class="scroll"><table class="map">${draft.kind === 'clients' ? clientRows : draft.kind === 'products' ? productRows : previewRows}</table></div>
    <button class="btn primary" type="button" data-action="commit-import" ${state.busy ? 'disabled' : ''}>${state.busy || 'Salvează în Drive'}</button>
  </div>`;
}

function currentPlan() {
  const draft = state.importDraft;
  if (!draft) return { invoices: [], clients: [], products: [], skipped: [], warnings: [], nextSequence: 41 };
  return buildImportPlan({
    rows: draft.rows,
    mapping: draft.mapping,
    kind: draft.kind,
    ubl: draft.kind === 'invoices' ? draft.ubl : null,
    existing: {
      invoices: state.data.invoices,
      clients: state.data.clients,
      products: state.data.products,
      nextSequence: state.data.settings.nextSequence,
    },
    options: {
      createClients: draft.createClients,
      createProducts: draft.createProducts,
      defaultStatus: draft.defaultStatus,
    },
  });
}

function readEditorForm() {
  const form = document.getElementById('editorForm');
  const ed = state.editor;
  if (!form || !ed) return;
  ed.clientId = form.clientId.value;
  ed.deliveryDate = form.deliveryDate.value;
  ed.invoiceDate = form.invoiceDate.value;
  ed.dueDate = form.dueDate.value;
  ed.priceMode = form.priceMode.value;
  ed.notes = form.notes.value;
  ed.defaultVat = form.defaultVat.value;
  ed.lines = ed.lines.map((line) => ({
    ...line,
    description: (form.querySelector(`[name="desc-${line.id}"]`) || {}).value || '',
    qty: (form.querySelector(`[name="qty-${line.id}"]`) || {}).value || '',
    unit: (form.querySelector(`[name="unit-${line.id}"]`) || {}).value || 'Stk',
    unitPrice: (form.querySelector(`[name="price-${line.id}"]`) || {}).value || '',
    vat: (form.querySelector(`[name="vat-${line.id}"]`) || {}).value || '21',
  }));
}

function updatePreview() {
  const host = document.getElementById('preview');
  if (!host || !state.editor) return;
  host.innerHTML = previewFrame(draftInvoice());
  fitPaper();
  const hints = document.querySelectorAll('#lines .hint');
  state.editor.lines.forEach((line, index) => {
    if (hints[index]) hints[index].textContent = lineHint(line, state.editor.priceMode);
  });
}

function redrawLines() {
  const host = document.getElementById('lines');
  if (host && state.editor) host.innerHTML = linesHtml(state.editor);
  updatePreview();
}

async function openApp() {
  state.data = await state.backend.loadAll({ settings: { ...DEFAULT_SETTINGS } });
  state.data.settings = { ...DEFAULT_SETTINGS, ...state.data.settings };
  const next = reconcileCounter(state.data.settings, state.data.invoices);
  if (next !== state.data.settings.nextSequence) {
    state.data.settings.nextSequence = next;
    await state.backend.saveSettings(state.data.settings);
  }
  await loadLogo();
  state.gate = 'ready';
  applyRoute();
}

function applyRoute() {
  if (state.gate !== 'ready') return;
  const parts = (location.hash || '#/panou').replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b] = parts;
  state.menu = false;
  if (a === 'facturi' && b === 'nou') {
    state.section = 'editor';
    if (!state.editor) state.editor = blankEditor();
  } else if (a === 'facturi' && b) {
    state.section = 'view';
    state.viewId = decodeURIComponent(b);
  } else if (a === 'facturi') state.section = 'invoices';
  else if (a === 'clienti') state.section = 'clients';
  else if (a === 'produse') state.section = 'products';
  else if (a === 'setari') state.section = 'settings';
  else if (a === 'import') state.section = 'import';
  else state.section = 'dashboard';
  render();
}

function go(hash) {
  if (location.hash === hash) applyRoute();
  else location.hash = hash;
}

async function withBusy(label, fn) {
  state.busy = label;
  render();
  try { await fn(); }
  catch (err) { toast(err.message || 'Nu am putut termina.'); }
  finally { state.busy = ''; render(); }
}

async function saveInvoice() {
  readEditorForm();
  const ed = state.editor;
  const errors = [];
  const client = clientById(ed.clientId);
  if (!client) errors.push('Alege un client.');
  if (!ed.invoiceDate || !ed.dueDate || !ed.deliveryDate) errors.push('Completează toate datele.');
  const lines = ed.lines.filter((line) => String(line.description || '').trim());
  if (!lines.length) errors.push('Adaugă cel puțin o linie cu descriere.');
  lines.forEach((line, index) => {
    if (!(parseEuro(line.qty) > 0)) errors.push(`Linia ${index + 1}: cantitatea trebuie să fie peste zero.`);
  });
  if (client && lines.some((line) => line.vat === 'verlegd') && !client.vat) errors.push('Pentru BTW verlegd, completează numărul de BTW al clientului.');
  const box = document.getElementById('editorErrors');
  if (errors.length) {
    if (box) box.innerHTML = `<div class="warn">${errors.map(esc).join('<br>')}</div>`;
    return;
  }
  await withBusy('Se salvează în Drive…', async () => {
    const isNew = !ed.id;
    let seq = ed.sequence;
    let number = ed.number;
    if (isNew) {
      seq = reconcileCounter(state.data.settings, state.data.invoices);
      const year = yearOf(ed.invoiceDate);
      while (state.data.invoices.some((inv) => inv.number === formatNumber(year, seq))) seq += 1;
      number = formatNumber(year, seq);
    }
    const calc = calculateInvoice({ ...ed, lines });
    const inv = {
      id: ed.id || uid(),
      number,
      sequence: seq,
      status: ed.status || 'concept',
      priceMode: ed.priceMode,
      clientId: client.id,
      client: { name: client.name, address: client.address, country: client.country, vat: client.vat, kbo: client.kbo, email: client.email },
      deliveryDate: ed.deliveryDate,
      invoiceDate: ed.invoiceDate,
      dueDate: ed.dueDate,
      notes: ed.notes,
      lines: calc.lines.map((line) => ({
        id: line.id || uid(),
        description: line.description,
        qty: line.qty,
        unit: line.unit,
        unitPrice: line.unitPrice,
        vat: line.vat,
        productId: line.productId || '',
      })),
      totals: {
        excl: calc.excl, incl: calc.incl, vatByRate: calc.vatByRate, verlegdBase: calc.verlegdBase,
        used: calc.used, priceMode: calc.priceMode, vatUnspecified: 0,
      },
      pdfFileId: ed.pdfFileId || '',
      pdfName: `Factuur-${number.replace('/', '-')}.pdf`,
      attachmentFileId: ed.attachmentFileId || '',
      attachmentName: ed.attachmentName || '',
      imported: !!ed.imported,
      history: [...(ed.history || []), stamp(isNew ? 'created' : 'updated', ed.duplicateOf ? `după ${ed.duplicateOf}` : '')],
      createdAt: ed.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const logo = await loadLogo();
    const qr = paymentQrDataUrl(inv, state.data.settings);
    const bytes = buildInvoicePdf(window.jspdf.jsPDF, inv, state.data.settings, logo, qr);
    const saved = await state.backend.savePdf(inv.pdfName, new Blob([bytes], { type: 'application/pdf' }), inv.pdfFileId || '');
    inv.pdfFileId = saved.id;
    inv.history.push(stamp('pdf'));
    if (isNew) {
      state.data.invoices.push(inv);
      state.data.settings.nextSequence = seq + 1;
      await state.backend.saveSettings(state.data.settings);
    } else {
      const index = state.data.invoices.findIndex((item) => item.id === inv.id);
      state.data.invoices[index] = inv;
    }
    await state.backend.saveInvoices(state.data.invoices);
    dirty = false;
    state.editor = null;
    toast(`Factura ${number} este în Drive.`);
    go(`#/facturi/${inv.id}`);
  });
}

async function mutateInvoice(id, fn) {
  const inv = invoiceById(id);
  if (!inv) return;
  await fn(inv);
  inv.updatedAt = new Date().toISOString();
  await state.backend.saveInvoices(state.data.invoices);
  render();
}

async function fileIdFor(inv) {
  return inv.attachmentFileId || inv.pdfFileId || '';
}

async function ensureLink(inv) {
  const id = await fileIdFor(inv);
  if (!id) throw new Error('Nu există PDF. Salvează factura sau încarcă PDF-ul original.');
  const link = await state.backend.shareFile(id);
  if (!link) throw new Error('Nu am putut obține linkul.');
  return link;
}

function dutchMail(inv, link) {
  const totals = totalsOf(inv);
  const lines = [
    'Goedendag,',
    '',
    `Hierbij factuur ${inv.number}.`,
    link,
    '',
    `Te betalen: ${formatEUR(totals.incl)}`,
    inv.dueDate ? `Vervaldatum: ${formatDutchDate(inv.dueDate)}` : '',
    state.data.settings.iban ? `IBAN: ${formatIban(state.data.settings.iban)}` : '',
    '',
    'Met vriendelijke groet,',
    state.data.settings.companyName || 'BlinckyBill',
  ].filter(Boolean);
  const to = inv.client && inv.client.email ? inv.client.email : '';
  return `mailto:${to}?subject=${encodeURIComponent(`Factuur ${inv.number}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

async function downloadInvoice(inv, which) {
  const id = which === 'generated' ? inv.pdfFileId : await fileIdFor(inv);
  if (!id) throw new Error('Nu există PDF de descărcat.');
  const blob = await state.backend.downloadFile(id);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = (which === 'generated' ? inv.pdfName : inv.attachmentName) || inv.pdfName || `Factuur-${inv.number}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function onFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    return { sheets: [{ name: file.name, rows: parseCsv(await file.text()) }], pdfs: [], ubl: [] };
  }
  if (name.endsWith('.xml')) return { sheets: [], pdfs: [], ubl: parseUbl(await file.text()) };
  if (name.endsWith('.xls') || name.endsWith('.xlsx')) {
    const book = window.XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellDates: true });
    return {
      pdfs: [],
      ubl: [],
      sheets: book.SheetNames.map((sheet) => ({
        name: sheet,
        rows: window.XLSX.utils.sheet_to_json(book.Sheets[sheet], { header: 1, raw: false, defval: '' }),
      })),
    };
  }
  if (name.endsWith('.zip')) {
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const sheets = [];
    const pdfs = [];
    let ubl = [];
    const jobs = [];
    zip.forEach((path, entry) => {
      if (entry.dir) return;
      jobs.push((async () => {
        const lower = path.toLowerCase();
        const base = path.split('/').pop();
        if (lower.endsWith('.pdf')) pdfs.push({ name: base, blob: new Blob([await entry.async('uint8array')], { type: 'application/pdf' }) });
        else if (lower.endsWith('.csv') || lower.endsWith('.txt')) sheets.push({ name: base, rows: parseCsv(await entry.async('string')) });
        else if (lower.endsWith('.xml')) ubl = ubl.concat(parseUbl(await entry.async('string')));
        else if (lower.endsWith('.xls') || lower.endsWith('.xlsx')) {
          const book = window.XLSX.read(await entry.async('arraybuffer'), { type: 'array', cellDates: true });
          book.SheetNames.forEach((sheet) => sheets.push({
            name: `${base} — ${sheet}`,
            rows: window.XLSX.utils.sheet_to_json(book.Sheets[sheet], { header: 1, raw: false, defval: '' }),
          }));
        }
      })());
    });
    await Promise.all(jobs);
    return { sheets, pdfs, ubl };
  }
  throw new Error('Format necunoscut. Folosește CSV, XLS, XLSX, XML sau ZIP.');
}

function setImportSheet(parsed, index) {
  const sheet = parsed.sheets[index];
  const rows = sheet ? sheet.rows : [];
  const kind = parsed.ubl && parsed.ubl.length ? 'invoices' : detectKind(rows[0] || []);
  state.importDraft = {
    ...parsed,
    sheetIndex: index,
    rows,
    kind,
    mapping: suggestMapping(rows[0] || [], kind),
    createClients: true,
    createProducts: false,
    defaultStatus: 'sent',
    pdfOnly: !rows.length && !(parsed.ubl && parsed.ubl.length) && parsed.pdfs.length > 0,
  };
}

async function commitImport() {
  const draft = state.importDraft;
  const plan = currentPlan();
  await withBusy('Se salvează importul…', async () => {
    const pdfByNumber = new Map();
    (draft.pdfs || []).forEach((pdf) => {
      const number = invoiceNumberFromFilename(pdf.name);
      if (number) pdfByNumber.set(normalizeKey(number), pdf);
    });
    for (const client of plan.clients) {
      state.data.clients.push({ ...client, id: uid(), createdAt: new Date().toISOString() });
    }
    for (const product of plan.products) {
      state.data.products.push({ ...product, id: uid(), createdAt: new Date().toISOString() });
    }
    for (const source of plan.invoices) {
      const client = state.data.clients.find((item) => (source.client.vat && item.vat === source.client.vat) || normalizeKey(item.name) === normalizeKey(source.client.name));
      const pdf = pdfByNumber.get(normalizeKey(source.number));
      let attachmentFileId = '';
      let attachmentName = '';
      if (pdf) {
        const saved = await state.backend.savePdf(pdf.name, pdf.blob, '');
        attachmentFileId = saved.id;
        attachmentName = pdf.name;
      }
      state.data.invoices.push({
        id: uid(),
        number: source.number,
        sequence: source.sequence,
        status: source.status,
        priceMode: 'excl',
        clientId: client ? client.id : '',
        client: source.client,
        deliveryDate: source.deliveryDate,
        invoiceDate: source.invoiceDate,
        dueDate: source.dueDate,
        notes: source.notes,
        lines: source.lines.map((line) => ({ ...line, id: uid() })),
        totals: source.totals || undefined,
        pdfFileId: '',
        pdfName: '',
        attachmentFileId,
        attachmentName,
        imported: true,
        history: [stamp('imported', attachmentFileId ? 'cu PDF original' : 'fără PDF')],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    state.data.settings.nextSequence = reconcileCounter(
      { ...state.data.settings, nextSequence: plan.nextSequence },
      state.data.invoices,
    );
    await state.backend.saveClients(state.data.clients);
    await state.backend.saveProducts(state.data.products);
    await state.backend.saveInvoices(state.data.invoices);
    await state.backend.saveSettings(state.data.settings);
    state.importDraft = null;
    toast('Importul este în Drive.');
    go('#/facturi');
  });
}

document.getElementById('app').addEventListener('click', async (event) => {
  const node = event.target.closest('[data-action]');
  if (!node) return;
  const action = node.dataset.action;
  const id = node.dataset.id || '';
  try {
    if (action === 'sign-in') {
      state.error = '';
      state.user = await state.backend.signIn();
      await openApp();
    } else if (action === 'sign-out') {
      state.backend.signOut();
      state.user = null;
      state.data = null;
      state.gate = 'signin';
      dirty = false;
      render();
    } else if (action === 'new-invoice') {
      dirty = false;
      state.editor = blankEditor();
      go('#/facturi/nou');
    } else if (action === 'open-invoice') go(`#/facturi/${id}`);
    else if (action === 'filter-status') { state.filters.status = node.dataset.status; render(); }
    else if (action === 'add-line') {
      readEditorForm();
      state.editor.lines.push(blankLine(state.editor.defaultVat === 'mixed' ? '21' : state.editor.defaultVat));
      dirty = true;
      redrawLines();
    } else if (action === 'remove-line') {
      readEditorForm();
      state.editor.lines = state.editor.lines.filter((line) => line.id !== id);
      if (!state.editor.lines.length) state.editor.lines.push(blankLine('21'));
      dirty = true;
      redrawLines();
    } else if (action === 'save-invoice') await saveInvoice();
    else if (action === 'quick-client') {
      const form = document.getElementById('editorForm');
      const name = form.newName.value.trim();
      if (!name) { toast('Clientul are nevoie de un nume.'); return; }
      const client = {
        id: uid(), name, address: form.newAddress.value.trim(), country: form.newCountry.value.trim(),
        vat: form.newVat.value.replace(/\s+/g, '').toUpperCase(), kbo: form.newKbo.value.replace(/\s+/g, ''),
        email: form.newEmail.value.trim(), createdAt: new Date().toISOString(),
      };
      state.data.clients.push(client);
      await state.backend.saveClients(state.data.clients);
      readEditorForm();
      state.editor.clientId = client.id;
      dirty = true;
      render();
      toast('Client salvat.');
    } else if (action === 'edit-invoice') {
      const inv = invoiceById(id);
      state.editor = editorFromInvoice(inv);
      dirty = false;
      go('#/facturi/nou');
    } else if (action === 'duplicate-invoice') {
      const inv = invoiceById(id);
      const copy = editorFromInvoice(inv);
      const day = today();
      state.editor = {
        ...copy,
        id: '',
        number: '',
        sequence: 0,
        status: 'concept',
        invoiceDate: day,
        deliveryDate: day,
        dueDate: addDays(day, termDays()),
        dueTouched: false,
        deliveryTouched: false,
        pdfFileId: '',
        attachmentFileId: '',
        attachmentName: '',
        duplicateOf: inv.number,
        imported: false,
        history: [],
        createdAt: '',
      };
      dirty = true;
      go('#/facturi/nou');
    } else if (action === 'toggle-menu') { state.menu = !state.menu; render(); }
    else if (action === 'mark-paid' || action === 'mark-sent') {
      await mutateInvoice(id, async (inv) => {
        inv.status = action === 'mark-paid' ? 'paid' : 'sent';
        inv.history = [...(inv.history || []), stamp(action === 'mark-paid' ? 'paid' : 'sent')];
        if (inv.lines && inv.lines.length) {
          const logo = await loadLogo();
          const qr = paymentQrDataUrl(inv, state.data.settings);
          const name = inv.pdfName || `Factuur-${inv.number.replace('/', '-')}.pdf`;
          const bytes = buildInvoicePdf(window.jspdf.jsPDF, inv, state.data.settings, logo, qr);
          const saved = await state.backend.savePdf(name, new Blob([bytes], { type: 'application/pdf' }), inv.pdfFileId || '');
          inv.pdfFileId = saved.id;
          inv.pdfName = name;
        }
      });
    } else if (action === 'email-invoice') {
      const inv = invoiceById(id);
      if (!window.confirm('Se deschide aplicația de e-mail, cu linkul PDF-ului. Factura se marchează trimisă. Oricine are linkul poate deschide PDF-ul.')) return;
      await withBusy('Se pregătește linkul…', async () => {
        const link = await ensureLink(inv);
        inv.history = [...(inv.history || []), stamp('email')];
        if (inv.status === 'concept') {
          inv.status = 'sent';
          inv.history.push(stamp('sent'));
        }
        await state.backend.saveInvoices(state.data.invoices);
        window.location.href = dutchMail(inv, link);
        toast('E-mailul este pregătit.');
      });
    } else if (action === 'download-invoice') {
      await downloadInvoice(invoiceById(id));
    } else if (action === 'share-invoice') {
      const inv = invoiceById(id);
      await withBusy('Se pregătește linkul…', async () => {
        const link = await ensureLink(inv);
        const payload = { title: `Factuur ${inv.number}`, text: `Factuur ${inv.number} van BlinckyBill`, url: link };
        if (navigator.share) await navigator.share(payload);
        else {
          await navigator.clipboard.writeText(link);
          toast('Link copiat.');
        }
        inv.history = [...(inv.history || []), stamp('share')];
        await state.backend.saveInvoices(state.data.invoices);
      });
    } else if (action === 'regen-pdf') {
      const inv = invoiceById(id);
      await withBusy('Se salvează PDF-ul…', async () => {
        if (!inv.lines || !inv.lines.length) throw new Error('Factura importată nu are linii. Editeaz-o sau încarcă PDF-ul original.');
        const logo = await loadLogo();
        const qr = paymentQrDataUrl(inv, state.data.settings);
        const bytes = buildInvoicePdf(window.jspdf.jsPDF, inv, state.data.settings, logo, qr);
        const name = inv.pdfName || `Factuur-${inv.number.replace('/', '-')}.pdf`;
        const saved = await state.backend.savePdf(name, new Blob([bytes], { type: 'application/pdf' }), inv.pdfFileId || '');
        inv.pdfFileId = saved.id;
        inv.pdfName = name;
        inv.history = [...(inv.history || []), stamp('pdf')];
        await state.backend.saveInvoices(state.data.invoices);
        toast('PDF salvat în Drive.');
      });
    } else if (action === 'pick-attachment') document.getElementById('attachmentInput').click();
    else if (action === 'delete-invoice') {
      const inv = invoiceById(id);
      if (!inv || !window.confirm(`Ștergi factura ${inv.number}? PDF-ul ajunge la gunoi în Drive.`)) return;
      await withBusy('Se șterge…', async () => {
        await state.backend.trashFile(inv.pdfFileId);
        await state.backend.trashFile(inv.attachmentFileId);
        state.data.invoices = state.data.invoices.filter((item) => item.id !== inv.id);
        await state.backend.saveInvoices(state.data.invoices);
        toast('Factură ștearsă.');
        go('#/facturi');
      });
    } else if (action === 'edit-client') {
      state.editingClient = id ? { ...clientById(id) } : { country: 'Nederland' };
      render();
    } else if (action === 'cancel-client') { state.editingClient = null; render(); }
    else if (action === 'save-client') {
      const form = document.getElementById('clientForm');
      const name = field(form, 'name').value.trim();
      if (!name) { toast('Numele este obligatoriu.'); return; }
      const recordId = field(form, 'id').value;
      const client = {
        id: recordId || uid(),
        name,
        address: field(form, 'address').value.trim(),
        country: field(form, 'country').value.trim(),
        vat: field(form, 'vat').value.replace(/\s+/g, '').toUpperCase(),
        kbo: field(form, 'kbo').value.replace(/\s+/g, ''),
        email: field(form, 'email').value.trim(),
        createdAt: (clientById(recordId) || {}).createdAt || new Date().toISOString(),
      };
      const index = state.data.clients.findIndex((item) => item.id === client.id);
      if (index >= 0) state.data.clients[index] = client;
      else state.data.clients.push(client);
      await state.backend.saveClients(state.data.clients);
      state.editingClient = null;
      toast('Client salvat.');
      render();
    } else if (action === 'delete-client') {
      if (!window.confirm('Ștergi clientul? Facturile deja făcute își păstrează copia.')) return;
      state.data.clients = state.data.clients.filter((client) => client.id !== id);
      await state.backend.saveClients(state.data.clients);
      render();
    } else if (action === 'edit-product') {
      state.editingProduct = id ? { ...(state.data.products.find((product) => product.id === id)) } : { unit: 'Stk', vat: '21', unitPrice: '' };
      render();
    } else if (action === 'cancel-product') { state.editingProduct = null; render(); }
    else if (action === 'seed-product') {
      state.editingProduct = { name: node.dataset.name, unit: node.dataset.unit, unitPrice: '', vat: '21' };
      render();
    } else if (action === 'save-product') {
      const form = document.getElementById('productForm');
      const name = field(form, 'name').value.trim();
      if (!name) { toast('Numele este obligatoriu.'); return; }
      const product = {
        id: field(form, 'id').value || uid(),
        name,
        unit: field(form, 'unit').value.trim() || 'Stk',
        unitPrice: parseEuro(field(form, 'unitPrice').value),
        vat: field(form, 'vat').value,
        createdAt: new Date().toISOString(),
      };
      const index = state.data.products.findIndex((item) => item.id === product.id);
      if (index >= 0) state.data.products[index] = product;
      else state.data.products.push(product);
      await state.backend.saveProducts(state.data.products);
      state.editingProduct = null;
      toast('Produs salvat.');
      render();
    } else if (action === 'delete-product') {
      state.data.products = state.data.products.filter((product) => product.id !== id);
      await state.backend.saveProducts(state.data.products);
      render();
    } else if (action === 'save-settings') {
      const form = document.getElementById('settingsForm');
      const seq = sequenceOf(field(form, 'nextNumber').value) || Number(field(form, 'nextNumber').value);
      if (!(seq > 0)) { toast('Numărul următor nu este valid.'); return; }
      const file = field(form, 'logo').files && field(form, 'logo').files[0];
      await withBusy('Se salvează…', async () => {
        let logoFileId = state.data.settings.logoFileId || '';
        if (file) {
          const saved = await state.backend.savePdf(file.name || 'logo.png', file, logoFileId);
          logoFileId = saved.id;
          state.logoData = null;
        }
        state.data.settings = {
          ...state.data.settings,
          companyName: field(form, 'companyName').value.trim(),
          addressLine1: field(form, 'addressLine1').value.trim(),
          addressLine2: field(form, 'addressLine2').value.trim(),
          country: field(form, 'country').value.trim(),
          vatId: field(form, 'vatId').value.trim(),
          kvk: field(form, 'kvk').value.trim(),
          phone: field(form, 'phone').value.trim(),
          email: field(form, 'email').value.trim(),
          iban: formatIban(field(form, 'iban').value),
          bic: field(form, 'bic').value.trim().toUpperCase(),
          paymentQr: field(form, 'paymentQr').checked,
          paymentTermDays: Math.max(0, Number(field(form, 'paymentTermDays').value) || 30),
          nextSequence: Math.round(seq),
          detailsConfirmed: field(form, 'detailsConfirmed').checked,
          logoFileId,
        };
        state.data.settings.nextSequence = reconcileCounter(state.data.settings, state.data.invoices);
        await state.backend.saveSettings(state.data.settings);
        await loadLogo();
        toast('Setări salvate.');
      });
    } else if (action === 'commit-import') await commitImport();
    else if (action === 'attach-existing') {
      await withBusy('Se atașează PDF-urile…', async () => {
        let count = 0;
        for (const pdf of state.importDraft.pdfs || []) {
          const number = invoiceNumberFromFilename(pdf.name);
          const inv = (state.data.invoices || []).find((item) => normalizeKey(item.number) === normalizeKey(number));
          if (!inv || inv.attachmentFileId) continue;
          const saved = await state.backend.savePdf(pdf.name, pdf.blob, '');
          inv.attachmentFileId = saved.id;
          inv.attachmentName = pdf.name;
          inv.history = [...(inv.history || []), stamp('attachment', pdf.name)];
          count += 1;
        }
        await state.backend.saveInvoices(state.data.invoices);
        toast(count ? `${count} PDF-uri atașate.` : 'Niciun PDF nu se potrivește cu o factură salvată.');
      });
    }
  } catch (err) {
    if (err && err.message === 'denied') {
      state.gate = 'denied';
      state.deniedEmail = err.email || '';
      state.data = null;
      render();
      return;
    }
    if (err && err.name === 'AbortError') return;
    toast(err.message || 'A apărut o problemă.');
  }
});

document.getElementById('app').addEventListener('input', (event) => {
  if (event.target.id === 'invoiceSearch') { state.filters.q = event.target.value; render(); return; }
  if (event.target.id === 'clientSearch') { state.clientQuery = event.target.value; render(); return; }
  if (event.target.id === 'productSearch') { state.productQuery = event.target.value; render(); return; }
  if (!event.target.closest('#editorForm')) return;
  const form = document.getElementById('editorForm');
  if (event.target.name === 'invoiceDate') {
    if (!state.editor.dueTouched) form.dueDate.value = addDays(event.target.value, termDays());
    if (!state.editor.deliveryTouched) form.deliveryDate.value = event.target.value;
  }
  if (event.target.name === 'dueDate') state.editor.dueTouched = true;
  if (event.target.name === 'deliveryDate') state.editor.deliveryTouched = true;
  readEditorForm();
  dirty = true;
  updatePreview();
});

document.getElementById('app').addEventListener('change', async (event) => {
  const target = event.target;
  if (target.id === 'period') { state.filters.period = target.value; render(); return; }
  if (target.id === 'clientFilter') { state.filters.clientId = target.value; render(); return; }
  if (target.id === 'sort') { state.filters.sort = target.value; render(); return; }
  if (target.id === 'listView') { state.filters.view = target.value; render(); return; }
  if (target.id === 'clientSort') { state.clientSort = target.value; render(); return; }
  if (target.id === 'importFile' && target.files && target.files[0]) {
    try {
      const parsed = await onFile(target.files[0]);
      setImportSheet(parsed, 0);
      render();
    } catch (err) { toast(err.message); }
    return;
  }
  if (target.id === 'importSheet') { setImportSheet(state.importDraft, Number(target.value)); render(); return; }
  if (target.id === 'importKind') {
    state.importDraft.kind = target.value;
    state.importDraft.mapping = suggestMapping((state.importDraft.rows[0] || []), target.value);
    render();
    return;
  }
  if (target.id === 'importStatus') { state.importDraft.defaultStatus = target.value; render(); return; }
  if (target.id === 'createClients') { state.importDraft.createClients = target.checked; render(); return; }
  if (target.id === 'createProducts') { state.importDraft.createProducts = target.checked; render(); return; }
  if (target.dataset.map && state.importDraft) {
    state.importDraft.mapping[target.dataset.map] = Number(target.value);
    render();
    return;
  }
  if (target.id === 'attachmentInput' && target.files && target.files[0]) {
    const inv = invoiceById(state.viewId);
    const file = target.files[0];
    await withBusy('Se încarcă PDF-ul…', async () => {
      const saved = await state.backend.savePdf(file.name, file, inv.attachmentFileId || '');
      inv.attachmentFileId = saved.id;
      inv.attachmentName = file.name;
      inv.history = [...(inv.history || []), stamp('attachment', file.name)];
      await state.backend.saveInvoices(state.data.invoices);
      toast('PDF original salvat în Drive.');
    });
    return;
  }
  if (!target.closest('#editorForm') || !state.editor) return;
  if (target.name === 'defaultVat' && target.value) {
    readEditorForm();
    state.editor.lines.forEach((line) => { line.vat = target.value; });
    dirty = true;
    redrawLines();
    return;
  }
  if (target.name && target.name.startsWith('product-')) {
    const lineId = target.name.slice('product-'.length);
    const product = (state.data.products || []).find((item) => item.id === target.value);
    readEditorForm();
    const line = state.editor.lines.find((item) => item.id === lineId);
    if (product && line) {
      line.description = product.name;
      line.unit = product.unit || 'Stk';
      line.vat = product.vat || '21';
      line.unitPrice = String(priceForMode(Number(product.unitPrice) || 0, line.vat, state.editor.priceMode)).replace('.', ',');
      line.productId = product.id;
      dirty = true;
      redrawLines();
    }
  }
});

window.addEventListener('hashchange', () => {
  if (ignoreHash) { ignoreHash = false; return; }
  if (dirty && state.section === 'editor') {
    if (!window.confirm('Renunți la modificările nesalvate?')) {
      ignoreHash = true;
      location.hash = '#/facturi/nou';
      return;
    }
    dirty = false;
    state.editor = null;
  }
  applyRoute();
});

window.addEventListener('resize', fitPaper);

async function boot() {
  state.config = window.MONTAJE_CONFIG || { googleClientId: '', allowedEmails: [] };
  state.backend = createBackend(state.config);
  if (backendMode() !== 'google') {
    try {
      state.user = await state.backend.signIn();
      await openApp();
    } catch (err) {
      state.gate = err && err.message === 'denied' ? 'denied' : 'signin';
      state.deniedEmail = err && err.email || '';
      state.error = state.gate === 'denied' ? '' : (err.message || '');
      render();
    }
    return;
  }
  state.gate = 'signin';
  render();
}

boot();
