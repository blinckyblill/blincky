import { presentInvoice } from './present.js';

const BAR = [122, 156, 176];
const LABEL = [90, 118, 138];
const INK = [28, 32, 36];
const MUTED = [110, 122, 132];
const HAIR = [214, 222, 228];
const PANEL = [244, 247, 249];

function setFill(doc, rgb) { doc.setFillColor(rgb[0], rgb[1], rgb[2]); }
function setDraw(doc, rgb) { doc.setDrawColor(rgb[0], rgb[1], rgb[2]); }
function setInk(doc, rgb) { doc.setTextColor(rgb[0], rgb[1], rgb[2]); }

function text(doc, value, x, y, opts) {
  doc.text(String(value ?? ''), x, y, opts || {});
}

function wrap(doc, value, width) {
  const lines = doc.splitTextToSize(String(value || ''), width);
  return lines.length ? lines : [''];
}

function ruleBox(doc, x, y, w, h, label, value) {
  setDraw(doc, BAR);
  doc.setLineWidth(0.3);
  doc.rect(x, y, w, h);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  setInk(doc, LABEL);
  text(doc, label, x + 2.4, y + 5);
  doc.setFontSize(10);
  setInk(doc, INK);
  const lines = wrap(doc, value, w - 4.8);
  text(doc, lines[0] || '', x + 2.4, y + 11);
}

