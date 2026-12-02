(function () {
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = LOCAL ? 'http://localhost:8895' : 'https://innova-labs-dueno.innovazone-cr.workers.dev';
  var $ = function (id) { return document.getElementById(id); };
  var guardar = function (v) { try { v ? localStorage.setItem('labs_dueno', v) : localStorage.removeItem('labs_dueno'); } catch (e) {} };
  var sesion = ''; try { sesion = localStorage.getItem('labs_dueno') || ''; } catch (e) {}
  var datos = null, ventana = '30', reloj = null, abiertos = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function num(n, d) { return Number(n || 0).toLocaleString('es-CR', { maximumFractionDigits: d || 0 }); }
  function usd(n) { n = Number(n || 0); var d = n && Math.abs(n) < 1 ? (Math.abs(n) < 0.001 ? 4 : 3) : 2; return (n < 0 ? '−' : '') + 'US$' + Math.abs(n).toLocaleString('es-CR', { minimumFractionDigits: n ? 2 : 0, maximumFractionDigits: n ? d : 0 }); }
  function crc(n) { if (n == null) return 'sin tipo de cambio'; return (n < -0.5 ? '−' : '') + '₡' + num(Math.abs(n)); }
  function grande(usdV, crcV) { if (crcV == null) return usd(usdV); if (crcV && Math.abs(crcV) < 10) return 'casi ₡0'; return crc(crcV); }
  function dinero(x) { return x.moneda === 'CRC' ? crc(x.monto) : x.moneda ? usd(x.monto) : num(x.monto, 2) + ' sin moneda'; }
  function queda(t) { return grande(t.neta_usd, t.neta_crc); }
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
  function fecha(d) { var p = String(d).split('-'); return Number(p[2]) + ' ' + MES[Number(p[1]) - 1]; }
  function par(a, b) { return '<div class="par"><span>' + a + '</span><b>' + b + '</b></div>'; }

  function barras(serie, valor, texto, vacio) {
    var max = Math.max.apply(null, serie.map(valor));
    if (!(max > 0)) return '<div class="vacio">' + vacio + '</div>';
    var n = serie.length, w = 300 / n, s = '<svg viewBox="0 0 300 120" preserveAspectRatio="none" role="img" aria-label="' + esc(serie.filter(function (x) { return valor(x) > 0; }).map(texto).join('. ')) + '">';
    s += '<line x1="0" y1="119.5" x2="300" y2="119.5" vector-effect="non-scaling-stroke"/>';
    serie.forEach(function (x, i) {
      var v = valor(x), h = v > 0 ? Math.max(3, v / max * 108) : 0, an = w - 2.4, X = i * w + 1.2, r = Math.min(2.5, h);
      if (h) s += '<path fill="#2196D0" d="M' + X + ' 119V' + (119 - h + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (an - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V119z"/>';
      s += '<rect class="toca" x="' + i * w + '" y="0" width="' + w + '" height="120" data-g="' + esc(texto(x)) + '"/>';
    });
    return s + '</svg><div class="eje"><span>' + fecha(serie[0].dia) + '</span><span>el máximo: ' + esc(texto(serie.filter(function (x) { return valor(x) === max; })[0]).split(': ')[1]) + '</span><span>' + fecha(serie[n - 1].dia) + '</span></div>';
  }

  function rieles(items) {
    var max = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([0]));
    return '<div class="filas">' + items.map(function (x) {
      return '<div class="fila">' + par(esc(x.n), x.t) + '<div class="riel"><i style="width:' + (max > 0 && x.v > 0 ? Math.max(1.5, x.v / max * 100) : 0) + '%"></i></div></div>';
    }).join('') + '</div>';
  }

  function tramo(nombre, t) {
    return '<div class="caja dato"><span>' + nombre + '</span><b class="largo">' + grande(t.cobrado.total_usd, t.cobrado.total_crc) + '</b><small>' + usd(t.cobrado.total_usd) + ' cobrados</small>' +
      '<div class="lineas">' + par('Pagado en dólares', usd(t.cobrado.usd)) + par('Pagado en colones', crc(t.cobrado.crc)) + par('Costo de IA', '−' + usd(t.ia_usd)) +
      par('Reembolsos', datos.reembolsos_conectados ? usd(t.reembolsos.total_usd) : 'sin datos') + par('Queda', queda(t)) +
      (t.mercaderia.crc ? par('Saldo de Supply aparte', crc(t.mercaderia.crc)) : '') + '</div></div>';
  }

  var ORIGEN = { sin_marca: 'Sin marca de origen', anuncio: 'Anuncio', web: 'Web, sin anuncio', whatsapp: 'WhatsApp 6257', kommo: 'Kommo' };
  var ESTADO = { pagando: 'Pagando', prueba: 'En prueba', gratis: 'Plan Gratis', sin_tarjeta: 'Sin tarjeta', falla: 'Cobro fallando', cancelada: 'Cancelada' };

  function pintarEmbudo() {
    var e = datos.embudo[ventana];
    $('embudo-datos').innerHTML = rieles(e.map(function (x, i) {
      var ant = i ? e[i - 1].n : 0;
      return { n: x.paso, v: x.n, t: num(x.n) + (i && ant && !x.sin_pct && x.n <= ant ? ' · ' + num(x.n / ant * 100, 1) + ' %' : '') };
    }));
    [].forEach.call(document.querySelectorAll('[data-v]'), function (b) { b.setAttribute('aria-pressed', b.dataset.v === ventana); });
  }

  function pintar() {
    var d = datos, P = d.plata, T = d.tiendas, m = P.mes;
    var malas = d.salud.alertas.filter(function (a) { return a.nivel === 'mal'; });
    var h = '<nav class="indice"><a href="#plata">Plata</a><a href="#tiendas">Tiendas</a><a href="#embudo">Embudo</a><a href="#productos">Productos</a><a href="#salud">Salud</a></nav>';
    if (d.faltan.length) h += '<div class="franja">No se pudo leer: ' + esc(d.faltan.join(', ')) + '. Esas cifras pueden estar incompletas.</div>';
    if (malas.length) h += '<a class="franja" style="display:block;color:inherit;text-decoration:none" href="#salud"><b>' + malas.length + (malas.length === 1 ? ' alerta' : ' alertas') + '</b> · ' + esc(malas[0].texto) + '</a>';

    h += '<div class="heroe" id="plata"><p class="rotulo">Cobrado este mes</p><p class="cifra" style="--n:' + grande(m.cobrado.total_usd, m.cobrado.total_crc).length + '">' + grande(m.cobrado.total_usd, m.cobrado.total_crc) + '</p>' +
      '<p class="sub">' + usd(m.cobrado.total_usd) + ' · después de la IA queda ' + queda(m) + '</p></div>';
    h += '<section style="padding-top:22px"><div class="rejilla">' +
      '<div class="caja dato"><span>Ingreso fijo al mes</span><b class="largo">' + grande(T.mrr.total_usd, T.mrr.total_crc) + '</b><small>' + usd(T.mrr.total_usd) + ' de MRR' + (T.cancelan ? ' · ' + T.cancelan + ' que cancelan quedan fuera' : '') + '</small></div>' +
      '<div class="caja dato"><span>Tiendas pagando</span><b>' + num(T.pagando) + '</b><small>de ' + num(T.total) + ' en total</small></div>' +
      '<div class="caja dato"><span>Costo de IA, 30 días</span><b class="largo">' + usd(d.costo_30_usd) + '</b><small>incluye sus pruebas</small></div>' +
      '<div class="caja dato"><span>Cobros fallidos, 30 días</span><b>' + num(P.fallidos.length) + '</b><small>uno por suscripción o recarga</small></div>' +
      '<div class="caja dato"><span>Reembolsos del mes</span><b class="largo">' + (d.reembolsos_conectados ? grande(m.reembolsos.total_usd, m.reembolsos.total_crc) : '—') + '</b><small>' + (d.reembolsos_conectados ? 'devueltos a tiendas' : 'sin datos: ONVO aún no manda ese aviso') + '</small></div>' +
      '<div class="caja dato"><span>Queda este mes</span><b class="largo">' + queda(m) + '</b><small>cobrado menos reembolsos e IA</small></div>' +
      '</div></section>';
    h += '<section style="padding-top:12px"><div class="rejilla tres">' + tramo('Hoy', P.hoy) + tramo('Últimos 7 días', P.semana) + tramo('Este mes', P.mes) + '</div>';
    h += '<div class="dos"><div class="caja grafico"><h3>Cobrado por día</h3>' + barras(P.serie, function (x) { return x.cobrado_usd; }, function (x) { return fecha(x.dia) + ': ' + usd(x.cobrado_usd); }, 'Todavía no hay cobros en estos 30 días.') + '</div>' +
      '<div class="caja grafico"><h3>Costo de IA por día</h3>' + barras(P.serie, function (x) { return x.ia_usd; }, function (x) { return fecha(x.dia) + ': ' + usd(x.ia_usd); }, 'Sin gasto de IA en estos 30 días.') + '</div></div>';
    var conCosto = d.productos.filter(function (x) { return x.costo30_usd > 0; }).sort(function (a, b) { return b.costo30_usd - a.costo30_usd; });
    h += '<div class="dos"><div class="caja"><h3>Costo de IA por producto, 30 días</h3>' + (conCosto.length ? rieles(conCosto.map(function (x) { return { n: x.nombre, v: x.costo30_usd, t: usd(x.costo30_usd) }; })) : '<p class="nada" style="margin-top:12px">Sin gasto.</p>') + '</div>' +
      '<div class="caja"><h3>Últimos cobros</h3><div class="lineas">' + (P.ultimos.length ? P.ultimos.map(function (x) { return par(fecha(x.dia) + ' · ' + esc(x.que), x.moneda === 'CRC' ? crc(x.monto) : usd(x.monto)); }).join('') : '<p class="nada">Todavía no hay ningún cobro real.</p>') +
      P.sin_clasificar.map(function (x) { return par(fecha(x.dia) + ' · ' + esc(x.que) + ', sin sumar', dinero(x)); }).join('') +
      P.fallidos.slice(0, 5).map(function (x) { return par(fecha(x.dia) + ' · Cobro fallido', dinero(x)); }).join('') + '</div></div></div></section>';

    var pp = T.prueba_a_pago;
    h += '<section id="tiendas"><div class="titulo"><h2>Tiendas</h2><p class="gris chico">' + [T.de_prueba_suyas ? num(T.de_prueba_suyas) + ' cuentas de prueba suyas quedan fuera' : '', T.sin_verificar ? num(T.sin_verificar) + ' sin verificar el correo' : ''].filter(Boolean).join(' · ') + '</p></div><div class="rejilla">' +
      [['En total', T.total], ['Pagando', T.pagando], ['En prueba', T.prueba], ['Plan Gratis', T.gratis], ['Sin tarjeta', T.sin_tarjeta], ['Cobro fallando', T.falla], ['Canceladas', T.canceladas]].map(function (x) { return '<div class="caja dato"><span>' + x[0] + '</span><b>' + num(x[1]) + '</b></div>'; }).join('') +
      '<div class="caja dato"><span>De prueba a pagar</span><b>' + (pp.pct == null ? '—' : pp.pct + ' %') + '</b><small>' + (pp.pct == null ? 'sin datos: ninguna prueba ha vencido' : pp.convirtieron + ' de ' + pp.vencidas + ' pruebas vencidas') + '</small></div></div>';
    h += '<div class="dos"><div class="caja grafico"><h3>Altas por día</h3>' + barras(T.altas, function (x) { return x.n; }, function (x) { return fecha(x.dia) + ': ' + x.n + (x.n === 1 ? ' alta' : ' altas'); }, 'Ninguna tienda nueva en 30 días.') + '</div>' +
      '<div class="caja"><h3>De dónde vienen</h3>' + rieles(T.origenes.map(function (x) { return { n: ORIGEN[x.origen], v: x.n, t: num(x.n) }; })) + '<p class="gris chico" style="margin-top:14px">WhatsApp y Kommo solo se reconocen si el enlace lleva la marca de origen.</p></div></div>';
    if (T.lista.length) h += '<div class="caja" style="margin-top:12px"><h3>Las más nuevas</h3><div class="lineas">' + T.lista.slice(0, 12).map(function (t) { return par(esc(t.nombre) + ' · ' + fecha(t.alta), ESTADO[t.estado]); }).join('') + '</div></div>';
    h += '</section>';

    h += '<section id="embudo"><div class="titulo"><h2>Embudo</h2><div class="acciones"><button class="chip" data-v="7">7 días</button><button class="chip" data-v="30">30 días</button></div></div>' +
      '<div class="dos" style="margin-top:0"><div class="caja"><h3>De la visita al primer pago</h3><div id="embudo-datos"></div><p class="gris chico" style="margin-top:14px">Visitas y «Probar» solo se miden en la página de Closer y las de rubro, e incluyen las suyas. Las cuentas se crean también por otros caminos.</p></div>' +
      '<div class="caja grafico"><h3>Visitas medidas por día</h3>' + barras(d.visitas, function (x) { return x.n; }, function (x) { return fecha(x.dia) + ': ' + x.n + (x.n === 1 ? ' visita' : ' visitas'); }, 'Sin visitas medidas.') + '</div></div></section>';

    var enVenta = d.productos.filter(function (x) { return !x.pronto; }).length;
    var orden = d.productos.slice().sort(function (a, b) { return (a.pronto - b.pronto) || (b.activos - a.activos) || (b.vivo - a.vivo); });
    h += '<section id="productos"><div class="titulo"><h2>Productos</h2><p class="gris chico">' + enVenta + ' en venta · ' + (d.productos.length - enVenta) + ' en «Muy pronto»</p></div><p class="gris chico" style="margin-bottom:12px">Toque un producto para ver el detalle. La nota es sobre 10, de lo publicado.</p><div class="productos">' +
      orden.map(function (x) {
        var sello = x.pronto ? 'pronto">Muy pronto' : x.id === 'kommo' ? 'cotiza">Se cotiza' : 'venta">En venta';
        return '<details class="caja prod" data-p="' + x.id + '"' + (abiertos[x.id] ? ' open' : '') + '><summary><b class="puntaje">' + num(x.vivo, 1) + '</b><span class="quien"><b>' + esc(x.nombre) + '</b><span class="gris chico">' + num(x.activos) + (x.activos === 1 ? ' tienda' : ' tiendas') + ' · ' + usd(x.costo30_usd) + ' de IA</span></span><span class="sello ' + sello + '</span></summary>' +
          '<div class="lineas">' + par('Tiendas activas', num(x.activos)) + par('Uso de tiendas, 30 días', x.uso30 == null ? 'sin datos' : num(x.uso30) + ' ' + esc(x.usoEs)) +
          (x.casa30 ? par('En su propia web, 30 días', num(x.casa30) + ' ' + esc(x.usoEs)) : '') + par('Costo de IA, 30 días', usd(x.costo30_usd)) + par('Cobrado, 30 días', grande(x.cobrado30.total_usd, x.cobrado30.total_crc)) +
          par('Nota publicada', num(x.vivo, 1) + ' de 10') + (x.borrador != null ? par('Nota sin publicar', num(x.borrador, 1) + ' de 10') : '') + '</div><p class="gris chico" style="margin-top:8px">Se calificó: ' + esc(x.mide) + '.</p></details>';
      }).join('') + '</div><p class="gris chico" style="margin-top:12px">El costo incluye sus pruebas. Las notas son las del revisor del 1 y 2 de diciembre y no se recalculan solas.</p></section>';

    h += '<section id="salud"><div class="titulo"><h2>Salud</h2><p class="gris chico">revisada al abrir</p></div><div class="dos" style="margin-top:0"><div class="caja lista">' +
      d.salud.servicios.map(function (s) { return '<div class="estado ' + (s.ok ? 'bien' : 'mal') + '"><em>' + (s.ok ? '✓' : '!') + '</em><p><b>' + esc(s.nombre) + '</b> · ' + (s.ok ? 'bien' : 'con falla') + '<br><span class="gris chico">' + esc(s.nota ? s.nota + ' · ' : '') + num(s.ms) + ' ms</span></p></div>'; }).join('') +
      '</div><div class="caja lista"><h3>Alertas</h3>' + (d.salud.alertas.length ? d.salud.alertas.map(function (a) { return '<div class="estado ' + a.nivel + '"><em>' + (a.nivel === 'mal' ? '!' : '?') + '</em><p>' + esc(a.texto) + '</p></div>'; }).join('') : '<p class="nada">Nada pendiente.</p>') + '</div></div></section>';

    var cuando = new Date(d.actualizado).toLocaleString('es-CR', { timeZone: 'America/Costa_Rica', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    h += '<div class="pie"><p>Leído el ' + esc(cuando) + '. Se actualiza solo cada 5 minutos.</p><p>' + (d.cambio ? 'Tipo de cambio: ₡' + num(d.cambio.valor, 2) + ' por dólar, venta de Hacienda.' : 'Hacienda no contestó el tipo de cambio: las cifras van en dólares.') + '</p><p>«Queda» es lo cobrado menos reembolsos e IA. No resta comisiones de ONVO, anuncios ni mercadería, porque todavía no se miden aquí.</p></div>';
    $('tablero').innerHTML = h;
    pintarEmbudo();
  }

  function ver(dentro) {
    $('entrada').hidden = dentro; $('tablero').hidden = !dentro; $('acciones').hidden = !dentro;
    if (!dentro) { clearInterval(reloj); reloj = null; datos = null; $('tablero').innerHTML = ''; }
  }

  function cargar() {
    if (!datos) $('tablero').innerHTML = '<p class="cargando">Leyendo su negocio…</p>';
    $('refrescar').textContent = 'Leyendo…';
    return fetch(API + '/api/tablero', { headers: { Authorization: 'Bearer ' + sesion } }).then(function (r) {
      if (r.status === 401) { sesion = ''; guardar(''); ver(false); $('aviso').textContent = 'Entre de nuevo.'; return; }
      if (!r.ok) throw new Error();
      return r.json().then(function (d) { datos = d; var y = scrollY; pintar(); scrollTo({ top: y, behavior: 'instant' }); });
    }).catch(function () {
      var t = '<div class="franja">No se pudo leer. ' + (datos ? 'Lo que ve es de la lectura anterior.' : 'Toque Actualizar.') + '</div>';
      if (!datos) $('tablero').innerHTML = t; else if (!document.querySelector('.franja')) $('tablero').insertAdjacentHTML('afterbegin', t);
    }).then(function () { $('refrescar').textContent = 'Actualizar'; });
  }

  function entrar() { ver(true); cargar(); if (!reloj) reloj = setInterval(function () { if (!document.hidden) cargar(); }, 300000); }

  function enviar(ruta, cuerpo) {
    return fetch(API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json(); }).catch(function () { return { error: 'No hay conexión. Intente de nuevo.' }; });
  }
  function ocupado(f, si) { f.querySelector('.boton').disabled = si; }

  $('f1').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this; ocupado(f, true); $('aviso').textContent = '';
    enviar('/api/codigo', { correo: $('correo').value }).then(function (r) {
      ocupado(f, false);
      if (r.error) { $('aviso').textContent = r.error; return; }
      f.hidden = true; $('f2').hidden = false; $('codigo').value = r.codigo_local || ''; $('codigo').focus();
      $('aviso').textContent = r.codigo_local ? 'Prueba local: el código ya está puesto.' : 'Si es el correo del dueño, el código llega en un momento.';
    });
  });
  $('f2').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this; ocupado(f, true);
    enviar('/api/entrar', { codigo: $('codigo').value }).then(function (r) {
      ocupado(f, false);
      if (!r.sesion) { $('aviso').textContent = r.error || 'No se pudo entrar.'; return; }
      sesion = r.sesion; guardar(sesion); $('aviso').textContent = ''; f.hidden = true; $('f1').hidden = false; entrar();
    });
  });
  $('otro').addEventListener('click', function () { $('f2').hidden = true; $('f1').hidden = false; $('aviso').textContent = ''; });
  $('refrescar').addEventListener('click', cargar);
  $('salir').addEventListener('click', function () {
    fetch(API + '/api/salir', { method: 'POST', headers: { Authorization: 'Bearer ' + sesion } }).catch(function () {});
    sesion = ''; guardar(''); ver(false);
  });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) { ventana = b.dataset.v; pintarEmbudo(); } });

  document.addEventListener('toggle', function (e) { var p = e.target.getAttribute && e.target.getAttribute('data-p'); if (p) abiertos[p] = e.target.open; }, true);

  // Globo sobre cada barra: con el mouse o con el dedo.
  var globo = $('globo');
  function mostrar(e) {
    var t = e.target.closest && e.target.closest('[data-g]');
    if (!t) { globo.hidden = true; return; }
    globo.textContent = t.getAttribute('data-g'); globo.hidden = false;
    globo.style.left = Math.max(8, Math.min(innerWidth - globo.offsetWidth - 8, e.clientX - globo.offsetWidth / 2)) + 'px';
    globo.style.top = Math.max(8, e.clientY - globo.offsetHeight - 14) + 'px';
  }
  document.addEventListener('pointermove', mostrar);
  document.addEventListener('pointerdown', mostrar);
  addEventListener('scroll', function () { globo.hidden = true; }, { passive: true });

  if (sesion) entrar(); else ver(false);
})();
