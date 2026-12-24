/* Tipos de enigma reutilizables: 'scan' (observación), 'bands' (razonamiento), 'sequence' (patrón numérico).
   Cada uno recibe (api, cfg). api.solve() resuelve, api.fail() marca error, api.onHint / api.onReveal se asignan aquí. */
(function (Game) {
  'use strict';
  var t = Game.t, NS = 'http://www.w3.org/2000/svg';

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function svgEl(tag, attrs, parent) { var e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(e); return e; }

  /* ---------- 1. SCAN: encuentra el sello que no pertenece a la misma escritura ---------- */
  function glyph(rnd, isSeal) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 60 60'); s.setAttribute('class', 'glyph');
    var st = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    if (isSeal) {
      svgEl('path', Object.assign({ d: 'M30 6 L54 30 L30 54 L6 30 Z' }, st), s);
      svgEl('circle', Object.assign({ cx: 30, cy: 30, r: 9 }, st), s);
      svgEl('path', Object.assign({ d: 'M30 6 V51 M24 40 H36' }, st), s);
      svgEl('circle', { cx: 30, cy: 30, r: 1.8, fill: 'currentColor' }, s);
      return s;
    }
    var dash = ['', '3 3', '9 4', '1 4'][Math.floor(rnd() * 4)];
    svgEl('circle', Object.assign({ cx: 30, cy: 30, r: 21 + Math.floor(rnd() * 3), 'stroke-dasharray': dash }, st), s);
    var kind = Math.floor(rnd() * 6), a = rnd() * 360;
    var g = svgEl('g', { transform: 'rotate(' + a.toFixed(0) + ' 30 30)' }, s);
    if (kind === 0) svgEl('path', Object.assign({ d: 'M30 14 V46 M14 30 H46' }, st), g);
    if (kind === 1) svgEl('path', Object.assign({ d: 'M30 14 L44 38 H16 Z' }, st), g);
    if (kind === 2) { svgEl('circle', { cx: 22, cy: 30, r: 2.2, fill: 'currentColor' }, g); svgEl('circle', { cx: 38, cy: 30, r: 2.2, fill: 'currentColor' }, g); svgEl('circle', { cx: 30, cy: 22, r: 2.2, fill: 'currentColor' }, g); }
    if (kind === 3) svgEl('path', Object.assign({ d: 'M18 36 Q30 14 42 36' }, st), g);
    if (kind === 4) svgEl('path', Object.assign({ d: 'M18 24 H42 M18 30 H42 M18 36 H42' }, st), g);
    if (kind === 5) svgEl('circle', Object.assign({ cx: 30, cy: 30, r: 8 }, st), g);
    return s;
  }
  Game.puzzles.scan = function (api, cfg) {
    var COLS = 6, ROWS = 5, N = COLS * ROWS, rnd = rng(cfg.seed || 7), sealIdx = cfg.sealIndex != null ? cfg.sealIndex : 19;
    var wrap = document.createElement('div'); wrap.className = 'scan-wrap'; api.body.appendChild(wrap);
    function layer(cls) {
      var l = document.createElement('div'); l.className = 'scan-layer ' + cls; l.style.gridTemplateColumns = 'repeat(' + COLS + ',1fr)';
      var r2 = rng(cfg.seed || 7); for (var i = 0; i < N; i++) { var c = document.createElement('div'); c.className = 'cell'; c.appendChild(glyph(r2, i === sealIdx)); l.appendChild(c); }
      return l;
    }
    var base = layer('base'), sharp = layer('sharp'); wrap.appendChild(base); wrap.appendChild(sharp);
    var lens = document.createElement('div'); lens.className = 'lens'; wrap.appendChild(lens);
    var mark = document.createElement('div'); mark.className = 'hintmark'; mark.hidden = true; wrap.appendChild(mark);
    var R = 84;
    function pos(e) { var r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; }
    function move(e) { var p = pos(e); wrap.style.setProperty('--x', p.x + 'px'); wrap.style.setProperty('--y', p.y + 'px'); lens.style.transform = 'translate(' + (p.x - R) + 'px,' + (p.y - R) + 'px)'; lens.classList.add('on'); }
    wrap.addEventListener('pointermove', move);
    wrap.addEventListener('pointerdown', function (e) {
      move(e); var p = pos(e), cw = p.w / COLS, ch = p.h / ROWS, col = Math.floor(p.x / cw), row = Math.floor(p.y / ch);
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return;
      var cx = (col + 0.5) * cw, cy = (row + 0.5) * ch; if (Math.hypot(p.x - cx, p.y - cy) > R) return;
      var idx = row * COLS + col, cell = sharp.children[idx];
      if (idx === sealIdx) { cell.classList.add('found'); api.msg.textContent = t('pz.scan.found'); api.solve(); }
      else { cell.classList.add('wrong'); api.msg.textContent = t('pz.scan.no'); api.fail(); setTimeout(function () { cell.classList.remove('wrong'); }, 700); }
    });
    wrap.style.setProperty('--x', '-999px'); wrap.style.setProperty('--y', '-999px');
    function showMark(kind) {
      var r = Math.floor(sealIdx / COLS), c = sealIdx % COLS; mark.hidden = false;
      if (kind === 'row') { mark.style.cssText = 'left:0;width:100%;top:' + (r * 100 / ROWS) + '%;height:' + (100 / ROWS) + '%'; }
      else if (kind === 'col') { mark.style.cssText = 'top:0;height:100%;left:' + (c * 100 / COLS) + '%;width:' + (100 / COLS) + '%'; }
      else { mark.style.cssText = 'left:' + (c * 100 / COLS) + '%;top:' + (r * 100 / ROWS) + '%;width:' + (100 / COLS) + '%;height:' + (100 / ROWS) + '%'; mark.classList.add('cell'); }
    }
    api.onHint = function (n) { api.msg.textContent = t('pz.scan.hint' + Math.min(n, 3)); showMark(n === 1 ? 'row' : n === 2 ? 'col' : 'cell'); };
    api.onReveal = function () { showMark('cell'); };
  };

  /* ---------- 2. BANDS: ordena las cuatro franjas ---------- */
  Game.puzzles.bands = function (api, cfg) {
    var correct = cfg.order, opts = cfg.options; // arrays de claves
    var box = document.createElement('div'); box.className = 'bands'; api.body.appendChild(box);
    var svg = svgEl('svg', { viewBox: '-110 -110 220 220', class: 'bands-svg' }, box);
    var radii = [96, 74, 52, 30];
    radii.forEach(function (r, i) {
      var g = svgEl('g', { 'data-i': i, class: 'ringg' }, svg);
      svgEl('circle', { r: r, cx: 0, cy: 0, fill: 'none', stroke: 'currentColor', 'stroke-width': 17, opacity: 0.16 + i * 0.04 }, g);
      svgEl('circle', { r: r, cx: 0, cy: 0, fill: 'none', stroke: 'currentColor', 'stroke-width': 11, 'stroke-dasharray': ['2 6', '9 5', '1 3 7 3', '14 4'][i], opacity: 0.85 }, g);
      svgEl('text', { x: 0, y: -r + 4, 'text-anchor': 'middle', 'font-size': 10, fill: 'currentColor' }, g).textContent = (i + 1);
    });
    svgEl('circle', { r: 11, fill: 'currentColor', opacity: 0.9 }, svg);
    var rows = document.createElement('div'); rows.className = 'band-rows'; box.appendChild(rows);
    var selects = [];
    correct.forEach(function (c, i) {
      var row = document.createElement('label'); row.className = 'band-row';
      var span = document.createElement('span'); span.textContent = t('pz.bands.row', { n: i + 1 }) + (i === 0 ? ' ' + t('pz.bands.outer') : i === 3 ? ' ' + t('pz.bands.inner') : '');
      var sel = document.createElement('select'); var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '—'; sel.appendChild(o0);
      opts.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = t(k); sel.appendChild(o); });
      sel.addEventListener('change', function () { api.msg.textContent = ''; });
      sel.addEventListener('focus', function () { svg.dataset.hl = i; }); sel.addEventListener('mouseenter', function () { svg.dataset.hl = i; });
      row.appendChild(span); row.appendChild(sel); rows.appendChild(row); selects.push(sel);
    });
    var chk = document.createElement('button'); chk.type = 'button'; chk.className = 'btn primary'; chk.textContent = t('ui.btn.check'); rows.appendChild(chk);
    function count() { return selects.filter(function (s, i) { return s.value === correct[i]; }).length; }
    chk.addEventListener('click', function () {
      if (selects.some(function (s) { return !s.value; })) { api.msg.textContent = t('pz.bands.empty'); api.fail(); return; }
      var n = count(); if (n === correct.length) api.solve(); else { api.msg.textContent = t('pz.bands.some', { n: n, total: correct.length }); api.fail(); }
    });
    api.onHint = function (n) {
      if (n === 1) api.msg.textContent = t('pz.bands.hint1');
      else { var i = Math.min(n - 2, correct.length - 1); selects[i].value = correct[i]; selects[i].classList.add('given'); api.msg.textContent = t('pz.bands.hint2', { n: i + 1 }); }
    };
    api.onReveal = function () { selects.forEach(function (s, i) { s.value = correct[i]; }); };
  };

  /* ---------- 3. SEQUENCE: completa el tercer bloque ---------- */
  Game.puzzles.sequence = function (api, cfg) {
    var box = document.createElement('div'); box.className = 'seq'; api.body.appendChild(box);
    var b1 = document.createElement('div'); b1.className = 'blk'; var s1 = svgEl('svg', { viewBox: '0 0 120 60' }, b1);
    [[20, 30, 14], [46, 30, 10], [68, 30, 14], [92, 30, 8], [106, 30, 5]].forEach(function (c) { svgEl('circle', { cx: c[0], cy: c[1], r: c[2], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 }, s1); });
    var b2 = document.createElement('div'); b2.className = 'blk'; var s2 = svgEl('svg', { viewBox: '0 0 120 60' }, b2);
    ['M8 8 H40 V52', 'M52 52 V8 H84', 'M96 8 V52 H114'].forEach(function (d) { svgEl('path', { d: d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'miter' }, s2); });
    var b3 = document.createElement('div'); b3.className = 'blk nums'; b3.innerHTML = cfg.sequence.map(function (n) { return '<b>' + n + '</b>'; }).join('<i>·</i>') + '<i>·</i><b class="q">?</b>';
    [[b1, 'pz.seq.b1'], [b2, 'pz.seq.b2'], [b3, 'pz.seq.b3']].forEach(function (x) { var w = document.createElement('div'); w.className = 'blkw'; w.appendChild(x[0]); var c = document.createElement('small'); c.textContent = t(x[1]); w.appendChild(c); box.appendChild(w); });
    var ans = document.createElement('div'); ans.className = 'answers'; box.appendChild(ans);
    cfg.choices.forEach(function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn num'; b.textContent = n;
      b.addEventListener('click', function () {
        if (n === cfg.answer) { $q(b3).textContent = n; b.classList.add('ok'); api.solve(); } else { b.classList.add('bad'); b.disabled = true; api.msg.textContent = t('pz.seq.no'); api.fail(); }
      });
      ans.appendChild(b);
    });
    function $q(e) { return e.querySelector('.q'); }
    api.onHint = function (n) { api.msg.textContent = t('pz.seq.hint' + Math.min(n, 2)); };
    api.onReveal = function () { $q(b3).textContent = cfg.answer; };
  };

  /* ---------- 4. DIAL: tres anillos acoplados (cada giro arrastra a otro anillo) ---------- */
  Game.puzzles.dial = function (api, cfg) {
    var N = 8, hard = Game.hard(), minD = hard ? 6 : 4, rnd = rng(cfg.seed || 11);
    var MV = [[1, -1, 0], [0, 1, -1], [-1, 0, 1]];                      // giro horario del anillo i: efecto sobre (a,b,c)
    function apply(st, i, dir) { return st.map(function (v, k) { return (v + dir * MV[i][k] + N * 4) % N; }); }
    function key(st) { return st.join(','); }
    function bfs(from) {                                               // camino mínimo hasta [0,0,0]
      var q = [from], prev = {}; prev[key(from)] = null;
      while (q.length) { var cur = q.shift(); if (key(cur) === '0,0,0') break;
        for (var i = 0; i < 3; i++) for (var d = -1; d <= 1; d += 2) { var nx = apply(cur, i, d), k = key(nx); if (!(k in prev)) { prev[k] = { from: cur, i: i, d: d }; q.push(nx); } } }
      var path = [], k2 = '0,0,0'; if (!(k2 in prev)) return null;
      while (prev[k2]) { var p = prev[k2]; path.unshift({ i: p.i, d: p.d }); k2 = key(p.from); }
      return path;
    }
    function scramble() { var st = [0, 0, 0], tries = 0, best; do { st = [0, 0, 0]; var n = minD + 4; for (var j = 0; j < n; j++) st = apply(st, Math.floor(rnd() * 3), rnd() < .5 ? 1 : -1); best = bfs(st); tries++; } while ((!best || best.length < minD) && tries < 200); return st; }
    var st = scramble(), moves = 0;
    var box = document.createElement('div'); box.className = 'dial'; api.body.appendChild(box);
    var svg = svgEl('svg', { viewBox: '-110 -110 220 220', class: 'dial-svg' }, box);
    var radii = [92, 68, 44], groups = [];
    radii.forEach(function (r, i) {
      var g = svgEl('g', { class: 'dg dg' + i }, svg); groups.push(g);
      svgEl('circle', { r: r, fill: 'none', stroke: 'currentColor', 'stroke-width': 19, opacity: .13 }, g);
      for (var k = 0; k < N; k++) {
        var a = (k / N) * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
        var seg = svgEl('g', { transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (k * 360 / N).toFixed(1) + ')' }, g);
        if (k === 0) { svgEl('path', { d: 'M0 -8 L8 0 L0 8 L-8 0 Z', fill: 'var(--amber)' }, seg); svgEl('path', { d: 'M0 -8 V8', stroke: '#1a0f00', 'stroke-width': 1.6 }, seg); }
        else { svgEl('circle', { r: 2 + (k % 3), fill: 'currentColor', opacity: .7 }, seg); }
      }
    });
    svgEl('path', { d: 'M0 -104 L7 -94 L-7 -94 Z', fill: 'var(--amber)' }, svg);   // marca superior
    svgEl('circle', { r: 11, fill: 'currentColor', opacity: .85 }, svg);
    var ctrl = document.createElement('div'); ctrl.className = 'dial-ctrl'; box.appendChild(ctrl);
    var btns = [];
    for (var i = 0; i < 3; i++) (function (i) {
      var row = document.createElement('div'); row.className = 'dial-row';
      var lb = document.createElement('span'); lb.textContent = t('pz.dial.ring', { n: i + 1 }); row.appendChild(lb);
      [-1, 1].forEach(function (d) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn rot'; b.textContent = d < 0 ? '⟲' : '⟳'; b.setAttribute('aria-label', t(d < 0 ? 'pz.dial.ccw' : 'pz.dial.cw', { n: i + 1 })); b.dataset.i = i; b.dataset.d = d; b.onclick = function () { move(i, d); }; row.appendChild(b); btns.push(b); });
      ctrl.appendChild(row);
    })(i);
    var mv = document.createElement('p'); mv.className = 'moves'; ctrl.appendChild(mv);
    var rot = [0, 0, 0];
    function draw() { st.forEach(function (v, i) { var target = v; var cur = rot[i]; var delta = ((target - (cur % N)) + N + N / 2) % N - N / 2; rot[i] = cur + delta; groups[i].style.transform = 'rotate(' + (-rot[i] * 360 / N) + 'deg)'; }); mv.textContent = t('pz.dial.moves', { n: moves }); }
    function move(i, d) { st = apply(st, i, d); moves++; Game.audio && Game.audio.sfx('hover'); draw(); btns.forEach(function (b) { b.classList.remove('glow'); }); api.msg.textContent = ''; if (key(st) === '0,0,0') { api.msg.textContent = t('pz.dial.ok'); api.solve(); } }
    draw();
    api.onHint = function (n) {
      if (n === 1) { api.msg.textContent = t('pz.dial.hint1'); return; }
      var path = bfs(st); if (!path || !path.length) return; var m = path[0];
      api.msg.textContent = t('pz.dial.hint2'); btns.forEach(function (b) { b.classList.toggle('glow', +b.dataset.i === m.i && +b.dataset.d === m.d); });
    };
    api.onReveal = function () { st = [0, 0, 0]; draw(); };
  };

  /* ---------- 5. ECHO: repetir la secuencia de runas (memoria) ---------- */
  Game.puzzles.echo = function (api, cfg) {
    var hard = Game.hard(), LEN = hard ? 7 : 5, rnd = rng(cfg.seed || 5), seq = [];
    for (var i = 0; i < LEN; i++) { var v; do { v = Math.floor(rnd() * 6); } while (i && v === seq[i - 1]); seq.push(v); }
    var box = document.createElement('div'); box.className = 'echo'; api.body.appendChild(box);
    var svg = svgEl('svg', { viewBox: '-100 -100 200 200', class: 'echo-svg' }, box), runes = [];
    var PATHS = ['M0 -16 V16 M-10 -6 L0 -16 L10 -6', 'M-14 12 L0 -14 L14 12 Z M0 -2 V8', 'M-12 -12 H12 V12 H-12 Z M-12 0 H12', 'M-14 0 Q0 -22 14 0 Q0 22 -14 0 M0 -4 V4', 'M-12 -14 L12 14 M12 -14 L-12 14 M0 -14 V14', 'M-14 -4 H14 M-14 6 H14 M-6 -14 V16 M6 -14 V16'];
    for (var k = 0; k < 6; k++) {
      var a = (k / 6) * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 62, y = Math.sin(a) * 62;
      var g = svgEl('g', { class: 'rune', transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')', tabindex: 0, role: 'button', 'aria-label': t('pz.echo.rune', { n: k + 1 }) }, svg);
      svgEl('circle', { r: 24, class: 'rb' }, g); svgEl('path', { d: PATHS[k], class: 'rp', fill: 'none', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      (function (k, g) { g.addEventListener('click', function () { press(k); }); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(k); } }); })(k, g);
      runes.push(g);
    }
    var ctr = document.createElement('div'); ctr.className = 'echo-ctrl'; box.appendChild(ctr);
    var go = document.createElement('button'); go.type = 'button'; go.className = 'btn primary'; go.textContent = t('pz.echo.play'); ctr.appendChild(go);
    var prog = document.createElement('p'); prog.className = 'moves'; ctr.appendChild(prog);
    var round = 1, pos = 0, playing = false, input = false, slow = 1, dead = false;
    function lit(k, on) { runes[k].classList.toggle('lit', on); }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function showProg() { prog.textContent = t('pz.echo.round', { n: round, total: LEN }); }
    async function play() {
      if (playing) return; playing = true; input = false; pos = 0; api.msg.textContent = t('pz.echo.watch'); go.disabled = true;
      await sleep(500);
      for (var i = 0; i < round && !dead; i++) { lit(seq[i], true); Game.audio && Game.audio.sfx('hover'); await sleep(620 * slow); lit(seq[i], false); await sleep(260 * slow); }
      playing = false; go.disabled = false; input = true; api.msg.textContent = t('pz.echo.you'); showProg();
    }
    async function press(k) {
      if (!input || dead) return; lit(k, true); setTimeout(function () { lit(k, false); }, 220);
      if (k !== seq[pos]) { input = false; api.msg.textContent = t('pz.echo.bad'); api.fail(); round = Math.max(1, round - (hard ? round - 1 : 1)); showProg(); return; }
      Game.audio && Game.audio.sfx('ui'); pos++;
      if (pos === round) { input = false; if (round === LEN) { api.msg.textContent = t('pz.echo.ok'); api.solve(); } else { round++; showProg(); api.msg.textContent = t('pz.echo.next'); setTimeout(play, 900); } }
    }
    go.onclick = function () { play(); };
    showProg(); api.msg.textContent = t('pz.echo.intro');
    api.onHint = function (n) { slow = 1.6; api.msg.textContent = t('pz.echo.hint' + Math.min(n, 2)); if (n >= 2) { var shown = seq.slice(0, round).map(function (v) { return v + 1; }).join(' · '); api.msg.textContent += '  ' + shown; } };
    api.onReveal = function () { dead = true; };
  };

  /* ---------- 6. GRID: sudoku 4x4 de símbolos (el muro de umbrales) ---------- */
  Game.puzzles.grid = function (api, cfg) {
    var hard = Game.hard(), rnd = rng(cfg.seed || 21), GIVENS = hard ? 5 : 7;
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    var base = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]], perm = shuffle([0, 1, 2, 3]);
    var rows = shuffle([0, 1]).concat(shuffle([2, 3])), cols = shuffle([0, 1]).concat(shuffle([2, 3]));
    if (rnd() < .5) rows = [rows[2], rows[3], rows[0], rows[1]]; if (rnd() < .5) cols = [cols[2], cols[3], cols[0], cols[1]];
    var sol = rows.map(function (r) { return cols.map(function (c) { return perm[base[r][c]]; }); });
    function ok(g, r, c, v) { for (var i = 0; i < 4; i++) { if (g[r][i] === v && i !== c) return false; if (g[i][c] === v && i !== r) return false; }
      var br = r - r % 2, bc = c - c % 2; for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) if (g[br + a][bc + b] === v && (br + a !== r || bc + b !== c)) return false; return true; }
    function count(g, lim) { for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (g[r][c] < 0) { var n = 0; for (var v = 0; v < 4; v++) if (ok(g, r, c, v)) { g[r][c] = v; n += count(g, lim - n); g[r][c] = -1; if (n >= lim) return n; } return n; } return 1; }
    var puz = sol.map(function (r) { return r.slice(); }), order = shuffle([].concat.apply([], [0, 1, 2, 3].map(function (r) { return [0, 1, 2, 3].map(function (c) { return r * 4 + c; }); }))), left = 16;
    order.forEach(function (idx) { if (left <= GIVENS) return; var r = Math.floor(idx / 4), c = idx % 4, keep = puz[r][c]; puz[r][c] = -1; if (count(puz.map(function (x) { return x.slice(); }), 2) !== 1) puz[r][c] = keep; else left--; });
    var fixed = puz.map(function (r) { return r.map(function (v) { return v >= 0; }); }), cur = puz.map(function (r) { return r.slice(); });
    var SYM = ['M0 -13 A13 13 0 1 1 -0.1 -13 M0 -4 V4', 'M0 -14 L13 11 H-13 Z', 'M-12 -12 H12 V12 H-12 Z', 'M0 0 m-3 0 a3 3 0 1 1 6 0 a8 8 0 1 1 -16 0 a13 13 0 1 1 26 0'];
    var wrap = document.createElement('div'); wrap.className = 'gridp'; api.body.appendChild(wrap);
    var gridEl = document.createElement('div'); gridEl.className = 'g4'; wrap.appendChild(gridEl); var cells = [];
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) (function (r, c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'gc' + (fixed[r][c] ? ' fix' : '') + ((r % 2) === 1 ? ' rb' : '') + ((c % 2) === 1 ? ' cb' : '');
      b.setAttribute('aria-label', t('pz.grid.cell', { r: r + 1, c: c + 1 }));
      b.onclick = function () { if (fixed[r][c]) return; cur[r][c] = cur[r][c] >= 3 ? -1 : cur[r][c] + 1; Game.audio && Game.audio.sfx('hover'); paint(); api.msg.textContent = ''; };
      gridEl.appendChild(b); cells.push(b);
    })(r, c);
    var legend = document.createElement('p'); legend.className = 'moves'; legend.textContent = t('pz.grid.rule'); wrap.appendChild(legend);
    var chk = document.createElement('button'); chk.type = 'button'; chk.className = 'btn primary'; chk.textContent = t('ui.btn.check'); wrap.appendChild(chk);
    function conflicts() { var bad = {}; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) { var v = cur[r][c]; if (v >= 0 && !ok(cur, r, c, v)) bad[r * 4 + c] = 1; } return bad; }
    function paint() { var bad = hard ? {} : conflicts(); cells.forEach(function (b, i) { var r = Math.floor(i / 4), c = i % 4, v = cur[r][c];
      b.innerHTML = v >= 0 ? '<svg viewBox="-16 -16 32 32"><path d="' + SYM[v] + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''; b.classList.toggle('bad', !!bad[i]); }); }
    chk.onclick = function () {
      var empty = cur.some(function (r) { return r.some(function (v) { return v < 0; }); });
      if (empty) { api.msg.textContent = t('pz.grid.empty'); api.fail(); return; }
      var wrong = 0; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (cur[r][c] !== sol[r][c]) wrong++;
      if (!wrong) { api.msg.textContent = t('pz.grid.ok'); api.solve(); } else { api.msg.textContent = hard ? t('pz.grid.no') : t('pz.grid.some', { n: Object.keys(conflicts()).length || wrong }); api.fail(); }
    };
    paint();
    api.onHint = function (n) { if (n === 1) { api.msg.textContent = t('pz.grid.hint1'); return; }
      var cand = []; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (!fixed[r][c] && cur[r][c] !== sol[r][c]) cand.push([r, c]);
      if (!cand.length) return; var pk = cand[0]; cur[pk[0]][pk[1]] = sol[pk[0]][pk[1]]; fixed[pk[0]][pk[1]] = true; cells[pk[0] * 4 + pk[1]].classList.add('fix'); paint(); api.msg.textContent = t('pz.grid.hint2'); };
    api.onReveal = function () { cur = sol.map(function (r) { return r.slice(); }); paint(); };
  };

  /* ---------- 7. DEDUCE: verificación de comprensión (preguntas sobre las pruebas) ---------- */
  Game.puzzles.deduce = function (api, cfg) {
    var rnd = rng(cfg.seed || 3), qs = cfg.questions, qi = 0, hard = Game.hard(), wrongs = 0;
    var box = document.createElement('div'); box.className = 'deduce'; api.body.appendChild(box);
    var qEl = document.createElement('p'); qEl.className = 'dq'; var opts = document.createElement('div'); opts.className = 'dopts'; var pr = document.createElement('p'); pr.className = 'moves';
    box.appendChild(pr); box.appendChild(qEl); box.appendChild(opts);
    function show() {
      var q = qs[qi]; qEl.textContent = t(q.q); pr.textContent = t('pz.deduce.n', { n: qi + 1, total: qs.length }); opts.innerHTML = '';
      var idx = q.opts.map(function (_, i) { return i; }); for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = idx[i]; idx[i] = idx[j]; idx[j] = x; }
      idx.forEach(function (i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn dopt'; b.textContent = t(q.opts[i]); b.dataset.i = i;
        b.onclick = function () {
          if (i === q.answer) { b.classList.add('ok'); qi++; api.msg.textContent = t('pz.deduce.right'); if (qi >= qs.length) { wrongs ? 0 : 0; api.solve(); } else setTimeout(function () { api.msg.textContent = ''; show(); }, 700); }
          else { b.classList.add('bad'); b.disabled = true; wrongs++; api.msg.textContent = t('pz.deduce.wrong'); api.fail(); } };
        opts.appendChild(b); });
    }
    show();
    api.onHint = function () { var q = qs[qi]; api.msg.textContent = t('pz.deduce.hint', { item: t('i.' + q.item + '.name') }); };
    api.onReveal = function () { var q = qs[qi]; $$all(opts).forEach(function (b) { if (+b.dataset.i === q.answer) b.classList.add('ok'); }); };
    function $$all(el) { return Array.prototype.slice.call(el.querySelectorAll('button')); }
  };

  /* ---------- 8. TRIANGULATE: tres marcas apuntan al centro del hueco (episodio 2) ---------- */
  Game.puzzles.triangulate = function (api, cfg) {
    var hard = Game.hard(), tol = (hard ? 3 : 6) * (cfg.tolMul || 1), rnd = rng(cfg.seed || 7), pts = cfg.points, T = cfg.target;
    function bear(p) { return (Math.atan2(T.y - p.y, T.x - p.x) * 180 / Math.PI + 360) % 360; }
    var want = pts.map(bear), cur = pts.map(function (_, i) { return Math.round((want[i] + 40 + rnd() * 240) % 360); });
    var box = document.createElement('div'); box.className = 'tri'; api.body.appendChild(box);
    var svg = svgEl('svg', { viewBox: '0 0 200 200', class: 'tri-svg' }, box);
    svgEl('rect', { x: 2, y: 2, width: 196, height: 196, rx: 6, fill: 'rgba(95,214,207,.05)', stroke: 'currentColor', 'stroke-opacity': .35 }, svg);
    for (var g = 40; g < 200; g += 40) { svgEl('path', { d: 'M' + g + ' 2V198M2 ' + g + 'H198', stroke: 'currentColor', 'stroke-opacity': .12 }, svg); }
    var lines = [], dots = [], guide = null;
    pts.forEach(function (p, i) {
      lines.push(svgEl('line', { class: 'tl', x1: p.x, y1: p.y, x2: p.x, y2: p.y }, svg));
      dots.push(svgEl('circle', { cx: p.x, cy: p.y, r: 4.5, class: 'td' }, svg));
      var tx = svgEl('text', { x: p.x + 7, y: p.y - 6, class: 'tt' }, svg); tx.textContent = t(p.label);
    });
    var ctrl = document.createElement('div'); ctrl.className = 'tri-ctrl'; box.appendChild(ctrl); var ins = [];
    pts.forEach(function (p, i) {
      var row = document.createElement('label'); row.className = 'trow'; var sp = document.createElement('span'); sp.textContent = t(p.label);
      var inp = document.createElement('input'); inp.type = 'range'; inp.min = 0; inp.max = 359; inp.step = 1; inp.value = cur[i]; inp.setAttribute('aria-label', t('pz.tri.bearing', { name: t(p.label) }));
      var out = document.createElement('output'); out.textContent = cur[i] + '°';
      inp.oninput = function () { cur[i] = +inp.value; out.textContent = cur[i] + '°'; draw(); Game.audio && Game.audio.sfx('hover'); check(); };
      row.appendChild(sp); row.appendChild(inp); row.appendChild(out); ctrl.appendChild(row); ins.push({ inp: inp, out: out });
    });
    var meter = document.createElement('div'); meter.className = 'tri-meter'; meter.innerHTML = '<i></i>'; if (!hard) ctrl.appendChild(meter);
    function dAng(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
    function draw() { pts.forEach(function (p, i) { var a = cur[i] * Math.PI / 180; lines[i].setAttribute('x2', p.x + Math.cos(a) * 260); lines[i].setAttribute('y2', p.y + Math.sin(a) * 260); }); var worst = Math.max.apply(null, pts.map(function (_, i) { return dAng(cur[i], want[i]); }));
      var m = meter.firstChild; if (m) m.style.width = Math.max(4, Math.round(100 - Math.min(worst, 60) / 60 * 96)) + '%'; }
    function check() { var ok = pts.every(function (_, i) { return dAng(cur[i], want[i]) <= tol; }); if (ok) { api.msg.textContent = t('pz.tri.ok'); api.solve(); } }
    draw();
    api.msg.textContent = t('pz.tri.intro');
    api.onHint = function (n) {
      if (n === 1) { api.msg.textContent = t('pz.tri.hint1'); return; }
      var w = 0, wi = 0; pts.forEach(function (_, i) { var e = dAng(cur[i], want[i]); if (e > w) { w = e; wi = i; } });
      if (guide) guide.remove(); var p = pts[wi], a = want[wi] * Math.PI / 180;
      guide = svgEl('line', { class: 'tg', x1: p.x, y1: p.y, x2: p.x + Math.cos(a) * 24, y2: p.y + Math.sin(a) * 24 }, svg); api.msg.textContent = t('pz.tri.hint2', { name: t(pts[wi].label) });
    };
    api.onReveal = function () { cur = want.slice(); ins.forEach(function (o, i) { o.inp.value = cur[i]; o.out.textContent = cur[i] + '°'; }); draw(); };
  };

  /* ---------- 9. ORDER: ordenar los pasos de un ritual (toca dos tarjetas para intercambiarlas) ---------- */
  Game.puzzles.order = function (api, cfg) {
    var hard = Game.hard(), rnd = rng(cfg.seed || 9), steps = cfg.steps.slice(), order = steps.map(function (_, i) { return i; });
    do { for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; } } while (order.every(function (v, i) { return v === i; }));
    var box = document.createElement('div'); box.className = 'ordp'; api.body.appendChild(box);
    var list = document.createElement('ol'); list.className = 'ord'; box.appendChild(list);
    var chk = document.createElement('button'); chk.type = 'button'; chk.className = 'btn primary'; chk.textContent = t('ui.btn.check'); box.appendChild(chk);
    var sel = -1, fixedUpTo = 0;
    function paint(marks) {
      list.innerHTML = '';
      order.forEach(function (v, pos) {
        var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'ocard' + (sel === pos ? ' sel' : '') + (pos < fixedUpTo ? ' lock' : '') + (marks && marks[pos] ? ' good' : '');
        b.innerHTML = '<span class="n">' + (pos + 1) + '</span><span class="tx"></span>'; b.lastChild.textContent = t(steps[v]);
        b.onclick = function () { if (pos < fixedUpTo) return; Game.audio && Game.audio.sfx('hover');
          if (sel < 0) { sel = pos; } else if (sel === pos) { sel = -1; } else { var tmp = order[sel]; order[sel] = order[pos]; order[pos] = tmp; sel = -1; api.msg.textContent = ''; }
          paint(); };
        li.appendChild(b); list.appendChild(li);
      });
    }
    chk.onclick = function () {
      var marks = order.map(function (v, i) { return v === i; }), good = marks.filter(Boolean).length;
      if (good === order.length) { paint(marks); api.msg.textContent = t('pz.ord.ok'); api.solve(); return; }
      api.fail(); if (hard) { api.msg.textContent = t('pz.ord.no'); } else { paint(marks); api.msg.textContent = t('pz.ord.some', { n: good, total: order.length }); }
    };
    paint(); api.msg.textContent = t(cfg.intro || 'pz.ord.intro');
    api.onHint = function (n) {
      if (n === 1) { api.msg.textContent = t(cfg.hint1 || 'pz.ord.hint1'); return; }
      var pos = fixedUpTo; while (pos < order.length && order[pos] === pos) pos++; if (pos >= order.length) return;
      var from = order.indexOf(pos); var tmp = order[pos]; order[pos] = pos; order[from] = tmp; fixedUpTo = pos + 1; sel = -1; paint(); api.msg.textContent = t('pz.ord.hint2', { n: pos + 1 });
    };
    api.onReveal = function () { order = order.map(function (_, i) { return i; }); fixedUpTo = order.length; paint(order.map(function () { return true; })); };
  };

  /* ---------- 10. TUNE: sintonizar la onda de Eliana y la del yo imposible con la del ancla ---------- */
  Game.puzzles.tune = function (api, cfg) {
    var hard = Game.hard(), mul = cfg.tolMul || 1, tolF = (hard ? 0.18 : 0.3) * mul, tolP = (hard ? 0.32 : 0.55) * mul, F = cfg.freq || 3.4, P = cfg.phase || 1.9, rnd = rng(cfg.seed || 13);
    var f = 1.2 + rnd() * 0.8, ph = (rnd() * 1.5 + 3.8) % 6.28, held = 0, done = false, hintLvl = 0, t0 = performance.now();
    var box = document.createElement('div'); box.className = 'tune'; api.body.appendChild(box);
    var cv = document.createElement('canvas'); cv.width = 520; cv.height = 190; cv.className = 'tune-cv'; box.appendChild(cv);
    var ctrl = document.createElement('div'); ctrl.className = 'tune-ctrl'; box.appendChild(ctrl);
    function slider(labelKey, min, max, step, val, on) {
      var row = document.createElement('label'); row.className = 'trow'; var sp = document.createElement('span'); sp.textContent = t(labelKey);
      var inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val; inp.setAttribute('aria-label', t(labelKey)); inp.oninput = function () { on(+inp.value); };
      row.appendChild(sp); row.appendChild(inp); ctrl.appendChild(row); return inp;
    }
    var sf = slider('pz.tune.eliana', 0.5, 6, 0.05, f, function (v) { var d = v - f; f = v; ph = (ph + d * 0.55 + 6.28 * 4) % 6.28; sp.value = ph; });   // acoplados: mover una arrastra a la otra
    var sp = slider('pz.tune.yo', 0, 6.28, 0.02, ph, function (v) { ph = v; });
    var bar = document.createElement('div'); bar.className = 'tri-meter'; bar.innerHTML = '<i></i>'; ctrl.appendChild(bar);
    var c = cv.getContext('2d'), X0 = 0;
    function dPhase() { var d = Math.abs(ph - P) % 6.28; return d > 3.14 ? 6.28 - d : d; }
    function frame(now) {
      if (done || !box.isConnected) return; requestAnimationFrame(frame);
      if (!document.getElementById('panel-puzzle').classList.contains('open')) return;
      var tt = (now - t0) / 1000, w = cv.width, h = cv.height; c.clearRect(0, 0, w, h);
      c.strokeStyle = 'rgba(95,214,207,.15)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
      function wave(fr, pp, col, lw, noise) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
        for (var x = 0; x <= w; x += 3) { var u = x / w * 6.28 * 1.4, y = Math.sin(fr * u + pp + tt * 0.6) * 0.62 + (noise ? Math.sin(u * 7.3 + tt * 2.1) * noise : 0); c.lineTo(x, h / 2 - y * h * 0.42); } c.stroke(); }
      wave(F, P, 'rgba(255,190,100,.9)', 2.4, 0);
      wave(f, ph, 'rgba(110,235,225,.95)', 2.4, hard ? 0.06 : 0.0);
      var ef = Math.abs(f - F), ep = dPhase(), err = Math.max(ef / (tolF * 3), ep / (tolP * 3)), pct = Math.max(0, Math.min(1, 1 - err));
      if (!hard || hintLvl) bar.firstChild.style.width = Math.max(4, Math.round(pct * 100)) + '%'; else bar.firstChild.style.width = '0%';
      if (ef <= tolF && ep <= tolP) { held += 1 / 60; if (held > 1.3) { done = true; api.msg.textContent = t('pz.tune.ok'); api.solve(); } else api.msg.textContent = t('pz.tune.hold'); }
      else { if (held > 0) api.msg.textContent = ''; held = 0; }
    }
    requestAnimationFrame(frame); api.msg.textContent = t('pz.tune.intro');
    api.onHint = function (n) { hintLvl = n; if (n === 1) api.msg.textContent = t('pz.tune.hint1'); else { api.msg.textContent = t('pz.tune.hint2'); } };
    api.onReveal = function () { f = F; ph = P; sf.value = f; sp.value = ph; };
  };
})(window.Game);
