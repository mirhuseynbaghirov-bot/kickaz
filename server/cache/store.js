// Yaddaş cache + diskə snapshot. Redis lazım deyil.
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '../../data/cache.json');
const map = new Map();
try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(FILE, 'utf8')))) map.set(k, v); } catch (_) {}
let dirty = false;
setInterval(() => {
  if (!dirty) return; dirty = false;
  fs.writeFile(FILE, JSON.stringify(Object.fromEntries(map)), () => {});
}, 60 * 1000).unref();
module.exports = {
  get(key) { return map.get(key) || null; },
  set(key, data, ttl) { map.set(key, { data, at: Date.now(), expires: Date.now() + ttl }); dirty = true; },
  prune(maxAge) { for (const [k, v] of map) if (Date.now() - v.at > maxAge) map.delete(k); },
  size: () => map.size
};
