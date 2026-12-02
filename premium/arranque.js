/* 2:47 a. m.: los mensajes saltan del celular. Al bajar, Closer los contesta uno por uno. Escena de ejemplo.
   Corre solo desde que carga: lo primero que se ve ya se mueve. */
(function () {
  'use strict';
  var d = document, arr = d.getElementById('arr');
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || d).querySelector(s); }

  if (arr) (function () {
    var MSJ = [
      ['+506 8••• ••42', '¿Precio?', '₡12.900. ¿Se lo aparto?'], ['+506 7••• ••18', '¿Hacen envíos a Cartago?', 'Sí, a Cartago llega mañana'],
      ['+506 6••• ••73', 'Lo quiero', 'Con gusto, ¿a nombre de quién?'], ['+506 8••• ••05', '¿Lo tienen en negro?', 'Sí, en negro y plateado'],
      ['+506 7••• ••91', '¿Puedo pagar al recibir?', 'Sí, paga cuando le llega'], ['+506 6••• ••26', '¿Todavía hay?', 'Sí hay. ¿Cuántos ocupa?'],
      ['+506 8••• ••60', '¿Cuánto sale con envío?', 'Con envío: ₡14.800'], ['+506 7••• ••34', 'Me interesa', 'Le paso foto y precio'],
      ['+506 6••• ••88', '¿Me aparta uno?', 'Apartado. ¿Su dirección?'], ['+506 8••• ••17', '¿Tiene garantía?', 'Sí, se la explico']];
    var mundo = $('.arr-mundo', arr), cel = $('.cel', arr), pila = $('.cel-pila', arr), num = $('#arr-n'), rot = $('#arr-rot'), actos = [].slice.call(arr.querySelectorAll('.acto')), baje = $('.arr-baje', arr), fondo = $('.arr-fondo', arr);
    var movil = function () { return innerWidth <= 900; };
    var TOPE = 40, llegados = 0, contestados = 0, avisos = [], p = 0, acto = -1;
    function medidas() {
      var h = arr.querySelector('.arr-fijo').clientHeight;
      var w = movil() ? Math.min(innerWidth * .52, h * .23) : Math.min(innerWidth * .2, h * .4);
      mundo.style.setProperty('--w', Math.round(w) + 'px'); return { w: w, h: h };
    }
    var M = medidas();
    // lugares alrededor del celular: x, y en anchos de celular; z en píxeles; giro
    var LUGAR = [[-.82, -.62, 110, -9], [.84, -.3, 170, 8], [-.78, .3, 190, 6], [.92, .5, 90, -7], [-.95, -.12, 30, 12], [.78, -.84, 50, -12], [-.62, .76, 120, -5], [.62, .86, 180, 5], [-.6, -.96, -80, 8], [1.12, .1, -60, 10]];
    var CEL = [[-.42, -.78, 60, -7], [.44, -.34, 80, 6], [-.44, .1, 90, 5], [.42, .54, 50, -6], [-.46, -.34, 10, 8], [.4, -1.02, 10, -8], [-.36, .82, 60, -4], [.36, .98, 80, 4], [-.5, -1.1, -110, 6], [.52, .14, -90, 8]];
    function lugar(a, i, fuera) {
      var L = (movil() ? CEL : LUGAR)[i % 10], w = M.w;
      a.style.transform = fuera ? 'translate3d(' + (L[0] * w).toFixed(0) + 'px,' + (L[1] * w).toFixed(0) + 'px,' + L[2] + 'px) rotateZ(' + L[3] + 'deg) scale(1)' : 'translate3d(0,' + (w * .35).toFixed(0) + 'px,4px) scale(.16)';
      a.style.opacity = fuera ? (L[2] < 0 ? .55 : 1) : 0;
      a.style.filter = fuera && L[2] < 0 ? 'blur(1.6px)' : 'none';
    }
    function mini(i, ok) {
      var m = MSJ[i % MSJ.length], e = d.createElement('div'); e.className = 'mini-n' + (ok ? ' ok' : '');
      e.innerHTML = '<i>' + (ok ? '✓' : '💬') + '</i><span>' + (ok ? m[2] : m[1]) + '</span>';
      pila.insertBefore(e, pila.firstChild); while (pila.children.length > 6) pila.removeChild(pila.lastChild);
    }
    function cuenta() { num.textContent = llegados - contestados; rot.textContent = contestados && llegados - contestados === 0 ? 'sin contestar' : 'clientes sin contestar'; arr.classList.toggle('listo', contestados > 0 && llegados === contestados); }
    function llega() {
      var i = avisos.length;
      if (i < 10) {
        var m = MSJ[i], a = d.createElement('div'); a.className = 'aviso';
        a.innerHTML = '<i>💬</i><div><b>' + m[0] + '<time>ahora</time></b><span>' + m[1] + '</span></div>';
        mundo.appendChild(a); avisos.push(a); lugar(a, i, false); void a.offsetWidth; lugar(a, i, true);
      } else avisos.push(null);
      mini(i, false);
    }
    // la avalancha: arranca sola y se acelera
    var reloj;
    function avalancha() {
      if (llegados >= TOPE) return;
      var paso = llegados < 10 ? 1 : 3; llegados = Math.min(TOPE, llegados + paso);
      llega(); cuenta();
      if (!movil() || llegados < 12) { cel.classList.remove('tiembla'); void cel.offsetWidth; cel.classList.add('tiembla'); }
      if (navigator.vibrate && llegados < 5 && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(18);
      reloj = setTimeout(avalancha, Math.max(110, 520 - llegados * 45));
    }
    // contestar según el scroll: de 0 a 40
    function contesta(n) {
      n = Math.round(n); if (n === contestados) return;
      if (n > 0 && llegados < TOPE) { clearTimeout(reloj); while (avisos.length < 10) llega(); llegados = TOPE; }
      var sube = n > contestados; contestados = n;
      avisos.forEach(function (a, i) {
        if (!a) return; var si = i < Math.ceil(n / 3), ya = a.classList.contains('ok');
        if (si !== ya) { a.classList.toggle('ok', si); a.querySelector('i').textContent = si ? '✓' : '💬'; a.querySelector('span').textContent = si ? MSJ[i][2] : MSJ[i][1]; a.querySelector('time').textContent = si ? 'Closer' : 'ahora'; if (si) mini(i, true); }
        var dentro = n >= TOPE - 9 + i && n >= 30; lugar(a, i, !dentro);
      });
      if (sube && n % 4 === 0) mini(n, true);
      cuenta();
    }
    function actualizar() {
      var r = arr.getBoundingClientRect(), tot = r.height - arr.querySelector('.arr-fijo').clientHeight;
      p = Math.max(0, Math.min(1, tot > 0 ? (64 - r.top) / tot : 0));
      var a = p < .1 ? 0 : p < .26 ? 1 : p < .74 ? 2 : 3;
      if (a !== acto) { acto = a; actos.forEach(function (x, i) { x.classList.toggle('on', i === a); }); }
      contesta(p < .26 ? 0 : Math.min(TOPE, (p - .26) / .46 * TOPE));
      var verde = Math.max(0, Math.min(1, (p - .26) / .46)), luz = Math.round(255 - 207 * verde) + ',' + Math.round(59 + 150 * verde) + ',' + Math.round(48 + 40 * verde);
      arr.style.setProperty('--luz', luz); fondo.style.setProperty('--luz', luz);
      mundo.style.setProperty('--ry', (-18 + p * 36).toFixed(1) + 'deg'); mundo.style.setProperty('--rx', (7 - p * 9).toFixed(1) + 'deg');
      baje.style.opacity = p > .08 ? 0 : 1;
      if (r.bottom > innerHeight * .6) d.body.classList.add('en-arranque');
    }
    var pend = false;
    function pedir() { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; actualizar(); }); } }
    if (quieto) { while (avisos.length < 10) llega(); llegados = TOPE; contesta(18); actos[0].classList.add('on'); return; }
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', function () { M = medidas(); avisos.forEach(function (a, i) { if (a) lugar(a, i, true); }); pedir(); });
    if (!movil() && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', function (e) { if (p < 1) mundo.style.translate = ((e.clientX / innerWidth - .5) * -26).toFixed(0) + 'px ' + ((e.clientY / innerHeight - .5) * -16).toFixed(0) + 'px'; }, { passive: true });
    actualizar(); setTimeout(avalancha, 450);
  })();

  /* ---------- la cuenta de la plata que se va ---------- */
  var caja = d.getElementById('perdida');
  if (caja) (function () {
    var c = $('#pe-c'), b = $('#pe-b'), v = $('#pe-v'), total = $('#pe-total'), wa = $('#pe-wa');
    var q = new URLSearchParams(location.search);
    [[c, 'c'], [b, 'b'], [v, 'v']].forEach(function (x) { var n = parseInt(q.get(x[1]), 10); if (n >= +x[0].min && n <= +x[0].max) x[0].value = n; });
    function miles(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    var visto = 0, anim;
    function mostrar(n) {
      cancelAnimationFrame(anim); var de = visto, t0 = performance.now();
      if (quieto) { visto = n; total.textContent = '₡' + miles(n); return; }
      (function paso(t) { var k = Math.max(0, Math.min(1, (t - t0) / 500)); visto = de + (n - de) * (1 - Math.pow(1 - k, 3)); total.textContent = '₡' + miles(visto); if (k < 1) anim = requestAnimationFrame(paso); })(t0);
    }
    function calcula() {
      var n = +c.value * 30 * (+b.value / 10) * +v.value;
      $('#pe-oc').textContent = c.value; $('#pe-ob').textContent = b.value + ' de 10'; $('#pe-ov').textContent = '₡' + miles(+v.value);
      [c, b, v].forEach(function (i) { i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'); });
      var url = 'https://labs.innovazone.shop/?c=' + c.value + '&b=' + b.value + '&v=' + v.value + '#perdida';
      var txt = '😳 Hice la cuenta: por chats sin contestar se me pueden estar yendo ₡' + miles(n) + ' al mes. Haga la suya: ' + url;
      wa.href = 'https://wa.me/?text=' + encodeURIComponent(txt); wa.dataset.txt = txt;
      return n;
    }
    var activo = false;
    [c, b, v].forEach(function (i) { i.addEventListener('input', function () { activo = true; mostrar(calcula()); }); });
    var n0 = calcula();
    if (!quieto && 'IntersectionObserver' in window) { total.textContent = '₡0'; var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); if (!activo) mostrar(n0); } }, { threshold: .4 }); o.observe(total); }
    else { visto = n0; total.textContent = '₡' + miles(n0); }
    wa.addEventListener('click', function (e) { if (navigator.share && matchMedia('(pointer:coarse)').matches) { e.preventDefault(); navigator.share({ text: wa.dataset.txt }).catch(function () {}); } });
  })();
})();
