import {
  eurosToCents,
  formatNumber,
  normalizeKey,
  normalizeVat,
  parseDate,
  parseEuro,
  sequenceOf,
} from './money.js';

const INVOICE_FIELDS = [
  ['number', ['factuurnummer', 'factuur nr', 'factuurnr', 'invoice number', 'invoice no', 'nummer', 'nr', 'number']],
  ['invoiceDate', ['factuurdatum', 'invoice date', 'datum', 'date', 'data facturii']],
  ['dueDate', ['vervaldatum', 'vervaldag', 'due date', 'betaaltermijn', 'scadenta', 'scadență']],
  ['deliveryDate', ['leverdatum', 'delivery date', 'data livrarii', 'data livrării']],
  ['clientName', ['klant', 'klantnaam', 'customer', 'debiteur', 'bedrijf', 'client', 'nume client', 'naam klant']],
  ['clientAddress', ['adres', 'address', 'straat', 'adresregel', 'adresa']],
  ['clientPostcode', ['postcode', 'pc', 'zip']],
  ['clientCity', ['plaats', 'woonplaats', 'city', 'stad', 'localitate']],
  ['clientCountry', ['land', 'country', 'tara', 'țară']],
  ['clientVat', ['btw', 'btw-nummer', 'btw nummer', 'vat', 'vat number', 'btw-id', 'tax id', 'numar tva', 'număr tva']],
  ['clientKbo', ['kbo', 'kbo-nummer', 'kbo nummer', 'ondernemingsnummer']],
  ['clientEmail', ['email', 'e-mail', 'mail', 'e-mailadres']],
  ['description', ['omschrijving', 'description', 'dienst', 'product', 'regel', 'artikel']],
  ['qty', ['aantal', 'quantity', 'qty', 'cantitate']],
  ['unit', ['eenheid', 'unit', 'unitate']],
  ['unitPrice', ['prijs', 'eenheidsprijs', 'unit price', 'prijs p.e.', 'prijs p.st.', 'pret', 'preț']],
  ['lineVat', ['btw-tarief', 'btw tarief', 'vat rate', 'tarief', 'cota tva']],
  ['lineExcl', ['excl. btw', 'excl btw', 'bedrag excl', 'netto', 'line amount']],
  ['totalExcl', ['totaal excl', 'totaal excl. btw', 'subtotaal', 'total excl', 'totaal netto']],
  ['vatAmount', ['btw bedrag', 'btw-bedrag', 'vat amount', 'tva']],
  ['totalIncl', ['te betalen', 'totaal incl', 'totaal', 'bruto', 'gross', 'amount', 'total', 'totaalbedrag']],
  ['status', ['status', 'betalingsstatus', 'payment status', 'stare']],
  ['notes', ['opmerkingen', 'opmerking', 'notes', 'notitie', 'observatii']],
];

const CLIENT_FIELDS = [
  ['name', ['naam', 'name', 'klant', 'klantnaam', 'customer', 'bedrijf', 'nume']],
  ['address', ['adres', 'address', 'straat', 'adresa']],
  ['postcode', ['postcode', 'pc', 'zip']],
  ['city', ['plaats', 'woonplaats', 'city', 'stad']],
  ['country', ['land', 'country', 'tara', 'țară']],
  ['vat', ['btw', 'btw-nummer', 'btw nummer', 'vat', 'vat number']],
  ['kbo', ['kbo', 'kbo-nummer', 'ondernemingsnummer']],
  ['email', ['email', 'e-mail', 'mail']],
];

const PRODUCT_FIELDS = [
  ['name', ['product', 'dienst', 'omschrijving', 'naam', 'name', 'description', 'articol']],
  ['unit', ['eenheid', 'unit', 'unitate']],
  ['unitPrice', ['prijs', 'eenheidsprijs', 'price', 'unit price', 'pret', 'preț']],
  ['vat', ['btw', 'btw-tarief', 'vat', 'tarief', 'cota']],
];

