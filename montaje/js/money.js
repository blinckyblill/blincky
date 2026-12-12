// Amounts are integer euro cents. Line VAT is rounded per line, then summed.

export const VAT_KEYS = ['21', '9', '0', 'verlegd'];

const VAT_RATES = { '21': 0.21, '9': 0.09, '0': 0, verlegd: 0 };

export function parseEuro(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  let s = String(value ?? '').trim().replace(/\s/g, '').replace(/€/g, '').replace(/eur/ig, '');
  if (!s) return 0;
  const neg = s.startsWith('-') || s.startsWith('(');
  s = s.replace(/^[-(]/, '').replace(/\)$/, '');
  if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return neg ? -n : n;
}

export function eurosToCents(value) {
  const n = typeof value === 'number' ? value : parseEuro(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100 + Math.sign(n) * 1e-8);
}

export function formatCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const euros = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const grouped = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${grouped},${frac}`;
}

export function formatEUR(cents) {
  return `EUR ${formatCents(cents)}`;
}

export function formatQty(qty) {
  const n = Number(qty);
  if (!Number.isFinite(n)) return '0.00';
  const cents = Math.round(Math.abs(n) * 100 + 1e-8);
  const sign = n < 0 ? '-' : '';
  return `${sign}${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export function hourNote(qty) {
  const totalMin = Math.round((Number(qty) || 0) * 60);
  const sign = totalMin < 0 ? '-' : '';
  const abs = Math.abs(totalMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h && m) return `${sign}${h}uur ${m}min`;
  if (h) return `${sign}${h}uur`;
  return `${sign}${m}min`;
}

export function isHourUnit(unit) {
  return String(unit || '').trim().toLowerCase() === 'uur';
}

export function formatQtyUnit(qty, unit) {
  const u = String(unit || '').trim() || 'Stk';
  const q = formatQty(qty);
  if (isHourUnit(u)) return `${q} Uur (${hourNote(qty)})`;
  return `${q} ${u}`;
}

export function parseDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof value === 'number' && value > 20000 && value < 80000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    epoch.setUTCDate(epoch.getUTCDate() + Math.floor(value));
    return epoch.toISOString().slice(0, 10);
  }
  const s = String(value ?? '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

export function formatDutchDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function isoToday(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso, days) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  dt.setDate(dt.getDate() + Number(days || 0));
  return isoToday(dt);
}

export function diffDays(fromIso, toIso) {
  const a = parseDate(fromIso);
  const b = parseDate(toIso);
  if (!a || !b) return 0;
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.round((db - da) / 86400000);
}

export function normalizeVat(value) {
  const s = String(value ?? '').trim().toLowerCase().replace(/\s+/g, '').replace('%', '');
  if (!s) return '';
  if (s.includes('verleg') || s.includes('reverse') || s.includes('intracomm') || s === 'b2b') return 'verlegd';
  if (s === '21' || s.startsWith('21') || s === '0.21' || s === '0,21') return '21';
  if (s === '9' || s.startsWith('9') || s === '0.09' || s === '0,09') return '9';
  if (s === '0' || s.startsWith('0') || s === 'vrij' || s === 'geen') return '0';
  return '';
}

export function vatLabel(key) {
  if (key === 'verlegd') return 'verlegd';
  if (key === '21' || key === '9' || key === '0') return `${key}%`;
  return '';
}

function lineAmounts(line, priceMode) {
  const qty = Number(String(line.qty ?? '').replace(',', '.'));
  const safeQty = Number.isFinite(qty) ? qty : 0;
  const vat = VAT_KEYS.includes(line.vat) ? line.vat : '21';
  const rate = VAT_RATES[vat];
  const unitCents = eurosToCents(line.unitPrice);
  const entered = Math.round(safeQty * unitCents);
  let excl;
  let vatAmount;
  let incl;
  if (priceMode === 'incl' && rate > 0) {
    incl = entered;
    excl = Math.round(incl / (1 + rate));
    vatAmount = incl - excl;
  } else {
    excl = entered;
    vatAmount = Math.round(excl * rate);
    incl = excl + vatAmount;
  }
  const unitExcl = safeQty ? Math.round(excl / safeQty) : (priceMode === 'incl' && rate > 0 ? Math.round(unitCents / (1 + rate)) : unitCents);
  return {
    qty: safeQty,
    unitPrice: parseEuro(line.unitPrice),
    vat,
    excl,
    vatAmount,
    incl,
    unitExcl,
  };
}

