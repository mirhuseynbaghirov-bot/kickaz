// Gündəlik limit izləyici. UTC gününə görə sıfırlanır (API ilə eyni).
const fs = require('fs'), path = require('path'), cfg = require('../config');
const FILE = path.join(__dirname, '../../data/usage.json');
const day = () => new Date().toISOString().slice(0, 10);
let s = { day: day(), used: 0, remainingApi: null, cacheHits: 0, cacheMisses: 0, errors: 0, recent: [], failed: [], lastOk: null };
try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (o.day === day()) s = o; } catch (_) {}
const save = () => fs.writeFile(FILE, JSON.stringify(s), () => {});
const roll = () => { if (s.day !== day()) s = { ...s, day: day(), used: 0, remainingApi: null, cacheHits: 0, cacheMisses: 0, errors: 0, recent: [], failed: [] }; };
module.exports = {
  canSpend() { roll(); const left = cfg.daily - s.used; return s.remainingApi !== null ? Math.min(left, s.remainingApi) > cfg.reserve : left > cfg.reserve; },
  hit() { roll(); s.cacheHits++; },
  record(endpoint, ok, remaining, msg) {
    roll(); s.cacheMisses++; s.used++;
    if (remaining !== null && !Number.isNaN(remaining)) s.remainingApi = remaining;
    const row = { t: new Date().toISOString(), endpoint, ok };
    s.recent = [row, ...s.recent].slice(0, 25);
    if (ok) s.lastOk = row.t; else { s.errors++; s.failed = [{ ...row, msg }, ...s.failed].slice(0, 15); }
    save();
  },
  snapshot() {
    roll(); const total = s.cacheHits + s.cacheMisses;
    return { plan: cfg.planName, day: s.day, used: s.used, dailyLimit: cfg.daily, remainingApi: s.remainingApi,
      reserve: cfg.reserve, cacheHitPercent: total ? Math.round(s.cacheHits / total * 100) : 0,
      errors: s.errors, lastOk: s.lastOk, recent: s.recent, failed: s.failed };
  }
};
