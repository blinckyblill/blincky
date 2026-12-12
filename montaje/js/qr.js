import { paymentQrPayload } from './epc.js';

function maker() {
  const factory = globalThis.qrcode;
  return typeof factory === 'function' ? factory : null;
}

export function paymentQrDataUrl(inv, settings) {
  const payload = paymentQrPayload(inv, settings);
  const create = maker();
  if (!payload || !create || typeof document === 'undefined') return '';
  const qr = create(0, 'M');
  qr.addData(payload, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const scale = 8;
  const quiet = 4 * scale;
  const size = count * scale + quiet * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000000';
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) ctx.fillRect(quiet + col * scale, quiet + row * scale, scale, scale);
    }
  }
  return canvas.toDataURL('image/png');
}