export function calculateInvoice(draft) {
  const priceMode = draft && draft.priceMode === 'incl' ? 'incl' : 'excl';
  const lines = ((draft && draft.lines) || []).map((line) => ({
    ...line,
    ...lineAmounts(line, priceMode),
  }));
  const excl = lines.reduce((s, l) => s + l.excl, 0);
  const incl = lines.reduce((s, l) => s + l.incl, 0);
  const vatByRate = { '21': 0, '9': 0, '0': 0 };
  let verlegdBase = 0;
  const used = { '21': false, '9': false, '0': false, verlegd: false };
  for (const l of lines) {
    used[l.vat] = true;
    if (l.vat === 'verlegd') verlegdBase += l.excl;
    else vatByRate[l.vat] += l.vatAmount;
  }
  return { priceMode, lines, excl, incl, vatByRate, verlegdBase, used, vatUnspecified: 0 };
}

export function emptyTotals() {
  return {
    priceMode: 'excl',
    lines: [],
    excl: 0,
    incl: 0,
    vatByRate: { '21': 0, '9': 0, '0': 0 },
    verlegdBase: 0,
    used: { '21': false, '9': false, '0': false, verlegd: false },
    vatUnspecified: 0,
  };
}

export function totalsOf(inv) {
  if (inv && Array.isArray(inv.lines) && inv.lines.length) return calculateInvoice(inv);
  if (inv && inv.totals && typeof inv.totals.excl === 'number') {
    const t = inv.totals;
    return {
      priceMode: t.priceMode || inv.priceMode || 'excl',
      lines: [],
      excl: t.excl || 0,
      incl: t.incl || 0,
      vatByRate: {
        '21': (t.vatByRate && t.vatByRate['21']) || 0,
        '9': (t.vatByRate && t.vatByRate['9']) || 0,
        '0': (t.vatByRate && t.vatByRate['0']) || 0,
      },
      verlegdBase: t.verlegdBase || 0,
      used: t.used || {
        '21': !!((t.vatByRate && t.vatByRate['21'])),
        '9': !!((t.vatByRate && t.vatByRate['9'])),
        '0': !!((t.vatByRate && t.vatByRate['0'])),
        verlegd: !!(t.verlegdBase),
      },
      vatUnspecified: t.vatUnspecified || 0,
    };
  }
  return calculateInvoice(inv || {});
}

export function sequenceOf(number) {
  const s = String(number || '').trim();
  const m = s.match(/(20\d{2})\s*[\/\-]\s*(\d{1,6})/);
  if (!m) return 0;
  return Number(m[2]);
}

export function formatNumber(year, seq) {
  const y = String(year || '').replace(/\D/g, '').slice(0, 4) || '2026';
  const n = Math.max(0, Math.round(Number(seq) || 0));
  return `${y}/${String(n).padStart(4, '0')}`;
}

export function yearOf(iso) {
  const m = String(iso || '').match(/^(\d{4})/);
  return m ? Number(m[1]) : new Date().getFullYear();
}

export function reconcileCounter(settings, invoices) {
  let max = 0;
  for (const inv of invoices || []) {
    const n = sequenceOf(inv && inv.number);
    if (n > max) max = n;
  }
  const configured = Number(settings && settings.nextSequence) || 41;
  return Math.max(configured, max + 1);
}

export function displayStatus(inv, todayIso) {
  const status = inv && inv.status;
  if (status === 'paid') return 'paid';
  if (status === 'concept') return 'concept';
  const today = todayIso || isoToday();
  if (inv && inv.dueDate && inv.dueDate < today) return 'overdue';
  return 'sent';
}

export function formatIban(value) {
  return String(value || '').replace(/\s+/g, '').toUpperCase();
}

export function isAllowedEmail(email, list) {
  const e = String(email || '').trim().toLowerCase();
  if (!e || !Array.isArray(list) || !list.length) return false;
  return list.some((item) => String(item || '').trim().toLowerCase() === e);
}

export function clientIdConfigured(id) {
  const s = String(id || '').trim();
  if (!s) return false;
  if (/inlocuieste|replace|your_google|placeholder/i.test(s)) return false;
  return s.endsWith('.apps.googleusercontent.com');
}

export function normalizeKey(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function invoiceNumberFromFilename(name) {
  const base = String(name || '').replace(/\.[a-z0-9]+$/i, '');
  const labelled = base.match(/(?:factuur|invoice|fact|nr)[^\d]{0,8}(20\d{2})[\s_\-/.]*(\d{3,6})/i);
  const generic = base.match(/(20\d{2})[\s_\-/]+(\d{3,6})/);
  const m = labelled || generic;
  if (!m) return '';
  return formatNumber(m[1], Number(m[2]));
}
