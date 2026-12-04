// Paneles de Margin, Board y Dispatch, by Innova Labs, en /cuenta/<producto>/. Misma sesión que /cuenta (localStorage closer_sesion).
// La página pone window.PRODUCTO = 'margin' | 'board' | 'dispatch'. La API es el Worker innova-labs-control.
(function () {
  'use strict';
  var P = window.PRODUCTO;
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var BASE = 'https://innova-labs-control.innovazone-cr.workers.dev';
  if (LOCAL) { try { BASE = localStorage.getItem('control_api') || 'http://127.0.0.1:8891'; } catch (e) { BASE = 'http://127.0.0.1:8891'; } }
  var API = BASE + '/api/control/';
  var $ = function (id) { return document.getElementById(id); };
  var sesion = null; try { sesion = localStorage.getItem('closer_sesion'); } catch (e) {}
  var E = null; // estado
  var main = $('main');

  function api(ruta, cuerpo, q) {
    return fetch(API + ruta + '?p=' + P + (q || ''), { method: cuerpo ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + sesion }, cuerpo ? { 'Content-Type': 'application/json' } : {}), body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._s = r.status; return j; }); })
      .catch(function () { return { _s: 0, error: 'No hay conexión. Intente de nuevo.' }; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plata(n, m) {
    if (n == null) return '—';
    var v = Math.round(n), s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, m === 'CRC' ? '.' : ',');
    s = m === 'CRC' ? '₡' + s : m === 'USD' ? 'US$' + s : s + ' ' + m;
    return v < 0 ? '−' + s : s;
  }
  function disp(p) { return !!(E && E.disponible && E.disponible[p || P]); }
  function post(ruta, cuerpo, msg, despues, boton) {
    if (boton) boton.disabled = true;
    return api(ruta, cuerpo).then(function (j) { if (boton) boton.disabled = false; if (msg) aviso(msg, j.error ? j.error : j.manual || '', j.error ? 'mal' : ''); if (despues) despues(j); return j; });
  }
  function n(x, uno, varios) { return x + ' ' + (x === 1 ? uno : varios); }
  function aviso(el, txt, tipo) { el.hidden = !txt; el.className = 'aviso' + (tipo ? ' ' + tipo : ''); el.textContent = txt || ''; }
  function tarjeta(html) { var d = document.createElement('section'); d.className = 'tarjeta'; d.innerHTML = html; main.appendChild(d); return d; }
  function fecha(s) { return s ? new Date(s).toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
  var M = function () { return (E && E.tienda && E.tienda.moneda) || 'CRC'; };

  var TXT = {
    margin: { nombre: 'Margin', que: 'Su ganancia real: lo cobrado contra lo caído, con el costo de cada producto. Por día, por producto y por anuncio.', precio: 'US$5 o ₡2.500 al mes, que son US$0,007 o ₡3,4 por hora' },
    board: { nombre: 'Board', que: 'Cada mañana le llega un correo con lo que pasó ayer y las 3 decisiones que más plata mueven, según sus números.', precio: 'US$5 o ₡2.500 al mes, que son US$0,007 o ₡3,4 por hora' },
    dispatch: { nombre: 'Dispatch', que: 'Cada pedido sale con su guía, nada se repite ni sale cancelado, y los envíos que se caen se rescatan.', precio: 'US$5 o ₡2.500 al mes, que son US$0,007 o ₡3,4 por hora' },
  }[P];

  // ---------- Guía para conectar Shopify mientras no haya botón ----------
  var PERMISOS = 'read_orders, read_products, read_inventory, read_merchant_managed_fulfillment_orders, write_merchant_managed_fulfillment_orders';
  function copiable(texto, que) { return '<span class="copiable"><code>' + esc(texto) + '</code><button type="button" class="mini" data-copiar="' + esc(texto) + '">Copiar ' + que + '</button></span>'; }
  // Cada paso lleva un dibujo hecho aquí, no una foto de Shopify: señala qué tocar. Los nombres van en inglés, como suelen salir.
  function dibujo(titulo, filas) {
    return '<figure class="dibujo" aria-hidden="true"><figcaption>' + titulo + '</figcaption>' + filas.map(function (f) { return '<span class="' + f[0] + '">' + f[1] + '</span>'; }).join('') + '</figure>';
  }
  function guiaShopify() {
    var pasos = [
      ['Abra el panel de apps de Shopify', 'Entre con el mismo usuario con el que administra su tienda.<br><a class="btn sec" href="https://dev.shopify.com/dashboard" target="_blank" rel="noopener">Abrir dev.shopify.com</a>', dibujo('dev.shopify.com', [['menu', 'Apps'], ['boton', 'Create app']])],
      ['Cree la app', 'Toque <b>Create app</b> y póngale este nombre.<br>' + copiable('Innova Labs', 'el nombre'), dibujo('Create app', [['campo', 'App name · Innova Labs'], ['boton', 'Create']])],
      ['Pegue los permisos', 'En la versión de la app, en <b>Access scopes</b>, pegue los cinco de una vez.<br>' + copiable(PERMISOS, 'los permisos'), dibujo('Version · Access', [['etiqueta', 'Scopes'], ['campo', 'read_orders, read_products, …'], ['boton', 'Release']])],
      ['Publique e instale', 'Toque <b>Release</b> para publicar la versión. Después <b>Install app</b>, escoja su tienda y acepte.', dibujo('Su app', [['menu', 'Installs'], ['boton', 'Install app']])],
      ['Copie los dos datos', 'En <b>Settings</b> copie el <b>Client ID</b> y el <b>Client secret</b>, y péguelos aquí abajo.', dibujo('Settings', [['campo', 'Client ID · 4f2a…'], ['campo', 'Client secret · ••••••••']])],
    ];
    return '<details class="guia" open><summary>Cómo sacar los dos datos, una sola vez</summary><ol class="pasos">' + pasos.map(function (p) { return '<li><div><b>' + p[0] + '</b><p>' + p[1] + '</p></div>' + p[2] + '</li>'; }).join('') +
      '</ol><p class="fino">Los dibujos son una referencia: en su Shopify puede verse un poco distinto. Si se traba, escríbanos por Soporte y lo hacemos con usted.</p></details>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-copiar]') : null; if (!b) return;
    var antes = b.textContent, listo = function () { b.textContent = 'Copiado ✓'; setTimeout(function () { b.textContent = antes; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copiar).then(listo, function () { prompt('Copie este texto', b.dataset.copiar); });
    else prompt('Copie este texto', b.dataset.copiar);
  });

  // ---------- Conectar la tienda ----------
  function conectarTienda() {
    var t = E.tienda;
    var d = tarjeta('<h2>' + (t && t.conectada ? 'Su tienda' : 'Paso 1: conecte su tienda') + '</h2><div id="cx"></div><div id="cxMsg" hidden></div>');
    var cx = d.querySelector('#cx'), msg = d.querySelector('#cxMsg');
    if (t && t.conectada) {
      cx.innerHTML = '<div class="chips"><span>' + (t.plataforma === 'shopify' ? 'Shopify' : 'WooCommerce') + '</span><span>' + esc(t.dominio) + '</span><span>' + esc(t.moneda) + '</span><span>Último pedido leído: ' + fecha(t.ultimo_sync) + '</span></div>' +
        (t.sync_error ? '<div class="aviso mal" style="margin-top:8px">' + esc(t.sync_error) + '</div>' : '') +
        '<div class="botones" style="margin-top:10px"><button class="btn sec" id="bSync" type="button">Leer pedidos ahora</button><button class="btn sec" id="bDesc" type="button">Desconectar</button></div>';
      var leer = function (b) {
        b.disabled = true; b.textContent = 'Leyendo…';
        api('sync', {}).then(function (j) { b.disabled = false; b.textContent = 'Leer pedidos ahora'; aviso(msg, j.error ? j.error : 'Listo: ' + n(j.leidos, 'pedido leído', 'pedidos leídos') + '.', j.error ? 'mal' : 'ok'); if (!j.error) setTimeout(cargar, 900); });
      };
      d.querySelector('#bSync').onclick = function () { leer(this); };
      d.querySelector('#bDesc').onclick = function () { if (confirm('¿Desconectar su tienda? Dejamos de leer pedidos hasta que la conecte otra vez.')) api('desconectar', {}).then(cargar); };
      // Recién conectada y sin pedidos leídos: se leen de una vez.
      if (!t.ultimo_sync && !t.sync_error) leer(d.querySelector('#bSync'));
      return;
    }
    cx.innerHTML = '<p class="fino">Sirve para Margin, Board y Dispatch: se conecta una sola vez.</p>' +
      '<div class="tabs" id="plats"><button type="button" data-p="shopify" class="on">Shopify</button><button type="button" data-p="woocommerce">WooCommerce</button></div>' +
      '<div id="fShopify" class="col"><label>Su tienda de Shopify<input id="sDom" placeholder="mitienda.myshopify.com" autocapitalize="off"></label>' +
      (E.shopify_oauth ? '<div><button class="btn" id="bShop" type="button">Conectar Shopify</button></div>' :
        guiaShopify() +
        '<label>Client ID<input id="sCid" autocomplete="off"></label><label>Client secret<input id="sSec" type="password" autocomplete="off"></label>' +
        '<details><summary>Ya tengo un token de una app anterior</summary><label style="margin-top:8px">Token de acceso<input id="sToken" placeholder="shpat_…" autocomplete="off"></label></details>' +
        '<div><button class="btn" id="bShop" type="button">Conectar Shopify</button></div>') + '</div>' +
      '<div id="fWoo" hidden class="col"><label>La dirección de su tienda<input id="wDom" placeholder="mitienda.com" autocapitalize="off"></label>' +
      '<p class="fino">Le llevamos a su WordPress: toque «Aprobar» y listo. No tiene que copiar llaves.</p><div><button class="btn" id="bWoo" type="button">Conectar WooCommerce</button></div></div>';
    [].forEach.call(cx.querySelectorAll('#plats button'), function (b) {
      b.onclick = function () { [].forEach.call(cx.querySelectorAll('#plats button'), function (x) { x.classList.toggle('on', x === b); }); cx.querySelector('#fShopify').hidden = b.dataset.p !== 'shopify'; cx.querySelector('#fWoo').hidden = b.dataset.p !== 'woocommerce'; };
    });
    function ir(cuerpo, boton) {
      post('conectar', Object.assign({ volver: P }, cuerpo), null, function (j) {
        if (j.ir) { location.href = j.ir; return; }
        if (j.ok) { aviso(msg, 'Conectada: ' + j.nombre + '. ' + (j.aviso ? j.aviso + ' ' : '') + 'Leyendo sus pedidos de los últimos 90 días…', j.aviso ? '' : 'ok'); api('sync', {}).then(function () { setTimeout(cargar, j.aviso ? 8000 : 0); }); return; }
        aviso(msg, j.error || 'No se pudo conectar.', 'mal');
      }, boton);
    }
    function v(id) { var x = cx.querySelector(id); return x ? x.value : ''; }
    cx.querySelector('#bShop').onclick = function () { ir({ plataforma: 'shopify', dominio: v('#sDom'), token: v('#sToken'), client_id: v('#sCid'), client_secret: v('#sSec') }, this); };
    cx.querySelector('#bWoo').onclick = function () { ir({ plataforma: 'woocommerce', dominio: v('#wDom') }, this); };
  }

  // ---------- Margin ----------
  var dias = 7;
  var VEREDICTO = { gana: ['bien', 'Gana'], esperando: ['espera', 'Esperando cobros'], pierde: ['mal', 'Pierde'], sin_datos: ['', ''] };
  // Paso obligado tras conectar: sin lo que cuesta vender, la ganancia sale inflada y no se muestra.
  function faltanGastos(t) { var a = t.ajustes || {}; return a.envio_costo == null || a.devolucion_costo == null || !(a.comisiones && a.comisiones['*']); }
  function pasoGastos(t) {
    var d = tarjeta('<h2>Paso 2: lo que le cuesta vender</h2><p class="fino">Con estos tres datos su ganancia sale de verdad. Si algo no lo paga, ponga 0. Los puede cambiar cuando quiera.</p><div class="fila"><label>Comisión de la pasarela, %<input id="gPct" type="number" inputmode="decimal" min="0" max="30" step="0.1"></label><label>Costo de enviar un pedido<input id="gEnv" type="number" inputmode="numeric" min="0"></label><label>Costo de una devolución<input id="gDev" type="number" inputmode="numeric" min="0"></label></div><div><button class="btn" id="bG" type="button">Ver mi ganancia</button></div><div id="gMsg" hidden></div>');
    var v = function (i) { return d.querySelector(i).value; };
    d.querySelector('#bG').onclick = function () {
      if (v('#gPct') === '' || v('#gEnv') === '' || v('#gDev') === '') return aviso(d.querySelector('#gMsg'), 'Llene los tres. Si no paga alguno, ponga 0.', 'mal');
      api('ajustes', { comisiones: { '*': { pct: +v('#gPct') } }, envio_costo: v('#gEnv'), devolucion_costo: v('#gDev') }).then(function (j) { if (j.ok) cargar(); else aviso(d.querySelector('#gMsg'), j.error, 'mal'); });
    };
  }
  function margin() {
    var t = E.tienda;
    if (faltanGastos(t)) return pasoGastos(t);
    var falta = tarjeta(''); falta.hidden = true;
    var c = tarjeta('<div class="titulo"><h1>Ganancia real</h1><div class="rango" id="rg">' + [[1, 'Hoy'], [7, '7 días'], [30, '30 días'], [90, '90 días']].map(function (x) { return '<button type="button" data-d="' + x[0] + '"' + (x[0] === dias ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div></div><div id="mg" class="col"><p class="fino">Calculando…</p></div>');
    [].forEach.call(c.querySelectorAll('#rg button'), function (b) { b.onclick = function () { dias = +b.dataset.d; [].forEach.call(c.querySelectorAll('#rg button'), function (x) { x.classList.toggle('on', x === b); }); pintarLibro(); }; });
    var prod = tarjeta('<h2>Por producto, antes de anuncios</h2><p class="fino" id="lpn"></p><div class="lista" id="lp"></div>');
    var anu = tarjeta('<h2>Por anuncio</h2><p class="fino">Un anuncio con pedidos en camino no se juzga todavía: solo sale «Pierde» si pierde aunque se cobre todo.</p><div class="lista" id="la"></div><div id="metaBox"></div>');
    var ped = tarjeta('<details id="dp"><summary>Corregir pedidos: anuncio, cambios y envío cobrado aparte</summary><p class="fino" style="margin:8px 0">Para ventas por WhatsApp elija a mano de qué anuncio vinieron. Marque los cambios y garantías para que no cuenten como venta.</p><div class="lista" id="lpd"></div></details>');
    var cos = tarjeta('<h2>Costos de producto</h2><p class="fino">Lo que le cuesta cada producto. Si su tienda ya lo tiene cargado, lo usamos solo; aquí lo corrige o lo completa.</p><div id="lc"></div><div><button class="btn" id="bCos" type="button">Guardar costos</button></div><div id="cMsg" hidden></div>');
    var aj = tarjeta('<h2 id="gastos">Lo que le cuesta vender</h2><div class="fila"><label>Comisión de la pasarela, %<input id="jPct" type="number" inputmode="decimal" min="0" max="30" step="0.1" placeholder="0 si no paga"></label><label>Costo de enviar un pedido<input id="jEnv" type="number" inputmode="numeric" min="0"></label><label>Costo de una devolución<input id="jDev" type="number" inputmode="numeric" min="0"></label></div>' +
      '<div class="fila"><label>Tipo de cambio de sus anuncios<input id="jCam" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Solo si Meta cobra en otra moneda"></label><label>Zona horaria<select id="jZona"></select></label></div>' +
      '<details><summary>Envío por provincia, cambios y códigos de WhatsApp</summary><div class="col" style="margin-top:10px"><label>Costo de envío distinto por provincia, una por línea<textarea id="jProv" placeholder="Guanacaste = 3500&#10;Limón = 3500"></textarea></label><label>Etiquetas de pedido que no son venta<input id="jEtq"></label><label>Códigos de descuento por anuncio, uno por línea<textarea id="jCod" placeholder="WHATS10 = número del anuncio"></textarea></label></div></details>' +
      '<p class="fino">Si usa Dispatch, el envío sale del costo real de cada guía.</p><div><button class="btn" id="bAj" type="button">Guardar</button></div><div id="jMsg" hidden></div>');
    var a = t.ajustes || {}; var com = (a.comisiones || {})['*'];
    var val = function (x) { return x == null ? '' : x; };
    aj.querySelector('#jPct').value = com ? com.pct : ''; aj.querySelector('#jEnv').value = val(a.envio_costo); aj.querySelector('#jDev').value = val(a.devolucion_costo); aj.querySelector('#jCam').value = val(a.cambio);
    var pares = function (o) { return Object.keys(o || {}).map(function (k) { return k + ' = ' + o[k]; }).join('\n'); };
    var leerPares = function (x) { var o = {}; x.split('\n').forEach(function (l) { var i = l.indexOf('='); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }); return o; };
    aj.querySelector('#jProv').value = pares(a.envio_por_provincia); aj.querySelector('#jCod').value = pares(a.codigos_anuncio);
    aj.querySelector('#jEtq').value = (a.excluir_etiquetas || ['cambio', 'garantia', 'garantía', 'reposicion']).join(', ');
    aj.querySelector('#jZona').innerHTML = E.zonas.map(function (z) { return '<option' + (z === t.zona ? ' selected' : '') + '>' + z + '</option>'; }).join('');
    aj.querySelector('#bAj').onclick = function () {
      var pct = aj.querySelector('#jPct').value;
      var cuerpo = { envio_costo: aj.querySelector('#jEnv').value, devolucion_costo: aj.querySelector('#jDev').value, cambio: aj.querySelector('#jCam').value, zona: aj.querySelector('#jZona').value,
        envio_por_provincia: leerPares(aj.querySelector('#jProv').value), codigos_anuncio: leerPares(aj.querySelector('#jCod').value), excluir_etiquetas: aj.querySelector('#jEtq').value };
      if (pct !== '') cuerpo.comisiones = { '*': { pct: +pct } };
      api('ajustes', cuerpo).then(function (j) { aviso(aj.querySelector('#jMsg'), j.ok ? 'Guardado.' : j.error, j.ok ? 'ok' : 'mal'); if (j.ok) { E.tienda.ajustes = j.ajustes; pintarLibro(); } });
    };
    // Meta
    var mb = anu.querySelector('#metaBox');
    var utm = 'En sus anuncios ponga en «Parámetros de la URL» esto: <code>utm_content={{ad.id}}</code>. Así cada pedido de su web queda con su anuncio.';
    if (t.meta.conectada) mb.innerHTML = '<p class="fino" style="margin-top:10px">Meta conectado: ' + esc(t.meta.cuenta) + (t.meta.error ? ' · <span style="color:var(--bad)">' + esc(t.meta.error) + '</span>' : '') + '. ' + utm + '</p><div><button class="btn sec" id="bQm" type="button">Cambiar el token de Meta</button></div>';
    else {
      mb.innerHTML = '<details style="margin-top:10px"><summary>Conectar Meta para ver el gasto por anuncio</summary><div class="col" style="margin-top:10px">' +
        '<ol class="guia"><li>En <b>business.facebook.com</b> abra «Configuración del negocio», «Usuarios del sistema», y cree uno.</li><li>Asígnele su cuenta publicitaria y genere un token con el permiso <b>ads_read</b>, sin vencimiento.</li><li>El número de la cuenta publicitaria sale en el Administrador de anuncios.</li></ol>' +
        '<label>Número de la cuenta publicitaria<input id="mCta" placeholder="1234567890" inputmode="numeric"></label><label>Token de acceso<input id="mTok" type="password" autocomplete="off"></label>' +
        '<p class="fino">' + utm + '</p><div><button class="btn sec" id="bMeta" type="button">Conectar Meta</button></div><div id="mMsg" hidden></div></div></details>';
      mb.querySelector('#bMeta').onclick = function () { var b = this; post('meta', { cuenta: mb.querySelector('#mCta').value, token: mb.querySelector('#mTok').value }, null, function (j) { if (j.ok) cargar(); else aviso(mb.querySelector('#mMsg'), j.error, 'mal'); }, b); };
    }
    var q = mb.querySelector('#bQm'); if (q) q.onclick = function () { api('meta', { quitar: true }).then(cargar); };
    function pintarLibro() {
      api('margin', null, '&dias=' + dias).then(function (L) {
        var mg = c.querySelector('#mg');
        if (L.error) { mg.innerHTML = '<div class="aviso mal">' + esc(L.error) + '</div>'; return; }
        var T = L.total, m = L.moneda, inc = (L.faltan || []).length > 0;
        falta.hidden = !inc;
        if (inc) falta.innerHTML = '<div class="aviso"><b>Su ganancia sale de más.</b> Falta ' + esc(L.faltan.join(', ')) + '.</div><div><a class="btn" href="#gastos">Completar ahora</a></div>';
        mg.innerHTML = '<div class="kpis">' +
          '<div class="kpi ' + (T.ganancia >= 0 ? 'bien' : 'mal') + '"><span class="fino">Ganancia neta' + (inc ? ', incompleta' : '') + '</span><b>' + plata(T.ganancia, m) + '</b></div>' +
          '<div class="kpi"><span class="fino">Cobrado</span><b>' + plata(T.cobrado, m) + '</b></div>' +
          '<div class="kpi"><span class="fino">En camino, por cobrar</span><b>' + plata(T.por_cobrar, m) + '</b></div>' +
          '<div class="kpi ' + (T.caidos ? 'mal' : '') + '"><span class="fino">Caído, ' + n(T.caidos, 'pedido', 'pedidos') + '</span><b>' + plata(T.caido, m) + '</b></div></div>' +
          '<p class="fino">' + plata(T.cobrado, m) + ' cobrado − ' + plata(T.costo_producto, m) + ' de producto − ' + plata(T.envio, m) + ' de envío − ' + plata(T.comision, m) + ' de comisión − ' + plata(T.anuncios, m) + ' de anuncios − ' + plata(T.perdida_caidos, m) + ' que costaron los caídos.' + (T.aprox ? ' Algunos costos son aproximados.' : '') + (L.excluidos ? ' No cuentan ' + n(L.excluidos, 'cambio o garantía', 'cambios o garantías') + '.' : '') + ' Su tasa de entrega: ' + Math.round(L.tasa_entrega * 100) + ' %.</p>' +
          barras(L.dias, m);
        prod.querySelector('#lpn').textContent = T.anuncios ? 'Cada producto resta costo, envío, comisión y caídos. Los ' + plata(T.anuncios, m) + ' de anuncios se restan arriba y por anuncio.' : 'Cada producto resta costo, envío, comisión y caídos.';
        prod.querySelector('#lp').innerHTML = L.productos.length ? L.productos.slice(0, 30).map(function (p) {
          return '<div class="item"><span class="n">' + esc(p.titulo) + '</span><span class="v ' + (p.ganancia < 0 ? 'mal' : 'bien') + '">' + plata(p.ganancia, m) + '</span><span class="d">' + n(p.unidades, 'vendido', 'vendidos') + ' · ' + plata(p.cobrado, m) + ' cobrado · ' + plata(p.costo, m) + ' de costo' + (p.caidas ? ' · ' + n(p.caidas, 'caído', 'caídos') : '') + (p.existencia != null ? ' · quedan ' + p.existencia : '') + (p.sin_costo ? ' · sin costo cargado' : p.aprox ? ' · costo aproximado' : '') + '</span></div>';
        }).join('') : '<p class="fino">Sin ventas en este rango.</p>';
        anu.querySelector('#la').innerHTML = L.anuncios.length ? L.anuncios.slice(0, 30).map(function (a) {
          var v = VEREDICTO[a.veredicto] || ['', ''], sinAd = a.id === '(sin anuncio)', ac = a.acumulado;
          return '<div class="item"><span class="n">' + esc(a.nombre) + (v[1] ? ' <span class="chip v-' + v[0] + '">' + v[1] + '</span>' : '') + '</span><span class="v ' + (a.veredicto === 'pierde' ? 'mal' : a.veredicto === 'gana' ? 'bien' : '') + '">' + (sinAd ? plata(a.cobrado, m) : a.ganancia == null ? '—' : plata(a.ganancia, m)) + '</span>' +
            '<span class="d">' + n(a.pedidos, 'pedido', 'pedidos') + ' · ' + plata(a.cobrado, m) + ' cobrado' + (a.gasto && !sinAd ? ' · ' + plata(a.gasto, m) + ' gastado' : '') + (a.roas ? ' · ROAS ' + a.roas : '') +
            (a.en_camino && !sinAd ? ' · <b>' + n(a.en_camino, 'en camino', 'en camino') + ' por ' + plata(a.monto_en_camino, m) + (a.esperada != null ? ', ganancia esperada ' + plata(a.esperada, m) : '') + '</b>' : '') +
            (ac && dias < 90 && ac.ganancia != null ? ' · acumulado 90 días ' + plata(ac.ganancia, m) : '') + (a.conversaciones ? ' · ' + n(a.conversaciones, 'conversación', 'conversaciones') : '') + (a.clics ? ' · ' + a.clics + ' clics' : '') + (a.ultima_venta ? ' · última venta ' + new Date(a.ultima_venta).toLocaleDateString('es-CR') : '') + '</span></div>';
        }).join('') : '<p class="fino">Sin anuncios ni pedidos en este rango.</p>';
      });
    }
    function pedidos() {
      api('pedidos').then(function (j) {
        var l = ped.querySelector('#lpd');
        var ops = function (sel) { return '<option value="">Anuncio automático</option>' + (j.anuncios || []).map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === sel ? ' selected' : '') + '>' + esc(a.nombre || a.id) + '</option>'; }).join(''); };
        l.innerHTML = (j.pedidos || []).length ? j.pedidos.slice(0, 60).map(function (p) {
          return '<div class="pedido" data-p="' + esc(p.id_externo) + '"><div class="top"><b>' + esc(p.numero) + ' · ' + esc(p.cliente) + '</b><span>' + plata(p.total, M()) + '</span></div><select data-ad aria-label="Anuncio del pedido">' + ops(p.anuncio_id) + '</select>' +
            '<label class="chk"><input type="checkbox" data-nc' + (p.no_contar ? ' checked' : '') + '> Es cambio o garantía: no es venta</label><label>Envío que le pagaron aparte, por fuera del pedido<input type="number" inputmode="numeric" min="0" data-ie value="' + (p.ingreso_extra || '') + '"></label></div>';
        }).join('') : '<p class="fino">Sin pedidos en 30 días.</p>';
        [].forEach.call(l.querySelectorAll('[data-p]'), function (f) {
          var guardar = function (c2) { api('pedido', Object.assign({ pedido: f.dataset.p }, c2)).then(pintarLibro); };
          f.querySelector('[data-ad]').onchange = function () { guardar({ anuncio_id: this.value }); };
          f.querySelector('[data-nc]').onchange = function () { guardar({ no_contar: this.checked }); };
          f.querySelector('[data-ie]').onchange = function () { guardar({ ingreso_extra: this.value }); };
        });
      });
    }
    ped.querySelector('#dp').ontoggle = function () { if (this.open) pedidos(); };
    function costos() {
      api('costos').then(function (j) {
        var lc = cos.querySelector('#lc');
        var ps = (j.productos || []).sort(function (a, b) { return (b.sin_costo || b.aprox) - (a.sin_costo || a.aprox); });
        lc.innerHTML = ps.length ? ps.slice(0, 60).map(function (p) {
          return '<div class="costo"><span>' + esc(p.titulo) + '<br><span class="fino">' + n(p.unidades, 'vendido', 'vendidos') + ' · precio ' + plata(p.precio_prom, M()) + (p.sin_costo || p.aprox ? ' · <b style="color:var(--warn)">falta costo</b>' : '') + '</span></span><input type="number" inputmode="numeric" min="0" data-k="' + esc(p.clave) + '" data-t="' + esc(p.titulo) + '" value="' + (p.costo_manual || '') + '" placeholder="' + (p.sin_costo || p.aprox ? 'Costo' : 'De su tienda') + '"></div>';
        }).join('') : '<p class="fino">Cuando haya ventas, aquí salen sus productos.</p>';
      });
    }
    cos.querySelector('#bCos').onclick = function () {
      var l = [].map.call(cos.querySelectorAll('input[data-k]'), function (i) { return { clave: i.dataset.k, titulo: i.dataset.t, costo: Number(i.value) || 0 }; });
      api('costos', { costos: l }).then(function (j) { aviso(cos.querySelector('#cMsg'), j.ok ? 'Guardado.' : j.error, j.ok ? 'ok' : 'mal'); pintarLibro(); });
    };
    pintarLibro(); costos();
  }
  function barras(ds, m) {
    if (!ds || ds.length < 2) return '';
    var max = Math.max.apply(null, ds.map(function (d) { return Math.abs(d.ganancia); }).concat([1]));
    var neg = ds.some(function (d) { return d.ganancia < 0; }), pos = ds.some(function (d) { return d.ganancia > 0; });
    var w = 20, h = 140, mid = neg && pos ? h / 2 : neg ? 4 : h - 4;
    var bs = ds.map(function (d, i) {
      var alto = Math.round((Math.abs(d.ganancia) / max) * ((d.ganancia >= 0 ? mid : h - mid) - 8));
      var y = d.ganancia >= 0 ? mid - alto : mid;
      return '<rect x="' + (i * w + 2) + '" y="' + y + '" width="' + (w - 4) + '" height="' + Math.max(1, alto) + '" rx="2" fill="' + (d.ganancia >= 0 ? 'var(--ok)' : 'var(--bad)') + '"><title>' + d.fecha + ': ' + plata(d.ganancia, m) + '</title></rect>';
    }).join('');
    // Ocupa el ancho disponible: en el celular no se corta.
    return '<div class="barras"><svg viewBox="0 0 ' + ds.length * w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" role="img" aria-label="Ganancia neta por día"><line x1="0" x2="' + ds.length * w + '" y1="' + mid + '" y2="' + mid + '" stroke="var(--line)"/>' + bs + '</svg><div class="ejes fino"><span>' + ds[0].fecha.slice(8, 10) + '/' + ds[0].fecha.slice(5, 7) + '</span><span>' + ds[ds.length - 1].fecha.slice(8, 10) + '/' + ds[ds.length - 1].fecha.slice(5, 7) + '</span></div></div><p class="fino">Ganancia neta por día: verde gana, rojo pierde.</p>';
  }

  // ---------- Board ----------
  function board() {
    var t = E.tienda, a = (t.ajustes && t.ajustes.board) || {}, vivo = disp('board');
    var c = tarjeta('<h1>Su reporte de cada mañana</h1><p class="fino">' + (vivo ? 'Le llega por correo a las ' + (a.hora || 7) + ':00' : 'Hoy se ve aquí; el correo todavía no sale') + '. Trae lo de ayer contra anteayer, la tendencia y las decisiones que más plata mueven. Las cifras las calcula el sistema; la IA solo las explica.</p>' +
      '<div><button class="btn" id="bAhora" type="button">Armar el reporte ahora</button></div><div id="bMsg" hidden></div><div class="tabs" id="dias"></div><div id="rep"></div>');
    var dec = tarjeta('<h2>Seguimiento de las decisiones</h2><div class="lista" id="ld"></div>');
    var preg = tarjeta('<h2>Pregúntele a su consejo</h2><label>Su pregunta<textarea id="pq" maxlength="400" placeholder="¿Qué producto me está dejando más plata?"></textarea></label><div><button class="btn sec" id="bPq" type="button">Preguntar</button></div><div id="pr"></div>');
    var aj = tarjeta('<h2>A quién y a qué hora</h2><p class="fino">Siempre llega a ' + esc(t.correo) + '. A cada correo extra le pedimos permiso antes.</p><div class="fila"><label>Correos extra, separados por coma<input id="bCor" inputmode="email" autocapitalize="off"></label><label style="max-width:160px">Hora<select id="bHora">' + [5, 6, 7, 8, 9, 10, 11].map(function (h) { return '<option value="' + h + '"' + (h === (a.hora || 7) ? ' selected' : '') + '>' + h + ':00</option>'; }).join('') + '</select></label></div><div class="chips" id="lcor"></div><div><button class="btn sec" id="bGu" type="button">Guardar</button></div><div id="gMsg" hidden></div>');
    aj.querySelector('#bCor').value = (a.correos || []).join(', ');
    aj.querySelector('#bGu').onclick = function () { api('ajustes', { board: { correos: aj.querySelector('#bCor').value, hora: aj.querySelector('#bHora').value } }).then(function (j) { aviso(aj.querySelector('#gMsg'), j.ok ? 'Guardado.' : j.error, j.ok ? 'ok' : 'mal'); lista(); }); };
    preg.querySelector('#bPq').onclick = function () {
      var b = this, r = preg.querySelector('#pr'); b.disabled = true; r.innerHTML = '<p class="fino">Pensando…</p>';
      api('board/preguntar', { pregunta: preg.querySelector('#pq').value }).then(function (j) { b.disabled = false; r.innerHTML = j.respuesta ? j.respuesta.map(function (x) { return '<p style="margin-top:8px">👉 ' + esc(x) + '</p>'; }).join('') : '<div class="aviso">' + esc(j.error) + '</div>'; });
    };
    function ver(f) {
      [].forEach.call(c.querySelectorAll('#dias button'), function (b) { b.classList.toggle('on', b.dataset.f === f); });
      api('board', null, '&fecha=' + f).then(function (j) {
        if (!j.html) { c.querySelector('#rep').innerHTML = '<p class="fino">' + esc(j.error || 'Sin reporte.') + '</p>'; return; }
        c.querySelector('#rep').innerHTML = '<p class="fino">' + (j.enviado_en ? 'Enviado a ' + esc(j.enviado_a) + ' · ' + fecha(j.enviado_en) : vivo ? 'Todavía no se ha enviado.' : 'No se envió por correo.') + '</p><iframe class="rep" title="Reporte"></iframe>';
        var fr = c.querySelector('iframe');
        fr.onload = function () { try {
          var doc = fr.contentDocument, medir = function () { fr.style.height = '0'; fr.style.height = doc.documentElement.scrollHeight + 8 + 'px'; };
          [].forEach.call(doc.querySelectorAll('[data-plegar]'), function (s) {
            var d = doc.createElement('details'), t = doc.createElement('summary'), h = s.firstElementChild;
            t.textContent = h.textContent; t.style.cssText = 'cursor:pointer;font-weight:700;color:#1B4F72;padding:14px 0;border-top:1px solid #e2e8f0';
            h.remove(); d.appendChild(t); while (s.firstChild) d.appendChild(s.firstChild); s.appendChild(d); d.ontoggle = medir;
          });
          medir();
        } catch (e) {} };
        fr.srcdoc = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><body style="margin:0;padding:8px;background:#fff">' + j.html;
      });
    }
    function lista(sel) {
      api('board').then(function (j) {
        var r = j.reportes || [];
        c.querySelector('#dias').innerHTML = r.slice(0, 10).map(function (x) { return '<button type="button" data-f="' + x.fecha + '">' + x.fecha.slice(8, 10) + '/' + x.fecha.slice(5, 7) + '</button>'; }).join('').replace(/data-f/g, 'data-f');
        [].forEach.call(c.querySelectorAll('#dias button'), function (b) { b.onclick = function () { ver(b.dataset.f); }; });
        if (r.length) ver(sel || r[0].fecha); else c.querySelector('#rep').innerHTML = '<p class="fino">' + (vivo ? 'Su primer reporte llega mañana a las ' + (a.hora || 7) + ':00.' : '') + ' Si quiere verlo ya, toque «Armar el reporte ahora».</p>';
        aj.querySelector('#lcor').innerHTML = (j.correos || []).map(function (x) { return '<span>' + esc(x.correo) + ' · ' + (x.confirmado ? 'confirmado' : 'esperando permiso') + '</span>'; }).join('');
        var ld = dec.querySelector('#ld');
        ld.innerHTML = (j.decisiones || []).length ? j.decisiones.map(function (x) { return '<div class="item"><span class="n">' + esc(x.titulo) + '</span><span class="v">' + (x.respuesta === 'hecho' ? '✅' : x.respuesta === 'no' ? '❌' : '⏳') + '</span><span class="d">' + x.fecha + ' · <a href="#" data-d="' + x.token + '" data-r="hecho">La hice</a> · <a href="#" data-d="' + x.token + '" data-r="no">No la voy a hacer</a></span></div>'; }).join('') : '<p class="fino">Cuando haya reportes, aquí marca qué hizo.</p>';
        [].forEach.call(ld.querySelectorAll('[data-d]'), function (x) { x.onclick = function (ev) { ev.preventDefault(); api('board/decision', { token: x.dataset.d, respuesta: x.dataset.r }).then(function () { lista(); }); }; });
      });
    }
    c.querySelector('#bAhora').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Armando… unos segundos';
      api('board/ahora', {}).then(function (j) { b.disabled = false; b.textContent = 'Armar el reporte ahora'; if (j.error) aviso(c.querySelector('#bMsg'), j.error, 'mal'); else { aviso(c.querySelector('#bMsg'), ''); lista(j.fecha); } });
    };
    lista();
  }

  // ---------- Dispatch ----------
  var RESCATE = { avisado: 'cliente avisado', whatsapp: 'escríbale por WhatsApp', reintentar: 'el cliente pidió reintentar', corregido: 'el cliente corrigió datos', cancelar: 'el cliente canceló', programado: 'el cliente pidió otro día', sin_respuesta: 'el cliente no contesta' };
  var REVISION = { seco: 'Se armó en modo de prueba. ¿Se manda?', anular: 'Falta anularla en el courier.', direccion: 'Istmo rechazó la carga: revise la dirección.', enviado_fuera: 'Su tienda ya lo marcó como enviado. ¿Se manda igual?', dudoso: 'No sabemos si el courier la creó. Revise allá antes de reintentar.' };
  function dispatch() {
    var t = E.tienda, a = (t.ajustes && t.ajustes.dispatch) || {}, vivo = disp('dispatch'), auto = disp('istmo_auto');
    var nombreC = function (k) { var x = E.couriers.filter(function (y) { return y.clave === k; })[0]; return x ? x.nombre : k; };
    var elegido = a.courier || 'istmo', datos = null, filtro = '';
    var cou = tarjeta('');
    var c = tarjeta('<div class="titulo"><h1>Envíos</h1><button class="btn" id="bCorrer" type="button">' + (vivo ? 'Revisar pedidos ahora' : 'Ver qué saldría') + '</button></div><div id="dMsg" hidden></div>' +
      '<div class="tabs" id="filtro"><button type="button" data-e="" class="on">Todos</button><button type="button" data-e="revision">Por revisar</button><button type="button" data-e="creado">Guía lista</button><button type="button" data-e="en_ruta">En camino</button><button type="button" data-e="fallido">Caídos</button><button type="button" data-e="entregado">Entregados</button></div>' +
      '<div class="botones"><button class="btn sec" id="bEtq" type="button">Imprimir etiquetas</button><button class="btn sec" id="bCsv" type="button">Lista de carga de hoy</button></div><div class="lista" id="le"></div>');
    var sin = tarjeta('<details id="ds0"><summary id="sTit">Pedidos sin envío</summary><div class="col" style="margin-top:10px"><div class="botones" id="lote" hidden><button class="btn" id="bLote" type="button">Mandar los marcados</button></div><div id="sMsg" hidden></div><div class="lista" id="ls"></div><details id="dap" hidden><summary id="apTit"></summary><div class="lista" id="lap"></div></details></div></details>');
    var wsp = tarjeta('<details><summary>WhatsApp automático al cliente</summary><div class="col" id="wcx" style="margin-top:10px"></div></details>');
    wsp.querySelector('details').ontoggle = function () { if (this.open) whats(); };
    var todos = false, tocado = false;
    sin.querySelector('#sTit').onclick = function () { tocado = true; };
    function whats() {
      var x = wsp.querySelector('#wcx');
      api('dispatch/whatsapp').then(function (j) {
        if (j.error) { x.innerHTML = '<div class="aviso mal">' + esc(j.error) + '</div>'; return; }
        if (!j.conectado) { x.innerHTML = '<p class="fino">Si conecta el WhatsApp de su tienda en su cuenta, Dispatch le escribe solo al cliente para confirmar y para rescatar entregas. Mientras tanto va por correo y le dejamos el mensaje listo.</p><a class="btn sec" href="/cuenta/#whatsapp" style="align-self:flex-start">Conectar WhatsApp</a>'; return; }
        var sel = function (k, titulo) { return '<label>' + titulo + '<select data-wa-p="' + k + '"><option value="">No mandar por WhatsApp</option>' + j.plantillas.map(function (p) { return '<option value="' + esc(p.id) + '"' + (j.elegidas[k] === p.id ? ' selected' : '') + '>' + esc(p.id.replace('|', ' · ')) + '</option>'; }).join('') + '</select></label><details><summary>Texto sugerido para crear la plantilla</summary><textarea readonly rows="7">' + esc(j.sugeridas[k]) + '</textarea></details>'; };
        x.innerHTML = '<p class="fino">Sale desde su número, con sus plantillas aprobadas en Meta de categoría Utilidad. Las cuatro variables van en este orden: nombre, tienda, pedido y enlace. Meta le cobra a usted cada mensaje.</p>' + sel('confirmar', 'Para confirmar el contra entrega') + sel('rescate', 'Para rescatar una entrega caída') + '<div><button class="btn" type="button" id="bWa">Guardar</button></div><div id="wMsg" hidden></div>';
        x.querySelector('#bWa').onclick = function () { var o = {}; [].forEach.call(x.querySelectorAll('[data-wa-p]'), function (s) { o['wa_' + s.dataset.waP] = s.value; }); api('ajustes', { dispatch: o }).then(function (r) { aviso(x.querySelector('#wMsg'), r.ok ? 'Guardado.' : r.error, r.ok ? 'ok' : 'mal'); }); };
      });
    }
    var cargas = tarjeta('<div class="titulo"><h2>Cargas a Istmo</h2><button class="btn sec" id="bSubir" type="button">' + (auto ? 'Subir carga ahora' : 'Armar carga ahora') + '</button></div><p class="fino">' + (auto ? 'Cada hora, de 7 a 17, los pedidos nuevos suben solos al portal de Istmo en una sola carga.' : 'Los pedidos nuevos se juntan en una carga con el formato de Istmo. <b>Usted la baja, la sube a su portal y toca «Ya la subí».</b>' + (disp('istmo_revisar') ? ' Si la sube sin cambiarle el nombre, también la reconocemos solos al ver que Istmo ya la tiene.' : '') + ' La subida automática se activa cuando la probemos con la primera tienda.') + ' Antes de cada carga volvemos a revisar los cancelados.</p><div class="lista" id="lcg"></div><div id="cgMsg" hidden></div>' +
      (disp('istmo_revisar') ? '<div class="botones"><button class="btn sec" id="bPortal" type="button">Probar mi cuenta de Istmo sin subir nada</button></div><div class="lista" id="lpt"></div>' : ''));
    var bp = cargas.querySelector('#bPortal');
    if (bp) bp.onclick = function () {
      var L = cargas.querySelector('#lpt'); bp.disabled = true; L.innerHTML = '<p class="fino">Entrando a su portal de Istmo…</p>';
      api('dispatch/istmo', { revisar: true }).then(function (j) {
        bp.disabled = false;
        if (j.error) { L.innerHTML = '<div class="aviso mal">' + esc(j.error) + '</div>'; return; }
        L.innerHTML = (j.pasos || []).map(function (x) { return '<div class="item"><span class="n">' + (x.ok ? '✅ ' : '❌ ') + esc(x.paso) + '</span>' + (x.detalle ? '<span class="d">' + esc(x.detalle) + '</span>' : '') + '</div>'; }).join('') + '<p class="fino">' + (j.ok ? 'Su cuenta responde como esperamos. No se subió ningún archivo.' : 'No se subió ningún archivo. Mientras tanto siga bajando la carga y subiéndola usted.') + '</p>';
      });
    };
    var est = tarjeta('<details><summary>Actualizar varios estados de una vez</summary><div class="col" style="margin-top:10px"><label>Pegue lo que dice la consulta de su courier, una guía por línea<textarea id="eTx" placeholder="50351000001 Entregado&#10;50351000002 No contestó"></textarea></label><div class="botones"><button class="btn sec" id="eVer" type="button">Revisar</button><button class="btn" id="eAp" type="button" hidden>Aplicar</button></div><div id="eRes"></div></div></details>');
    function estados(aplicar) {
      api('dispatch/estados', { texto: est.querySelector('#eTx').value, aplicar: aplicar }).then(function (j) {
        var r = est.querySelector('#eRes');
        if (j.error) { r.innerHTML = '<div class="aviso mal">' + esc(j.error) + '</div>'; return; }
        r.innerHTML = (j.cambios.length ? '<p class="fino">' + (j.aplicado ? 'Aplicado:' : 'Esto va a cambiar:') + '</p><div class="lista">' + j.cambios.map(function (x) { return '<div class="item"><span class="n">' + esc(x.numero) + ' · ' + esc(x.guia) + '</span><span class="v">' + esc(x.texto) + '</span></div>'; }).join('') + '</div>' : '<p class="fino">No hay nada que cambiar.</p>') + (j.sin_cambio ? '<p class="fino">' + n(j.sin_cambio, 'guía sin cambio o desconocida', 'guías sin cambio o desconocidas') + '.</p>' : '');
        est.querySelector('#eAp').hidden = j.aplicado || !j.cambios.length;
        if (j.aplicado) traer();
      });
    }
    est.querySelector('#eVer').onclick = function () { estados(false); };
    est.querySelector('#eAp').onclick = function () { estados(true); };
    cargas.querySelector('#bSubir').onclick = function () { var b = this; post('dispatch/istmo', {}, null, function (j) {
      var T = { nada: 'No hay envíos nuevos.', preparacion: 'Dispatch todavía está en preparación.', lista_manual: 'Carga armada con ' + n(j.envios, 'envío', 'envíos') + '. Bájela y súbala a Istmo.', subida: 'Istmo confirmó la carga con ' + n(j.envios, 'envío', 'envíos') + '.' };
      aviso(cargas.querySelector('#cgMsg'), j.error || T[j.estado] || '', j.error ? 'mal' : 'ok'); traer(); }, b); };
    function verCargas() {
      cargas.hidden = (a.courier || elegido) !== 'istmo';
      if (cargas.hidden) return;
      api('dispatch/istmo').then(function (j) {
        var EST = { lista: 'Lista para subir', lista_manual: 'Lista: bájela', bajada: 'Bajada: ¿ya la subió?', subiendo: 'Subiendo', subida: 'En Istmo', fallo: 'Falló, se reintenta', rechazada: 'Istmo la rechazó', sin_confirmar: 'Sin confirmar: revise', revisar: 'Armada en prueba: revise', descartada: 'Descartada' };
        var L = cargas.querySelector('#lcg');
        L.innerHTML = (j.cargas || []).length ? j.cargas.map(function (x) {
          var si = ['lista_manual', 'bajada', 'sin_confirmar', 'revisar'].indexOf(x.estado) >= 0, no = ['bajada', 'sin_confirmar', 'revisar', 'fallo'].indexOf(x.estado) >= 0;
          return '<div class="item"><span class="n">Carga ' + x.id + ' · ' + n(x.envios, 'envío', 'envíos') + '</span><span class="v">' + (EST[x.estado] || x.estado) + '</span><span class="d">' + fecha(x.creada) + (x.error ? ' · ' + esc(x.error) : '') + '</span><span class="acciones">' + (x.estado !== 'descartada' && x.envios ? '<button type="button" class="mini" data-cg="' + x.id + '">Bajar el archivo</button>' : '') + (si ? '<button type="button" class="mini ok" data-si="' + x.id + '">' + (x.estado === 'lista_manual' || x.estado === 'bajada' ? 'Ya la subí' : 'Sí entró') + '</button>' : '') + (no ? '<button type="button" class="mini" data-no="' + x.id + '">No entró, volver a mandarla</button>' : '') + '</span></div>';
        }).join('') : '<p class="fino">Todavía no hay cargas.</p>';
        var res = function (id, d) { api('dispatch/istmo', { carga: id, decision: d }).then(function (r) { aviso(cargas.querySelector('#cgMsg'), r.error || 'Anotado.', r.error ? 'mal' : 'ok'); traer(); }); };
        [].forEach.call(L.querySelectorAll('[data-cg]'), function (b) { b.onclick = function () { bajar('dispatch/istmo?p=dispatch&carga=' + b.dataset.cg, 'carga-istmo-' + b.dataset.cg + '.xlsx', function () { setTimeout(traer, 400); }); }; });
        [].forEach.call(L.querySelectorAll('[data-si]'), function (b) { b.onclick = function () { if (confirm('¿Confirma que esa carga ya está en su portal de Istmo?')) res(+b.dataset.si, 'subida'); }; });
        [].forEach.call(L.querySelectorAll('[data-no]'), function (b) { b.onclick = function () { if (confirm('Revise primero su portal. Si la carga SÍ está allá y la volvemos a mandar, quedan guías repetidas. ¿Confirma que no entró?')) res(+b.dataset.no, 'no_entro'); }; });
      });
    }
    var ORI = '<div class="fila"><label>Retiro: nombre<input data-o="nombre"></label><label>Teléfono<input data-o="telefono" inputmode="tel"></label></div><label>Dirección de retiro<input data-o="linea1"></label><div class="fila"><label>Ciudad<input data-o="ciudad"></label><label>Provincia o estado<input data-o="provincia"></label><label>País<input data-o="pais" placeholder="CR"></label><label>Código postal<input data-o="codigo_postal"></label></div>';
    var FORM = {
      istmo: '<div class="fila"><label>Usuario del portal de carga de Istmo<input data-k="usuario" autocomplete="off" autocapitalize="off"></label><label>Clave<input data-k="clave" type="password" autocomplete="new-password"></label></div>' +
        '<p class="fino">Es el usuario de cargaclientes.istmocenter.com. Lo probamos antes de guardarlo y queda cifrado.</p>' +
        '<div class="fila"><label>Guías desde<input data-c="rango_desde" type="number" inputmode="numeric" min="1" placeholder="Rango que le dio Istmo"></label><label>Guías hasta<input data-c="rango_hasta" type="number" inputmode="numeric" min="1"></label></div>' +
        '<div class="fila"><label>Costo por envío en el GAM<input data-c="costo_fijo" type="number" inputmode="numeric" min="0"></label><label>Costo fuera del GAM<input data-c="costo_fuera" type="number" inputmode="numeric" min="0"></label><label>Su SINPE para cobrar, opcional<input data-c="sinpe" placeholder="8888-8888" inputmode="tel"></label></div>',
      propia: '<p class="fino">Para Correos de Costa Rica, su mensajero o cualquier courier sin API. Cada pedido sale con guía y código de barras; el mensajero marca «entregado» o «no contestó» desde el enlace de la etiqueta, sin cuenta.</p><label>Lo que le cuesta cada envío<input data-c="costo_fijo" type="number" inputmode="numeric" min="0"></label>',
      uber: '<div class="fila"><label>Customer ID<input data-k="customer_id" autocomplete="off"></label><label>Client ID<input data-k="client_id" autocomplete="off"></label><label>Client Secret<input data-k="client_secret" type="password" autocomplete="off"></label></div><label class="chk"><input type="checkbox" data-k="prueba"> Llaves de prueba de Uber</label>' + ORI,
      envia: '<label>API key de Envia.com<input data-k="token" type="password" autocomplete="off"></label><label class="chk"><input type="checkbox" data-k="prueba"> Llave de prueba, sandbox</label><div class="fila"><label>Courier<input data-c="carrier" placeholder="fedex, dhl, estafeta…"></label><label>Servicio<input data-c="servicio" placeholder="ground, express…"></label><label>Peso por paquete, kg<input data-c="peso" type="number" min="0.1" step="0.1"></label></div>' + ORI,
    };
    var CANDADOS = [['automatico', 'Mandar solos los pedidos nuevos', true], ['contra_entrega', 'Mandar también los de pago contra entrega', true], ['escribir_en_tienda', 'Poner la guía en mi tienda y avisarle al cliente', true], ['revisar_repetidos', 'Frenar posibles pedidos repetidos', true], ['revisar_devolvio', 'Frenar contra entrega de quien ya devolvió un pedido', true], ['pago_fuera_gam', 'Fuera del GAM, mandar solo si ya pagó', false], ['confirmar_cod', 'Pedirle al cliente que confirme el contra entrega antes de mandarlo', false]];
    var abierto = null;
    function formCourier() {
      var guardado = datos && datos.couriers.filter(function (k) { return k.courier === (a.courier || ''); })[0];
      if (abierto === null) abierto = !guardado;
      if (cou.dataset.listo === (elegido + abierto)) return;
      cou.dataset.listo = elegido + abierto;
      cou.innerHTML = '<div class="titulo"><h2>' + (guardado ? 'Su courier: ' + esc(nombreC(a.courier)) : 'Paso 2: elija su courier') + '</h2>' + (guardado ? '<button class="btn sec" type="button" id="bAbrir">' + (abierto ? 'Cerrar' : 'Cambiar') + '</button>' : '') + '</div>' +
        '<div class="col"' + (abierto ? '' : ' hidden') + '><p class="fino">El courier le cobra a usted, con sus propias llaves. Dispatch solo manda los pedidos.</p><div class="tabs" id="cs"></div><div id="cf" class="col"></div>' +
        CANDADOS.map(function (k) { return '<label class="chk"><input type="checkbox" data-op="' + k[0] + '"' + ((a[k[0]] === undefined ? k[2] : a[k[0]]) ? ' checked' : '') + '> ' + k[1] + '</label>'; }).join('') +
        '<div><button class="btn" id="bCou" type="button">Guardar</button></div></div><div id="kMsg" hidden></div>';
      var ab = cou.querySelector('#bAbrir'); if (ab) ab.onclick = function () { abierto = !abierto; formCourier(); };
      cou.querySelector('#cs').innerHTML = E.couriers.map(function (k) { return '<button type="button" data-c="' + k.clave + '"' + (k.clave === elegido ? ' class="on"' : '') + '>' + esc(k.nombre) + '</button>'; }).join('');
      [].forEach.call(cou.querySelectorAll('#cs button'), function (b) { b.onclick = function () { elegido = b.dataset.c; formCourier(); }; });
      var info = E.couriers.filter(function (k) { return k.clave === elegido; })[0];
      cou.querySelector('#cf').innerHTML = '<p class="fino">' + esc(info.texto) + '</p>' + FORM[elegido];
      var mio = datos && datos.couriers.filter(function (k) { return k.courier === elegido; })[0];
      if (mio) {
        var cfg = mio.config || {};
        [].forEach.call(cou.querySelectorAll('#cf [data-c]'), function (i) { if (cfg[i.dataset.c] != null) i.value = cfg[i.dataset.c]; });
        [].forEach.call(cou.querySelectorAll('[data-o]'), function (i) { if (cfg.origen && cfg.origen[i.dataset.o] != null) i.value = cfg.origen[i.dataset.o]; });
        [].forEach.call(cou.querySelectorAll('[data-k]'), function (i) { if (i.type !== 'checkbox') i.placeholder = 'Guardada. Déjela vacía para no cambiarla.'; });
      }
      cou.querySelector('#bCou').onclick = function () {
        var cfg = {}, cred = {}, ori = {}, ops = { courier: elegido }, b = this;
        [].forEach.call(cou.querySelectorAll('#cf [data-c]'), function (i) { if (i.value !== '') cfg[i.dataset.c] = i.type === 'number' ? +i.value : i.value.trim(); });
        [].forEach.call(cou.querySelectorAll('[data-o]'), function (i) { ori[i.dataset.o] = i.value.trim(); });
        [].forEach.call(cou.querySelectorAll('[data-k]'), function (i) { cred[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
        [].forEach.call(cou.querySelectorAll('[data-op]'), function (i) { ops[i.dataset.op] = i.checked; });
        // La dirección de retiro solo la piden Uber y Envia.
        if (elegido === 'uber' || elegido === 'envia') cfg.origen = ori;
        var conLlave = Object.keys(cred).some(function (k) { return typeof cred[k] === 'string' && cred[k].length > 3; });
        post('courier', { courier: elegido, config: cfg, credencial: conLlave ? cred : null }, null, function (j) {
          if (!j.ok) return aviso(cou.querySelector('#kMsg'), j.error, 'mal');
          api('ajustes', { dispatch: ops }).then(function (k) {
            a = (k.ajustes && k.ajustes.dispatch) || a; E.tienda.ajustes = k.ajustes; abierto = false; cou.dataset.listo = ''; traer();
            setTimeout(function () { aviso(cou.querySelector('#kMsg'), 'Guardado. Los pedidos salen con ' + nombreC(elegido) + '.', 'ok'); }, 700);
          });
        }, b);
      };
    }
    [].forEach.call(c.querySelectorAll('#filtro button'), function (b) { b.onclick = function () { filtro = b.dataset.e; [].forEach.call(c.querySelectorAll('#filtro button'), function (x) { x.classList.toggle('on', x === b); }); traer(); }; });
    var dMsg = c.querySelector('#dMsg'), sMsg = sin.querySelector('#sMsg');
    function envio(e, m) {
      var abiertoE = ['entregado', 'devuelto', 'anulado', 'cancelado'].indexOf(e.estado) < 0;
      var acc = [];
      if (e.revision) {
        if (e.revision === 'anular') acc.push('<button type="button" class="mini ok" data-rv="anulada" data-id="' + e.id + '">Ya la anulé</button>');
        else acc.push('<button type="button" class="mini ok" data-rv="mandar" data-id="' + e.id + '">Sí, mandarlo</button>', '<button type="button" class="mini" data-rv="anular" data-id="' + e.id + '">No mandarlo</button>');
      }
      if (e.whatsapp) acc.push('<a class="mini ok" href="' + esc(e.whatsapp) + '" target="_blank" rel="noopener">Escribirle por WhatsApp</a>');
      if (e.etiqueta) acc.push('<a class="mini" href="' + esc(e.etiqueta) + '" target="_blank" rel="noopener">Etiqueta</a>');
      else if (e.courier === 'propia' && abiertoE && !e.revision) acc.push('<a class="mini" href="' + esc(e.etiqueta_propia) + '" target="_blank" rel="noopener">Etiqueta</a>', '<a class="mini" href="' + esc(e.mensajero) + '" target="_blank" rel="noopener">Enlace del mensajero</a>');
      if (e.rastreo) acc.push('<a class="mini" href="' + esc(e.rastreo) + '" target="_blank" rel="noopener">Rastreo</a>');
      if (abiertoE && !e.revision && e.guia && ['cancelar', 'reintentar', 'corregido', 'programado'].indexOf(e.rescate) < 0) acc.push('<select data-marca="' + e.id + '" aria-label="Marcar estado"><option value="">Marcar…</option><option value="en_ruta">Salió a entregar</option><option value="entregado">Entregado</option><option value="no_contesto">No contestó</option><option value="no_encuentra">No encontró la dirección</option><option value="reprogramar">Pidió otro día</option><option value="rechazo">Lo rechazó</option></select>');
      if (['creado', 'error'].indexOf(e.estado) >= 0 && !e.revision) acc.push('<button type="button" class="mini mal" data-an="' + e.id + '">Anular</button>');
      var d = e.destino;
      return '<div class="item"><span class="n">' + esc(e.numero || e.pedido_id) + ' · ' + esc(d.nombre) + ' <span class="chip ' + e.estado + '">' + esc(e.estado_texto) + '</span></span><span class="v">' + (e.monto_cobrar > 0 ? 'Cobrar ' + plata(e.monto_cobrar, m) : 'Pagado') + '</span>' +
        '<span class="d">Guía ' + esc(e.guia || '—') + ' · ' + esc(nombreC(e.courier)) + (e.costo != null ? ' · ' + plata(e.costo, m) : '') + (e.zona ? ' · ' + esc(e.zona.distrito + ', ' + e.zona.canton) + (e.zona_origen && e.zona_origen !== 'direccion' ? ', sacado por ' + (e.zona_origen === 'ubicacion' ? 'la ubicación' : 'el código postal') : '') : '') + '<br>' + esc([d.linea1, d.ciudad, d.provincia].filter(Boolean).join(', ')) + (e.detalle ? '<br>' + esc(e.detalle) : '') + (e.revision ? '<br><b style="color:var(--warn)">' + REVISION[e.revision] + '</b>' : '') + (e.rescate ? '<br>' + (RESCATE[e.rescate] || e.rescate) + (e.toques ? ', ' + n(e.toques, 'aviso', 'avisos') : '') : '') + ' · ' + fecha(e.actualizado) + '</span><span class="acciones">' + acc.join('') + '</span></div>';
    }
    function traer() {
      api('dispatch', null, filtro ? '&estado=' + filtro : '').then(function (j) {
        if (j.error) return aviso(dMsg, j.error, 'mal');
        datos = j; formCourier();
        var m = M();
        var le = c.querySelector('#le');
        var lista = (j.envios || []).filter(function (e) { return filtro || e.revision || ['anulado', 'cancelado'].indexOf(e.estado) < 0; });
        le.innerHTML = lista.length ? lista.slice(0, todos ? 200 : 8).map(function (e) { return envio(e, m); }).join('') + (!todos && lista.length > 8 ? '<button type="button" class="mini" id="bTodos">Ver los ' + lista.length + ' envíos</button>' : '') : '<p class="fino">Todavía no hay envíos' + (filtro ? ' en este grupo' : '') + '.</p>';
        var bt = le.querySelector('#bTodos'); if (bt) bt.onclick = function () { todos = true; traer(); };
        var ls = sin.querySelector('#ls'), pend = j.sin_envio || [];
        var marcables = pend.filter(function (p) { return p.se_puede && !p.motivo; });
        sin.querySelector('#lote').hidden = !(vivo && marcables.length > 1);
        sin.querySelector('#sTit').textContent = 'Pedidos sin envío: ' + pend.length;
        if (!tocado) sin.querySelector('#ds0').open = pend.length > 0 && pend.length <= 4;
        ls.innerHTML = pend.length ? pend.map(function (p) {
          // Una sola acción a la vista; lo demás va en «Más».
          var uno = [], mas = [];
          if (p.freno === 'confirmar') {
            if (vivo && !p.pedida && p.tiene_correo) uno.push('<button type="button" class="mini ok" data-pc="' + esc(p.id_externo) + '">Pedirle confirmación</button>');
            else if (p.whatsapp) uno.push('<a class="mini ok" href="' + esc(p.whatsapp) + '" target="_blank" rel="noopener">' + (p.pedida ? 'Recordarle por WhatsApp' : 'Pedirle confirmación por WhatsApp') + '</a>');
            mas.push('<button type="button" class="mini" data-cf="' + esc(p.id_externo) + '">Ya confirmó</button>');
            if (p.whatsapp && !p.pedida && p.tiene_correo) mas.push('<a class="mini" href="' + esc(p.whatsapp) + '" target="_blank" rel="noopener">Por WhatsApp</a>');
          }
          if (vivo && p.se_puede) {
            if (p.motivo) (uno.length ? mas : uno).push('<button type="button" class="mini" data-f="' + esc(p.id_externo) + '">Mandar de todas formas</button>');
            else { uno.push('<button type="button" class="mini ok" data-env="' + esc(p.id_externo) + '">Mandar ya</button>'); if (marcables.length > 1) uno.push('<label class="chk mini"><input type="checkbox" data-sel="' + esc(p.id_externo) + '"> Marcar</label>'); }
          }
          if (p.se_puede) mas.push('<label class="mini">No antes del <input type="date" data-fe="' + esc(p.id_externo) + '" value="' + esc(p.no_antes || '') + '"></label>');
          mas.push('<button type="button" class="mini mal" data-no-p="' + esc(p.id_externo) + '">No mandarlo</button>');
          return '<div class="item"><span class="n">' + esc(p.numero) + ' · ' + esc(p.nombre || '') + '</span><span class="v">' + plata(p.total, m) + '</span><span class="d">' + fecha(p.creado) + ' · ' + (p.estado_pago === 'pendiente' ? 'contra entrega' : 'pagado') + (p.direccion ? '<br>' + esc(p.direccion) : '') + (p.motivo ? '<br><b style="color:var(--warn)">Frenado: ' + esc(p.motivo) + '</b>' : '') + '</span><span class="acciones">' + uno.join('') + (mas.length ? '<details class="mas"><summary>Más</summary><span class="acciones">' + mas.join('') + '</span></details>' : '') + '</span></div>';
        }).join('') : '<p class="fino">Todos los pedidos de la semana ya tienen envío.</p>';
        var ap = j.apartados || [], lap = sin.querySelector('#lap');
        sin.querySelector('#dap').hidden = !ap.length;
        sin.querySelector('#apTit').textContent = 'Marcados para no mandar: ' + ap.length;
        lap.innerHTML = ap.map(function (p) { return '<div class="item"><span class="n">' + esc(p.numero) + ' · ' + esc(p.nombre || '') + '</span><span class="v">' + plata(p.total, m) + '</span><span class="acciones"><button type="button" class="mini" data-si-p="' + esc(p.id_externo) + '">Volver a incluirlo</button></span></div>'; }).join('');
        [].forEach.call(lap.querySelectorAll('[data-si-p]'), function (b) { b.onclick = function () { api('pedido', { pedido: b.dataset.siP, no_enviar: false }).then(traer); }; });
        [].forEach.call(ls.querySelectorAll('[data-no-p]'), function (b) { b.onclick = function () { if (confirm('¿Dejar este pedido sin mandar?')) api('pedido', { pedido: b.dataset.noP, no_enviar: true }).then(traer); }; });
        [].forEach.call(ls.querySelectorAll('[data-pc]'), function (b) { b.onclick = function () { b.disabled = true; api('dispatch/pedir-confirmacion', { pedido: b.dataset.pc }).then(function (r) { aviso(sMsg, r.error || (r.enviado ? 'Le pedimos la confirmación al cliente.' : 'No se pudo enviar: use el WhatsApp.'), r.error || !r.enviado ? 'mal' : 'ok'); traer(); }); }; });
        var mandar = function (cuerpo) { api('dispatch/enviar', cuerpo).then(function (r) { aviso(sMsg, (r.creados ? n(r.creados, 'guía creada', 'guías creadas') + '. ' : '') + (r.errores || (r.error ? [r.error] : [])).join(' '), r.creados ? 'ok' : 'mal'); traer(); }); };
        [].forEach.call(ls.querySelectorAll('[data-env]'), function (b) { b.onclick = function () { b.disabled = true; mandar({ pedido: b.dataset.env }); }; });
        [].forEach.call(ls.querySelectorAll('[data-f]'), function (b) { b.onclick = function () { if (confirm('Este pedido está frenado. ¿Mandarlo de todas formas?')) { b.disabled = true; mandar({ pedido: b.dataset.f, forzar: true }); } }; });
        [].forEach.call(ls.querySelectorAll('[data-cf]'), function (b) { b.onclick = function () { api('pedido', { pedido: b.dataset.cf, confirmado: true }).then(traer); }; });
        [].forEach.call(ls.querySelectorAll('[data-fe]'), function (i) { i.onchange = function () { api('pedido', { pedido: i.dataset.fe, no_antes: i.value }).then(traer); }; });
        sin.querySelector('#bLote').onclick = function () { var ids = [].map.call(ls.querySelectorAll('[data-sel]:checked'), function (x) { return x.dataset.sel; }); if (!ids.length) return aviso(sMsg, 'Marque al menos un pedido.', ''); this.disabled = false; mandar({ pedidos: ids }); };
        var res = function (r) { aviso(dMsg, r.error || r.manual || 'Anotado.', r.error ? 'mal' : r.manual ? '' : 'ok'); traer(); };
        [].forEach.call(le.querySelectorAll('[data-marca]'), function (sel) { sel.onchange = function () { if (!sel.value) return; if ((sel.value === 'entregado' || sel.value === 'rechazo') && !confirm('Esto no se puede deshacer. ¿Confirma?')) { sel.value = ''; return; } api('dispatch/marcar', { id: +sel.dataset.marca, marca: sel.value }).then(res); }; });
        [].forEach.call(le.querySelectorAll('[data-an]'), function (b) { b.onclick = function () { if (confirm('¿Anular este envío? El pedido no vuelve a salir solo.')) api('dispatch/anular', { id: +b.dataset.an, confirmar: true }).then(res); }; });
        [].forEach.call(le.querySelectorAll('[data-rv]'), function (b) { b.onclick = function () { api('dispatch/revision', { id: +b.dataset.id, decision: b.dataset.rv }).then(res); }; });
        verCargas();
      });
    }
    c.querySelector('#bCorrer').onclick = function () {
      var b = this, antes = b.textContent; b.disabled = true; b.textContent = 'Revisando…';
      api('dispatch/correr', {}).then(function (j) {
        b.disabled = false; b.textContent = antes;
        var sal = Object.keys(j.saltados || {}).map(function (k) { return j.saltados[k] + ' ' + k; }).join(', ');
        aviso(dMsg, j.error ? j.error : (j.preparacion ? 'En preparación: saldrían ' + n(j.listos, 'pedido', 'pedidos') + '. No se creó ninguna guía.' : n(j.creados, 'guía nueva', 'guías nuevas') + ', ' + n(j.cambios, 'cambio de estado', 'cambios de estado') + ', ' + n(j.avisados, 'cliente avisado', 'clientes avisados') + (j.anulados ? ', ' + n(j.anulados, 'cancelado fuera', 'cancelados fuera') : '') + '.') + (sal ? ' Sin enviar: ' + sal + '.' : ''), j.error ? 'mal' : 'ok');
        traer();
      });
    };
    c.querySelector('#bEtq').onclick = function () {
      var tks = (datos && datos.envios || []).filter(function (e) { return e.courier === 'propia' && e.estado === 'creado' && !e.revision; }).map(function (e) { return e.etiqueta_propia.split('/g/')[1]; });
      if (!tks.length) return aviso(dMsg, 'No hay etiquetas propias por imprimir.', '');
      window.open(BASE + '/g/' + tks.slice(0, 60).join(','), '_blank', 'noopener');
    };
    function bajar(ruta, nombre, despues) {
      fetch(API + ruta, { headers: { Authorization: 'Bearer ' + sesion } }).then(function (r) {
        if (!r.ok) return r.json().then(function (j) { aviso(cargas.querySelector('#cgMsg'), j.error, 'mal'); });
        var cd = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '');
        return r.blob().then(function (b) { var u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = cd ? cd[1] : nombre; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); });
      }).then(despues);
    }
    c.querySelector('#bCsv').onclick = function () { bajar('dispatch/carga?p=dispatch', 'carga-' + new Date().toISOString().slice(0, 10) + '.csv'); };
    traer();
  }

  // ---------- Arranque ----------
  var PREPARACION = {
    board: 'Board está en preparación: ya puede ver el reporte aquí, pero todavía no sale el correo de la mañana. Mientras tanto no se vende ni se le cobra.',
    dispatch: 'Dispatch está en preparación: puede conectar su tienda y su courier y ver qué saldría, pero no se crea ninguna guía, no se escribe en su tienda ni a sus clientes. Mientras tanto no se vende ni se le cobra.',
  };
  function cargar() {
    main.innerHTML = '';
    if (!sesion) { tarjeta('<h1>Entre a su cuenta</h1><p class="fino">' + TXT.nombre + ' se maneja desde su cuenta de Innova Labs.</p><a class="btn" href="/cuenta/" style="align-self:flex-start">Entrar</a>'); return; }
    api('estado').then(function (j) {
      E = j; main.innerHTML = '';
      if (j._s === 401) { tarjeta('<h1>Entre a su cuenta</h1><a class="btn" href="/cuenta/" style="align-self:flex-start">Entrar</a>'); return; }
      if (j._s === 0 || j._s >= 500) { tarjeta('<div class="aviso mal">' + esc(j.error || 'Algo falló. Recargue la página.') + '</div>'); return; }
      if (!j.productos[P]) {
        tarjeta(disp() ? '<h1>Active ' + TXT.nombre + '</h1><p>' + TXT.que + '</p><p class="fino">' + TXT.precio + '. 14 días gratis. Se cancela cuando quiera desde su cuenta.</p><a class="btn" href="/cuenta/#plan/' + P + '" style="align-self:flex-start">Probar 14 días gratis</a>'
          : '<h1>' + TXT.nombre + ', muy pronto</h1><p>' + TXT.que + '</p><p class="fino">Todavía está en preparación: por ahora no se vende.</p>');
        return;
      }
      // Quien salió del asistente a aprobar la conexión en su tienda vuelve a él.
      if (P === 'margin' && j.tienda && j.tienda.conectada) { var de = null; try { de = localStorage.getItem('labs_arranque_regreso'); localStorage.removeItem('labs_arranque_regreso'); } catch (e) {} if (de === 'margin') { location.replace('/cuenta/#arranque/margin'); return; } }
      if (/conectada=1/.test(location.search)) history.replaceState(null, '', location.pathname);
      if (!disp() && PREPARACION[P]) tarjeta('<div class="aviso">' + PREPARACION[P] + '</div>');
      conectarTienda();
      if (!j.tienda || !j.tienda.conectada) return;
      ({ margin: margin, board: board, dispatch: dispatch })[P]();
    });
  }
  cargar();
})();
