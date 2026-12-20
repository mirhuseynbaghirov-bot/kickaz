// PWA ikonlarını (PNG) server özü çəkir. Şəkil faylı yükləmək lazım deyil.
const zlib = require('zlib');
const cache = {};
const table = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const cov = d => Math.max(0, Math.min(1, 0.5 - d));
function make(size) {
  if (cache[size]) return cache[size];
  const cx = size / 2, cy = size / 2, R = size * 0.28, th = size * 0.04, lw = size * 0.035, dot = size * 0.065;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dist = Math.hypot(dx, dy);
      const ring = cov(Math.abs(dist - R) - th / 2);
      const line = Math.abs(dy) <= R ? cov(Math.abs(dx) - lw / 2) : 0;
      const d = cov(dist - dot);
      const a = Math.max(ring, line, d);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = Math.round(9 + (229 - 9) * a); raw[o + 1] = Math.round(9 + (9 - 9) * a);
      raw[o + 2] = Math.round(9 + (37 - 9) * a); raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return cache[size] = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
module.exports = make;