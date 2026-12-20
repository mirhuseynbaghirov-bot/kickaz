// Bütün tənzimləmələr burada. Planı dəyişəndə yalnız .env-də API_PLAN yazın.
const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const PLANS = {
  free:  { daily: 100,    reserve: 12,   liveTtl: 20 * MIN, perMinute: 8 },
  pro:   { daily: 7500,   reserve: 300,  liveTtl: 30 * 1000, perMinute: 250 },
  ultra: { daily: 75000,  reserve: 3000, liveTtl: 15 * 1000, perMinute: 400 }
};
const plan = PLANS[process.env.API_PLAN] ? process.env.API_PLAN : 'free';
module.exports = {
  planName: plan,
  ...PLANS[plan],
  ttl: {
    liveTtl: PLANS[plan].liveTtl,
    today: 30 * MIN,
    future: 6 * HOUR,
    past: 12 * HOUR,
    standings: 6 * HOUR,
    fixtureLive: PLANS[plan].liveTtl,
    fixtureNotStarted: 1 * HOUR,
    fixtureFinished: 30 * DAY
  },
  staleMax: 3 * DAY,
  base: 'https://v3.football.api-sports.io'
};
