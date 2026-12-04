(function () {
  // No se deja meter dentro de otra página.
  if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) {} return; }
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = LOCAL ? 'http://localhost:8895' : 'https://innova-labs-dueno.innovazone-cr.workers.dev';
  var $ = function (id) { return document.getElementById(id); };
  /* Con «recordar este equipo» la sesión queda guardada; sin eso, se borra al cerrar la pestaña. */
  function leerDe(donde, k) { try { return window[donde].getItem(k) || ''; } catch (e) { return ''; } }
  function ponerEn(donde, k, v) { try { v ? window[donde].setItem(k, v) : window[donde].removeItem(k); } catch (e) {} }
  var guardar = function (v, dura) { ponerEn('localStorage', 'labs_dueno', dura ? v : ''); ponerEn('sessionStorage', 'labs_dueno', dura ? '' : v); };
  var sesion = leerDe('sessionStorage', 'labs_dueno') || leerDe('localStorage', 'labs_dueno'), reto = '';
  var datos = null, reloj = null, fallo = false, abiertos = {};
  // Lo que usted va escogiendo en pantalla.
  var ver_ = { periodo: 'mes', metrica: '', embudo: '30', tiendas: 'todas', productos: 'todos', qt: '', qp: '' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function num(n, d) { return Number(n || 0).toLocaleString('es-CR', { maximumFractionDigits: d || 0 }); }
  function usd(n) { n = Number(n || 0); var d = n && Math.abs(n) < 1 ? (Math.abs(n) < 0.001 ? 4 : 3) : 2; return (n < 0 ? '−' : '') + 'US$' + Math.abs(n).toLocaleString('es-CR', { minimumFractionDigits: n ? 2 : 0, maximumFractionDigits: n ? d : 0 }); }
  function crc(n) { if (n == null) return 'sin tipo de cambio'; return (n < -0.5 ? '−' : '') + '₡' + num(Math.abs(n)); }
  function grande(u, c) { if (c == null) return usd(u); if (c && Math.abs(c) < 10) return 'casi ₡0'; return crc(c); }
  function dinero(x) { return x.moneda === 'CRC' ? crc(x.monto) : x.moneda ? usd(x.monto) : num(x.monto, 2) + ' sin moneda'; }
  /* La plata de la gráfica va en colones si hay tipo de cambio, para que el eje quede en números redondos. */
  function enGrafica(u) { return datos.cambio ? u * datos.cambio.valor : u; }
  function plataTexto(v) { return datos.cambio ? crc(v) : usd(v); }
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
  function fecha(d) { var p = String(d).split('-'); return Number(p[2]) + ' ' + MES[Number(p[1]) - 1]; }
  function plural(n, uno, varios) { return num(n) + ' ' + (n === 1 ? uno : varios); }
  function suma(l, f) { return l.reduce(function (s, x) { return s + f(x); }, 0); }

  var ICONOS = {
    inicio: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    plata: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    tiendas: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-5h6v5"/>',
    productos: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
    embudo: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    salud: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    grafica: '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 4-6"/>',
    regalos: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C8 7 7 3 9.5 3S12 7 12 7zm0 0c4 0 5-4 2.5-4S12 7 12 7z"/>',
    supply: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/><path d="M8 13.5l2 2 4-4"/>'
  };
  function icono(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONOS[n] + '</svg>'; }
  var SECCIONES = [['inicio', 'Inicio'], ['regalos', 'Regalos'], ['supply', 'Supply'], ['plata', 'Plata'], ['tiendas', 'Tiendas'], ['productos', 'Productos'], ['embudo', 'Embudo'], ['salud', 'Salud']];
  // #supply-M123 (el botón del aviso de Telegram) abre Supply con ese pedido marcado.
  function seccion() { var s = location.hash.slice(1).replace(/^supply-M\d+$/, 'supply'); return SECCIONES.some(function (x) { return x[0] === s; }) ? s : 'inicio'; }
  function pedidoMarcado() { var m = /^#supply-M(\d+)$/.exec(location.hash); return m ? Number(m[1]) : 0; }
  // Supply (3-dic): pedidos de mayoreo por confirmar. Se confirman con esta misma sesión, sin clave aparte.
  var supply = null, confirmando = {};
  function cuando(iso) {
    var h = Math.round((new Date(iso) - Date.now()) / 3600000);
    if (h <= 0) return 'vence ya';
    return h < 24 ? 'vence en ' + plural(h, 'hora', 'horas') : 'vence en ' + plural(Math.round(h / 24), 'día', 'días');
  }
  function tarjetaPedido(p) {
    var encargo = p.lineas.some(function (l) { return l.encargo; });
    var marcado = p.id === pedidoMarcado();
    var urgente = p.vence_en && new Date(p.vence_en) - Date.now() < 24 * 3600000;
    return '<div class="tarjeta pedidoSupply' + (marcado ? ' marcado' : '') + '" id="supply-M' + p.id + '"><div class="dentro">' +
      '<div class="encima"><h2>Pedido M' + p.id + '</h2><b>' + crc(p.total) + '</b></div>' +
      '<p class="sub">' + esc(p.tienda) + ' · ' + (p.tipo === 'dropship' ? 'a su cliente' : 'por mayor') + (p.canton ? ' · ' + esc(p.canton) : '') + '</p>' +
      '<ul class="lineasSupply">' + p.lineas.map(function (l) { return '<li>' + num(l.cantidad) + ' × ' + esc(l.titulo) + (l.encargo ? ' <em class="ojo">por encargo</em>' : ' <em>en bodega</em>') + '</li>'; }).join('') + '</ul>' +
      (p.revisar && p.revisar.length ? '<p class="sub alerta">Pregunte al proveedor antes: ' + esc(p.revisar.join(', ')) + '.</p>' : p.listo && encargo ? '<p class="sub">✅ El catálogo de hoy lo tiene.</p>' : '') +
      (p.vence_en ? '<p class="sub' + (urgente ? ' alerta' : '') + '">' + (encargo ? 'Confirme que lo consigue: ' : 'Confirme existencia: ') + cuando(p.vence_en) + '. Si no, se cancela solo y la plata vuelve a la tienda.</p>' : '') +
      '<button type="button" class="boton" data-confirmar="' + p.id + '"' + (confirmando[p.id] ? ' disabled' : '') + '>' + (confirmando[p.id] ? 'Confirmando…' : 'Confirmar y despachar') + '</button>' +
      '</div></div>';
  }

  function tarjeta(titulo, cuerpo) { return '<div class="tarjeta"><div class="dentro"><div class="encima"><h2>' + titulo + '</h2></div>' + cuerpo + '</div></div>'; }
  function tarjetaLista(titulo, filas, extra) { return '<div class="tarjeta"><div class="dentro" style="padding-bottom:6px"><div class="encima" style="margin:0"><h2>' + titulo + '</h2>' + (extra || '') + '</div></div><div class="lista">' + filas + '</div></div>'; }
  function tarjetaLinea(titulo, grafica) { return '<div class="tarjeta"><div class="dentro" style="padding-bottom:0"><h2>' + titulo + '</h2></div>' + grafica + '</div>'; }
  function vacio(ico, titulo, texto) { return '<div class="vacio"><span class="dibujo">' + icono(ico) + '</span><h2>' + titulo + '</h2><p>' + texto + '</p></div>'; }
  function par(a, b, clase) { return '<div class="par' + (clase ? ' ' + clase : '') + '"><span>' + a + '</span><b>' + b + '</b></div>'; }
  function fila(o) {
    return (o.href ? '<a href="' + o.href + '">' : '<div>') + (o.punto ? '<span class="punto ' + o.punto + '">' + o.signo + '</span>' : '') + '<span class="texto"><b>' + o.titulo + '</b>' + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</span>' +
      (o.valor ? '<span class="valor">' + o.valor + '</span>' : '') + (o.sello || '') + (o.href ? '<span class="flecha">›</span></a>' : '</div>');
  }
  function metrica(a) { return '<div class="metrica"><span>' + a[0] + '</span><b>' + a[1] + '</b><small>' + a[2] + '</small></div>'; }
  function botones(grupo, lista, clase) {
    return '<div class="' + clase + '">' + lista.map(function (x) { return '<button type="button" data-k="' + grupo + '" data-x="' + x[0] + '" aria-pressed="' + (ver_[grupo] === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function rieles(items) {
    var max = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([0]));
    return '<div class="filas">' + items.map(function (x) {
      return '<div>' + par(esc(x.n), x.t) + '<div class="riel"><i style="width:' + (max > 0 && x.v > 0 ? Math.max(1.5, x.v / max * 100) : 0) + '%"></i></div></div>';
    }).join('') + '</div>';
  }

  /* Línea con área: una sola serie, con guías, eje y lectura al pasar el dedo. */
  function techo(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : 10) * p; }
  function linea(serie, m) {
    var valor = m.v, max = Math.max.apply(null, serie.map(valor));
    if (!(max > 0)) return '<div class="grafico">' + vacio('grafica', m.vacio[0], m.vacio[1]) + '</div>';
    var tope = techo(max), n = serie.length, paso = 100 / Math.max(1, n - 1), X = function (i) { return i * paso; }, Y = function (v) { return 100 - v / tope * 100; };
    var pts = serie.map(function (x, i) { return X(i).toFixed(2) + ' ' + Y(valor(x)).toFixed(2); }).join('L');
    var guias = [0, 50, 100].map(function (y) { return '<line class="guia" x1="0" x2="100" y1="' + y + '" y2="' + y + '" vector-effect="non-scaling-stroke"/>'; }).join('');
    var toca = serie.map(function (x, i) { return '<rect class="toca" x="' + (X(i) - paso / 2) + '" y="0" width="' + paso + '" height="100" data-g="' + esc(fecha(x.dia) + ': ' + m.f(valor(x))) + '" data-px="' + X(i) + '" data-py="' + Y(valor(x)) + '"/>'; }).join('');
    return '<div class="grafico"><div class="lienzo">' + [[tope, 0], [tope / 2, 50], [0, 100]].map(function (g) { return '<span class="marcay" style="top:' + g[1] + '%">' + esc(m.eje(g[0])) + '</span>'; }).join('') +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="' + esc(m.n + ' en ' + n + ' días, máximo ' + m.f(max)) + '">' + guias +
      '<path class="area" d="M0 100L' + pts + 'L100 100Z"/><path class="linea" d="M' + pts + '" vector-effect="non-scaling-stroke"/>' + toca + '</svg><div class="cursor" hidden><i></i></div></div>' +
      '<div class="eje"><span>' + fecha(serie[0].dia) + '</span><span>' + fecha(serie[Math.floor((n - 1) / 2)].dia) + '</span><span>' + fecha(serie[n - 1].dia) + '</span></div></div>';
  }

  var PERIODOS = [['hoy', 'Hoy'], ['semana', '7 días'], ['mes', 'Este mes']];
  function diasDe(p) { return p === 'hoy' ? 1 : p === 'semana' ? 7 : Number(datos.hoy.slice(8)); }
  function rotulo() { return ver_.periodo === 'hoy' ? 'hoy' : ver_.periodo === 'semana' ? 'en 7 días' : 'este mes'; }
  /* Las gráficas muestran al menos 7 días: un solo punto no dice nada. */
  function recorte(serie) { return serie.slice(-Math.max(7, diasDe(ver_.periodo))); }

  function rango(s) { return 'la gráfica muestra los últimos ' + s.length + ' días'; }

  var METRICAS = {
    cobrado: { n: 'Cobrado', v: function (x) { return enGrafica(x.cobrado_usd); }, f: plataTexto, eje: plataTexto, vacio: ['Aún no hay cobros', 'Cuando una tienda pague, aquí verá la línea subir.'] },
    ia: { n: 'Costo de IA', v: function (x) { return x.ia_usd; }, f: usd, eje: usd, vacio: ['Sin gasto de IA', 'No se ha gastado en IA en estos días.'] },
    altas: { n: 'Tiendas nuevas', v: function (x) { return x.n; }, f: function (v) { return plural(v, 'alta', 'altas'); }, eje: function (v) { return num(v, 1); }, vacio: ['Aún no hay tiendas nuevas', 'Aquí aparece cada tienda que cree su cuenta.'] },
    visitas: { n: 'Visitas', v: function (x) { return x.n; }, f: function (v) { return plural(v, 'visita', 'visitas'); }, eje: function (v) { return num(v, 1); }, vacio: ['Sin visitas todavía', 'Se cuentan en la página de Closer y en las de rubro.'] }
  };
  function serieDe(k) { return k === 'altas' ? datos.tiendas.altas : k === 'visitas' ? datos.visitas : datos.plata.serie; }

  function notaBaja(x) { return !x.pronto && x.id !== 'kommo' && x.vivo < 7; }
  function porHacer() {
    var l = datos.salud.alertas.map(function (a) { return fila({ punto: a.nivel === 'mal' ? 'mal' : 'ojo', signo: '!', titulo: esc(a.texto), href: '#salud' }); });
    var bajos = datos.productos.filter(notaBaja).length;
    if (bajos) l.push(fila({ punto: 'ojo', signo: '★', titulo: plural(bajos, 'producto en venta con nota baja', 'productos en venta con nota baja'), sub: 'Menos de 7 sobre 10. Conviene verlo antes de pautar.', href: '#productos' }));
    if (!datos.tiendas.total) l.unshift(fila({ punto: 'info', signo: '→', titulo: 'Conseguir la primera tienda', sub: 'Vea cuántas visitas llegan y dónde se quedan.', href: '#embudo' }));
    return l.length ? l.join('') : fila({ punto: 'bien', signo: '✓', titulo: 'Todo al día', sub: 'No hay nada que atender.' });
  }

  /* Regalos (4-dic): productos activos sin tarjeta. Lo escrito en el formulario se guarda aquí: un refresco no lo borra. */
  var regalos = null, form = { correo: '', productos: {}, dias: '30', llave: '', confirmar: false, enviando: false }, porQuitar = 0, resultado = null;
  function llaveNueva() { var a = new Uint8Array(12); crypto.getRandomValues(a); return 'rg-' + [].map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function fechaDe(f) { return new Date(f).toLocaleDateString('es-CR', { timeZone: 'America/Costa_Rica', day: 'numeric', month: 'short', year: 'numeric' }); }
  function nombresDe(l) { return l.map(function (p) { return p.nombre; }).join(', '); }
  var ESTADO_REGALO = { reemplazado: ['Pagó encima', 'bien'], activo: ['Activo', 'bien'], vencido: ['Venció', ''], quitado: ['Quitado', ''] };
  function formularioRegalo() {
    var escogidos = regalos.productos.filter(function (p) { return form.productos[p.clave]; });
    return '<div class="tarjeta"><div class="dentro"><form id="fRegalo" class="regalo">' +
      '<label for="rCorreo">Correo de la persona</label><input id="rCorreo" type="email" data-f="correo" value="' + esc(form.correo) + '" placeholder="nombre@correo.com" autocomplete="off" required>' +
      '<span class="rotulo">Qué le regala</span>' + fichas(regalos.productos.filter(function (p) { return FUNCIONES.indexOf(p.clave) < 0; })) +
      '<details class="sueltas"' + (abiertos.sueltas ? ' open' : '') + ' data-p="sueltas"><summary>Funciones sueltas de Closer</summary><p class="gris chico">Solo para quien ya tiene Closer. Closer Inicio ya las trae.</p>' + fichas(regalos.productos.filter(function (p) { return FUNCIONES.indexOf(p.clave) >= 0; })) + '</details>' +
      '<span class="rotulo">Por cuánto tiempo</span>' + botonesDias() +
      '<p class="gris chico">' + (escogidos.length ? 'Le regala ' + esc(nombresDe(escogidos)) + (form.dias === '0' ? ', para siempre.' : ', por ' + form.dias + ' días.') : 'Escoja al menos un producto.') + ' No pone tarjeta y no se le cobra nada.</p>' +
      (resultado ? '<div class="franja ' + (resultado.bien ? 'bien' : '') + '" role="status">' + esc(resultado.texto) + '</div>' : '') +
      '<button class="boton"' + (form.enviando ? ' disabled' : '') + '>' + (form.enviando ? 'Regalando…' : form.confirmar ? 'Sí, regalar otro' : 'Regalar') + '</button></form></div></div>';
  }
  var FUNCIONES = ['vendedor', 'seguimiento', 'recompra', 'atencion', 'cobro', 'conexion', 'reporte', 'ubicacion', 'panel'];
  function fichas(l) { return '<div class="fichas">' + l.map(function (p) { return '<button type="button" class="ficha" data-prod="' + esc(p.clave) + '" aria-pressed="' + Boolean(form.productos[p.clave]) + '"' + (p.pronto ? ' disabled' : '') + '>' + esc(p.nombre) + (p.pronto ? ' <small>muy pronto</small>' : '') + '</button>'; }).join('') + '</div>'; }
  function botonesDias() { return '<div class="periodos">' + [['30', '30 días'], ['90', '90 días'], ['0', 'Para siempre']].map(function (x) { return '<button type="button" data-dias="' + x[0] + '" aria-pressed="' + (form.dias === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function filaRegalo(r) {
    var e = ESTADO_REGALO[r.estado], k = 'r:' + r.id, vivo = r.estado === 'activo';
    var hasta = r.hasta ? fechaDe(r.hasta) : 'para siempre';
    var uso = r.uso.length ? r.uso.map(function (u) { return (u.n == null ? 'sin datos de ' : num(u.n) + ' ') + u.que; }).join(' · ') : 'sin datos de uso';
    return '<details data-p="' + k + '"' + (abiertos[k] ? ' open' : '') + '><summary><span class="texto"><b>' + esc(r.correo) + '</b><small>' + esc(nombresDe(r.productos)) + ' · ' + (vivo ? (r.hasta ? 'hasta ' + hasta : hasta) : 'terminó ' + fechaDe(r.terminado)) + '</small></span><span class="sello ' + e[1] + '">' + e[0] + '</span><span class="flecha">›</span></summary><div class="detalle sola">' +
      par('Productos', esc(nombresDe(r.productos))) + par('Desde', fechaDe(r.desde)) + par('Hasta', hasta) + par('Uso desde el regalo', esc(uso)) + (r.tienda ? par('Tienda', esc(r.tienda)) : '') +
      par('Entró a su cuenta', r.entro ? 'sí' : 'todavía no') + par('Correo del regalo', r.correo_enviado ? 'enviado' : 'sin salir todavía') +
      (vivo ? '<div class="botonera"><button type="button" class="secundario" data-reenviar="' + r.id + '">Reenviar correo</button><button type="button" class="secundario peligro" data-quitar="' + r.id + '">' + (porQuitar === r.id ? 'Tocar otra vez para quitar' : 'Quitar') + '</button></div>' : '') + '</div></details>';
  }

  // Varios de un toque: solo los que el catálogo de hoy asegura. El primer toque pregunta, el segundo confirma.
  var variosPor = false, variosYendo = false;
  function listosSupply() { return supply && supply.pedidos ? supply.pedidos.filter(function (p) { return p.listo; }).map(function (p) { return p.id; }) : []; }
  function botonVarios() {
    var n = listosSupply().length;
    if (n < 2) return '';
    return '<div class="tarjeta pedidoSupply"><div class="dentro"><button type="button" class="boton" data-varios' + (variosYendo ? ' disabled' : '') + '>' + (variosYendo ? 'Confirmando…' : variosPor ? 'Tocar otra vez para confirmar ' + num(n) : 'Confirmar los ' + num(n) + ' que el catálogo tiene') + '</button><p class="sub">Los demás quedan abajo para preguntar uno por uno.</p></div></div>';
  }
  function textoCompras(c) {
    return c.productos.map(function (p) {
      var en = p.pedidos.map(function (x) { return 'M' + x.id + (p.pedidos.length > 1 ? ' ' + x.cantidad : ''); }).join(', ');
      return (p.comprar ? 'Comprar ' + p.comprar : 'De bodega ' + p.de_bodega) + ' · ' + p.titulo + (p.comprar && p.de_bodega ? ' · y ' + p.de_bodega + ' de bodega' : '') + ' · para ' + en;
    }).join('\n');
  }
  function tarjetaCompras() {
    var c = supply && supply.compras;
    if (!c || !c.productos.length) return '';
    return '<div class="tarjeta pedidoSupply"><div class="dentro"><div class="encima"><h2>Comprar y alistar</h2><b>' + plural(c.pedidos, 'pedido', 'pedidos') + '</b></div>' +
      (c.catalogo_vigente ? '' : '<p class="sub alerta">El catálogo está viejo: revise la bodega antes de comprar.</p>') +
      '<ul class="lineasSupply">' + textoCompras(c).split('\n').map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="secundario" data-copiar-compras>Copiar la lista</button></div></div>';
  }
  function confirmarVarios() {
    var ids = listosSupply();
    variosYendo = true; variosPor = false; pintar();
    fetch(API + '/api/supply/confirmar', { method: 'POST', headers: { Authorization: 'Bearer ' + sesion, 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ids }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (x) {
        if (x.s === 401) { sesion = ''; guardar(''); mostrar(false); ir('fEntrar'); avisar('Su sesión terminó. Entre de nuevo.', true); return; }
        var q = x.d.quedaron || [];
        if (x.d.confirmados) nota(plural(x.d.confirmados.length, 'pedido confirmado', 'pedidos confirmados') + (q.length ? '. Quedaron ' + q.length + ': ' + q[0].motivo : '. Las tiendas ya fueron avisadas.'), q.length > 0);
        else nota(x.d.error || 'No se pudo confirmar.', true);
      })
      .catch(function () { nota('No se pudo confirmar. Revise su internet y mire cuáles quedaron.', true); })
      .then(function () { variosYendo = false; return cargarSupply(); });
  }
  document.addEventListener('click', function (e) {
    var v = e.target.closest && e.target.closest('[data-varios]');
    if (v && !v.disabled) { if (variosPor) confirmarVarios(); else { variosPor = true; pintar(); setTimeout(function () { if (variosPor) { variosPor = false; pintar(); } }, 6000); } return; }
    var c = e.target.closest && e.target.closest('[data-copiar-compras]');
    if (c && supply && supply.compras) { var t = textoCompras(supply.compras); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { nota('Lista copiada.'); }, function () { prompt('Copie la lista', t); }); else prompt('Copie la lista', t); }
  });

  var vistas = {
    regalos: function () {
      if (!regalos) return '<div class="cabeza"><h1>Regalos</h1></div><div class="pila" aria-label="Leyendo regalos"><div class="esqueleto" style="height:260px"></div></div>';
      if (!regalos.conectado) return vacio('regalos', 'Regalos no está conectado', 'Falta enlazar el tablero con el cobro.');
      if (regalos.error) return '<div class="franja">' + esc(regalos.error) + '</div>';
      return '<div class="cabeza"><h1>Regalos</h1><span class="gris chico">' + num(regalos.activos) + ' activos de ' + num(regalos.tope) + ' · no cuentan como venta</span></div><div class="dos parejas">' + formularioRegalo() +
        '<div class="tarjeta"><div class="dentro" style="padding-bottom:6px"><h2>Quién tiene regalo</h2></div><div class="lista">' + (regalos.regalos.length ? regalos.regalos.map(filaRegalo).join('') : vacio('regalos', 'Todavía no ha regalado nada', 'Cuando regale un producto, aquí ve quién lo tiene, hasta cuándo y cuánto lo usa.')) + '</div></div></div>';
    },
    supply: function () {
      if (!supply) return '<div class="pila" aria-label="Leyendo Supply"><div class="esqueleto"></div></div>';
      if (!supply.conectado) return vacio('supply', 'Supply no está conectado', 'Falta enlazar el tablero con el cobro de Supply.');
      if (supply.error) return '<div class="franja">' + esc(supply.error) + '</div>';
      if (!supply.pedidos.length) return (tarjetaCompras() ? '<div class="pila">' + tarjetaCompras() + '</div>' : '') + vacio('supply', 'Nada por confirmar', 'Cuando una tienda pague un pedido de Supply, aparece aquí para que confirme y se despache.');
      return '<div class="pila">' + botonVarios() + supply.pedidos.map(tarjetaPedido).join('') + tarjetaCompras() + '</div>';
    },
    inicio: function () {
      var d = datos, t = d.plata[ver_.periodo];
      // Mientras no entre plata, Inicio abre en las visitas: una gráfica con algo que ver.
      var elegida = ver_.metrica || (d.plata.serie.some(function (x) { return x.cobrado_usd > 0; }) ? 'cobrado' : 'visitas');
      var altas = suma(d.tiendas.altas.slice(-diasDe(ver_.periodo)), function (x) { return x.n; });
      var visitas = suma(d.visitas.slice(-diasDe(ver_.periodo)), function (x) { return x.n; });
      var cuatro = [['cobrado', 'Cobrado', grande(t.cobrado.total_usd, t.cobrado.total_crc), 'queda ' + grande(t.neta_usd, t.neta_crc)], ['ia', 'Costo de IA', usd(t.ia_usd), 'incluye sus pruebas'],
        ['altas', 'Tiendas nuevas', num(altas), num(d.tiendas.pagando) + ' pagando de ' + num(d.tiendas.total)], ['visitas', 'Visitas', num(visitas), ver_.periodo === 'hoy' ? 'en las páginas medidas' : 'sumadas día por día']];
      var arriba = d.productos.slice().sort(function (a, b) { return (b.activos - a.activos) || ((b.uso30 || 0) - (a.uso30 || 0)) || (b.casa30 - a.casa30) || (b.costo30_usd - a.costo30_usd); }).slice(0, 4);
      var malas = d.salud.alertas.filter(function (a) { return a.nivel === 'mal'; }).length, avisos = d.salud.alertas.length - malas;
      return '<div class="cabeza">' + botones('periodo', PERIODOS, 'periodos') + '<a href="#salud" class="sello ' + (malas ? 'mal">' + plural(malas, 'falla', 'fallas') : avisos ? 'ojo">' + num(avisos) + ' por revisar' : 'bien">Todo bien') + '</a></div>' +
        '<div class="pila"><div class="tarjeta"><div class="metricas">' + cuatro.map(function (c) { return '<button type="button" class="metrica" data-k="metrica" data-x="' + c[0] + '" aria-pressed="' + (elegida === c[0]) + '"><span>' + c[1] + '</span><b>' + c[2] + '</b><small>' + c[3] + '</small></button>'; }).join('') + '</div>' +
        '<p class="gris chico rango">' + METRICAS[elegida].n + ' por día · ' + rango(recorte(serieDe(elegida))) + '</p>' + linea(recorte(serieDe(elegida)), METRICAS[elegida]) + '</div>' +
        '<div class="dos">' + tarjetaLista('Por hacer', porHacer()) +
        tarjetaLista('Productos', arriba.map(function (x) { return fila({ titulo: esc(x.nombre), sub: plural(x.activos, 'tienda', 'tiendas') + ' · ' + (x.casa30 ? plural(x.casa30, 'respuesta', 'respuestas') + ' en su web' : usd(x.costo30_usd) + ' de IA'), sello: sello(x), href: '#productos' }); }).join(''), '<a href="#productos">Ver los ' + d.productos.length + '</a>') + '</div></div>';
    },
    plata: function () {
      var d = datos, P = d.plata, t = P[ver_.periodo], T = d.tiendas;
      var resumen = par('Pagado en colones', crc(t.cobrado.crc)) + par('Pagado en dólares', usd(t.cobrado.usd)) + par('Total cobrado', grande(t.cobrado.total_usd, t.cobrado.total_crc)) +
        par('Costo de IA', '−' + usd(t.ia_usd)) + par('Reembolsos', d.reembolsos_conectados ? grande(t.reembolsos.total_usd, t.reembolsos.total_crc) : 'sin datos') +
        par('Queda ' + rotulo(), grande(t.neta_usd, t.neta_crc), 'total') + (t.mercaderia.crc ? par('Saldo de Supply, aparte', crc(t.mercaderia.crc)) : '');
      var conCosto = d.productos.filter(function (x) { return x.costo30_usd > 0; }).sort(function (a, b) { return b.costo30_usd - a.costo30_usd; });
      var movs = P.sin_clasificar.map(function (x) { return fila({ punto: 'ojo', signo: '?', titulo: esc(x.que), sub: fecha(x.dia) + ' · sin sumar', valor: dinero(x) }); })
        .concat(P.fallidos.slice(0, 8).map(function (x) { return fila({ punto: 'mal', signo: '!', titulo: 'Cobro fallido', sub: fecha(x.dia), valor: dinero(x) }); }))
        .concat(P.ultimos.map(function (x) { var m = x.que === 'Saldo de mercadería'; return fila({ punto: m ? 'info' : 'bien', signo: m ? '→' : '+', titulo: esc(x.que), sub: fecha(x.dia) + (m ? ' · mercadería, aparte de lo suyo' : ''), valor: dinero(x) }); }));
      return '<div class="cabeza"><h1>Plata</h1>' + botones('periodo', PERIODOS, 'periodos') + '</div><div class="pila">' +
        '<div class="tarjeta"><div class="metricas">' + [['Ingreso fijo al mes', grande(T.mrr.total_usd, T.mrr.total_crc), usd(T.mrr.total_usd) + ' de MRR' + (T.cancelan ? ' · ' + num(T.cancelan) + ' que cancelan, fuera' : '')],
          ['Cobrado ' + rotulo(), grande(t.cobrado.total_usd, t.cobrado.total_crc), usd(t.cobrado.total_usd)], ['Cobros fallidos', num(P.fallidos.length), 'en 30 días'],
          ['Reembolsos del mes', d.reembolsos_conectados ? grande(P.mes.reembolsos.total_usd, P.mes.reembolsos.total_crc) : '—', d.reembolsos_conectados ? 'devueltos' : 'sin datos de ONVO']].map(metrica).join('') + '</div></div>' +
        '<div class="dos parejas">' + tarjeta('Resumen', resumen) +
        tarjeta('Costo de IA por producto, 30 días', conCosto.length ? rieles(conCosto.map(function (x) { return { n: x.nombre, v: x.costo30_usd, t: usd(x.costo30_usd) }; })) + par('Total, 30 días', usd(d.costo_30_usd), 'total') : '<p class="gris">Sin gasto.</p>') + '</div>' +
        tarjetaLinea('Cobrado por día', linea(P.serie, METRICAS.cobrado)) +
        tarjetaLista('Movimientos', movs.length ? movs.join('') : vacio('plata', 'Todavía no hay cobros', 'El primer pago de una tienda aparece aquí con su fecha y monto.')) +
        '<div class="pie"><p>«Queda» es lo cobrado menos reembolsos e IA. No resta comisiones de ONVO, anuncios ni mercadería.</p></div></div>';
    },
    tiendas: function () {
      var T = datos.tiendas, pp = T.prueba_a_pago;
      return '<div class="cabeza"><h1>Tiendas</h1><span class="gris chico">' + [T.de_prueba_suyas ? plural(T.de_prueba_suyas, 'prueba suya fuera', 'pruebas suyas fuera') : '', T.sin_verificar ? num(T.sin_verificar) + ' sin verificar' : ''].filter(Boolean).join(' · ') + '</span></div><div class="pila">' +
        '<div class="tarjeta"><div class="metricas">' + [['En total', num(T.total), 'cuentas reales'], ['Pagando', num(T.pagando), 'hoy'], ['En prueba', num(T.prueba), 'con tarjeta'], ['De prueba a pagar', pp.pct == null ? '—' : pp.pct + ' %', pp.pct == null ? 'sin datos todavía' : pp.convirtieron + ' de ' + pp.vencidas]].map(metrica).join('') + '</div></div>' +
        '<div class="tarjeta">' + botones('tiendas', [['todas', 'Todas ' + num(T.total)], ['pagando', 'Pagando ' + num(T.pagando)], ['prueba', 'En prueba ' + num(T.prueba)], ['gratis', 'Gratis ' + num(T.gratis)], ['sin_tarjeta', 'Sin tarjeta ' + num(T.sin_tarjeta)], ['falla', 'Cobro fallando ' + num(T.falla)], ['regalo', 'Regalo ' + num(T.regalo)], ['cancelada', 'Canceladas ' + num(T.canceladas)]], 'filtros') +
        (T.total ? '<div class="buscar"><input type="search" data-q="qt" value="' + esc(ver_.qt) + '" placeholder="Buscar tienda" aria-label="Buscar tienda"></div>' : '') + '<div class="lista" id="resultados">' + listaTiendas() + '</div></div>' +
        '<div class="dos parejas">' + tarjetaLinea('Altas por día', linea(T.altas, METRICAS.altas)) +
        tarjeta('De dónde vienen', rieles(T.origenes.map(function (x) { return { n: ORIGEN[x.origen], v: x.n, t: num(x.n) }; })) + '<p class="gris chico" style="margin-top:12px">WhatsApp y Kommo solo se reconocen si el enlace lleva la marca de origen.</p>') + '</div></div>';
    },
    productos: function () {
      var d = datos, venta = d.productos.filter(function (x) { return !x.pronto; }).length;
      return '<div class="cabeza"><h1>Productos</h1><span class="gris chico">El cuadro de color es la nota sobre 10</span></div><div class="tarjeta">' +
        botones('productos', [['todos', 'Todos ' + d.productos.length], ['venta', 'En venta ' + venta], ['pronto', 'Muy pronto ' + (d.productos.length - venta)], ['bajos', 'Nota baja ' + d.productos.filter(notaBaja).length]], 'filtros') +
        '<div class="buscar"><input type="search" data-q="qp" value="' + esc(ver_.qp) + '" placeholder="Buscar producto" aria-label="Buscar producto"></div><div class="lista" id="resultados">' + listaProductos() + '</div></div>' +
        '<div class="pie"><p>El costo incluye sus pruebas. Las notas son las del revisor del 1 y 2 de diciembre, de lo publicado, y no se recalculan solas.</p></div>';
    },
    embudo: function () {
      var e = datos.embudo[ver_.embudo];
      return '<div class="cabeza"><h1>Embudo</h1>' + botones('embudo', [['7', '7 días'], ['30', '30 días']], 'periodos') + '</div><div class="pila">' +
        tarjeta('De la visita al primer pago', rieles(e.map(function (x, i) { var a = i ? e[i - 1].n : 0; return { n: x.paso, v: x.n, t: num(x.n) + (i && a && !x.sin_pct && x.n <= a ? ' · ' + num(x.n / a * 100, 1) + ' %' : '') }; })) + '<p class="gris chico" style="margin-top:12px">Visitas y «Probar» solo se miden en la página de Closer y las de rubro, e incluyen las suyas. Las cuentas se crean también por otros caminos.</p>') +
        tarjetaLinea('Visitas por día', linea(datos.visitas, METRICAS.visitas)) + '</div>';
    },
    salud: function () {
      var d = datos, caidos = d.salud.servicios.filter(function (s) { return !s.ok; }).length, malas = d.salud.alertas.filter(function (a) { return a.nivel === 'mal'; }).length;
      return '<div class="cabeza"><h1>Salud</h1></div><div class="franja' + (caidos || malas ? '' : ' bien') + '">' + (caidos ? plural(caidos, 'servicio con falla', 'servicios con falla') : malas ? plural(malas, 'cosa que revisar', 'cosas que revisar') : '✓ Los ' + d.salud.servicios.length + ' servicios están funcionando') + '</div><div class="dos parejas">' +
        tarjetaLista('Servicios', d.salud.servicios.map(function (s) { return fila({ punto: s.ok ? 'bien' : 'mal', signo: s.ok ? '✓' : '!', titulo: esc(s.nombre), sub: esc(s.nota || (s.ok ? 'funcionando' : 'con falla')), valor: '<span class="gris chico">' + num(s.ms) + ' ms</span>' }); }).join('')) +
        tarjetaLista('Alertas', d.salud.alertas.length ? d.salud.alertas.map(function (a) { return fila({ punto: a.nivel === 'mal' ? 'mal' : 'ojo', signo: '!', titulo: esc(a.texto) }); }).join('') : fila({ punto: 'bien', signo: '✓', titulo: 'Nada pendiente' })) + '</div>' +
        '<div class="tarjeta" style="margin-top:12px"><div class="dentro"><div class="encima"><h2>Seguridad</h2></div><p class="gris chico">Si perdió un equipo o dejó la sesión abierta, ciérrela en todos. Para cambiar la contraseña, salga y toque «Primera vez u olvidé mi contraseña».</p><button type="button" class="boton" data-salir="todo" style="padding:0 16px">Cerrar sesión en todos los equipos</button></div></div>';
    }
  };

  var ORIGEN = { sin_marca: 'Sin marca de origen', anuncio: 'Anuncio', web: 'Web, sin anuncio', whatsapp: 'WhatsApp 6257', kommo: 'Kommo' };
  var ESTADO = { regalo: ['Regalo', 'info'], pagando: ['Pagando', 'bien'], prueba: ['En prueba', 'info'], gratis: ['Gratis', ''], sin_tarjeta: ['Sin tarjeta', 'ojo'], falla: ['Cobro fallando', 'mal'], cancelada: ['Cancelada', ''] };
  function nombreProducto(id) { var p = datos.productos.filter(function (x) { return x.id === id; })[0]; return p ? p.nombre : id; }
  function sello(x) { return x.pronto ? '<span class="sello ojo">Muy pronto</span>' : x.id === 'kommo' ? '<span class="sello info">Se cotiza</span>' : '<span class="sello bien">En venta</span>'; }
  function calza(texto, q) { var n = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }; return n(texto).indexOf(n(q.trim())) >= 0; }

  function listaTiendas() {
    var T = datos.tiendas;
    if (!T.total) return vacio('tiendas', 'Todavía no hay tiendas', 'Cuando alguien cree su cuenta y confirme el correo, aparece aquí con su estado y de dónde vino.');
    var l = T.lista.filter(function (t) { return (ver_.tiendas === 'todas' || t.estado === ver_.tiendas) && calza(t.nombre, ver_.qt); });
    var recortada = T.total > T.lista.length;
    if (!l.length) return vacio('tiendas', 'Nada con ese filtro', recortada ? 'Se busca solo entre las ' + T.lista.length + ' tiendas más nuevas.' : 'Pruebe con otro filtro u otro nombre.');
    return l.map(function (t) {
      var e = ESTADO[t.estado], k = 't:' + t.nombre + t.alta, prods = t.productos.map(nombreProducto).join(', ');
      return '<details data-p="' + esc(k) + '"' + (abiertos[k] ? ' open' : '') + '><summary><span class="texto"><b>' + esc(t.nombre) + '</b><small>' + fecha(t.alta) + ' · ' + ORIGEN[t.origen] + '</small></span><span class="sello ' + e[1] + '">' + e[0] + '</span><span class="flecha">›</span></summary><div class="detalle sola">' +
        par('Estado', e[0]) + par('Se creó', fecha(t.alta)) + par('Llegó por', ORIGEN[t.origen]) + par('Productos activos', prods ? esc(prods) : 'ninguno') + par('Ha pagado', t.pago ? 'sí' : 'todavía no') + '</div></details>';
    }).join('') + (recortada ? '<div><span class="gris chico">' + num(l.length) + ' en pantalla. La lista trae las ' + T.lista.length + ' tiendas más nuevas de ' + num(T.total) + '; los números de arriba sí cuentan todas.</span></div>' : '');
  }
  function listaProductos() {
    var f = ver_.productos;
    var l = datos.productos.filter(function (x) { return (f === 'todos' || (f === 'bajos' ? notaBaja(x) : (f === 'pronto') === x.pronto)) && calza(x.nombre, ver_.qp); })
      .sort(function (a, b) { return (a.pronto - b.pronto) || (b.activos - a.activos) || (b.vivo - a.vivo); });
    if (!l.length) return vacio('productos', 'Nada con esa búsqueda', 'Pruebe con otro nombre o toque «Todos».');
    return l.map(function (x) {
      var tono = x.vivo >= 8 ? 'bien' : x.vivo >= 5 ? 'ojo' : 'mal';
      return '<details data-p="' + esc(x.id) + '"' + (abiertos[x.id] ? ' open' : '') + '><summary><span class="punto puntaje ' + tono + '">' + num(x.vivo, 1) + '</span><span class="texto"><b>' + esc(x.nombre) + '</b><small>' + plural(x.activos, 'tienda', 'tiendas') + ' · ' + usd(x.costo30_usd) + ' de IA</small></span>' + sello(x) + '<span class="flecha">›</span></summary><div class="detalle">' +
        par('Tiendas activas', num(x.activos)) + par('Uso de tiendas, 30 días', x.uso30 == null ? 'sin datos' : num(x.uso30) + ' ' + esc(x.usoEs)) + (x.casa30 ? par('En su propia web, 30 días', num(x.casa30) + ' ' + esc(x.usoEs)) : '') +
        par('Costo de IA, 30 días', usd(x.costo30_usd)) + par('Cobrado, 30 días', grande(x.cobrado30.total_usd, x.cobrado30.total_crc)) + par('Nota publicada', num(x.vivo, 1) + ' de 10') + (x.borrador != null ? par('Nota sin publicar', num(x.borrador, 1) + ' de 10') : '') +
        '<p class="gris chico">Se calificó: ' + esc(x.mide) + '.</p></div></details>';
    }).join('');
  }

  function cargarRegalos() {
    return fetch(API + '/api/regalos', { headers: { Authorization: 'Bearer ' + sesion } }).then(function (r) {
      if (r.status === 401) return;
      return r.json().then(function (d) { regalos = d; });
    }).catch(function () { regalos = { conectado: true, error: 'No se pudo leer los regalos. Toque Actualizar.', regalos: [], productos: [] }; }).then(function () {
      if (seccion() === 'regalos' && datos && !escribiendo()) repintar();
    });
  }
  function escribiendo() { var a = document.activeElement; return Boolean(a && a.getAttribute && (a.getAttribute('data-q') || a.getAttribute('data-f'))); }
  function repintar() { var y = scrollY; pintar(); scrollTo(0, y); }
  function mandarRegalo(ruta, cuerpo) {
    return fetch(API + ruta, { method: 'POST', headers: { Authorization: 'Bearer ' + sesion, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json().catch(function () { return { error: 'El servidor falló. Intente de nuevo.' }; }).then(function (d) {
        if (r.status === 401) { sesion = ''; guardar(''); mostrar(false); ir('fEntrar'); avisar('Su sesión terminó. Entre de nuevo.', true); }
        return d; }); }, function () { return { error: 'No hay conexión. Intente de nuevo.' }; });
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'fRegalo') return;
    e.preventDefault();
    if (form.enviando) return;
    var lista = Object.keys(form.productos).filter(function (k) { return form.productos[k]; });
    if (!lista.length) { resultado = { texto: 'Escoja al menos un producto.' }; return repintar(); }
    // La misma llave mientras no cambie el pedido: un reintento no regala dos veces.
    form.llave = form.llave || llaveNueva(); form.enviando = true; resultado = null; repintar();
    mandarRegalo('/api/regalos', { correo: form.correo, productos: lista, dias: Number(form.dias), confirmar: form.confirmar, idem: form.llave }).then(function (d) {
      form.enviando = false;
      if (d.ok) {
        var om = (d.omitidos || []).map(function (o) { return o.nombre + ', ' + o.razon; }).join('; ');
        resultado = { bien: true, texto: 'Listo. ' + form.correo + ' ya lo tiene.' + (d.correo_enviado === false ? ' El correo no salió; se reintenta solo.' : ' Se le envió el correo.') + (om ? ' No se regaló: ' + om + '.' : '') + ((d.avisos || []).length ? ' Ojo: ' + d.avisos.join('; ') + '.' : '') };
        form = { correo: '', productos: {}, dias: '30', llave: '', confirmar: false, enviando: false };
        return cargarRegalos().then(repintar);
      }
      form.confirmar = Boolean(d.necesita_confirmar); if (d.nueva_llave) form.llave = ''; resultado = { texto: d.error || 'No se pudo regalar.' }; repintar();
    });
  });
  function cambio_() { form.llave = ''; form.confirmar = false; resultado = null; repintar(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-prod],[data-dias],[data-quitar],[data-reenviar]');
    if (!t || t.disabled) return;
    if (t.hasAttribute('data-prod')) { var k = t.getAttribute('data-prod'); form.productos[k] = !form.productos[k]; return cambio_(); }
    if (t.hasAttribute('data-dias')) { form.dias = t.getAttribute('data-dias'); return cambio_(); }
    if (t.hasAttribute('data-reenviar')) {
      t.disabled = true; t.textContent = 'Enviando…';
      return mandarRegalo('/api/regalos/reenviar', { id: Number(t.getAttribute('data-reenviar')) }).then(function (d) { t.textContent = d.ok ? 'Correo enviado' : 'No salió'; });
    }
    var id = Number(t.getAttribute('data-quitar'));
    if (porQuitar !== id) { porQuitar = id; return repintar(); }
    porQuitar = 0; t.disabled = true; t.textContent = 'Quitando…';
    mandarRegalo('/api/regalos/quitar', { id: id }).then(function (d) { resultado = d.ok ? { bien: true, texto: 'Regalo quitado. La cuenta quedó como antes.' } : { texto: d.error || 'No se pudo quitar.' }; return cargarRegalos().then(repintar); });
  });

  function menu() {
    var malas = datos ? datos.salud.alertas.filter(function (a) { return a.nivel === 'mal'; }).length : 0;
    var ojos = datos ? datos.salud.alertas.length - malas : 0;
    var porConfirmar = supply && supply.pedidos ? supply.pedidos.length : 0;
    $('menu').innerHTML = SECCIONES.map(function (s) {
      var n = s[0] === 'salud' ? (malas || ojos) : s[0] === 'supply' ? porConfirmar : 0;
      var clase = s[0] === 'supply' ? 'ojo' : (malas ? '' : 'ojo');
      return '<a href="#' + s[0] + '"' + (s[0] === 'regalos' ? ' class="soloGrande"' : '') + (s[0] === seccion() ? ' aria-current="page"' : '') + '>' + icono(s[0]) + '<span>' + s[1] + '</span>' + (n ? '<em class="' + clase + '">' + n + '</em>' : '') + '</a>';
    }).join('');
  }

  function pintar() {
    $('globo').hidden = true;
    menu();
    if (!datos) {
      $('tablero').innerHTML = fallo ? '<div class="franja">No se pudo leer. Toque Actualizar.</div>' : '<div class="pila" aria-label="Leyendo su negocio"><div class="esqueleto"></div><div class="esqueleto" style="height:220px"></div><div class="esqueleto"></div></div>';
      return;
    }
    var h = '';
    if (fallo) h += '<div class="franja">No se pudo leer. Lo que ve es de la lectura anterior.</div>';
    if (datos.faltan.length) h += '<div class="franja">No se pudo leer: ' + esc(datos.faltan.join(', ')) + '. Esas cifras pueden estar incompletas.</div>';
    h += vistas[seccion()]();
    if (seccion() === 'inicio' || seccion() === 'plata') h += '<div class="pie"><p>' + (datos.cambio ? 'Tipo de cambio: ₡' + num(datos.cambio.valor, 2) + ' por dólar, venta de Hacienda.' : 'Hacienda no contestó el tipo de cambio: las cifras van en dólares.') + ' Se actualiza solo cada 5 minutos.</p></div>';
    h += '<p class="pie soloCel">Leído ' + hora() + '.</p>';
    $('tablero').innerHTML = h;
    $('leido').textContent = 'Leído ' + hora();
  }

  function hora() { return new Date(datos.actualizado).toLocaleTimeString('es-CR', { timeZone: 'America/Costa_Rica', hour: 'numeric', minute: '2-digit' }); }

  function mostrar(dentro) {
    $('entrada').hidden = dentro; $('app').hidden = !dentro;
    if (!dentro) { regalos = null; resultado = null; clearInterval(reloj); reloj = null; datos = null; $('tablero').innerHTML = ''; }
  }
  function cargarSupply() {
    return fetch(API + '/api/supply', { headers: { Authorization: 'Bearer ' + sesion } }).then(function (r) {
      if (!r.ok) throw new Error();
      return r.json().then(function (d) { supply = d; });
    }).catch(function () { supply = { conectado: true, error: 'No se pudo leer Supply. Toque Actualizar.', pedidos: [] }; }).then(function () {
      if (!datos) return;
      var y = scrollY; pintar(); scrollTo(0, y);
      var m = pedidoMarcado(); if (m && $('supply-M' + m)) $('supply-M' + m).scrollIntoView({ block: 'center' });
    });
  }
  function nota(t, mal) {
    var n = $('notaSupply');
    if (!n) { n = document.createElement('div'); n.id = 'notaSupply'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = t; n.className = mal ? 'mal' : ''; n.hidden = false;
    clearTimeout(nota.t); nota.t = setTimeout(function () { n.hidden = true; }, 6000);
  }
  function confirmar(id) {
    confirmando[id] = true; pintar();
    fetch(API + '/api/supply/confirmar', { method: 'POST', headers: { Authorization: 'Bearer ' + sesion, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (x) {
        if (x.s === 401) { sesion = ''; guardar(''); mostrar(false); ir('fEntrar'); avisar('Su sesión terminó. Entre de nuevo.', true); return; }
        nota(x.d.ok ? 'Pedido M' + id + ' confirmado. La tienda ya fue avisada y sale a despacho.' : (x.d.error || x.d.aviso || 'No se pudo confirmar.'), !x.d.ok);
      })
      .catch(function () { nota('No se pudo confirmar. Revise su internet e intente de nuevo.', true); })
      .then(function () { delete confirmando[id]; return cargarSupply(); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-confirmar]');
    if (b && !b.disabled) confirmar(Number(b.getAttribute('data-confirmar')));
  });
  function cargar() {
    $('refrescar').textContent = 'Leyendo…';
    cargarSupply();
    cargarRegalos();
    if (!datos) { fallo = false; pintar(); }
    return fetch(API + '/api/tablero', { headers: { Authorization: 'Bearer ' + sesion } }).then(function (r) {
      if (r.status === 401) { sesion = ''; guardar(''); mostrar(false); ir('fEntrar'); avisar('Su sesión terminó. Entre de nuevo.', true); return; }
      if (!r.ok) throw new Error();
      return r.json().then(function (d) {
        datos = d; fallo = false;
        // Si está escribiendo en el buscador, no se le mueve la pantalla.
        if (escribiendo()) return;
        var y = scrollY; pintar(); scrollTo(0, y);
      });
    }).catch(function () { fallo = true; pintar(); }).then(function () { $('refrescar').textContent = 'Actualizar'; });
  }
  function entrar() { mostrar(true); cargar(); if (!reloj) reloj = setInterval(function () { if (!document.hidden) cargar(); }, 300000); }

  function enviar(ruta, cuerpo) {
    return fetch(API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json().catch(function () { return { error: 'El servidor falló. Intente de nuevo en un momento.' }; }); }, function () { return { error: 'No hay conexión. Intente de nuevo.' }; });
  }
  function avisar(t, info) {
    var a = $('aviso'); a.textContent = t || ''; a.className = 'aviso' + (info ? ' info' : '');
    [].forEach.call(document.querySelectorAll('#entrada input'), function (i) { if (t && !info && !i.closest('form').hidden && i.type !== 'checkbox') { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'aviso'); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); } });
  }
  var PASOS = ['fEntrar', 'fCodigo', 'fPedir', 'fNueva'];
  function ir(id) {
    PASOS.forEach(function (p) { $(p).hidden = p !== id; });
    avisar('');
    var c = $(id).querySelector('input:not([type=checkbox]):not(.fuera)');
    if (c && !c.value) c.focus();
  }
  function limpiar() { ['clave', 'codigo', 'codigo2', 'nueva', 'otra'].forEach(function (i) { $(i).value = ''; $(i).type = i === 'codigo' || i === 'codigo2' ? 'text' : 'password'; }); medir(); reto = ''; }
  function adentro(r, dura) {
    sesion = r.sesion; guardar(sesion, dura);
    if (r.equipo) ponerEn('localStorage', 'labs_dueno_equipo', r.equipo);
    limpiar(); ir('fEntrar'); entrar();
  }
  function paso(id, hacer) {
    $(id).addEventListener('submit', function (e) {
      e.preventDefault();
      var b = this.querySelector('.boton'), t = b.textContent;
      if (b.disabled) return;
      var p = hacer(); if (!p) return;
      b.disabled = true; b.textContent = 'Un momento…'; avisar('');
      p.then(function () { b.disabled = false; b.textContent = t; });
    });
  }
  function enLocal(r, campo) { if (r.codigo_local) { $(campo).value = r.codigo_local; avisar('Prueba local: el código ya está puesto.', true); } }

  paso('fEntrar', function () {
    return enviar('/api/entrar', { correo: $('correo').value, clave: $('clave').value, equipo: leerDe('localStorage', 'labs_dueno_equipo') }).then(function (r) {
      if (r.sesion) return adentro(r, true);
      if (r.paso !== 'codigo') { avisar(r.error || 'No se pudo entrar.'); return; }
      reto = r.reto; $('clave').value = ''; $('codigo').value = ''; ir('fCodigo'); enLocal(r, 'codigo');
    });
  });
  paso('fCodigo', function () {
    var dura = $('recordar').checked;
    return enviar('/api/codigo', { reto: reto, codigo: $('codigo').value, recordar: dura }).then(function (r) {
      if (!r.sesion) { avisar(r.error || 'No se pudo entrar.'); return; }
      adentro(r, dura);
    });
  });
  paso('fPedir', function () {
    var correo = $('correo2').value;
    return enviar('/api/clave/pedir', { correo: correo }).then(function (r) {
      if (r.error) { avisar(r.error); return; }
      limpiar(); reto = r.reto || ''; $('usuario').value = correo; ir('fNueva'); avisar('Si es el correo del dueño, el código llega en un momento.', true); enLocal(r, 'codigo2');
    });
  });
  paso('fNueva', function () {
    if ($('nueva').value !== $('otra').value) { avisar('Las dos contraseñas no son iguales.'); return null; }
    var dura = $('recordar2').checked;
    return enviar('/api/clave/nueva', { reto: reto, codigo: $('codigo2').value, clave: $('nueva').value, recordar: dura }).then(function (r) {
      if (!r.sesion) { avisar(r.error || 'No se pudo guardar.'); return; }
      $('correo').value = $('usuario').value; adentro(r, dura);
    });
  });
  function medir() {
    var n = $('nueva').value.length, b = $('barra');
    b.style.width = Math.min(100, n / 16 * 100) + '%'; b.className = n >= 12 ? 'lista' : '';
    $('consejo').textContent = n >= 16 ? 'Muy buena longitud.' : n >= 12 ? 'Sirve. Más larga es mejor.' : 'Faltan ' + (12 - n) + ' caracteres.';
  }
  $('nueva').addEventListener('input', medir);
  // El código se puede pegar con espacios o guiones.
  ['codigo', 'codigo2'].forEach(function (i) { $(i).addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 8); }); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-ir],[data-ver],[data-salir]');
    if (!t) return;
    if (t.hasAttribute('data-salir')) return cerrar(true);
    if (t.hasAttribute('data-ir')) { var a = t.getAttribute('data-ir'); if (a === 'fPedir' && !$('correo2').value) $('correo2').value = $('correo').value; limpiar(); return ir(a); }
    var c = $(t.getAttribute('data-ver')), ver = c.type === 'password';
    c.type = ver ? 'text' : 'password'; t.textContent = ver ? 'Ocultar' : 'Mostrar'; t.setAttribute('aria-pressed', ver);
    if (c.id === 'nueva') $('otra').type = c.type;
  });
  function cerrar(todo) {
    fetch(API + '/api/salir', { method: 'POST', headers: { Authorization: 'Bearer ' + sesion, 'Content-Type': 'application/json' }, body: JSON.stringify({ todo: !!todo }) }).catch(function () {});
    sesion = ''; guardar(''); if (todo) ponerEn('localStorage', 'labs_dueno_equipo', '');
    limpiar(); mostrar(false); ir('fEntrar'); avisar(todo ? 'Cerró la sesión en todos los equipos.' : 'Cerró su sesión.', true);
  }
  $('refrescar').addEventListener('click', cargar);
  $('salir').addEventListener('click', function () { cerrar(false); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-k]');
    if (!b) return;
    var k = b.getAttribute('data-k'), x = b.getAttribute('data-x'), antes = b.parentNode.scrollLeft;
    ver_[k] = x; var y = scrollY; pintar(); scrollTo(0, y);
    var nuevo = document.querySelector('[data-k="' + k + '"][data-x="' + x + '"]');
    if (nuevo) { nuevo.parentNode.scrollLeft = antes; nuevo.focus({ preventScroll: true }); }
  });
  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (f) { form[f] = e.target.value; form.llave = ''; form.confirmar = false; return; }
    var q = e.target.getAttribute && e.target.getAttribute('data-q');
    if (!q) return;
    ver_[q] = e.target.value; $('resultados').innerHTML = q === 'qt' ? listaTiendas() : listaProductos();
  });
  document.addEventListener('toggle', function (e) { var p = e.target.getAttribute && e.target.getAttribute('data-p'); if (p) abiertos[p] = e.target.open; }, true);
  addEventListener('hashchange', function () { if (datos) { pintar(); scrollTo(0, 0); } });

  // Lectura de la gráfica, con el mouse o con el dedo.
  function leer(e) {
    var g = $('globo'), t = e.target.closest && e.target.closest('[data-g]');
    [].forEach.call(document.querySelectorAll('.cursor'), function (c) { c.hidden = true; });
    if (!t) { g.hidden = true; return; }
    var c = t.ownerSVGElement.parentNode.querySelector('.cursor');
    c.hidden = false; c.style.left = t.getAttribute('data-px') + '%'; c.firstChild.style.top = 'calc(' + t.getAttribute('data-py') + '% - 4px)';
    g.textContent = t.getAttribute('data-g'); g.hidden = false;
    g.style.left = Math.max(8, Math.min(innerWidth - g.offsetWidth - 8, e.clientX - g.offsetWidth / 2)) + 'px';
    g.style.top = Math.max(8, e.clientY - g.offsetHeight - 18) + 'px';
  }
  document.addEventListener('pointermove', leer);
  document.addEventListener('pointerdown', leer);
  function soltar() { $('globo').hidden = true; [].forEach.call(document.querySelectorAll('.cursor'), function (c) { c.hidden = true; }); }
  addEventListener('scroll', soltar, { passive: true });
  var espera;
  document.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') { clearTimeout(espera); espera = setTimeout(soltar, 1800); } });
  document.addEventListener('pointercancel', soltar);

  if (sesion) entrar(); else { mostrar(false); ir('fEntrar'); }
})();
