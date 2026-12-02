/* Innova Labs · movimiento común. Todo es mejora: sin este archivo la página se lee completa. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  // aparición
  if (!quieto && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(function (e) { io.observe(e); });
  } else $$('.rv').forEach(function (e) { e.classList.add('in'); });

  // contadores: el número real ya está escrito en la página; solo se anima al verlo
  function contar(e) {
    var fin = parseFloat(e.dataset.n), dec = +(e.dataset.dec || 0), t0 = null;
    function paso(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1400), v = fin * (1 - Math.pow(1 - k, 3));
      e.textContent = (e.dataset.pre || '') + (dec ? v.toFixed(dec).replace('.', ',') : miles(Math.round(v))) + (e.dataset.suf || '');
      if (k < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }
  if (!quieto && 'IntersectionObserver' in window) {
    var ioc = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { contar(e.target); ioc.unobserve(e.target); } }); }, { threshold: .4 });
    $$('[data-n]').forEach(function (e) { ioc.observe(e); });
  }

  // texto grande que se enciende palabra por palabra
  var grandes = $$('.grande');
  grandes.forEach(function (g) {
    if (quieto) return;
    g.innerHTML = g.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
  });

  // inclinación 3D: con ratón sigue el puntero; en celular sigue el scroll
  function inclinar(el, x, y, fuerza) {
    el.style.setProperty('--ty', (x * fuerza).toFixed(2) + 'deg');
    el.style.setProperty('--tx', (-y * fuerza).toFixed(2) + 'deg');
    el.style.setProperty('--gx', ((x + .5) * 100).toFixed(0) + '%');
    el.style.setProperty('--gy', ((y + .5) * 100).toFixed(0) + '%');
  }
  if (!quieto && fino) {
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (ev) { var r = el.getBoundingClientRect(); inclinar(el, (ev.clientX - r.left) / r.width - .5, (ev.clientY - r.top) / r.height - .5, 11); });
      el.addEventListener('pointerleave', function () { el.style.removeProperty('--tx'); el.style.removeProperty('--ty'); });
    });
  }

  var rot = $('.hero .rot'), fija = $('.fija'), px = 0, py = 0, pend = false;
  function cuadro() {
    pend = false;
    var h = innerHeight, y = scrollY;
    if (rot && !quieto && y < h * 1.3) {
      var k = y / h;
      rot.style.setProperty('--ry', (-18 + k * 34 + px * 14).toFixed(2) + 'deg');
      rot.style.setProperty('--rx', (8 - k * 10 - py * 8).toFixed(2) + 'deg');
    }
    if (!quieto) grandes.forEach(function (g) {
      var r = g.getBoundingClientRect(), p = Math.min(1, Math.max(0, (h * .9 - r.top) / (h * .55))), ws = g.children, n = Math.ceil(p * ws.length);
      for (var i = 0; i < ws.length; i++) ws[i].classList.toggle('on', i < n);
    });
    if (fija) {
      var plan = $('#precio'), r2 = plan && plan.getBoundingClientRect();
      fija.classList.toggle('ver', y > h * .7 && !(r2 && r2.top < h && r2.bottom > 0) && y + h < d.body.scrollHeight - 320);
    }
  }
  function pedir() { if (!pend) { pend = true; requestAnimationFrame(cuadro); } }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  if (fino && !quieto) addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; pedir(); }, { passive: true });
  cuadro();

  // barras de los controles deslizantes
  function pintaRango(i) { var a = +i.min || 0, b = +i.max || 100; i.style.setProperty('--p', ((i.value - a) / (b - a) * 100) + '%'); }
  $$('input[type=range]').forEach(function (i) { pintaRango(i); i.addEventListener('input', function () { pintaRango(i); }); });

  window.LabsP = { $: $, $$: $$, miles: miles, quieto: quieto, fino: fino, crc: function (n) { return (n < 0 ? '−' : '') + '₡' + miles(Math.abs(Math.round(n))); }, rango: pintaRango };
})();
