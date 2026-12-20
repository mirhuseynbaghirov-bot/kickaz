(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var LEAGUES = { 419: 'Azərbaycan Premyer Liqası', 2: 'UEFA Champions League', 3: 'UEFA Europa League',
    39: 'Premier League', 140: 'La Liga', 78: 'Bundesliga', 135: 'Serie A', 61: 'Ligue 1' };
  var PRIORITY = [419, 2, 3, 39, 140, 78, 135, 61];
  var LIVE = { '1H': 1, HT: 1, '2H': 1, ET: 1, BT: 1, P: 1, LIVE: 1, INT: 1 };
  var DONE = { FT: 1, AET: 1, PEN: 1 };
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/></svg>';

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var hm = function (v) { var d = new Date(v); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  var today = iso(new Date());
  var state = { date: today, league: 0, favOnly: false, fixtures: [], favs: store.get('kickaz:fav', []) };
  var seen = {};

  function load(url) {
    return fetch(url).then(function (r) {
      return r.json().then(function (j) { if (!j.ok) throw new Error(j.error || 'Xəta baş verdi'); return j; });
    }).then(function (j) {
      store.set('kickaz:last:' + url, { u: j.updatedAt, d: j.data });
      return { data: j.data, updated: j.updatedAt, stale: j.stale, offline: false };
    }).catch(function (e) {
      var c = store.get('kickaz:last:' + url, null);
      if (c) return { data: c.d, updated: c.u, stale: true, offline: true };
      throw e;
    });
  }

  function skel(n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="skel"></div>'; return s; }
  function favBtn(id) {
    return '<button class="fav" data-fav="' + id + '" aria-label="Favorit" aria-pressed="' + (state.favs.indexOf(id) > -1) + '">' + STAR + '</button>';
  }
  function minute(f) {
    var st = f.fixture.status.short;
    return st === 'HT' ? 'Fasilə' : (f.fixture.status.elapsed || '') + "'";
  }
  function stateText(f) {
    var st = f.fixture.status.short;
    if (LIVE[st]) return minute(f);
    if (DONE[st]) return 'Bitdi';
    if (st === 'NS' || st === 'TBD') return hm(f.fixture.date);
    if (st === 'PST') return 'Təxirə salındı';
    if (st === 'CANC') return 'Ləğv edildi';
    return st;
  }
  function sc(v) { return v == null ? '-' : v; }

  // ---------- Canlı ----------
  function renderLive(list) {
    var box = $('#live');
    if (!list.length) { box.innerHTML = '<div class="empty" style="flex:1">Hazırda canlı oyun yoxdur.</div>'; return; }
    box.innerHTML = list.map(function (f) {
      var id = f.fixture.id, key = f.goals.home + ':' + f.goals.away;
      var bump = seen[id] && seen[id] !== key ? ' bump' : '';
      seen[id] = key;
      return '<article class="live" data-open="' + id + '"><div class="live-head"><span class="lg">' + esc(f.league.name) + '</span>' +
        '<span class="min"><span class="pulse"></span>' + esc(minute(f)) + '</span>' + favBtn(id) + '</div>' +
        '<div class="live-body"><div class="team"><img src="' + esc(f.teams.home.logo) + '" alt="" loading="lazy">' + esc(f.teams.home.name) + '</div>' +
        '<div class="score"><span class="' + bump + '">' + sc(f.goals.home) + '</span><i>:</i><span class="' + bump + '">' + sc(f.goals.away) + '</span></div>' +
        '<div class="team"><img src="' + esc(f.teams.away.logo) + '" alt="" loading="lazy">' + esc(f.teams.away.name) + '</div></div></article>';
    }).join('');
  }
  function loadLive() {
    load('/api/live').then(function (r) {
      renderLive(r.data);
      $('#liveTime').textContent = (r.offline ? 'Offline. ' : r.stale ? 'Köhnə məlumat. ' : '') + 'Yenilənmə: ' + hm(r.updated);
    }).catch(function (e) {
      $('#live').innerHTML = '<div class="empty" style="flex:1">' + esc(e.message) + '</div>';
      $('#liveTime').textContent = '';
    });
  }

  // ---------- Günün oyunları ----------
  function renderFixtures() {
    var list = state.fixtures.filter(function (f) {
            var fT = store.get('kickaz:favT', []), fL = store.get('kickaz:favL', []);
      var isFav = state.favs.indexOf(f.fixture.id) > -1 || fL.indexOf(f.league.id) > -1 || fT.indexOf(f.teams.home.id) > -1 || fT.indexOf(f.teams.away.id) > -1;
      return (!state.league || f.league.id === state.league) && (!state.favOnly || isFav);
    });
    var box = $('#fixtures');
    if (!list.length) {
      box.innerHTML = '<div class="empty">' + (state.favOnly ? 'Favorit oyun yoxdur. Oyunun, komandanın və ya liqanın ulduzuna basıb əlavə edin.' : 'Bu seçim üçün oyun tapılmadı.') + '</div>';
      return;
    }
    var groups = {};
    list.forEach(function (f) { (groups[f.league.id] = groups[f.league.id] || []).push(f); });
    var ids = Object.keys(groups).map(Number).sort(function (a, b) {
      var x = PRIORITY.indexOf(a), y = PRIORITY.indexOf(b);
      x = x < 0 ? 99 : x; y = y < 0 ? 99 : y;
      return x - y || groups[a][0].league.name.localeCompare(groups[b][0].league.name);
    });
    box.innerHTML = ids.map(function (id) {
      var g = groups[id].sort(function (a, b) { return a.fixture.timestamp - b.fixture.timestamp; }), l = g[0].league;
      return '<section class="group"><div class="group-head"><img src="' + esc(l.logo) + '" alt="" loading="lazy">' + esc(l.name) +
        '<small>' + esc(l.country) + '</small></div>' + g.map(function (f) {
          var on = LIVE[f.fixture.status.short] ? ' on' : '';
          return '<div class="row" data-open="' + f.fixture.id + '"><span class="time' + on + '">' + esc(stateText(f)) + '</span><div class="teams">' +
            '<div><img src="' + esc(f.teams.home.logo) + '" alt="" loading="lazy"><span>' + esc(f.teams.home.name) + '</span></div>' +
            '<div><img src="' + esc(f.teams.away.logo) + '" alt="" loading="lazy"><span>' + esc(f.teams.away.name) + '</span></div></div>' +
            '<div class="sc' + on + '"><span>' + sc(f.goals.home) + '</span><span>' + sc(f.goals.away) + '</span></div>' + favBtn(f.fixture.id) + '</div>';
        }).join('') + '</section>';
    }).join('');
  }
  function loadFixtures() {
    var st = $('#status');
    $('#fixTitle').textContent = state.date === today ? 'Bugünkü oyunlar' : state.date.split('-').reverse().slice(0, 2).join('.') + ' oyunları';
    $('#fixtures').innerHTML = skel(3);
    load('/api/fixtures?date=' + state.date).then(function (r) {
      state.fixtures = r.data; renderFixtures();
      st.className = 'status' + (r.offline || r.stale ? ' warn' : '');
      st.textContent = r.offline ? 'İnternet yoxdur. ' + hm(r.updated) + ' vaxtında saxlanılan məlumat göstərilir.'
        : r.stale ? 'Yeni məlumat alına bilmədi. Son yenilənmə: ' + hm(r.updated)
        : 'Son yenilənmə: ' + hm(r.updated);
    }).catch(function (e) {
      st.className = 'status warn'; st.textContent = '';
      $('#fixtures').innerHTML = '<div class="empty">' + esc(e.message) + '<br><button id="retry">Yenidən cəhd et</button></div>';
    });
  }

  // ---------- Tarix zolağı ----------
  var NAMES = ['Baz', 'B.e', 'Ç.a', 'Çər', 'C.a', 'Cümə', 'Şən'];
  function buildDays() {
    var h = '';
    for (var i = -2; i <= 4; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      h += '<button class="day" data-date="' + iso(d) + '" aria-pressed="' + (i === 0) + '">' + (i === 0 ? 'Bu gün' : NAMES[d.getDay()]) + '<strong>' + d.getDate() + '</strong></button>';
    }
    $('#days').innerHTML = h;
  }

  // ---------- Liqa seçimi ----------
  function buildLeagues() {
    var h = '<button class="opt" data-league="0" aria-pressed="' + !state.league + '">Hamısı</button>';
        PRIORITY.forEach(function (id) {
      h += '<div style="display:flex;align-items:center;gap:6px"><button class="opt" style="flex:1" data-league="' + id + '" aria-pressed="' + (state.league === id) + '">' + esc(LEAGUES[id]) + '</button>' +
        '<a href="/league.html?id=' + id + '" style="color:var(--red);font-weight:700;font-size:13px;padding:8px">Cədvəl</a></div>';
    });
    $('#leagueList').innerHTML = h;
  }

  // ---------- Hadisələr ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.fav) {
      var id = +t.dataset.fav, i = state.favs.indexOf(id);
      if (i > -1) state.favs.splice(i, 1); else state.favs.push(id);
      store.set('kickaz:fav', state.favs);
      var on = state.favs.indexOf(id) > -1;
      document.querySelectorAll('[data-fav="' + id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', on); });
      if (state.favOnly && !on) renderFixtures();
    } else if (t.dataset.date) {
      state.date = t.dataset.date;
      document.querySelectorAll('.day').forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
      loadFixtures();
    } else if (t.dataset.league != null) {
      state.league = +t.dataset.league; buildLeagues(); renderFixtures(); $('#dlg').close();
    } else if (t.id === 'retry') { loadFixtures(); }
    else if (t.id === 'closeDlg') { $('#dlg').close(); }
    else if (t.dataset.tab) {
      var tab = t.dataset.tab;
      document.querySelectorAll('.tab').forEach(function (b) { b.removeAttribute('aria-current'); });
      t.setAttribute('aria-current', 'page');
      var fo = tab === 'fav';
      if (fo !== state.favOnly) { state.favOnly = fo; renderFixtures(); }
      if (tab === 'home' || tab === 'fav') window.scrollTo({ top: 0, behavior: 'smooth' });
      if (tab === 'live') $('#liveSec').scrollIntoView({ behavior: 'smooth' });
      if (tab === 'games') $('#fixSec').scrollIntoView({ behavior: 'smooth' });
      if (tab === 'menu') $('#dlg').showModal();
    }
  });
  document.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
  window.addEventListener('online', function () { loadFixtures(); loadLive(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) loadLive(); });
  setInterval(function () { if (!document.hidden) loadLive(); }, 60000);
  document.addEventListener('click', function (e) {
    if (e.target.closest('button')) return;
    var r = e.target.closest('[data-open]');
    if (r) location.href = '/match.html?id=' + r.dataset.open;
  });
  buildDays(); buildLeagues(); loadFixtures(); loadLive();
})();