(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var NAMES = { 419: 'Azərbaycan Premyer Liqası', 2: 'UEFA Champions League', 3: 'UEFA Europa League',
    39: 'Premier League', 140: 'La Liga', 78: 'Bundesliga', 135: 'Serie A', 61: 'Ligue 1' };
  var q = new URLSearchParams(location.search);
  var league = parseInt(q.get('id'), 10) || 419;
  var now = new Date();
  var current = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  var season = parseInt(q.get('season'), 10) || current;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var hm = function (v) { var d = new Date(v); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var store = {
    get: function (k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var FM = { W: 'W', D: 'D', L: 'L' };
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/></svg>';
  var favL = function () {
    return '<button class="fav" data-fl="1" aria-label="Favorit liqa" aria-pressed="' + ((store.get('kickaz:favL') || []).indexOf(league) > -1) + '" style="margin-left:auto">' + STAR + '</button>';
  };

  function load() {
    var url = '/api/standings?league=' + league + '&season=' + season, key = 'kickaz:table:' + league + ':' + season;
    return fetch(url).then(function (r) {
      return r.json().then(function (j) { if (!j.ok) throw new Error(j.error || 'Xəta baş verdi'); return j; });
    }).then(function (j) {
      store.set(key, { u: j.updatedAt, d: j.data });
      return { data: j.data, updated: j.updatedAt, stale: j.stale, offline: false };
    }).catch(function (e) {
      var c = store.get(key);
      if (c) return { data: c.d, updated: c.u, stale: true, offline: true };
      throw e;
    });
  }

  function zone(desc) {
    var d = String(desc || '').toLowerCase();
    if (!d) return '';
    if (d.indexOf('relegation') > -1) return '#E50925';
    if (d.indexOf('champions league') > -1 || d.indexOf('promotion') > -1) return '#3ddc84';
    if (d.indexOf('europa') > -1 || d.indexOf('conference') > -1) return '#f5a524';
    return '#8E8E93';
  }
  var ZN = { '#E50925': 'Aşağı liqaya düşmə zonası', '#3ddc84': 'Çempionlar Liqası / yüksəliş', '#f5a524': 'Avropa turnirləri', '#8E8E93': 'Digər mərhələ' };

  function table(rows) {
    var used = {};
    var body = rows.map(function (t) {
      var z = zone(t.description); if (z) used[z] = 1;
      var form = String(t.form || '').slice(-5).split('').map(function (c) { return '<i class="' + (FM[c] || '') + '">' + (c === 'W' ? 'Q' : c === 'D' ? 'H' : c === 'L' ? 'M' : '') + '</i>'; }).join('');
      var a = t.all || {}, g = a.goals || {};
      return '<tr><td style="--zone:' + (z || 'transparent') + '">' + t.rank + '</td>' +
        '<td><div class="tm"><img src="' + esc(t.team.logo) + '" alt="" loading="lazy"><span>' + esc(t.team.name) + '</span></div></td>' +
        '<td>' + (a.played == null ? '-' : a.played) + '</td><td class="hm">' + (a.win == null ? '-' : a.win) + '</td><td class="hm">' + (a.draw == null ? '-' : a.draw) + '</td><td class="hm">' + (a.lose == null ? '-' : a.lose) + '</td>' +
        '<td class="hm">' + (g.for == null ? '-' : g.for) + ':' + (g.against == null ? '-' : g.against) + '</td><td>' + (t.goalsDiff > 0 ? '+' : '') + (t.goalsDiff == null ? '-' : t.goalsDiff) + '</td>' +
        '<td class="pts">' + t.points + '</td><td class="hm"><div class="fm">' + form + '</div></td></tr>';
    }).join('');
    var legend = Object.keys(used).map(function (c) { return '<span style="--c:' + c + '">' + ZN[c] + '</span>'; }).join('');
    return '<div class="card tw"><table class="st"><thead><tr><th>#</th><th>Komanda</th><th>O</th><th class="hm">Q</th><th class="hm">H</th><th class="hm">M</th><th class="hm">Top</th><th>F</th><th>X</th><th class="hm">Forma</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      (legend ? '<div class="legend">' + legend + '</div>' : '');
  }

  function render(r) {
    var rec = r.data && r.data[0];
    var groups = rec && rec.league && rec.league.standings;
    if (!groups || !groups.length || !groups[0].length) {
      $('#tables').innerHTML = '<div class="empty">Bu mövsüm üçün cədvəl məlumatı tapılmadı.<br>Yuxarıdakı oxlarla başqa mövsümü yoxlayın.</div>';
      $('#lhead').innerHTML = '<div><h1>' + esc(NAMES[league] || 'Liqa') + '</h1></div>';
      return;
    }
    var l = rec.league;
    $('#lhead').innerHTML = '<img src="' + esc(l.logo) + '" alt=""><div><h1>' + esc(l.name) + '</h1><small>' + esc(l.country) + '</small></div>' + favL();
    $('#tables').innerHTML = groups.map(function (g) {
      return '<div class="gt">' + (groups.length > 1 ? '<h3>' + esc(g[0].group || '') + '</h3>' : '') + table(g) + '</div>';
    }).join('');
  }

  function go() {
    $('#sn').textContent = season + '/' + String(season + 1).slice(2);
    $('#next').disabled = season >= current;
    history.replaceState(null, '', '?id=' + league + '&season=' + season);
    $('#tables').innerHTML = '<div class="skel" style="height:260px"></div>';
    var st = $('#status');
    load().then(function (r) {
      render(r);
      st.className = 'status' + (r.offline || r.stale ? ' warn' : '');
      st.textContent = r.offline ? 'İnternet yoxdur. ' + hm(r.updated) + ' vaxtında saxlanılan məlumat göstərilir.'
        : r.stale ? 'Yeni məlumat alına bilmədi. Son yenilənmə: ' + hm(r.updated) : 'Son yenilənmə: ' + hm(r.updated);
    }).catch(function (e) {
      st.textContent = '';
      $('#tables').innerHTML = '<div class="empty">' + esc(e.message) + '<br><button id="retry">Yenidən cəhd et</button></div>';
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.fl) {
      var l = store.get('kickaz:favL') || [], i = l.indexOf(league);
      if (i > -1) l.splice(i, 1); else l.push(league);
      store.set('kickaz:favL', l); t.setAttribute('aria-pressed', i < 0); return;
    }
    if (t.id === 'prev') { season--; go(); }
    else if (t.id === 'next' && season < current) { season++; go(); }
    else if (t.id === 'retry') go();
  });
  document.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
  $('#lhead').innerHTML = '<div><h1>' + esc(NAMES[league] || 'Liqa') + '</h1></div>';
  go();
})();