function fold(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function scoreHeader(header, aliases) {
  const h = fold(header);
  if (!h) return 0;
  for (const alias of aliases) {
    const a = fold(alias);
    if (h === a) return 100;
    if (h.includes(a) && a.length > 3) return 70;
  }
  return 0;
}

export function suggestMapping(headers, kind) {
  const fields = kind === 'clients' ? CLIENT_FIELDS : kind === 'products' ? PRODUCT_FIELDS : INVOICE_FIELDS;
  const mapping = {};
  const used = new Set();
  for (const [field, aliases] of fields) {
    let best = -1;
    let bestScore = 0;
    headers.forEach((header, index) => {
      if (used.has(index)) return;
      const score = scoreHeader(header, aliases);
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    });
    mapping[field] = bestScore >= 70 ? best : -1;
    if (best >= 0 && bestScore >= 70) used.add(best);
  }
  return mapping;
}

export function detectKind(headers) {
  const invoice = suggestMapping(headers, 'invoices');
  const client = suggestMapping(headers, 'clients');
  const product = suggestMapping(headers, 'products');
  if (invoice.number >= 0) return 'invoices';
  if (product.name >= 0 && product.unitPrice >= 0 && invoice.number < 0 && client.vat < 0) return 'products';
  if (client.name >= 0 && (client.vat >= 0 || client.email >= 0 || client.address >= 0)) return 'clients';
  if (product.name >= 0) return 'products';
  return 'invoices';
}

export function fieldsFor(kind) {
  const fields = kind === 'clients' ? CLIENT_FIELDS : kind === 'products' ? PRODUCT_FIELDS : INVOICE_FIELDS;
  return fields.map(([field]) => field);
}

export function fieldLabel(field) {
  const labels = {
    number: 'Număr factură',
    invoiceDate: 'Data facturii',
    dueDate: 'Scadență',
    deliveryDate: 'Data livrării',
    clientName: 'Client',
    clientAddress: 'Adresă client',
    clientPostcode: 'Cod poștal',
    clientCity: 'Localitate',
    clientCountry: 'Țară',
    clientVat: 'BTW client',
    clientKbo: 'KBO',
    clientEmail: 'E-mail client',
    description: 'Descriere linie',
    qty: 'Cantitate',
    unit: 'Unitate',
    unitPrice: 'Preț unitar',
    lineVat: 'BTW linie',
    lineExcl: 'Sumă linie fără BTW',
    totalExcl: 'Total fără BTW',
    vatAmount: 'Sumă BTW',
    totalIncl: 'De plată',
    status: 'Stare',
    notes: 'Observații',
    name: 'Nume',
    address: 'Adresă',
    postcode: 'Cod poștal',
    city: 'Localitate',
    country: 'Țară',
    vat: 'BTW',
    kbo: 'KBO',
    email: 'E-mail',
    unitPriceNote: 'Preț',
  };
  return labels[field] || field;
}

export function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!src.trim()) return [];
  const first = src.split('\n')[0];
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let q = false;
  for (let i = 0; i < first.length; i++) {
    const c = first[i];
    if (c === '"') q = !q;
    else if (!q && counts[c] != null) counts[c] += 1;
  }
  const delim = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cur = '';
  q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') {
        if (src[i + 1] === '"') { cur += '"'; i += 1; }
        else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cur.trim()); cur = ''; }
    else if (c === '\n') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur.length || row.length) { row.push(cur.trim()); rows.push(row); }
  return rows.filter((r) => r.some((cell) => String(cell || '').trim() !== ''));
}

function tagText(xml, name) {
  const re = new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>([^<]*)</(?:[\\w.-]+:)?${name}>`, 'i');
  const m = xml.match(re);
  return m ? decodeXml(m[1].trim()) : '';
}

function block(xml, name) {
  const re = new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>[\\s\\S]*?</(?:[\\w.-]+:)?${name}>`, 'i');
  const m = xml.match(re);
  return m ? m[0] : '';
}

