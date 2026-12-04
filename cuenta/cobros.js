// /cuenta#cobros: Conciliador, Paylink, Doorstep y Bridge, by Innova Labs (1-dic-2026).
// Habla con el Worker innova-labs-pagos con la MISMA sesión de /cuenta. Va aparte de index.html para no chocar con otras ramas.
(() => {
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = (LOCAL ? (new URLSearchParams(location.search).get('pagos') || 'http://localhost:8882') : 'https://innova-labs-pagos.innovazone-cr.workers.dev') + '/api/pagos/';
  const PRODS = {
    conciliador: { nombre: 'Conciliador', txt: 'Lee la foto del comprobante, avisa si es falso o repetido y lo deja pegado al pedido para que usted confirme la plata.' },
    paylink: { nombre: 'Paylink', txt: 'Enlace de pago con tarjeta para el chat, con cuotas sin recargo.' },
    doorstep: { nombre: 'Doorstep', txt: 'Botón de compra con pago al recibir en su Shopify.' },
    bridge: { nombre: 'Bridge', txt: 'Lo que vende Closer o Concierge entra como orden a su Shopify.' },
  };
  const ESTADOS = {
    por_confirmar: ['aviso', 'Por confirmar'], conciliado: ['ok', 'Plata confirmada'], sin_pedido: ['', 'Sin pedido'], dudoso: ['aviso', 'Dudoso'], repetido: ['peligro', 'Repetido'],
    falso: ['peligro', 'Falso'], ilegible: ['aviso', 'No se lee'],
  };

  async function api(c, ruta, op = {}) {
    const h = {};
    if (c.sesion()) h.Authorization = 'Bearer ' + c.sesion();
    if (op.body && !(op.body instanceof FormData)) h['Content-Type'] = 'application/json';
    let r;
    try { r = await fetch(API + ruta, { method: op.method || (op.body ? 'POST' : 'GET'), headers: h, body: op.body instanceof FormData ? op.body : op.body ? JSON.stringify(op.body) : undefined }); }
    catch (_) { throw new Error('Sin conexión. Revise su internet e intente de nuevo.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Algo falló. Intente de nuevo.'), { status: r.status });
    return d;
  }
  const plata = (menor, m) => m === 'CRC' ? '₡' + Math.round(menor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : (m === 'USD' ? 'US$' : m + ' ') + (menor / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');

  const num = (v) => String(v ?? '').replace(/[^\d.,]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.');
  const wa = (u, texto) => u ? `<a class="btn wa" href="${u}" target="_blank" rel="noopener">${texto}</a>` : '';
  const copiar = (b) => async () => { try { await navigator.clipboard.writeText(b.dataset.copia); b.textContent = 'Copiado ✓'; } catch (_) { prompt('Copie este enlace', b.dataset.copia); } };
  // Botones de acción: uno a la vez, y el error aparece donde corresponde.
  function accion(caja, sel, errorId, fn) {
    caja.querySelectorAll(sel).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await fn(b); } catch (e) { const x = document.getElementById(errorId); if (x) { x.textContent = e.message; x.scrollIntoView({ block: 'center' }); } b.disabled = false; }
    });
  }

  const corta = (lista, pinta, n) => lista.slice(0, n).map(pinta).join('') + (lista.length > n ? `<details><summary class="fino" style="cursor:pointer;padding:10px 0">Ver ${lista.length - n} más</summary>${lista.slice(n).map(pinta).join('')}</details>` : '');

  // Avance de la prueba gratis de Doorstep. Al 80 % y al llegar a 60 ofrece activar el plan; lo que ya está en camino se termina normal.
  const tarjetaPrueba = (p, esc) => {
    const lleno = p.agotada, cerca = !lleno && p.usados >= Math.ceil(p.tope * 0.8);
    const texto = lleno ? p.aviso : cerca ? `Le quedan ${p.quedan} pedidos gratis. Para que el botón no se detenga, active su plan antes de llegar a ${p.tope}. Son 14 días de prueba y cancela cuando quiera.` : `Ya recibió ${p.usados} de ${p.tope} pedidos gratis, sin tarjeta.`;
    return `<section class="tarjeta"><div class="fila"><h2>Doorstep gratis</h2><span class="chip ${lleno ? 'aviso' : 'ok'}">${p.usados} de ${p.tope} pedidos</span></div><p class="muted">${esc(texto)}</p>${lleno || cerca ? '<a class="btn" href="#plan/doorstep" style="align-self:flex-start">Activar mi plan</a>' : ''}</section>`;
  };

  async function ver(c, sub) {
    const { vista, esc } = c;
    let aviso = sub === 'shopify-error' ? '<p class="aviso-prueba">No se pudo conectar Shopify. Pruebe de nuevo; si sigue, revise que escribió bien su tienda.</p>' : '';
    if (sub && sub.startsWith('shopify-confirmar-')) {
      history.replaceState(null, '', location.pathname + location.search + '#cobros');
      try { const r = await api(c, 'shopify/confirmar', { body: { estado: sub.slice('shopify-confirmar-'.length) } }); aviso = `<p class="ok-msg">✅ Listo: ${esc(r.shop)} quedó conectada.</p>`; }
      catch (e) { aviso = `<p class="aviso-prueba">${esc(e.message)}</p>`; }
    }
    const g = await api(c, '');
    const tiene = new Set(g.productos);
    // Lo que se vende ya viene en la respuesta del panel; preguntarlo aparte era un viaje más antes de pintar nada.
    const hayShopify = g.venta ? g.venta.shopify === true : await fetch(API.replace('/api/pagos/', '/disponibles')).then((r) => r.json()).then((x) => x.shopify === true).catch(() => false);
    const venta = { shopify: hayShopify }; // un solo mecanismo: GET /disponibles de pagos
    const falta = Object.keys(PRODS).filter((k) => !tiene.has(k));
    const enCRC = c.yo().moneda === 'CRC';
    const pronto = (k) => (k === 'doorstep' || k === 'bridge') && !venta.shopify;
    const conShopify = tiene.has('doorstep') || tiene.has('bridge') || ((tiene.has('conciliador') || tiene.has('paylink')) && (venta.shopify || g.shopify.conectada));
    vista.innerHTML = `${aviso}<div><h1>Cobros</h1><p class="muted" style="margin-top:4px">Comprobantes, enlaces de pago y pedidos, en un solo lugar.</p></div>
      ${tiene.has('conciliador') ? '<div id="c-conc"></div>' : ''}
      ${tiene.has('paylink') ? '<div id="c-pay"></div>' : ''}
      ${conShopify ? '<div id="c-shop"></div>' : ''}
      ${tiene.has('doorstep') && g.prueba_doorstep && g.prueba_doorstep.empezada && !g.prueba_doorstep.pagado ? tarjetaPrueba(g.prueba_doorstep, esc) : ''}
      ${tiene.size ? '<div id="c-ped"></div>' : ''}
      ${falta.length ? `<section class="tarjeta"><h2>${tiene.size ? 'Sumar otro' : '¿Qué quiere activar?'}</h2><div class="activar">${falta.map((k) => `<div class="op"><b>${PRODS[k].nombre}</b>
        <span class="precio">${enCRC ? '₡2.500' : 'US$5'}<small> /mes</small></span><span class="fino">${PRODS[k].txt}${pronto(k) ? '' : ' 14 días gratis.'}</span>${pronto(k) ? '<span class="chip aviso" style="align-self:flex-start;margin-top:auto">Muy pronto</span>' : k === 'doorstep' ? `<button class="btn" id="ds-empezar" type="button" style="align-self:flex-start">Empezar gratis, sin tarjeta</button><span class="fino">Hasta 60 pedidos gratis. Después, 14 días de prueba y ₡2.500 al mes.</span><a class="fino" href="#plan/${k}">O active el plan ya</a>` : `<a class="btn sec" href="#plan/${k}">Probar 14 días</a>`}</div>`).join('')}</div></section><p class="error" id="e-gratis" role="alert"></p>` : ''}
      ${tiene.size ? `<section class="tarjeta"><h2>Avisos</h2>
        <label class="fino" style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="chk" id="av-correo" ${g.avisos.avisos_correo ? 'checked' : ''}> Avíseme por correo de cada pago, comprobante raro o pedido nuevo</label>
        <label class="c">Avíseme si un pedido lleva sin pago<select id="av-dias">${[[0, 'No avisar'], [1, '1 día'], [2, '2 días'], [3, '3 días'], [7, '7 días']].map(([v, t]) => `<option value="${v}" ${g.avisos.dias_sin_pago === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="fino" style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="chk" id="av-resumen" ${g.avisos.resumen_diario !== false ? 'checked' : ''}> Mándeme un resumen del día a las 7 de la noche</label>
        <button class="btn sec" id="av-ok" style="align-self:flex-start">Guardar avisos</button><p class="error" id="e-av" role="alert"></p>
        <details><summary class="fino" style="cursor:pointer">Conectar otro sistema, opcional</summary>
        <div class="fila" style="margin-top:8px"><span class="fino">${g.llave ? 'Ya tiene una llave. Si la pierde, cree otra: la vieja deja de servir.' : 'Todavía no tiene llave.'}</span><button class="btn sec" id="llave">${g.llave ? 'Crear otra llave' : 'Crear llave'}</button></div>
        <p class="fino" id="llave-out"></p>
        <label class="c">Dirección de su sistema para recibir cada aviso<input id="aviso-url" inputmode="url" placeholder="https://su-sistema.com/aviso" value="${esc(g.aviso_url || '')}"></label>
        <button class="btn sec" id="aviso-ok" style="align-self:flex-start">Guardar dirección</button><p class="error" id="e-llave" role="alert"></p></details></section>` : ''}`;

    // Prueba gratis de Doorstep (4-dic): sin tarjeta, hasta 60 pedidos.
    const empezar = document.getElementById('ds-empezar');
    if (empezar) empezar.onclick = async () => {
      empezar.disabled = true;
      try { await api(c, 'doorstep/gratis', { body: {} }); await ver(c); }
      catch (e) { empezar.disabled = false; document.getElementById('e-gratis').textContent = e.message; }
    };
    // Cada parte se pide a la vez y se pinta apenas llega: una lenta o caída no deja a las demás en «Cargando…».
    const pay = () => paylink(c, document.getElementById('c-pay'), g);
    const partes = [
      tiene.has('conciliador') && seccion('c-conc', 'sus comprobantes', (x) => conciliador(c, x, tiene.has('paylink') ? pay : null), esc),
      tiene.has('paylink') && seccion('c-pay', 'sus enlaces de pago', (x) => paylink(c, x, g), esc),
      conShopify && seccion('c-shop', 'su Shopify', (x) => shopify(c, x, g, tiene), esc),
      tiene.size && seccion('c-ped', 'sus pedidos', (x) => pedidos(c, x, g, tiene), esc),
    ];
    accion(vista, '#llave', 'e-llave', async (b) => {
      b.disabled = false;
      if (g.llave && !(await c.confirmar('Crear otra llave', 'La llave que tiene ahora deja de servir. Tendrá que poner la nueva donde usaba la vieja.', 'Crear otra'))) return;
      const r = await api(c, 'llave', { body: {} }); document.getElementById('llave-out').innerHTML = `Su llave: <code style="word-break:break-all">${esc(r.llave)}</code><br>${esc(r.nota)}`;
    });
    accion(vista, '#aviso-ok', 'e-llave', async (b) => { await api(c, 'ajustes', { method: 'PUT', body: { aviso_url: document.getElementById('aviso-url').value.trim() } }); b.textContent = 'Guardado ✓'; b.disabled = false; });
    accion(vista, '#av-ok', 'e-av', async (b) => { await api(c, 'ajustes', { method: 'PUT', body: { avisos_correo: document.getElementById('av-correo').checked, dias_sin_pago: Number(document.getElementById('av-dias').value), resumen_diario: document.getElementById('av-resumen').checked } }); b.textContent = 'Guardado ✓'; b.disabled = false; });
    await Promise.all(partes);
  }

  /** Una parte del panel con su propio «Cargando…», su error y su reintento. */
  function seccion(id, que, pintar, esc) {
    const caja = document.getElementById(id);
    if (!caja) return Promise.resolve();
    caja.innerHTML = `<section class="tarjeta"><p class="cargando">Cargando ${que}…</p></section>`;
    return pintar(caja).catch((e) => {
      caja.innerHTML = `<section class="tarjeta"><p class="error" role="alert">No pudimos cargar ${que}. ${esc(e.message)}</p><button class="btn sec" type="button" style="align-self:flex-start">Reintentar</button></section>`;
      caja.querySelector('button').onclick = () => seccion(id, que, pintar, esc);
    });
  }

  // ---------- Conciliador ----------
  async function conciliador(c, caja, alCambiar, destacado) {
    const { esc } = c;
    const d = await api(c, 'conciliador');
    const cuentas = d.cuentas.length ? d.cuentas : [{}];
    const filaCuenta = (x) => `<div class="fila cuenta" style="gap:8px"><input class="cv" placeholder="SINPE, IBAN o cuenta" value="${esc(x.valor || '')}" style="flex:1;min-width:0"><input class="ct" placeholder="A nombre de" value="${esc(x.titular || '')}" style="flex:1;min-width:0"></div>`;
    const comp = (x) => {
      const [k, t] = ESTADOS[x.estado] || ['', x.estado];
      const opciones = d.pedidos_abiertos.map((p) => `<option value="${p.id}" ${p.id === x.pedido_id ? 'selected' : ''}>${esc(p.numero || '#' + p.id)} · ${esc(p.cliente || '')} · ${plata(p.monto_menor - p.pagado_menor, p.moneda)}</option>`).join('');
      const abierto = x.estado === 'sin_pedido' || x.estado === 'dudoso';
      return `<div style="padding:12px 0;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:6px"><div class="fila"><b>${x.monto_menor ? plata(x.monto_menor, x.moneda || 'CRC') : 'Sin monto'}</b><span class="chip ${k}">${t}</span></div>
        <p class="fino">${esc(x.nombre_origen || 'Quien pagó: no se ve')}${x.banco ? ' · ' + esc(x.banco) : ''} · ref. ${esc(x.referencia || 'sin referencia')}${x.pedido_numero ? ` · pedido ${esc(x.pedido_numero)}` : ''}${x.plata_confirmada ? ' · <span class="chip ok">el banco confirmó</span>' : ''}</p>
        ${x.motivos.length ? `<p class="fino">${x.motivos.map(esc).join(' ')}</p>` : ''}
        ${x.estado === 'por_confirmar' ? `<p class="fino"><b>Revise su banco.</b> Todavía no cuenta como pagado.</p><div class="fila" style="gap:8px;justify-content:flex-start"><button class="btn" data-entro="${x.id}">La plata entró</button><button class="btn peligro" data-no="${x.id}">No llegó</button></div>` : ''}
        ${abierto && !x.pedido_id && x.monto_menor ? `<button class="btn sec" data-crear="${x.id}" style="align-self:flex-start">Crear el pedido desde este comprobante</button>` : ''}
        ${abierto && opciones ? `<div class="fila" style="gap:8px"><select data-lig-sel="${x.id}" style="flex:1;min-width:0"><option value="">Elija el pedido…</option>${opciones}</select><button class="btn sec" data-lig="${x.id}">Ya vi la plata: pegar</button></div>` : ''}
        ${x.avisar_cliente ? `<div class="fila" style="justify-content:flex-start">${wa(esc(x.avisar_cliente), x.estado === 'conciliado' ? 'Avisar al cliente' : 'Pedir la captura')}</div>` : ''}</div>`;
    };
    const porConfirmar = d.comprobantes.filter((x) => x.estado === 'por_confirmar').length;
    caja.innerHTML = `<section class="tarjeta"><div class="fila"><h2>Conciliador</h2><span class="fino">${d.usados_mes} de ${d.tope_mes} este mes</span></div>
      ${d.cuentas.length ? '' : '<p class="aviso-prueba"><b>Primero guarde sus cuentas.</b> Sin ellas no se puede saber si la plata fue suya y todo queda como dudoso.</p>'}
      <label class="btn" style="align-self:flex-start;cursor:pointer">Subir foto del comprobante<input type="file" id="foto" accept="image/*" hidden></label>
      <div id="res-foto">${destacado || ''}</div><p class="error" id="e-foto" role="alert"></p>
      ${porConfirmar ? `<p><b>${porConfirmar === 1 ? 'Un pago espera' : porConfirmar + ' pagos esperan'} su confirmación.</b></p>` : ''}
      <p class="fino">${d.buzon ? `También puede reenviar las fotos y los avisos de su banco a <b>${esc(d.buzon)}</b>. Los avisos que traen la firma del banco confirman solos que la plata entró.` : 'La foto sola nunca marca un pedido como pagado: usted lo confirma con un toque después de ver su banco. La confirmación automática por correo del banco llega <b>muy pronto</b>.'}</p>
      <details ${d.cuentas.length ? '' : 'open'}><summary class="fino" style="cursor:pointer">Sus cuentas: a dónde debe llegar la plata</summary>
        <div id="cuentas" style="display:flex;flex-direction:column;gap:8px;margin-top:8px">${cuentas.map(filaCuenta).join('')}</div>
        <div class="fila" style="margin-top:8px"><button class="btn sec" id="mas-cuenta" type="button">Otra cuenta</button><button class="btn sec" id="guardar-cuentas" type="button">Guardar cuentas</button></div></details>
      <details><summary class="fino" style="cursor:pointer">Anotar un pedido a mano</summary>
        <div class="fila" style="gap:8px;margin-top:8px;flex-wrap:wrap"><input id="np-cliente" placeholder="Nombre y apellido" style="flex:2;min-width:150px"><input id="np-tel" placeholder="WhatsApp" inputmode="tel" style="flex:1;min-width:120px"><input id="np-monto" placeholder="Total" inputmode="decimal" style="flex:1;min-width:100px"><input id="np-envio" placeholder="Envío adelantado, opcional" inputmode="decimal" style="flex:1;min-width:140px"><input id="np-correo" placeholder="Correo, opcional" type="email" style="flex:2;min-width:150px"><button class="btn sec" id="np-ok">Anotar</button></div></details>
      <p class="fino">Cada pedido tiene su propio enlace para que <b>su cliente mande el comprobante</b>: está abajo en Pedidos.</p>
      <h3 style="margin:8px 0 0">Últimos comprobantes</h3>
      <div>${d.comprobantes.length ? corta([...d.comprobantes].sort((a, b) => (b.estado === 'por_confirmar') - (a.estado === 'por_confirmar')), comp, 8) : '<p class="muted">Todavía no hay comprobantes.</p>'}</div>
      <p class="error" id="e-conc2" role="alert"></p></section>`;
    const otraVez = async (msg) => { await conciliador(c, caja, alCambiar, msg); if (alCambiar) await alCambiar(); };
    document.getElementById('foto').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const res = document.getElementById('res-foto'); res.innerHTML = '<p class="cargando">Leyendo el comprobante…</p>'; document.getElementById('e-foto').textContent = '';
      const fd = new FormData(); fd.append('foto', f);
      try { const r = await api(c, 'conciliador/foto', { body: fd }); const [k, t] = ESTADOS[r.estado] || ['', r.estado]; await otraVez(`<p><span class="chip ${k}">${t}</span> ${esc(r.motivos.join(' '))}</p>`); }
      catch (err) { res.innerHTML = ''; document.getElementById('e-foto').textContent = err.message; }
    };
    document.getElementById('mas-cuenta').onclick = () => document.getElementById('cuentas').insertAdjacentHTML('beforeend', filaCuenta({}));
    accion(caja, '#guardar-cuentas', 'e-conc2', async () => {
      const cs = [...caja.querySelectorAll('.cuenta')].map((x) => ({ tipo: 'cuenta', valor: x.querySelector('.cv').value.trim(), titular: x.querySelector('.ct').value.trim() })).filter((x) => x.valor);
      await api(c, 'conciliador/cuentas', { method: 'PUT', body: { cuentas: cs } }); await otraVez();
    });
    accion(caja, '#np-ok', 'e-conc2', async () => {
      const v = (id) => document.getElementById(id).value;
      await api(c, 'pedidos', { body: { cliente: v('np-cliente'), telefono: v('np-tel'), correo: v('np-correo'), monto: num(v('np-monto')), envio: num(v('np-envio')) || 0 } }); await otraVez();
    });
    accion(caja, '[data-crear]', 'e-conc2', async (b) => { await api(c, 'conciliador/crear-pedido', { body: { comprobante_id: Number(b.dataset.crear) } }); await otraVez(); });
    accion(caja, '[data-entro]', 'e-conc2', async (b) => { await api(c, 'conciliador/ligar', { body: { comprobante_id: Number(b.dataset.entro) } }); await otraVez(); });
    accion(caja, '[data-no]', 'e-conc2', async (b) => {
      if (!(await c.confirmar('La plata no llegó', 'El comprobante queda marcado como no válido y el pedido sigue sin pagar.', 'No llegó'))) { b.disabled = false; return; }
      await api(c, 'conciliador/no-llego', { body: { comprobante_id: Number(b.dataset.no) } }); await otraVez();
    });
    accion(caja, '[data-lig]', 'e-conc2', async (b) => {
      const p = caja.querySelector(`[data-lig-sel="${b.dataset.lig}"]`).value; if (!p) { b.disabled = false; return; }
      await api(c, 'conciliador/ligar', { body: { comprobante_id: Number(b.dataset.lig), pedido_id: Number(p) } }); await otraVez();
    });
  }

  // ---------- Paylink ----------
  async function paylink(c, caja, g) {
    const { esc } = c;
    const a = g.paylink;
    const l = (await api(c, 'paylink')).links;
    const listo = a && (a.pasarela === 'propio' || a.llave_guardada);
    const CHIP = { abierto: ['', 'Pendiente'], pagado: ['ok', 'Pagado'], cancelado: ['', 'Anulado'], vencido: ['aviso', 'Vencido'] };
    const fecha = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-CR', { day: 'numeric', month: 'short' });
    const au = g.paylink_auto; // solo llega cuando el cobro automático está encendido
    const cobroSolo = (x) => {
      if (!x.auto) return '';
      const vivo = x.auto.estado === 'activo' || x.auto.estado === 'consentido';
      const texto = x.auto.cargo ? '⏳ Hay un cobro automático sin confirmar' : x.auto.estado === 'activo' ? `🔁 Cobro automático activado${x.auto.proxima ? ` · próximo el ${fecha(x.auto.proxima)}` : ' · lo pendiente se paga a mano'}`
        : x.auto.estado === 'consentido' ? '🔁 Su cliente lo autorizó y falta el primer pago' : x.auto.estado === 'cancelado' ? '🔕 Cobro automático cancelado' : '🔕 Cobro automático terminado';
      return `<div class="fila" style="gap:8px;flex-wrap:wrap"><span class="fino">${texto}</span>${vivo ? `<button class="btn sec" data-autono="${x.token}">Cancelar cobro automático</button>` : ''}</div>`;
    };
    const enlace = (x) => {
      const [k, t] = x.estado === 'abierto' && x.pagado_menor ? ['aviso', 'Pagado en parte'] : CHIP[x.estado] || ['', x.estado];
      const pendientes = x.detalle.filter((q) => q.estado !== 'pagada');
      const cuotas = x.detalle.length ? x.detalle : [{ n: 1, monto_menor: x.monto_menor, estado: 'pendiente' }];
      const avisado = pendientes.some((q) => q.reportada);
      return `<details style="padding:8px 0;border-bottom:1px solid var(--line)" ${avisado ? 'open' : ''}><summary class="fila" style="cursor:pointer;list-style:none;flex-wrap:nowrap;gap:8px"><span>${esc(x.numero)} · ${esc(x.cliente || 'sin nombre')} · ${plata(x.total, x.moneda)}${x.cuotas > 1 && x.detalle.length ? ` · ${x.pagadas} de ${x.cuotas} cuotas` : ''}</span><span class="chip ${avisado ? 'aviso' : k}" style="flex:none">${avisado ? 'Dice que pagó' : t} ▾</span></summary>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
        ${cuotas.map((q) => `<div class="fila"><span class="fino">${cuotas.length > 1 ? `Cuota ${q.n} · ` : ''}${plata(q.monto_menor, x.moneda)}${q.vence ? ' · ' + fecha(q.vence) : ''}${q.reportada && q.estado !== 'pagada' ? ' · <b>el cliente avisó que pagó</b>' : ''}</span>${q.estado === 'pagada' ? '<span class="chip ok">Pagada</span>' : x.estado === 'abierto' ? `<button class="btn sec" data-cuota="${x.token}" data-n="${q.n}">Marcar pagada</button>` : ''}</div>`).join('')}
        ${cobroSolo(x)}
        ${x.estado === 'abierto' ? `<div class="fila" style="gap:8px;justify-content:flex-start;flex-wrap:wrap"><button class="btn sec" data-copia="${esc(x.url)}">Copiar enlace</button>${wa(x.whatsapp ? esc(x.whatsapp) : '', 'WhatsApp')}<a class="btn sec" href="${esc(x.url)}" target="_blank" rel="noopener">Ver</a><button class="btn peligro" data-anular="${x.token}">Anular</button></div>` : ''}</div></details>`;
    };
    caja.innerHTML = `<section class="tarjeta"><h2>Paylink</h2>
      ${listo ? `<form id="f-link" class="fila" style="gap:8px;flex-wrap:wrap" novalidate><input id="pl-monto" placeholder="Monto" inputmode="decimal" style="flex:1;min-width:110px" required><input id="pl-cliente" placeholder="Cliente" style="flex:2;min-width:140px"><input id="pl-tel" placeholder="WhatsApp" inputmode="tel" style="flex:1;min-width:120px"><input id="pl-correo" placeholder="Correo, para sus recordatorios" type="email" style="flex:2;min-width:180px"><input id="pl-desc" placeholder="Qué compra" style="flex:2;min-width:140px"><button class="btn" type="submit">Crear enlace</button></form>
        <div id="pl-out"></div>` : '<p class="muted">Primero elija con qué pasarela cobra. La plata va directo a su cuenta.</p>'}
      <details ${listo ? '' : 'open'}><summary class="fino" style="cursor:pointer">Pasarela y cuotas${a ? ` · ${a.pasarela === 'onvo' ? 'ONVO' : a.pasarela === 'stripe' ? 'Stripe' : 'su enlace'}${a.modo_prueba ? ' de prueba' : ''}` : ''}</summary>
        <form id="f-pl" style="display:flex;flex-direction:column;gap:10px;margin-top:8px" novalidate>
          <label class="c">Pasarela<select id="pl-pas"><option value="onvo">ONVO</option><option value="stripe">Stripe</option><option value="propio">Mi propio enlace de pago</option></select></label>
          <label class="c" id="pl-k">Llave secreta de su pasarela${a && a.llave_guardada ? ' · ya guardada, déjela en blanco para no cambiarla' : ''}<input id="pl-sec" type="password" autocomplete="off" placeholder="onvo_live_secret_key_… o sk_live_…"></label>
          <label class="c" id="pl-p" hidden>Su enlace, con {monto} donde va el monto<input id="pl-plant" inputmode="url" placeholder="https://pagos.mitienda.com/?monto={monto}&pedido={pedido}" value="${esc(a && a.plantilla || '')}"></label>
          <p class="fino" id="pl-nota" hidden>Con su propio enlace nadie puede verificar el pago por usted: su cliente toca «Ya pagué», usted recibe el aviso y marca la cuota.</p>
          <fieldset style="border:0;padding:0;margin:0"><legend class="fino">Cuotas sin recargo que puede elegir el cliente</legend><div class="fila" style="gap:14px;justify-content:flex-start">
            ${[2, 3, 4, 6].map((n) => `<label class="fino"><input type="checkbox" class="chk pl-cu" value="${n}" ${a && a.cuotas.includes(n) ? 'checked' : ''}> ${n}</label>`).join('')}</div></fieldset>
          <label class="c">Cada<select id="pl-cada">${[7, 15, 30].map((n) => `<option value="${n}" ${(a ? a.cada_dias : 15) === n ? 'selected' : ''}>${n} días</option>`).join('')}</select></label>
          ${au ? `<div id="pl-auto" style="display:flex;flex-direction:column;gap:8px"><label class="fino"><input type="checkbox" class="chk" id="pl-ac" ${au.ofrecer ? 'checked' : ''}> Ofrecer cobro automático de las cuotas en mis enlaces nuevos</label>
            <label class="c" id="pl-pk">Llave publicable de ONVO<input id="pl-pub" autocomplete="off" placeholder="onvo_live_publishable_key_…" value="${esc(au.publica || '')}"></label>
            <p class="fino">Su cliente lo autoriza al pagar la primera cuota, y las demás se cobran solas en su fecha con aviso por correo. Los enlaces ya creados no cambian.</p></div>` : ''}
          <button class="btn sec" type="submit" style="align-self:flex-start">Guardar</button></form></details>
      <p class="error" id="e-pl" role="alert"></p>
      ${l.length ? `<h3 style="margin:8px 0 0">Enlaces</h3><div>${corta(l, enlace, 8)}</div>` : ''}</section>`;
    const pas = document.getElementById('pl-pas');
    const vis = () => { if (au) { document.getElementById('pl-auto').hidden = pas.value === 'propio'; document.getElementById('pl-pk').hidden = pas.value !== 'onvo'; } document.getElementById('pl-k').hidden = pas.value === 'propio'; document.getElementById('pl-p').hidden = pas.value !== 'propio'; document.getElementById('pl-nota').hidden = pas.value !== 'propio'; };
    if (a) pas.value = a.pasarela; vis(); pas.onchange = vis;
    document.getElementById('f-pl').onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-pl').textContent = '';
      const b = e.target.querySelector('button[type=submit]'); b.disabled = true;
      const body = { pasarela: pas.value, secreto: document.getElementById('pl-sec').value.trim(), plantilla: document.getElementById('pl-plant').value.trim(),
        cuotas: [1, ...[...caja.querySelectorAll('.pl-cu:checked')].map((x) => Number(x.value))], cada_dias: Number(document.getElementById('pl-cada').value) };
      if (au) { body.cobro_auto = pas.value !== 'propio' && document.getElementById('pl-ac').checked; body.publica = document.getElementById('pl-pub').value.trim(); }
      try { await api(c, 'paylink', { method: 'PUT', body }); const n = await api(c, ''); g.paylink = n.paylink; g.paylink_auto = n.paylink_auto; await paylink(c, caja, g); }
      catch (err) { document.getElementById('e-pl').textContent = err.message; b.disabled = false; }
    };
    const f = document.getElementById('f-link');
    if (f) f.onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-pl').textContent = '';
      const b = f.querySelector('button[type=submit]'); b.disabled = true;
      const v = (id) => document.getElementById(id).value;
      try {
        const r = await api(c, 'paylink/link', { body: { monto: num(v('pl-monto')), cliente: v('pl-cliente'), telefono: v('pl-tel'), correo: v('pl-correo'), descripcion: v('pl-desc') || undefined } });
        const tel = v('pl-tel').replace(/\D/g, '');
        const u = `https://wa.me/${tel.length === 8 ? '506' + tel : tel}?text=${encodeURIComponent(r.mensaje)}`;
        await paylink(c, caja, g);
        const out = document.getElementById('pl-out');
        out.innerHTML = `<div class="tarjeta" style="background:rgba(14,165,233,.08);border:1px solid rgba(14,165,233,.35)"><p style="white-space:pre-line;margin:0;overflow-wrap:anywhere">${esc(r.mensaje).replace(/\*([^*\n]+)\*/g, '<b>$1</b>')}</p>
          <div class="fila" style="gap:8px;justify-content:flex-start"><button class="btn sec" type="button" data-copia="${esc(r.mensaje)}">Copiar mensaje</button>${tel ? wa(esc(u), 'Abrir en WhatsApp') : ''}</div></div>`;
        out.querySelectorAll('[data-copia]').forEach((x) => x.onclick = copiar(x));
        out.scrollIntoView({ block: 'center' });
      } catch (err) { document.getElementById('e-pl').textContent = err.message; b.disabled = false; }
    };
    caja.querySelectorAll('[data-copia]').forEach((x) => x.onclick = copiar(x));
    accion(caja, '[data-cuota]', 'e-pl', async (b) => {
      if (!(await c.confirmar('Marcar como pagada', 'Hágalo solo si ya vio la plata en su cuenta.', 'Ya la vi'))) { b.disabled = false; return; }
      await api(c, 'paylink/cuota', { body: { token: b.dataset.cuota, n: Number(b.dataset.n) } }); await paylink(c, caja, g);
    });
    accion(caja, '[data-autono]', 'e-pl', async (b) => {
      const r = await api(c, 'paylink/auto/cancelar', { body: { token: b.dataset.autono } }); await paylink(c, caja, g);
      document.getElementById('pl-out')?.insertAdjacentHTML('afterbegin', `<p class="fino" role="status">✅ ${esc(r.nota || 'Cancelado.')}</p>`);
    });
    accion(caja, '[data-anular]', 'e-pl', async (b) => {
      if (!(await c.confirmar('Anular el enlace', 'Su cliente ya no podrá pagar con él.', 'Anular'))) { b.disabled = false; return; }
      await api(c, 'paylink/anular', { body: { token: b.dataset.anular } }); await paylink(c, caja, g);
    });
  }

  // ---------- Shopify: Doorstep y Bridge ----------
  const PROVINCIAS = ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón'];
  async function shopify(c, caja, g, tiene) {
    const { esc } = c;
    const s = g.shopify, ds = g.doorstep;
    const sueltos = s.conectada && (tiene.has('bridge') || tiene.has('doorstep')) ? (await api(c, 'bridge/sueltos')).sueltos : [];
    const esc2 = (ds.escalas || []);
    const desc = (n) => (esc2.find((x) => x.cantidad === n) || {}).descuento || '';
    caja.innerHTML = `<section class="tarjeta"><div class="fila"><h2>Shopify</h2>${s.conectada ? '<span class="chip ok">Conectado</span>' : s.listo ? '' : '<span class="chip aviso">Muy pronto</span>'}</div>
      ${s.conectada ? `<p class="muted">${esc(s.shop)}</p>` : s.listo ? `<p class="muted">Conecte su tienda con un clic. Shopify le pide permiso para crear órdenes y leer sus productos.</p>
        <form id="f-shop" class="importar" novalidate><input id="shop" placeholder="mitienda.myshopify.com" autocomplete="off" value="${esc(new URLSearchParams(location.search).get('shopify') || '')}"><button class="btn" type="submit">Conectar Shopify</button></form>`
        : '<p class="muted">La conexión con Shopify todavía no está lista. Doorstep y Bridge empiezan a funcionar apenas se abra, y no se venden antes.</p>'}
      ${s.conectada && tiene.has('doorstep') ? `<h3 style="margin:8px 0 0">Doorstep · pago al recibir</h3>
        ${s.activar_doorstep ? `<a class="btn" href="${esc(s.activar_doorstep)}" target="_blank" rel="noopener" style="align-self:flex-start">Poner el botón en mi tienda</a>
        <p class="fino">Se abre el editor de su tema con el botón listo: solo toque Guardar.</p>` : ''}
        ${ds.whatsapp || c.yo().whatsapp ? '' : '<p class="aviso-prueba"><b>Ponga su WhatsApp</b> aquí abajo: así su cliente tiene el botón «Confirmar por WhatsApp» apenas compra.</p>'}
        <form id="f-ds" style="display:flex;flex-direction:column;gap:10px" novalidate>
          <div class="fila" style="gap:8px;flex-wrap:wrap"><label class="c" style="flex:1;min-width:120px">Envío<input id="ds-envio" inputmode="decimal" value="${esc(ds.envio)}"></label>
          <label class="c" style="flex:1;min-width:140px">Envío gratis desde<input id="ds-gratis" inputmode="decimal" placeholder="Nunca" value="${esc(ds.gratis_desde ?? '')}"></label></div>
          <label class="c">Texto del botón<input id="ds-boton" maxlength="40" value="${esc(ds.boton)}"></label>
          <div class="fila" style="gap:8px;flex-wrap:wrap"><label class="c" style="flex:3;min-width:180px">Texto debajo del botón<input id="ds-sub" maxlength="90" placeholder="Usted paga cuando lo recibe 💵" value="${esc(ds.subtitulo || '')}"></label><label class="c" style="flex:1;min-width:90px">Color<input id="ds-color" type="color" value="${esc(ds.color || '#1B4F72')}" style="height:46px;padding:4px"></label></div>
          <label class="c">WhatsApp donde le confirman<input id="ds-wa" inputmode="tel" placeholder="El de su cuenta" value="${esc(ds.whatsapp || '')}"></label>
          <label class="fino" style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="chk" id="ds-conf" ${ds.confirmar ? 'checked' : ''}> Confirmar cada pedido antes de mandarlo a Shopify. Recomendado: así nadie le vacía el inventario con pedidos falsos.</label>
          <fieldset style="border:0;padding:0;margin:0"><legend class="fino">Provincias donde el envío se paga por adelantado</legend><div class="fila" style="gap:12px;justify-content:flex-start;flex-wrap:wrap">${PROVINCIAS.map((p) => `<label class="fino"><input type="checkbox" class="chk ds-lejos" value="${p}" ${(ds.lejos || []).includes(p) ? 'checked' : ''}> ${p}</label>`).join('')}</div></fieldset>
          <label class="c">Precio del envío en esas provincias<input id="ds-lejos-p" inputmode="decimal" placeholder="Igual que el normal" value="${esc(ds.envio_lejos ?? '')}"></label>
          <div class="fila" style="gap:8px;flex-wrap:wrap"><label class="c" style="flex:1;min-width:120px">Días hábiles de entrega<input id="ds-dias" inputmode="numeric" value="${esc(ds.dias_entrega)}"></label>
          <label class="c" style="flex:1;min-width:120px">Días en provincias lejanas<input id="ds-dias-l" inputmode="numeric" value="${esc(ds.dias_lejos)}"></label>
          <label class="c" style="flex:1;min-width:120px">Hora de corte<input id="ds-corte" inputmode="numeric" value="${esc(ds.hora_corte)}"></label></div>
          <div class="fila" style="gap:8px;flex-wrap:wrap"><label class="c" style="flex:1;min-width:140px">Descuento al llevar 2, en %<input id="ds-d2" inputmode="numeric" placeholder="Sin descuento" value="${esc(desc(2))}"></label>
          <label class="c" style="flex:1;min-width:140px">Descuento al llevar 3, en %<input id="ds-d3" inputmode="numeric" placeholder="Sin descuento" value="${esc(desc(3))}"></label></div>
          <label class="c">Recordarme el pedido sin confirmar<select id="ds-rec">${[[0, 'No recordar'], [1, 'A la hora'], [3, 'A las 3 horas'], [6, 'A las 6 horas'], [24, 'Al día siguiente']].map(([v, t]) => `<option value="${v}" ${ds.recordar_horas === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="fino" style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="chk" id="ds-ced" ${ds.pedir_cedula ? 'checked' : ''}> Pedir la cédula, opcional para su cliente</label>
          <button class="btn sec" type="submit" style="align-self:flex-start">Guardar</button></form>` : ''}
      ${sueltos.length ? `<h3 style="margin:8px 0 0">Productos sin emparejar</h3><p class="fino">El chat los vendió y no los encontramos solos. Toque uno, elija el de su catálogo y queda recordado.</p>
        <div>${sueltos.map((x, i) => `<div style="padding:8px 0;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:6px"><div class="fila" style="gap:8px"><span>${esc(x.titulo)}</span><button class="btn sec" data-buscar="${i}">Asignar</button></div><div data-lista="${i}" style="display:flex;flex-direction:column;gap:6px"></div></div>`).join('')}</div>` : ''}
      ${s.conectada && tiene.has('bridge') ? `<h3 style="margin:8px 0 0">Bridge · órdenes del chat</h3><p class="fino">Cada pedido de Closer o Concierge entra solo a Shopify.</p>` : ''}
      ${s.conectada && (tiene.has('conciliador') || tiene.has('paylink')) ? '<p class="fino">Las órdenes sin pagar de su Shopify aparecen solas en Cobros.</p>' : ''}
      ${s.conectada ? '<button class="btn peligro" id="shop-off" style="align-self:flex-start">Desconectar Shopify</button>' : ''}
      <p class="error" id="e-shop" role="alert"></p></section>`;
    const otraVez = () => shopify(c, caja, g, tiene);
    const f = document.getElementById('f-shop');
    if (f) f.onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-shop').textContent = '';
      try { const r = await api(c, 'shopify/conectar', { body: { shop: document.getElementById('shop').value } }); location.href = r.url; }
      catch (err) { document.getElementById('e-shop').textContent = err.message; }
    };
    const fd = document.getElementById('f-ds');
    if (fd) fd.onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-shop').textContent = '';
      const v = (id) => document.getElementById(id).value;
      try {
        const r = await api(c, 'doorstep', { method: 'PUT', body: { ...ds, envio: num(v('ds-envio')) || 0, gratis_desde: num(v('ds-gratis')) || null, boton: v('ds-boton'), subtitulo: v('ds-sub'), color: v('ds-color'), whatsapp: v('ds-wa'),
          dias_entrega: v('ds-dias'), dias_lejos: v('ds-dias-l'), hora_corte: v('ds-corte'), recordar_horas: Number(v('ds-rec')), pedir_cedula: document.getElementById('ds-ced').checked,
          escalas: [[2, v('ds-d2')], [3, v('ds-d3')]].filter((x) => Number(x[1]) > 0).map((x) => ({ cantidad: x[0], descuento: Number(x[1]) })),
          confirmar: document.getElementById('ds-conf').checked, lejos: [...caja.querySelectorAll('.ds-lejos:checked')].map((x) => x.value), envio_lejos: v('ds-lejos-p') === '' ? null : num(v('ds-lejos-p')) } });
        g.doorstep = r.ajustes; fd.querySelector('button[type=submit]').textContent = 'Guardado ✓';
      } catch (err) { document.getElementById('e-shop').textContent = err.message; }
    };
    accion(caja, '[data-buscar]', 'e-shop', async (b) => {
      const i = Number(b.dataset.buscar), x = sueltos[i], out = caja.querySelector(`[data-lista="${i}"]`);
      const buscar = async (q) => {
        const r = await api(c, 'bridge/productos?q=' + encodeURIComponent(q));
        out.innerHTML = `<div class="fila" style="gap:8px"><input value="${esc(q)}" placeholder="Buscar en su catálogo" style="flex:1;min-width:0"><button class="btn sec" type="button">Buscar</button></div>${r.productos.length ? r.productos.map((p, k) => `<button class="btn sec" type="button" data-es="${k}" style="text-align:left">${esc(p.titulo)}</button>`).join('') : '<p class="fino">No salió nada. Pruebe con otra palabra.</p>'}`;
        out.querySelector('input + button').onclick = () => buscar(out.querySelector('input').value).catch((e) => { document.getElementById('e-shop').textContent = e.message; });
        out.querySelectorAll('[data-es]').forEach((y) => y.onclick = async () => { const p = r.productos[Number(y.dataset.es)]; await api(c, 'bridge/asignar', { body: { titulo: x.titulo, variante: p.variante, nombre: p.titulo } }); await otraVez(); });
      };
      await buscar(x.titulo); b.disabled = false;
    });
    accion(caja, '#shop-off', 'e-shop', async (b) => {
      if (!(await c.confirmar('Desconectar Shopify', 'Doorstep y Bridge dejan de crear órdenes hasta que lo conecte de nuevo.', 'Desconectar'))) { b.disabled = false; return; }
      await api(c, 'shopify/desconectar', { body: {} }); g.shopify = { conectada: false, listo: s.listo }; await otraVez();
    });
  }

  // ---------- Pedidos: de todos los productos ----------
  async function pedidos(c, caja, g, tiene, q = '', cuantos = 10) {
    const { esc } = c;
    const todos = (await api(c, 'pedidos' + (q ? '?q=' + encodeURIComponent(q) : ''))).pedidos;
    const sospechosos = todos.filter((p) => p.estado === 'por_confirmar' && p.sospechoso === 1);
    const enRafaga = todos.filter((p) => p.estado === 'por_confirmar' && p.sospechoso === 2).length;
    let abiertos = 0; // solo los primeros que piden acción salen abiertos: la lista no se hace eterna
    const fila = (p, puedeAbrir) => {
      const mal = !p.shopify_nombre && p.shopify_intentos >= 3 && p.estado !== 'cancelado';
      const pendiente = p.estado === 'por_confirmar';
      const adelanto = pendiente && p.envio_estado === 'pendiente';
      const chip = p.estado === 'cancelado' ? ['', 'Cancelado'] : p.sospechoso === 2 && pendiente ? ['aviso', 'Llegó en ráfaga'] : p.sospechoso && pendiente ? ['peligro', 'Por revisar'] : pendiente ? ['aviso', 'Por confirmar'] : mal ? ['peligro', 'No entró a Shopify']
        : p.estado === 'pagado' ? ['ok', 'Pagado'] : p.entregado_en ? ['peligro', 'Entregado sin pago'] : p.estado === 'contra_entrega' ? ['aviso', 'Contra entrega'] : p.estado === 'por_verificar' ? ['aviso', 'Verificar pago'] : p.estado === 'parcial' ? ['aviso', 'Pagado en parte'] : ['', 'Pendiente'];
      const u = p.cliente_enlace;
      const botones = [
        adelanto ? `<button class="btn sec" data-envio="${p.id}">Mandar cobro del envío</button><button class="btn" data-conf="${p.id}" data-pago="pagado">Ya me pagó el envío: confirmar</button><button class="btn sec" data-conf="${p.id}" data-pago="por_cobrar">Confirmar y cobrarlo después</button>`
          : pendiente || mal ? `<button class="btn" data-conf="${p.id}">${mal ? 'Reintentar' : 'Confirmar'}</button>` : '',
        p.cambio ? `<button class="btn" data-cambio="${p.id}">Aplicar el cambio</button>` : '',
        !pendiente && p.estado !== 'cancelado' && !(p.entregado_en && p.estado === 'pagado') ? `<button class="btn sec" data-entregado="${p.id}" data-cobrado="1">${p.estado === 'pagado' ? 'Entregado' : 'Entregado y cobrado'}</button>${p.estado !== 'pagado' && !p.entregado_en ? `<button class="btn sec" data-entregado="${p.id}">Entregado, falta el pago</button>` : ''}` : '',
        u && u.whatsapp && !(p.sospechoso === 1 && pendiente) ? wa(esc(u.whatsapp), p.estado === 'pagado' ? 'Mandar comprobante' : 'Mandar enlace al cliente') : '',
        u ? `<button class="btn sec" data-copia="${esc(u.url)}">Copiar enlace</button>` : '',
        pendiente ? `<button class="btn peligro" data-desc="${p.id}">Descartar</button>` : '',
      ].join('');
      return `<details style="padding:8px 0;border-bottom:1px solid var(--line)" ${(pendiente && p.sospechoso !== 1 || p.cambio || mal) && puedeAbrir ? 'open' : ''}><summary class="fila" style="cursor:pointer;list-style:none;flex-wrap:nowrap;gap:8px"><span style="min-width:0">${esc(p.numero || '')}${p.shopify_nombre && p.shopify_nombre !== p.numero ? ' · Shopify ' + esc(p.shopify_nombre) : ''} · ${esc(p.cliente || '')} · ${plata(p.monto_menor, p.moneda)}</span><span class="chip ${chip[0]}" style="flex:none">${chip[1]} ▾</span></summary>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px"><p class="fino">${esc(p.direccion || '')}${p.fecha_estimada ? ' · entrega estimada ' + esc(p.fecha_estimada.split('-').reverse().slice(0, 2).join('/')) : ''}${mal ? ' · ' + esc(p.shopify_error || '') : ''}</p>
        ${adelanto ? `<p class="fino">🚚 Falta el envío por adelantado: <b>${plata(p.envio_menor - p.pagado_menor, p.moneda)}</b></p>` : ''}
        ${p.cambio ? `<p class="fino">El cliente cambió su pedido: ${p.cambio.lineas.map((l) => esc(l.titulo) + ' x ' + esc(l.cantidad)).join(', ')} · <b>${plata(p.cambio.monto_menor, p.moneda)}</b></p>` : ''}
        <div class="fila" style="gap:8px;justify-content:flex-start;flex-wrap:wrap">${botones}</div></div></details>`;
    };
    caja.innerHTML = `<section class="tarjeta"><h2>Pedidos</h2>
      <details><summary class="fino" style="cursor:pointer">Pegar varios pedidos de una vez</summary>
        <textarea id="pv" rows="4" style="width:100%;margin-top:8px" placeholder="Un pedido por línea&#10;Ana Solano, 8888-1111, 28900&#10;Luis Mora, 8888-2222, 15000"></textarea>
        <button class="btn sec" id="pv-ok" style="margin-top:8px">Anotar todos</button><p class="fino" id="pv-out"></p></details>
      ${enRafaga ? `<p class="aviso-prueba"><b>${enRafaga === 1 ? 'Un pedido llegó' : enRafaga + ' pedidos llegaron'} en ráfaga.</b> Confirme cada uno con el cliente antes de despachar.</p>` : ''}
      ${sospechosos.length ? `<p class="aviso-prueba"><b>${sospechosos.length === 1 ? 'Un pedido por revisar' : sospechosos.length + ' pedidos por revisar'}.</b> Llegaron en ráfaga y pueden ser de un robot. No se les escribió nada. <button class="btn peligro" id="desc-sos">Descartar todos los de revisar</button></p>` : ''}
      <p class="ok-msg" id="ped-ok" hidden></p><p class="error" id="e-ped" role="alert"></p>
      <form id="ped-f" class="fila" style="gap:8px" novalidate><input id="ped-q" placeholder="Buscar por nombre, teléfono o número" value="${esc(q)}" style="flex:1;min-width:0"><button class="btn sec" type="submit">Buscar</button></form>
      <div>${todos.length ? todos.slice(0, cuantos).map((p) => fila(p, p.cambio || ((p.estado === 'por_confirmar' && p.sospechoso !== 1) || (!p.shopify_nombre && p.shopify_intentos >= 3) ? abiertos++ < 3 : false))).join('') : `<p class="muted">${q ? 'No encontramos ese pedido.' : 'Todavía no hay pedidos.'}</p>`}</div>
      ${todos.length > cuantos ? '<button class="btn sec" id="ped-mas" type="button" style="align-self:flex-start">Ver más</button>' : ''}</section>`;
    document.getElementById('ped-f').onsubmit = (e) => { e.preventDefault(); pedidos(c, caja, g, tiene, document.getElementById('ped-q').value.trim()).catch((x) => { document.getElementById('e-ped').textContent = x.message; }); };
    const mas = document.getElementById('ped-mas'); if (mas) mas.onclick = () => pedidos(c, caja, g, tiene, q, cuantos + 20);
    const otraVez = async (msg) => { await pedidos(c, caja, g, tiene, q, cuantos); if (msg) { const x = document.getElementById('ped-ok'); x.textContent = msg; x.hidden = false; x.scrollIntoView({ block: 'center' }); } };
    caja.querySelectorAll('[data-copia]').forEach((x) => x.onclick = copiar(x));
    accion(caja, '#pv-ok', 'e-ped', async () => { const r = await api(c, 'pedidos/varios', { body: { texto: document.getElementById('pv').value } }); await otraVez(`${r.creados.length === 1 ? 'Un pedido anotado' : r.creados.length + ' pedidos anotados'}.${r.malas.length ? ' No entendimos: ' + r.malas.join(' | ') : ''}`); });
    accion(caja, '[data-conf]', 'e-ped', async (b) => { await api(c, 'pedidos/confirmar', { body: { pedido_id: Number(b.dataset.conf), envio: b.dataset.pago } }); await otraVez(); });
    accion(caja, '[data-envio]', 'e-ped', async (b) => {
      const r = await api(c, 'pedidos/envio', { body: { pedido_id: Number(b.dataset.envio) } });
      const a = document.createElement('a'); a.className = 'btn wa'; a.target = '_blank'; a.rel = 'noopener'; a.href = r.whatsapp; a.textContent = 'Abrir WhatsApp con el cobro'; b.replaceWith(a);
    });
    accion(caja, '[data-cambio]', 'e-ped', async (b) => {
      if (!(await c.confirmar('Aplicar el cambio', 'Se corrige la misma orden en su Shopify con lo que pidió el cliente. Si Shopify no deja editarla, se cancela y se crea una nueva.', 'Aplicar'))) { b.disabled = false; return; }
      const r = await api(c, 'bridge/cambio', { body: { pedido_id: Number(b.dataset.cambio) } }); await otraVez(r.nota || `Listo: la orden ${r.shopify} reemplaza a la ${r.reemplaza}.`);
    });
    accion(caja, '[data-entregado]', 'e-ped', async (b) => { const r = await api(c, 'pedidos/entregado', { body: { pedido_id: Number(b.dataset.entregado), cobrado: b.dataset.cobrado === '1' } }); await otraVez(r.nota); });
    accion(caja, '[data-desc]', 'e-ped', async (b) => {
      if (!(await c.confirmar('Descartar el pedido', 'No entra a su Shopify.', 'Descartar'))) { b.disabled = false; return; }
      await api(c, 'pedidos/confirmar', { body: { pedido_id: Number(b.dataset.desc), accion: 'descartar' } }); await otraVez();
    });
    accion(caja, '#desc-sos', 'e-ped', async (b) => {
      if (!(await c.confirmar('Descartar todos los de revisar', 'No entran a su Shopify.', 'Descartar'))) { b.disabled = false; return; }
      const r = await api(c, 'pedidos/confirmar', { body: { accion: 'descartar_sospechosos' } }); await otraVez(r.descartados === 1 ? '1 pedido descartado.' : `${r.descartados} pedidos descartados.`);
    });
  }

  window.CuentaCobros = { ver, PRODS };
})();
