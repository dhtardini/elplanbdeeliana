/* ============================================================
   EPISODIO 1 · THE ANOMALY  (basado en los capítulos 1-4 del libro)
   Lógica de escenas. Los textos viven en es.js (claves).
   ============================================================ */
(function (G) {
  'use strict';
  var IMG = 'assets/img/', AV = 'assets/img/avatars/';
  var say = function (w, k) { return G.say(w, k); };
  var nar = function (k) { return G.narrate(k); };
  var onceKey = function (k) { return G.seen(k); };
  function hubSeen(hub) { return Object.keys(G.state.seen).filter(function (k) { return k.indexOf('hub:' + hub + ':') === 0; }).length; }
  async function hub(id, opts) {
    var left = opts.filter(function (o) { return !o.exit && (!o.if || o.if()) && (o.once === false || !G.seen('hub:' + id + ':' + o.id)); });
    if (!left.length) { G.toast('ui.nomore'); return; }
    await G.hub(id, opts);
  }
  var X = function (k) { return { id: 'x', key: k || 'camp.exit', exit: true }; };

  var people = {
    eliana: { avatar: AV + 'eliana.webp' }, salvador: { avatar: AV + 'salvador.webp' }, ines: { avatar: AV + 'ines.webp' },
    tarek: { avatar: AV + 'tarek.webp' }, nadir: { avatar: AV + 'nadir.webp' }, silvia: { avatar: AV + 'silvia.webp' },
    custodio: { avatar: AV + 'custodio.webp' }
  };

  var items = {
    informes: { icon: 'tablet' }, estratigrafia: { icon: 'down' }, grabados: { icon: 'glyph' }, lector: { icon: 'lens', usable: true },
    advertencia: { icon: 'doc' }, pulso: { icon: 'eye' }, sello: { icon: 'seal' }, franjas: { icon: 'rings' },
    traduccion: { icon: 'spiral', img: IMG + 'tablilla.webp' }, regla: { icon: 'mask' },
    discos: { icon: 'rings', img: IMG + 'corredor.webp' }, escaner: { icon: 'lens' }, umbrales: { icon: 'glyph', img: IMG + 'muro.webp' }, eco: { icon: 'eye', img: IMG + 'runas.webp' }
  };

  /* ---------------- CAMPAMENTO ---------------- */
  var camp = {
    bg: IMG + 'portada-escena.webp', ar: 1371 / 1980, mood: 'camp',
    people: ['salvador', 'ines', 'tarek', 'nadir'],
    hotspots: [
      { id: 'mochila', x: 6, y: 80, w: 26, h: 17, icon: 'tablet', onClick: async function () { await nar('camp.mochila'); G.give('informes'); } },
      { id: 'estratos', x: 62, y: 44, w: 34, h: 14, icon: 'down', onClick: async function () { await nar('camp.estratos'); G.give('estratigrafia'); G.inc('curiosity', 0); } },
      { id: 'grabados', x: 36, y: 74, w: 22, h: 10, icon: 'glyph', onClick: async function () { await nar('camp.grabados'); G.give('grabados'); } },
      { id: 'luna', x: 40, y: 6, w: 22, h: 18, icon: 'eye', onClick: async function () { await nar('camp.luna'); } },
      { id: 'puerta', x: 50, y: 56, w: 22, h: 20, icon: 'down', onClick: async function () {
        if (!G.f('briefed') || !G.f('ines1')) { await say('eliana', 'camp.gate'); return; }
        await nar('camp.desc'); await G.goto('antecamara');
      } }
    ],
    talk: {
      salvador: async function () {
        await hub('camp.sal', [
          { id: 'q1', key: 'camp.sal.q1', run: async function () { await say('salvador', 'camp.sal.a1'); } },
          { id: 'q2', key: 'camp.sal.q2', if: function () { return !G.f('briefed'); }, run: async function () {
            await say('salvador', 'camp.sal.a2');
            var c = await G.choose([{ id: 'c1', key: 'camp.sal.c1' }, { id: 'c2', key: 'camp.sal.c2' }, { id: 'c3', key: 'camp.sal.c3' }]);
            if (c === 'c1') { G.inc('caution'); G.inc('trust'); } else if (c === 'c2') { G.inc('curiosity'); } else { G.inc('trust', 2); }
            await say('salvador', 'camp.sal.r' + c.slice(1));
            G.set('briefed'); G.set('plan', c);
            if (!G.has('lector') && !G.f('ines1')) G.objective('obj.camp');
            checkReady();
          } },
          X()
        ]);
      },
      ines: async function () {
        if (!G.f('ines1')) {
          await say('eliana', 'camp.ines.q1'); await say('ines', 'camp.ines.a1'); await say('eliana', 'camp.ines.e1'); await nar('camp.ines.n1');
          await say('ines', 'camp.ines.a2'); G.give('lector'); G.set('ines1'); checkReady();
        } else await say('ines', 'camp.ines.again');
      },
      tarek: async function () {
        await hub('camp.tarek', [
          { id: 'q1', key: 'camp.tarek.q1', run: async function () { await nar('camp.tarek.a1'); } },
          { id: 'q2', key: 'camp.tarek.q2', run: async function () { await say('tarek', 'camp.tarek.a2'); } },
          { id: 'q3', key: 'camp.tarek.q3', run: async function () { await say('tarek', 'camp.tarek.a3'); G.inc('curiosity'); } },
          X()
        ]);
      },
      nadir: async function () { await say('nadir', 'camp.nadir.a1'); await say('eliana', 'camp.nadir.e1'); }
    },
    onEnter: async function () {
      if (G.f('camp_intro')) return;
      G.set('camp_intro'); G.objective('obj.camp');
      await nar('camp.n1'); await nar('camp.n2');
      await say('eliana', 'camp.e1'); await say('salvador', 'camp.s1'); await say('eliana', 'camp.e2'); await nar('camp.n3');
    }
  };
  function checkReady() { if (G.f('briefed') && G.f('ines1')) G.objective('obj.descend'); }

  /* ---------------- ANTECÁMARA ---------------- */
  async function runSeal() {
    var ok = await G.puzzle('scan', { id: 'sello', title: 'pz.scan.title', desc: 'pz.scan.desc', seed: 7, sealIndex: 19 });
    if (!ok) { G.objective('obj.seal'); await nar('an.imagenes'); return; }
    await nar('an.seal.n1'); G.give('sello'); await nar('an.seal.n2');
    G.set('sello_done'); G.music('chamber'); await G.goto('corredor');
  }
  async function checkPulse() {
    if (G.f('pulse') || !G.f('nucleo') || !G.has('advertencia')) return;
    G.set('pulse');
    await nar('an.pulse.n1'); G.sfx('pulse'); G.music('tension'); G.flash('#bfffe9'); G.shake();
    await nar('an.pulse.n2');
    await G.vision(['vz.1', 'vz.2', 'vz.3', 'vz.4'], { sfx: 'memory' });
    G.give('pulso'); G.music('under');
    await say('eliana', 'an.pulse.e1'); await say('ines', 'an.pulse.ines1');
    await nar('an.pulse.n3'); G.inc('curiosity');
    await G.fade(1, 900); await nar('an.night.n1'); await nar('an.night.n2'); await G.fade(0, 700);
    G.objective('obj.seal'); await runSeal();
  }
  var antecamara = {
    bg: IMG + 'escena-2-esfera.webp', ar: 900 / 1587, mood: 'under',
    people: ['ines', 'silvia'],
    hotspots: [
      { id: 'nucleo', x: 30, y: 38, w: 40, h: 26, icon: 'search', onClick: async function () {
        if (G.f('nucleo')) { await nar('an.nucleo.again'); return; }
        await nar('an.nucleo1'); await say('eliana', 'an.nucleo2'); await say('eliana', 'an.nucleo3'); await say('silvia', 'an.ing3'); await say('eliana', 'an.nucleo4');
        G.set('nucleo'); G.inc('caution'); await checkPulse();
      } },
      { id: 'anillos', x: 16, y: 18, w: 68, h: 18, icon: 'rings', onClick: async function () { await nar('an.anillos'); } },
      { id: 'base', x: 22, y: 72, w: 56, h: 18, icon: 'lens', useWith: 'lector',
        onClick: async function () { if (G.has('lector')) G.toast('an.base.hint'); else await say('eliana', 'an.base.no'); },
        onUse: async function () {
          if (G.has('advertencia')) { await nar('an.base.n1'); return; }
          await say('ines', 'an.base.ines1'); await say('salvador', 'an.base.sal'); await say('ines', 'an.base.ines2'); await nar('an.base.n1');
          G.give('advertencia'); await checkPulse();
        } },
      { id: 'imagenes', x: 4, y: 40, w: 22, h: 22, icon: 'doc', if: function () { return G.f('pulse') && !G.has('sello'); }, onClick: async function () { await runSeal(); } },
      { id: 'salida', x: 76, y: 56, w: 20, h: 16, icon: 'down', if: function () { return G.has('sello'); }, onClick: async function () { await G.goto('corredor'); } }
    ],
    talk: {
      ines: async function () { await say('ines', G.has('advertencia') ? 'an.ines.post' : 'an.ines.pre'); },
      silvia: async function () { await say('silvia', 'an.ing.again'); }
    },
    onEnter: async function () {
      if (G.f('an_intro')) return;
      G.set('an_intro'); G.objective('obj.antecamara');
      await nar('an.n1'); await nar('an.n2');
      await say('silvia', 'an.ing1'); await say('eliana', 'an.e1'); await say('silvia', 'an.ing2'); await nar('an.n3');
    }
  };

  /* ---------------- CÁMARA LATERAL ---------------- */
  async function activate() {
    G.set('ca_act');
    await nar('ca.act.n1'); G.sfx('pulse'); G.flash('#9dffb4');
    await say('ines', 'ca.act.ines1'); await say('eliana', 'ca.act.e1'); await say('ines', 'ca.act.ines2');
    await nar('ca.act.n2');
    await G.vision(['vv.1', 'vv.2'], { sfx: 'memory', img: IMG + 'rostro.webp' });
    await say('ines', 'ca.act.ines3'); await nar('ca.act.n3');
    await say('silvia', 'ca.act.ing'); await say('salvador', 'ca.act.sal'); await nar('ca.act.n4');
    G.music('tension'); await G.goto('horizonte');
  }
  var camara = {
    bg: IMG + 'escena-1-monolito.webp', ar: 900 / 1587, mood: 'chamber',
    people: ['ines'],
    hotspots: [
      { id: 'monolito', x: 28, y: 56, w: 40, h: 22, icon: 'rings', onClick: async function () { await nar('ca.mono'); } },
      { id: 'inscripciones', x: 6, y: 12, w: 88, h: 30, icon: 'glyph', onClick: async function () {
        if (G.f('ca_act')) { await G.goto('horizonte'); return; }
        if (!G.has('franjas')) { await say('eliana', 'ca.insc.no'); return; }
        var ok = await G.puzzle('bands', { id: 'franjas', title: 'pz.bands.title', desc: 'pz.bands.desc',
          order: ['pz.band.cond', 'pz.band.cuerpo', 'pz.band.umbrales', 'pz.band.olvido'], options: ['pz.band.olvido', 'pz.band.cond', 'pz.band.umbrales', 'pz.band.cuerpo'] });
        if (ok) await activate();
      } },
      { id: 'hueco', x: 40, y: 72, w: 18, h: 10, icon: 'hand', onClick: async function () {
        if (G.f('hueco')) { await nar('ca.hueco.done'); return; }
        await nar('ca.hueco1'); await say('ines', 'ca.hueco2'); await say('eliana', 'ca.hueco3'); await say('ines', 'ca.hueco4');
        var c = await G.choose([{ id: 'back', key: 'ca.hueco.c1' }, { id: 'hand', key: 'ca.hueco.c2', decisive: true }]);
        G.set('hueco', c);
        if (c === 'back') { G.inc('caution'); await nar('ca.hueco.r1'); } else { G.inc('curiosity', 2); await G.vision(['ca.hueco.v'], { sfx: 'memory', img: IMG + 'mano.webp' }); await nar('ca.hueco.r2'); }
      } }
    ],
    talk: {
      ines: async function () {
        await hub('ca.ines', [
          { id: 'q1', key: 'ca.ines.q1', run: async function () { await say('ines', 'ca.ines.a1'); G.give('franjas'); G.objective('obj.camara'); } },
          { id: 'q2', key: 'ca.ines.q2', if: function () { return G.has('franjas'); }, run: async function () { await say('ines', 'ca.ines.a2'); } },
          { id: 'q3', key: 'ca.ines.q3', if: function () { return G.has('sello'); }, run: async function () { await say('ines', 'ca.ines.a3'); } },
          X()
        ]);
        if (G.has('franjas') && !G.f('ca_act')) G.toast('ca.ines.tip');
      }
    },
    onEnter: async function () {
      if (G.f('ca_intro')) return;
      G.set('ca_intro'); G.objective('obj.camara');
      await nar('ca.n1'); await nar('ca.n2'); await say('ines', 'ca.ines1'); await say('eliana', 'ca.e1'); await nar('ca.n3');
    }
  };

  /* ---------------- HORIZONTE ---------------- */
  async function runSeq() {
    var ok = await G.puzzle('sequence', { id: 'secuencia', title: 'pz.seq.title', desc: 'pz.seq.desc', sequence: [1, 1, 2, 3, 5, 8], answer: 13, choices: [11, 12, 13, 21] });
    if (!ok) { G.objective('obj.translate'); return; }
    await say('ines', 'hz.ines4'); await say('ines', 'hz.ines5'); G.give('traduccion'); await G.vision(['hz.tab'], { sfx: 'clue', img: IMG + 'tablilla.webp' });
    await say('eliana', 'hz.e3'); await say('ines', 'hz.ines6');
    await say('salvador', 'hz.sal2');
    var c = await G.choose([{ id: 'c1', key: 'hz.c1' }, { id: 'c2', key: 'hz.c2' }]);
    if (c === 'c1') { G.inc('trust'); G.inc('curiosity'); await say('salvador', 'hz.r1a'); await say('ines', 'hz.r1b'); }
    else { G.inc('caution'); await say('salvador', 'hz.r2'); }
    await nar('hz.n6'); G.sfx('pulse'); G.shake(); G.music('tension');
    await nar('hz.n7'); G.set('cus_appeared'); G.refresh();
    await say('salvador', 'hz.sal3'); await say('custodio', 'hz.cus1'); await say('ines', 'hz.ines7'); await say('custodio', 'hz.cus2');
    await say('custodio', 'hz.cus3'); G.give('regla'); await say('eliana', 'hz.e4'); await say('custodio', 'hz.cus4');
    await say('salvador', 'hz.sal4'); await say('custodio', 'hz.cus5'); await nar('hz.n8');
    G.objective('obj.custodio'); await custodioHub();
  }
  async function custodioHub() {
    var Q = function (n, extra) { return { id: 'q' + n, key: 'hz.cq' + n, if: extra, run: async function () { await say('custodio', 'hz.ca' + n); } }; };
    var r = await G.hub('cus', [
      Q(1), Q(2), Q(3), Q(4),
      { id: 'q5', key: 'hz.cq5', if: function () { return G.seen('hub:cus:q4'); }, run: async function () { await say('custodio', 'hz.ca5'); G.inc('curiosity'); } },
      Q(6),
      { id: 'q7', key: 'hz.cq7', if: function () { return G.seen('hub:cus:q6'); }, run: async function () { await say('custodio', 'hz.ca7'); } },
      Q(8),
      { id: 'x', key: 'hz.cexit', exit: true, if: function () { return hubSeen('cus') >= 3; } }
    ]);
    if (r !== 'x' && hubSeen('cus') < 3) return;
    G.set('hz_end');
    await nar('hz.n9'); G.sfx('pulse'); G.shake();
    await say('ines', 'hz.ines8'); await say('custodio', 'hz.cus6'); await say('eliana', 'hz.e5'); await nar('hz.n10');
    await say('custodio', 'hz.cus7'); G.music('threshold'); await G.goto('muro');
  }
  var horizonte = {
    bg: IMG + 'escena-4-custodio.webp', ar: 900 / 1587, mood: 'tension',
    people: function (G) { var l = ['salvador', 'ines']; if (G.f('cus_appeared')) l.push('custodio'); return l; },
    hotspots: [
      { id: 'libreta', x: 6, y: 78, w: 30, h: 16, icon: 'doc', if: function () { return G.f('hz_intro') && !G.has('traduccion'); }, onClick: async function () { await nar('hz.libreta'); await runSeq(); } },
      { id: 'custodio', x: 32, y: 30, w: 38, h: 52, icon: 'mask', if: function () { return G.f('cus_appeared'); }, onClick: async function () {
        if (G.f('hz_end')) { await say('custodio', 'hz.cus7'); await G.goto('muro'); } else await custodioHub();
      } }
    ],
    talk: {
      salvador: async function () { await say('salvador', G.f('cus_appeared') ? 'hz.sal4' : 'hz.sal2'); },
      ines: async function () { await say('ines', G.has('traduccion') ? 'hz.ines6' : 'hz.ines3'); },
      custodio: async function () { if (G.f('hz_end')) { await say('custodio', 'hz.cus7'); await G.goto('muro'); } else await custodioHub(); }
    },
    onEnter: async function () {
      if (G.f('hz_intro')) return;
      G.set('hz_intro'); G.objective('obj.sky'); G.music('tension');
      await nar('hz.n1'); await nar('hz.n2'); await say('salvador', 'hz.sal1'); await nar('hz.n3'); await nar('hz.n4');
      await say('ines', 'hz.ines1'); await say('eliana', 'hz.e1'); await say('ines', 'hz.ines2');
      await nar('hz.n5'); await say('eliana', 'hz.e2'); await say('ines', 'hz.ines3');
      G.objective('obj.translate'); await runSeq();
    }
  };


  /* ---------------- CORREDOR DE LOS DISCOS (nuevo) ---------------- */
  async function runDial() {
    var ok = await G.puzzle('dial', { id: 'discos', title: 'pz.dial.title', desc: 'pz.dial.desc', seed: 11 });
    if (!ok) { G.objective('obj.dial'); return; }
    await nar('cr.ok.n1'); await say('tarek', 'cr.ok.tarek'); await nar('cr.ok.n2'); G.music('chamber'); await G.goto('camara');
  }
  var corredor = {
    bg: IMG + 'corredor.webp', ar: 0.5351, mood: 'chamber',
    people: ['ines', 'tarek'],
    hotspots: [
      { id: 'disco1', x: 0, y: 22, w: 24, h: 50, icon: 'rings', onClick: async function () { await nar('cr.disco1'); if (!G.has('discos')) { G.give('discos'); G.objective('obj.dial'); } } },
      { id: 'disco2', x: 76, y: 22, w: 24, h: 50, icon: 'rings', onClick: async function () { await nar('cr.disco2'); } },
      { id: 'puerta', x: 36, y: 33, w: 28, h: 33, icon: 'lock', onClick: async function () {
        if (!G.has('discos')) { await say('eliana', 'cr.puerta.no'); return; }
        await runDial();
      } }
    ],
    talk: {
      ines: async function () { await say('ines', G.has('discos') ? 'cr.ines.b' : 'cr.ines.a'); },
      tarek: async function () { await say('tarek', G.has('discos') ? 'cr.tarek.b' : 'cr.tarek.a'); }
    },
    onEnter: async function () {
      if (G.f('cr_intro')) return;
      G.set('cr_intro'); G.objective('obj.corredor'); G.music('chamber');
      await nar('cr.n1'); await say('tarek', 'cr.tarek1'); await say('ines', 'cr.ines1'); await say('eliana', 'cr.e1'); await nar('cr.n2');
    }
  };

  /* ---------------- MURO DE UMBRALES (nuevo) ---------------- */
  async function runGrid() {
    var ok = await G.puzzle('grid', { id: 'umbrales', title: 'pz.grid.title', desc: 'pz.grid.desc', seed: 21 });
    if (!ok) { G.objective('obj.muro'); return; }
    await nar('mu.ok.n1'); G.give('umbrales'); await say('ines', 'mu.ok.ines'); await say('nadir', 'mu.ok.nadir'); await nar('mu.ok.n2');
    G.music('threshold'); await G.goto('runas');
  }
  var muro = {
    bg: IMG + 'muro.webp', ar: 0.6048, mood: 'tension',
    people: ['tarek', 'ines', 'nadir'],
    hotspots: [
      { id: 'escaner', x: 10, y: 44, w: 34, h: 22, icon: 'lens', onClick: async function () {
        if (G.has('escaner')) { await nar('mu.scan.again'); return; }
        await nar('mu.scan'); await say('tarek', 'mu.scan.tarek'); G.give('escaner'); G.objective('obj.muro');
      } },
      { id: 'simbolos', x: 55, y: 20, w: 45, h: 60, icon: 'glyph', onClick: async function () {
        if (!G.has('escaner')) { await say('eliana', 'mu.sym.no'); return; }
        await runGrid();
      } }
    ],
    talk: {
      tarek: async function () { await say('tarek', G.has('escaner') ? 'mu.tarek.b' : 'mu.tarek.a'); },
      ines: async function () { await say('ines', 'mu.ines.a'); },
      nadir: async function () { await say('nadir', 'mu.nadir.a'); await say('eliana', 'mu.nadir.e'); }
    },
    onEnter: async function () {
      if (G.f('mu_intro')) return;
      G.set('mu_intro'); G.objective('obj.muro'); G.music('tension');
      await nar('mu.n1'); await say('tarek', 'mu.tarek1'); await say('eliana', 'mu.e1'); await say('nadir', 'mu.nadir1'); await nar('mu.n2');
    }
  };

  /* ---------------- LA LOSA DE RUNAS (nuevo) ---------------- */
  async function runEcho() {
    var ok = await G.puzzle('echo', { id: 'eco', title: 'pz.echo.title', desc: 'pz.echo.desc', seed: 5 });
    if (!ok) { G.objective('obj.runas'); return; }
    await nar('ru.ok.n1'); G.give('eco'); await say('silvia', 'ru.ok.silvia'); await say('ines', 'ru.ok.ines'); await nar('ru.ok.n2');
    G.music('tension'); await G.goto('mecanismo');
  }
  var runas = {
    bg: IMG + 'runas.webp', ar: 0.4926, mood: 'threshold',
    people: ['ines', 'silvia'],
    hotspots: [
      { id: 'losa', x: 22, y: 33, w: 55, h: 38, icon: 'glyph', onClick: async function () { if (!G.f('ru_try')) { G.set('ru_try'); await nar('ru.losa1'); } await runEcho(); } },
      { id: 'luces', x: 2, y: 8, w: 30, h: 18, icon: 'eye', onClick: async function () { await nar('ru.luces'); } },
      { id: 'cables', x: 4, y: 84, w: 55, h: 12, icon: 'search', onClick: async function () { await say('silvia', 'ru.cables'); } }
    ],
    talk: {
      ines: async function () { await say('ines', 'ru.ines.a'); },
      silvia: async function () { await say('silvia', 'ru.silvia.a'); }
    },
    onEnter: async function () {
      if (G.f('ru_intro')) return;
      G.set('ru_intro'); G.objective('obj.runas'); G.music('threshold');
      await nar('ru.n1'); await say('silvia', 'ru.silvia1'); await say('ines', 'ru.ines1'); await say('eliana', 'ru.e1'); await nar('ru.n2');
    }
  };

  /* ---------------- EL MECANISMO (nuevo) ---------------- */
  async function runDeduce() {
    var ok = await G.puzzle('deduce', { id: 'comprension', title: 'pz.deduce.title', desc: 'pz.deduce.desc', seed: 3, questions: [
      { q: 'pz.dq1', opts: ['pz.dq1.a', 'pz.dq1.b', 'pz.dq1.c'], answer: 1, item: 'sello' },
      { q: 'pz.dq2', opts: ['pz.dq2.a', 'pz.dq2.b', 'pz.dq2.c'], answer: 0, item: 'franjas' },
      { q: 'pz.dq3', opts: ['pz.dq3.a', 'pz.dq3.b', 'pz.dq3.c'], answer: 2, item: 'regla' },
      { q: 'pz.dq4', opts: ['pz.dq4.a', 'pz.dq4.b', 'pz.dq4.c'], answer: 0, item: 'traduccion' }
    ] });
    if (!ok) { G.objective('obj.mecanismo'); return; }
    G.set('me_done'); await nar('me.ok.n1'); G.sfx('pulse'); G.shake(); await say('custodio', 'me.ok.cus1'); await say('silvia', 'me.ok.silvia');
    await say('custodio', 'me.ok.cus2'); await nar('me.ok.n2'); G.music('threshold'); await G.goto('umbral');
  }
  var mecanismo = {
    bg: IMG + 'mecanismo.webp', ar: 0.6383, mood: 'tension',
    people: ['custodio', 'silvia'],
    hotspots: [
      { id: 'nucleo', x: 38, y: 58, w: 28, h: 20, icon: 'eye', onClick: async function () {
        if (G.f('me_done')) { await G.goto('umbral'); return; }
        if (!G.f('me_ask')) { G.set('me_ask'); await say('custodio', 'me.cus.ask'); }
        await runDeduce();
      } },
      { id: 'anillos', x: 6, y: 4, w: 88, h: 40, icon: 'rings', onClick: async function () { await nar('me.anillos'); } },
      { id: 'pasarela', x: 12, y: 22, w: 22, h: 20, icon: 'search', onClick: async function () { await say('silvia', 'me.pasarela'); } }
    ],
    talk: {
      custodio: async function () { if (G.f('me_done')) { await say('custodio', 'me.ok.cus2'); await G.goto('umbral'); } else { await say('custodio', 'me.cus.ask'); await runDeduce(); } },
      silvia: async function () { await say('silvia', 'me.silvia.a'); }
    },
    onEnter: async function () {
      if (G.f('me_intro')) return;
      G.set('me_intro'); G.objective('obj.mecanismo'); G.music('tension');
      await nar('me.n1'); await say('silvia', 'me.silvia1'); await say('custodio', 'me.cus1'); await say('eliana', 'me.e1'); await nar('me.n2');
    }
  };

  /* ---------------- UMBRAL ---------------- */
  async function checkVolunteer() {
    if (G.f('volunteer') || !G.f('um_cus') || !G.f('um_ines')) return;
    G.set('volunteer');
    await say('nadir', 'um.vol.nadir1'); await say('salvador', 'um.vol.sal'); await say('nadir', 'um.vol.nadir2'); await nar('um.vol.n1');
    await say('custodio', 'um.vol.cus1'); await say('nadir', 'um.vol.nadir3'); await say('custodio', 'um.vol.cus2'); await nar('um.vol.n2');
    G.objective('obj.decide'); G.toast('obj.decide');
  }
  async function decide() {
    await nar('um.dec.n1'); await say('nadir', 'um.dec.nadir1'); await nar('um.dec.n2'); await say('eliana', 'um.dec.e1'); await say('nadir', 'um.dec.nadir2');
    G.objective('obj.decide'); G.checkpoint();
    var c = await G.choose([{ id: 'A', key: 'um.dec.c1', say: false, decisive: true }, { id: 'B', key: 'um.dec.c2', say: false, decisive: true }], 'um.dec.prompt');
    if (c === 'A') {
      G.set('ending', 'A');
      await say('custodio', 'um.A.cus1'); await nar('um.A.n1'); await nar('um.A.n2'); G.sfx('memory');
      await say('custodio', 'um.A.cus2'); await say('nadir', 'um.A.nadir1'); await say('nadir', 'um.A.nadir2'); G.flash('#ffffff'); await nar('um.A.n3');
      await say('custodio', 'um.A.cus3'); G.sfx('pulse'); G.shake(); await nar('um.A.n4'); await say('eliana', 'um.A.e1'); await say('custodio', 'um.A.cus4'); await nar('um.A.n5');
      await G.endGame('renuncia');
    } else {
      G.set('ending', 'B'); G.inc('caution');
      await say('eliana', 'um.B.e1'); await say('nadir', 'um.B.nadir1'); await say('eliana', 'um.B.e2'); await nar('um.B.n1');
      await say('custodio', 'um.B.cus1'); await say('ines', 'um.B.ines1'); await say('custodio', 'um.B.cus2'); await nar('um.B.n2');
      await G.endGame('limite');
    }
  }
  var umbral = {
    bg: IMG + 'escena-3-poliedros.webp', ar: 900 / 1587, mood: 'threshold',
    people: ['custodio', 'ines', 'salvador', 'nadir'],
    hotspots: [
      { id: 'poliedros', x: 26, y: 22, w: 66, h: 32, icon: 'eye', onClick: async function () { await nar('um.poli'); } },
      { id: 'placa', x: 28, y: 84, w: 44, h: 13, icon: 'lock', onClick: async function () {
        if (!G.f('volunteer')) { await say('eliana', 'um.placa.no'); return; }
        await decide();
      } }
    ],
    talk: {
      custodio: async function () {
        await hub('um.cus', [
          { id: 'q1', key: 'um.cq1', run: async function () { await say('custodio', 'um.ca1'); } },
          { id: 'q2', key: 'um.cq2', if: function () { return G.seen('hub:um.cus:q1'); }, run: async function () { await say('custodio', 'um.ca2'); G.set('um_cus'); } },
          { id: 'q3', key: 'um.cq3', run: async function () { await say('custodio', 'um.ca3'); G.set('um_cus'); } },
          X('um.cexit')
        ]);
        await checkVolunteer();
      },
      ines: async function () {
        await hub('um.ines', [
          { id: 'q1', key: 'um.ines.q1', run: async function () { await say('ines', 'um.ines.a1'); } },
          { id: 'q2', key: 'um.ines.q2', if: function () { return G.seen('hub:um.ines:q1'); }, run: async function () { await say('ines', 'um.ines.a2'); await say('ines', 'um.ines.a3'); G.set('um_ines'); } },
          X('um.cexit')
        ]);
        await checkVolunteer();
      },
      salvador: async function () {
        await hub('um.sal', [
          { id: 'q1', key: 'um.sal.q1', run: async function () { await say('salvador', 'um.sal.a1'); } },
          { id: 'q2', key: 'um.sal.q2', if: function () { return G.seen('hub:um.sal:q1'); }, run: async function () { await say('salvador', 'um.sal.a2'); G.inc('trust'); } },
          X('um.cexit')
        ]);
      },
      nadir: async function () {
        if (!G.f('volunteer')) { await say('nadir', 'um.nadir.pre'); return; }
        await hub('um.nadir', [
          { id: 'q1', key: 'um.nadir.q1', run: async function () { await say('nadir', 'um.nadir.a1'); } },
          { id: 'q2', key: 'um.nadir.q2', run: async function () { await say('nadir', 'um.nadir.a2'); } },
          X('um.cexit')
        ]);
      }
    },
    onEnter: async function () {
      if (G.f('um_intro')) return;
      G.set('um_intro'); G.objective('obj.umbral'); G.music('threshold');
      await nar('um.n1'); await say('custodio', 'um.cus1'); await say('salvador', 'um.sal1'); await say('custodio', 'um.cus2'); await nar('um.n2');
    }
  };

  /* ---------------- Consecuencias ---------------- */
  function epilogue(G) {
    var out = [], e = G.f('ending');
    out.push(e === 'A' ? 'ep.A' : 'ep.B');
    if (G.stat('trust') >= 2) out.push('ep.trust');
    out.push(G.stat('caution') >= G.stat('curiosity') ? 'ep.caution' : 'ep.curio');
    if (G.f('hueco') === 'hand') out.push('ep.hand'); else if (G.f('hueco') === 'back') out.push('ep.back');
    var sv = G.state.solved, vals = Object.keys(sv).map(function (k) { return sv[k]; });
    if (vals.some(function (v) { return v === 'assisted'; })) out.push('ep.assist');
    else if (vals.length >= 7 && vals.every(function (v) { return v === 'clean'; })) out.push('ep.clean');
    return out;
  }

  var artA = IMG + 'mano.webp', artB = IMG + 'siluetas.webp';
  G.registerEpisode({
    id: 'ep1', nextEpisode: 'ep2', start: 'camp', people: people, items: items,
    scenes: { camp: camp, antecamara: antecamara, corredor: corredor, camara: camara, horizonte: horizonte, muro: muro, runas: runas, mecanismo: mecanismo, umbral: umbral },
    endings: {
      renuncia: { art: artA, title: 'end.renuncia.title', subtitle: 'end.renuncia.subtitle', text: ['end.renuncia.t1', 'end.renuncia.t2'], hook: 'end.renuncia.hook' },
      limite: { art: artB, title: 'end.limite.title', subtitle: 'end.limite.subtitle', text: ['end.limite.t1', 'end.limite.t2'], hook: 'end.limite.hook' }
    },
    epilogue: epilogue,
    puzzlesList: { sello: 1, franjas: 1, secuencia: 1, discos: 1, umbrales: 1, eco: 1, comprension: 1 },
    intro: ['intro.1', 'intro.2', 'intro.3', 'intro.4', 'intro.5', 'intro.6']
  });
})(window.Game);
