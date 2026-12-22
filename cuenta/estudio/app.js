(function () {
  'use strict';
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var q = new URLSearchParams(location.search);
  var API_E = (LOCAL ? (q.get('e') || 'http://127.0.0.1:8871') : 'https://innova-labs-estudio.innovazone-cr.workers.dev');
  var API_C = (LOCAL ? (q.get('c') || 'http://localhost:8787') : 'https://innova-labs-cobro.innovazone-cr.workers.dev');
  var sesion = null; try { sesion = localStorage.getItem('closer_sesion'); } catch (e) {}
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cada = function (sel, f, raiz) { [].forEach.call((raiz || document).querySelectorAll(sel), f); };
  var est = null, cat = null, actual = 'studio';
  var NOMBRES = { studio: 'Studio', launcher: 'Launcher', showcase: 'Showcase', retouch: 'Retouch' };
  var UNIDAD = { studio: ['imagen', 'imágenes'], launcher: ['producto', 'productos'], showcase: ['página', 'páginas'], retouch: ['foto', 'fotos'] };
  var uni = function (p, n) { return UNIDAD[p][n === 1 ? 0 : 1]; };

  if (!sesion) { $('sin-sesion').hidden = false; $('ir-cuenta').href = '/cuenta/?volver=' + encodeURIComponent(location.pathname + location.search) + '#nueva'; return; }

  // Toda llamada que genera o cobra lleva una llave idem por clic. Si la red se cae a medio camino se reintenta con la MISMA llave.
  var GENERA = /\/api\/estudio\/(studio|launcher|showcase|retouch|launcher\/publicar|showcase\/publicar)$/;
  function nuevaLlave() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); }
  function api(base, ruta, op) {
    op = op || {};
    if (op.body && GENERA.test(ruta) && !op.body.idem) op.body.idem = nuevaLlave();
    var intento = 0;
    function una() {
      var h = { Authorization: 'Bearer ' + sesion }; if (!op.binario) h['Content-Type'] = 'application/json';
      return fetch(base + ruta, { method: op.body || op.binario ? 'POST' : 'GET', headers: h, body: op.binario || (op.body ? JSON.stringify(op.body) : undefined) })
        .catch(function () { if (intento++ < 2) return new Promise(function (r) { setTimeout(r, 1500 * intento); }).then(una); throw new Error('Sin conexión. Revise su internet e intente de nuevo.'); });
    }
    return una().then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) {
      if (r.status === 401) { try { localStorage.removeItem('closer_sesion'); } catch (e) {} location.href = '/cuenta/'; throw new Error('sesion'); }
      // Solo se espera al mismo clic en curso; un 409 con código es una respuesta y se muestra ya.
      if (r.status === 409 && !d.codigo && op.body && op.body.idem && intento++ < 20) return new Promise(function (ok) { setTimeout(ok, 4000); }).then(function () { return api(base, ruta, op); });
      if (!r.ok) { var e = new Error(d.error || 'Algo falló. Intente de nuevo.'); e.datos = d; e.status = r.status; throw e; }
      return d; }); });
  }
  var plata = function (n, m) { if (m === 'CRC') return '₡' + Math.round(n).toLocaleString('es-CR').replace(/\s|,/g, '.'); var p = Number(n).toFixed(2).split('.'); return 'US$' + Number(p[0]).toLocaleString('en-US') + (p[1] === '00' ? '' : ',' + p[1]); };

  // El mismo lector de precios del servidor: se muestra cómo va a salir ANTES de gastar nada.
  function leerPrecio(x, m) {
    var s = String(x || '').trim(); if (!s) return null;
    s = s.replace(/^(?:₡|¢|\$|us\$|usd|crc)\s*/i, '').replace(/\s*(?:colones|d[oó]lares|usd|crc|₡|¢)$/i, '').replace(/[\s  ]/g, '');
    var n;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) n = Number(s.replace(/\./g, '').replace(',', '.'));
    else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) n = Number(s.replace(/,/g, ''));
    else if (/^\d+([.,]\d{1,2})?$/.test(s)) n = Number(s.replace(',', '.'));
    else return NaN;
    if (!(n > 0) || n > 1e9 || (m === 'CRC' && n < 100)) return NaN;
    return m === 'CRC' ? Math.round(n) : Math.round(n * 100) / 100;
  }
  function pista(input, moneda) {
    var i = $(input); if (!i) return;
    var p = document.createElement('small'); p.className = 'pista'; p.setAttribute('aria-live', 'polite'); i.parentNode.appendChild(p);
    function pintar() { var m = $(moneda).value, n = leerPrecio(i.value, m); p.className = 'pista' + (Number.isNaN(n) ? ' mal' : ''); p.textContent = n === null ? '' : Number.isNaN(n) ? 'No lo entendemos. Escriba ' + (m === 'CRC' ? '12.900' : '19,99') : 'Se verá como ' + plata(n, m); }
    i.addEventListener('input', pintar); $(moneda).addEventListener('change', pintar); i.repintar = pintar;
  }

  // ---------- fotos ----------
  // Bordes lisos (las franjas que traen muchas fotos de proveedor) fuera, antes de publicar.
  function recortarBordes(c) {
    var N = 200, t = document.createElement('canvas'); t.width = N; t.height = N; var g = t.getContext('2d'); g.drawImage(c, 0, 0, N, N);
    var d = g.getImageData(0, 0, N, N).data;
    function lisa(fija, esFila) { var i0 = (esFila ? fija * N : fija) * 4, r = d[i0], gg = d[i0 + 1], b = d[i0 + 2]; for (var k = 0; k < N; k++) { var i = (esFila ? fija * N + k : k * N + fija) * 4; if (Math.abs(d[i] - r) + Math.abs(d[i + 1] - gg) + Math.abs(d[i + 2] - b) > 18) return false; } return true; }
    var a = 0, z = N - 1, l = 0, r = N - 1;
    while (a < N * 0.35 && lisa(a, true)) a++; while (z > N * 0.65 && lisa(z, true)) z--;
    while (l < N * 0.35 && lisa(l, false)) l++; while (r > N * 0.65 && lisa(r, false)) r--;
    if (a + (N - 1 - z) + l + (N - 1 - r) < 4) return c;
    var x = Math.floor(l / N * c.width), y = Math.floor(a / N * c.height), w = Math.ceil((r - l + 1) / N * c.width), h = Math.ceil((z - a + 1) / N * c.height);
    var o = document.createElement('canvas'); o.width = Math.min(w, c.width - x); o.height = Math.min(h, c.height - y); o.getContext('2d').drawImage(c, x, y, o.width, o.height, 0, 0, o.width, o.height); return o;
  }
  function abrir(file) {
    return new Promise(function (ok, mal) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { ok(img); setTimeout(function () { URL.revokeObjectURL(u); }, 0); };
      img.onerror = function () { mal(new Error('No pudimos abrir esa foto. Use JPG o PNG.')); };
      img.src = u;
    });
  }
  function escalar(img, max) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c;
  }
  function comoFoto(c) { return { data: c.toDataURL('image/jpeg', 0.9), w: c.width, h: c.height, c: c }; }
  var fotos = { s: [], l: [], w: [], r: [] };
  function enlazarSubida(id, clave, max, op) {
    op = op || {};
    $(id).onchange = function (e) {
      var fs = [].slice.call(e.target.files || [], 0, max), chicas = 0;
      Promise.all(fs.map(function (f) { return abrir(f).then(function (img) {
        if (clave === 'r') { var full = escalar(img, 4096), x = comoFoto(escalar(full, 1600)); x.full = full; return x; }
        var c = escalar(img, 1600); if (op.recortar) c = recortarBordes(c);
        if (op.minimo && Math.min(c.width, c.height) < op.minimo) { chicas++; return null; }
        return comoFoto(c);
      }); })).then(function (xs) {
        fotos[clave] = xs.filter(Boolean);
        $(clave + '-mini').innerHTML = fotos[clave].map(function (x) { return '<img src="' + x.data + '" alt="">'; }).join('') +
          (chicas ? '<p class="aviso">' + (chicas === 1 ? '1 foto es muy pequeña y no se usa.' : chicas + ' fotos son muy pequeñas y no se usan.') + ' Suba fotos de al menos ' + op.minimo + ' píxeles.</p>' : '');
      }).catch(function (e) { alerta(clave + '-mini', e.message, 'mal'); });
    };
  }

  // ---------- cobro por saldo: Studio, Launcher y Retouch, cuando el estudio lo tiene encendido ----------
  var porSaldo = function (p) { return !!(est && est.uso) && p !== 'showcase'; };
  var vuelve = function () { return porSaldo(actual) ? 'lo cobrado' : 'el crédito'; };
  var cantidadDe = function (p) { return p === 'studio' ? Math.max(1, ($('s-ad').checked ? 1 : 0) + ($('s-info').checked ? 1 : 0)) : 1; };
  var QUE = { studio: ['1 imagen', '2 imágenes'], launcher: ['1 producto, con hasta 2 imágenes'], retouch: ['1 foto'] };
  var pedidoPrecio = 0;
  function boton(url, texto) { return '<a class="btn" href="' + esc(url) + '" style="align-self:flex-start">' + esc(texto) + '</a>'; }
  function pintarPrecio() {
    var p = actual, n = cantidadDe(p), mio = ++pedidoPrecio;
    $('saldo-lbl').textContent = 'Su saldo';
    $('saldo-n').textContent = '…';
    $('saldo-u').textContent = '';
    $('saldo-pie').textContent = 'Se cobra de su billetera antes de crear. Lo que no se entrega vuelve a su saldo.';
    $('paqs').innerHTML = '<p class="cargando" role="status">Consultando el precio…</p>';
    api(API_E, '/api/estudio/cotizar', { body: { producto: p, cantidad: n } }).then(function (q) {
      if (mio !== pedidoPrecio || actual !== p) return;
      $('saldo-n').textContent = q.saldo;
      var h = '<div class="paq" id="precio-caja"><span class="fino">Precio de esta vez, ' + esc(QUE[p][n - 1] || QUE[p][0]) + '</span><b id="precio-n">' + esc(q.precio) + '</b>' +
        (q.creditos_usados ? '<span class="fino">Usa primero ' + q.creditos_usados + (q.creditos_usados === 1 ? ' crédito' : ' créditos') + ' que ya tiene.</span>' : '') + '</div>';
      var pr = est.prueba && est.prueba[p];
      if (!q.alcanza && pr && pr.cantidad != null && pr.quedan === 0) h += '<div class="paq"><b>Terminó su prueba gratis</b><span class="fino">' + esc(avisoTope(p, pr.cantidad)) + '</span>' + boton(q.enlace, 'Activar mi plan') + '</div>';
      else if (!q.alcanza) h += '<div class="paq"><b>Recargue para seguir</b><span class="fino">Su saldo no alcanza para esta vez.</span>' + boton(q.enlace, 'Recargar saldo') + '</div>';
      else if (!q.dentro_del_tope) h += '<div class="paq"><b>Tope de hoy</b><span class="fino">Llegó a su tope de gasto de hoy. Puede subirlo en su billetera.</span>' + boton(est.uso.billetera, 'Abrir mi billetera') + '</div>';
      else h += '<div class="paq"><span class="fino">¿Quiere más saldo?</span><a class="btn sec" href="' + esc(est.uso.billetera) + '" style="align-self:flex-start">Recargar saldo</a></div>';
      $('paqs').innerHTML = h;
    }).catch(function (e) {
      if (mio !== pedidoPrecio || actual !== p) return;
      $('saldo-n').textContent = '—';
      $('paqs').innerHTML = '<p class="aviso mal" role="status">' + esc(e.message) + '</p>';
    });
  }

  // Un trabajo que tarda sigue solo en el servidor: aquí solo se pregunta. Jamás se vuelve a pedir.
  var ESPERA = LOCAL && q.get('espera') ? Number(q.get('espera')) : 5000;
  function seguir(caja, r, veces) {
    if (!r || !r.pendiente) return Promise.resolve(r);
    veces = veces || 0;
    var id = r.trabajo;
    if (veces >= 60) {
      $(caja).innerHTML = '<p class="aviso" role="status">⏳ ' + esc(r.aviso) + '</p><button class="btn sec">Ver cómo va</button>';
      return new Promise(function (ok, mal) { $(caja).querySelector('button').onclick = function () { seguir(caja, r, 59).then(ok, mal); }; });
    }
    if (!veces) { $(caja).innerHTML = '<p class="cargando" role="status">' + esc(r.aviso) + '</p>'; refrescar().catch(function () {}); }
    return esperar(ESPERA).then(function () { return api(API_E, '/api/estudio/trabajo?id=' + encodeURIComponent(id)); })
      .catch(function (e) { if (e.status && e.status !== 409) throw e; return r; })
      .then(function (x) { return seguir(caja, x, veces + 1); });
  }

  // ---------- saldo y paquetes ----------
  function pintarSaldo() {
    var m = est.tienda.moneda;
    $('saldo-lbl').textContent = 'Saldo de ' + NOMBRES[actual];
    $('saldo-n').textContent = est.saldos[actual];
    $('saldo-u').textContent = uni(actual, est.saldos[actual]);
    pintarPrueba();
    $('saldo-motor').textContent = est.motor === 'simulado' ? 'Modo de prueba: no se genera con IA real.' : '';
    $('aviso-ia').innerHTML = est.ia_caida ? '<p class="aviso">⏳ El servicio de imágenes está detenido en este momento. No se le cobra nada. Vuelva en unos minutos.</p>' : '';
    $('r-pie').textContent = 'El fondo de estudio sirve en retratos de cerca, de la cintura para arriba. Si no podemos asegurar la cara, le devolvemos ' + (porSaldo('retouch') ? 'lo cobrado. En cuentas sin recargas' : 'el crédito. En cuentas sin compra') + ', una sola devolución.';
    if (porSaldo(actual)) return pintarPrecio();
    pedidoPrecio++;
    $('saldo-pie').textContent = 'Pago único con tarjeta por ONVO. No es mensualidad. Los créditos no vencen.';
    var p = cat && cat.productos.filter(function (x) { return x.clave === actual; })[0];
    $('paqs').innerHTML = !p ? '' : p.paquetes.map(function (k) {
      var precio = m === 'CRC' ? plata(k.crc, 'CRC') : plata(k.usd, 'USD'), cadaUna = m === 'CRC' ? plata(k.crc_unidad, 'CRC') : plata(k.usd_unidad, 'USD');
      return '<div class="paq"><b>' + k.creditos + ' ' + uni(actual, k.creditos) + '</b><span>' + precio + '</span><span class="fino">' + cadaUna + ' cada ' + (actual === 'launcher' ? 'uno' : 'una') + '</span><button class="btn sec" data-comprar="' + k.creditos + '">Comprar</button></div>';
    }).join('');
    cada('[data-comprar]', function (b) {
      b.onclick = function () {
        b.disabled = true;
        api(API_C, '/api/creditos/comprar', { body: { producto: actual, creditos: Number(b.dataset.comprar), moneda: m, volver: location.origin + location.pathname + '?p=' + actual + (LOCAL ? '&e=' + encodeURIComponent(API_E) + '&c=' + encodeURIComponent(API_C) : '') } })
          .then(function (r) { location.href = r.url; })
          .catch(function (e) { b.disabled = false; alerta('aviso-compra', e.message, 'mal'); });
      };
    });
  }
  // ---------- prueba gratis sin tarjeta (4-dic): Studio 2 imágenes, Showcase 1 página ----------
  var UNI_PRUEBA = { studio: ['imagen', 'imágenes'], showcase: ['página', 'páginas'], retouch: ['foto', 'fotos'], launcher: ['producto', 'productos'] };
  function avisoTope(p, cant) {
    var u = UNI_PRUEBA[p] || ['', ''], suyo = cant === 1 ? 'su ' + u[0] + ' gratis' : 'sus ' + cant + ' ' + u[1] + ' gratis';
    return 'Ya usó ' + suyo + ' de ' + (NOMBRES[p] || p) + '. Para seguir, ' + (porSaldo(p) ? 'recargue su saldo' : 'compre un paquete') + ' o active su plan.';
  }
  function pintarPrueba() {
    var c = $('prueba-gratis'), x = est && est.prueba && est.prueba[actual];
    if (!c) return;
    if (!x) { c.innerHTML = ''; return; }
    var u = UNI_PRUEBA[actual] || ['', ''];
    if (x.cantidad == null) {
      c.innerHTML = x.motivo === 'sin_verificar' ? '<p class="aviso">Entre con el código que le llega a su correo para recibir su prueba gratis, sin tarjeta.</p>'
        : x.motivo === 'cupo_dia' ? '<p class="aviso">Las pruebas gratis de hoy se agotaron. Vuelven mañana, o recargue su saldo y siga ya.</p>'
        : x.motivo === 'correo_repetido' ? '<p class="aviso">Ese correo ya usó su prueba gratis. Para seguir, recargue su saldo o active su plan.</p>' : '';
      return;
    }
    if (x.quedan > 0) { c.innerHTML = '<p class="aviso ok">Prueba gratis, sin tarjeta: le ' + (x.quedan === 1 ? 'queda ' : 'quedan ') + x.quedan + ' de ' + x.cantidad + ' ' + (x.cantidad === 1 ? u[0] : u[1]) + '.</p>'; return; }
    c.innerHTML = '<p class="aviso">' + esc(avisoTope(actual, x.cantidad)) + '</p>' + boton(est.uso ? est.uso.billetera : '#saldo-caja', 'Activar mi plan');
  }
  function alerta(id, texto, tipo) { $(id).innerHTML = texto ? '<p class="aviso ' + (tipo || '') + '" role="status">' + esc(texto) + '</p>' : ''; }
  function sinSaldo(id) { alerta(id, 'No le quedan ' + UNIDAD[actual][1] + '. Compre un paquete arriba y siga.', 'mal'); $('saldo-caja').scrollIntoView({ behavior: 'smooth' }); }
  function trabajando(id, texto) { $(id).innerHTML = '<p class="cargando" role="status">' + esc(texto) + '</p>'; }
  function fallo(id, e) {
    if (e.datos && e.datos.prueba_agotada) { alerta(id, e.datos.aviso || e.message, 'mal'); $(id).insertAdjacentHTML('beforeend', boton(e.datos.enlace_plan || '#saldo-caja', e.datos.boton || 'Activar mi plan')); return; }
    if (e.datos && e.datos.error === 'sin_saldo') return sinSaldo(id);
    alerta(id, e.message, 'mal');
    if (e.datos && e.datos.enlace) $(id).insertAdjacentHTML('beforeend', boton(e.datos.enlace, e.datos.motivo === 'saldo' ? 'Recargar saldo' : 'Abrir mi billetera'));
  }
  var primera = true;
  function refrescar() {
    return api(API_E, '/api/estudio/estado').then(function (d) {
      if (!est) { ['s-moneda', 'l-moneda', 'w-moneda'].forEach(function (k) { $(k).value = d.tienda.moneda; }); if (d.shopify && (d.shopify.moneda === 'CRC' || d.shopify.moneda === 'USD')) $('l-moneda').value = d.shopify.moneda; }
      est = d;
      // Con el regalo de 1 crédito, el primer intento tiene que funcionar sin tocar nada.
      if (primera) { primera = false; if (!d.uso && d.saldos.studio < 2) $('s-info').checked = false; pintarSupuestos(); api(API_E, '/api/estudio/ranking', { body: {} }).then(function (r) { pintarRanking(r.ranking); }).catch(function () {}); }
      pintarSaldo(); pintarShop(); pintarPaginas(); pintarHistorial();
    });
  }
  function elegir(p) {
    actual = p;
    cada('.tab', function (t) { t.setAttribute('aria-selected', t.dataset.p === p ? 'true' : 'false'); });
    cada('[data-panel]', function (s) { s.hidden = s.dataset.panel !== p; });
    if (est) { pintarSaldo(); pintarHistorial(); }
    try { var n = new URLSearchParams(location.search); n.set('p', p); n.delete('compra'); n.delete('shopify'); history.replaceState(null, '', location.pathname + '?' + n.toString()); } catch (e) {}
  }

  var desc = function (u) { return u.indexOf('data:') === 0 ? u : u + (u.indexOf('?') < 0 ? '?d=1' : '&d=1'); };
  function figura(url, pie, nombre) { return '<figure><img src="' + esc(url) + '" alt="' + esc(pie) + '" loading="lazy"><a class="btn sec" href="' + esc(desc(url)) + '" download="' + esc(nombre || pie) + '.jpg">⬇️ Descargar ' + esc(pie) + '</a></figure>'; }
  function aJpeg(c) { var q = 0.92, d = c.toDataURL('image/jpeg', q); while (d.length > 7600000 && q > 0.6) { q -= 0.08; d = c.toDataURL('image/jpeg', q); } return d; }
  function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function conReintento(f, n) { return f().catch(function (e) { if (n <= 0 || (e.status && e.status < 500)) throw e; return esperar(1500).then(function () { return conReintento(f, n - 1); }); }); }

  // ---------- Studio ----------
  var logo = null;
  var PIEZA = { anuncio: 'anuncio', infografia: 'infografía' };
  // Compone y guarda UNA pieza. Si no se puede guardar, se muestra igual y se ofrece reintentar: la otra no se pierde.
  function armarPieza(hueco, trabajo, pieza, base, datos, caja, conLogo) {
    var hacer = pieza === 'anuncio' ? Piezas.anuncio(base, datos, caja, conLogo) : Piezas.infografia(base, datos, conLogo);
    return hacer.then(function (c) {
      var data = aJpeg(c);
      function guardar() {
        return conReintento(function () { return api(API_E, '/api/estudio/final', { body: { trabajo: trabajo, pieza: pieza, imagen: data } }); }, 2)
          .then(function (r) { hueco.outerHTML = figura(r.url, PIEZA[pieza]); })
          .catch(function (e) {
            hueco.innerHTML = '<img src="' + data + '" alt="' + PIEZA[pieza] + '"><a class="btn sec" href="' + data + '" download="' + pieza + '.jpg">⬇️ Descargar ' + PIEZA[pieza] + '</a><p class="aviso mal">No se pudo guardar en el historial: ' + esc(e.message) + '</p><button class="btn">Guardar de nuevo</button>';
            hueco.querySelector('button').onclick = function () { this.disabled = true; guardar().then(refrescar); };
          });
      }
      return guardar();
    }).catch(function (e) { hueco.innerHTML = '<p class="aviso mal">No pudimos armar la ' + PIEZA[pieza] + ': ' + esc(e.message) + ' Quedó en su historial para terminarla.</p>'; });
  }
  // Imagen ya terminada: el logo real se pone encima y se guarda. Si algo falla, queda la imagen sin logo y se dice.
  function conMiLogo(hueco, trabajo, pieza, url) {
    return Extras.ponerLogo(url, logo, pieza).then(function (c) { var data = aJpeg(c); return conReintento(function () { return api(API_E, '/api/estudio/final', { body: { trabajo: trabajo, pieza: pieza, imagen: data } }); }, 2); })
      .then(function (r) { hueco.outerHTML = figura(r.url, PIEZA[pieza]); })
      .catch(function (e) { hueco.innerHTML = figura(url, PIEZA[pieza]) + '<p class="aviso mal">No pudimos poner su logo: ' + esc(e.message) + '</p><button class="btn sec">Poner el logo de nuevo</button>'; hueco.querySelector('button').onclick = function () { this.disabled = true; conMiLogo(hueco, trabajo, pieza, url).then(refrescar); }; });
  }
  // ---------- medidas por plataforma: salen de la imagen ya hecha, sin gastar otra ----------
  function plataformas(caja, urls) {
    var ps = Extras.PLATAFORMAS.filter(function (f) { return urls[f.de]; }), d = document.createElement('div'); if (!ps.length || !caja) return;
    d.className = 'plats'; d.innerHTML = '<p class="leyenda">📲 Descárguela a la medida de cada plataforma, sin costo</p><div class="platg">' + ps.map(function (f, i) { return '<button type="button" class="plat" data-i="' + i + '"><i style="aspect-ratio:' + f.w + '/' + f.h + '"></i><b>' + f.n + '</b><small>' + f.d + '</small></button>'; }).join('') + '</div><p class="aviso mal" hidden></p>';
    caja.appendChild(d);
    cada('.plat', function (b) { b.onclick = function () {
      var f = ps[b.dataset.i], mal = d.querySelector('.aviso'); b.disabled = true; mal.hidden = true;
      Extras.adaptar(urls[f.de], f).then(function (c) { return new Promise(function (ok, no) { c.toBlob(function (x) { x ? ok(x) : no(new Error('No se pudo armar.')); }, 'image/jpeg', 0.92); }); })
        .then(function (x) { var a = document.createElement('a'), u = URL.createObjectURL(x); a.href = u; a.download = f.k + '-' + f.w + 'x' + f.h + '.jpg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); })
        .catch(function (e) { mal.textContent = e.message + ' Toque otra vez.'; mal.hidden = false; }).then(function () { b.disabled = false; });
    }; }, d);
  }
  function urlsDe(caja) { var o = {}; ['anuncio', 'infografia'].forEach(function (p) { var i = $(caja).querySelector('img[alt="' + PIEZA[p] + '"]'); if (i) o[p] = i.src; }); return o; }
  function copiable(titulo, texto) { return texto ? '<div class="ficha"><b>' + esc(titulo) + '</b><p class="pre">' + esc(texto) + '</p><button class="btn sec" data-copiar="' + esc(texto) + '">📋 Copiar</button></div>' : ''; }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-copiar]'); if (!b) return; (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.copiar) : Promise.reject()).then(function () { b.textContent = '✅ Copiado'; }, function () { b.textContent = 'Mantenga presionado el texto para copiar'; }); });

  $('s-logo').onchange = function (e) { var f = e.target.files[0]; if (!f) { logo = null; return; } abrir(f).then(function (img) { var k = Math.min(1, 600 / img.naturalWidth), c = document.createElement('canvas'); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); logo = c.toDataURL('image/png'); $('s-logo-nota').textContent = '✅ Su logo sale en la esquina de arriba a la izquierda.'; try { localStorage.setItem('estudio_logo', logo); } catch (x) {} }); };
  try { logo = localStorage.getItem('estudio_logo'); } catch (e) {}
  if (logo) $('s-logo-nota').innerHTML = 'Usando el logo que subió antes. <a href="#" id="s-sin-logo">Quitarlo</a>';
  if ($('s-sin-logo')) $('s-sin-logo').onclick = function (e) { e.preventDefault(); logo = null; try { localStorage.removeItem('estudio_logo'); } catch (x) {} $('s-logo-nota').textContent = 'Sin logo va el nombre de su tienda.'; };

  // ---------- lo que la tienda ofrece: se marca una vez y queda recordado en este navegador ----------
  function ofrece() { return [].map.call(document.querySelectorAll('#s-ofrece input:checked'), function (x) { return x.value; }); }
  try { var guardado = JSON.parse(localStorage.getItem('estudio_ofrece') || '[]'); cada('#s-ofrece input', function (x) { x.checked = guardado.indexOf(x.value) >= 0; }); } catch (e) {}
  $('s-ofrece').addEventListener('change', function () { try { localStorage.setItem('estudio_ofrece', JSON.stringify(ofrece())); } catch (e) {} });

  // ---------- costo, margen y precio sugerido ----------
  function pintarMargen() {
    $('v-presu').placeholder = $('s-moneda').value === 'CRC' ? '₡1.000' : 'US$2';
    var m = $('s-moneda').value, costo = leerPrecio($('s-costo').value, m), precio = leerPrecio($('s-precio').value, m), x = Extras.margen(costo, precio, m), caja = $('s-margen');
    if (!x) { caja.innerHTML = Number.isNaN(costo) ? '<span class="pierde">No entendemos el costo. Escríbalo como ' + (m === 'CRC' ? '4.500' : '9,50') + '.</span>' : ''; return; }
    var escrito = precio > 0;
    caja.innerHTML = '<span>' + (escrito ? 'Con ' + plata(x.precio, m) + ' ' : 'Le sugerimos <b>' + plata(x.sugerido, m) + '</b>. ') +
      (x.queda >= 0 ? (escrito ? 'le quedan' : 'Le quedan') + ' cerca de <b>' + plata(x.queda, m) + '</b> por venta, ' + x.pct + ' %.' : '<b class="pierde">pierde cerca de ' + plata(-x.queda, m) + ' por venta.</b>') +
      '<br><small class="fino">Ya resta su costo y unos ' + plata(x.gastos, m) + ' de anuncio, envío y devoluciones. Mínimo recomendado: ' + plata(x.minimo, m) + '. Su costo nunca sale en la imagen.</small></span>' +
      (escrito && precio >= x.minimo ? '' : '<button class="btn sec" type="button" id="s-usar">Usar ' + plata(x.sugerido, m) + '</button>');
    if ($('s-usar')) $('s-usar').onclick = function () { $('s-precio').value = m === 'CRC' ? plata(x.sugerido, m).slice(1) : String(x.sugerido.toFixed(2)).replace('.', ','); $('s-precio').repintar(); pintarMargen(); };
  }
  ['s-costo', 's-precio'].forEach(function (k) { $(k).addEventListener('input', pintarMargen); }); $('s-moneda').addEventListener('change', pintarMargen);
  $('s-color').addEventListener('input', function () { $('s-usa-color').checked = true; });

  // ---------- nota, ventas y ranking ----------
  var rango = function (r, f) { return r.min === r.max ? f(r.min) : 'de ' + f(r.min) + ' a ' + f(r.max); }, conSigno = function (m) { return function (n) { return (n < 0 ? '−' : '') + plata(Math.abs(n), m); }; };
  function pintarRanking(l) {
    $('v-rank').innerHTML = !l || !l.length ? '' : '<p class="leyenda">Ranking de sus productos</p><ol class="rk">' + l.map(function (x, i) { return '<li><span class="p">' + (i + 1) + '</span><span><b>' + esc(x.nombre) + '</b><br><small class="fino">' + plata(x.precio, x.moneda) + ' · ' + rango(x.ventas, String) + ' ventas al mes con ' + plata(x.presupuesto, x.moneda) + ' por día</small></span><span class="n">' + x.nota + '</span><button type="button" data-quitar="' + esc(x.id) + '" aria-label="Quitar ' + esc(x.nombre) + '">✕</button></li>'; }).join('') + '</ol>';
    $('v-rank').querySelectorAll('[data-quitar]').forEach(function (b) { b.onclick = function () { b.disabled = true; api(API_E, '/api/estudio/ranking', { body: { quitar: b.dataset.quitar } }).then(function (r) { pintarRanking(r.ranking); }).catch(function (e) { fallo('v-out', e); b.disabled = false; }); }; });
  }
  $('v-ir').onclick = function () {
    var b = this, m = $('s-moneda').value; if (!$('s-nombre').value.trim() || !(leerPrecio($('s-precio').value, m) > 0)) return alerta('v-out', 'Escriba arriba el nombre y el precio de venta de su producto.', 'mal');
    b.disabled = true; trabajando('v-out', 'Evaluando su producto…');
    api(API_E, '/api/estudio/evaluar', { body: { nombre: $('s-nombre').value, precio: $('s-precio').value, costo: $('s-costo').value, presupuesto: $('v-presu').value, moneda: m, detalle: $('s-benef').value, fotos: fotos.s.slice(0, 1).map(function (x) { return x.data; }) } })
      .then(function (r) {
        var p = r.producto, f = conSigno(p.moneda);
        $('v-out').innerHTML = '<div class="nota"><div class="r" style="--n:' + p.nota + '" role="img" aria-label="Nota ' + p.nota + ' de 100">' + p.nota + '</div><div class="d"><p class="grande">' + rango(p.ventas, String) + ' ventas al mes</p><p>Con ' + plata(p.presupuesto, p.moneda) + ' por día en anuncios.' + (p.ganancia ? ' Ganancia estimada: <b' + (p.ganancia.max < 0 ? ' class="pierde"' : '') + '>' + rango(p.ganancia, f) + '</b> al mes, ya pagados los anuncios.' : ' Escriba su costo para ver la ganancia.') + '</p><p class="fino">' + (r.puesto ? 'Puesto ' + r.puesto + ' de ' + r.de + ' entre sus productos.' : '') + '</p></div></div>' +
          (p.motivos.length ? '<ul style="margin:12px 0 0;padding-left:18px">' + p.motivos.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (p.mejora ? '<p style="margin-top:10px">💡 ' + esc(p.mejora) + '</p>' : '') +
          '<p class="fino" style="margin-top:10px">Es un estimado con costos promedio de anuncios. No es una promesa: sus ventas dependen también de su anuncio y de qué tan rápido conteste.</p>';
        pintarRanking(r.ranking);
      }).catch(function (e) { fallo('v-out', e); }).then(function () { b.disabled = false; });
  };

  $('s-ir').onclick = function () {
    var b = this;
    if (!fotos.s.length) return alerta('s-out', 'Suba por lo menos una foto del producto.', 'mal');
    var piezas = []; if ($('s-ad').checked) piezas.push('anuncio'); if ($('s-info').checked) piezas.push('infografia');
    if (!piezas.length) return alerta('s-out', 'Marque el anuncio, la infografía o las dos.', 'mal');
    var m = $('s-moneda').value;
    if (Number.isNaN(leerPrecio($('s-precio').value, m)) || Number.isNaN(leerPrecio($('s-antes').value, m))) return alerta('s-out', 'Revise el precio: no lo entendemos. Escríbalo como ' + (m === 'CRC' ? '12.900' : '19,99') + '.', 'mal');
    if (!porSaldo('studio') && est.saldos.studio < 1) return sinSaldo('s-out');
    if (!porSaldo('studio') && est.saldos.studio < piezas.length) return alerta('s-out', 'Le queda 1 imagen. Deje marcada solo una de las dos, o compre un paquete arriba.', 'mal');
    b.disabled = true; trabajando('s-out', 'Creando sus imágenes y revisando que el producto salga idéntico. Tarda cerca de un minuto…');
    api(API_E, '/api/estudio/studio', { body: { fotos: fotos.s.map(function (x) { return x.data; }), nombre: $('s-nombre').value, marca: $('s-marca').value, precio: $('s-precio').value, antes: $('s-antes').value, moneda: m, beneficios: $('s-benef').value, ficha: $('s-ficha').value, confianza: ofrece().concat($('s-conf').value).filter(Boolean).join('; '), regalia: $('s-regalia').value, cta: $('s-cta').value, titular: $('s-titular').value, estilo: (document.querySelector('[name=s-estilo]:checked') || {}).value, color: $('s-usa-color').checked ? $('s-color').value : undefined, con_logo: !!logo, piezas: piezas } })
      .then(function (r) { return seguir('s-out', r); })
      .then(function (r) {
        var ps = Object.keys(r.bases);
        $('s-out').innerHTML = (r.aviso ? '<p class="aviso">' + esc(r.aviso) + '</p>' : '') + (r.devueltos ? '<p class="aviso">Una imagen no salió fiel al producto y le devolvimos ese crédito.</p>' : '') +
          '<div class="res">' + ps.map(function (p) { return '<figure data-hueco="' + p + '"><p class="cargando">' + (r.terminadas ? 'Cargando…' : 'Escribiendo el texto encima…') + '</p></figure>'; }).join('') + '</div>' +
          (r.anuncio ? copiable('Texto para su anuncio de Facebook e Instagram', [r.anuncio.titulo, r.anuncio.texto].filter(Boolean).join('\n\n')) : '');
        if (r.terminadas && logo && r.datos && r.datos.conLogo) return Promise.all(ps.map(function (p) { return conMiLogo($('s-out').querySelector('[data-hueco="' + p + '"]'), r.trabajo, p, r.bases[p]); })).then(function () { plataformas($('s-out'), urlsDe('s-out')); return refrescar(); });
        if (r.terminadas) { ps.forEach(function (p) { $('s-out').querySelector('[data-hueco="' + p + '"]').outerHTML = figura(r.bases[p], PIEZA[p]); }); plataformas($('s-out'), r.bases); return refrescar(); }
        return Promise.all(ps.map(function (p) { return armarPieza($('s-out').querySelector('[data-hueco="' + p + '"]'), r.trabajo, p, r.bases[p], r.datos, r.cajas && r.cajas[p], logo); })).then(refrescar);
      }).catch(function (e) { fallo('s-out', e); return refrescar(); }).then(function () { b.disabled = false; });
  };

  // ---------- video: se revisa cuadro por cuadro antes de usarlo ----------
  function cuadrosDe(url) {
    return new Promise(function (ok, mal) {
      var v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto';
      var reloj = setTimeout(function () { mal(new Error('No pudimos abrir el video. Use un MP4 normal.')); }, 60000);
      v.onerror = function () { clearTimeout(reloj); mal(new Error('No pudimos abrir el video. Use un MP4 normal.')); };
      v.onloadedmetadata = function () {
        var dur = v.duration; if (!(dur > 0) || dur > 120) { clearTimeout(reloj); return mal(new Error('El video tiene que durar menos de 2 minutos.')); }
        var n = Math.min(24, Math.max(6, Math.ceil(dur * 1.2))), out = [], i = 0;
        var c = document.createElement('canvas'), k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
        v.onseeked = function () { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); out.push(c.toDataURL('image/jpeg', 0.8)); if (++i >= n) { clearTimeout(reloj); ok(out); } else v.currentTime = Math.min(dur - 0.05, dur * i / (n - 1)); };
        v.currentTime = 0.05;
      };
      v.src = url;
    });
  }
  function revisarVideo(caja, producto, trabajo, url) {
    trabajando(caja, 'Revisando el video cuadro por cuadro…');
    return cuadrosDe(url).then(function (cs) { return api(API_E, '/api/estudio/video/revisar', { body: { trabajo: trabajo, producto: producto, cuadros: cs } }); })
      .then(function (r) {
        $(caja).innerHTML = r.aprobado ? '<p class="aviso ok">🎬 ' + esc(r.mensaje) + '</p><video src="' + esc(r.url) + '" controls playsinline muted></video><a class="btn sec" href="' + esc(desc(r.url)) + '">⬇️ Descargar video</a>' : '<p class="aviso mal">' + esc(r.mensaje) + '</p>';
        return r.aprobado;
      }).catch(function (e) { alerta(caja, e.message, 'mal'); return false; });
  }
  function subirVideo(caja, producto, trabajo, file) {
    if (file.size > 18e6) { alerta(caja, 'El video pesa más de 18 MB. Súbalo más corto.', 'mal'); return Promise.resolve(false); }
    trabajando(caja, 'Subiendo el video…');
    return api(API_E, '/api/estudio/video?p=' + producto + '&trabajo=' + encodeURIComponent(trabajo), { binario: file })
      .then(function (r) { return revisarVideo(caja, producto, trabajo, r.url); }).catch(function (e) { alerta(caja, e.message, 'mal'); return false; });
  }

  // ---------- Launcher ----------
  function pintarShop() {
    var s = est.shopify;
    if (s) {
      $('l-shop').innerHTML = '<p class="aviso ok">🟢 Conectado a ' + esc(s.nombre) + ' · ' + esc(s.dominio) + '. Los productos entran como borrador. <a href="#" id="l-quitar">Desconectar</a></p>';
      $('l-quitar').onclick = function (ev) { ev.preventDefault(); api(API_E, '/api/estudio/shopify/quitar', { body: {} }).then(refrescar); };
      return;
    }
    if ($('l-shop').querySelector('details')) return;
    $('l-shop').innerHTML = '<p class="aviso ok">📄 No necesita conectar nada: le damos un archivo que su Shopify importa en Productos, Importar. Entra como borrador, con precio, costo, SKU e inventario.</p>' +
      (est.shopify_boton ? '<div class="fila"><label>O conecte su tienda<input id="l-dom" placeholder="mitienda.myshopify.com"></label><button class="btn sec" id="l-oauth">Conectar con Shopify</button></div>' : '') +
      '<details><summary>Ya tengo un token de una app creada antes de 2026</summary><div class="fila" style="margin-top:10px"><label>Dirección de Shopify<input id="l-dom2" placeholder="mitienda.myshopify.com"></label><label>Token de Admin API<input id="l-tok" type="password" autocomplete="off" placeholder="shpat_…"></label></div><button class="btn sec" id="l-con">Conectar</button></details><div id="l-con-out"></div>';
    if ($('l-oauth')) $('l-oauth').onclick = function () { var c = this; c.disabled = true; api(API_E, '/api/estudio/shopify/instalar', { body: { dominio: $('l-dom').value } }).then(function (r) { location.href = r.url; }).catch(function (e) { c.disabled = false; alerta('l-con-out', e.message, 'mal'); }); };
    $('l-con').onclick = function () { var c = this; c.disabled = true; api(API_E, '/api/estudio/shopify', { body: { dominio: $('l-dom2').value, token: $('l-tok').value } }).then(refrescar).catch(function (e) { alerta('l-con-out', e.message, 'mal'); }).then(function () { c.disabled = false; }); };
  }
  var SUP = [['anuncio', 'Anuncio por venta'], ['envio', 'Envío que usted paga'], ['devolucionPct', 'Devoluciones, de cada 100'], ['costoDevolucion', 'Costo de una devolución'], ['ganancia', 'Ganancia mínima']];
  function pintarSupuestos() {
    if (!est) return;
    var d = est.supuestos[$('l-moneda').value];
    $('l-sup').innerHTML = SUP.map(function (x) { return '<label>' + x[1] + '<input data-sup="' + x[0] + '" inputmode="decimal" value="' + d[x[0]] + '"></label>'; }).join('');
  }
  $('l-moneda').addEventListener('change', pintarSupuestos);

  $('l-ir').onclick = function () {
    var b = this;
    if (!$('l-url').value.trim() && !fotos.l.length) return alerta('l-out', 'Pegue el enlace del proveedor o suba fotos.', 'mal');
    var m = $('l-moneda').value;
    if (['l-costo', 'l-precio', 'l-antes'].some(function (k) { return Number.isNaN(leerPrecio($(k).value, m)); })) return alerta('l-out', 'Revise los montos: hay uno que no entendemos.', 'mal');
    if (!leerPrecio($('l-costo').value, m) && !leerPrecio($('l-precio').value, m)) return alerta('l-out', 'Escriba su costo para sugerirle precio, o el precio de venta.', 'mal');
    if (!porSaldo('launcher') && est.saldos.launcher < 1) return sinSaldo('l-out');
    var sup = {}; cada('[data-sup]', function (i) { sup[i.dataset.sup] = i.value; });
    b.disabled = true; trabajando('l-out', 'Leyendo el proveedor, revisando fotos, escribiendo la ficha y creando el anuncio. Tarda cerca de un minuto…');
    api(API_E, '/api/estudio/launcher', { body: { url: $('l-url').value.trim() || undefined, enlaces: $('l-mas').value, fotos: fotos.l.map(function (x) { return x.data; }), nombre: $('l-nombre').value, costo: $('l-costo').value, precio: $('l-precio').value, antes: $('l-antes').value, cantidad: $('l-cant').value, confianza: $('l-conf').value, descripcion: $('l-desc').value, moneda: m, supuestos: sup } })
      .then(function (r) { return seguir('l-out', r); })
      .then(function (r) { editorProducto('l-out', r); return refrescar(); })
      .catch(function (e) { fallo('l-out', e); if (e.datos && e.datos.pedir_fotos) $('l-fotos').parentNode.scrollIntoView({ behavior: 'smooth' }); })
      .then(function () { b.disabled = false; });
  };

  // La tienda ve todo y lo cambia ANTES de subir.
  function editorProducto(caja, r) {
    var f = r.ficha, m = f.moneda, s = r.sugerido;
    var num = function (n) { return n ? plata(n, m).replace(/^(₡|US\$)/, '') : ''; };
    $(caja).innerHTML = (r.aviso ? '<p class="aviso">' + esc(r.aviso) + '</p>' : '') +
      (r.enShopify ? '<p class="aviso">Esta ficha ya está en su Shopify. Lo que cambie aquí <b>no se actualiza allá</b>: le decimos qué cambiar a mano y le preparamos el archivo.</p>' : '') +
      '<h3>' + (r.enShopify ? 'Corrija su producto' : 'Revise antes de subir') + '</h3><div class="res">' + (r.terminadas
        ? Object.keys(r.bases).map(function (p) { return figura(r.bases[p], PIEZA[p]); }).join('') + '</div><p class="fino">Estas imágenes ya traen el precio escrito. Si cambia el precio, no las ponemos en la ficha.</p>'
        : '<figure id="e-ad"><p class="cargando">Armando el anuncio…</p></figure></div>') +
      '<label>Título<input id="e-titulo" value="' + esc(f.titulo) + '" maxlength="90"></label>' +
      '<div class="fila"><label>Precio de venta<input id="e-precio" inputmode="decimal" value="' + esc(num(f.precio)) + '"></label><label>Precio antes, solo si es real<input id="e-antes" inputmode="decimal" value="' + esc(num(f.antes)) + '"></label><label>Su costo<input id="e-costo" inputmode="decimal" value="' + esc(num(f.costo)) + '"></label></div>' +
      (s ? '<p class="fino">💡 Sugerido: ' + plata(s.precio, m) + '. Mínimo para no perder: ' + plata(s.minimo, m) + '. Vender una unidad le cuesta cerca de ' + plata(s.gastos, m) + ' además del producto.</p>' : '') +
      '<div class="fila"><label>SKU<input id="e-sku" value="' + esc(f.sku || '') + '"></label><label>Cantidad en inventario<input id="e-cant" inputmode="numeric" value="' + esc(f.cantidad == null ? '' : f.cantidad) + '"></label><label>Moneda<select id="e-moneda" disabled><option>' + m + '</option></select></label></div>' +
      (r.fotos.length ? '<p><b>Fotos de la ficha</b> <span class="fino">El anuncio va de primero.</span></p><div class="mini elegir">' + r.fotos.map(function (u) { return '<label><img src="' + esc(u) + '" alt=""><input type="checkbox" data-foto="' + esc(u) + '" checked></label>'; }).join('') + '</div>' : '') +
      '<p><b>Descripción</b> <span class="fino">Toque el texto para corregirlo.</span></p><div class="ficha desc" id="e-html" contenteditable="true">' + f.html + '</div>' +
      '<p><b>Video del producto</b></p><div id="e-video"></div><label class="subir">O suba un video MP4 suyo<input id="e-vfile" type="file" accept="video/mp4"></label>' +
      '<div class="fila acciones">' + (est.shopify ? '<button class="btn" id="e-subir">' + (r.enShopify ? '🔎 Comparar con mi Shopify' : '🛍️ Subir a mi Shopify') + '</button><button class="btn sec" id="e-csv">📄 Solo el archivo</button>' : '<button class="btn" id="e-csv">📄 Preparar el archivo para Shopify</button>') + '</div><div id="e-out"></div>';
    pista('e-precio', 'e-moneda'); pista('e-antes', 'e-moneda'); pista('e-costo', 'e-moneda');
    $('e-precio').repintar();
    var lienzoAd = null;
    function datosAhora() {
      var p = leerPrecio($('e-precio').value, m), a = leerPrecio($('e-antes').value, m), d = Object.assign({}, r.datos);
      d.nombre = $('e-titulo').value || d.nombre; d.precio = p > 0 ? plata(p, m) : null; var off = p > 0 && a > p ? Math.floor((1 - p / a) * 100 + 1e-9) : 0; d.antes = off > 0 && off <= 65 ? plata(a, m) : null; d.off = d.antes && off >= 5 ? off : 0; return d;
    }
    function armar() { if (r.terminadas) return Promise.resolve(); return Piezas.anuncio(r.bases.anuncio, datosAhora(), r.cajas && r.cajas.anuncio, logo).then(function (c) { lienzoAd = aJpeg(c); $('e-ad').innerHTML = '<img src="' + lienzoAd + '" alt="Anuncio"><a class="btn sec" href="' + lienzoAd + '" download="anuncio.jpg">⬇️ Descargar anuncio</a>'; }).catch(function (e) { alerta('e-ad', e.message, 'mal'); }); }
    armar(); ['e-titulo', 'e-precio', 'e-antes'].forEach(function (k) { $(k).addEventListener('change', armar); });
    if (r.video_crudo) revisarVideo('e-video', 'launcher', r.trabajo, r.video_crudo); else $('e-video').innerHTML = '<p class="fino">El proveedor no trae video en ese enlace.</p>';
    $('e-vfile').onchange = function (e) { if (e.target.files[0]) subirVideo('e-video', 'launcher', r.trabajo, e.target.files[0]); };
    function publicar(destino, extra) {
      var botones = [$('e-subir'), $('e-csv')].filter(Boolean); botones.forEach(function (b) { b.disabled = true; }); trabajando('e-out', destino === 'csv' ? 'Preparando el archivo…' : r.enShopify ? 'Comparando con su Shopify…' : 'Subiendo a Shopify…');
      var elegidas = []; cada('[data-foto]', function (i) { if (i.checked) elegidas.push(i.dataset.foto); }, $(caja));
      var edicion = Object.assign({ titulo: $('e-titulo').value, precio: $('e-precio').value, antes: $('e-antes').value, costo: $('e-costo').value, sku: $('e-sku').value, cantidad: $('e-cant').value, html: $('e-html').innerHTML, fotos: elegidas }, extra && extra.edicion);
      return armar().then(function () { return api(API_E, '/api/estudio/launcher/publicar', { body: { trabajo: r.trabajo, anuncio: lienzoAd, edicion: edicion, destino: destino, existente: extra && extra.existente, reintentar: !!(extra && extra.reintentar) } }); })
        .then(function (p) { r.enShopify = !!p.en_shopify; if (r.enShopify && $('e-subir')) $('e-subir').textContent = '🔎 Comparar con mi Shopify'; pintarPublicado('e-out', p, function () { publicar('shopify', { existente: 'nueva' }); }, function () { publicar('shopify', { reintentar: true }); }); return refrescar(); })
        .catch(function (e) {
          alerta('e-out', e.message, 'mal');
          if (e.datos && e.datos.codigo === 'bajo_costo') { var s = document.createElement('button'); s.className = 'btn sec'; s.textContent = 'Sí, subir igual con ese precio'; s.onclick = function () { publicar(destino, { edicion: { confirmar_bajo_costo: true } }); }; $('e-out').appendChild(s); }
        }).then(function () { botones.forEach(function (b) { b.disabled = false; }); });
    }
    if ($('e-subir')) $('e-subir').onclick = function () { publicar('shopify'); };
    $('e-csv').onclick = function () { publicar('csv'); };
    $(caja).scrollIntoView({ behavior: 'smooth' });
  }
  // Cómo quedó en Shopify, igual al terminar que en el historial. «Lista» solo si está con su precio.
  function estadoShopify(s) {
    if (!s) return '';
    var abrir = s.admin ? ' <a href="' + esc(s.admin) + '" target="_blank" rel="noopener">Abrir la ficha</a>' : '';
    var avisos = (s.avisos || []).map(function (a) { return '<p class="fino">' + esc(a) + '</p>'; }).join('');
    var sigue = s.en_cola ? ' Lo volvemos a revisar solos cada 10 minutos.' : '';
    var lista = (s.cambios || []).length ? '<ul>' + s.cambios.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '';
    var otras = (s.repetidas || []).map(function (u, n) { return ' <a href="' + esc(u) + '" target="_blank" rel="noopener">Repetida ' + (n + 1) + '</a>'; }).join('');
    if (s.sin_precio || s.repetidas) return '<div class="aviso mal">⚠️ ' + esc(s.error) + sigue + abrir + otras + lista + '</div>';
    if (s.cambios) return '<div class="aviso mal">⚠️ ' + esc(s.error) + lista + abrir + '</div>';
    if (s.en_cola && s.admin) return '<p class="aviso mal">⚠️ ' + esc(s.error) + sigue + abrir + '</p>';
    if (s.admin) return '<p class="aviso ok">✅ Está en su Shopify como borrador, con su precio.' + abrir + '</p>' + avisos;
    if (s.existe) return '<p class="aviso">Ya hay un producto llamado «' + esc(s.existe.titulo) + '» en su tienda. <a href="' + esc(s.existe.admin) + '" target="_blank" rel="noopener">Abrirlo</a></p>';
    if (s.error) return '<p class="aviso ' + (s.en_cola && !s.incierto ? '' : 'mal') + '">' + esc(s.error) + '</p>';
    return '';
  }
  function pintarPublicado(caja, p, crearOtra, reintentar) {
    var s = p.shopify, h = (p.aviso ? '<p class="aviso" role="status">' + esc(p.aviso) + '</p>' : '') + estadoShopify(s);
    if (s && s.existe) h += '<button class="btn sec" id="e-otra">Crear otra ficha igual</button>';
    if (s && s.incierto && !s.admin) h += '<button class="btn sec" id="e-re">Ya revisé mis borradores y no está: subirla</button>';
    if (s && s.codigo === 'no_esta') h += '<button class="btn sec" id="e-re">Subirla otra vez</button>';
    h += '<a class="btn" href="' + esc(desc(p.csv)) + '">⬇️ Descargar archivo para Shopify</a><p class="fino">En Shopify: Productos, Importar, elija el archivo. Entra como borrador.' + (p.en_shopify ? ' Como ya hay una ficha suya, borre la anterior para no tenerla repetida.' : '') + (p.video ? ' El video se sube aparte en la ficha, en Multimedia.' : '') + '</p>';
    $(caja).innerHTML = h;
    if ($('e-otra')) $('e-otra').onclick = crearOtra;
    if ($('e-re')) $('e-re').onclick = reintentar;
  }

  // ---------- Showcase ----------
  var vista = null;
  $('w-ir').onclick = function () {
    var b = this;
    if (fotos.w.length < 2) return alerta('w-out', 'Suba por lo menos 2 fotos reales.', 'mal');
    var m = $('w-moneda').value;
    if (Number.isNaN(leerPrecio($('w-precio').value, m)) || Number.isNaN(leerPrecio($('w-antes').value, m))) return alerta('w-out', 'Revise el precio: no lo entendemos.', 'mal');
    if (est.saldos.showcase < 1) return sinSaldo('w-out');
    if (window.Completar) { var asi = b.dataset.asi; delete b.dataset.asi; if (!asi && Completar.preguntar('showcase', $('w-completar'), function () { b.dataset.asi = '1'; b.onclick(); })) return; $('w-completar').innerHTML = ''; }
    b.disabled = true; trabajando('w-out', 'Revisando fotos y escribiendo su página…');
    api(API_E, '/api/estudio/showcase', { body: { fotos: fotos.w.map(function (x) { return x.data; }), nombre: $('w-nombre').value, precio: $('w-precio').value, antes: $('w-antes').value, moneda: m, descripcion: $('w-desc').value, que_trae: $('w-trae').value, ficha: $('w-ficha').value, whatsapp: $('w-wa').value, enlace: $('w-link').value, pixel: $('w-pixel').value, envio: $('w-envio').value, pago: $('w-pago').value, garantia: $('w-gar').value } })
      .then(function (r) {
        vista = r;
        var vf = $('w-video').files[0];
        $('w-out').innerHTML = (r.aviso ? '<p class="aviso">' + esc(r.aviso) + '</p>' : '') + '<h3>👀 Así va a quedar</h3><div id="w-vid"></div><iframe class="vista" id="w-frame" title="Vista previa"></iframe>' +
          '<div class="fila acciones"><button class="btn" id="w-pub">🚀 Publicar, gasta 1 página</button><button class="btn sec" id="w-edit">✏️ Corregir</button></div><div id="w-pub-out"></div>';
        $('w-frame').src = r.vista;
        $('w-edit').onclick = function () { editorPagina('w-pub-out', r.pagina, { trabajo: r.trabajo }, function (x) { r.pagina = x.pagina; $('w-frame').src = r.vista + '?v=' + Date.now(); }); };
        $('w-pub').onclick = function () {
          var p = this; p.disabled = true; trabajando('w-pub-out', 'Publicando…');
          api(API_E, '/api/estudio/showcase/publicar', { body: { trabajo: r.trabajo } }).then(function (x) {
            $('w-out').innerHTML = '<p class="aviso ok">✅ Su página está en vivo: <a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.url) + '</a></p><button class="btn sec" data-copiar="' + esc(x.url) + '">📋 Copiar enlace</button>';
            return refrescar();
          }).catch(function (e) { p.disabled = false; fallo('w-pub-out', e); });
        };
        if (vf) subirVideo('w-vid', 'showcase', r.trabajo, vf).then(function (ok) { if (ok) $('w-frame').src = r.vista + '?v=' + Date.now(); });
        return refrescar();
      }).catch(function (e) { fallo('w-out', e); }).then(function () { b.disabled = false; });
  };
  function editorPagina(caja, p, ref, listo) {
    var m = p.moneda || 'CRC', num = function (n) { return n ? plata(n, m).replace(/^(₡|US\$)/, '') : ''; };
    var lin = function (a) { return (a || []).join('\n'); };
    $(caja).innerHTML = '<div class="ficha"><h3>Corregir la página</h3>' +
      '<label>Nombre<input id="x-nombre" value="' + esc(p.nombre) + '"></label>' +
      '<div class="fila"><label>Precio<input id="x-precio" inputmode="decimal" value="' + esc(num(p.precioN)) + '"></label><label>Antes<input id="x-antes" inputmode="decimal" value="' + esc(num(p.antesN)) + '"></label><label>Moneda<select id="x-moneda"><option value="CRC">₡</option><option value="USD">US$</option></select></label></div>' +
      '<label>Titular<input id="x-titular" value="' + esc(p.copia.titular) + '"></label><label>Subtítulo<input id="x-sub" value="' + esc(p.copia.subtitulo) + '"></label><label>Texto del botón<input id="x-boton" value="' + esc(p.copia.boton) + '"></label>' +
      p.copia.secciones.map(function (s, i) { return '<label>Sección ' + (i + 1) + '<input data-sec-t="' + i + '" value="' + esc(s.titulo) + '"><textarea data-sec-x="' + i + '">' + esc(s.texto) + '</textarea></label>'; }).join('') +
      '<label>Qué trae, una cosa por línea<textarea id="x-trae">' + esc(lin(p.queTrae)) + '</textarea></label><label>Ficha técnica, «Dato: valor» por línea<textarea id="x-ficha">' + esc(lin((p.ficha || []).map(function (d) { return d.n + ': ' + d.v; }))) + '</textarea></label>' +
      '<div class="fila"><label>WhatsApp<input id="x-wa" inputmode="tel" value="' + esc(p.whatsapp || '') + '"></label><label>O enlace de compra<input id="x-link" value="' + esc(p.enlace || '') + '"></label></div>' +
      '<label>Píxel de Meta<input id="x-pixel" inputmode="numeric" value="' + esc(p.pixel || '') + '"></label>' +
      '<label class="subir">Cambiar fotos, opcional<input id="x-fotos" type="file" accept="image/*" multiple></label><div class="mini" id="x-mini"></div>' +
      '<label class="subir">Poner o cambiar video MP4<input id="x-video" type="file" accept="video/mp4"></label><div id="x-vid"></div>' + (p.video ? '<div class="chips"><label><input type="checkbox" id="x-sinvideo"> Quitar el video</label></div>' : '') +
      '<div class="fila acciones"><button class="btn" id="x-ok">💾 Guardar cambios</button></div><div id="x-out"></div></div>';
    $('x-moneda').value = m; pista('x-precio', 'x-moneda'); pista('x-antes', 'x-moneda');
    fotos.x = []; enlazarSubida('x-fotos', 'x', 8, { recortar: true, minimo: 500 });
    $('x-video').onchange = function (e) {
      if (!e.target.files[0]) return;
      var t = ref.trabajo;
      subirVideo('x-vid', 'showcase', t, e.target.files[0]).then(function (ok) { if (ok) return api(API_E, '/api/estudio/showcase/video', { body: { trabajo: t } }); }).catch(function (x) { alerta('x-out', x.message, 'mal'); });
    };
    $('x-ok').onclick = function () {
      var b = this; b.disabled = true; trabajando('x-out', 'Guardando…');
      var secs = p.copia.secciones.map(function (s, i) { return { titulo: $(caja).querySelector('[data-sec-t="' + i + '"]').value, texto: $(caja).querySelector('[data-sec-x="' + i + '"]').value, foto: s.foto }; });
      var cuerpo = { nombre: $('x-nombre').value, precio: $('x-precio').value, antes: $('x-antes').value, moneda: $('x-moneda').value, titular: $('x-titular').value, subtitulo: $('x-sub').value, boton: $('x-boton').value, secciones: secs, que_trae: $('x-trae').value, ficha: $('x-ficha').value, whatsapp: $('x-wa').value, enlace: $('x-link').value, pixel: $('x-pixel').value, fotos: fotos.x.map(function (f) { return f.data; }), quitar_video: !!($('x-sinvideo') && $('x-sinvideo').checked) };
      if (ref.slug) cuerpo.slug = ref.slug; else cuerpo.trabajo = ref.trabajo;
      api(API_E, '/api/estudio/showcase/editar', { body: cuerpo }).then(function (x) { alerta('x-out', '✅ Guardado' + (ref.slug ? '. El enlace es el mismo.' : '.') + (x.aviso ? ' ' + x.aviso : ''), 'ok'); p = x.pagina; if (listo) listo(x); return refrescar(); })
        .catch(function (e) { alerta('x-out', e.message, 'mal'); }).then(function () { b.disabled = false; });
    };
    $(caja).scrollIntoView({ behavior: 'smooth' });
  }
  function pintarPaginas() {
    var ps = est.paginas || [];
    $('w-lista').innerHTML = ps.length ? '<h3 style="margin-top:8px">Sus páginas</h3>' + ps.map(function (p) {
      return '<div class="ficha"><p><a href="' + esc(p.url) + '" target="_blank" rel="noopener"><b>' + esc(p.titulo) + '</b></a>' + (p.precio ? ' · ' + esc(p.precio) : '') + (p.publicada ? '' : ' · <b>en pausa</b>') + '</p><p class="fino">👁️ ' + p.visitas + (p.visitas === 1 ? ' visita' : ' visitas') + ' · 👆 ' + p.clics + (p.clics === 1 ? ' clic' : ' clics') + ' en comprar</p>' +
        '<div class="fila acciones"><button class="btn sec" data-copiar="' + esc(p.url) + '">📋 Copiar enlace</button><button class="btn sec" data-ed="' + esc(p.slug) + '" data-tr="' + esc(p.trabajo_id) + '">✏️ Editar</button><button class="btn sec" data-pausa="' + esc(p.slug) + '" data-on="' + (p.publicada ? 1 : 0) + '">' + (p.publicada ? '⏸️ Pausar' : '▶️ Publicar de nuevo') + '</button><button class="btn sec" data-borrar="' + esc(p.slug) + '">🗑️ Borrar</button></div></div>';
    }).join('') : '';
    cada('[data-ed]', function (b) { b.onclick = function () { api(API_E, '/api/estudio/showcase/pagina?slug=' + encodeURIComponent(b.dataset.ed)).then(function (r) { editorPagina('w-edicion', r.pagina, { slug: b.dataset.ed, trabajo: b.dataset.tr }); }).catch(function (e) { alerta('w-edicion', e.message, 'mal'); }); }; }, $('w-lista'));
    cada('[data-pausa]', function (b) { b.onclick = function () { b.disabled = true; api(API_E, '/api/estudio/showcase/estado', { body: { slug: b.dataset.pausa, publicada: b.dataset.on !== '1' } }).then(refrescar).catch(function (e) { alerta('w-edicion', e.message, 'mal'); }); }; }, $('w-lista'));
    cada('[data-borrar]', function (b) { b.onclick = function () { if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Toque otra vez'; return; } b.disabled = true; api(API_E, '/api/estudio/showcase/borrar', { body: { slug: b.dataset.borrar } }).then(function () { $('w-edicion').innerHTML = ''; return refrescar(); }).catch(function (e) { alerta('w-edicion', e.message, 'mal'); }); }; }, $('w-lista'));
  }

  // ---------- Retouch ----------
  function comparador(caja, antes, despues, nota, tipo) {
    $(caja).innerHTML = '<p class="aviso ' + tipo + '">' + esc(nota) + '</p><div class="comparar"><img src="' + esc(despues) + '" alt="Retoque"><img class="antes" src="' + esc(antes) + '" alt="Original"><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></div>' +
      '<p class="fino">Mueva la barra: a la izquierda el original, a la derecha el retoque.</p><a class="btn" download="retoque.jpg" href="' + esc(desc(despues)) + '">⬇️ Descargar foto</a>';
    var rg = $(caja).querySelector('input[type=range]'), an = $(caja).querySelector('.antes');
    rg.oninput = function () { an.style.clipPath = 'inset(0 ' + (100 - rg.value) + '% 0 0)'; };
  }
  function terminarRetoque(caja, trabajo, original, antes, retoqueUrl, arreglos, personas) {
    trabajando(caja, 'Poniendo su cara original y revisando el parecido…');
    var noEntregar = function (motivo, propia) { return api(API_E, '/api/estudio/retouch/sin-cara', { body: { trabajo: trabajo, motivo: motivo, propia: !!propia } }).then(function (r) { alerta(caja, '🛡️ No le entregamos la foto porque ' + motivo + '. Le devolvimos ' + (porSaldo('retouch') ? 'lo cobrado' : 'el crédito') + '. ' + (r.propia ? 'La falla fue de nuestra revisión, así que no le cuenta como devolución.' : 'Pruebe con una foto donde la cara se vea de frente.') + (r.aviso ? ' ' + r.aviso : ''), 'mal'); }); };
    return Piezas.cargarImg(retoqueUrl).then(function (img) { return Caras.componer(original, img, arreglos, personas); }).then(function (x) {
      if (!x.ok) return noEntregar(x.motivo, x.propia);
      var data = aJpeg(x.canvas);
      return conReintento(function () { return api(API_E, '/api/estudio/retouch/final', { body: { trabajo: trabajo, imagen: data, caras: x.caras, parecido: x.parecido } }); }, 2)
        .then(function (r) { comparador(caja, antes, r.url, x.caras ? (x.caras === 1 ? '✅ Protegimos 1 cara: es la original, comparada con su foto.' : '✅ Protegimos ' + x.caras + ' caras: son las originales, comparadas con su foto.') : '✅ Su foto retocada.', 'ok'); })
        .catch(function (e) { if (e.datos && e.datos.codigo === 'no_asegurada') return noEntregar('al revisarla, la cara no quedó igual'); throw e; });
    }).catch(function (e) { alerta(caja, 'No pudimos terminar la foto: ' + e.message + ' Quedó en su historial: toque Terminar. Si no logramos asegurar la cara, ' + (porSaldo('retouch') ? 'lo cobrado' : 'el crédito') + ' vuelve.', 'mal'); });
  }
  function retocar(sinCaras) {
    var b = $('r-ir'), f = fotos.r[0];
    var arr = [].map.call(document.querySelectorAll('#r-arr input:checked'), function (x) { return x.value; });
    if (!arr.length) return alerta('r-out', 'Marque qué quiere arreglar.', 'mal');
    b.disabled = true; trabajando('r-out', 'Buscando las caras en su foto…');
    // Antes de gastar: el detector carga y encuentra las caras en el original.
    Caras.mirar(f.full).then(function (cs) {
      if (!cs.length && !sinCaras) {
        alerta('r-out', 'No vemos ninguna cara de frente en esta foto. Todavía no se le cobró nada.', '');
        var s = document.createElement('button'); s.className = 'btn sec'; s.textContent = 'La foto no tiene caras, retocar igual'; s.onclick = function () { retocar(true); }; $('r-out').appendChild(s); b.disabled = false; return null;
      }
      if (arr.indexOf('fondo_estudio') >= 0 && !Caras.sirveParaFondo(cs, f.full.height)) { alerta('r-out', 'El fondo de estudio solo sirve en retratos de cerca, de la cintura para arriba. Quite esa opción o suba otra foto. No se le cobró nada.', ''); b.disabled = false; return null; }
      trabajando('r-out', 'Retocando su foto y revisando que nada cambie. Tarda cerca de un minuto…');
      var pedir = function (cuantas) { return api(API_E, '/api/estudio/retouch', { body: { foto: f.data, ancho: f.w, alto: f.h, arreglos: arr, nota: $('r-nota').value, caras: cuantas } }); };
      return pedir(cs.length)
        // El servidor vio más caras que el detector: antes de rendirse se mira la foto de cerca, por pedazos chicos. No se cobró nada.
        .catch(function (e) {
          if (!(e.datos && e.datos.codigo === 'caras' && e.datos.vistas > cs.length)) throw e;
          trabajando('r-out', 'Buscando con más detalle las caras lejanas…');
          return new Promise(function (ok) { setTimeout(ok, 60); }).then(function () { return Caras.mirar(f.full, true); }).then(function (mas) {
            if (mas.length < e.datos.vistas) throw e;
            trabajando('r-out', 'Retocando su foto y revisando que nada cambie. Tarda cerca de un minuto…');
            return pedir(mas.length);
          });
        })
        .then(function (r) { return seguir('r-out', r); })
        .then(function (r) { return terminarRetoque('r-out', r.trabajo, f.full, f.data, r.retoque, r.arreglos, r.personas); }).then(refrescar).then(function () { b.disabled = false; });
    }, function () { throw new Error('No pudimos cargar el detector de caras. Revise su internet. No se le cobró nada.'); })
      .catch(function (e) { fallo('r-out', e); b.disabled = false; if (e.datos && e.datos.codigo === 'abierto') refrescar(); });
  }
  $('r-ir').onclick = function () {
    if (!fotos.r[0]) return alerta('r-out', 'Suba una foto.', 'mal');
    if (!porSaldo('retouch') && est.saldos.retouch < 1) return sinSaldo('r-out');
    retocar(false);
  };

  // ---------- historial: todo lo hecho, con descarga y sin nada a medias ----------
  function pintarHistorial() {
    var ts = (est.trabajos || []).filter(function (t) { return t.producto === actual && t.salida && (actual !== 'showcase' || t.estado === 'borrador'); }).slice(0, 12);
    var enCurso = (est.pendientes || []).filter(function (t) { return t.producto === actual; });
    $('historial-caja').hidden = !ts.length && !enCurso.length;
    $('historial').innerHTML = enCurso.map(function (t) { return '<div class="ficha"><p><b>⏳ Todavía se está creando</b></p><p class="fino">' + esc(new Date(t.creado).toLocaleString('es-CR')) + '. No la pida otra vez.</p><button class="btn sec" data-ver="' + esc(t.id) + '">Ver cómo va</button><div data-estado="' + esc(t.id) + '"></div></div>'; }).join('') + ts.map(function (t, i) {
      var s = t.salida, cuando = '<p class="fino">' + esc(new Date(t.creado).toLocaleString('es-CR')) + '</p>', h = '';
      if (t.producto === 'studio') {
        var fi = s.finales || {}, faltan = Object.keys(s.bases || {}).filter(function (p) { return !fi[p]; });
        h = '<p><b>' + esc((s.datos || {}).nombre || '') + '</b></p><div class="res">' + Object.keys(fi).map(function (p) { return figura(fi[p], PIEZA[p]); }).join('') + '</div>' +
          (Object.keys(fi).length ? '<details class="avanz"><summary>📲 Otras medidas</summary><div data-plats="' + i + '"></div></details>' : '') +
          (faltan.length ? '<button class="btn" data-terminar="' + i + '">Terminar ' + faltan.map(function (p) { return 'la ' + PIEZA[p]; }).join(' y ') + '</button><div class="res" data-zona="' + i + '"></div>' : '') +
          (s.anuncio ? copiable('Texto del anuncio', [s.anuncio.titulo, s.anuncio.texto].filter(Boolean).join('\n\n')) : '');
      } else if (t.producto === 'launcher') {
        var p = s.publicado, sh = p && p.shopify;
        h = '<p><b>' + esc((s.ficha || {}).titulo || '') + '</b>' + (s.ficha && s.ficha.precio ? ' · ' + plata(s.ficha.precio, s.ficha.moneda) : '') + '</p><div class="res">' + (p ? p.fotos : s.terminadas ? Object.keys(s.bases).map(function (k) { return s.bases[k]; }) : (s.limpias || [])).slice(0, 4).map(function (u, n) { return figura(u, s.bases && u === s.bases.infografia ? 'infografía' : s.bases && (u === s.bases.anuncio || (p && !n && !s.terminadas)) ? 'anuncio' : 'foto'); }).join('') + '</div>' +
          estadoShopify(sh) +
          '<div class="fila acciones">' + (p ? '<a class="btn sec" href="' + esc(desc(p.csv)) + '">⬇️ Archivo para Shopify</a>' : '') + (s.video ? '<a class="btn sec" href="' + esc(desc(s.video)) + '">⬇️ Video</a>' : '') + '<button class="btn" data-seguir="' + i + '">' + (sh && sh.admin ? '✏️ Corregir' : p ? '✏️ Corregir y volver a subir' : 'Terminar y subir') + '</button></div>';
      } else if (t.producto === 'retouch') {
        h = s.final ? '<div class="res">' + figura(s.final, 'foto') + '</div>' : '<p class="fino">Quedó sin terminar. Hasta cerrarla no se puede retocar otra.</p><div class="fila acciones"><button class="btn" data-retocar="' + i + '">Terminar</button><button class="btn sec" data-descartar="' + i + '">Descartar y recuperar ' + vuelve() + '</button></div><div data-zona="' + i + '" id="h-r' + i + '"></div>';
      } else {
        h = '<p><b>' + esc(s.pagina.nombre) + '</b> · vista previa sin publicar</p><div class="fila acciones"><a class="btn sec" href="' + esc(API_E + '/v/' + t.id) + '" target="_blank" rel="noopener">👀 Verla</a><button class="btn" data-pub="' + esc(t.id) + '">🚀 Publicar</button></div>';
      }
      return '<div class="ficha">' + h + cuando + '</div>';
    }).join('');
    var H = $('historial');
    cada('[data-ver]', function (b) { b.onclick = function () {
      b.disabled = true; var z = H.querySelector('[data-estado="' + b.dataset.ver + '"]');
      api(API_E, '/api/estudio/trabajo?id=' + encodeURIComponent(b.dataset.ver)).then(function (x) { if (x.pendiente) { z.innerHTML = '<p class="fino" role="status">Sigue en proceso. Vuelva a tocar Ver cómo va en un momento.</p>'; b.disabled = false; return null; } return refrescar(); })
        .catch(function (e) { z.innerHTML = '<p class="aviso mal" role="status">' + esc(e.message) + '</p>'; });
    }; }, H);
    cada('[data-plats]', function (z) { plataformas(z, ts[z.dataset.plats].salida.finales || {}); });
    cada('[data-terminar]', function (b) { b.onclick = function () { b.disabled = true; var t = ts[b.dataset.terminar], s = t.salida, z = H.querySelector('[data-zona="' + b.dataset.terminar + '"]'); var faltan = Object.keys(s.bases).filter(function (p) { return !(s.finales || {})[p]; }); z.innerHTML = faltan.map(function (p) { return '<figure data-hueco="' + p + '"><p class="cargando">Armando…</p></figure>'; }).join(''); Promise.all(faltan.map(function (p) { return armarPieza(z.querySelector('[data-hueco="' + p + '"]'), t.id, p, s.bases[p], s.datos, s.cajas && s.cajas[p], logo); })).then(refrescar); }; }, H);
    cada('[data-seguir]', function (b) { b.onclick = function () { var t = ts[b.dataset.seguir], s = t.salida; elegir('launcher'); editorProducto('l-out', { trabajo: t.id, terminadas: s.terminadas, ficha: s.ficha, sugerido: s.sugerido, bases: s.bases, cajas: s.cajas, datos: s.datos, fotos: s.limpias || [], video_crudo: s.video ? null : s.video_crudo, enShopify: !!(s.shopify_admin) }); if (s.video) $('e-video').innerHTML = '<video src="' + esc(s.video) + '" controls playsinline muted></video>'; }; }, H);
    cada('[data-retocar]', function (b) { b.onclick = function () { b.disabled = true; var t = ts[b.dataset.retocar], s = t.salida; Piezas.cargarImg(s.original).then(function (o) { var c = escalar(o, 4096); return terminarRetoque('h-r' + b.dataset.retocar, t.id, c, s.original, s.retoque, s.arreglos || [], s.personas); }).then(refrescar).catch(function (e) { alerta('h-r' + b.dataset.retocar, e.message, 'mal'); }); }; }, H);
    cada('[data-descartar]', function (b) { b.onclick = function () { b.disabled = true; var t = ts[b.dataset.descartar]; api(API_E, '/api/estudio/retouch/sin-cara', { body: { trabajo: t.id, motivo: 'descartada por la tienda' } }).then(function (r) { alerta('r-out', '✅ Descartada. Le devolvimos ' + vuelve() + '.' + (r.aviso ? ' ' + r.aviso : ''), 'ok'); return refrescar(); }).catch(function (e) { b.disabled = false; fallo('r-out', e); }); }; }, H);
    cada('[data-pub]', function (b) { b.onclick = function () { b.disabled = true; api(API_E, '/api/estudio/showcase/publicar', { body: { trabajo: b.dataset.pub } }).then(refrescar).catch(function (e) { b.disabled = false; fallo('w-out', e); }); }; }, H);
  }

  // ---------- borrar todo ----------
  $('borrar-todo').onclick = function () {
    var v = $('borrar-ok').value.trim().toUpperCase();
    if (v !== 'BORRAR') return alerta('borrar-out', 'Escriba BORRAR en el cuadro para confirmar.', 'mal');
    var b = this; b.disabled = true;
    api(API_E, '/api/estudio/borrar-todo', { body: { confirmar: 'BORRAR' } }).then(function () { try { localStorage.removeItem('estudio_logo'); } catch (e) {} logo = null; alerta('borrar-out', '✅ Borramos sus páginas, fotos, imágenes y la conexión con Shopify.', 'ok'); return refrescar(); })
      .catch(function (e) { alerta('borrar-out', e.message, 'mal'); }).then(function () { b.disabled = false; });
  };

  // ---------- arranque ----------
  enlazarSubida('s-fotos', 's', 3); enlazarSubida('l-fotos', 'l', 8); enlazarSubida('w-fotos', 'w', 8, { recortar: true, minimo: 500 }); enlazarSubida('r-foto', 'r', 1);
  pista('s-precio', 's-moneda'); pista('s-antes', 's-moneda'); pista('l-costo', 'l-moneda'); pista('l-precio', 'l-moneda'); pista('l-antes', 'l-moneda'); pista('w-precio', 'w-moneda'); pista('w-antes', 'w-moneda');
  cada('.tab', function (t) { t.onclick = function () { elegir(t.dataset.p); }; });
  ['s-ad', 's-info'].forEach(function (k) { $(k).addEventListener('change', function () { if (porSaldo('studio') && actual === 'studio') pintarPrecio(); }); });
  if (window.Completar) Completar.iniciar();
  var compra = q.get('compra');
  if (compra === 'ok') alerta('aviso-compra', '✅ Pago recibido. Ya puede usar sus créditos.', 'ok');
  if (compra === 'pendiente') alerta('aviso-compra', 'Todavía no vemos el pago. Si ya pagó, en unos minutos se suma solo.');
  if (q.get('shopify') === 'ok') alerta('aviso-compra', '✅ Su Shopify quedó conectado.', 'ok');
  if (q.get('shopify') === 'error') alerta('aviso-compra', 'No pudimos conectar su Shopify. Intente de nuevo o use el archivo.', 'mal');
  $('app').hidden = false;
  elegir(['studio', 'launcher', 'showcase', 'retouch'].indexOf(q.get('p')) >= 0 ? q.get('p') : 'studio');
  fetch(API_C + '/api/creditos/catalogo').then(function (r) { return r.json(); }).then(function (c) { cat = c; if (est) pintarSaldo(); }).catch(function () {});
  refrescar().catch(function (e) { if (e.message !== 'sesion') alerta('aviso-compra', e.message, 'mal'); });
})();
