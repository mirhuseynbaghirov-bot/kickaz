// API-Football müştərisi: cache, təkrar sorğu birləşdirmə, limit qoruması, köhnə məlumat ehtiyatı.
const cfg = require('../config'), cache = require('../cache/store'), usage = require('./usage');
const inflight = new Map();
let minuteStamp = [];

function minuteOk() {
  const now = Date.now(); minuteStamp = minuteStamp.filter(t => now - t < 60000);
  return minuteStamp.length < cfg.perMinute;
}
async function call(path, params, ttl) {
  const qs = new URLSearchParams(params).toString();
  const key = path + '?' + qs;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) { usage.hit(); return { data: cached.data, updatedAt: cached.at, stale: false }; }
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    const fallback = cached && Date.now() - cached.at < cfg.staleMax ? { data: cached.data, updatedAt: cached.at, stale: true } : null;
    if (!process.env.API_FOOTBALL_KEY) throw Object.assign(new Error('API açarı .env faylında yoxdur'), { code: 'NO_KEY' });
    if (!usage.canSpend() || !minuteOk()) {
      if (fallback) return { ...fallback, reason: 'limit' };
      throw Object.assign(new Error('Gündəlik limit qoruması aktivdir'), { code: 'LIMIT' });
    }
    minuteStamp.push(Date.now());
    try {
      const r = await fetch(cfg.base + key, { headers: { 'x-apisports-key': process.env.API_FOOTBALL_KEY }, signal: AbortSignal.timeout(10000) });
      const remaining = parseInt(r.headers.get('x-ratelimit-requests-remaining'), 10);
      const body = await r.json();
      const apiErr = body.errors && (Array.isArray(body.errors) ? body.errors.length : Object.keys(body.errors).length);
      if (!r.ok || apiErr) throw new Error(JSON.stringify(body.errors) || ('HTTP ' + r.status));
      usage.record(key, true, remaining);
      cache.set(key, body.response, typeof ttl === 'function' ? ttl(body.response) : ttl);
      return { data: body.response, updatedAt: Date.now(), stale: false };
    } catch (e) {
      usage.record(key, false, null, String(e.message).slice(0, 200));
      if (fallback) return { ...fallback, reason: 'error' };
      throw e;
    }
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
module.exports = { call };
