(function () {
  'use strict';
  var KEY = 'kickaz:pwa';
  var read = function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  var write = function (o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), o))); } catch (e) {} };
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  var deferred = null;

  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  if (standalone) { write({ installed: true }); return; }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { write({ installed: true }); close(); location.href = '/'; });

  function el(html, cls) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.appendChild(d); return d; }
  function close() { document.querySelectorAll('.kz-ov,.kz-welcome').forEach(function (n) { n.remove(); }); }

  function showInstall() {
    var s = read(); if (s.installed || s.installDone) return;
    var body;
    if (isIOS) {
      if (!isSafari) body = '<h3>Safari-də açın</h3><p>iPhone-da tətbiqi ana ekrana yalnız Safari brauzeri ilə əlavə etmək olar. Bu ünvanı Safari-də açın.</p><button class="kz-btn ghost" data-a="later">Bağla</button>';
      else body = '<h3>Ana ekrana əlavə edin</h3><p>KickAz tətbiq kimi açılacaq.</p><ol><li>Aşağıdakı <b>Paylaş</b> düyməsinə basın</li><li><b>Ana ekrana əlavə et</b> seçin</li><li><b>Əlavə et</b> düyməsinə basın</li></ol><button class="kz-btn" data-a="done">Başa düşdüm</button>';
    } else if (deferred) {
      body = '<h3>Tətbiqi quraşdırın</h3><p>KickAz ana ekranınızda ayrıca tətbiq kimi açılacaq.</p><button class="kz-btn" data-a="install">Quraşdır</button><button class="kz-btn ghost" data-a="later">İndi yox</button>';
    } else return;
    var o = el('<div class="kz-sheet" role="dialog" aria-modal="true">' + body + '</div>', 'kz-ov');
    o.addEventListener('click', function (e) {
      var a = e.target.dataset && e.target.dataset.a;
      if (e.target === o || a === 'later') { write({ dismissedAt: Date.now() }); close(); }
      else if (a === 'done') { write({ installDone: true }); close(); }
      else if (a === 'install' && deferred) {
        deferred.prompt(); deferred.userChoice.then(function (c) { write(c.outcome === 'accepted' ? { installed: true } : { dismissedAt: Date.now() }); deferred = null; close(); });
      }
    });
  }

  function welcome() {
    var w = el('<img src="/icons/icon-192.png" alt=""><h2>Kick<b>Az</b></h2><p>Futbol nəticələri, canlı oyunlar və cədvəllər bir yerdə.</p><button class="kz-btn" id="kzgo">Başla</button>', 'kz-welcome');
    w.querySelector('#kzgo').addEventListener('click', function () { write({ welcomed: true }); w.remove(); setTimeout(showInstall, 600); });
  }

  window.addEventListener('load', function () {
    var s = read();
    if (!s.welcomed) { welcome(); return; }
    if (s.dismissedAt && Date.now() - s.dismissedAt < 7 * 864e5) return;
    setTimeout(showInstall, 2500);
  });
})();