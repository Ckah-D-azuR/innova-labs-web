/* Las escenas que siguen al arranque, con la misma fuerza: el problema salta del celular en rojo y, al bajar,
   se resuelve en verde. Datos de ejemplo. */
(function () {
  'use strict';
  var d = document, secs = [].slice.call(d.querySelectorAll('.esc'));
  if (!secs.length) return;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var movil = function () { return innerWidth <= 900; };

  // cada aviso: [ícono, quién, problema, ícono resuelto, quién, resuelto]
  var DATOS = {
    conciliador: { pant: ['/img/pm/conciliador-1.jpg', '/img/pm/conciliador-2.jpg'], av: [
      ['🧾', 'Comprobante', '«Ya le pagué»', '✓', 'Revisado', 'Calza con el pedido'], ['🧾', 'Comprobante', '₡18.800, ¿de quién?', '✓', 'Revisado', 'Pedido #1042'],
      ['🧾', 'Foto reenviada', 'La misma de ayer', '✕', 'Marcado', 'Repetido: no entregue'], ['🧾', 'Comprobante', '¿Entró la plata?', '✓', 'Revisado', 'Cuenta correcta'],
      ['🧾', 'Comprobante', 'Se ve raro…', '✕', 'Marcado', 'Otra cuenta'], ['🧾', 'Comprobante', '₡32.500', '✓', 'Revisado', 'Referencia nueva'],
      ['🧾', 'Comprobante', '«Mire la foto»', '✓', 'Revisado', 'Fecha calza'], ['🧾', 'Comprobante', 'Sin referencia', '✕', 'Marcado', 'Para revisar']] },
    studio: { pant: ['/img/pm/studio-antes.jpg', '/img/pm/studio-info.jpg'], foto: ['/img/pm/studio-antes.jpg', '/img/pm/studio-anuncio.jpg'], av: [
      ['📦', 'Bodega', 'Llegaron 40 cajas', '✓', 'Studio', 'Anuncio listo'], 'FOTO', ['⏳', 'Diseñador', '«Se lo paso el jueves»', '✓', 'Studio', 'Infografía lista'],
      ['💸', 'Plata quieta', 'Nadie lo ha visto', '✓', 'Studio', 'Con su precio'], 'FOTO', ['😐', 'Foto apagada', 'Se ve barato', '✓', 'Studio', 'Fondo que vende'],
      ['🕐', 'Hoy', 'Sin publicar', '✓', 'Studio', 'Para publicar'], ['✍️', 'Texto', '¿Qué le pongo?', '✓', 'Studio', 'Beneficios claros']] },
    paylink: { pant: ['/img/pm/paylink-1.jpg', '/img/pm/paylink-2.jpg'], av: [
      ['💬', 'Cliente', '«Está caro de una vez»', '✓', 'Paylink', '3 cuotas de ₡20.000'], ['💬', 'Cliente', '«A fin de mes»', '✓', 'Paylink', 'Cuota 1 pagada'],
      ['💬', 'Cliente', '«¿Aceptan tarjeta?»', '✓', 'Paylink', 'Enlace enviado'], ['👋', 'Cliente', '«Mejor no, gracias»', '✓', 'Paylink', 'Sin recargo'],
      ['💬', 'Cliente', '«¿En cuotas?»', '✓', 'Paylink', '2, 3, 4 o 6'], ['🏦', 'Usted', 'Cobrando a mano', '✓', 'Paylink', 'Un solo enlace'],
      ['📅', 'Cuota 2', '¿Quién la cobra?', '✓', 'Paylink', 'Mismo enlace'], ['💬', 'Cliente', '«Después le aviso»', '✓', 'Paylink', 'Paga hoy la primera']] },
    margin: { pant: ['/img/pm/margin-1.jpg', '/img/pm/margin-1.jpg'], av: [
      ['📉', 'Producto', '−₡85.536', '✓', 'Margin', 'Costo restado'], ['🚚', 'Envíos', '−₡33.600', '✓', 'Margin', 'Envío restado'],
      ['📣', 'Anuncios', '−₡35.000', '✓', 'Margin', 'Anuncio por anuncio'], ['🚪', 'Caídos', '−₡25.920', '✓', 'Margin', 'Cobrado contra caído'],
      ['💳', 'Comisión', '−₡7.603', '✓', 'Margin', 'Comisión restada'], ['🔥', 'Anuncio', 'Perdiendo plata', '✓', 'Margin', 'Señalado en rojo'],
      ['❓', 'Ganancia', '¿Cuánto fue?', '✓', 'Le queda', '₡28.341'], ['📊', 'Excel', 'Sin llenar', '✓', 'Margin', 'Solo, cada día']] },
    supply: { pant: ['/img/p-camara.jpg', '/img/p-perfume.jpg'], foto: ['/img/p-reloj.jpg', '/img/p-reloj.jpg'], av: [
      ['💭', 'Usted', '¿Qué vendo?', '✓', 'Supply', 'Catálogo real'], 'FOTO', ['💸', 'Inventario', 'No tengo plata', '✓', 'Supply', 'Desde 1 unidad'],
      ['📦', 'Cajas', 'No tengo dónde', '✓', 'Supply', 'Sin guardar nada'], ['🕵️', 'Proveedor', '¿Será de fiar?', '✓', 'InnovaZone', 'Empresa real'],
      ['🚚', 'Envío', '¿Quién despacha?', '✓', 'Supply', 'A su cliente'], ['🏷️', 'Paquete', '¿Con qué nombre?', '✓', 'Supply', 'El de su tienda'], ['🛒', 'Cliente', '«Lo quiero»', '✓', 'Supply', 'Pedido hecho']] },
  };
  if (window.ESCENAS_EXTRA) for (var k in window.ESCENAS_EXTRA) DATOS[k] = window.ESCENAS_EXTRA[k]; // páginas que traen sus propias escenas, como /webs/
  var LUGAR = [[-.84, -.6, 110, -9], [.86, -.28, 170, 8], [-.8, .3, 190, 6], [.94, .5, 90, -7], [-.98, -.12, 30, 12], [.8, -.84, 50, -12], [-.64, .78, 120, -5], [.62, .88, 180, 5]];
  var CEL = [[-.42, -.74, 60, -7], [.44, -.3, 80, 6], [-.44, .12, 90, 5], [.42, .56, 50, -6], [-.46, -.32, 10, 8], [.4, -1.0, 10, -8], [-.36, .84, 60, -4], [.36, .98, 80, 4]];

  var escenas = secs.map(function (sec) {
    var D = DATOS[sec.dataset.k], inv = sec.classList.contains('inv'), fijo = sec.querySelector('.arr-fijo'), mundo = sec.querySelector('.arr-mundo'), cel = sec.querySelector('.cel'), pant = sec.querySelector('.cel-p img'), actos = [].slice.call(sec.querySelectorAll('.acto')), fondo = sec.querySelector('.arr-fondo');
    var E = { sec: sec, avisos: [], w: 200, fuera: 0, resueltos: 0, acto: 0, reloj: 0, armada: false };
    E.medir = function () { var h = fijo.clientHeight; E.w = movil() ? Math.min(innerWidth * .52, h * .24) : Math.min(innerWidth * .2, h * .4); mundo.style.setProperty('--w', Math.round(E.w) + 'px'); };
    function lugar(a, i, afuera) {
      var L = (movil() ? CEL : LUGAR)[i % 8], x = L[0] * (inv && !movil() ? -1 : 1), w = E.w;
      a.style.transform = afuera ? 'translate3d(' + (x * w).toFixed(0) + 'px,' + (L[1] * w).toFixed(0) + 'px,' + L[2] + 'px) rotateZ(' + L[3] + 'deg) scale(1)' : 'translate3d(0,' + (w * .3).toFixed(0) + 'px,4px) scale(.15)';
      a.style.opacity = afuera ? 1 : 0;
    }
    function texto(a, v, ok) {
      if (v === 'FOTO') { a.querySelector('img').src = D.foto[ok ? 1 : 0]; a.querySelector('em').textContent = ok ? '✓' : '…'; return; }
      a.querySelector('i').textContent = v[ok ? 3 : 0]; a.querySelector('time').textContent = v[ok ? 4 : 1]; a.querySelector('span').textContent = v[ok ? 5 : 2];
    }
    E.armar = function () {
      if (E.armada) return; E.armada = true; E.medir();
      D.av.forEach(function (v, i) {
        var a = d.createElement('div'); a.className = 'aviso' + (v === 'FOTO' ? ' foto' : '');
        a.innerHTML = v === 'FOTO' ? '<img alt=""><em></em>' : '<i></i><div><b><time></time></b><span></span></div>';
        texto(a, v, false); mundo.appendChild(a); E.avisos.push(a); lugar(a, i, false);
      });
    };
    E.poner = function (fuera, resueltos, regreso) {
      E.avisos.forEach(function (a, i) {
        var ok = i < resueltos, ya = a.classList.contains('ok');
        if (ok !== ya) { a.classList.toggle('ok', ok); a.classList.toggle('mal', ok && D.av[i] !== 'FOTO' && D.av[i][3] === '✕'); texto(a, D.av[i], ok); }
        if (!ok && ya) a.classList.remove('mal');
        lugar(a, i, i < fuera && !(i < regreso));
      });
    };
    function avalancha() { if (E.fuera >= D.av.length) return; E.fuera++; cel.classList.remove('tiembla'); void cel.offsetWidth; cel.classList.add('tiembla'); E.pintar(); E.reloj = setTimeout(avalancha, 170); }
    E.p = 0;
    E.pintar = function () {
      var p = E.p, n = D.av.length;
      var res = p < .46 ? 0 : Math.round(Math.min(1, (p - .46) / .3) * n);
      var reg = p < .84 ? 0 : Math.round(Math.min(1, (p - .84) / .12) * n);
      E.poner(res ? n : E.fuera, res, reg);
      var acto = p < .46 ? 0 : 1;
      if (acto !== E.acto || !E.puesto) { E.puesto = true; E.acto = acto; actos.forEach(function (x, i) { x.classList.toggle('on', i === acto); }); sec.classList.toggle('listo', !!acto); pant.src = D.pant[acto]; }
      var v = Math.max(0, Math.min(1, (p - .46) / .3)), luz = Math.round(255 - 207 * v) + ',' + Math.round(59 + 150 * v) + ',' + Math.round(48 + 40 * v);
      sec.style.setProperty('--luz', luz); fondo.style.setProperty('--luz', luz);
      var giro = (inv ? -1 : 1) * (-20 + p * 40);
      mundo.style.setProperty('--ry', giro.toFixed(1) + 'deg'); mundo.style.setProperty('--rx', (8 - p * 11).toFixed(1) + 'deg');
      cel.style.transform = p > .43 && p < .52 ? 'rotateY(' + ((p - .43) / .09 * 360).toFixed(0) + 'deg)' : '';
    };
    E.mirar = function () {
      var r = sec.getBoundingClientRect(), h = fijo.clientHeight;
      if (r.bottom < -200 || r.top > innerHeight + 600) return;
      E.armar();
      E.p = Math.max(0, Math.min(1, (64 - r.top) / Math.max(1, r.height - h)));
      if (r.top < innerHeight * .45 && !E.reloj) avalancha();
      if (E.p > .12) E.fuera = D.av.length;
      E.pintar();
      return r.top < innerHeight * .5 && r.bottom > innerHeight * .6;
    };
    return E;
  });

  if (quieto) { escenas.forEach(function (E) { E.armar(); E.fuera = 8; E.p = .8; E.pintar(); }); return; }
  var pend = false;
  function actualizar() { pend = false; var en = false; escenas.forEach(function (E) { if (E.mirar()) en = true; }); var a = d.getElementById('arr'); if (a && a.getBoundingClientRect().bottom > innerHeight * .6) en = true; d.body.classList.toggle('en-arranque', en); }
  function pedir() { if (!pend) { pend = true; requestAnimationFrame(actualizar); } }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', function () { escenas.forEach(function (E) { if (E.armada) E.medir(); }); pedir(); });
  pedir();

  /* lluvia de avisos detrás de las cifras y del cierre */
  [].slice.call(d.querySelectorAll('[data-lluvia]')).forEach(function (caja) {
    var textos = caja.dataset.lluvia.split('|'), n = movil() ? 7 : 14, capa = d.createElement('div'); capa.className = 'lluvia'; capa.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) { var s = d.createElement('span'); s.textContent = '✓ ' + textos[i % textos.length]; s.style.left = ((i * 37 + 5) % 92) + '%'; s.style.animationDelay = (-i * 1.3) + 's'; s.style.animationDuration = (11 + i % 5 * 2) + 's'; s.style.scale = (.7 + (i % 4) * .16).toFixed(2); capa.appendChild(s); }
    caja.insertBefore(capa, caja.firstChild);
  });
})();
