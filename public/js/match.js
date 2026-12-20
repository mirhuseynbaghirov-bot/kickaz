(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var id = parseInt(new URLSearchParams(location.search).get('id'), 10);
  var LIVE = { '1H': 1, HT: 1, '2H': 1, ET: 1, BT: 1, P: 1, LIVE: 1, INT: 1 };
  var DONE = { FT: 1, AET: 1, PEN: 1 };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var hm = function (v) { var d = new Date(v); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var dm = function (v) { var d = new Date(v); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); };
  var store = {
    get: function (k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
    var empty = function (t) { return '<div class="empty">' + esc(t) + '</div>'; };
    var STAR = '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/></svg>';
  var favT = function (tid) {
    return '<button class="fav" data-ft="' + tid + '" aria-label="Favorit komanda" aria-pressed="' + ((store.get('kickaz:favT') || []).indexOf(tid) > -1) + '">' + STAR + '</button>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ft]'); if (!b) return;
    var tid = +b.dataset.ft, l = store.get('kickaz:favT') || [], i = l.indexOf(tid);
    if (i > -1) l.splice(i, 1); else l.push(tid);
    store.set('kickaz:favT', l); b.setAttribute('aria-pressed', i < 0);
  });

  function load() {
    var url = '/api/fixture/' + id;
    return fetch(url).then(function (r) {
      return r.json().then(function (j) { if (!j.ok) throw new Error(j.error || 'Xəta baş verdi'); return j; });
    }).then(function (j) {
      store.set('kickaz:match:' + id, { u: j.updatedAt, d: j.data });
      return { data: j.data, updated: j.updatedAt, stale: j.stale, offline: false };
    }).catch(function (e) {
      var c = store.get('kickaz:match:' + id);
      if (c) return { data: c.d, updated: c.u, stale: true, offline: true };
      throw e;
    });
  }

  function hero(f) {
    var st = f.fixture.status.short, on = LIVE[st];
    var text = on ? (st === 'HT' ? 'Fasilə' : f.fixture.status.elapsed + "'") : DONE[st] ? 'Bitdi' : (st === 'NS' || st === 'TBD') ? dm(f.fixture.date) + ', ' + hm(f.fixture.date) : f.fixture.status.long;
    var started = on || DONE[st];
    var info = [];
    if (f.fixture.venue && f.fixture.venue.name) info.push('Stadion: ' + esc(f.fixture.venue.name) + (f.fixture.venue.city ? ', ' + esc(f.fixture.venue.city) : ''));
    if (f.fixture.referee) info.push('Hakim: ' + esc(f.fixture.referee));
    $('#hero').innerHTML = '<div class="hero"><div class="lg">' + esc(f.league.name) + (f.league.round ? ', ' + esc(f.league.round) : '') + '</div>' +
      '<div class="main"><div class="team"><img src="' + esc(f.teams.home.logo) + '" alt="">' + esc(f.teams.home.name) + favT(f.teams.home.id) + '</div>' +
      '<div class="score">' + (started ? '<span>' + (f.goals.home == null ? 0 : f.goals.home) + '</span><i>:</i><span>' + (f.goals.away == null ? 0 : f.goals.away) + '</span>' : '<i>-</i>') + '</div>' +
      '<div class="team"><img src="' + esc(f.teams.away.logo) + '" alt="">' + esc(f.teams.away.name) + favT(f.teams.away.id) + '</div></div>' +
      '<div class="st' + (on ? ' on' : '') + '">' + esc(text) + '</div>' +
      (info.length ? '<div class="info">' + info.join('<br>') + '</div>' : '') + '</div>';
    document.title = f.teams.home.name + ' - ' + f.teams.away.name + ' | KickAz';
  }

  function evText(e) {
    var p = esc(e.player && e.player.name), a = e.assist && e.assist.name;
    if (e.type === 'Goal') {
      if (e.detail === 'Missed Penalty') return '<span class="ic g" style="opacity:.4"></span>' + p + '<small>Penalti qaçırıldı</small>';
      var tag = e.detail === 'Own Goal' ? 'Öz qapısına' : e.detail === 'Penalty' ? 'Penalti' : a ? 'Asist: ' + esc(a) : '';
      return '<span class="ic g"></span>' + p + (tag ? '<small>' + tag + '</small>' : '');
    }
    if (e.type === 'Card') return '<span class="ic ' + (e.detail === 'Red Card' ? 'r' : 'y') + '"></span>' + p;
    if (e.type === 'subst') return '<span class="in">' + esc(a) + '</span><small class="out">' + p + '</small>';
    if (e.type === 'Var') return p + '<small>VAR: ' + esc(e.detail) + '</small>';
    return p;
  }
  function events(f) {
    var list = (f.events || []).slice().sort(function (a, b) { return (a.time.elapsed + (a.time.extra || 0) / 100) - (b.time.elapsed + (b.time.extra || 0) / 100); });
    if (!list.length) { $('#ev').innerHTML = empty('Hələ hadisə yoxdur.'); return; }
    $('#ev').innerHTML = '<div class="card">' + list.map(function (e) {
      var home = e.team.id === f.teams.home.id, m = e.time.elapsed + (e.time.extra ? '+' + e.time.extra : '') + "'";
      return '<div class="ev"><div class="h">' + (home ? evText(e) : '') + '</div><div class="m">' + m + '</div><div>' + (home ? '' : evText(e)) + '</div></div>';
    }).join('') + '</div>';
  }

  var STATS = [['Ball Possession', 'Topa sahib olma'], ['Total Shots', 'Zərbələr'], ['Shots on Goal', 'Qapıya dəqiq zərbələr'],
    ['Corner Kicks', 'Künc zərbələri'], ['Fouls', 'Faullar'], ['Offsides', 'Ofsaydlar'], ['Yellow Cards', 'Sarı kartlar'], ['Red Cards', 'Qırmızı kartlar']];
  function stats(f) {
    var s = f.statistics || [];
    if (s.length < 2) { $('#st').innerHTML = empty('Statistika hələ mövcud deyil.'); return; }
    var get = function (team, type) {
      var row = (team.statistics || []).filter(function (x) { return x.type === type; })[0];
      return row && row.value != null ? row.value : null;
    };
    var html = STATS.map(function (d) {
      var h = get(s[0], d[0]), a = get(s[1], d[0]);
      if (h == null && a == null) return '';
      var hn = parseFloat(h) || 0, an = parseFloat(a) || 0, tot = hn + an;
      var hw = tot ? hn / tot : .5, aw = tot ? an / tot : .5;
      return '<div class="sr"><div class="t"><span>' + esc(h == null ? 0 : h) + '</span><span>' + d[1] + '</span><span>' + esc(a == null ? 0 : a) + '</span></div>' +
        '<div class="bar2"><i class="' + (hn >= an && tot ? 'lead' : '') + '" style="flex:' + hw + '"></i><i class="' + (an > hn ? 'lead' : '') + '" style="flex:' + aw + '"></i></div></div>';
    }).join('');
    $('#st').innerHTML = html ? '<div class="card">' + html + '</div>' : empty('Statistika hələ mövcud deyil.');
  }

  function lineups(f) {
    var l = f.lineups || [];
    if (l.length < 2) { $('#lu').innerHTML = empty('Heyətlər hələ açıqlanmayıb.'); return; }
    var pl = function (p) { return '<div class="pl"><b>' + esc(p.player.number == null ? '' : p.player.number) + '</b>' + esc(p.player.name) + '<em>' + esc(p.player.pos || '') + '</em></div>'; };
    $('#lu').innerHTML = '<div class="lu">' + l.map(function (t) {
      return '<div class="card"><h3>' + esc(t.team.name) + '</h3><div class="sub">' + (t.formation ? esc(t.formation) : '') + (t.coach && t.coach.name ? ' | Məşqçi: ' + esc(t.coach.name) : '') + '</div>' +
        (t.startXI || []).map(pl).join('') +
        ((t.substitutes || []).length ? '<div class="sep">Ehtiyat oyunçular</div>' + t.substitutes.map(pl).join('') : '') + '</div>';
    }).join('') + '</div>';
  }

  function refresh() {
    if (!id) { $('#hero').innerHTML = empty('Matç tapılmadı.'); return; }
    load().then(function (r) {
      var f = r.data && r.data[0];
      if (!f) { $('#hero').innerHTML = empty('Bu matç üçün məlumat yoxdur.'); return; }
      hero(f); events(f); stats(f); lineups(f);
      var s = $('#status');
      s.className = 'status' + (r.offline || r.stale ? ' warn' : '');
      s.textContent = r.offline ? 'İnternet yoxdur. ' + hm(r.updated) + ' vaxtında saxlanılan məlumat göstərilir.'
        : r.stale ? 'Yeni məlumat alına bilmədi. Son yenilənmə: ' + hm(r.updated) : 'Son yenilənmə: ' + hm(r.updated);
      if (LIVE[f.fixture.status.short] && !timer) timer = setInterval(function () { if (!document.hidden) refresh(); }, 120000);
    }).catch(function (e) { $('#hero').innerHTML = empty(e.message); });
  }
  var timer = null;

  $('#mtabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#mtabs button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    document.querySelectorAll('.panel').forEach(function (p) { p.hidden = p.id !== b.dataset.p; });
  });
  document.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
  refresh();
})();