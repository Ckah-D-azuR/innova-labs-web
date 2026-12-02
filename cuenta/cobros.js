// /cuenta#cobros: Conciliador, Paylink, Doorstep y Bridge, by Innova Labs (1-dic-2026).
// Habla con el Worker innova-labs-pagos con la MISMA sesión de /cuenta. Va aparte de index.html para no chocar con otras ramas.
(() => {
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = (LOCAL ? (new URLSearchParams(location.search).get('pagos') || 'http://localhost:8882') : 'https://innova-labs-pagos.innovazone-cr.workers.dev') + '/api/pagos/';
  const PRODS = {
    conciliador: { nombre: 'Conciliador', txt: 'Lee la foto del comprobante, avisa si es falso o repetido y lo pega al pedido.' },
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

  async function ver(c, sub) {
    const { vista, esc } = c;
    const g = await api(c, '');
    const tiene = new Set(g.productos);
    const aviso = sub === 'shopify-ok' ? '<p class="aviso-prueba" style="background:#dcfce7;border-color:#86efac;color:#14532d">Listo: su Shopify quedó conectado.</p>'
      : sub === 'shopify-error' ? '<p class="aviso-prueba">No se pudo conectar Shopify. Pruebe de nuevo; si sigue, revise que escribió bien su tienda.</p>' : '';
    const hayShopify = await fetch(API.replace('/api/pagos/', '/disponibles')).then((r) => r.json()).then((x) => x.shopify === true).catch(() => false);
    const pronto = (k) => !hayShopify && (k === 'doorstep' || k === 'bridge');
    const falta = Object.keys(PRODS).filter((k) => !tiene.has(k));
    const enCRC = c.yo().moneda === 'CRC';
    vista.innerHTML = `${aviso}<div><h1>Cobros</h1><p class="muted" style="margin-top:4px">Comprobantes, enlaces de pago y pedidos, en un solo lugar.</p></div>
      ${tiene.has('conciliador') ? '<div id="c-conc"></div>' : ''}
      ${tiene.has('paylink') ? '<div id="c-pay"></div>' : ''}
      ${tiene.has('doorstep') || tiene.has('bridge') ? '<div id="c-shop"></div>' : ''}
      ${falta.length ? `<section class="tarjeta"><h2>${tiene.size ? 'Sumar otro' : '¿Qué quiere activar?'}</h2><div class="activar">${falta.map((k) => `<div class="op"><b>${PRODS[k].nombre}</b>
        <span class="precio">${enCRC ? '₡2.500' : 'US$5'}<small> /mes</small></span><span class="fino">${PRODS[k].txt}${pronto(k) ? ' Todavía no está a la venta.' : ' 14 días gratis.'}</span>${pronto(k) ? '<span class="chip" style="align-self:flex-start">Muy pronto</span>' : `<a class="btn sec" href="#plan/${k}">Probar 14 días</a>`}</div>`).join('')}</div></section>` : ''}
      ${tiene.size ? `<section class="tarjeta"><h2>Conectar su sistema</h2><p class="muted">Closer usa esto solo. Si tiene su propia web o sistema, con esta llave puede mandar comprobantes, pedidos y enlaces.</p>
        <div class="fila"><span class="fino">${g.llave ? 'Ya tiene una llave. Si la pierde, cree otra: la vieja deja de servir.' : 'Todavía no tiene llave.'}</span><button class="btn sec" id="llave">${g.llave ? 'Crear otra llave' : 'Crear llave'}</button></div>
        <p class="fino" id="llave-out"></p>
        <label class="c">Avísenos de cada pago en esta dirección, si quiere<input id="aviso-url" inputmode="url" placeholder="https://su-sistema.com/aviso" value="${esc(g.aviso_url || '')}"></label>
        <button class="btn sec" id="aviso-ok" style="align-self:flex-start">Guardar</button><p class="error" id="e-llave" role="alert"></p></section>` : ''}`;

    if (tiene.has('conciliador')) await conciliador(c, document.getElementById('c-conc'));
    if (tiene.has('paylink')) await paylink(c, document.getElementById('c-pay'), g);
    if (tiene.has('doorstep') || tiene.has('bridge')) await shopify(c, document.getElementById('c-shop'), g, tiene);
    const ll = document.getElementById('llave');
    if (ll) ll.onclick = async () => {
      if (g.llave && !(await c.confirmar('Crear otra llave', 'La llave que tiene ahora deja de servir. Tendrá que poner la nueva donde usaba la vieja.', 'Crear otra'))) return;
      try { const r = await api(c, 'llave', { body: {} }); document.getElementById('llave-out').innerHTML = `Su llave: <code style="word-break:break-all">${esc(r.llave)}</code><br>${esc(r.nota)}`; }
      catch (e) { document.getElementById('e-llave').textContent = e.message; }
    };
    const ao = document.getElementById('aviso-ok');
    if (ao) ao.onclick = async () => {
      try { await api(c, 'ajustes', { method: 'PUT', body: { aviso_url: document.getElementById('aviso-url').value.trim() } }); ao.textContent = 'Guardado'; }
      catch (e) { document.getElementById('e-llave').textContent = e.message; }
    };
  }

  // ---------- Conciliador ----------
  async function conciliador(c, caja) {
    const { esc } = c;
    const d = await api(c, 'conciliador');
    const cuentas = d.cuentas.length ? d.cuentas : [{}];
    const filaCuenta = (x) => `<div class="fila cuenta" style="gap:8px"><input class="cv" placeholder="SINPE, IBAN o cuenta" value="${esc(x.valor || '')}" style="flex:1"><input class="ct" placeholder="A nombre de" value="${esc(x.titular || '')}" style="flex:1"></div>`;
    const comp = (x) => {
      const [k, t] = ESTADOS[x.estado] || ['', x.estado];
      const opciones = d.pedidos_abiertos.map((p) => `<option value="${p.id}">${esc(p.numero || '#' + p.id)} · ${esc(p.cliente || '')} · ${plata(p.monto_menor - p.pagado_menor, p.moneda)}</option>`).join('');
      return `<div style="padding:12px 0;border-bottom:1px solid var(--line)"><div class="fila"><b>${x.monto_menor ? plata(x.monto_menor, x.moneda || 'CRC') : 'Sin monto'}</b><span class="chip ${k}">${t}</span></div>
        <p class="fino">${esc(x.nombre_origen || 'Quien pagó: no se ve')} · ${esc(x.banco || '')} · ref. ${esc(x.referencia || 'sin referencia')}${x.pedido_numero ? ` · pedido ${esc(x.pedido_numero)}` : ''}</p>
        ${x.motivos.length ? `<p class="fino">${x.motivos.map(esc).join(' ')}</p>` : ''}
        ${x.estado === 'por_confirmar' ? `<p class="fino">Todavía no cuenta como pagado. Mire su banco y, si la plata está, confírmela.</p><button class="btn" data-conf="${x.id}">La plata entró</button>` : ''}
        ${(x.estado === 'sin_pedido' || x.estado === 'dudoso') && opciones ? `<div class="fila" style="gap:8px"><select data-lig-sel="${x.id}" style="flex:1"><option value="">Pegar a un pedido…</option>${opciones}</select><button class="btn sec" data-lig="${x.id}">La plata entró: pegar</button></div>` : ''}</div>`;
    };
    caja.innerHTML = `<section class="tarjeta"><div class="fila"><h2>Conciliador</h2><span class="fino">${d.usados_mes} de ${d.tope_mes} este mes</span></div>
      <label class="btn" style="align-self:flex-start;cursor:pointer">Subir foto del comprobante<input type="file" id="foto" accept="image/*" hidden></label>
      <div id="res-foto"></div><p class="error" id="e-foto" role="alert"></p>
      <p class="fino">La foto sola nunca marca un pedido como pagado: mire su banco y toque <b>La plata entró</b>.</p>
      <details><summary class="fino" style="cursor:pointer">Sus cuentas: a dónde debe llegar la plata</summary>
        <div id="cuentas" style="display:flex;flex-direction:column;gap:8px;margin-top:8px">${cuentas.map(filaCuenta).join('')}</div>
        <div class="fila" style="margin-top:8px"><button class="btn sec" id="mas-cuenta" type="button">Otra cuenta</button><button class="btn sec" id="guardar-cuentas" type="button">Guardar cuentas</button></div></details>
      <details><summary class="fino" style="cursor:pointer">Anotar un pedido a mano</summary>
        <div class="fila" style="gap:8px;margin-top:8px;flex-wrap:wrap"><input id="np-cliente" placeholder="Cliente" style="flex:2"><input id="np-tel" placeholder="Teléfono" inputmode="tel" style="flex:1"><input id="np-monto" placeholder="Monto" inputmode="decimal" style="flex:1"><button class="btn sec" id="np-ok">Anotar</button></div></details>
      <h3 style="margin:8px 0 0">Últimos comprobantes</h3>
      <div>${d.comprobantes.length ? d.comprobantes.map(comp).join('') : '<p class="muted">Todavía no hay comprobantes.</p>'}</div>
      <p class="error" id="e-conc2" role="alert"></p></section>`;
    document.getElementById('foto').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const res = document.getElementById('res-foto'); res.innerHTML = '<p class="cargando">Leyendo el comprobante…</p>'; document.getElementById('e-foto').textContent = '';
      const fd = new FormData(); fd.append('foto', f);
      try { await api(c, 'conciliador/foto', { body: fd }); await conciliador(c, caja); }
      catch (err) { res.innerHTML = ''; document.getElementById('e-foto').textContent = err.message; }
    };
    document.getElementById('mas-cuenta').onclick = () => document.getElementById('cuentas').insertAdjacentHTML('beforeend', filaCuenta({}));
    document.getElementById('guardar-cuentas').onclick = async () => {
      const cs = [...caja.querySelectorAll('.cuenta')].map((x) => ({ tipo: 'cuenta', valor: x.querySelector('.cv').value.trim(), titular: x.querySelector('.ct').value.trim() })).filter((x) => x.valor);
      try { await api(c, 'conciliador/cuentas', { method: 'PUT', body: { cuentas: cs } }); await conciliador(c, caja); } catch (err) { document.getElementById('e-conc2').textContent = err.message; }
    };
    document.getElementById('np-ok').onclick = async () => {
      try { await api(c, 'pedidos', { body: { cliente: document.getElementById('np-cliente').value, telefono: document.getElementById('np-tel').value, monto: document.getElementById('np-monto').value.replace(/[^\d.,]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.') } }); await conciliador(c, caja); }
      catch (err) { document.getElementById('e-conc2').textContent = err.message; }
    };
    caja.querySelectorAll('[data-conf]').forEach((b) => b.onclick = async () => {
      b.disabled = true; document.getElementById('e-conc2').textContent = '';
      try { await api(c, 'conciliador/ligar', { body: { comprobante_id: Number(b.dataset.conf) } }); await conciliador(c, caja); }
      catch (err) { document.getElementById('e-conc2').textContent = err.message; b.disabled = false; }
    });
    caja.querySelectorAll('[data-lig]').forEach((b) => b.onclick = async () => {
      const p = caja.querySelector(`[data-lig-sel="${b.dataset.lig}"]`).value; if (!p) return;
      try { await api(c, 'conciliador/ligar', { body: { comprobante_id: Number(b.dataset.lig), pedido_id: Number(p) } }); await conciliador(c, caja); }
      catch (err) { document.getElementById('e-conc2').textContent = err.message; }
    });
  }

  // ---------- Paylink ----------
  async function paylink(c, caja, g) {
    const { esc } = c;
    const a = g.paylink;
    const l = (await api(c, 'paylink')).links;
    const listo = a && (a.pasarela === 'propio' || a.llave_guardada);
    caja.innerHTML = `<section class="tarjeta"><h2>Paylink</h2>
      ${listo ? `<form id="f-link" class="fila" style="gap:8px;flex-wrap:wrap" novalidate><input id="pl-monto" placeholder="Monto" inputmode="decimal" style="flex:1;min-width:110px" required><input id="pl-cliente" placeholder="Cliente" style="flex:2;min-width:140px"><input id="pl-tel" placeholder="WhatsApp" inputmode="tel" style="flex:1;min-width:120px"><input id="pl-desc" placeholder="Qué compra" style="flex:2;min-width:140px"><button class="btn" type="submit">Crear enlace</button></form>
        <div id="pl-out"></div>` : '<p class="muted">Primero elija con qué pasarela cobra. La plata va directo a su cuenta.</p>'}
      <details ${listo ? '' : 'open'}><summary class="fino" style="cursor:pointer">Pasarela y cuotas${a ? ` · ${a.pasarela === 'onvo' ? 'ONVO' : a.pasarela === 'stripe' ? 'Stripe' : 'su enlace'}${a.modo_prueba ? ' de prueba' : ''}` : ''}</summary>
        <form id="f-pl" style="display:flex;flex-direction:column;gap:10px;margin-top:8px" novalidate>
          <label class="c">Pasarela<select id="pl-pas"><option value="onvo">ONVO</option><option value="stripe">Stripe</option><option value="propio">Mi propio enlace de pago</option></select></label>
          <label class="c" id="pl-k">Llave secreta de su pasarela${a && a.llave_guardada ? ' · ya guardada, déjela en blanco para no cambiarla' : ''}<input id="pl-sec" type="password" autocomplete="off" placeholder="onvo_live_secret_key_… o sk_live_…"></label>
          <label class="c" id="pl-p" hidden>Su enlace, con {monto} donde va el monto<input id="pl-plant" inputmode="url" placeholder="https://pagos.mitienda.com/?monto={monto}&pedido={pedido}" value="${esc(a && a.plantilla || '')}"></label>
          <fieldset style="border:0;padding:0;margin:0"><legend class="fino">Cuotas sin recargo que puede elegir el cliente</legend><div class="fila" style="gap:14px;justify-content:flex-start">
            ${[2, 3, 4, 6].map((n) => `<label class="fino"><input type="checkbox" class="pl-cu" value="${n}" ${a && a.cuotas.includes(n) ? 'checked' : ''}> ${n}</label>`).join('')}</div></fieldset>
          <label class="c">Cada<select id="pl-cada">${[7, 15, 30].map((n) => `<option value="${n}" ${(a ? a.cada_dias : 15) === n ? 'selected' : ''}>${n} días</option>`).join('')}</select></label>
          <button class="btn sec" type="submit" style="align-self:flex-start">Guardar</button></form></details>
      <p class="error" id="e-pl" role="alert"></p>
      ${l.length ? `<h3 style="margin:8px 0 0">Enlaces</h3>${l.map((x) => `<div class="fila" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(x.numero)} · ${esc(x.cliente || '')} · ${plata(x.total, x.moneda)}${x.cuotas > 1 ? ` · ${x.pagadas} de ${x.cuotas} cuotas` : ''}</span><span class="chip ${x.estado === 'pagado' ? 'ok' : ''}">${x.estado === 'pagado' ? 'Pagado' : x.pagado_menor ? 'Pagado en parte' : 'Pendiente'}</span></div>`).join('')}` : ''}</section>`;
    const pas = document.getElementById('pl-pas');
    const vis = () => { document.getElementById('pl-k').hidden = pas.value === 'propio'; document.getElementById('pl-p').hidden = pas.value !== 'propio'; };
    if (a) pas.value = a.pasarela; vis(); pas.onchange = vis;
    document.getElementById('f-pl').onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-pl').textContent = '';
      const body = { pasarela: pas.value, secreto: document.getElementById('pl-sec').value.trim(), plantilla: document.getElementById('pl-plant').value.trim(),
        cuotas: [1, ...[...caja.querySelectorAll('.pl-cu:checked')].map((x) => Number(x.value))], cada_dias: Number(document.getElementById('pl-cada').value) };
      try { await api(c, 'paylink', { method: 'PUT', body }); g.paylink = (await api(c, '')).paylink; await paylink(c, caja, g); }
      catch (err) { document.getElementById('e-pl').textContent = err.message; }
    };
    const f = document.getElementById('f-link');
    if (f) f.onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-pl').textContent = '';
      const monto = document.getElementById('pl-monto').value.replace(/[^\d.,]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.');
      try {
        const r = await api(c, 'paylink/link', { body: { monto, cliente: document.getElementById('pl-cliente').value, telefono: document.getElementById('pl-tel').value, descripcion: document.getElementById('pl-desc').value || undefined } });
        const tel = document.getElementById('pl-tel').value.replace(/\D/g, '');
        const wa = `https://wa.me/${tel.length === 8 ? '506' + tel : tel}?text=${encodeURIComponent(r.mensaje)}`;
        document.getElementById('pl-out').innerHTML = `<div class="tarjeta" style="background:rgba(14,165,233,.08);border:1px solid rgba(14,165,233,.35)"><p style="white-space:pre-line;margin:0">${esc(r.mensaje)}</p>
          <div class="fila" style="gap:8px;justify-content:flex-start"><button class="btn sec" id="pl-copiar" type="button">Copiar mensaje</button>${tel ? `<a class="btn wa" href="${esc(wa)}" target="_blank" rel="noopener">Abrir en WhatsApp</a>` : ''}</div></div>`;
        document.getElementById('pl-copiar').onclick = async (ev) => { try { await navigator.clipboard.writeText(r.mensaje); ev.target.textContent = 'Copiado'; } catch (_) { ev.target.textContent = 'Cópielo a mano'; } };
      } catch (err) { document.getElementById('e-pl').textContent = err.message; }
    };
  }

  // ---------- Shopify: Doorstep y Bridge ----------
  async function shopify(c, caja, g, tiene) {
    const { esc } = c;
    const s = g.shopify, ds = g.doorstep;
    const ps = s.conectada ? (await api(c, 'pedidos')).pedidos.filter((p) => p.shopify_nombre || p.shopify_error).slice(0, 10) : [];
    caja.innerHTML = `<section class="tarjeta"><div class="fila"><h2>Shopify</h2>${s.conectada ? '<span class="chip ok">Conectado</span>' : ''}</div>
      ${s.conectada ? `<p class="muted">${esc(s.shop)}</p>` : `<p class="muted">Conecte su tienda con un clic. Shopify le pide permiso para crear órdenes y leer sus productos; nada más.</p>
        <form id="f-shop" class="importar" novalidate><input id="shop" placeholder="mitienda.myshopify.com" autocomplete="off" value="${esc(new URLSearchParams(location.search).get('shopify') || '')}"><button class="btn" type="submit">Conectar Shopify</button></form>`}
      ${s.conectada && tiene.has('doorstep') ? `<h3 style="margin:8px 0 0">Doorstep · pago al recibir</h3>
        <a class="btn" href="${esc(s.activar_doorstep)}" target="_blank" rel="noopener" style="align-self:flex-start">Poner el botón en mi tienda</a>
        <p class="fino">Se abre el editor de su tema con el botón listo: solo toque Guardar.</p>
        <form id="f-ds" class="fila" style="gap:8px;flex-wrap:wrap" novalidate>
          <label class="c" style="flex:1;min-width:120px">Envío<input id="ds-envio" inputmode="decimal" value="${esc(ds.envio)}"></label>
          <label class="c" style="flex:1;min-width:140px">Envío gratis desde<input id="ds-gratis" inputmode="decimal" placeholder="Nunca" value="${esc(ds.gratis_desde ?? '')}"></label>
          <label class="c" style="flex:2;min-width:180px">Texto del botón<input id="ds-boton" value="${esc(ds.boton)}"></label>
          <button class="btn sec" type="submit" style="align-self:flex-end">Guardar</button></form>` : ''}
      ${s.conectada && tiene.has('bridge') ? `<h3 style="margin:8px 0 0">Bridge · órdenes del chat</h3><p class="fino">Cada pedido de Closer o Concierge entra solo a Shopify.</p>` : ''}
      ${ps.length ? ps.map((p) => `<div class="fila" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(p.numero || '')} · ${esc(p.cliente || '')} · ${plata(p.monto_menor, p.moneda)} · ${esc(p.origen)}</span>
        <span class="chip ${p.shopify_nombre ? 'ok' : 'aviso'}">${p.shopify_nombre ? 'Shopify ' + esc(p.shopify_nombre) : 'Reintentando'}</span></div>`).join('') : ''}
      ${s.conectada ? '<button class="btn peligro" id="shop-off" style="align-self:flex-start">Desconectar Shopify</button>' : ''}
      <p class="error" id="e-shop" role="alert"></p></section>`;
    const f = document.getElementById('f-shop');
    if (f) f.onsubmit = async (e) => {
      e.preventDefault(); document.getElementById('e-shop').textContent = '';
      try { const r = await api(c, 'shopify/conectar', { body: { shop: document.getElementById('shop').value } }); location.href = r.url; }
      catch (err) { document.getElementById('e-shop').textContent = err.message; }
    };
    const fd = document.getElementById('f-ds');
    if (fd) fd.onsubmit = async (e) => {
      e.preventDefault();
      const n = (id) => document.getElementById(id).value.replace(/[^\d.,]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.');
      try { await api(c, 'doorstep', { method: 'PUT', body: { envio: n('ds-envio') || 0, gratis_desde: n('ds-gratis') || null, boton: document.getElementById('ds-boton').value } }); fd.querySelector('button').textContent = 'Guardado'; }
      catch (err) { document.getElementById('e-shop').textContent = err.message; }
    };
    const off = document.getElementById('shop-off');
    if (off) off.onclick = async () => {
      if (!(await c.confirmar('Desconectar Shopify', 'Doorstep y Bridge dejan de crear órdenes hasta que lo conecte de nuevo.', 'Desconectar'))) return;
      await api(c, 'shopify/desconectar', { body: {} }); await shopify(c, caja, { ...g, shopify: { conectada: false, listo: true } }, tiene);
    };
  }

  window.CuentaCobros = { ver, PRODS };
})();
