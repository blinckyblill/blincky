import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEpcPayload, paymentQrPayload, shouldShowPaymentQr } from './epc.js';
import {
  calculateInvoice,
  displayStatus,
  formatEUR,
  formatNumber,
  formatQtyUnit,
  hourNote,
  invoiceNumberFromFilename,
  isAllowedEmail,
  parseEuro,
  reconcileCounter,
  sequenceOf,
} from './money.js';
import { buildImportPlan, parseCsv, parseUbl, suggestMapping } from './import.js';
import { presentInvoice } from './present.js';

test('parses Dutch and international amounts', () => {
  assert.equal(parseEuro('1.920,50'), 1920.5);
  assert.equal(parseEuro('1920.50'), 1920.5);
  assert.equal(parseEuro('EUR 55,00'), 55);
});

test('rounds each line to cents before summing', () => {
  const result = calculateInvoice({
    priceMode: 'excl',
    lines: [
      { description: 'A', qty: 1, unit: 'Stk', unitPrice: '563,00', vat: 'verlegd' },
      { description: 'B', qty: 1, unit: 'Stk', unitPrice: 395, vat: 'verlegd' },
      { description: 'C', qty: 16, unit: 'Uur', unitPrice: 55, vat: 'verlegd' },
      { description: 'D', qty: '1,50', unit: 'Uur', unitPrice: '55,00', vat: 'verlegd' },
    ],
  });
  assert.equal(result.excl, 192050);
  assert.equal(result.incl, 192050);
  assert.equal(result.verlegdBase, 192050);
  assert.equal(formatEUR(result.incl), 'EUR 1.920,50');
});

test('inclusive prices and mixed rates round back to the entered gross', () => {
  const incl = calculateInvoice({
    priceMode: 'incl',
    lines: [{ qty: 1, unitPrice: '10,00', vat: '21', unit: 'Stk' }],
  });
  assert.equal(incl.lines[0].excl, 826);
  assert.equal(incl.lines[0].vatAmount, 174);
  assert.equal(incl.lines[0].incl, 1000);

  const mixed = calculateInvoice({
    priceMode: 'excl',
    lines: [
      { qty: 1, unitPrice: 100, vat: '21', unit: 'Stk' },
      { qty: 1, unitPrice: 100, vat: '9', unit: 'Stk' },
      { qty: 1, unitPrice: 50, vat: 'verlegd', unit: 'Uur' },
    ],
  });
  assert.equal(mixed.vatByRate['21'], 2100);
  assert.equal(mixed.vatByRate['9'], 900);
  assert.equal(mixed.verlegdBase, 5000);
  assert.equal(mixed.incl, 28000);
});

test('hour quantities read like the sample', () => {
  assert.equal(hourNote(16), '16uur');
  assert.equal(hourNote(1.5), '1uur 30min');
  assert.equal(formatQtyUnit(16, 'Uur'), '16.00 Uur (16uur)');
  assert.equal(formatQtyUnit(1.5, 'Uur'), '1.50 Uur (1uur 30min)');
  assert.equal(formatQtyUnit(1, 'Stk'), '1.00 Stk');
});

test('counter continues after the highest number and stays at 41 when empty', () => {
  assert.equal(sequenceOf('2026/0040'), 40);
  assert.equal(formatNumber(2026, 41), '2026/0041');
  assert.equal(reconcileCounter({ nextSequence: 41 }, []), 41);
  assert.equal(reconcileCounter({ nextSequence: 41 }, [{ number: '2026/0088' }]), 89);
  assert.equal(reconcileCounter({ nextSequence: 10 }, []), 10);
});

test('allowlist is exact and fails closed', () => {
  const list = ['contactblinckybill@gmail.com'];
  assert.equal(isAllowedEmail(' ContactBlinckyBill@gmail.com ', list), true);
  assert.equal(isAllowedEmail('other@gmail.com', list), false);
  assert.equal(isAllowedEmail('contactblinckybill@gmail.com', []), false);
});

test('status becomes overdue only after the due date', () => {
  assert.equal(displayStatus({ status: 'sent', dueDate: '2026-12-01' }, '2026-12-06'), 'overdue');
  assert.equal(displayStatus({ status: 'sent', dueDate: '2026-12-20' }, '2026-12-06'), 'sent');
  assert.equal(displayStatus({ status: 'paid', dueDate: '2026-01-01' }, '2026-12-06'), 'paid');
  assert.equal(displayStatus({ status: 'concept', dueDate: '2020-01-01' }, '2026-12-06'), 'concept');
});

test('csv import groups lines, skips duplicates and lifts the counter', () => {
  const csv = [
    'Factuurnummer;Factuurdatum;Vervaldatum;Klant;BTW-nummer;Omschrijving;Aantal;Eenheid;Prijs;Totaal excl;Te betalen;Status',
    '2026/0038;29-11-2026;29-12-2026;Voorbeeld BV;BE0000000097;Keukenmontage;1;Stk;100,00;155,00;155,00;Betaald',
    '2026/0038;29-11-2026;29-12-2026;Voorbeeld BV;BE0000000097;Service;1,5;Uur;50,00;155,00;155,00;Betaald',
    '2026/0040;01-12-2026;31-12-2026;Voorbeeld BV;BE0000000097;Service;2;Uur;50,00;100,00;100,00;Verzonden',
    '2026/0040;01-12-2026;31-12-2026;Voorbeeld BV;BE0000000097;Service;2;Uur;50,00;100,00;100,00;Verzonden',
  ].join('\n');
  const rows = parseCsv(csv);
  const mapping = suggestMapping(rows[0], 'invoices');
  assert.equal(mapping.number, 0);
  assert.equal(mapping.clientVat > 0, true);
  const plan = buildImportPlan({
    rows,
    mapping,
    kind: 'invoices',
    existing: { invoices: [{ number: '2026/0038' }], clients: [], products: [], nextSequence: 41 },
    options: { createClients: true, createProducts: false, defaultStatus: 'sent' },
  });
  assert.equal(plan.invoices.length, 1);
  assert.equal(plan.invoices[0].number, '2026/0040');
  assert.equal(plan.invoices[0].lines.length, 2);
  assert.equal(plan.skipped.some((item) => item.key === '2026/0038'), true);
  assert.equal(plan.clients.length, 1);
  assert.equal(plan.clients[0].vat, 'BE0000000097');
  assert.equal(plan.nextSequence, 41);
});