export function drawInvoice(doc, inv, settings, logo, qr) {
  const view = presentInvoice(inv, settings);
  const margin = 16;
  const pageW = 210;
  const right = pageW - margin;
  const contentW = right - margin;
  let y = 18;

  doc.setFont('helvetica', 'bold');
  setInk(doc, INK);
  doc.setFontSize(22);
  text(doc, 'Factuur', margin, y + 6);
  doc.setFontSize(11);
  text(doc, `Nr ${view.number}`, margin, y + 13);

  const company = view.company;
  const cx = 78;
  let cy = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  text(doc, company.name, cx, cy + 2);
  cy += 8;
  doc.setFontSize(10);
  if (company.street) { text(doc, company.street, cx, cy); cy += 4.6; }
  if (company.city) { text(doc, company.city, cx, cy); cy += 4.6; }
  doc.setFont('helvetica', 'normal');
  if (company.country) { text(doc, company.country, cx, cy); cy += 5.2; }
  cy += 1.4;
  company.rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    setInk(doc, LABEL);
    text(doc, label, cx, cy);
    setInk(doc, INK);
    text(doc, value, cx + 32, cy);
    cy += 4.3;
  });

  if (logo && logo.dataUrl) {
    const lw = 36;
    const lh = logo.width ? lw * (logo.height / logo.width) : 18;
    try {
      doc.addImage(logo.dataUrl, 'PNG', right - lw, 14, lw, Math.min(lh, 22));
    } catch (err) {
      /* Het logo blijft weg als het bestand niet gelezen kan worden. */
    }
  }

  y = Math.max(cy, 40) + 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  setInk(doc, INK);
  text(doc, 'Factuur voor:', margin, y);
  y += 6;
  const clientTop = y;
  if (view.client.name) {
    doc.setFontSize(11);
    text(doc, view.client.name, margin, y);
    y += 5;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  view.client.lines.forEach((line) => { text(doc, line, margin, y); y += 4.4; });
  y += 1.2;
  view.client.ids.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    setInk(doc, LABEL);
    text(doc, label, margin, y);
    doc.setFont('helvetica', 'bold');
    setInk(doc, INK);
    text(doc, value, margin + 28, y);
    y += 4.6;
  });

  const boxW = (right - 108 - 4) / 3;
  const boxH = 16;
  ruleBox(doc, 108, clientTop - 4, boxW, boxH, 'Leverdatum', view.delivery);
  ruleBox(doc, 108 + boxW + 2, clientTop - 4, boxW, boxH, 'Factuurdatum', view.invoiceDate);
  ruleBox(doc, 108 + (boxW + 2) * 2, clientTop - 4, boxW, boxH, 'Vervaldatum', view.due);
  const row2 = clientTop - 4 + boxH + 2;
  const payW = 42;
  ruleBox(doc, 108, row2, payW, boxH, 'Te betalen', view.totalDue);
  ruleBox(doc, 108 + payW + 2, row2, right - (108 + payW + 2), boxH, 'IBAN', view.iban);
  y = Math.max(y, row2 + boxH) + 10;

  const cols = [
    { label: 'Omschrijving', w: contentW - 102, align: 'left' },
    { label: 'Aantal', w: 40, align: 'right' },
    { label: 'Prijs p.e.', w: 30, align: 'right' },
    { label: 'Excl. BTW', w: 32, align: 'right' },
  ];

  const drawHead = () => {
    setFill(doc, BAR);
    doc.rect(margin, y, contentW, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    setInk(doc, [255, 255, 255]);
    let x = margin;
    cols.forEach((col) => {
      const tx = col.align === 'right' ? x + col.w - 2 : x + 2;
      text(doc, col.label, tx, y + 5.3, { align: col.align });
      x += col.w;
    });
    y += 8;
  };

  const ensure = (need) => {
    if (y + need <= 268) return;
    doc.addPage();
    y = 18;
    drawHead();
  };

  drawHead();
  const body = view.lines.length ? view.lines : [{
    description: view.linesMissing ? 'Geïmporteerde factuur' : '',
    qtyUnit: '',
    unitPrice: '',
    excl: view.totalExcl,
  }];
  body.forEach((line) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const desc = wrap(doc, line.description, cols[0].w - 3);
    const h = Math.max(8, desc.length * 4.2 + 3.2);
    ensure(h);
    setInk(doc, INK);
    desc.forEach((part, i) => text(doc, part, margin + 2, y + 5 + i * 4.2));
    text(doc, line.qtyUnit, margin + cols[0].w + cols[1].w - 2, y + 5, { align: 'right' });
    text(doc, line.unitPrice, margin + cols[0].w + cols[1].w + cols[2].w - 2, y + 5, { align: 'right' });
    text(doc, line.excl, right - 2, y + 5, { align: 'right' });
    y += h;
    setDraw(doc, HAIR);
    doc.setLineWidth(0.2);
    doc.line(margin, y, right, y);
  });

  y += 8;
  const totalsX = 118;
  let ty = y;
  const plainRow = (label, value) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    setInk(doc, MUTED);
    text(doc, label, totalsX, ty);
    setInk(doc, INK);
    text(doc, value, right, ty, { align: 'right' });
    ty += 5.4;
  };
  plainRow('Totaal excl. BTW', view.totalExcl);
  view.vatRows.forEach((item) => {
    if (item.note) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      setInk(doc, INK);
      wrap(doc, item.label, right - totalsX).forEach((part) => { text(doc, part, totalsX, ty); ty += 4.4; });
    } else plainRow(item.label, `EUR ${cents(item.cents)}`);
  });
  ty += 1.5;
  const payY = ty;
  setFill(doc, BAR);
  doc.rect(totalsX, ty - 4.2, 32, 7.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  setInk(doc, [255, 255, 255]);
  text(doc, 'Te betalen', totalsX + 2, ty);
  setInk(doc, INK);
  doc.setFontSize(11);
  text(doc, view.totalDue, right, ty, { align: 'right' });
  setDraw(doc, INK);
  doc.setLineWidth(0.45);
  doc.line(totalsX, ty + 2.4, right, ty + 2.4);
  ty += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setInk(doc, MUTED);
  text(doc, 'Opmerkingen', margin, payY);
  doc.setFontSize(9.5);
  setInk(doc, INK);
  const notes = view.notes ? wrap(doc, view.notes, 90) : [];
  notes.forEach((part, i) => text(doc, part, margin, payY + 5 + i * 4.2));
  y = Math.max(ty, payY + 6 + notes.length * 4.2) + 8;

  const box = view.paymentBox;
  const lines = [box.headline, box.scan, box.transfer, box.note].filter(Boolean);
  if (lines.length) {
    const qrSize = box.showQr && qr ? 28 : 0;
    const textW = contentW - (qrSize ? qrSize + 14 : 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const wrapped = lines.flatMap((line, index) => wrap(doc, line, textW).map((part) => ({ part, index })));
    const textH = wrapped.length * 4.4 + 4;
    const boxHgt = Math.max(qrSize + 10, textH + 6);
    if (y + boxHgt > 272) { doc.addPage(); y = 18; }
    setFill(doc, PANEL);
    setDraw(doc, BAR);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, contentW, boxHgt, 2.2, 2.2, 'FD');
    setFill(doc, BAR);
    doc.rect(margin, y + 2.2, 2.2, boxHgt - 4.4, 'F');
    if (qrSize) {
      try { doc.addImage(qr, 'PNG', margin + 6, y + (boxHgt - qrSize) / 2, qrSize, qrSize); }
      catch (err) { /* Zonder QR blijft de betaaltekst staan. */ }
    }
    let ly = y + 7;
    const tx = margin + (qrSize ? qrSize + 12 : 8);
    wrapped.forEach((item) => {
      const lead = item.index === 0;
      doc.setFont('helvetica', lead ? 'bold' : 'normal');
      doc.setFontSize(lead ? 10.5 : item.index === lines.length - 1 && box.note ? 8 : 9);
      setInk(doc, item.index === lines.length - 1 && box.note ? MUTED : INK);
      text(doc, item.part, tx, ly);
      ly += lead ? 5.2 : 4.3;
    });
    y += boxHgt + 6;
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    setDraw(doc, HAIR);
    doc.setLineWidth(0.3);
    doc.line(margin, 284, right, 284);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    setInk(doc, MUTED);
    const foot = wrap(doc, view.footer, contentW - 28);
    foot.forEach((part, n) => text(doc, part, margin, 288 + n * 3.2));
    text(doc, `Pagina ${i} / ${pages}`, right, 288, { align: 'right' });
  }
}

function cents(value) {
  const n = Math.round(Number(value) || 0);
  const abs = Math.abs(n);
  const grouped = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}${grouped},${String(abs % 100).padStart(2, '0')}`;
}

export function buildInvoicePdf(jsPDF, inv, settings, logo, qr) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  drawInvoice(doc, inv, settings, logo, qr);
  return doc.output('arraybuffer');
}
