/* Pantallas de entrada de /cuenta: solo lo visual. El orbe gira, su anillo se llena con lo que el cliente va completando,
   late al escribir y se pone rojo si algo falla. No envía ni guarda nada; la lógica está en index.html. */
(function () {
  'use strict';
  var raiz = document.getElementById('entrar'), lienzo = document.getElementById('orbe');
  if (!raiz || !lienzo) return;
  var $ = function (id) { return document.getElementById(id); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Seis casillas para el código ----
  var codigo = $('codigo'), celdas = null;
  if (codigo) {
    var caja = document.createElement('span'); caja.className = 'casillas';
    codigo.parentNode.insertBefore(caja, codigo); caja.appendChild(codigo);
    var fila = document.createElement('span'); fila.className = 'celdas'; fila.setAttribute('aria-hidden', 'true');
    fila.innerHTML = '<b></b><b></b><b></b><b></b><b></b><b></b>'; caja.appendChild(fila); celdas = fila.children;
  }
  function pintarCodigo() {
    if (!celdas) return;
    var v = codigo.value.replace(/\D/g, '').slice(0, 6);
    for (var i = 0; i < 6; i++) { celdas[i].textContent = v[i] || ''; celdas[i].className = (v[i] ? 'llena' : '') + (i === Math.min(v.length, 5) ? ' activa' : ''); }
  }

  // ---- Medidor de la contraseña nueva (el sistema pide 10 caracteres) ----
  var medidores = ['n-clave', 'r-nueva-clave', 'p-nueva-clave'].map(function (id) {
    var campo = $(id); if (!campo) return null;
    var m = document.createElement('div'); m.className = 'medidor'; m.innerHTML = '<i><b></b></i><span></span>';
    var etiqueta = campo.closest('label'); etiqueta.parentNode.insertBefore(m, etiqueta.nextSibling);
    return { campo: campo, m: m };
  }).filter(Boolean);
  function pintarMedidor() {
    medidores.forEach(function (x) {
      var n = x.campo.value.length, falta = 10 - n;
      x.m.querySelector('b').style.width = Math.min(100, n * 10) + '%';
      x.m.classList.toggle('completo', falta <= 0);
      x.m.querySelector('span').textContent = falta <= 0 ? '✓ Largo listo' : n ? 'Faltan ' + falta : 'Mínimo 10';
    });
  }

  // ---- Avance del paso visible: es lo que llena el anillo ----
  function pasoActual() { return raiz.querySelector('.paso-acceso:not([hidden])'); }
  function avance() {
    var f = pasoActual(); if (!f) return 0;
    if (f.id === 'f-codigo') return codigo.value.replace(/\D/g, '').length / 6;
    var campos = [].filter.call(f.querySelectorAll('input'), function (i) { return i.type !== 'checkbox'; });
    if (!campos.length) return 0;
    return campos.reduce(function (s, i) {
      var v = i.value.trim();
      if (i.autocomplete === 'new-password') return s + Math.min(1, i.value.length / 10);
      if (i.type === 'email' || i.id === 'n-correo') return s + (/^\S+@\S+\.\S+$/.test(v) ? 1 : v ? .35 : 0);
      return s + (v.length > 1 ? 1 : 0);
    }, 0) / campos.length;
  }

  var energia = 0, alarma = 0, meta = 0, lleno = 0;
  raiz.addEventListener('input', function () { energia = Math.min(1.6, energia + .38); pintarCodigo(); pintarMedidor(); meta = avance(); arrancar(); });
  raiz.addEventListener('focusin', function () { energia = Math.max(energia, .5); pintarCodigo(); });
  raiz.addEventListener('submit', function () { energia = 2.4; arrancar(); }, true);

  // Cambio de paso y errores: se observan en el DOM, sin tocar la lógica.
  var titular = raiz.querySelector('.titular'), ultimo = '';
  function revisarPaso() {
    var f = pasoActual(), id = f ? f.id : '';
    if (id === ultimo) return; ultimo = id;
    titular.classList.remove('cambia'); void titular.offsetWidth; titular.classList.add('cambia');
    energia = 1.4; pintarCodigo(); pintarMedidor(); meta = avance();
    setTimeout(function () { pintarCodigo(); pintarMedidor(); meta = avance(); }, 450); // el navegador puede autocompletar después
  }
  var obs = new MutationObserver(function (cambios) {
    cambios.forEach(function (c) {
      var el = c.target.nodeType === 1 ? c.target : c.target.parentNode;
      if (el.classList && el.classList.contains('error') && el.textContent.trim()) {
        alarma = 1; var f = el.closest('.paso-acceso');
        if (f && !quieto && f.animate) f.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 420, easing: 'ease' });
      }
    });
    revisarPaso(); arrancar();
  });
  obs.observe(raiz, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });

  // ---- El orbe: una esfera de puntos en 3D dibujada a mano en el lienzo (sin librerías) ----
  var ctx = lienzo.getContext('2d'), N = innerWidth < 900 ? 430 : 760, puntos = [], i;
  for (i = 0; i < N; i++) { var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996323; puntos.push([Math.cos(a) * r, y, Math.sin(a) * r, (i * 37 % 100) / 100]); }
  var W = 0, H = 0, giro = 0, antes = 0, corriendo = false, px = 0, py = 0;
  addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });
  function medir() { var d = Math.min(2, devicePixelRatio || 1), b = lienzo.getBoundingClientRect(); W = b.width; H = b.height; lienzo.width = W * d; lienzo.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  function color(a) { var t = alarma, v = lleno > .995 ? 1 : 0; var c = v ? [50, 209, 122] : [46 + 90 * (1 - t) * .35, 163, 242]; return 'rgba(' + Math.round(c[0] * (1 - t) + 255 * t) + ',' + Math.round(c[1] * (1 - t) + 97 * t) + ',' + Math.round(c[2] * (1 - t) + 90 * t) + ',' + a + ')'; }
  function dibujar(t) {
    var dt = Math.min(48, t - antes || 16); antes = t;
    if (!W) medir(); if (!W) return;
    energia *= Math.pow(.9965, dt); alarma *= Math.pow(.998, dt); lleno += (meta - lleno) * Math.min(1, dt * .006);
    giro += dt * .00016 * (1 + energia * 4.5);
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2, R = Math.min(W, H) * .37 * (1 + energia * .035 + Math.sin(t * .0012) * .012);
    var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.75);
    halo.addColorStop(0, color(.3 + energia * .1)); halo.addColorStop(.45, color(.09)); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    var inc = .38 + py * .35, ci = Math.cos(inc), si = Math.sin(inc), cg = Math.cos(giro + px * .9), sg = Math.sin(giro + px * .9);
    for (var k = 0; k < N; k++) {
      var p = puntos[k], onda = 1 + Math.sin(p[1] * 5 + t * .0021) * (.025 + energia * .055) * (p[3] + .4);
      var x = (p[0] * cg + p[2] * sg) * onda, z = (p[2] * cg - p[0] * sg) * onda, yy = p[1] * onda;
      var y2 = yy * ci - z * si, z2 = yy * si + z * ci, esc = 1 / (1.9 - z2 * .55), frente = (z2 + 1) / 2;
      ctx.fillStyle = color(.1 + frente * .8);
      var s = (.5 + frente * 1.55) * (R / 90) ;
      ctx.beginPath(); ctx.arc(cx + x * R * esc * 1.9, cy + y2 * R * esc * 1.9, Math.max(.4, s * .8), 0, 6.2832); ctx.fill();
    }
    // Anillo de avance y su cometa.
    var ar = Math.min(H * .485, R * 1.42);
    ctx.lineCap = 'round'; ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.beginPath(); ctx.arc(cx, cy, ar, 0, 6.2832); ctx.stroke();
    if (lleno > .005) { ctx.lineWidth = 3; ctx.strokeStyle = color(.95); ctx.beginPath(); ctx.arc(cx, cy, ar, -1.5708, -1.5708 + 6.2832 * Math.min(1, lleno)); ctx.stroke(); }
    var c = t * .0009 * (1 + energia);
    for (var q = 0; q < 14; q++) { ctx.fillStyle = color(.8 * (1 - q / 14)); ctx.beginPath(); ctx.arc(cx + Math.cos(c - q * .045) * ar, cy + Math.sin(c - q * .045) * ar, 2.6 * (1 - q / 18), 0, 6.2832); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  // Se detiene cuando no se ve (otra pestaña o ya dentro del panel) para no gastar batería.
  function visible() { return !raiz.hidden && !document.hidden; }
  function cuadro(t) { if (!visible()) { corriendo = false; return; } dibujar(t); if (quieto) { corriendo = false; return; } requestAnimationFrame(cuadro); }
  function arrancar() { if (corriendo || !visible()) return; corriendo = true; if (quieto) lleno = meta; requestAnimationFrame(cuadro); }
  addEventListener('resize', function () { W = 0; arrancar(); });
  document.addEventListener('visibilitychange', arrancar);
  new MutationObserver(function () { W = 0; revisarPaso(); arrancar(); }).observe(raiz, { attributes: true, attributeFilter: ['hidden'] });
  revisarPaso(); arrancar();
})();
