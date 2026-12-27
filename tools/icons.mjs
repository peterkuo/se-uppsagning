// Original calendar-and-notice emblem for SE LAS Notice & Lease Date.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(nx, ny, x0, y0, x1, y1, r) {
  if (nx < x0 || nx > x1 || ny < y0 || ny > y1) return false;
  const cx = nx < x0 + r ? x0 + r : nx > x1 - r ? x1 - r : nx;
  const cy = ny < y0 + r ? y0 + r : ny > y1 - r ? y1 - r : ny;
  const dx = nx - cx;
  const dy = ny - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      let color = 0x2f5243; // Nordic spruce green base

      const inCard = inRoundedRect(nx, ny, 0.2, 0.22, 0.8, 0.8, 0.08);
      const inHeader = inRoundedRect(nx, ny, 0.2, 0.22, 0.8, 0.36, 0.06);
      const inPegL = inRoundedRect(nx, ny, 0.32, 0.15, 0.38, 0.26, 0.025);
      const inPegR = inRoundedRect(nx, ny, 0.62, 0.15, 0.68, 0.26, 0.025);

      if (inPegL || inPegR) {
        color = 0xf5f3ec;
      } else if (inCard) {
        if (inHeader && ny < 0.36) {
          color = 0xc59234; // Warm Swedish gold top bar
        } else {
          color = 0xf5f3ec; // Warm archival paper body
          // Two timeline bars inside calendar
          const barWork = inRoundedRect(nx, ny, 0.28, 0.45, 0.58, 0.53, 0.025);
          const barLease = inRoundedRect(nx, ny, 0.34, 0.60, 0.72, 0.68, 0.025);
          if (barWork) color = 0x2f5243;
          if (barLease) color = 0x3b5e7a;
        }
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
