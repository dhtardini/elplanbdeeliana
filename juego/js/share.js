/* Compartir logro: insignia, código, QR y panel de compartir (nativo, descarga, Instagram, Facebook, Discord). */
(function (G) {
  'use strict';
  var t = G.t, BADGE = 'assets/img/badge.jpg', SIZE = 1080;
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function gameUrl(code) { var u = location.href.split('#')[0].split('?')[0]; return u + (code ? '?logro=' + encodeURIComponent(code) : ''); }
  function makeCode(end) {
    var ep = (G.episode && G.episode()) || {}, num = ep.num || 1, key = 'planb_code_' + (num > 1 ? num + '_' : '') + end, c = null;
    try { c = localStorage.getItem(key); } catch (e) {}
    if (c) return c;
    var s = G.state || {}, h = hash(JSON.stringify([end, s.solved, s.items || s.inv, s.stats, Date.now() >> 12]));
    c = 'PB' + num + '-' + end + '-' + h.toString(36).toUpperCase().padStart(4, '0').slice(-4);
    try { localStorage.setItem(key, c); } catch (e) {}
    return c;
  }
  function loadImg(src) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; }); }
  var cache = {};
  async function compose(code) {
    if (cache[code]) return cache[code];
    var img = await loadImg(BADGE), cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
    var c = cv.getContext('2d'); c.drawImage(img, 0, 0, SIZE, SIZE);
    var q = window.qrcode(0, 'M'); q.addData(gameUrl(code)); q.make();
    var n = q.getModuleCount(), box = 132, pad = 8, x0 = SIZE - box - 22, y0 = SIZE - box - 22, cell = (box - pad * 2) / n;
    c.fillStyle = '#fff'; c.fillRect(x0, y0, box, box); c.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(Math.floor(x0 + pad + k * cell), Math.floor(y0 + pad + r * cell), Math.ceil(cell), Math.ceil(cell));
    c.fillStyle = '#e6b45a'; c.font = '600 26px Georgia, serif'; c.textBaseline = 'alphabetic';
    c.fillText(code, 28, SIZE - 34);
    var blob = await new Promise(function (res) { try { cv.toBlob(res, 'image/png'); } catch (e) { res(null); } });
    return (cache[code] = { canvas: cv, blob: blob });
  }
  function download(blob, name) {
    var a = document.createElement('a');
    if (blob) { a.href = URL.createObjectURL(blob); } else { a.href = BADGE; }
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok; } }

  function openPanel(code) {
    var phrase = t('sh.phrase'), url = gameUrl(code), msg = phrase + ' ' + url, file = 'plan-b-de-eliana-' + code + '.png';
    var ov = document.createElement('div'); ov.className = 'sharep'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="sharep-box"><button type="button" class="pclose" aria-label="' + t('sh.close') + '">✕</button><h3></h3><div class="sharep-img"></div><p class="sharep-code"></p><p class="sharep-phrase"></p><div class="sharep-btns"></div><p class="sharep-msg" aria-live="polite"></p></div>';
    ov.querySelector('h3').textContent = t('sh.panel.title'); ov.querySelector('.sharep-code').textContent = t('sh.code') + ': ' + code; ov.querySelector('.sharep-phrase').textContent = phrase;
    var im = new Image(); im.alt = t('sh.badge.alt'); im.src = BADGE; ov.querySelector('.sharep-img').appendChild(im);
    var info = ov.querySelector('.sharep-msg'), btns = ov.querySelector('.sharep-btns');
    function say(k) { info.textContent = t(k); }
    function btn(label, fn, cls) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; b.onclick = fn; btns.appendChild(b); return b; }
    async function fileShare(withText) {
      var r = await compose(code); if (!r.blob) { download(null, file); return false; }
      var f = new File([r.blob], file, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share(Object.assign({ files: [f], title: t('sh.title') }, withText ? { text: msg } : {})); return true; } catch (e) { if (e && e.name === 'AbortError') return true; } }
      return false;
    }
    if (navigator.share) btn(t('sh.native'), async function () { if (!(await fileShare(true))) { try { await navigator.share({ title: t('sh.title'), text: phrase, url: url }); } catch (e) {} } }, 'primary');
    btn(t('sh.download'), async function () { var r = await compose(code); download(r.blob, file); }, navigator.share ? '' : 'primary');
    btn(t('sh.ig'), async function () { if (!(await fileShare(false))) { var r = await compose(code); download(r.blob, file); say('sh.ig.hint'); } });
    btn(t('sh.fb'), function () { window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '&quote=' + encodeURIComponent(phrase), '_blank', 'noopener'); });
    btn(t('sh.dc'), async function () { await copy(msg); var r = await compose(code); download(r.blob, file); say('sh.dc.hint'); });
    btn(t('sh.copy'), async function () { await copy(url); say('sh.copied'); });
    function close() { ov.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc); ov.querySelector('.pclose').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov); (btns.firstChild || ov).focus();
    compose(code).catch(function () { say('sh.fail'); });
  }

  G.share = {
    code: makeCode,
    render: function (slot, endingId) {
      if (!slot) return;
      var epd = (G.episode && G.episode()) || {}, ed = (epd.endings || {})[endingId], end = ed && ed.code ? ed.code : (endingId === 'renuncia' ? 'A' : 'B'), code = makeCode(end);
      slot.innerHTML = '<div class="badge-block"><img class="badge-img" width="220" height="220" alt=""><div class="badge-info"><p class="badge-t"></p><p class="badge-c"></p><p class="badge-p"></p><button type="button" class="btn primary badge-btn"></button></div></div>';
      var i = slot.querySelector('img'); i.src = 'assets/img/badge-sm.webp'; i.alt = t('sh.badge.alt');
      slot.querySelector('.badge-t').textContent = t('sh.title'); slot.querySelector('.badge-c').textContent = t('sh.code') + ': ' + code; slot.querySelector('.badge-p').textContent = t('sh.phrase');
      var b = slot.querySelector('.badge-btn'); b.textContent = t('sh.btn'); b.onclick = function () { openPanel(code); };
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    var m = /[?&]logro=([^&]+)/.exec(location.search); if (!m) return;
    var st = document.getElementById('screen-title'); if (!st) return;
    var d = document.createElement('p'); d.className = 'challenge'; d.textContent = t('ui.challenge'); st.insertBefore(d, st.firstChild);
  });
})(window.Game);
