import { footerLine, paymentBoxModel } from './epc.js';
import {
  calculateInvoice,
  formatDutchDate,
  formatEUR,
  formatIban,
  formatQtyUnit,
  totalsOf,
  vatLabel,
} from './money.js';

function linesOf(text) {
  return String(text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

export function companyBlock(settings) {
  const s = settings || {};
  const rows = [];
  if (s.vatId) rows.push(['BTW ID-nummer', s.vatId]);
  if (s.kvk) rows.push(['KVK-nummer', s.kvk]);
  if (s.phone) rows.push(['Tel.:', s.phone]);
  if (s.email) rows.push(['E-mail', s.email]);
  return {
    name: s.companyName || 'BlinckyBill',
    street: s.addressLine1 || '',
    city: s.addressLine2 || '',
    country: s.country || '',
    rows,
  };
}

export function clientBlock(client) {
  const c = client || {};
  const dutch = /nederland|netherlands|^nl$/i.test(c.country || '');
  const ids = [];
  if (c.vat) ids.push(['BTW-nummer', c.vat]);
  if (c.kbo) ids.push([dutch ? 'KVK-nummer' : 'KBO-nummer', c.kbo]);
  return {
    name: c.name || '',
    lines: [...linesOf(c.address), c.country].filter(Boolean),
    ids,
  };
}

function vatRows(totals, client) {
  const rows = [];
  const used = totals.used || {};
  if (used['21'] || (totals.vatByRate && totals.vatByRate['21'])) {
    rows.push({ label: 'BTW 21%', cents: totals.vatByRate['21'] || 0 });
  }
  if (used['9'] || (totals.vatByRate && totals.vatByRate['9'])) {
    rows.push({ label: 'BTW 9%', cents: totals.vatByRate['9'] || 0 });
  }
  if (used['0']) {
    rows.push({ label: 'BTW 0%', cents: (totals.vatByRate && totals.vatByRate['0']) || 0 });
  }
  if (totals.vatUnspecified) {
    rows.push({ label: 'BTW', cents: totals.vatUnspecified });
  }
  if (used.verlegd || totals.verlegdBase) {
    const vat = client && client.vat ? String(client.vat).replace(/\s+/g, '').toUpperCase() : '';
    rows.push({
      label: vat ? `BTW verlegd naar ${vat}` : 'BTW verlegd',
      cents: null,
      note: true,
    });
  }
  return rows;
}

export function presentInvoice(inv, settings) {
  const totals = totalsOf(inv);
  const calcLines = (inv.lines && inv.lines.length) ? calculateInvoice(inv).lines : [];
  const sourceLines = calcLines.length ? calcLines : (totals.lines || []);
  return {
    number: inv.number || '',
    company: companyBlock(settings),
    client: clientBlock(inv.client),
    delivery: formatDutchDate(inv.deliveryDate),
    invoiceDate: formatDutchDate(inv.invoiceDate),
    due: formatDutchDate(inv.dueDate),
    iban: formatIban(settings && settings.iban),
    notes: inv.notes || '',
    payment: (settings && settings.paymentNotice) || '',
    lines: sourceLines.map((line) => ({
      description: line.description || '',
      qtyUnit: formatQtyUnit(line.qty, line.unit),
      unitPrice: formatEUR(line.unitExcl != null ? line.unitExcl : 0),
      excl: formatEUR(line.excl || 0),
      vat: vatLabel(line.vat),
    })),
    totalExcl: formatEUR(totals.excl || 0),
    totalDue: formatEUR(totals.incl || 0),
    vatRows: vatRows(totals, inv.client),
    totals,
    linesMissing: !(inv.lines && inv.lines.length),
    paymentBox: paymentBoxModel(inv, settings, totals),
    footer: footerLine(settings),
  };
}
