// Paneles de Margin, Board y Dispatch, by Innova Labs, en /cuenta/<producto>/. Misma sesión que /cuenta (localStorage closer_sesion).
// La página pone window.PRODUCTO = 'margin' | 'board' | 'dispatch'. La API es el Worker innova-labs-control.
(function () {
  'use strict';
  var P = window.PRODUCTO;
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var BASE = LOCAL ? 'http://127.0.0.1:8891' : 'https://innova-labs-control.innovazone-cr.workers.dev';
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
  function n(x, uno, varios) { return x + ' ' + (x === 1 ? uno : varios); }
  function aviso(el, txt, tipo) { el.hidden = !txt; el.className = 'aviso' + (tipo ? ' ' + tipo : ''); el.textContent = txt || ''; }
  function tarjeta(html) { var d = document.createElement('section'); d.className = 'tarjeta'; d.innerHTML = html; main.appendChild(d); return d; }
  function fecha(s) { return s ? new Date(s).toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
  var M = function () { return (E && E.tienda && E.tienda.moneda) || 'CRC'; };

  var TXT = {
    margin: { nombre: 'Margin', que: 'Su ganancia real: lo cobrado contra lo caído, con el costo de cada producto. Por día, por producto y por anuncio.', precio: 'US$5 o ₡2.500 al mes' },
    board: { nombre: 'Board', que: 'Cada mañana le llega un correo con lo que pasó ayer y las 3 decisiones que más plata mueven, según sus números.', precio: 'US$5 o ₡2.500 al mes' },
    dispatch: { nombre: 'Dispatch', que: 'Cada pedido sale solo al courier, sale la guía y los envíos que se caen se rescatan solos.', precio: 'US$5 o ₡2.500 al mes' },
  }[P];

  // ---------- Conectar la tienda ----------
  function conectarTienda(cont) {
    var t = E.tienda;
    var d = tarjeta('<h2>' + (t && t.conectada ? 'Su tienda' : '1. Conecte su tienda') + '</h2><div id="cx"></div><div id="cxMsg" hidden></div>');
    var cx = d.querySelector('#cx');
    if (t && t.conectada) {
      cx.innerHTML = '<div class="chips"><span>' + (t.plataforma === 'shopify' ? 'Shopify' : 'WooCommerce') + '</span><span>' + esc(t.dominio) + '</span><span>' + esc(t.moneda) + '</span><span>Último pedido leído: ' + fecha(t.ultimo_sync) + '</span></div>' +
        (t.sync_error ? '<div class="aviso mal" style="margin-top:8px">' + esc(t.sync_error) + '</div>' : '') +
        '<div class="fila" style="margin-top:10px"><div><button class="btn sec" id="bSync" type="button">Leer pedidos ahora</button></div><div><button class="btn sec" id="bDesc" type="button">Desconectar</button></div></div>';
      d.querySelector('#bSync').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'Leyendo…';
        api('sync', {}).then(function (j) { b.disabled = false; b.textContent = 'Leer pedidos ahora'; aviso(d.querySelector('#cxMsg'), j.error ? j.error : 'Listo: ' + j.leidos + ' pedidos leídos' + (j.anuncios ? ' y ' + j.anuncios + ' filas de anuncios' : '') + '.', j.error ? 'mal' : 'ok'); if (!j.error) setTimeout(cargar, 600); });
      };
      d.querySelector('#bDesc').onclick = function () { api('desconectar', {}).then(cargar); };
      return;
    }
    cx.innerHTML = '<p class="fino">Sirve para Margin, Board y Dispatch: se conecta una sola vez.</p>' +
      '<div class="tabs" id="plats"><button type="button" data-p="shopify" class="on">Shopify</button><button type="button" data-p="woocommerce">WooCommerce</button></div>' +
      '<div id="fShopify" style="display:flex;flex-direction:column;gap:10px;margin-top:10px"><label>Su tienda de Shopify<input id="sDom" placeholder="mitienda.myshopify.com"></label>' +
      '<div id="sTok"' + (E.shopify_oauth ? ' hidden' : '') + '><label>Token de acceso de su app<input id="sToken" placeholder="shpat_…" autocomplete="off"></label><p class="fino">En Shopify: Configuración, Apps, Desarrollar apps, cree una app con permiso de leer pedidos, productos e inventario, instálela y copie el token.</p></div>' +
      '<div><button class="btn" id="bShop" type="button">Conectar Shopify</button></div></div>' +
      '<div id="fWoo" hidden style="display:flex;flex-direction:column;gap:10px;margin-top:10px"><label>La dirección de su tienda<input id="wDom" placeholder="mitienda.com"></label>' +
      '<p class="fino">Le llevamos a su WordPress: toque «Aprobar» y listo. No tiene que copiar llaves.</p><div><button class="btn" id="bWoo" type="button">Conectar WooCommerce</button></div></div>';
    [].forEach.call(cx.querySelectorAll('#plats button'), function (b) {
      b.onclick = function () { [].forEach.call(cx.querySelectorAll('#plats button'), function (x) { x.classList.toggle('on', x === b); }); cx.querySelector('#fShopify').hidden = b.dataset.p !== 'shopify'; cx.querySelector('#fWoo').hidden = b.dataset.p !== 'woocommerce'; };
    });
    function ir(cuerpo, boton) {
      boton.disabled = true;
      api('conectar', Object.assign({ volver: P }, cuerpo)).then(function (j) {
        boton.disabled = false;
        if (j.ir) { location.href = j.ir; return; }
        if (j.pedir_token) cx.querySelector('#sTok').hidden = false;
        if (j.ok) { aviso(d.querySelector('#cxMsg'), 'Conectada: ' + j.nombre + '. Leyendo sus pedidos…', 'ok'); api('sync', {}).then(cargar); return; }
        aviso(d.querySelector('#cxMsg'), j.error || 'No se pudo conectar.', 'mal');
      });
    }
    cx.querySelector('#bShop').onclick = function () { ir({ plataforma: 'shopify', dominio: cx.querySelector('#sDom').value, token: cx.querySelector('#sToken').value }, this); };
    cx.querySelector('#bWoo').onclick = function () { ir({ plataforma: 'woocommerce', dominio: cx.querySelector('#wDom').value }, this); };
  }

  // ---------- Margin ----------
  var dias = 7;
  function margin() {
    var t = E.tienda;
    var c = tarjeta('<div class="fila" style="align-items:center"><h1>Ganancia real</h1><div class="rango" id="rg">' + [[1, 'Hoy'], [7, '7 días'], [30, '30 días'], [90, '90 días']].map(function (x) { return '<button type="button" data-d="' + x[0] + '"' + (x[0] === dias ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div></div><div id="mg"><p class="fino">Calculando…</p></div>');
    [].forEach.call(c.querySelectorAll('#rg button'), function (b) { b.onclick = function () { dias = +b.dataset.d; [].forEach.call(c.querySelectorAll('#rg button'), function (x) { x.classList.toggle('on', x === b); }); pintarLibro(); }; });
    var prod = tarjeta('<h2>Por producto</h2><div class="lista" id="lp"></div>');
    var anu = tarjeta('<h2>Por anuncio</h2><div class="lista" id="la"></div><div id="metaBox"></div>');
    var cos = tarjeta('<h2>Costos de producto</h2><p class="fino">Lo que le cuesta cada producto. Si su tienda ya lo tiene cargado, lo usamos solo; aquí lo corrige o lo completa.</p><div id="lc"></div><div><button class="btn" id="bCos" type="button">Guardar costos</button></div><div id="cMsg" hidden></div>');
    var aj = tarjeta('<h2>Lo que le cuesta vender</h2><div class="fila"><label>Comisión de la pasarela, %<input id="jPct" type="number" min="0" max="30" step="0.1"></label><label>Costo de enviar un pedido<input id="jEnv" type="number" min="0"></label><label>Costo de una devolución<input id="jDev" type="number" min="0"></label></div>' +
      '<div class="fila"><label>Tipo de cambio de sus anuncios<input id="jCam" type="number" min="0" step="0.01" placeholder="Solo si Meta cobra en otra moneda"></label><label>Zona horaria<select id="jZona"></select></label></div>' +
      '<p class="fino">Si usa Dispatch, el envío sale del costo real de cada guía.</p><div><button class="btn" id="bAj" type="button">Guardar</button></div><div id="jMsg" hidden></div>');
    var a = t.ajustes || {}; var com = (a.comisiones || {})['*'] || {};
    aj.querySelector('#jPct').value = com.pct || ''; aj.querySelector('#jEnv').value = a.envio_costo || ''; aj.querySelector('#jDev').value = a.devolucion_costo || ''; aj.querySelector('#jCam').value = a.cambio || '';
    aj.querySelector('#jZona').innerHTML = E.zonas.map(function (z) { return '<option' + (z === t.zona ? ' selected' : '') + '>' + z + '</option>'; }).join('');
    aj.querySelector('#bAj').onclick = function () {
      api('ajustes', { comisiones: aj.querySelector('#jPct').value ? { '*': { pct: +aj.querySelector('#jPct').value } } : {}, envio_costo: aj.querySelector('#jEnv').value, devolucion_costo: aj.querySelector('#jDev').value, cambio: aj.querySelector('#jCam').value, zona: aj.querySelector('#jZona').value })
        .then(function (j) { aviso(aj.querySelector('#jMsg'), j.ok ? 'Guardado.' : j.error, j.ok ? 'ok' : 'mal'); if (j.ok) { E.tienda.ajustes = j.ajustes; pintarLibro(); } });
    };
    // Meta
    var mb = anu.querySelector('#metaBox');
    if (t.meta.conectada) mb.innerHTML = '<p class="fino" style="margin-top:10px">Meta conectado: ' + esc(t.meta.cuenta) + (t.meta.error ? ' · <span style="color:var(--bad)">' + esc(t.meta.error) + '</span>' : '') + '. Para saber de qué anuncio vino cada pedido, ponga en sus anuncios el parámetro de URL <code>utm_content={{ad.id}}</code>.</p>';
    else {
      mb.innerHTML = '<details style="margin-top:10px"><summary>Conectar Meta para ver el gasto por anuncio</summary><div style="display:flex;flex-direction:column;gap:10px;margin-top:10px"><label>Número de la cuenta publicitaria<input id="mCta" placeholder="1234567890"></label><label>Token de acceso con permiso ads_read<input id="mTok" autocomplete="off"></label>' +
        '<p class="fino">En sus anuncios ponga el parámetro de URL <code>utm_content={{ad.id}}</code>: así cada pedido queda con su anuncio.</p><div><button class="btn sec" id="bMeta" type="button">Conectar Meta</button></div><div id="mMsg" hidden></div></div></details>';
      mb.querySelector('#bMeta').onclick = function () { var b = this; b.disabled = true; api('meta', { cuenta: mb.querySelector('#mCta').value, token: mb.querySelector('#mTok').value }).then(function (j) { b.disabled = false; if (j.ok) cargar(); else aviso(mb.querySelector('#mMsg'), j.error, 'mal'); }); };
    }
    function pintarLibro() {
      api('margin', null, '&dias=' + dias).then(function (L) {
        var mg = c.querySelector('#mg');
        if (L.error) { mg.innerHTML = '<div class="aviso mal">' + esc(L.error) + '</div>'; return; }
        var T = L.total, m = L.moneda;
        mg.innerHTML = '<div class="kpis">' +
          '<div class="kpi ' + (T.ganancia >= 0 ? 'bien' : 'mal') + '"><span class="fino">Ganancia neta</span><b>' + plata(T.ganancia, m) + '</b></div>' +
          '<div class="kpi"><span class="fino">Cobrado</span><b>' + plata(T.cobrado, m) + '</b></div>' +
          '<div class="kpi"><span class="fino">Por cobrar</span><b>' + plata(T.por_cobrar, m) + '</b></div>' +
          '<div class="kpi ' + (T.caidos ? 'mal' : '') + '"><span class="fino">Caído, ' + T.caidos + ' pedidos</span><b>' + plata(T.caido, m) + '</b></div></div>' +
          '<p class="fino">' + plata(T.cobrado, m) + ' cobrado − ' + plata(T.costo_producto, m) + ' de producto − ' + plata(T.envio, m) + ' de envío − ' + plata(T.comision, m) + ' de comisión − ' + plata(T.anuncios, m) + ' de anuncios − ' + plata(T.perdida_caidos, m) + ' que costaron los caídos.' + (T.aprox ? ' Algunos costos son aproximados.' : '') + '</p>' +
          (L.falta_cambio ? '<div class="aviso">Sus anuncios cobran en otra moneda: ponga el tipo de cambio abajo para restarlos.</div>' : '') +
          barras(L.dias, m);
        prod.querySelector('#lp').innerHTML = L.productos.length ? L.productos.slice(0, 30).map(function (p) {
          return '<div class="item"><span class="n">' + esc(p.titulo) + '</span><span class="v ' + (p.ganancia < 0 ? 'mal' : 'bien') + '">' + plata(p.ganancia, m) + '</span><span class="d">' + p.unidades + ' vendidos · ' + plata(p.cobrado, m) + ' cobrado · ' + plata(p.costo, m) + ' de costo' + (p.caidas ? ' · ' + p.caidas + (p.caidas === 1 ? ' caído' : ' caídos') : '') + (p.sin_costo ? ' · sin costo cargado' : p.aprox ? ' · costo aproximado' : '') + '</span></div>';
        }).join('') : '<p class="fino">Sin ventas en este rango.</p>';
        anu.querySelector('#la').innerHTML = L.anuncios.length ? L.anuncios.slice(0, 30).map(function (a) {
          return '<div class="item"><span class="n">' + esc(a.nombre) + '</span><span class="v ' + (a.ganancia != null && a.ganancia < 0 ? 'mal' : 'bien') + '">' + (a.ganancia == null ? '—' : plata(a.ganancia, m)) + '</span><span class="d">' + a.pedidos + ' pedidos · ' + plata(a.cobrado, m) + ' cobrado' + (a.gasto != null && a.id !== '(sin anuncio)' ? ' · ' + plata(a.gasto, m) + ' gastado' : '') + (a.roas ? ' · ROAS ' + a.roas : '') + '</span></div>';
        }).join('') : '<p class="fino">Sin anuncios ni pedidos en este rango.</p>';
      });
    }
    function costos() {
      api('costos').then(function (j) {
        var lc = cos.querySelector('#lc');
        var ps = (j.productos || []).sort(function (a, b) { return (b.sin_costo || b.aprox) - (a.sin_costo || a.aprox); });
        lc.innerHTML = ps.length ? ps.slice(0, 60).map(function (p) {
          return '<div class="costo"><span>' + esc(p.titulo) + '<br><span class="fino">' + p.unidades + ' vendidos · precio ' + plata(p.precio_prom, M()) + (p.sin_costo || p.aprox ? ' · <b style="color:var(--warn)">falta costo</b>' : '') + '</span></span><input type="number" min="0" data-k="' + esc(p.clave) + '" data-t="' + esc(p.titulo) + '" value="' + (p.costo_manual || '') + '" placeholder="' + (p.sin_costo || p.aprox ? 'Costo' : 'De su tienda') + '"></div>';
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
    var w = Math.max(14, Math.floor(640 / ds.length)), h = 140, mid = neg && pos ? h / 2 : neg ? 4 : h - 4;
    var bs = ds.map(function (d, i) {
      var alto = Math.round((Math.abs(d.ganancia) / max) * ((d.ganancia >= 0 ? mid : h - mid) - 8));
      var y = d.ganancia >= 0 ? mid - alto : mid;
      return '<rect x="' + (i * w + 2) + '" y="' + y + '" width="' + (w - 4) + '" height="' + Math.max(1, alto) + '" rx="3" fill="' + (d.ganancia >= 0 ? 'var(--ok)' : 'var(--bad)') + '"><title>' + d.fecha + ': ' + plata(d.ganancia, m) + '</title></rect>';
    }).join('');
    return '<div class="barras"><svg viewBox="0 0 ' + ds.length * w + ' ' + h + '" height="' + h + '" preserveAspectRatio="none" role="img" aria-label="Ganancia neta por día"><line x1="0" x2="' + ds.length * w + '" y1="' + mid + '" y2="' + mid + '" stroke="var(--line)"/>' + bs + '</svg></div><p class="fino">Ganancia neta por día: verde gana, rojo pierde. Toque una barra para ver el monto.</p>';
  }

  // ---------- Board ----------
  function board() {
    var t = E.tienda, a = (t.ajustes && t.ajustes.board) || {};
    var c = tarjeta('<h1>Su reporte de cada mañana</h1><p class="fino">Le llega a las ' + (a.hora || 7) + ':00 con lo de ayer: ganancia neta, lo caído, lo atrasado y las decisiones que más plata mueven. Las cifras las calcula el sistema; la IA solo las explica.</p>' +
      '<div class="fila"><div><button class="btn" id="bAhora" type="button">Armar el reporte ahora</button></div></div><div id="bMsg" hidden></div><div class="tabs" id="dias"></div><div id="rep"></div>');
    var aj = tarjeta('<h2>A quién y a qué hora</h2><div class="fila"><label>Correos, separados por coma<input id="bCor" placeholder="' + esc(t.correo) + '"></label><label style="max-width:160px">Hora<select id="bHora">' + [5, 6, 7, 8, 9, 10, 11].map(function (h) { return '<option value="' + h + '"' + (h === (a.hora || 7) ? ' selected' : '') + '>' + h + ':00</option>'; }).join('') + '</select></label></div><div><button class="btn sec" id="bGu" type="button">Guardar</button></div><div id="gMsg" hidden></div>');
    aj.querySelector('#bCor').value = (a.correos || []).join(', ');
    aj.querySelector('#bGu').onclick = function () { api('ajustes', { board: { correos: aj.querySelector('#bCor').value, hora: aj.querySelector('#bHora').value } }).then(function (j) { aviso(aj.querySelector('#gMsg'), j.ok ? 'Guardado.' : j.error, j.ok ? 'ok' : 'mal'); }); };
    function ver(f) {
      [].forEach.call(c.querySelectorAll('#dias button'), function (b) { b.classList.toggle('on', b.dataset.f === f); });
      api('board', null, '&fecha=' + f).then(function (j) {
        if (!j.html) { c.querySelector('#rep').innerHTML = '<p class="fino">' + esc(j.error || 'Sin reporte.') + '</p>'; return; }
        c.querySelector('#rep').innerHTML = '<p class="fino">' + (j.enviado_en ? 'Enviado a ' + esc(j.enviado_a) + ' · ' + fecha(j.enviado_en) : E.modo === 'vivo' ? 'No se envió.' : 'Modo de prueba: no se envía correo.') + '</p><iframe class="rep" title="Reporte"></iframe>';
        c.querySelector('iframe').srcdoc = '<!doctype html><meta charset="utf-8"><body style="margin:0;padding:12px;background:#fff">' + j.html;
      });
    }
    function lista(sel) {
      api('board').then(function (j) {
        var r = j.reportes || [];
        c.querySelector('#dias').innerHTML = r.slice(0, 10).map(function (x) { return '<button type="button" data-f="' + x.fecha + '">' + x.fecha + '</button>'; }).join('');
        [].forEach.call(c.querySelectorAll('#dias button'), function (b) { b.onclick = function () { ver(b.dataset.f); }; });
        if (r.length) ver(sel || r[0].fecha); else c.querySelector('#rep').innerHTML = '<p class="fino">Su primer reporte sale mañana a las ' + (a.hora || 7) + ':00. Si quiere verlo ya, toque «Armar el reporte ahora».</p>';
      });
    }
    c.querySelector('#bAhora').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Armando… unos segundos';
      api('board/ahora', {}).then(function (j) { b.disabled = false; b.textContent = 'Armar el reporte ahora'; if (j.error) aviso(c.querySelector('#bMsg'), j.error, 'mal'); else { aviso(c.querySelector('#bMsg'), ''); lista(j.fecha); } });
    };
    lista();
  }

  // ---------- Dispatch ----------
  var ESTADO = { creado: 'Guía lista', en_ruta: 'En camino', entregado: 'Entregado', fallido: 'No se entregó', devuelto: 'Devuelto', cancelado: 'Cancelado', error: 'Error' };
  var RESCATE = { avisado: 'cliente avisado', reintentar: 'el cliente pidió reintentar', corregido: 'el cliente corrigió datos', cancelar: 'el cliente canceló', sin_respuesta: 'el cliente no respondió' };
  function dispatch() {
    var t = E.tienda, a = (t.ajustes && t.ajustes.dispatch) || {};
    var cargas = null;
    var c = tarjeta('<div class="fila" style="align-items:center"><h1>Envíos</h1><div style="flex:none"><button class="btn" id="bCorrer" type="button">Revisar pedidos ahora</button></div></div><div id="dMsg" hidden></div>' +
      '<div class="tabs" id="filtro"><button type="button" data-e="" class="on">Todos</button><button type="button" data-e="creado">Guía lista</button><button type="button" data-e="en_ruta">En camino</button><button type="button" data-e="fallido">No se entregó</button><button type="button" data-e="entregado">Entregados</button></div>' +
      '<div class="fila"><div><button class="btn sec" id="bEtq" type="button">Imprimir etiquetas de hoy</button></div><div><button class="btn sec" id="bCsv" type="button">Lista de carga de hoy</button></div></div><div class="lista" id="le"></div>');
    var sin = tarjeta('<h2>Pedidos sin envío</h2><div class="lista" id="ls"></div>');
    cargas = tarjeta('<div class="fila" style="align-items:center"><h2>Cargas a Istmo</h2><div style="flex:none"><button class="btn sec" id="bSubir" type="button">Subir carga ahora</button></div></div><p class="fino">Cada hora, de 7 a 17, los pedidos nuevos suben solos al portal de Istmo en una sola carga. Istmo le manda el PDF de etiquetas a su correo.</p><div class="lista" id="lcg"></div><div id="cgMsg" hidden></div>');
    cargas.hidden = elegido !== 'istmo';
    cargas.querySelector('#bSubir').onclick = function () { var b = this; b.disabled = true; api('dispatch/istmo', {}).then(function (j) { b.disabled = false; aviso(cargas.querySelector('#cgMsg'), j.error ? j.error : j.estado === 'nada' ? 'No hay envíos nuevos para subir.' : j.estado === 'seco' ? 'Carga armada con ' + n(j.envios, 'envío', 'envíos') + '. En modo de prueba no se sube al portal.' : 'Carga subida con ' + n(j.envios, 'envío', 'envíos') + '.', j.error ? 'mal' : 'ok'); traer(); }); };
    function verCargas() {
      if (elegido !== 'istmo') return;
      api('dispatch/istmo').then(function (j) {
        var EST = { lista: 'Lista', subida: 'Subida', fallo: 'Falló, se reintenta sola', rechazada: 'Istmo la rechazó', seco: 'Armada, sin subir: modo de prueba' };
        cargas.querySelector('#lcg').innerHTML = (j.cargas || []).length ? j.cargas.map(function (x) {
          return '<div class="item"><span class="n">Carga ' + x.id + ' · ' + n(x.envios, 'envío', 'envíos') + '</span><span class="v">' + (EST[x.estado] || x.estado) + '</span><span class="d">' + fecha(x.creada) + (x.error ? ' · ' + esc(x.error) : '') + ' · <a href="#" data-cg="' + x.id + '">Bajar el archivo</a></span></div>';
        }).join('') : '<p class="fino">Todavía no hay cargas.</p>';
        [].forEach.call(cargas.querySelectorAll('[data-cg]'), function (a2) { a2.onclick = function (ev) { ev.preventDefault(); bajar('dispatch/istmo?p=dispatch&carga=' + a2.dataset.cg, 'carga-istmo-' + a2.dataset.cg + '.xlsx'); }; });
      });
    }
    var cou = tarjeta('<h2>Su courier</h2><p class="fino">El courier le cobra a usted, con sus propias llaves. Dispatch solo manda los pedidos.</p><div class="tabs" id="cs"></div><div id="cf" style="display:flex;flex-direction:column;gap:10px"></div>' +
      '<label class="chk"><input type="checkbox" id="oAuto"> Mandar solos los pedidos nuevos</label><label class="chk"><input type="checkbox" id="oCod"> Mandar también los de pago contra entrega</label><label class="chk"><input type="checkbox" id="oTienda"> Poner la guía en mi tienda, y avisarle al cliente</label>' +
      '<div><button class="btn" id="bCou" type="button">Guardar</button></div><div id="kMsg" hidden></div>');
    cou.querySelector('#oAuto').checked = a.automatico !== false; cou.querySelector('#oCod').checked = a.contra_entrega !== false; cou.querySelector('#oTienda').checked = a.escribir_en_tienda !== false;
    var elegido = a.courier || 'istmo', datos = null;
    var ORI = '<div class="fila"><label>Retiro: nombre<input data-o="nombre"></label><label>Teléfono<input data-o="telefono"></label></div><label>Dirección de retiro<input data-o="linea1"></label><div class="fila"><label>Ciudad<input data-o="ciudad"></label><label>Provincia o estado<input data-o="provincia"></label><label>País<input data-o="pais" placeholder="CR"></label><label>Código postal<input data-o="codigo_postal"></label></div>';
    var FORM = {
      istmo: '<div class="fila"><label>Usuario del portal de carga de Istmo<input data-k="usuario" autocomplete="off"></label><label>Clave<input data-k="clave" type="password" autocomplete="off"></label></div>' +
        '<p class="fino">Es el usuario de cargaclientes.istmocenter.com. Lo probamos antes de guardarlo y queda cifrado.</p>' +
        '<div class="fila"><label>Guías desde<input data-c="rango_desde" type="number" min="1" placeholder="Rango que le dio Istmo"></label><label>Guías hasta<input data-c="rango_hasta" type="number" min="1"></label></div>' +
        '<div class="fila"><label>Costo por envío en el GAM<input data-c="costo_fijo" type="number" min="0"></label><label>Costo fuera del GAM<input data-c="costo_fuera" type="number" min="0"></label><label>Su SINPE para cobrar, opcional<input data-c="sinpe" placeholder="8888-8888"></label></div>',
      propia: '<p class="fino">Para Correos de Costa Rica, su mensajero o cualquier courier sin API. Cada pedido sale con guía y código de barras; el mensajero marca «entregado» o «no contestó» desde el enlace de la etiqueta, sin cuenta.</p><label>Lo que le cuesta cada envío<input data-c="costo_fijo" type="number" min="0"></label>',
      uber: '<div class="fila"><label>Customer ID<input data-k="customer_id" autocomplete="off"></label><label>Client ID<input data-k="client_id" autocomplete="off"></label><label>Client Secret<input data-k="client_secret" type="password" autocomplete="off"></label></div><label class="chk"><input type="checkbox" data-k="prueba"> Llaves de prueba de Uber</label>' + ORI,
      envia: '<label>API key de Envia.com<input data-k="token" type="password" autocomplete="off"></label><label class="chk"><input type="checkbox" data-k="prueba"> Llave de prueba, sandbox</label><div class="fila"><label>Courier<input data-c="carrier" placeholder="fedex, dhl, estafeta…"></label><label>Servicio<input data-c="servicio" placeholder="ground, express…"></label><label>Peso por paquete, kg<input data-c="peso" type="number" min="0.1" step="0.1"></label></div>' + ORI,
    };
    function formCourier() {
      cou.querySelector('#cs').innerHTML = E.couriers.map(function (k) { return '<button type="button" data-c="' + k.clave + '"' + (k.clave === elegido ? ' class="on"' : '') + '>' + esc(k.nombre) + '</button>'; }).join('');
      [].forEach.call(cou.querySelectorAll('#cs button'), function (b) { b.onclick = function () { elegido = b.dataset.c; if (cargas) cargas.hidden = elegido !== 'istmo'; formCourier(); verCargas(); }; });
      var info = E.couriers.filter(function (k) { return k.clave === elegido; })[0];
      cou.querySelector('#cf').innerHTML = '<p class="fino">' + esc(info.texto) + '</p>' + FORM[elegido];
      var guardado = datos && datos.couriers.filter(function (k) { return k.courier === elegido; })[0];
      if (guardado) {
        var cfg = guardado.config || {};
        [].forEach.call(cou.querySelectorAll('[data-c]'), function (i) { if (cfg[i.dataset.c] != null) i.value = cfg[i.dataset.c]; });
        [].forEach.call(cou.querySelectorAll('[data-o]'), function (i) { if (cfg.origen && cfg.origen[i.dataset.o] != null) i.value = cfg.origen[i.dataset.o]; });
        [].forEach.call(cou.querySelectorAll('[data-k]'), function (i) { if (i.type !== 'checkbox') i.placeholder = 'Guardada. Déjela vacía para no cambiarla.'; });
      }
    }
    cou.querySelector('#bCou').onclick = function () {
      var cfg = {}, cred = {}, ori = {};
      [].forEach.call(cou.querySelectorAll('[data-c]'), function (i) { if (i.value !== '') cfg[i.dataset.c] = i.type === 'number' ? +i.value : i.value.trim(); });
      [].forEach.call(cou.querySelectorAll('[data-o]'), function (i) { ori[i.dataset.o] = i.value.trim(); });
      [].forEach.call(cou.querySelectorAll('[data-k]'), function (i) { cred[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
      if (elegido !== 'propia') cfg.origen = ori;
      var conLlave = Object.keys(cred).some(function (k) { return typeof cred[k] === 'string' && cred[k].length > 3; });
      api('courier', { courier: elegido, config: cfg, credencial: conLlave ? cred : null }).then(function (j) {
        if (!j.ok) return aviso(cou.querySelector('#kMsg'), j.error, 'mal');
        api('ajustes', { dispatch: { courier: elegido, automatico: cou.querySelector('#oAuto').checked, contra_entrega: cou.querySelector('#oCod').checked, escribir_en_tienda: cou.querySelector('#oTienda').checked } })
          .then(function () { aviso(cou.querySelector('#kMsg'), 'Guardado. Los pedidos nuevos salen con ' + E.couriers.filter(function (k) { return k.clave === elegido; })[0].nombre + '.', 'ok'); traer(); });
      });
    };
    var filtro = '';
    [].forEach.call(c.querySelectorAll('#filtro button'), function (b) { b.onclick = function () { filtro = b.dataset.e; [].forEach.call(c.querySelectorAll('#filtro button'), function (x) { x.classList.toggle('on', x === b); }); traer(); }; });
    function traer() {
      api('dispatch', null, filtro ? '&estado=' + filtro : '').then(function (j) {
        datos = j; formCourier();
        var m = M();
        c.querySelector('#le').innerHTML = (j.envios || []).length ? j.envios.map(function (e) {
          return '<div class="item"><span class="n">' + esc(e.numero || e.pedido_id) + ' · ' + esc(e.destino.nombre) + ' <span class="chip ' + e.estado + '">' + (ESTADO[e.estado] || e.estado) + '</span></span><span class="v">' + (e.monto_cobrar > 0 ? 'Cobrar ' + plata(e.monto_cobrar, m) : 'Pagado') + '</span>' +
            '<span class="d">Guía ' + esc(e.guia || '—') + ' · ' + esc(e.courier) + (e.costo != null ? ' · ' + plata(e.costo, m) : '') + (e.detalle ? ' · ' + esc(e.detalle) : '') + (e.rescate ? ' · ' + (RESCATE[e.rescate] || e.rescate) + (e.toques ? ', ' + e.toques + ' aviso' + (e.toques > 1 ? 's' : '') : '') : '') + '<br>' +
            (e.etiqueta ? '<a href="' + esc(e.etiqueta) + '" target="_blank" rel="noopener">Etiqueta</a> · ' : e.courier === 'propia' ? '<a href="' + esc(e.etiqueta_propia) + '" target="_blank" rel="noopener">Etiqueta</a> · <a href="' + esc(e.mensajero) + '" target="_blank" rel="noopener">Enlace del mensajero</a> · ' : '') +
            (e.rastreo ? '<a href="' + esc(e.rastreo) + '" target="_blank" rel="noopener">Rastreo</a> · ' : '') + fecha(e.actualizado) +
            (['entregado', 'devuelto', 'cancelado'].indexOf(e.estado) < 0 && e.guia ? ' · <select data-marca="' + e.id + '" aria-label="Marcar estado"><option value="">Marcar…</option><option value="en_ruta">Salió a entregar</option><option value="entregado">Entregado</option><option value="no_contesto">No contestó</option><option value="no_encuentra">No encontró la dirección</option><option value="reprogramar">Pidió otro día</option><option value="rechazo">Lo rechazó</option></select>' : '') + '</span></div>';
        }).join('') : '<p class="fino">Todavía no hay envíos' + (filtro ? ' en este estado' : '') + '.</p>';
        sin.querySelector('#ls').innerHTML = (j.sin_envio || []).length ? j.sin_envio.map(function (p) {
          var motivo = p.cancelado ? 'cancelado' : p.enviado ? 'ya lo envió su tienda' : !p.direccion || !p.direccion.linea1 ? 'sin dirección' : p.estado_pago === 'pendiente' ? 'contra entrega' : '';
          return '<div class="item"><span class="n">' + esc(p.numero) + ' · ' + esc(p.cliente.nombre || '') + '</span><span class="v">' + plata(p.total, m) + '</span><span class="d">' + fecha(p.creado) + (motivo ? ' · ' + motivo : '') + (p.cancelado || p.enviado ? '' : ' · <a href="#" data-env="' + esc(p.id_externo) + '">Enviar ya</a>') + '</span></div>';
        }).join('') : '<p class="fino">Todos los pedidos de la semana ya tienen envío.</p>';
        [].forEach.call(c.querySelectorAll('[data-marca]'), function (sel) { sel.onchange = function () { if (!sel.value) return; api('dispatch/marcar', { id: +sel.dataset.marca, marca: sel.value }).then(traer); }; });
        verCargas();
        [].forEach.call(sin.querySelectorAll('[data-env]'), function (x) { x.onclick = function (ev) { ev.preventDefault(); api('dispatch/enviar', { pedido: x.dataset.env }).then(function (r) { aviso(c.querySelector('#dMsg'), r.error ? r.error : 'Guía creada.', r.error ? 'mal' : 'ok'); traer(); }); }; });
      });
    }
    c.querySelector('#bCorrer').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Revisando…';
      api('dispatch/correr', {}).then(function (j) {
        b.disabled = false; b.textContent = 'Revisar pedidos ahora';
        var sal = Object.keys(j.saltados || {}).map(function (k) { return j.saltados[k] + ' ' + k; }).join(', ');
        aviso(c.querySelector('#dMsg'), j.error ? j.error : n(j.creados, 'guía nueva', 'guías nuevas') + ', ' + n(j.cambios, 'cambio de estado', 'cambios de estado') + ', ' + n(j.avisados, 'cliente avisado', 'clientes avisados') + '.' + (sal ? ' Sin enviar: ' + sal + '.' : ''), j.error ? 'mal' : 'ok');
        traer();
      });
    };
    c.querySelector('#bEtq').onclick = function () {
      var hoy = new Date().toDateString();
      var tks = (datos.envios || []).filter(function (e) { return e.courier === 'propia' && e.estado === 'creado' && new Date(e.creado).toDateString() === hoy; }).map(function (e) { return e.etiqueta_propia.split('/g/')[1]; });
      if (!tks.length) return aviso(c.querySelector('#dMsg'), 'No hay etiquetas propias de hoy por imprimir.', '');
      window.open(BASE + '/g/' + tks.join(','), '_blank', 'noopener');
    };
    function bajar(ruta, nombre) {
      fetch(API + ruta, { headers: { Authorization: 'Bearer ' + sesion } }).then(function (r) { return r.blob(); }).then(function (b) {
        var u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = nombre; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
      });
    }
    c.querySelector('#bCsv').onclick = function () { bajar('dispatch/carga?p=dispatch', 'carga-' + new Date().toISOString().slice(0, 10) + '.csv'); };
    traer();
  }

  // ---------- Arranque ----------
  function cargar() {
    main.innerHTML = '';
    if (!sesion) { tarjeta('<h1>Entre a su cuenta</h1><p class="fino">' + TXT.nombre + ' se maneja desde su cuenta de Innova Labs.</p><a class="btn" href="/cuenta/" style="align-self:flex-start">Entrar</a>'); return; }
    api('estado').then(function (j) {
      E = j; main.innerHTML = '';
      if (j._s === 401) { tarjeta('<h1>Entre a su cuenta</h1><a class="btn" href="/cuenta/" style="align-self:flex-start">Entrar</a>'); return; }
      if (j._s === 0 || j._s >= 500) { tarjeta('<div class="aviso mal">' + esc(j.error || 'Algo falló. Recargue la página.') + '</div>'); return; }
      if (!j.productos[P]) {
        tarjeta('<h1>Active ' + TXT.nombre + '</h1><p>' + TXT.que + '</p><p class="fino">' + TXT.precio + '. 14 días gratis. Se cancela cuando quiera desde su cuenta.</p><a class="btn" href="/cuenta/#plan/' + P + '" style="align-self:flex-start">Probar 14 días gratis</a>');
        return;
      }
      if (/conectada=1/.test(location.search)) history.replaceState(null, '', location.pathname);
      if (j.modo !== 'vivo' && P !== 'margin') tarjeta('<div class="aviso">Modo de prueba: ' + (P === 'board' ? 'el reporte se arma pero no se manda por correo.' : 'las guías se arman, pero no se escribe en su tienda ni se le escribe al cliente.') + '</div>');
      conectarTienda();
      if (!j.tienda || !j.tienda.conectada) return;
      ({ margin: margin, board: board, dispatch: dispatch })[P]();
    });
  }
  cargar();
})();
