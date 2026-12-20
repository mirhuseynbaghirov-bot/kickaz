require('dotenv').config();
const path = require('path'), express = require('express'), helmet = require('helmet'),
  compression = require('compression'), rateLimit = require('express-rate-limit'), cfg = require('./config');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
  fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:', 'https://media.api-sports.io'],
  connectSrc: ["'self'"], workerSrc: ["'self'"], manifestSrc: ["'self'"] } } }));
app.use(compression());
const icon = require('./icons');
app.get('/icons/icon-:size.png', (req, res) => {
  const s = parseInt(req.params.size, 10);
  if (![180, 192, 512].includes(s)) return res.sendStatus(404);
  res.type('png').set('Cache-Control', 'public, max-age=604800').send(icon(s));
});
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 90, standardHeaders: true, legacyHeaders: false }));
app.use('/api', require('./routes/api'));
app.use(express.static(path.join(__dirname, '../public'), { maxAge: '1h', extensions: ['html'] }));
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ ok: false, error: 'Server xətası' }); });
const port = process.env.PORT || 3000;
if (require.main === module) app.listen(port, () => console.log(`KickAz işləyir: http://localhost:${port}  (plan: ${cfg.planName}, gündə ${cfg.daily} sorğu)`));
module.exports = app;
