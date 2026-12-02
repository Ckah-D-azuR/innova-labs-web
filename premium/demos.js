/* Innova Labs · demostraciones interactivas de cada landing. Datos de ejemplo: no llaman a ningún servidor ni guardan nada. */
(function () {
  'use strict';
  var L = window.LabsP; if (!L) return;
  var $ = L.$, $$ = L.$$, crc = L.crc, miles = L.miles;
  var T = L.quieto ? 0 : 1;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function grupo(sel, alElegir) {
    var bs = $$(sel);
    bs.forEach(function (b) { b.addEventListener('click', function () { bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); alElegir(b.dataset.v, b); }); });
  }
  function alVer(el, fn) {
    if (!('IntersectionObserver' in window)) return fn();
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: .35 });
    o.observe(el);
  }
  function fila(k, v, c) { return '<div class="fila ' + (c || '') + '"><span>' + k + '</span><b>' + v + '</b></div>'; }
  function ver(el, clase, titulo, texto) { el.className = 'veredicto ' + clase; el.innerHTML = titulo + '<small>' + texto + '</small>'; }

  /* ---------- Conciliador ---------- */
  (function () {
    var r = $('#d-conc'); if (!r) return;
    var CASOS = {
      bueno: { monto: '₡18.800', ref: '2026120215283000999111', cta: 'La de la tienda', fecha: 'Hoy, 2:32 p. m.', filas: [['Cuenta destino', 'Es la suya', 'ok'], ['Referencia', 'Nunca usada', 'ok'], ['Fecha', 'Calza con la referencia', 'ok'], ['Pedido', 'Calza con uno solo: #1042', 'ok']], v: ['warn', 'Falta que usted confirme la plata', 'La foto sola nunca marca un pedido como pagado. Mire su banco y toque el botón.'], confirma: true },
      repetido: { monto: '₡18.800', ref: '2026112809150000445210', cta: 'La de la tienda', fecha: '28 de noviembre', filas: [['Cuenta destino', 'Es la suya', 'ok'], ['Referencia', 'Ya se usó en el pedido #1017', 'bad'], ['Foto', 'Es la misma de antes', 'bad'], ['Pedido', 'No se liga', 'warn']], v: ['bad', 'Comprobante repetido', 'No despache. Esa plata ya la contó en otro pedido.'] },
      otra: { monto: '₡32.500', ref: '2026120211020000778004', cta: 'Otra cuenta', fecha: 'Hoy, 11:02 a. m.', filas: [['Cuenta destino', 'No es la suya', 'bad'], ['Referencia', 'Nunca usada', 'ok'], ['Fecha', 'Hoy', 'ok'], ['Pedido', 'No se liga', 'warn']], v: ['bad', 'La plata fue a otra cuenta', 'El comprobante puede ser real, pero no le llegó a usted.'] },
      editado: { monto: '₡45.000', ref: '2026110100000000123456', cta: 'La de la tienda', fecha: 'Hoy, 9:10 a. m.', filas: [['Cuenta destino', 'Es la suya', 'ok'], ['Referencia', 'No calza con la fecha', 'bad'], ['Imagen', 'Señales de edición', 'bad'], ['Pedido', 'No se liga', 'warn']], v: ['bad', 'Comprobante dudoso', 'Queda marcado para que usted lo revise antes de entregar nada.'] },
    };
    var recibo = $('.recibo', r), filas = $('.filas', r), v = $('.veredicto', r), btn = $('#conc-ok', r), turno = 0;
    function correr(k) {
      var c = CASOS[k], mi = ++turno;
      $('[data-c=monto]', r).textContent = c.monto; $('[data-c=ref]', r).textContent = c.ref; $('[data-c=cta]', r).textContent = c.cta; $('[data-c=fecha]', r).textContent = c.fecha;
      filas.innerHTML = ''; btn.hidden = true; ver(v, '', 'Revisando…', 'Leyendo monto, fecha, referencia y cuenta.');
      recibo.classList.remove('escan'); void recibo.offsetWidth; recibo.classList.add('escan');
      c.filas.forEach(function (f, i) { setTimeout(function () { if (mi === turno) filas.insertAdjacentHTML('beforeend', fila(f[0], (f[2] === 'ok' ? '✓ ' : f[2] === 'bad' ? '✕ ' : '• ') + f[1], f[2])); }, T * (650 + i * 330)); });
      setTimeout(function () { if (mi !== turno) return; ver(v, c.v[0], c.v[1], c.v[2]); btn.hidden = !c.confirma; }, T * 2100);
    }
    grupo('#d-conc .chip', correr);
    btn.addEventListener('click', function () { btn.hidden = true; ver(v, 'ok', '✓ Pedido #1042 pagado', 'Usted vio la plata y la confirmó. Le queda el mensaje listo para avisarle al cliente.'); });
    alVer(r, function () { correr('bueno'); });
  })();

  /* ---------- Paylink ---------- */
  (function () {
    var r = $('#d-pay'); if (!r) return;
    var m = $('#pay-monto'), n = 3, cada = 15;
    var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
    function pinta() {
      var total = +m.value, base = Math.floor(total / n / 100) * 100, primera = total - base * (n - 1), h = new Date(), filas = '';
      for (var i = 0; i < n; i++) {
        var f = new Date(h.getTime() + i * cada * 864e5);
        filas += fila('Cuota ' + (i + 1) + ' · ' + (i === 0 ? 'hoy' : f.getDate() + ' de ' + MES[f.getMonth()]), crc(i === 0 ? primera : base));
      }
      $('#pay-total').textContent = crc(total);
      $('#pay-cli-total').textContent = crc(total);
      $('#pay-cli-n').textContent = n === 1 ? 'Un solo pago' : n + ' cuotas sin recargo';
      $('#pay-cli-filas').innerHTML = filas;
      $('#pay-cli-btn').textContent = '💳 Pagar ' + crc(n === 1 ? total : primera);
      $('#pay-msg').textContent = 'Hola 👋 Aquí está su enlace de pago por ' + crc(total) + '. ' + (n === 1 ? 'Lo puede pagar con tarjeta.' : 'Puede pagarlo en ' + n + ' cuotas, una cada ' + cada + ' días, sin recargo.');
      $('#pay-cada-caja').hidden = n === 1;
    }
    m.addEventListener('input', pinta);
    grupo('#pay-n .chip', function (v) { n = +v; pinta(); });
    grupo('#pay-cada .chip', function (v) { cada = +v; pinta(); });
    pinta();
  })();

  /* ---------- Doorstep ---------- */
  (function () {
    var r = $('#d-door'); if (!r) return;
    var f = $('#door-form'), lista = $('#door-lista'), num = 1042;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = $('#door-nombre').value.trim() || 'Laura Mora', prov = $('#door-prov').value;
      num++;
      var d = document.createElement('div'); d.className = 'orden nueva';
      d.innerHTML = '<div><b>#' + num + ' · ' + esc(nombre) + '</b><small>' + esc(prov) + ' · ₡12.900 · Contra entrega</small></div><button type="button" class="chip">Confirmar</button>';
      lista.insertBefore(d, lista.firstChild);
      while (lista.children.length > 3) lista.removeChild(lista.lastChild);
      d.querySelector('button').addEventListener('click', function () { d.querySelector('button').outerHTML = '<span class="pill ok">En Shopify · pago pendiente</span>'; });
      var v = $('#door-v'); v.hidden = false; ver(v, 'warn', 'Pedido recibido sin tarjeta', 'Usted lo confirma con un toque y entra a su Shopify con la etiqueta Contra entrega.');
    });
  })();

  /* ---------- Bridge ---------- */
  (function () {
    var r = $('#d-bridge'); if (!r) return;
    var msgs = $$('#bridge-chat .b'), orden = $('#bridge-orden'), stock = $('#bridge-stock'), b = $('#bridge-otra'), t = [];
    function correr() {
      t.forEach(clearTimeout); t = [];
      msgs.forEach(function (m) { m.classList.remove('on'); }); orden.classList.remove('on'); stock.textContent = '12'; stock.parentNode.classList.remove('baja');
      msgs.forEach(function (m, i) { t.push(setTimeout(function () { m.classList.add('on'); }, T * (300 + i * 850))); });
      t.push(setTimeout(function () { orden.classList.add('on'); }, T * (400 + msgs.length * 850)));
      t.push(setTimeout(function () { stock.textContent = '10'; stock.parentNode.classList.add('baja'); }, T * (1100 + msgs.length * 850)));
    }
    b.addEventListener('click', correr); alVer(r, correr);
  })();

  /* ---------- antes y después: Studio y Retouch ---------- */
  $$('.ab').forEach(function (ab) {
    var i = $('input', ab), tocado = false;
    function pon(v) { ab.style.setProperty('--x', v + '%'); }
    i.addEventListener('input', function () { tocado = true; pon(i.value); });
    if (L.quieto) return;
    alVer(ab, function () {
      var t0 = null;
      (function mueve(t) {
        if (tocado) return; if (!t0) t0 = t || performance.now();
        var k = Math.min(1, ((t || t0) - t0) / 2600), v = 50 + Math.sin(k * Math.PI * 2) * 38;
        pon(v); i.value = v; if (k < 1) requestAnimationFrame(mueve);
      })();
    });
  });
  (function () {
    var r = $('#d-studio'); if (!r) return;
    var ab = $('.ab', r);
    grupo('#d-studio .chip', function (v) {
      var info = v === 'info';
      $('.despues', ab).src = info ? '/img/pm/studio-info.jpg' : '/img/pm/studio-anuncio.jpg';
      $('.l2', ab).textContent = info ? 'Infografía' : 'Anuncio';
      ab.style.aspectRatio = info ? '9/16' : '1';
      ab.style.maxWidth = info ? '360px' : '';
      ab.style.margin = info ? '0 auto' : '';
    });
  })();
  (function () {
    var r = $('#d-retouch'); if (!r) return;
    var img = $('.antes', r);
    function pinta() {
      var on = {}; $$('#d-retouch .chip').forEach(function (b) { on[b.dataset.v] = b.getAttribute('aria-pressed') === 'true'; });
      var d = $('.despues', r);
      d.style.filter = [on.luz ? 'brightness(1.06) contrast(1.05)' : 'brightness(.62) contrast(.86)', on.color ? 'saturate(1.12)' : 'saturate(.55) sepia(.18)', on.nitidez ? '' : 'blur(1.4px)'].join(' ');
    }
    $$('#d-retouch .chip').forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); pinta(); }); });
    img.style.filter = 'brightness(.62) contrast(.86) saturate(.55) sepia(.18) blur(1.4px)'; pinta();
  })();

  /* ---------- Launcher ---------- */
  (function () {
    var r = $('#d-launch'); if (!r) return;
    var pasos = $$('#launch-pasos .fila'), ficha = $('#launch-ficha'), b = $('#launch-go'), t = [];
    function correr() {
      t.forEach(clearTimeout); t = [];
      pasos.forEach(function (p) { p.classList.remove('ok'); p.querySelector('b').textContent = 'En espera'; }); ficha.classList.remove('on');
      pasos.forEach(function (p, i) {
        t.push(setTimeout(function () { p.querySelector('b').textContent = 'Trabajando…'; }, T * i * 700));
        t.push(setTimeout(function () { p.classList.add('ok'); p.querySelector('b').textContent = '✓ ' + p.dataset.ok; }, T * (i * 700 + 620)));
      });
      t.push(setTimeout(function () { ficha.classList.add('on'); }, T * (pasos.length * 700 + 150)));
    }
    b.addEventListener('click', correr); alVer(r, correr);
  })();

  /* ---------- Showcase ---------- */
  (function () {
    var r = $('#d-show'); if (!r) return;
    var n = $('#show-n'), p = $('#show-p'), f = $('#show-f');
    function pinta() {
      $('#sp-n').textContent = n.value || 'Su producto';
      var v = parseInt(String(p.value).replace(/\D/g, ''), 10) || 0;
      $('#sp-p').textContent = v ? crc(v) : '';
      $('#sp-f').textContent = f.value;
    }
    [n, p, f].forEach(function (i) { i.addEventListener('input', pinta); });
    grupo('#d-show .chip', function (v) { $('#show-pag').style.setProperty('--cta', v); });
    $('#sp-btn').addEventListener('click', function () { var v = $('#show-v'); v.hidden = false; ver(v, 'ok', 'Así le llega a su WhatsApp', 'Hola, quiero ' + esc(n.value) + ' de ' + $('#sp-p').textContent + '.'); });
    pinta();
  })();

  /* ---------- Margin ---------- */
  (function () {
    var r = $('#d-margin'); if (!r) return;
    var ids = ['ped', 'pre', 'cos', 'env', 'ads', 'cai'], i = {};
    ids.forEach(function (k) { i[k] = $('#m-' + k); i[k].addEventListener('input', pinta); });
    function pinta() {
      var ped = +i.ped.value, pre = +i.pre.value, cos = +i.cos.value / 100, env = +i.env.value, ads = +i.ads.value, cai = +i.cai.value / 100;
      $('#o-ped').textContent = ped; $('#o-pre').textContent = crc(pre); $('#o-cos').textContent = i.cos.value + ' %'; $('#o-env').textContent = crc(env); $('#o-ads').textContent = crc(ads); $('#o-cai').textContent = i.cai.value + ' %';
      var vendido = ped * pre, caido = vendido * cai, cobrado = vendido - caido, prod = cobrado * cos, envio = ped * env, devol = ped * cai * env, com = cobrado * .04;
      var neta = cobrado - prod - envio - devol - com - ads;
      $('#m-neta').textContent = crc(neta); $('#m-neta').style.color = neta >= 0 ? 'var(--ok)' : 'var(--bad)';
      $('#m-vend').textContent = crc(vendido);
      var barras = [['Vendido', vendido, '#7DD3FC'], ['Pedidos caídos', -caido, '#FF6B6B'], ['Costo del producto', -prod, '#F5B83D'], ['Envíos y devoluciones', -(envio + devol), '#F5B83D'], ['Comisión de pasarela', -com, '#F5B83D'], ['Anuncios', -ads, '#F5B83D'], ['Le queda', neta, neta >= 0 ? '#3CCB7F' : '#FF6B6B']];
      var max = Math.max(vendido, Math.abs(neta), 1);
      var c = $('#m-cascada');
      if (!c.children.length) c.innerHTML = barras.map(function () { return '<div class="cas"><div><span></span><b class="num"></b></div><i><u></u></i></div>'; }).join('');
      barras.forEach(function (b, k) { var e = c.children[k]; $('span', e).textContent = b[0]; $('b', e).textContent = crc(b[1]); var u = $('u', e); u.style.width = Math.max(1, Math.abs(b[1]) / max * 100) + '%'; u.style.background = b[2]; });
    }
    pinta();
  })();

  /* ---------- Board ---------- */
  (function () {
    var r = $('#d-board'); if (!r) return;
    var DIAS = {
      lun: { neta: '₡18.200', d: [['Despachar 3 pedidos atrasados', 'Llevan más de 2 días sin salir y suman ₡54.600.'], ['Cargar el costo de 2 productos', 'Sin costo, su ganancia sale de más.'], ['Mantener el anuncio «Reloj negro»', 'En 7 días dejó ₡41.300 limpios.']] },
      mar: { neta: '₡27.400', d: [['Apagar el anuncio «Audífonos 2x1»', 'En 7 días gastó ₡22.000 y dejó −₡14.900.'], ['Despachar 4 pedidos atrasados', 'Llevan más de 2 días sin salir y suman ₡61.200.'], ['Cargar el costo de 3 productos', 'Sin costo, su ganancia sale de más.']] },
      mie: { neta: '−₡6.100', d: [['Revisar el parlante mini', 'Cada venta está dejando pérdida: −₡3.200 en 7 días.'], ['Confirmar 5 pedidos antes de enviarlos', 'Ayer se cayeron 2 en la puerta.'], ['No tocar el anuncio nuevo', 'Todavía no hay datos suficientes para decidir.']] },
    };
    function pinta(k) {
      var x = DIAS[k];
      $('#board-neta').textContent = x.neta; $('#board-neta').style.color = x.neta.charAt(0) === '−' ? '#B42318' : '#12703F';
      $('#board-lista').innerHTML = x.d.map(function (d, i) { return '<button type="button" class="deci" style="--d:' + (i * .12) + 's"><i>' + (i + 1) + '</i><span><b>' + d[0] + '</b><small>' + d[1] + '</small></span></button>'; }).join('');
      $$('.deci', r).forEach(function (b) { b.addEventListener('click', function () { b.classList.toggle('hecha'); b.querySelector('i').textContent = b.classList.contains('hecha') ? '✓' : [].indexOf.call(b.parentNode.children, b) + 1; }); });
    }
    grupo('#d-board .chip', pinta); pinta('mar');
  })();

  /* ---------- Dispatch ---------- */
  (function () {
    var r = $('#d-disp'); if (!r) return;
    var hitos = $$('#disp-linea li'), acc = $('#disp-acc'), v = $('#disp-v'), t = [];
    function marca(n) { hitos.forEach(function (h, i) { h.classList.toggle('on', i < n); h.classList.toggle('falla', i === 3 && n >= 4); }); }
    function correr() {
      t.forEach(clearTimeout); t = []; acc.hidden = true; v.hidden = true; marca(0);
      [1, 2, 3, 4].forEach(function (n) { t.push(setTimeout(function () { marca(n); if (n === 4) acc.hidden = false; }, T * n * 800)); });
    }
    $$('#disp-acc .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var M = { otra: ['ok', 'Sale de nuevo', 'El cliente pidió otro intento a la misma dirección. El pedido vuelve a la ruta sin que usted escriba nada.'], dir: ['ok', 'Dirección corregida', 'Se valida provincia, cantón y distrito, y se arma la guía con la dirección nueva.'], no: ['warn', 'Cancelado a tiempo', 'Usted se entera de una vez y no vuelve a pagar un envío que no se iba a recibir.'] }[b.dataset.v];
        acc.hidden = true; v.hidden = false; ver(v, M[0], M[1], M[2]);
      });
    });
    $('#disp-otra').addEventListener('click', correr); alVer(r, correr);
  })();

  /* ---------- Supply ---------- */
  (function () {
    var r = $('#d-sup'); if (!r) return;
    var modo = 'cliente', car = {};
    function pinta() {
      var k = Object.keys(car), n = 0, h = '';
      k.forEach(function (x) { n += car[x]; h += fila(esc(x), car[x] + (car[x] === 1 ? ' unidad' : ' unidades')); });
      $('#sup-car').innerHTML = h || '<p class="nota">Toque «Agregar» en un producto.</p>';
      var v = $('#sup-v');
      if (!n) { v.hidden = true; return; }
      v.hidden = false;
      var faltan = k.filter(function (x) { return car[x] < 5; });
      if (modo === 'cliente') ver(v, 'ok', 'Sale a nombre de su tienda', 'Desde 1 unidad, directo a su cliente y sin precios en el paquete. Antes de despachar confirmamos existencia.');
      else if (faltan.length) ver(v, 'warn', 'Por mayor son 5 o más de cada uno', 'Súmele unidades, o cámbiese a «A mi cliente» para pedir desde 1.');
      else ver(v, 'ok', 'Listo para pedir por mayor', 'Se lo preparamos para su tienda.');
    }
    $$('#d-sup [data-add]').forEach(function (b) { b.addEventListener('click', function () { var x = b.dataset.add; car[x] = (car[x] || 0) + (modo === 'cliente' ? 1 : 5); pinta(); }); });
    grupo('#sup-modo .chip', function (v) { modo = v; car = {}; $$('#d-sup [data-add]').forEach(function (b) { b.textContent = v === 'cliente' ? 'Agregar 1' : 'Agregar 5'; }); pinta(); });
    var a = $('#sup-venta'), c = $('#sup-costo');
    function gana() { var g = +a.value - +c.value; $('#sup-gana').textContent = crc(g); $('#sup-gana').style.color = g > 0 ? 'var(--ok)' : 'var(--bad)'; }
    [a, c].forEach(function (i) { i.addEventListener('input', gana); }); gana(); pinta();
  })();

  /* ---------- Sync ---------- */
  (function () {
    var r = $('#d-sync'); if (!r) return;
    var msgs = $$('#sync-chat .b'), campos = $$('#sync-crm .fila'), t = [];
    function correr() {
      t.forEach(clearTimeout); t = [];
      msgs.forEach(function (m) { m.classList.remove('on'); }); campos.forEach(function (c) { c.classList.remove('ok'); c.querySelector('b').textContent = '…'; });
      msgs.forEach(function (m, i) { t.push(setTimeout(function () { m.classList.add('on'); }, T * (300 + i * 800))); });
      campos.forEach(function (c, i) { t.push(setTimeout(function () { c.classList.add('ok'); c.querySelector('b').textContent = c.dataset.v; }, T * (500 + msgs.length * 800 + i * 280))); });
    }
    $('#sync-otra').addEventListener('click', correr); alVer(r, correr);
  })();

  /* ---------- Kommo ---------- */
  (function () {
    var r = $('#d-kommo'); if (!r) return;
    var plan = 25, meses = 6, u = $('#k-u'), nombre = 'Base';
    function pinta() {
      var n = +u.value, total = plan * n * meses;
      $('#k-uo').textContent = n; $('#k-total').textContent = 'US$' + miles(total);
      $('#k-det').textContent = 'Plan ' + nombre + ' · US$' + plan + ' por usuario al mes · ' + n + (n === 1 ? ' usuario' : ' usuarios') + ' · ' + meses + ' meses';
      var a = $('#k-wa'), txt = 'Quiero cotizar Kommo con Innova Labs: plan ' + nombre + ', ' + n + ' usuarios, ' + meses + ' meses';
      a.href = 'https://wa.me/50662578178?text=' + encodeURIComponent(txt); a.setAttribute('data-wa', txt);
    }
    u.addEventListener('input', pinta);
    grupo('#k-plan .chip', function (v, b) { plan = +v; nombre = b.dataset.nom; pinta(); });
    grupo('#k-meses .chip', function (v) { meses = +v; pinta(); });
    pinta();
  })();
})();
