import { formatEUR, formatIban, totalsOf } from './money.js';

function clean(value, max) {
  return String(value || '').replace(/[\r\n\t]+/g, ' ').replace(/ +/g, ' ').trim().slice(0, max);
}

export function formatEpcAmount(cents) {
  const n = Math.abs(Math.round(Number(cents) || 0));
  return `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;
}

// EPC069-12, version 002, UTF-8, SEPA Credit Transfer.
// Empty BIC, purpose and structured reference stay as their own lines.
export function buildEpcPayload({ bic, name, iban, amountCents, remittance }) {
  const lines = [
    'BCD',
    '002',
    '1',
    'SCT',
    clean(bic, 11).toUpperCase().replace(/[^A-Z0-9]/g, ''),
    clean(name, 70),
    formatIban(iban),
    `EUR${formatEpcAmount(amountCents)}`,
    '',
    '',
    clean(remittance, 140),
  ];
  return lines.join('\n');
}

export function shouldShowPaymentQr(inv, settings) {
  if (!settings || settings.paymentQr === false) return false;
  if (!inv || inv.status === 'paid') return false;
  if (!formatIban(settings.iban)) return false;
  return totalsOf(inv).incl > 0;
}

export function paymentQrPayload(inv, settings) {
  if (!shouldShowPaymentQr(inv, settings)) return '';
  return buildEpcPayload({
    bic: settings.bic,
    name: settings.companyName || 'BlinckyBill',
    iban: settings.iban,
    amountCents: totalsOf(inv).incl,
    remittance: `Factuur ${inv.number || ''}`.trim(),
  });
}

export function paymentBoxModel(inv, settings, totals) {
  const boxTotals = totals || totalsOf(inv);
  const iban = formatIban(settings && settings.iban);
  const name = (settings && settings.companyName) || 'BlinckyBill';
  const number = (inv && inv.number) || '';
  const payable = !!(inv && inv.status !== 'paid' && boxTotals.incl > 0);
  const showQr = shouldShowPaymentQr(inv, settings);
  return {
    showQr,
    headline: payable ? `Betaal ${formatEUR(boxTotals.incl)} uiterlijk ${dutchDate(inv.dueDate)}` : '',
    scan: showQr ? 'Scan de code met je bank-app: IBAN, bedrag en factuurnummer staan dan al klaar.' : '',
    transfer: iban ? `Maak over naar IBAN ${iban} t.n.v. ${name}, onder vermelding van ${number}.` : '',
    note: showQr ? 'Let op: niet alle banken ondersteunen de EPC QR.' : '',
  };
}

function dutchDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

export function footerLine(settings) {
  const s = settings || {};
  const address = [s.addressLine1, s.addressLine2].filter(Boolean).join(', ');
  return [
    s.companyName,
    address,
    s.kvk ? `KVK ${s.kvk}` : '',
    s.vatId ? `BTW ${s.vatId}` : '',
    s.iban ? `IBAN ${formatIban(s.iban)}` : '',
  ].filter(Boolean).join(' · ');
}