test('ubl invoice exposes the dutch fields used on the document', () => {
  const xml = `<?xml version="1.0"?>
  <Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
    <cbc:ID>2025/0007</cbc:ID>
    <cbc:IssueDate>2025-03-02</cbc:IssueDate>
    <cbc:DueDate>2025-04-01</cbc:DueDate>
    <cac:AccountingCustomerParty><cac:Party>
      <cac:PartyName><cbc:Name>Demo Klant</cbc:Name></cac:PartyName>
      <cac:PostalAddress><cbc:StreetName>Straat 1</cbc:StreetName><cbc:CityName>Gent</cbc:CityName><cbc:PostalZone>9000</cbc:PostalZone></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>BE0123456749</cbc:CompanyID></cac:PartyTaxScheme>
    </cac:Party></cac:AccountingCustomerParty>
    <cac:LegalMonetaryTotal><cbc:TaxExclusiveAmount>80.00</cbc:TaxExclusiveAmount><cbc:PayableAmount>80.00</cbc:PayableAmount></cac:LegalMonetaryTotal>
  </Invoice>`;
  const plan = buildImportPlan({
    ubl: parseUbl(xml),
    kind: 'invoices',
    existing: { nextSequence: 41, invoices: [], clients: [], products: [] },
    options: { createClients: true },
  });
  assert.equal(plan.invoices[0].number, '2025/0007');
  assert.equal(plan.invoices[0].client.name, 'Demo Klant');
  assert.equal(plan.invoices[0].client.vat, 'BE0123456749');
  assert.equal(plan.nextSequence, 41);
  const view = presentInvoice(plan.invoices[0], { companyName: 'BlinckyBill', iban: 'nl66 ingb 0709 5391 85' });
  assert.equal(view.invoiceDate, '02-03-2025');
  assert.equal(view.totalDue, 'EUR 80,00');
  assert.equal(view.iban, 'NL66INGB0709539185');
});

test('EPC payload is a version 002 SEPA credit transfer', () => {
  const payload = buildEpcPayload({
    bic: 'ingbnl2a',
    name: 'BlinckyBill',
    iban: 'NL66 INGB 0709 5391 85',
    amountCents: 192050,
    remittance: 'Factuur 2026/0040',
  });
  assert.equal(payload, [
    'BCD',
    '002',
    '1',
    'SCT',
    'INGBNL2A',
    'BlinckyBill',
    'NL66INGB0709539185',
    'EUR1920.50',
    '',
    '',
    'Factuur 2026/0040',
  ].join('\n'));
  assert.equal(payload.includes('\r'), false);
});

test('the 2KL sample totals EUR 1.920,50 and keeps the QR until it is paid', () => {
  const settings = {
    companyName: 'BlinckyBill',
    iban: 'NL66INGB0709539185',
    paymentQr: true,
  };
  const inv = {
    number: '2026/0040',
    status: 'sent',
    priceMode: 'excl',
    client: { name: '2KL', vat: 'BE0805217091' },
    lines: [
      { description: 'Keukenmontage – Project LIF-ARCH, Blok B2.01', qty: 1, unit: 'Stk', unitPrice: '563,00', vat: 'verlegd' },
      { description: 'Keukenmontage – Project LIF-ARCH, Blok B2.02', qty: 1, unit: 'Stk', unitPrice: '395,00', vat: 'verlegd' },
      { description: 'Service LIF-ARCH, Blok B', qty: 16, unit: 'Uur', unitPrice: '55,00', vat: 'verlegd' },
      { description: 'Daily meeting: dinsdag, woensdag, donderdag', qty: 1.5, unit: 'Uur', unitPrice: '55,00', vat: 'verlegd' },
    ],
  };
  const totals = calculateInvoice(inv);
  assert.equal(formatEUR(totals.incl), 'EUR 1.920,50');
  assert.equal(formatQtyUnit(16, 'Uur'), '16.00 Uur (16uur)');
  assert.equal(shouldShowPaymentQr(inv, settings), true);
  assert.match(paymentQrPayload(inv, settings), /EUR1920\.50\n\n\nFactuur 2026\/0040$/);
  assert.equal(shouldShowPaymentQr({ ...inv, status: 'paid' }, settings), false);
  assert.equal(shouldShowPaymentQr(inv, { ...settings, iban: '' }), false);
  assert.equal(shouldShowPaymentQr(inv, { ...settings, paymentQr: false }), false);
});

test('filenames from a pdf zip map back to invoice numbers', () => {
  assert.equal(invoiceNumberFromFilename('Factuur-2026-0040.pdf'), '2026/0040');
  assert.equal(invoiceNumberFromFilename('2026_11_29-notitie.pdf'), '');
});
