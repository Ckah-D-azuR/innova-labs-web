// Asistente de arranque (Kevin 3-dic: «lo más fácil, aunque falte tanto, lo más rápido, interactivo, sencillo y fácil de hacer»).
// Un solo motor y una configuración de pasos por producto. Una pregunta por pantalla, barra de avance y tiempo que falta.
// El avance se guarda en el aparato y en la cuenta: se puede salir y volver. No guarda llaves ni contraseñas.
// No cobra ni conecta WhatsApp o CRM por su cuenta: para eso lleva a las pantallas que ya existen.
(() => {
  'use strict';
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const q = new URLSearchParams(location.search);
  const control = () => { try { return localStorage.getItem('control_api'); } catch (_) { return null; } };
  const OTROS = {
    cobro: () => (LOCAL ? q.get('api') || 'http://localhost:8787' : 'https://innova-labs-cobro.innovazone-cr.workers.dev'),
    concierge: () => (LOCAL ? q.get('concierge') || 'http://127.0.0.1:8799' : 'https://innova-labs-concierge.innovazone-cr.workers.dev') + '/api/cuenta/concierge/',
    pagos: () => (LOCAL ? q.get('pagos') || 'http://localhost:8882' : 'https://innova-labs-pagos.innovazone-cr.workers.dev') + '/api/pagos/',
    control: () => (LOCAL ? control() || 'http://127.0.0.1:8891' : 'https://innova-labs-control.innovazone-cr.workers.dev') + '/api/control/',
    estudio: () => (LOCAL ? q.get('e') || 'http://127.0.0.1:8871' : 'https://innova-labs-estudio.innovazone-cr.workers.dev') + '/api/estudio/',
  };

  let C = null;      // lo que presta index.html
  let E = null;      // asistente abierto
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const miles = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const plata = (n, m) => (m === 'USD' ? 'US$' + (Number.isInteger(+n) ? n : Number(n).toFixed(2).replace('.', ',')) : '₡' + miles(n));
  const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const poner = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const sinHttps = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const numero = (v) => { const s = String(v ?? '').replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return s ? Number(s) : NaN; };

  /** Llamada a otro Worker con la misma sesión de /cuenta. */
  async function otro(base, ruta, cuerpo, metodo) {
    let r;
    try {
      r = await fetch(OTROS[base]() + ruta, { method: metodo || (cuerpo ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + C.sesion(), ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    } catch (_) { throw new Error('Sin conexión. Revise su internet e intente de nuevo.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) throw Object.assign(new Error(d.error && d.error !== 'sesion' ? d.error : 'No se pudo. Intente de nuevo.'), { status: r.status, datos: d });
    return d;
  }
  const api = (ruta, op) => C.api(ruta, op);

  // ---------- piezas de pantalla ----------
  const campo = (id, rotulo, o = {}) => `<label class="arr-campo"><span>${esc(rotulo)}</span><input id="${id}" type="${o.tipo || 'text'}" value="${esc(o.valor ?? '')}" placeholder="${esc(o.ej || '')}" ${o.modo ? `inputmode="${o.modo}"` : ''} autocomplete="${o.auto || 'off'}" autocapitalize="${o.mayus || 'off'}" ${o.max ? `maxlength="${o.max}"` : ''}></label>`;
  const area = (id, rotulo, valor, ej) => `<label class="arr-campo"><span>${esc(rotulo)}</span><textarea id="${id}" rows="4" maxlength="1000" placeholder="${esc(ej || '')}">${esc(valor || '')}</textarea></label>`;
  /** Tarjetas grandes para elegir. `varias` permite marcar más de una. */
  const elegir = (nombre, lista, marcados = [], varias = false) => `<div class="arr-opciones" role="group">${lista.map(([v, t, d]) => `<label class="arr-op"><input type="${varias ? 'checkbox' : 'radio'}" name="${nombre}" value="${esc(v)}" ${marcados.includes(v) ? 'checked' : ''}><span><b>${esc(t)}</b>${d ? `<i>${esc(d)}</i>` : ''}</span></label>`).join('')}</div>`;
  const marcados = (n) => [...E.raiz.querySelectorAll(`input[name="${n}"]:checked`)].map((x) => x.value);
  const val = (id) => { const x = E.raiz.querySelector('#' + id); return x ? x.value.trim() : ''; };
  const lista = (filas) => `<ul class="arr-lista">${filas.map(([ok, t, d]) => `<li class="${ok ? 'ok' : 'falta'}"><span aria-hidden="true">${ok ? '✓' : '!'}</span><div><b>${esc(t)}</b>${d ? `<i>${esc(d)}</i>` : ''}</div></li>`).join('')}</ul>`;
  const nota = (t) => `<p class="arr-nota">${t}</p>`;
  const copiable = (id, texto) => `<div class="arr-codigo"><code id="${id}">${esc(texto)}</code><button type="button" data-copiar="${id}">Copiar</button></div>`;
  const falla = (m) => { throw new Error(m); };

  // ---------- pasos comunes ----------
  const nombreTienda = () => E.s.datos.nombre || (C.yo().sin_nombre ? '' : C.yo().nombre);
  const pasoNombre = {
    id: 'nombre', seg: 8, si: () => C.yo().sin_nombre,
    ver: () => {
      const d = E.s.mem.det || {}; const logo = d.logo || E.s.datos.logo;
      return {
        titulo: d.nombre ? '¿Así se llama su tienda?' : '¿Cómo se llama su tienda?', sub: 'Es el nombre que van a ver sus clientes.',
        cuerpo: `${logo ? `<img class="arr-logo" src="${esc(logo)}" alt="Logo de su tienda" referrerpolicy="no-referrer">` : ''}${campo('a-nombre', 'Nombre de la tienda', { valor: E.s.datos.nombre || d.nombre, auto: 'organization', mayus: 'words', max: 120, ej: 'Flores del Valle' })}`,
        principal: 'Continuar', hacer: async () => {
          const n = val('a-nombre'); if (n.length < 2) falla('Escriba el nombre de su tienda.');
          await api('nombre', { body: { nombre_tienda: n } }); E.s.datos.nombre = n; await C.refrescarYo();
          if (E.s.mem.trasNombre) E.s.mem.trasNombre();
        },
      };
    },
  };

  /** Pregunta la web y adivina nombre, logo, moneda, país y WhatsApp. `luego(det)` corre al continuar. */
  const pasoWeb = (o = {}) => ({
    id: 'web', seg: o.seg || 15, si: o.si, exige: o.exige,
    ver: () => ({
      titulo: '¿Cuál es la web de su tienda?', sub: o.sub || 'De ahí sacamos el nombre, el logo y la moneda para que usted no los escriba.',
      cuerpo: campo('a-web', 'Dirección de su web', { valor: sinHttps(E.s.datos.web || E.s.mem.webAnterior), modo: 'url', auto: 'url', ej: 'mitienda.com' }),
      principal: 'Leer mi web', ocupado: 'Mirando su web…', hacer: async () => {
        const url = val('a-web'); if (!url) falla('Escriba la dirección de su web o toque «No tengo web».');
        const d = await api('arranque/detectar', { body: { url } });
        E.s.mem.det = d; E.s.datos.web = d.url;
        for (const k of ['logo', 'moneda', 'pais', 'plataforma']) if (d[k]) E.s.datos[k] = d[k]; else delete E.s.datos[k];
        if (o.luego) await o.luego(d);
      },
      otro: o.sinWeb === false ? null : { texto: 'No tengo web', hacer: () => { E.s.datos.web = ''; E.s.mem.det = null; E.s.mem.sinWeb = true; } },
    }),
  });

  // Lo que se cobra al mes: la activación y la tarjeta son las de siempre, en Plan y cobro.
  const pasoActivar = (k, nombre, que) => ({
    id: 'activar', seg: 40, exige: true, si: () => !E.s.mio?.tiene,
    ver: () => {
      const p = E.s.mio;
      if (!p || p.estado === 'pronto') return { titulo: `${nombre}, muy pronto.`, sub: 'Todavía no está a la venta y no se le cobra nada.', principal: 'Volver a mi panel', hacer: () => { salir('#productos'); return false; } };
      return {
        titulo: `Active ${nombre}.`, sub: que,
        cuerpo: `<p class="arr-precio">${p.precio ? esc(plata(p.precio, p.moneda)) : ''}<small> al mes</small></p>${nota('La primera vez trae 14 días gratis. En la pantalla siguiente confirma y, si hace falta, guarda su tarjeta. Al terminar vuelve aquí solo.')}`,
        principal: 'Activar', hacer: () => { guardar(); salir('#plan/' + k); return false; },
      };
    },
  });

  const pasoFin = (o) => ({ id: 'fin', seg: 0, final: true, ver: async () => { const v = await o(); return { principal: 'Ir a mi panel', hacer: () => { salir('#inicio'); return false; }, ...v }; } });

  // ---------- chat de prueba: contesta el motor real de Closer, con 10 mensajes por cuenta que cuenta el servidor ----------
  const rico = (t) => esc(t)
    .replace(/\*([^*\n<>]+)\*/g, '<b>$1</b>')
    .replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.replace(/^https?:\/\//, '')}</a>`);
  const cupo = (n) => (n <= 0 ? 'Ya usó sus mensajes de prueba.' : n === 1 ? 'Le queda 1 mensaje de prueba.' : `Le quedan ${n} mensajes de prueba.`);
  function chatPrueba(sugerencias) {
    return `<div class="arr-chat"><p class="arr-cupo" id="a-cupo" aria-live="polite"></p><div class="arr-globos" id="a-globos" aria-live="polite"></div>
      <div class="arr-sugeridas">${sugerencias.map((s) => `<button type="button" data-preguntar="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div class="arr-enviar"><input id="a-pregunta" placeholder="Escriba como su cliente" maxlength="200" aria-label="Su mensaje" autocomplete="off"><button type="button" id="a-mandar" aria-label="Enviar">↑</button></div></div>`;
  }
  function montarChat(producto, estado) {
    const caja = E.raiz.querySelector('#a-globos'), campoP = E.raiz.querySelector('#a-pregunta');
    const globo = (clase, html) => { const p = document.createElement('div'); p.className = clase; p.innerHTML = html; caja.appendChild(p); caja.scrollTop = caja.scrollHeight; return p; };
    const foto = (u) => (/^https:\/\//.test(u || '') ? `<img src="${esc(u)}" alt="" referrerpolicy="no-referrer">` : '');
    let ocupado = false, quedan = estado.restantes;
    const contar = (n) => {
      quedan = n; E.raiz.querySelector('#a-cupo').textContent = cupo(n);
      if (n > 0) return;
      for (const x of E.raiz.querySelectorAll('.arr-chat input,.arr-chat button')) x.disabled = true;
      campoP.placeholder = 'Prueba terminada';
    };
    const burbuja = (b) => {
      const texto = b.titulo ? `<b>${esc(b.titulo)}</b>\n${esc(b.precio || '')}` : rico(b.texto || '');
      const botones = (b.botones || []).map((t) => (t === 'Enviar ubicación' ? `<span>📍 ${esc(t)}</span>` : `<button type="button" data-boton="${esc(t)}">${esc(t)}</button>`)).join('');
      const p = globo('msg', `${foto(b.imagen)}<p>${texto}</p>${botones ? `<div class="arr-botones">${botones}</div>` : ''}`);
      p.querySelectorAll('[data-boton]').forEach((x) => { x.disabled = quedan <= 0; x.onclick = () => preguntar(x.dataset.boton); });
      p.querySelectorAll('img').forEach((i) => { i.onerror = () => i.remove(); });
    };
    const preguntar = async (texto) => {
      if (!texto || ocupado || quedan <= 0) return;
      ocupado = true; campoP.value = ''; caja.querySelector('.guia')?.remove();
      const mio = globo('cli', esc(texto)); const espera = globo('bot espera', '<i></i><i></i><i></i>');
      try {
        const r = await api('arranque/probar', { body: { mensaje: texto, producto } });
        espera.remove();
        contar(r.restantes);
        for (const b of r.burbujas || []) burbuja(b);
        if (r.persona) globo('guia', 'En su chat real, desde aquí la conversación queda en sus manos.');
        if (r.restantes <= 0) globo('guia', 'Terminó su prueba. Puede seguir con el siguiente paso.');
        // La respuesta se lee desde arriba: la pregunta queda de primera y lo largo se desliza.
        caja.scrollTop = Math.max(0, mio.offsetTop - caja.offsetTop - 2);
      } catch (err) {
        espera.remove();
        if (typeof err.datos?.restantes === 'number') contar(err.datos.restantes);
        // El aviso no va en globo del vendedor: no es su respuesta.
        globo('aviso', esc(err.message));
      }
      ocupado = false;
    };
    for (const m of estado.mensajes || []) { if (m.role === 'cliente') globo('cli', esc(m.texto)); else burbuja({ texto: m.texto }); }
    caja.scrollTop = caja.scrollHeight;
    if (!(estado.mensajes || []).length) globo('guia', estado.restantes > 0 ? 'Escríbale como si fuera su cliente.' : 'Terminó su prueba. Puede seguir con el siguiente paso.');
    E.raiz.querySelectorAll('[data-preguntar]').forEach((b) => b.onclick = () => preguntar(b.dataset.preguntar));
    E.raiz.querySelector('#a-mandar').onclick = () => preguntar(campoP.value.trim());
    campoP.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); preguntar(campoP.value.trim()); } });
    contar(estado.restantes);
  }
  async function pasoProbar(producto, sub, extra = '') {
    const estado = await api('arranque/probar?producto=' + producto).catch(() => null);
    if (!estado?.disponible) {
      return {
        titulo: 'La prueba del chat, en otro momento.', sub: estado ? 'La prueba del chat todavía no está disponible.' : 'No pudimos abrir la prueba del chat.',
        cuerpo: nota('Puede seguir con el siguiente paso. Lo que ya guardó queda listo.') + extra, principal: 'Seguir',
      };
    }
    const f = await api('tienda').catch(() => ({ productos: [] }));
    const uno = (f.productos || []).find((p) => p.nombre);
    return {
      titulo: 'Pruébelo con sus productos.', sub,
      cuerpo: chatPrueba([...(uno ? [`¿Cuánto cuesta ${uno.nombre.replace(/[^\p{L}\p{N} .-]/gu, ' ').trim().split(/\s+/).slice(0, 3).join(' ')}?`] : ['Hola']), '¿Hacen envíos?', '¿Cómo puedo pagar?']) + extra,
      montar: () => montarChat(producto, estado), principal: 'Seguir',
    };
  }

  // ---------- catálogo ----------
  const importar = (url) => api('catalogo', { body: { url } }).catch(async (e) => { if (e.status !== 429) throw e; return api('catalogo'); });
  function importarAtras(url) {
    if (!url) return;
    E.s.mem.importa = importar(url).then(async (r) => { await C.refrescarYo().catch(() => {}); return r; });
    E.s.mem.importa.catch(() => {});
  }
  const pasoCatalogo = {
    id: 'catalogo', seg: 20,
    si: () => Boolean(E.s.datos.web) || E.s.mem.productos > 0,
    ver: async () => {
      let r = null, error = '';
      try {
        r = await (E.s.mem.importa || api('catalogo'));
        if (!r.ultimo_ok && !r.error && E.s.datos.web) r = await importar(E.s.datos.web);
      } catch (e) { error = e.message; }
      E.s.mem.importa = null;
      const f = await api('tienda').catch(() => ({ productos: [] }));
      const ps = (f.productos || []).filter((p) => p.nombre);
      E.s.mem.productos = ps.length;
      const volver = { texto: 'Leer otra web', hacer: () => { E.s.mem.webAnterior = E.s.datos.web; delete E.s.datos.web; ir('web'); return false; } };
      if (!ps.length) return { titulo: 'No pudimos leer sus productos.', sub: error || r?.error || 'Su web no los publica de una forma que podamos leer.', cuerpo: nota('No pasa nada: en la pantalla siguiente escribe uno y ya puede probar.'), principal: 'Escribir un producto', otro: volver };
      return {
        titulo: ps.length === 1 ? 'Ya tenemos su primer producto.' : `Ya tenemos ${miles(ps.length)} productos.`, sub: 'Precios y fotos tal como están en su tienda. Los puede corregir en Mi tienda.' + (r?.recortados > 0 ? ' Su tienda tiene más: por ahora entran 300.' : ''),
        cuerpo: `<div class="arr-muestra">${ps.slice(0, 4).map((p) => `<figure>${p.foto ? `<img src="${esc(p.foto)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '<span></span>'}<figcaption><b>${esc(p.nombre)}</b><i>${esc(plata(p.precio, p.moneda))}</i></figcaption></figure>`).join('')}</div>`,
        principal: 'Se ve bien', otro: volver,
      };
    },
  };
  async function guardarTienda(cambiar) {
    const f = await api('tienda');
    const b = { version: f.version, productos: f.productos || [], envios: f.envios || {}, horario: f.horario || {}, pagos: f.pagos || '', notas: f.notas || '' };
    cambiar(b);
    await api('tienda', { method: 'PUT', body: b });
  }
  const pasoProducto = {
    id: 'producto', seg: 30, quizas: true, si: () => E.s.mem.productos === 0,
    ver: () => ({
      titulo: '¿Qué es lo que más vende?', sub: 'Con un producto ya puede probar. Los demás los agrega después en Mi tienda.',
      cuerpo: campo('a-prod', 'Producto', { valor: E.s.datos.producto, mayus: 'sentences', max: 120, ej: 'Ramo de 12 rosas' }) + campo('a-precio', (E.s.datos.moneda === 'USD' ? 'Precio en dólares' : 'Precio en colones'), { valor: E.s.datos.precio, modo: 'decimal', ej: E.s.datos.moneda === 'USD' ? '25' : '12.900' }),
      principal: 'Guardar producto', hacer: async () => {
        const n = val('a-prod'), p = numero(val('a-precio'));
        if (!n) falla('Escriba el nombre del producto.'); if (!(p > 0)) falla('Escriba el precio.');
        const moneda = E.s.datos.moneda || C.yo().moneda || 'CRC';
        await guardarTienda((b) => { b.productos = [...b.productos, { nombre: n, precio: p, moneda, disponible: true }]; });
        E.s.datos.producto = n; E.s.datos.precio = String(p); E.s.mem.productos = 1;
      },
    }),
  };

  // =============== PRODUCTOS ===============
  const P = {};

  // ---------- Closer ----------
  const tieneCloser = () => C.yo().closer;
  P.closer = {
    nombre: 'Closer',
    async cargar(s) {
      const [f, wa] = await Promise.all([api('tienda').catch(() => ({})), api('whatsapp').catch(() => null)]);
      s.mem.ficha = f; s.mem.wa = wa;
      s.mem.productos = (f.productos || []).filter((p) => p.nombre).length;
      if (!s.datos.web && f.catalogo?.url) s.datos.web = f.catalogo.url;
    },
    pasos: [
      pasoWeb({ sub: 'De ahí sacamos el nombre, el logo, la moneda y sus productos con precio y foto.', si: () => !E.s.mem.productos,
        luego: async () => { if (C.yo().sin_nombre) E.s.mem.trasNombre = () => importarAtras(E.s.datos.web); else importarAtras(E.s.datos.web); } }),
      pasoNombre,
      {
        id: 'activar-gratis', seg: 15, exige: true, si: () => !tieneCloser(),
        ver: () => {
          const ya = C.yo().whatsapp;
          return {
            titulo: ya ? 'Active Closer Gratis.' : '¿Qué número va a atender Closer?', sub: '50 chats al mes, sin tarjeta.',
            cuerpo: ya ? nota(`Closer va a atender el ${esc(ya)}.`) : campo('a-wa', 'WhatsApp de su tienda', { valor: E.s.datos.whatsapp || E.s.mem.det?.whatsapp || (E.s.datos.pais === 'CR' ? '+506 ' : ''), tipo: 'tel', modo: 'tel', auto: 'tel', ej: '+506 8888 7777' }) + nota(E.s.mem.det?.whatsapp ? 'Este es el que aparece en su web. Cámbielo si es otro.' : 'Se conecta más adelante, en un paso aparte.'),
            principal: 'Activar Closer Gratis', ocupado: 'Activando…', hacer: async () => {
              const w = ya ? '' : val('a-wa'); if (!ya && w.replace(/\D/g, '').length < 8) falla('Escriba el número completo.');
              await api('gratis', { body: { ...(w ? { whatsapp: w } : {}), ...(C.yo().sin_nombre && E.s.datos.nombre ? { nombre_tienda: E.s.datos.nombre } : {}) } });
              if (w) E.s.datos.whatsapp = w;
              await C.refrescarYo();
            },
          };
        },
      },
      pasoCatalogo,
      pasoProducto,
      {
        id: 'pagos', seg: 12, si: () => !E.s.mem.ficha?.pagos,
        ver: () => {
          const cr = (E.s.datos.pais || (C.yo().moneda === 'CRC' ? 'CR' : '')) === 'CR';
          const ops = [...(cr ? [['SINPE Móvil', 'SINPE Móvil']] : []), ['Tarjeta', 'Tarjeta'], ['Transferencia', 'Transferencia bancaria'], ['Efectivo', 'Efectivo'], ['contra', 'Pago al recibir', 'Contra entrega']];
          return {
            titulo: '¿Cómo le pagan?', sub: 'Closer solo ofrece lo que usted marque.',
            cuerpo: elegir('pagos', ops, E.s.datos.pagos ? E.s.datos.pagos.split('|') : E.s.mem.det?.sinpe ? ['SINPE Móvil'] : [], true),
            principal: 'Guardar', hacer: async () => {
              const m = marcados('pagos'); if (!m.length) falla('Marque al menos una forma de pago.');
              const texto = m.filter((x) => x !== 'contra').join(', ');
              await guardarTienda((b) => { b.pagos = texto; b.envios = { ...b.envios, contra_entrega: m.includes('contra') }; });
              E.s.datos.pagos = m.join('|');
            },
            otro: { texto: 'Lo agrego después' },
          };
        },
      },
      {
        id: 'envio', seg: 12, si: () => !(E.s.mem.ficha?.envios?.zonas || []).length,
        ver: () => ({
          titulo: '¿Cuánto cobra el envío?', sub: 'Si cambia según la zona, después agrega cada una en Mi tienda.',
          cuerpo: campo('a-envio', 'Costo del envío', { valor: E.s.datos.envio, modo: 'decimal', ej: E.s.datos.moneda === 'USD' ? '5' : '2.500' }),
          principal: 'Guardar', hacer: async () => {
            const p = numero(val('a-envio')); if (!(p >= 0)) falla('Escriba el costo. Si no cobra, ponga 0.');
            await guardarTienda((b) => { b.envios = { ...b.envios, zonas: [{ nombre: 'Todo el país', precio: p, dias: '' }] }; });
            E.s.datos.envio = String(p);
          },
          otro: { texto: 'Lo agrego después' },
        }),
      },
      { id: 'probar', seg: 40, ver: () => pasoProbar('closer', 'Contesta el mismo vendedor que va a atender a sus clientes.') },
      {
        id: 'whatsapp', seg: 10, si: () => E.s.mem.wa?.estado !== 'activo',
        ver: async () => {
          E.s.mem.wa = await api('whatsapp').catch(() => E.s.mem.wa);
          const boton = E.s.mem.wa?.meta?.listo;
          return {
            titulo: 'Falta su WhatsApp.', sub: 'Es el único paso donde participa alguien más: Meta es la dueña de WhatsApp.',
            cuerpo: lista([[false, boton ? 'Con su Facebook' : 'Hoy lo conectamos con usted', boton ? 'Entra con Facebook y elige su número. Closer se enciende solo cuando todo está.' : 'Pide la ayuda con un toque y le escribimos para hacerlo juntos. Si ya tiene los datos de Meta, en esa misma pantalla lo conecta usted.'], [false, '¿Su WhatsApp está en Kommo?', 'En la misma pantalla hay un acceso para conectar Kommo.']]),
            principal: 'Ir a conectar WhatsApp', hacer: () => { guardar(); salir('#whatsapp'); return false; },
            otro: { texto: 'Lo hago después' },
          };
        },
      },
      pasoFin(async () => {
        const [f, wa] = await Promise.all([api('tienda').catch(() => ({})), api('whatsapp').catch(() => null)]);
        const n = (f.productos || []).filter((p) => p.nombre).length, activo = wa?.estado === 'activo';
        return {
          titulo: activo ? 'Closer ya está contestando.' : 'Closer quedó preparado.', sub: activo ? 'No tiene que hacer nada más.' : 'Todavía no contesta: falta conectar su WhatsApp.',
          cuerpo: lista([[true, 'Closer activo'], [n > 0, n ? `${miles(n)} ${n === 1 ? 'producto cargado' : 'productos cargados'}` : 'Sin productos todavía'], [Boolean(f.pagos), f.pagos ? 'Formas de pago guardadas' : 'Faltan las formas de pago'], [activo, activo ? 'WhatsApp conectado' : 'WhatsApp sin conectar']]),
          ...(activo ? {} : { otro: { texto: 'Conectar WhatsApp ahora', hacer: () => { salir('#whatsapp'); return false; } } }),
        };
      }),
    ],
  };

  // ---------- Concierge ----------
  const cw = () => E.s.mem.tienda;
  const ajustarChat = async (cambios) => { const r = await otro('concierge', 'ajustes', cambios); E.s.mem.tienda = r.tienda; };
  const PEGAR = {
    shopify: ['En Shopify abra Tienda online y después Temas.', 'En los tres puntos toque Editar código y abra theme.liquid.', 'Pegue la línea justo antes de la etiqueta de cierre del body y guarde.'],
    woocommerce: ['En WordPress instale un plugin de código para el pie de página, como WPCode.', 'Pegue la línea en la parte del pie de página.', 'Guarde los cambios.'],
    propia: ['Abra la plantilla que usan todas las páginas de su web.', 'Pegue la línea justo antes de la etiqueta de cierre del body.', 'Publique los cambios.'],
  };
  P.concierge = {
    nombre: 'Concierge',
    async cargar(s) {
      const f = await api('catalogo').catch(() => null);
      if (!s.datos.web && f?.url) s.datos.web = f.url;
      if (s.mio?.tiene) { const e = await otro('concierge', 'estado'); s.mem.tienda = e.tienda; if (e.tienda) s.datos.web = e.tienda.url_tienda; }
      const t = await api('tienda').catch(() => ({}));
      s.mem.productos = (t.productos || []).filter((p) => p.nombre).length;
    },
    pasos: [
      pasoActivar('concierge', 'Concierge', 'Un chat en su web que contesta, cotiza y toma pedidos. 1.000 chats al mes.'),
      pasoWeb({ sinWeb: false, exige: true, sub: 'Concierge vive en su web. De ahí lee el nombre, el color y los productos.', si: () => !cw(),
        luego: async (d) => {
          const r = await otro('concierge', 'alta', { url: d.url });
          E.s.mem.tienda = r.tienda; E.s.mem.leidos = r.deteccion?.productos || 0;
          if (C.yo().sin_nombre) E.s.mem.trasNombre = () => importarAtras(d.url); else importarAtras(d.url);
        } }),
      pasoNombre,
      { ...pasoCatalogo, si: () => !E.s.mem.productos },
      pasoProducto,
      {
        id: 'color', seg: 8, 
        ver: () => {
          const actual = (E.s.datos.color || cw().color || '#2196D0').toUpperCase();
          const colores = [...new Set([cw().color.toUpperCase(), '#2196D0', '#1B4F72', '#111111', '#E11D48', '#16A34A', '#7C3AED'])];
          return {
            titulo: 'El color de su chat.', sub: 'Ya marcamos el que encontramos en su web.',
            cuerpo: `<div class="arr-colores" role="radiogroup">${colores.map((c) => `<label style="--c:${esc(c)}"><input type="radio" name="color" value="${esc(c)}" ${c === actual ? 'checked' : ''} aria-label="Color ${esc(c)}"><span></span></label>`).join('')}</div>
              <div class="arr-vistachat" id="a-vista" style="--c:${esc(actual)}"><b>${esc(nombreTienda() || cw().nombre)}</b><p>Hola, ¿en qué le ayudo?</p></div>`,
            montar: () => E.raiz.querySelectorAll('input[name=color]').forEach((i) => i.onchange = () => E.raiz.querySelector('#a-vista').style.setProperty('--c', i.value)),
            principal: 'Usar este color', hacer: async () => { const c = marcados('color')[0] || actual; await ajustarChat({ color: c }); E.s.datos.color = c; },
          };
        },
      },
      {
        id: 'contacto', seg: 12, 
        ver: () => ({
          titulo: '¿A qué WhatsApp mandamos a su cliente?', sub: 'El chat lo da cuando no puede seguir la conversación.',
          cuerpo: campo('a-contacto', 'WhatsApp de la tienda', { valor: E.s.datos.contacto || cw().whatsapp || C.yo().whatsapp || E.s.mem.det?.whatsapp || '', tipo: 'tel', modo: 'tel', auto: 'tel', ej: '+506 8888 7777' }),
          principal: 'Guardar', hacer: async () => { const w = val('a-contacto'); if (w.replace(/\D/g, '').length < 8) falla('Escriba el número completo.'); await ajustarChat({ whatsapp: w }); E.s.datos.contacto = w; },
          otro: { texto: 'Ahora no' },
        }),
      },
      {
        id: 'correo', seg: 6, 
        ver: () => ({
          titulo: '¿A qué correo le avisamos cada pedido?', sub: 'Llega apenas el chat toma uno.',
          cuerpo: campo('a-correo', 'Correo para pedidos', { valor: E.s.datos.correo || cw().correo_aviso || C.yo().correo, tipo: 'email', modo: 'email', auto: 'email' }),
          principal: 'Guardar', hacer: async () => { const c = val('a-correo'); if (!c) falla('Escriba el correo.'); await ajustarChat({ correo_aviso: c }); E.s.datos.correo = c; },
        }),
      },
      {
        id: 'linea', seg: 120, 
        ver: () => {
          const pasos = PEGAR[cw().plataforma] || PEGAR.propia;
          return {
            titulo: 'Pegue una línea en su web.', sub: 'Es lo único que tiene que hacer fuera de aquí.',
            cuerpo: `${copiable('a-linea', cw().linea)}<ol class="arr-pasos">${pasos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol><button type="button" class="arr-enlace" id="a-pasar">Copiar las instrucciones para quien maneja mi web</button>`,
            montar: () => { E.raiz.querySelector('#a-pasar').onclick = (ev) => copiar(`Hola, por favor pegue esta línea en nuestra web:\n\n${cw().linea}\n\n${pasos.join('\n')}`, ev.target); },
            principal: 'Ya la pegué, revisar', ocupado: 'Revisando su web…', hacer: async () => {
              const r = await api('arranque/linea', { body: {} });
              if (!r.pegada) falla('Todavía no la vemos en su portada. Guarde los cambios, espere unos segundos y toque revisar otra vez.');
              E.s.mem.pegada = true;
            },
            otro: { texto: 'La pego después' },
          };
        },
      },
      { id: 'probar', seg: 30, ver: async () => { if (E.s.mem.importa) await E.s.mem.importa.catch(() => {}); E.s.mem.importa = null; return pasoProbar('concierge', 'Contesta el vendedor con los productos de su tienda.', `<a class="arr-enlace" href="${esc(cw().url_tienda)}" target="_blank" rel="noopener">Abrir mi web y ver mi chat</a>`); } },
      pasoFin(async () => {
        const r = await api('arranque/linea', { body: {} }).catch(() => ({ pegada: E.s.mem.pegada }));
        return {
          titulo: r.pegada ? 'Su chat ya está en su web.' : 'Su chat quedó listo para pegar.', sub: r.pegada ? 'Abra su web y escríbale.' : 'Aparece en su web apenas pegue la línea.',
          cuerpo: lista([[true, 'Concierge activo'], [Boolean(cw()), 'Su web leída'], [Boolean(r.pegada), r.pegada ? 'Línea encontrada en su portada' : 'Falta pegar la línea']]),
          otro: { texto: 'Ver pedidos y ajustes', hacer: () => { location.href = '/cuenta/concierge/'; return false; } },
          ...(r.pegada ? {} : { pendiente: 'linea' }),
        };
      }),
    ],
  };

  // ---------- Conciliador ----------
  P.conciliador = {
    nombre: 'Conciliador',
    async cargar(s) { if (s.mio?.tiene) s.mem.conc = await otro('pagos', 'conciliador'); },
    pasos: [
      pasoActivar('conciliador', 'Conciliador', 'Lee la foto de cada comprobante y le avisa si viene repetido o raro.'),
      pasoNombre,
      { id: 'cuenta', seg: 15, si: () => !(E.s.mem.conc?.cuentas || []).length, ver: () => ({
        titulo: '¿A qué número o cuenta le pagan?', sub: 'SINPE Móvil, cuenta IBAN u otra. Así sabemos si la plata fue para usted.',
        cuerpo: campo('a-cuenta', 'SINPE, IBAN o cuenta', { valor: E.s.mem.cuenta || (C.yo().whatsapp || '').replace(/^\+506/, ''), max: 60, ej: '8888 7777' }),
        principal: 'Continuar', hacer: () => { const v = val('a-cuenta'); if (v.replace(/\s/g, '').length < 4) falla('Escriba el número completo.'); E.s.mem.cuenta = v; },
      }) },
      { id: 'titular', seg: 12, si: () => !(E.s.mem.conc?.cuentas || []).length, ver: () => (!E.s.mem.cuenta ? saltarA('cuenta') : {
        titulo: '¿A nombre de quién está?', sub: 'Como aparece en el comprobante.',
        cuerpo: campo('a-titular', 'Titular de la cuenta', { valor: nombreTienda(), mayus: 'words', max: 80 }),
        principal: 'Guardar cuenta', hacer: async () => {
          const t = val('a-titular'); if (t.length < 3) falla('Escriba el nombre del titular.');
          const v = E.s.mem.cuenta.replace(/\s/g, '');
          const r = await otro('pagos', 'conciliador/cuentas', { cuentas: [{ tipo: /^CR\d{10,}/i.test(v) ? 'iban' : /^\d{8}$/.test(v) ? 'sinpe' : 'cuenta', valor: E.s.mem.cuenta, titular: t }] }, 'PUT');
          E.s.mem.conc = { ...E.s.mem.conc, cuentas: r.cuentas };
        },
      }) },
      { id: 'avisos', seg: 5, ver: () => ({
        titulo: '¿Le avisamos por correo?', sub: 'De cada pago, comprobante raro o pedido nuevo.',
        cuerpo: elegir('avisos', [['si', 'Sí, avíseme'], ['no', 'No, yo reviso el panel']], [E.s.datos.avisos || 'si']),
        principal: 'Guardar', hacer: async () => { const v = marcados('avisos')[0] || 'si'; await otro('pagos', 'ajustes', { avisos_correo: v === 'si' }, 'PUT'); E.s.datos.avisos = v; },
      }) },
      { id: 'probar', seg: 30, ver: () => (E.s.mem.ejemplo ? {
        titulo: 'Así lo ve su cliente.', sub: 'Abra la página: ahí manda la foto de su comprobante.',
        cuerpo: `${copiable('a-url', E.s.mem.ejemplo)}<a class="arr-enlace" href="${esc(E.s.mem.ejemplo)}" target="_blank" rel="noopener">Abrir la página del cliente</a>${nota('El pedido de ejemplo queda en su lista de pedidos con el nombre «Pedido de ejemplo».')}`,
        principal: 'Seguir',
      } : {
        titulo: 'Pruébelo con un pedido de ejemplo.', sub: 'Se crea en su cuenta y le da la página donde su cliente manda el comprobante.',
        principal: 'Crear pedido de ejemplo', ocupado: 'Creando…', hacer: async () => { const r = await otro('pagos', 'pedidos', { monto: C.yo().moneda === 'USD' ? 2 : 1000, cliente: 'Pedido de ejemplo' }); E.s.mem.ejemplo = r.url; pintar(); return false; },
        otro: { texto: 'Seguir sin probar' },
      }) },
      pasoFin(async () => ({ titulo: 'Conciliador quedó listo.', sub: 'La foto sola nunca marca un pedido como pagado: usted confirma que la plata entró.', cuerpo: lista([[true, 'Conciliador activo'], [Boolean(E.s.mem.conc?.cuentas?.length), 'Su cuenta de cobro guardada'], [true, 'Suba comprobantes o mande a su cliente el enlace de cada pedido']]), principal: 'Ir a Cobros', hacer: () => { salir('#cobros'); return false; } })),
    ],
  };

  // ---------- Paylink ----------
  const pasarela = () => E.s.datos.pasarela || E.s.mem.pay?.pasarela || '';
  const guardarPay = async (extra) => {
    const a = E.s.mem.pay || {};
    const r = await otro('pagos', 'paylink', { pasarela: pasarela(), plantilla: E.s.mem.plantilla || a.plantilla, cuotas: a.cuotas || [1], cada_dias: a.cada_dias || 15, ...extra }, 'PUT');
    E.s.mem.pay = { ...r.ajustes, llave_guardada: r.ajustes.llave_guardada };
  };
  const guardada = () => E.s.mem.pay && E.s.mem.pay.pasarela === pasarela() && (pasarela() === 'propio' ? E.s.mem.pay.plantilla : E.s.mem.pay.llave_guardada);
  P.paylink = {
    nombre: 'Paylink',
    async cargar(s) { if (s.mio?.tiene) s.mem.pay = (await otro('pagos', '')).paylink; },
    pasos: [
      pasoActivar('paylink', 'Paylink', 'Un enlace de pago para mandar por chat, con cuotas sin recargo.'),
      pasoNombre,
      { id: 'pasarela', seg: 8, ver: () => ({
        titulo: '¿Con qué quiere cobrar?', sub: 'La plata le llega directo a usted. Innova Labs no la toca.',
        cuerpo: elegir('pasarela', [['onvo', 'ONVO Pay', 'Tarjeta, en colones o dólares'], ['stripe', 'Stripe', 'Tarjeta'], ['propio', 'Mi propio enlace de pago', 'Usted confirma cada pago']], [pasarela()]),
        principal: 'Continuar', hacer: () => { const v = marcados('pasarela')[0]; if (!v) falla('Elija una.'); E.s.datos.pasarela = v; },
      }) },
      { id: 'llave', seg: 60, exige: true, si: () => !guardada(), ver: () => (!pasarela() ? saltarA('pasarela') : pasarela() === 'propio' ? {
        titulo: 'Pegue su enlace de pago.', sub: 'El enlace completo que ya usa para cobrar.',
        cuerpo: campo('a-plantilla', 'Su enlace', { valor: E.s.mem.plantilla, modo: 'url', ej: 'https://' }) + nota('Si su enlace acepta el monto, escriba {monto} donde va y lo llenamos en cada cobro.'),
        principal: 'Guardar', hacer: async () => { E.s.mem.plantilla = val('a-plantilla'); await guardarPay({ plantilla: E.s.mem.plantilla }); },
      } : {
        titulo: `Pegue su llave secreta de ${pasarela() === 'onvo' ? 'ONVO' : 'Stripe'}.`, sub: pasarela() === 'onvo' ? 'La copia de su panel de ONVO. Empieza con onvo_live_secret_key_.' : 'La copia de su panel de Stripe. Empieza con sk_ o rk_.',
        cuerpo: campo('a-llave', 'Llave secreta', { tipo: 'password' }) + nota('Se guarda cifrada y no se vuelve a mostrar. La probamos antes de guardarla.'),
        principal: 'Probar y guardar', ocupado: 'Probando la llave…', hacer: async () => { const k = val('a-llave'); if (!k) falla('Pegue la llave.'); await guardarPay({ secreto: k }); },
      }) },
      { id: 'cuotas', seg: 8, ver: () => ({
        titulo: '¿En cuántos pagos puede dividir su cliente?', sub: 'Sin recargo para él.',
        cuerpo: elegir('cuotas', [['1', 'Un solo pago'], ['2', 'Hasta 2'], ['3', 'Hasta 3'], ['4', 'Hasta 4'], ['6', 'Hasta 6']], [E.s.datos.cuotas || String(Math.max(...(E.s.mem.pay?.cuotas || [1])))]),
        principal: 'Guardar', hacer: async () => { const m = Number(marcados('cuotas')[0] || 1); await guardarPay({ cuotas: [1, 2, 3, 4, 6].filter((n) => n <= m) }); E.s.datos.cuotas = String(m); },
      }) },
      { id: 'cada', seg: 6, si: () => Number(E.s.datos.cuotas || 1) > 1, ver: () => ({
        titulo: '¿Cada cuánto paga una cuota?', cuerpo: elegir('cada', [['7', 'Cada semana'], ['15', 'Cada 15 días'], ['30', 'Cada mes']], [E.s.datos.cada || String(E.s.mem.pay?.cada_dias || 15)]),
        principal: 'Guardar', hacer: async () => { const c = Number(marcados('cada')[0] || 15); await guardarPay({ cada_dias: c }); E.s.datos.cada = String(c); },
      }) },
      { id: 'probar', seg: 30, ver: () => (E.s.mem.enlace ? {
        titulo: 'Este es un enlace suyo.', sub: 'Ábralo para ver lo que ve su cliente. No lo pague: es de ejemplo.',
        cuerpo: `${copiable('a-url', E.s.mem.enlace.url)}<a class="arr-enlace" href="${esc(E.s.mem.enlace.url)}" target="_blank" rel="noopener">Abrir la página de pago</a>${nota('Al seguir, anulamos este enlace de ejemplo.')}`,
        principal: 'Seguir', hacer: async () => { await otro('pagos', 'paylink/anular', { token: E.s.mem.enlace.token }).catch(() => {}); E.s.mem.enlace = null; E.s.mem.probado = true; },
      } : {
        titulo: 'Cree un enlace de ejemplo.', sub: 'Para ver la página de pago antes de mandarle uno a un cliente.',
        principal: 'Crear enlace de ejemplo', ocupado: 'Creando…', hacer: async () => { E.s.mem.enlace = await otro('pagos', 'paylink/link', { monto: C.yo().moneda === 'USD' ? 5 : 1000, descripcion: 'Enlace de ejemplo', cliente: 'Ejemplo' }); pintar(); return false; },
        otro: { texto: 'Seguir sin probar' },
      }) },
      pasoFin(async () => ({ titulo: 'Paylink quedó listo.', sub: pasarela() === 'propio' ? 'Con su propio enlace, usted marca cada cuota pagada.' : 'Cree un enlace en Cobros y mándelo por chat.', cuerpo: lista([[true, 'Paylink activo'], [true, 'Forma de cobro guardada'], [true, E.s.mem.probado ? 'Enlace de ejemplo probado y anulado' : 'Listo para su primer enlace']]), principal: 'Crear mi primer cobro', hacer: () => { salir('#cobros'); return false; } })),
    ],
  };

  // ---------- Supply ----------
  const esDrop = () => E.s.datos.modo === 'drop';
  P.mayoreo = {
    nombre: 'Supply',
    async cargar() {},
    pasos: [
      { id: 'modo', seg: 10, ver: () => ({
        titulo: '¿Cómo quiere comprar?', sub: 'Puede cambiar cuando quiera.',
        cuerpo: elegir('modo', [['mayor', 'Por mayor', 'Desde 5 unidades de cada producto. Sin membresía'], ['drop', 'Dropshipping', 'Desde 1 unidad, enviado a su cliente. Con membresía mensual']], [E.s.datos.modo || (E.s.mio?.tiene ? 'drop' : '')]),
        principal: 'Continuar', hacer: () => { const v = marcados('modo')[0]; if (!v) falla('Elija una.'); E.s.datos.modo = v; },
      }) },
      pasoNombre,
      { ...pasoActivar('mayoreo', 'Supply', 'La membresía abre el dropshipping desde 1 unidad.'), si: () => esDrop() && !E.s.mio?.tiene },
      { id: 'remitente', seg: 10, si: () => esDrop(), ver: () => ({
        titulo: '¿A nombre de quién sale el paquete?', sub: 'Es el remitente que ve su cliente.',
        cuerpo: campo('a-rem', 'Remitente', { valor: E.s.datos.remitente || nombreTienda(), mayus: 'words', max: 60 }),
        principal: 'Guardar', hacer: async () => { const v = val('a-rem'); if (v.length < 2) falla('Escriba el nombre.'); await mayoreo('ajustes', { remitente: v }); E.s.datos.remitente = v; },
      }) },
      { id: 'margen', seg: 8, ver: () => ({
        titulo: '¿Cuánto quiere ganar sobre su costo?', sub: 'Con esto calculamos el precio sugerido de venta.',
        cuerpo: elegir('margen', [['20', '20 %'], ['35', '35 %'], ['50', '50 %'], ['80', '80 %']], [E.s.datos.margen || '35']),
        principal: 'Guardar', hacer: async () => { const m = marcados('margen')[0] || '35'; await mayoreo('ajustes', { margen_pct: Number(m) }); E.s.datos.margen = m; },
      }) },
      { id: 'probar', seg: 30, ver: async () => {
        const d = await mayoreo('catalogo?pag=1');
        E.s.mem.cat = d;
        const m = Number(E.s.datos.margen || 35);
        const ps = (d.productos || []).filter((p) => p.maximo > 0).slice(0, 4);
        return {
          titulo: 'Su catálogo con precios.', sub: ps.length ? `${miles(d.total)} productos. Estos son algunos.` : 'En este momento no hay productos para mostrar. Vuelva a entrar más tarde.',
          cuerpo: `<div class="arr-muestra">${ps.map((p) => { const costo = esDrop() ? p.p1 : p.p5; const venta = Math.ceil((costo * (100 + m)) / 100 / 50) * 50; return `<figure>${p.imagen ? `<img src="${esc(p.imagen)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '<span></span>'}<figcaption><b>${esc(p.titulo)}</b><i>Usted paga ${plata(costo)}</i><i class="gana">Vendiendo a ${plata(venta)} gana ${plata(venta - costo)}</i></figcaption></figure>`; }).join('')}</div>${ps.length ? nota(esDrop() ? 'Precio de 1 a 4 unidades. Al enviar a su cliente se suman el manejo y el envío.' : 'Precio por unidad llevando 5 o más del mismo producto. El envío se calcula en el pedido.') : ''}`,
          principal: 'Seguir',
        };
      } },
      pasoFin(async () => {
        const dias = E.s.mem.cat?.plazo_confirmar_dias || 3;
        return {
          titulo: 'Ya puede pedir.', sub: 'Se paga con saldo que usted recarga con tarjeta.',
          cuerpo: lista([[true, esDrop() ? 'Dropshipping activo' : 'Compra por mayor lista'], [true, 'Cada pedido pagado lo confirmamos y despachamos nosotros', `Si en ${dias} días no queda confirmado, se cancela y su saldo vuelve.`], [false, 'Recargue saldo antes del primer pedido']]),
          principal: 'Abrir el catálogo', hacer: () => { location.href = '/mayoreo/' + (LOCAL ? '?api=' + encodeURIComponent(OTROS.cobro()) : ''); return false; },
          otro: { texto: 'Ir a mi panel', hacer: () => { salir('#inicio'); return false; } },
        };
      }),
    ],
  };
  async function mayoreo(ruta, cuerpo) {
    let r;
    try { r = await fetch(OTROS.cobro() + '/api/mayoreo/' + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + C.sesion(), ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); }
    catch (_) { throw new Error('Sin conexión. Revise su internet e intente de nuevo.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error && d.error !== 'sesion' ? d.error : 'No se pudo. Intente de nuevo.');
    return d;
  }

  // ---------- Margin ----------
  const mt = () => E.s.mem.control?.tienda;
  const conectada = () => Boolean(mt()?.conectada);
  const plataforma = () => E.s.datos.plataforma === 'woocommerce' ? 'woocommerce' : E.s.datos.plataforma === 'shopify' ? 'shopify' : '';
  const ctl = (ruta, cuerpo, extra) => otro('control', ruta + '?p=margin' + (extra || ''), cuerpo);
  async function conectarTienda(cuerpo) {
    const r = await ctl('conectar', { volver: 'margin', ...cuerpo });
    if (r.ir) { guardar(); try { localStorage.setItem('labs_arranque_regreso', 'margin'); } catch (_) {} location.href = r.ir; return false; }
    E.s.mem.control = await ctl('estado');
    E.s.mem.sync = ctl('sync', {}); E.s.mem.sync.catch(() => {});
  }
  const gasto = (id, campoAj, seg, titulo, sub, rotulo, ej, armar) => ({ id, seg, ver: () => ({
      titulo, sub, cuerpo: campo('a-gasto', rotulo, { valor: E.s.datos[campoAj] ?? '', modo: 'decimal', ej }),
      principal: 'Guardar', hacer: async () => { const v = numero(val('a-gasto')); if (!(v >= 0)) falla('Escriba el número. Si no lo paga, ponga 0.'); if (campoAj === 'comision' && v > 30) falla('La comisión va en porcentaje, hasta 30.'); await ctl('ajustes', armar(v)); E.s.datos[campoAj] = String(v); },
  }) });
  P.margin = {
    nombre: 'Margin',
    async cargar(s) {
      const f = await api('catalogo').catch(() => null);
      if (!s.datos.web && f?.url) { s.datos.web = f.url; if (f.plataforma) s.datos.plataforma = f.plataforma; }
      if (s.mio?.tiene) { s.mem.control = await ctl('estado'); const a = s.mem.control.tienda?.ajustes || {}; if (a.comisiones?.['*']) s.datos.comision = String(a.comisiones['*'].pct); if (a.envio_costo != null) s.datos.envio = String(a.envio_costo); if (a.devolucion_costo != null) s.datos.devolucion = String(a.devolucion_costo); }
    },
    pasos: [
      pasoActivar('margin', 'Margin', 'Su ganancia real: lo cobrado contra lo caído, con el costo de cada producto.'),
      pasoNombre,
      { id: 'donde', seg: 6, si: () => !conectada(), ver: () => ({
        titulo: '¿En qué está hecha su tienda?', sub: 'Margin lee sus pedidos de ahí.',
        cuerpo: elegir('donde', [['shopify', 'Shopify'], ['woocommerce', 'WooCommerce'], ['otra', 'Otra']], [plataforma()]),
        principal: 'Continuar', hacer: () => { const v = marcados('donde')[0]; if (!v) falla('Elija una.'); if (v === 'otra') falla('Por ahora Margin solo lee pedidos de Shopify o WooCommerce.'); E.s.datos.plataforma = v; },
      }) },
      { id: 'tienda', seg: 30, si: () => !conectada(), ver: () => {
        const woo = plataforma() === 'woocommerce', boton = E.s.mem.control?.shopify_oauth;
        return {
          titulo: woo ? '¿Cuál es la dirección de su tienda?' : '¿Cuál es su dirección de Shopify?', sub: woo ? 'Le llevamos a su WordPress: toca Aprobar y vuelve.' : 'La que termina en myshopify.com.',
          cuerpo: campo('a-dom', 'Dirección', { valor: E.s.datos.dominio || (woo ? sinHttps(E.s.datos.web) : ''), modo: 'url', ej: woo ? 'mitienda.com' : 'mitienda.myshopify.com' }),
          principal: woo || boton ? 'Conectar mi tienda' : 'Continuar', ocupado: 'Conectando…', hacer: async () => { const d = val('a-dom'); if (!d) falla('Escriba la dirección.'); E.s.datos.dominio = d; if (woo || boton) return conectarTienda({ plataforma: plataforma(), dominio: d }); },
        };
      } },
      { id: 'app', seg: 360, si: () => !conectada() && plataforma() === 'shopify' && !E.s.mem.control?.shopify_oauth, ver: () => ({
        titulo: 'Cree su app en Shopify.', sub: 'Es una sola vez. Es lo más largo de todo: calcule unos minutos.',
        cuerpo: `<ol class="arr-pasos"><li>Entre a dev.shopify.com con el mismo usuario de su tienda y cree una app.</li><li>En la versión de la app pida los permisos de esta lista.</li><li>Publique la versión e instale la app en su tienda.</li><li>En Settings de la app copie el Client ID y el Client secret.</li></ol>${copiable('a-permisos', 'read_orders,read_products,read_inventory,read_merchant_managed_fulfillment_orders,write_merchant_managed_fulfillment_orders')}<a class="arr-enlace" href="https://dev.shopify.com" target="_blank" rel="noopener">Abrir dev.shopify.com</a>`,
        principal: 'Ya la creé',
      }) },
      { id: 'cliente-id', seg: 20, si: () => !conectada() && plataforma() === 'shopify' && !E.s.mem.control?.shopify_oauth, ver: () => ({
        titulo: 'Pegue el Client ID.', cuerpo: campo('a-cid', 'Client ID', { valor: E.s.mem.cid }), principal: 'Continuar', hacer: () => { const v = val('a-cid'); if (v.length < 10) falla('Péguelo completo.'); E.s.mem.cid = v; },
      }) },
      { id: 'cliente-secreto', seg: 20, si: () => !conectada() && plataforma() === 'shopify' && !E.s.mem.control?.shopify_oauth, ver: () => (!E.s.mem.cid ? saltarA('cliente-id') : {
        titulo: 'Y ahora el Client secret.', sub: 'Se guarda cifrado.', cuerpo: campo('a-sec', 'Client secret', { tipo: 'password' }),
        principal: 'Conectar mi tienda', ocupado: 'Conectando…', hacer: async () => { const v = val('a-sec'); if (v.length < 10) falla('Péguelo completo.'); return conectarTienda({ plataforma: 'shopify', dominio: E.s.datos.dominio, client_id: E.s.mem.cid, client_secret: v }); },
      }) },
      gasto('comision', 'comision', 10, '¿Cuánto le cobra la pasarela por venta?', 'En porcentaje. Si no paga comisión, ponga 0.', 'Comisión, en %', '4', (v) => ({ comisiones: { '*': { pct: v } } })),
      gasto('envio', 'envio', 10, '¿Cuánto le cuesta enviar un pedido?', 'Lo que usted paga, no lo que cobra.', 'Costo por envío', '2.500', (v) => ({ envio_costo: v })),
      gasto('devolucion', 'devolucion', 10, '¿Cuánto pierde si un pedido se devuelve?', 'El viaje de ida y vuelta que igual paga.', 'Costo de una devolución', '3.000', (v) => ({ devolucion_costo: v })),
      { id: 'probar', seg: 30, ver: async () => {
        if (!conectada()) return saltarA('donde');
        let aviso = '';
        const s = await (E.s.mem.sync || ctl('sync', {})).catch((e) => { aviso = e.message; return null; });
        E.s.mem.sync = null;
        const L = await ctl('margin', null, '&dias=30');
        const T = L.total || {}, m = L.moneda;
        return {
          titulo: 'Sus últimos 30 días.', sub: s ? `${miles(s.leidos || 0)} pedidos leídos de su tienda.` : aviso,
          cuerpo: `<div class="arr-cifras"><div class="grande"><i>Ganancia neta</i><b>${esc(plata(T.ganancia || 0, m))}</b></div><div><i>Cobrado</i><b>${esc(plata(T.cobrado || 0, m))}</b></div><div><i>Caído</i><b>${esc(plata(T.caido || 0, m))}</b></div></div>${(L.faltan || []).length ? nota(`La ganancia puede salir de más: falta ${esc(L.faltan.join(', '))}.`) : ''}`,
          principal: 'Seguir',
        };
      } },
      pasoFin(async () => ({ titulo: 'Margin quedó conectado.', sub: 'Lee sus pedidos solo, cada 15 minutos.', cuerpo: lista([[conectada(), 'Tienda conectada'], [true, 'Sus gastos de venta guardados'], [Boolean(mt()?.meta?.conectada), 'Gasto en anuncios de Meta', mt()?.meta?.conectada ? '' : 'Opcional. Se conecta desde la pantalla de Margin.']]), principal: 'Ver mi ganancia', hacer: () => { location.href = '/cuenta/margin/'; return false; } })),
    ],
  };

  // ---------- Studio, Retouch, Showcase y Launcher ----------
  const UNIDAD = { studio: 'imágenes', retouch: 'fotos', showcase: 'páginas', launcher: 'productos' };
  const saldo = () => E.s.mem.estado?.saldos?.[E.k] || 0;
  const cargarEstudio = async (s) => {
    const [e, cat, f] = await Promise.all([otro('estudio', 'estado'), fetch(OTROS.cobro() + '/api/creditos/catalogo').then((r) => r.json()).catch(() => null), api('tienda').catch(() => ({}))]);
    s.mem.estado = e; s.mem.creditos = cat; s.mem.catalogo = (f.productos || []).filter((p) => p.nombre && p.foto).slice(0, 6); s.mem.fotos = [];
    if (!s.datos.web && f.catalogo?.url) s.datos.web = f.catalogo.url;
  };
  const pasoCredito = { id: 'credito', seg: 8, ver: () => {
    const n = saldo(), prod = E.s.mem.creditos?.productos?.find((p) => p.clave === E.k), q1 = prod?.paquetes?.[0], enCRC = C.yo().moneda === 'CRC';
    const caida = E.s.mem.estado?.ia_caida ? nota('El servicio de imágenes está detenido en este momento. No se le cobra nada. Vuelva en unos minutos.') : '';
    if (n > 0) return { titulo: n === 1 ? 'Tiene 1 crédito.' : `Tiene ${miles(n)} créditos.`, sub: QUE[E.k], cuerpo: caida + nota(E.k === 'showcase' ? 'La vista previa no gasta: el crédito se usa solo al publicar.' : 'Si el resultado no pasa la revisión, no se le cobra.'), principal: 'Empezar' };
    return {
      titulo: 'Necesita un crédito.', sub: QUE[E.k],
      cuerpo: caida + (q1 ? `<p class="arr-precio">${esc(plata(enCRC ? q1.crc : q1.usd, enCRC ? 'CRC' : 'USD'))}<small> por ${miles(q1.creditos)} ${UNIDAD[E.k]}</small></p>` : '') + nota('Pago único con tarjeta. No es mensualidad.'),
      principal: 'Comprar créditos', hacer: () => { guardar(); salir('#billetera/creditos/' + E.k); return false; },
      ...(E.k === 'showcase' ? { otro: { texto: 'Ver primero la vista previa' } } : {}),
    };
  } };
  const QUE = { studio: 'Studio hace el anuncio cuadrado y la infografía con la foto real de su producto.', retouch: 'Retouch arregla luz, color y fondo, y le vuelve a poner su cara original.', showcase: 'Showcase arma una página de venta de un producto.', launcher: 'Launcher le deja el producto listo para subir a Shopify.' };
  const pasoElegir = { id: 'de-mi-tienda', seg: 8, si: () => (E.s.mem.catalogo || []).length > 0, ver: () => ({
    titulo: '¿Cuál producto?', sub: 'Los trajimos de su tienda para que no escriba nada.',
    cuerpo: elegir('prod', [...E.s.mem.catalogo.map((p, i) => [String(i), p.nombre, plata(p.precio, p.moneda)]), ['otro', 'Otro producto', 'Lo escribo yo']], []),
    principal: 'Continuar', ocupado: 'Trayendo la foto…', hacer: async () => {
      const v = marcados('prod')[0]; if (v == null) falla('Elija uno.');
      E.s.mem.fotos = [];
      if (v === 'otro') { delete E.s.datos.producto; delete E.s.datos.precio; return; }
      const p = E.s.mem.catalogo[Number(v)];
      E.s.datos.producto = p.nombre.replace(/^[^\p{L}\p{N}]+/u, ''); E.s.datos.precio = String(p.precio);
      // Si la tienda de origen deja bajar la foto, ya queda puesta. Si no, se pide en el paso siguiente.
      try { const r = await fetch(p.foto, { referrerPolicy: 'no-referrer' }); const b = await r.blob(); if (r.ok && /^image\/(jpeg|png|webp)/.test(b.type)) E.s.mem.fotos = [new File([b], 'producto.' + b.type.split('/')[1], { type: b.type })]; } catch (_) {}
    },
  }) };
  const pasoFotos = (o) => ({ id: 'fotos', seg: 30, si: o.si, ver: () => ({
    titulo: o.titulo, sub: o.sub,
    cuerpo: `<label class="arr-subir"><input type="file" id="a-fotos" accept="image/jpeg,image/png,image/webp" ${o.max > 1 ? 'multiple' : ''}><b>${o.max > 1 ? 'Subir fotos' : 'Subir foto'}</b><i>Toque aquí</i></label><div class="arr-mini" id="a-mini"></div>`,
    montar: () => {
      const mini = () => { E.raiz.querySelector('#a-mini').innerHTML = (E.s.mem.fotos || []).map((f) => `<img src="${URL.createObjectURL(f)}" alt="">`).join(''); };
      E.raiz.querySelector('#a-fotos').onchange = (ev) => { E.s.mem.fotos = [...ev.target.files].slice(0, o.max); mini(); };
      mini();
    },
    principal: 'Continuar', hacer: async () => {
      const f = E.s.mem.fotos || [];
      if (f.length < o.min) falla(o.min === 1 ? 'Suba una foto.' : `Suba al menos ${o.min} fotos.`);
      if (o.lado) for (const x of f) { const i = await createImageBitmap(x).catch(() => null); if (!i) falla('No pudimos abrir una de las fotos. Use JPG o PNG.'); if (Math.min(i.width, i.height) < o.lado) falla(`Una foto es muy pequeña. Ocupamos al menos ${o.lado} píxeles por lado.`); }
    },
    ...(o.saltar ? { otro: { texto: o.saltar } } : {}),
  }) });
  const pasoTexto = (id, dato, seg, titulo, sub, rotulo, o = {}) => ({ id, seg, si: o.si, ver: () => ({
    titulo, sub, cuerpo: o.largo ? area('a-dato', rotulo, E.s.datos[dato], o.ej) : campo('a-dato', rotulo, { valor: E.s.datos[dato] ?? o.valor?.() ?? '', modo: o.modo, ej: o.ej, mayus: o.mayus || 'sentences' }),
    principal: 'Continuar', hacer: () => { const v = val('a-dato'); if (!v && !o.opcional) falla('Complete este dato.'); if (v && o.modo === 'decimal' && !(numero(v) > 0)) falla('Escriba solo el número.'); if (v) E.s.datos[dato] = v; else delete E.s.datos[dato]; },
    ...(o.opcional ? { otro: { texto: 'Saltar', hacer: () => { delete E.s.datos[dato]; } } } : {}),
  }) });
  const pasoCrear = (boton, campos) => ({ id: 'crear', seg: 15, ver: () => ({
    titulo: 'Todo listo.', sub: `En la pantalla siguiente sus datos ya van puestos. Toque ${boton}.`,
    cuerpo: lista([...(E.s.mem.fotos?.length ? [[true, `${E.s.mem.fotos.length} ${E.s.mem.fotos.length === 1 ? 'foto' : 'fotos'}`]] : []), ...(E.s.datos.producto ? [[true, E.s.datos.producto, E.s.datos.precio ? 'Precio ' + E.s.datos.precio : '']] : []), ...(E.s.datos.enlace ? [[true, 'Enlace del proveedor']] : [])]),
    principal: 'Abrir y crear', hacer: async () => {
      await traspaso.poner({ p: E.k, fotos: E.s.mem.fotos || [], campos: campos(), marcas: E.k === 'retouch' ? (E.s.datos.arreglos || '').split('|').filter(Boolean) : null, creado: Date.now() });
      await terminar();
      const u = new URLSearchParams(LOCAL ? location.search : ''); u.set('p', E.k); u.set('arranque', '1'); if (LOCAL) u.set('c', OTROS.cobro());
      location.href = '/cuenta/estudio/?' + u;
      return false;
    },
  }) });
  const conCatalogo = () => (E.s.mem.fotos || []).length > 0;
  const ofrece = { opcional: true, modo: 'decimal' };
  P.studio = { nombre: 'Studio', cargar: cargarEstudio, pasos: [
    pasoCredito, pasoElegir,
    pasoFotos({ titulo: 'La foto real de su producto.', sub: 'De 1 a 3 fotos, bien iluminadas.', min: 1, max: 3 }),
    pasoTexto('producto', 'producto', 10, '¿Cómo se llama el producto?', '', 'Nombre del producto', { ej: 'Audífonos Bluetooth X9', si: () => !conCatalogo() || !E.s.datos.producto }),
    pasoTexto('precio', 'precio', 8, '¿A qué precio lo vende?', 'Si no quiere precio en la imagen, sáltelo.', 'Precio de venta', ofrece),
    pasoTexto('beneficios', 'beneficios', 30, '¿Qué lo hace bueno?', 'Uno por línea. La imagen solo dice lo que usted escriba o lo que se lea en la foto.', 'Beneficios', { opcional: true, largo: true, ej: 'Batería de 30 horas\nResistente al agua' }),
    pasoCrear('«Crear imágenes»', () => ({ 's-nombre': E.s.datos.producto, 's-precio': E.s.datos.precio, 's-benef': E.s.datos.beneficios })),
  ] };
  P.retouch = { nombre: 'Retouch', cargar: cargarEstudio, pasos: [
    pasoCredito,
    pasoFotos({ titulo: 'La foto que quiere arreglar.', sub: 'Una foto suya o de su equipo.', min: 1, max: 1 }),
    { id: 'arreglos', seg: 12, ver: () => ({
      titulo: '¿Qué le arreglamos?', sub: 'Marque lo que quiera.',
      cuerpo: elegir('arr', [['luz', 'Luz'], ['color', 'Color'], ['nitidez', 'Nitidez'], ['fondo_limpio', 'Fondo limpio'], ['quitar_personas', 'Quitar gente del fondo'], ['ropa', 'Ropa sin arrugas']], (E.s.datos.arreglos || 'luz|color|nitidez').split('|'), true),
      principal: 'Continuar', hacer: () => { const m = marcados('arr'); if (!m.length) falla('Marque al menos uno.'); E.s.datos.arreglos = m.join('|'); },
    }) },
    pasoCrear('«Retocar foto»', () => ({})),
  ] };
  P.showcase = { nombre: 'Showcase', cargar: cargarEstudio, pasos: [
    pasoCredito, pasoElegir,
    pasoFotos({ titulo: 'Las fotos reales del producto.', sub: 'De 2 a 8, de al menos 500 píxeles.', min: 2, max: 8, lado: 500 }),
    pasoTexto('producto', 'producto', 10, '¿Cómo se llama el producto?', '', 'Nombre del producto', { si: () => !E.s.datos.producto }),
    pasoTexto('precio', 'precio', 8, '¿A qué precio lo vende?', '', 'Precio', ofrece),
    pasoTexto('contacto', 'contacto', 8, '¿A qué WhatsApp le compran?', 'El botón de la página abre ese chat.', 'WhatsApp', { modo: 'tel', valor: () => C.yo().whatsapp || '' }),
    pasoTexto('descripcion', 'descripcion', 30, 'Cuéntenos del producto.', 'Qué es, para quién, medidas. La página solo dice lo que usted escriba o lo que se lea en las fotos.', 'Descripción', { opcional: true, largo: true }),
    pasoCrear('«Ver vista previa»', () => ({ 'w-nombre': E.s.datos.producto, 'w-precio': E.s.datos.precio, 'w-wa': E.s.datos.contacto, 'w-desc': E.s.datos.descripcion })),
  ] };
  P.launcher = { nombre: 'Launcher', cargar: cargarEstudio, pasos: [
    pasoCredito,
    pasoTexto('enlace', 'enlace', 15, 'Pegue el enlace del producto.', 'El de su proveedor. De ahí sacamos fotos y datos.', 'Enlace', { opcional: true, modo: 'url', mayus: 'off', ej: 'https://es.aliexpress.com/item/…' }),
    pasoFotos({ titulo: 'Suba las fotos del producto.', sub: 'Sin enlace, partimos de sus fotos.', min: 1, max: 5, si: () => !E.s.datos.enlace }),
    pasoTexto('producto', 'producto', 10, '¿Cómo se llama el producto?', '', 'Nombre del producto', { si: () => !E.s.datos.enlace }),
    pasoTexto('costo', 'costo', 12, '¿Cuánto le cuesta cada unidad?', 'Puesto donde usted. Con eso sugerimos el precio. No sale en la ficha.', 'Su costo', ofrece),
    pasoTexto('precio', 'precio', 8, '¿A qué precio lo quiere vender?', 'Si lo salta, le sugerimos uno.', 'Precio de venta', ofrece),
    pasoCrear('«Preparar producto»', () => ({ 'l-url': E.s.datos.enlace, 'l-nombre': E.s.datos.producto, 'l-costo': E.s.datos.costo, 'l-precio': E.s.datos.precio })),
  ] };

  // Las fotos viajan a la pantalla del estudio por IndexedDB de este navegador: no se suben dos veces ni pasan por la dirección.
  const traspaso = {
    poner(valor) {
      return new Promise((ok) => {
        let r; try { r = indexedDB.open('labs_arranque', 1); } catch (_) { return ok(false); }
        r.onupgradeneeded = () => r.result.createObjectStore('traspaso');
        r.onerror = () => ok(false);
        r.onsuccess = () => { const t = r.result.transaction('traspaso', 'readwrite'); t.objectStore('traspaso').put(valor, 'estudio'); t.oncomplete = () => { r.result.close(); ok(true); }; t.onerror = () => ok(false); };
      });
    },
  };

  // =============== MOTOR ===============
  async function copiar(texto, boton) {
    try { await navigator.clipboard.writeText(texto); const a = boton.textContent; boton.textContent = 'Copiado'; setTimeout(() => { boton.textContent = a; }, 1600); } catch (_) {}
  }
  const clave = (k) => `labs_arranque:${C.yo().id}:${k}`;
  function paquete(extra) { return { producto: E.k, paso: E.s.pendiente || E.s.paso || '', datos: E.s.datos, ...extra }; }
  function guardar(extra) {
    if (!E || !E.s.paso || !C.yo()) return Promise.resolve();
    const p = paquete(extra);
    poner(clave(E.k), { ...p, actualizado: new Date().toISOString() });
    return api('arranque', { method: 'PUT', body: p }).catch(() => {});
  }
  const terminar = () => guardar({ terminado: true });

  const pasos = () => P[E.k].pasos;
  const aplica = (p) => !p.si || p.si();
  function saltarA(id) { setTimeout(() => ir(id), 0); return { titulo: 'Un momento.', cuerpo: '' }; }
  function ir(id, sinHistoria) {
    if (!sinHistoria && E.s.paso && E.s.paso !== id) E.s.hist.push(E.s.paso);
    E.s.paso = id; E.s.pendiente = ''; guardar(); pintar();
  }
  function siguiente() {
    const l = pasos(); const i = l.findIndex((p) => p.id === E.s.paso);
    // Un paso obligatorio que quedó atrás sin cumplirse (activar) se atiende primero.
    const pendiente = l.slice(0, i).find((p) => p.exige && aplica(p));
    const n = pendiente || l.slice(i + 1).find(aplica);
    if (n) ir(n.id); else salir('#inicio');
  }
  function atras() {
    let id;
    while ((id = E.s.hist.pop())) { const p = pasos().find((x) => x.id === id); if (p && aplica(p)) break; }
    if (id) ir(id, true); else salir();
  }
  /** «Le falta» sale de sumar lo que toman las pantallas que quedan. Es un estimado, no un cronómetro. */
  function tiempo() {
    const l = pasos(); const i = Math.max(0, l.findIndex((p) => p.id === E.s.paso));
    // Las pantallas que solo salen si algo falla no se cuentan hasta estar en ellas.
    const cuenta = (p, j) => aplica(p) && (!p.quizas || j === 0);
    const quedan = l.slice(i).filter(cuenta);
    const s = quedan.reduce((t, p) => t + (p.seg || 0), 0);
    const antes = l.slice(0, i).filter((p) => aplica(p) && !p.quizas).length;
    return { texto: !s ? 'Listo' : s <= 45 ? 'Le falta menos de 1 minuto' : s <= 90 ? 'Le falta cerca de 1 minuto' : `Le faltan unos ${Math.round(s / 60)} minutos`, pct: l[i].final ? 100 : Math.round(((antes + 0.35) / (antes + quedan.length)) * 100) };
  }

  async function pintar() {
    const yo = E, turno = ++E.turno;
    const paso = pasos().find((p) => p.id === E.s.paso);
    const cuerpo = E.raiz.querySelector('.arr-hoja'), b = E.raiz.querySelector('.arr-principal'), o = E.raiz.querySelector('.arr-otro'), err = E.raiz.querySelector('.arr-error');
    const t = tiempo();
    // La barra nunca retrocede, aunque al conectar algo cambie la cuenta de pantallas.
    t.pct = E.s.pct = Math.max(t.pct, E.s.pct || 0);
    E.raiz.querySelector('.arr-barra i').style.width = t.pct + '%';
    E.raiz.querySelector('.arr-barra').setAttribute('aria-valuenow', t.pct);
    E.raiz.querySelector('.arr-tiempo').textContent = t.texto;
    E.raiz.querySelector('.arr-atras').style.visibility = E.s.hist.length && !paso.final ? 'visible' : 'hidden';
    err.textContent = ''; b.hidden = true; o.hidden = true; b.onclick = null;
    cuerpo.innerHTML = '<div class="arr-carga" role="status" aria-label="Cargando"><i></i></div>';
    let v;
    try { v = await paso.ver(); }
    catch (e) { v = { titulo: 'No se pudo cargar.', sub: e.message, principal: 'Reintentar', hacer: () => { pintar(); return false; }, otro: paso.final ? null : { texto: 'Saltar este paso' } }; }
    if (E !== yo || turno !== E.turno) return; // ya salió o cambió de paso
    cuerpo.innerHTML = `<h1 id="arr-t" tabindex="-1">${esc(v.titulo)}</h1>${v.sub ? `<p class="arr-sub">${esc(v.sub)}</p>` : ''}<div class="arr-cuerpo">${v.cuerpo || ''}</div>`;
    cuerpo.classList.remove('entra'); void cuerpo.offsetWidth; cuerpo.classList.add('entra');
    E.raiz.querySelector('.arr-medio').scrollTop = 0;
    cuerpo.querySelectorAll('[data-copiar]').forEach((x) => x.onclick = () => copiar(E.raiz.querySelector('#' + x.dataset.copiar).textContent, x));
    const correr = async (boton, fn, texto) => {
      if (E.ocupado) return;
      E.ocupado = true; err.textContent = ''; const antes = boton.textContent; boton.disabled = true; boton.textContent = texto || 'Un momento…';
      const aqui = E.s.paso;
      try { const r = fn ? await fn() : undefined; if (E === yo && r !== false && E.s.paso === aqui) siguiente(); }
      catch (e) { if (E === yo) err.textContent = e.message; }
      if (E === yo) E.ocupado = false;
      boton.disabled = false; if (boton.textContent === (texto || 'Un momento…')) boton.textContent = antes;
    };
    if (v.principal) { b.hidden = false; b.disabled = false; b.textContent = v.principal; b.onclick = () => correr(b, v.hacer, v.ocupado); }
    if (v.otro) { o.hidden = false; o.disabled = false; o.textContent = v.otro.texto; o.onclick = () => correr(o, v.otro.hacer); }
    if (v.montar) v.montar();
    // Si al final queda algo de la persona por hacer, no se da por terminado: se retoma ahí.
    if (paso.final) { if (v.pendiente) { E.s.pendiente = v.pendiente; guardar(); } else terminar(); }
    const primero = cuerpo.querySelector('input:not([type=radio]):not([type=checkbox]):not([type=file]),textarea');
    if (primero && matchMedia('(min-width:700px)').matches) primero.focus(); else cuerpo.querySelector('h1').focus({ preventScroll: true });
  }

  function marco(nombre) {
    const r = document.createElement('div');
    r.id = 'arranque'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'Configurar ' + nombre);
    r.innerHTML = `<header><button type="button" class="arr-atras" aria-label="Atrás">‹</button><div class="arr-centro"><b>${esc(nombre)}</b><span class="arr-tiempo" aria-live="polite"></span></div><button type="button" class="arr-salir">Salir</button></header>
      <div class="arr-barra" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <div class="arr-medio"><div class="arr-hoja"></div></div>
      <footer><p class="arr-error" role="alert"></p><button type="button" class="arr-principal" hidden></button><button type="button" class="arr-otro" hidden></button></footer>`;
    document.body.appendChild(r); document.body.classList.add('arr-abierto');
    const app = document.getElementById('app'); if (app) app.inert = true;
    r.querySelector('.arr-salir').onclick = () => salir();
    r.querySelector('.arr-atras').onclick = atras;
    r.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') salir();
      if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') { ev.preventDefault(); const b = r.querySelector('.arr-principal'); if (!b.hidden && !b.disabled) b.click(); }
    });
    return r;
  }
  function cerrar() {
    if (!E) return;
    guardar();
    E.raiz.remove(); E = null; document.body.classList.remove('arr-abierto');
    const app = document.getElementById('app'); if (app) app.inert = false;
  }
  /** Salir siempre guarda: al volver se sigue donde iba. */
  function salir(destino) {
    const a = destino || '#inicio';
    cerrar();
    if (location.hash === a) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = a;
  }

  async function abrir(ctx, sub) {
    C = ctx;
    const k = String(sub || '').split('/')[0];
    if (!P[k]) { location.hash = '#productos'; return; }
    if (E && E.k === k) return;
    cerrar();
    E = { k, raiz: marco(P[k].nombre), turno: 0, ocupado: false, s: { paso: '', hist: [], datos: {}, mem: {} } };
    const yo = E;
    const carga = E.raiz.querySelector('.arr-hoja');
    carga.innerHTML = '<div class="arr-carga" role="status" aria-label="Preparando"><i></i></div>';
    try {
      await C.refrescarYo();
      const [prod, prog] = await Promise.all([api('productos'), api('arranque').catch(() => ({ progresos: {} }))]);
      if (E !== yo) return;
      E.s.mio = (prod.productos || []).find((p) => p.clave === k) || null;
      const enCuenta = prog.progresos?.[k], enAparato = leer(clave(k));
      const g = enAparato && (!enCuenta || enAparato.actualizado > enCuenta.actualizado) ? enAparato : enCuenta;
      E.s.datos = { ...(g?.datos || {}) };
      await P[k].cargar(E.s);
      if (E !== yo) return;
      const l = pasos(), guardado = l.find((p) => p.id === g?.paso && !p.final && aplica(p));
      // Las fotos y las llaves no se guardan: los productos de imágenes empiezan por la primera pantalla.
      const retoma = guardado && !['studio', 'retouch', 'showcase', 'launcher'].includes(k) ? guardado : null;
      const obligado = retoma && l.slice(0, l.indexOf(retoma)).find((p) => p.exige && aplica(p));
      const primero = obligado || retoma || l.find(aplica);
      // Al retomar, «Atrás» recorre las pantallas anteriores que todavía aplican.
      E.s.hist = l.slice(0, l.indexOf(primero)).filter((p) => aplica(p) && !p.exige).map((p) => p.id);
      E.s.paso = primero.id; guardar(); pintar();
    } catch (e) {
      if (E !== yo) return;
      carga.innerHTML = `<h1 id="arr-t">No pudimos preparar ${esc(P[k].nombre)}.</h1><p class="arr-sub">${esc(e.message)}</p>`;
      const b = E.raiz.querySelector('.arr-principal'); b.hidden = false; b.textContent = 'Reintentar'; b.onclick = () => { cerrar(); abrir(ctx, k); };
    }
  }

  /** Lo que quedó a medias, para ofrecer retomarlo desde el inicio. */
  async function aMedias(ctx) {
    const r = await ctx.api('arranque').catch(() => null);
    return Object.entries(r?.progresos || {}).filter(([k, v]) => P[k] && !v.terminado_en && v.paso)
      .sort((a, b) => b[1].actualizado.localeCompare(a[1].actualizado)).map(([k]) => ({ clave: k, nombre: P[k].nombre }));
  }

  // ---------- Brief y Reply: dictado con la tecla fn (3-dic, DRAFT) ----------
  // Bajar la app, enlazar esta Mac con el código que ella muestra y, para Reply, la voz de la tienda. El resto lo hace la app.
  const voz = (ruta, body, method) => api('voz' + (ruta ? '/' + ruta : ''), body ? { body, method } : {});
  const enlazadas = () => (E.s.mem.voz?.dispositivos || []).length;
  const pasosVoz = (k, nombre, que) => [
    pasoActivar(k, nombre, que),
    { id: 'bajar', seg: 40, si: () => !enlazadas(), ver: () => ({
      titulo: 'Descargue la app para Mac o Windows.', sub: 'Innova Labs Voice. Una sola app para Brief y Reply.',
      cuerpo: `<a class="arr-enlace" href="${esc(LOCAL ? '/descargas/InnovaLabsVoice.zip' : E.s.mem.voz?.descarga?.url || '/descargas/InnovaLabsVoice.zip')}" download>⬇︎ Descargar para Mac</a><a class="arr-enlace" href="https://labs.innovazone.shop/descargas/InnovaLabsVoice-Windows.zip" download>⬇︎ Descargar para Windows</a>${nota('Mac: abra el archivo, arrastre la app a Aplicaciones y ábrala. La primera vez sale un aviso de Apple: se permite una sola vez. Pide macOS 13 o más nuevo.') + `<a class="arr-enlace" href="/descargas/mac/#permitir" target="_blank" rel="noopener">Mac: ver qué tocar en el aviso, con imágenes</a>` + nota('Windows 10 u 11: extraiga el archivo y abra la app. Si sale «Windows protegió su PC», toque Más información y Ejecutar de todas formas.') + `<a class="arr-enlace" href="/descargas/windows/#permitir" target="_blank" rel="noopener">Windows: ver qué tocar en el aviso, con imágenes</a>`}`,
      principal: 'Ya la abrí',
    }) },
    { id: 'enlazar', seg: 20, exige: true, si: () => !enlazadas(), ver: () => ({
      titulo: 'Escriba el código de la app.', sub: 'La app le muestra 8 letras y números al tocar «Enlazar con mi cuenta». Igual en Mac y en Windows.',
      cuerpo: campo('a-codigo', 'Código', { valor: E.s.mem.confirmo || E.s.mem.codigo || '', max: 9, ej: 'K7QM-4XHP', mayus: 'characters' })
        + (E.s.mem.confirmo ? nota(`Lo pidió el equipo «${esc(E.s.mem.mac || '')}»${E.s.mem.pais ? `, desde ${esc(E.s.mem.pais)}` : ''}. Si no es el suyo, no lo enlace.`) : ''),
      principal: E.s.mem.confirmo ? 'Enlazar este equipo' : 'Revisar código', ocupado: 'Enlazando…', hacer: async () => {
        const c = val('a-codigo'); if (c.replace(/[^A-Za-z0-9]/g, '').length !== 8) falla('Son 8 letras y números, como K7QM-4XHP.');
        // Primero se ve qué equipo pidió el código; si no es el que esperaba, no se enlaza.
        const m = await api('voz/enlace?codigo=' + encodeURIComponent(c));
        if (!m || !m.mac) falla('Ese código no sirve. Pida uno nuevo en la app.');
        if (E.s.mem.confirmo !== c) { E.s.mem.confirmo = c; E.s.mem.mac = m.mac; E.s.mem.pais = m.pais || ''; pintar(); return false; }
        E.s.mem.codigo = c; E.s.mem.voz = await voz('enlazar', { codigo: c });
      },
    }) },
    ...(k === 'reply' ? [
      { id: 'trato', seg: 6, ver: () => ({
        titulo: '¿Cómo les habla a sus clientes?', sub: 'Reply escribe siempre así.',
        cuerpo: elegir('trato', [['usted', 'De usted', 'Formal y cálido'], ['tu', 'De tú', 'Cercano']], [E.s.datos.trato || E.s.mem.voz?.ajustes?.trato || 'usted']),
        principal: 'Continuar', hacer: async () => { const v = marcados('trato')[0] || 'usted'; E.s.datos.trato = v; E.s.mem.voz = await voz('ajustes', { trato: v }, 'PUT'); },
      }) },
      { id: 'firma', seg: 10, ver: () => ({
        titulo: '¿Firma sus mensajes?', sub: 'Va al final de cada mensaje. Si no firma, sáltelo.',
        cuerpo: campo('a-firma', 'Firma', { valor: E.s.datos.firma ?? E.s.mem.voz?.ajustes?.firma ?? '', max: 80, ej: `Ana, de ${nombreTienda() || 'su tienda'}`, mayus: 'words' }),
        principal: 'Guardar', hacer: async () => { const v = val('a-firma'); E.s.datos.firma = v; E.s.mem.voz = await voz('ajustes', { firma: v, nombre_tienda: nombreTienda() }, 'PUT'); },
        otro: { texto: 'Saltar' },
      }) },
    ] : []),
    pasoFin(async () => {
      const d = E.s.mem.voz = await voz('').catch(() => E.s.mem.voz);
      return {
        titulo: `${nombre} quedó listo.`, sub: 'Mantenga apretada la tecla fn en Mac, o Ctrl derecho en Windows, hable y suéltela. El texto aparece donde usted está escribiendo.',
        cuerpo: lista([[true, `${nombre} activo`], [enlazadas() > 0, enlazadas() === 1 ? '1 equipo enlazado' : `${enlazadas()} equipos enlazados`, enlazadas() ? '' : 'Abra la app y toque Enlazar con mi cuenta.'],
          ...(k === 'reply' ? [[true, d?.ajustes?.trato === 'tu' ? 'Les escribe de tú' : 'Les escribe de usted', d?.ajustes?.firma ? `Firma: ${d.ajustes.firma}` : '']] : [])]),
        principal: 'Abrir Brief y Reply', hacer: () => { location.href = '/cuenta/voz/' + (LOCAL ? location.search : ''); return false; },
      };
    }),
  ];
  const cargarVoz = async (s) => { if (s.mio?.tiene) s.mem.voz = await voz('').catch(() => null); };
  P.brief = { nombre: 'Brief', cargar: cargarVoz, pasos: pasosVoz('brief', 'Brief', 'Hable como habla y su IA recibe una instrucción clara. App para Mac y Windows.') };
  P.reply = { nombre: 'Reply', cargar: cargarVoz, pasos: pasosVoz('reply', 'Reply', 'Dicte la idea y su cliente recibe un mensaje de usted, corto y con su voz. App para Mac y Windows.') };

  window.CuentaArranque = { abrir, cerrar, aMedias, tiene: (k) => Boolean(P[k]), terminados: async (ctx) => { const r = await ctx.api('arranque').catch(() => null); return new Set(Object.entries(r?.progresos || {}).filter(([, v]) => v.terminado_en).map(([k]) => k)); } };
})();