function blocks(xml, name) {
  const re = new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>[\\s\\S]*?</(?:[\\w.-]+:)?${name}>`, 'gi');
  return xml.match(re) || [];
}

function decodeXml(value) {
  return String(value || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function party(xml) {
  const box = block(xml, 'AccountingCustomerParty') || block(xml, 'BuyerCustomerParty');
  if (!box) return {};
  const address = block(box, 'PostalAddress');
  const street = tagText(address, 'StreetName');
  const extra = tagText(address, 'AdditionalStreetName');
  const city = [tagText(address, 'PostalZone'), tagText(address, 'CityName')].filter(Boolean).join(' ');
  const country = tagText(block(address, 'Country'), 'IdentificationCode') || tagText(address, 'Country');
  return {
    clientName: tagText(box, 'RegistrationName') || tagText(box, 'Name'),
    clientAddress: [street, extra, city].filter(Boolean).join('\n'),
    clientCountry: country === 'BE' ? 'België' : country === 'NL' ? 'Nederland' : country,
    clientVat: tagText(box, 'CompanyID'),
    clientEmail: tagText(box, 'ElectronicMail'),
  };
}

function ublInvoice(xml) {
  const lines = blocks(xml, 'InvoiceLine').map((line) => ({
    description: tagText(block(line, 'Item'), 'Name') || tagText(line, 'Name'),
    qty: tagText(line, 'InvoicedQuantity'),
    unit: /hour|uur|h\b/i.test(tagText(line, 'InvoicedQuantity') + (line.match(/unitCode="([^"]+)"/i) || ['', ''])[1]) || /HUR|HOUR/i.test(line) ? 'Uur' : 'Stk',
    unitPrice: tagText(block(line, 'Price'), 'PriceAmount'),
    lineVat: tagText(line, 'Percent'),
    lineExcl: tagText(line, 'LineExtensionAmount'),
  }));
  const delivery = block(xml, 'Delivery');
  const payment = block(xml, 'PaymentMeans');
  const tax = blocks(xml, 'TaxSubtotal').map((part) => ({
    percent: tagText(part, 'Percent'),
    amount: tagText(part, 'TaxAmount'),
    category: tagText(part, 'ID'),
  }));
  return {
    number: tagText(xml, 'ID'),
    invoiceDate: tagText(xml, 'IssueDate'),
    dueDate: tagText(xml, 'DueDate'),
    deliveryDate: tagText(delivery, 'ActualDeliveryDate'),
    notes: tagText(xml, 'Note'),
    totalExcl: tagText(block(xml, 'LegalMonetaryTotal'), 'TaxExclusiveAmount'),
    totalIncl: tagText(block(xml, 'LegalMonetaryTotal'), 'PayableAmount') || tagText(block(xml, 'LegalMonetaryTotal'), 'TaxInclusiveAmount'),
    vatAmount: tagText(block(xml, 'TaxTotal'), 'TaxAmount'),
    ...party(xml),
    lines,
    tax,
    iban: tagText(payment, 'ID'),
  };
}

export function parseUbl(xml) {
  const src = String(xml || '');
  const parts = blocks(src, 'Invoice');
  const list = parts.length ? parts : (src.includes('Invoice') ? [src] : []);
  return list.map(ublInvoice).filter((inv) => inv.number || inv.clientName || inv.totalIncl);
}

function cell(row, mapping, field) {
  const idx = mapping[field];
  if (idx == null || idx < 0) return '';
  const value = row[idx];
  return value == null ? '' : value;
}

function joinAddress(parts) {
  return parts.map((p) => String(p || '').trim()).filter(Boolean).join('\n');
}

function mapStatus(value, fallback) {
  const s = fold(value);
  if (!s) return fallback || 'sent';
  if (/betaald|paid|platit|platita|oplata|oplătit|bezahlt|opłac|yes/.test(s)) return 'paid';
  if (/concept|draft|ciorna|proforma/.test(s)) return 'concept';
  if (/verval|overdue|achterstall|restant|po terminie|te laat/.test(s)) return 'sent';
  if (/verzond|sent|trimis|open|te betalen|onbetaald|unpaid|await/.test(s)) return 'sent';
  return fallback || 'sent';
}

function clientFromRecord(rec) {
  const address = joinAddress([
    rec.clientAddress,
    [rec.clientPostcode, rec.clientCity].filter(Boolean).join(' '),
  ]);
  return {
    name: String(rec.clientName || '').trim(),
    address,
    country: String(rec.clientCountry || '').trim(),
    vat: String(rec.clientVat || '').replace(/\s+/g, '').toUpperCase(),
    kbo: String(rec.clientKbo || '').replace(/\s+/g, ''),
    email: String(rec.clientEmail || '').trim(),
  };
}

function lineFromRecord(rec) {
  const description = String(rec.description || '').trim();
  const qtyRaw = rec.qty === '' || rec.qty == null ? '' : rec.qty;
  const hasLine = description || qtyRaw !== '' || rec.unitPrice !== '' && rec.unitPrice != null;
  if (!hasLine) return null;
  const vat = normalizeVat(rec.lineVat) || '21';
  return {
    description: description || 'Regel',
    qty: qtyRaw === '' ? 1 : parseEuro(qtyRaw),
    unit: String(rec.unit || '').trim() || 'Stk',
    unitPrice: parseEuro(rec.unitPrice),
    vat,
  };
}

function totalsFromRecords(records, lines) {
  if (lines.length) {
    return null;
  }
  const rec = records[0] || {};
  const excl = eurosToCents(rec.totalExcl || 0);
  const incl = eurosToCents(rec.totalIncl || rec.totalExcl || 0);
  const vatAmount = eurosToCents(rec.vatAmount || 0);
  const vatKey = normalizeVat(rec.lineVat);
  const vatByRate = { '21': 0, '9': 0, '0': 0 };
  let verlegdBase = 0;
  let vatUnspecified = 0;
  const used = { '21': false, '9': false, '0': false, verlegd: false };
  if (vatKey === 'verlegd') {
    verlegdBase = excl || incl;
    used.verlegd = true;
  } else if (vatKey === '21' || vatKey === '9' || vatKey === '0') {
    vatByRate[vatKey] = vatAmount;
    used[vatKey] = true;
  } else if (vatAmount) {
    vatUnspecified = vatAmount;
  }
  return { excl: excl || (incl - vatAmount), incl: incl || excl + vatAmount, vatByRate, verlegdBase, vatUnspecified, used, priceMode: 'excl' };
}

function groupInvoiceRecords(records) {
  const groups = [];
  const index = new Map();
  records.forEach((rec) => {
    const number = String(rec.number || '').trim();
    const key = number ? normalizeKey(number) : `row-${groups.length}`;
    if (number && index.has(key)) groups[index.get(key)].push(rec);
    else {
      index.set(key, groups.length);
      groups.push([rec]);
    }
  });
  return groups;
}

export function recordsFromRows(rows, mapping) {
  if (!rows || rows.length < 2) return [];
  return rows.slice(1).filter((row) => (row || []).some((cell) => String(cell || '').trim() !== '')).map((row) => {
    const rec = {};
    Object.keys(mapping).forEach((field) => { rec[field] = cell(row, mapping, field); });
    return rec;
  });
}

function clientKey(client) {
  if (client.vat) return `vat:${normalizeKey(client.vat)}`;
  return `name:${normalizeKey(client.name)}`;
}

function productKey(product) {
  return `${normalizeKey(product.name)}|${normalizeKey(product.unit || 'stk')}`;
}

export function buildImportPlan({ rows, mapping, kind, existing, options, ubl }) {
  const opts = options || {};
  const have = existing || { invoices: [], clients: [], products: [], nextSequence: 41 };
  const invoices = [];
  const clients = [];
  const products = [];
  const skipped = [];
  const warnings = [];
  const invoiceKeys = new Set((have.invoices || []).map((inv) => normalizeKey(inv.number)));
  const clientKeys = new Set((have.clients || []).map(clientKey));
  const productKeys = new Set((have.products || []).map(productKey));
  let maxSeq = 0;

  const pushClient = (client, origin) => {
    if (!client.name) return;
    const key = clientKey(client);
    if (clientKeys.has(key)) {
      skipped.push({ kind: 'client', key: client.name, reason: 'duplicate' });
      return;
    }
    clientKeys.add(key);
    clients.push({ ...client, origin });
  };

  const pushProduct = (product) => {
    if (!product.name) return;
    const key = productKey(product);
    if (productKeys.has(key)) {
      skipped.push({ kind: 'product', key: product.name, reason: 'duplicate' });
      return;
    }
    productKeys.add(key);
    products.push(product);
  };

  if (kind === 'clients') {
    recordsFromRows(rows, mapping).forEach((rec) => {
      pushClient({
        name: String(rec.name || '').trim(),
        address: joinAddress([rec.address, [rec.postcode, rec.city].filter(Boolean).join(' ')]),
        country: String(rec.country || '').trim(),
        vat: String(rec.vat || '').replace(/\s+/g, '').toUpperCase(),
        kbo: String(rec.kbo || '').replace(/\s+/g, ''),
        email: String(rec.email || '').trim(),
      }, 'file');
    });
  } else if (kind === 'products') {
    recordsFromRows(rows, mapping).forEach((rec) => {
      pushProduct({
        name: String(rec.name || '').trim(),
        unit: String(rec.unit || '').trim() || 'Stk',
        unitPrice: parseEuro(rec.unitPrice),
        vat: normalizeVat(rec.vat) || '21',
      });
    });
  } else {
    const source = ubl || null;
    const groups = source
      ? source.map((inv) => [{ ...inv, lines: inv.lines || [] }])
      : groupInvoiceRecords(recordsFromRows(rows, mapping));
    groups.forEach((group) => {
      const first = group[0];
      const numberRaw = String(first.number || '').trim();
      const seq = sequenceOf(numberRaw);
      if (seq > maxSeq) maxSeq = seq;
      const number = seq ? formatNumber(numberRaw.match(/20\d{2}/)[0], seq) : numberRaw;
      if (!number) {
        warnings.push('Un rând fără număr de factură a fost sărit.');
        return;
      }
      if (invoiceKeys.has(normalizeKey(number))) {
        skipped.push({ kind: 'invoice', key: number, reason: 'duplicate' });
        return;
      }
      invoiceKeys.add(normalizeKey(number));
      const client = clientFromRecord(first);
      const lineItems = [];
      if (source) {
        (first.lines || []).forEach((line) => {
          const built = lineFromRecord(line);
          if (built) lineItems.push(built);
        });
      } else {
        group.forEach((rec) => {
          const built = lineFromRecord(rec);
          if (built) lineItems.push(built);
        });
      }
      const storedTotals = totalsFromRecords([first], lineItems);
      const status = mapStatus(first.status, opts.defaultStatus || 'sent');
      invoices.push({
        number,
        sequence: seq,
        invoiceDate: parseDate(first.invoiceDate),
        dueDate: parseDate(first.dueDate),
        deliveryDate: parseDate(first.deliveryDate) || parseDate(first.invoiceDate),
        status,
        priceMode: 'excl',
        client,
        notes: String(first.notes || '').trim(),
        lines: lineItems,
        totals: storedTotals,
        imported: true,
      });
      if (opts.createClients !== false) pushClient(client, 'invoice');
      if (opts.createProducts && lineItems.length) {
        lineItems.forEach((line) => pushProduct({
          name: line.description,
          unit: line.unit || 'Stk',
          unitPrice: line.unitPrice,
          vat: line.vat,
        }));
      }
    });
  }

  const nextSequence = Math.max(Number(have.nextSequence) || 41, maxSeq ? maxSeq + 1 : 0);
  return { kind, invoices, clients, products, skipped, warnings, nextSequence };
}
