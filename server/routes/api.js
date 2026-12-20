const express = require('express'), cfg = require('../config'), api = require('../services/apiFootball'), usage = require('../services/usage');
const r = express.Router();
const LIVE = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT']);
const DONE = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO', 'CANC', 'PST', 'ABD']);
const wrap = fn => (req, res) => fn(req, res).catch(e => {
  const code = e.code === 'LIMIT' ? 429 : e.code === 'NO_KEY' ? 503 : 502;
  res.status(code).json({ ok: false, error: e.message });
});
const send = (res, out, maxAge, shared) => {
  res.set('Cache-Control', `public, max-age=${maxAge}, s-maxage=${out.stale ? 0 : Math.floor(shared / 1000)}`);
  res.json({ ok: true, data: out.data, updatedAt: out.updatedAt, stale: out.stale, reason: out.reason || null });
};

r.get('/live', wrap(async (_q, res) => send(res, await api.call('/fixtures', { live: 'all' }, cfg.ttl.liveTtl), 30, cfg.ttl.liveTtl)));

r.get('/fixtures', wrap(async (req, res) => {
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ ok: false, error: 'Tarix formatı YYYY-MM-DD olmalıdır' });
  const today = new Date().toISOString().slice(0, 10);
  const ttl = date === today ? cfg.ttl.today : date > today ? cfg.ttl.future : cfg.ttl.past;
  send(res, await api.call('/fixtures', { date, timezone: 'Asia/Baku' }, ttl), 60, ttl);
}));

r.get('/fixture/:id', wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ ok: false, error: 'Yanlış matç nömrəsi' });
  const ttl = rows => {
    const st = rows[0] && rows[0].fixture.status.short;
    return LIVE.has(st) ? cfg.ttl.fixtureLive : DONE.has(st) ? cfg.ttl.fixtureFinished : cfg.ttl.fixtureNotStarted;
  };
  const out = await api.call('/fixtures', { id, timezone: 'Asia/Baku' }, ttl);
  send(res, out, 30, ttl(out.data));
}));

r.get('/standings', wrap(async (req, res) => {
  const league = parseInt(req.query.league, 10), season = parseInt(req.query.season, 10);
  if (!league || !season) return res.status(400).json({ ok: false, error: 'league və season lazımdır' });
  send(res, await api.call('/standings', { league, season }, cfg.ttl.standings), 300, cfg.ttl.standings);
}));

r.get('/admin/usage', (req, res) => {
  if (!process.env.ADMIN_TOKEN || req.get('x-admin-token') !== process.env.ADMIN_TOKEN) return res.status(401).json({ ok: false, error: 'İcazə yoxdur' });
  res.set('Cache-Control', 'no-store'); res.json({ ok: true, ...usage.snapshot() });
});
module.exports = r;
