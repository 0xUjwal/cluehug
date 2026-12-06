import qrcode from './vendor/qrcode-generator-2.0.4.js';

export function makeQrImage(url) {
  const code = qrcode(0, 'L');
  code.addData(url, 'Byte');
  code.make();
  const count = code.getModuleCount();
  const quietZone = 4;
  const scale = 8;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = (count + quietZone * 2) * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (code.isDark(row, col)) ctx.fillRect((col + quietZone) * scale, (row + quietZone) * scale, scale, scale);
    }
  }
  const image = new Image();
  image.alt = 'QR code for this gift link';
  image.src = canvas.toDataURL('image/png');
  return image;
}
