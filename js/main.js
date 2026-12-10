(function () {
  'use strict';

  /* Índice de capítulos */
  var chapters = [
    'El mapa', 'La cámara sagrada', 'Los custodios del límite', 'La renuncia', 'El cuerpo',
    'La duplicación', 'La entrada', 'La primera fusión', 'El derrumbe', 'El yo imposible',
    'La alianza', 'El derrumbe de la custodia', 'El despertar', 'Las diferentes líneas frecuenciales',
    'El tiempo', 'La realidad editada', 'El núcleo', 'La primera intervención',
    'El colapso de las realidades', 'El destino del yo imposible', 'La resolución',
    'El Eco de la Mercader', 'El Colapso en el Espejo'
  ];
  var list = document.getElementById('chapList');
  var items = [['Antes de todo', 'Prólogo', '0']].concat(chapters.map(function (t, i) {
    return ['Capítulo ' + (i + 1), t, String(i + 1)];
  }));
  items.forEach(function (c) {
    var li = document.createElement('li');
    li.setAttribute('data-n', c[2] === '0' ? '∅' : c[2]);
    li.className = 'reveal';
    li.innerHTML = '<small>' + c[0] + '</small><strong>' + c[1] + '</strong>';
    list.appendChild(li);
  });

  /* Reveal al hacer scroll */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal, .frag').forEach(function (el, i) {
    if (el.classList.contains('reveal')) el.style.transitionDelay = (el.closest('.hero') ? i * 0.12 : 0) + 's';
    io.observe(el);
  });

  /* Barra de progreso + nav + parallax del hero */
  var bar = document.getElementById('progress');
  var nav = document.getElementById('nav');
  var heroBg = document.getElementById('heroBg');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    nav.classList.toggle('scrolled', y > 40);
    if (y < innerHeight * 1.2) heroBg.style.translate = '0 ' + (y * 0.25) + 'px';
    ticking = false;
  }
  addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* Libro 3D con el puntero */
  var book = document.getElementById('book3d');
  if (book && matchMedia('(hover:hover)').matches) {
    var wrap = book.parentElement;
    wrap.addEventListener('pointermove', function (e) {
      var r = wrap.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      book.style.transform = 'rotateY(' + (x * 22) + 'deg) rotateX(' + (-y * 16) + 'deg)';
      book.style.setProperty('--sx', (100 - (x + 0.5) * 100) + '%');
    });
    wrap.addEventListener('pointerleave', function () {
      book.style.transform = 'rotateY(-12deg) rotateX(2deg)';
      book.style.setProperty('--sx', '120%');
    });
    book.style.transform = 'rotateY(-12deg) rotateX(2deg)';
  }

  /* Tráiler */
  var player = document.getElementById('player');
  var video = document.getElementById('video');
  var playBtn = document.getElementById('playBtn');
  playBtn.addEventListener('click', function () { video.play(); });
  video.addEventListener('play', function () { player.classList.add('playing'); });
  video.addEventListener('ended', function () { player.classList.remove('playing'); video.load(); });
  video.addEventListener('pause', function () { if (video.currentTime === 0) player.classList.remove('playing'); });

  /* Lightbox */
  var lb = document.getElementById('lightbox');
  var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('p');
  document.querySelectorAll('.g-item').forEach(function (b) {
    b.addEventListener('click', function () {
      lbImg.src = b.dataset.src; lbImg.alt = b.dataset.cap; lbCap.textContent = b.dataset.cap;
      lb.hidden = false; document.body.style.overflow = 'hidden';
    });
  });
  function closeLb() { lb.hidden = true; document.body.style.overflow = ''; }
  lb.addEventListener('click', closeLb);
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });

  /* Brasas flotantes */
  var cv = document.getElementById('embers');
  if (cv && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var ctx = cv.getContext('2d'), W, H, ps = [];
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
    size(); addEventListener('resize', size);
    var N = innerWidth < 700 ? 36 : 80;
    function make(init) {
      return {
        x: Math.random() * W, y: init ? Math.random() * H : H + 10,
        r: Math.random() * 1.8 + 0.4, v: Math.random() * 0.5 + 0.15,
        d: Math.random() * Math.PI * 2, a: Math.random() * 0.6 + 0.2,
        c: Math.random() < 0.7 ? '255,150,60' : '60,200,196'
      };
    }
    for (var i = 0; i < N; i++) ps.push(make(true));
    (function loop() {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p, i) {
        p.y -= p.v; p.d += 0.01; p.x += Math.sin(p.d) * 0.35;
        if (p.y < -10) ps[i] = make(false);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = 'rgba(' + p.c + ',' + p.a + ')';
        ctx.shadowColor = 'rgba(' + p.c + ',.9)'; ctx.shadowBlur = 8;
        ctx.fill();
      });
      requestAnimationFrame(loop);
    })();
  }
})();
