// Panel del cliente de Innova Labs (Kevin 2-dic): dashboard, productos, billetera, recibos, conexiones, equipo, ajustes y ayuda.
// Todo pasa por /api/cuenta del cobro. Aquí no se calcula plata: solo se muestra lo que dice el servidor.
(() => {
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API_COBRO = LOCAL ? (new URLSearchParams(location.search).get('api') || 'http://localhost:8787') : 'https://innova-labs-cobro.innovazone-cr.workers.dev';
  let C = null; // lo que presta index.html
  const $ = (id) => document.getElementById(id);
  const esc = (s) => C.esc(s);
  const miles = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const plata = (n, m) => {
    const v = Math.abs(Number(n) || 0);
    const [e, d] = v.toFixed(2).split('.');
    return (n < 0 ? '−' : '') + (m === 'CRC' ? '₡' : m === 'USD' ? 'US$' : m + ' ') + miles(Number(e)) + (d === '00' || m === 'CRC' ? '' : ',' + d);
  };
  const corta = (n, m) => { const v = Math.abs(n); if (v >= 1e6) return (m === 'CRC' ? '₡' : 'US$') + (Math.round(n / 1e5) / 10).toString().replace('.', ',') + ' M'; return v >= 10000 ? plata(Math.round(n / 1000), m) + ' mil' : plata(n, m); };
  const CRz = { timeZone: 'America/Costa_Rica' };
  const fecha = (x, op) => x ? new Date(x).toLocaleDateString('es-CR', { day: 'numeric', month: 'short', year: 'numeric', ...CRz, ...op }) : '';
  const diaCorto = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-CR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const idem = () => (crypto.randomUUID ? crypto.randomUUID() : 'k' + Date.now() + Math.random().toString(36).slice(2, 10));
  const leer = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const poner = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const api = (r, o) => C.api(r, o);
  const prueba = (si) => (si ? '<p class="aviso-prueba">Modo de prueba: no se cobra nada real.</p>' : '');
  const esDueno = () => C.yo().usuario?.rol !== 'asistente';

  function toast(texto) {
    document.querySelectorAll('.toast').forEach((x) => x.remove());
    const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = texto;
    document.body.appendChild(d); setTimeout(() => d.remove(), 3600);
  }
  /** Un botón que hace algo: se bloquea mientras corre y muestra el error donde toca. */
  async function correr(boton, errorEn, fn) {
    const e = errorEn && $(errorEn); if (e) e.textContent = '';
    const antes = boton.textContent; boton.disabled = true; boton.textContent = 'Un momento…';
    try { await fn(); }
    catch (err) { if (e && e.isConnected) e.textContent = err.message; else toast(err.message); }
    if (boton.isConnected) { boton.disabled = false; boton.textContent = antes; }
  }
  const MOTIVOS = ['Muy caro', 'No lo estoy usando', 'Le falta algo que ocupo', 'No logré configurarlo', 'Me cambio a otra herramienta', 'Otro'];
  /** Confirmar una baja y, si quiere, decir por qué. null = se arrepintió. */
  async function confirmarBaja(titulo, texto, si) {
    const espera = C.confirmar(titulo, texto, si);
    const l = document.createElement('label'); l.className = 'c'; l.innerHTML = `¿Por qué se va? Opcional<select><option value="">Prefiero no decir</option>${MOTIVOS.map((m) => `<option>${m}</option>`).join('')}</select>`;
    $('c-texto').insertAdjacentElement('afterend', l);
    const ok = await espera; const motivo = l.querySelector('select').value; l.remove();
    return ok ? { motivo } : null;
  }
  const vacio = (titulo, texto, boton) => `<div class="tarjeta" style="align-items:flex-start"><h3>${titulo}</h3><p class="muted">${texto}</p>${boton || ''}</div>`;
  const esqueleto = () => '<div class="esqueleto"></div><div class="esqueleto" style="height:220px"></div><div class="esqueleto"></div>';
  const pintar = (html) => { C.vista.innerHTML = html; };
  const sigue = (sec) => (location.hash.slice(1).split('/')[0] || 'inicio') === sec; // la respuesta llegó y la persona sigue ahí

  function descargar(nombre, datos, tipo) {
    const u = URL.createObjectURL(new Blob([datos], { type: tipo }));
    const a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  // Celdas que empiezan con = + - @ se escapan: una hoja de cálculo no debe ejecutarlas.
  const csv = (filas) => '﻿' + filas.map((f) => f.map((x) => { let s = String(x ?? ''); if (/^[=+\-@]/.test(s) && typeof x !== 'number') s = "'" + s; return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');

  // ================= PDF =================
  // Un PDF de una página, hecho aquí mismo: sin librerías y sin mandar datos a nadie.
  function pdf(lineas) {
    const limpio = (s) => String(s).replace(/₡/g, 'CRC ').replace(/−/g, '-').replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/[^\x20-\xff]/g, '').replace(/[\\()]/g, '\\$&');
    let y = 780; let cuerpo = '';
    for (const l of lineas) {
      if (l.raya) { cuerpo += `0.85 G 56 ${y} m 539 ${y} l S\n`; y -= 22; continue; }
      const t = l.t || 11;
      cuerpo += `BT /${l.n ? 'F2' : 'F1'} ${t} Tf ${l.gris ? '0.45' : '0.08'} g 56 ${y} Td (${limpio(l.x || '')}) Tj ET\n`;
      if (l.d) cuerpo += `BT /${l.n ? 'F2' : 'F1'} ${t} Tf 0.08 g ${l.col || 360} ${y} Td (${limpio(l.d)}) Tj ET\n`;
      y -= l.alto || t + 9;
    }
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      `<< /Length ${cuerpo.length} >>\nstream\n${cuerpo}endstream`];
    let s = '%PDF-1.4\n'; const pos = [];
    objs.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = s.length;
    s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    return Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
  }
  function reciboPdf(r, d) {
    const num = r.numero || 'Sin número todavía';
    const pagado = r.estado === 'pagado';
    return pdf([
      { x: 'Innova Labs', n: 1, t: 22, alto: 22 }, { x: 'InnovaZone S.R.L., cédula jurídica 3-102-942590', gris: 1, t: 10, alto: 15 }, { x: 'Empresa registrada en Costa Rica y Estados Unidos', gris: 1, t: 10, alto: 15 }, { x: 'labs.innovazone.shop', gris: 1, t: 10, alto: 30 },
      { x: pagado ? 'Recibo de pago' : 'Cobro pendiente', n: 1, t: 15, alto: 26 }, { raya: 1 },
      { x: 'Número', d: num }, { x: 'Fecha', d: fecha(r.fecha, { month: 'long' }) }, { x: 'Estado', d: pagado ? 'Pagado' : 'Pendiente de pago' }, { x: 'Forma de pago', d: 'Tarjeta, por ONVO Pay' }, { raya: 1 },
      { x: 'Cliente', d: d.cliente.nombre }, ...(d.cliente.identificacion ? [{ x: 'Identificación', d: d.cliente.identificacion }] : []),
      { x: 'Correo', d: d.cliente.correo }, ...(d.cliente.direccion ? [{ x: 'Dirección', d: d.cliente.direccion.slice(0, 46) }] : []), { raya: 1 },
      { x: 'Concepto', n: 1, d: 'Monto', col: 440 }, { x: r.concepto.slice(0, 62), d: plata(r.monto, r.moneda), col: 440 }, { raya: 1 },
      { x: 'Total', n: 1, t: 13, d: plata(r.monto, r.moneda), col: 440, alto: 40 },
      { x: 'Este recibo no es una factura electrónica.', gris: 1, t: 10 },
      ...(d.modo_prueba ? [{ x: 'DOCUMENTO DE PRUEBA: no se cobró dinero real.', n: 1, t: 11 }] : []),
    ]);
  }

  // ================= GRÁFICO =================
  // Una sola serie por vez, un eje, barras desde cero, globo al pasar o enfocar, y la tabla a un toque.
  function grafico(caja, dias, valores, formato, titulo, antes = []) {
    const ancho = Math.max(280, caja.clientWidth || 600), alto = ancho < 520 ? 200 : 250;
    const izq = 54, abajo = 22, arriba = 8;
    const maximo = Math.max(...valores, ...antes, 0);
    const paso = (() => { if (!maximo) return 1; const b = Math.pow(10, Math.floor(Math.log10(maximo / 3))); return [1, 2, 5, 10].map((k) => k * b).find((p) => p * 3 >= maximo) || 10 * b; })();
    const entero = [...valores, ...antes].every(Number.isInteger);
    const p = entero ? Math.max(1, Math.round(paso)) : paso;
    const tope = p * 3;
    const w = (ancho - izq) / dias.length, bw = Math.max(1.5, Math.min(34, w - 2));
    const Y = (v) => arriba + (alto - arriba - abajo) * (1 - v / tope);
    let s = '';
    for (let i = 0; i <= 3; i++) s += `<line class="guia" x1="${izq}" x2="${ancho}" y1="${Y(p * i)}" y2="${Y(p * i)}"/><text x="${izq - 8}" y="${Y(p * i) + 4}" text-anchor="end">${esc(formato(p * i, true))}</text>`;
    const marcas = dias.length > 2 ? [0, Math.floor((dias.length - 1) / 2), dias.length - 1] : dias.map((_, i) => i);
    for (const i of marcas) s += `<text x="${izq + w * i + w / 2}" y="${alto - 4}" text-anchor="${i === 0 ? 'start' : i === dias.length - 1 ? 'end' : 'middle'}">${esc(diaCorto(dias[i]))}</text>`;
    valores.forEach((v, i) => {
      const x = izq + w * i + (w - bw) / 2, h = Y(0) - Y(v), r = Math.min(4, bw / 2, h);
      const barra = v > 0 ? `<path class="barra-d" d="M${x} ${Y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : '';
      s += `<g tabindex="0" data-i="${i}" aria-label="${esc(diaCorto(dias[i]))}: ${esc(formato(v))}">${barra}<rect class="zona" x="${izq + w * i}" y="${arriba}" width="${w}" height="${alto - arriba - abajo}"/></g>`;
    });
    // El período anterior va como una línea tenue, día contra día.
    if (antes.some((v) => v > 0)) s += `<polyline class="antes" points="${dias.map((_, i) => antes[i] === undefined ? '' : `${izq + w * i + w / 2},${Y(antes[i])}`).filter(Boolean).join(' ')}"/>`;
    caja.innerHTML = `<svg viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="${esc(titulo)} por día">${s}</svg>`;
    const globo = document.createElement('div'); globo.className = 'globo'; globo.hidden = true; caja.appendChild(globo);
    caja.querySelectorAll('g[data-i]').forEach((g) => {
      const ver = () => { const i = +g.dataset.i; globo.innerHTML = `<b>${esc(formato(valores[i]))}</b>${esc(diaCorto(dias[i]))}${antes[i] === undefined ? '' : `<br>antes: ${esc(formato(antes[i]))}`}`; globo.hidden = false;
        const cx = izq + w * i + w / 2; const k = caja.clientWidth / ancho; globo.style.left = Math.min(Math.max(cx * k, 56), caja.clientWidth - 56) + 'px'; globo.style.top = Math.max(Y(valores[i]) * k - 8, 44) + 'px'; };
      const quitar = () => { globo.hidden = true; };
      g.addEventListener('pointerenter', ver); g.addEventListener('focus', ver); g.addEventListener('click', ver);
      g.addEventListener('pointerleave', quitar); g.addEventListener('blur', quitar);
    });
  }

  // ================= INICIO =================
  const PERIODOS = [['7d', '7 días'], ['30d', '30 días'], ['90d', '90 días'], ['mes', 'Este mes'], ['mes_pasado', 'Mes pasado']];
  const METRICAS = [
    ['monto', 'Monto en pedidos', 1, 'Total de los pedidos que tomaron Closer y Concierge.'],
    ['recuperado', 'Plata recuperada', 1, 'Pedidos que entraron en los 7 días siguientes a un seguimiento o una recompra de Closer.'],
    ['cobrado', 'Pagos confirmados', 1, 'Comprobantes confirmados por Conciliador y cuotas pagadas en Paylink.'],
    ['chats', 'Chats atendidos', 0, 'Personas distintas que le escribieron a Closer.'],
    ['pedidos', 'Pedidos', 0, 'Pedidos tomados por Closer y Concierge.'],
  ];
  const ALERTA_ICO = { grave: '!', aviso: '!', info: 'i' };
  const alertas = (l) => l.length ? `<div class="alertas">${l.map((a) => `<div class="alerta ${a.gravedad}" role="${a.gravedad === 'grave' ? 'alert' : 'status'}"><span class="ico" aria-hidden="true">${ALERTA_ICO[a.gravedad]}</span><div class="txt"><b>${esc(a.titulo)}</b><span class="muted fino">${esc(a.detalle)}</span></div><a class="btn sec chico" href="${esc(a.enlace)}">${esc(a.boton)}</a></div>`).join('')}</div>` : '';
  const delta = (k) => k.cambio === null ? `<em class="delta">${k.valor ? 'sin período anterior' : '—'}</em>` : `<em class="delta ${k.cambio > 0 ? 'sube' : k.cambio < 0 ? 'baja' : ''}">${k.cambio > 0 ? '▲' : k.cambio < 0 ? '▼' : '='} ${Math.abs(k.cambio)} %</em>`;

  async function inicio() {
    const periodo = leer('labs_periodo') || '30d';
    pintar(esqueleto());
    const [d, medias] = await Promise.all([api('panel?p=' + (periodo.startsWith('rango:') ? `rango&desde=${periodo.split(':')[1]}&hasta=${periodo.split(':')[2]}` : periodo)), esDueno() && window.CuentaArranque ? window.CuentaArranque.aMedias(C) : []]);
    if (!sigue('inicio')) return;
    const retomar = medias.slice(0, 1).map((x) => `<section class="tarjeta arr-retomar"><div><h2>Siga donde iba</h2><p class="muted">Le quedó a medias la configuración de ${esc(x.nombre)}.</p></div><a class="btn" href="#arranque/${x.clave}">Continuar</a></section>`).join('');
    const yo = C.yo(), m = d.moneda;
    let metrica = leer('labs_metrica') || (d.closer ? 'monto' : 'cobrado');
    if (!METRICAS.some((x) => x[0] === metrica)) metrica = 'monto';
    const con = new Set(d.conexiones.filter((c) => c.estado === 'conectado').map((c) => c.clave));
    const pasos = [
      ['Active su primer producto', d.closer || d.productos.length > 0, '#productos'],
      ...(d.closer ? [['Cargue los productos de su tienda', con.has('catalogo'), '#tienda'], ['Conecte su WhatsApp', con.has('whatsapp'), '#whatsapp']] : []),
      ...(esDueno() ? [['Recargue saldo, si quiere comprar extras sin tarjeta cada vez', (d.saldo?.CRC || 0) + (d.saldo?.USD || 0) > 0, '#billetera']] : []),
    ];
    const falta = pasos.filter((p) => !p[1]).length;
    const hayDatos = Object.values(d.kpis).some((k) => k.valor || k.antes);
    const cm = d.chats_mes;
    // Cuenta recién nacida: en vez de una pared de ceros, por dónde empezar.
    if (!d.closer && !d.productos.length && !hayDatos) {
      pintar(`${prueba(yo.modo !== 'live')}
        <div class="titulo"><div><h1>Hola, ${esc(yo.nombre)}</h1><p class="muted">Su cuenta ya está lista. ¿Por dónde quiere empezar?</p></div></div>
        ${alertas(d.alertas)}
        ${retomar}
        <section class="tarjeta saldo-hero"><h2>Venda por WhatsApp con Closer</h2><p class="muted">50 chats al mes gratis, sin tarjeta. Le guiamos paso a paso, una pregunta por pantalla.</p>
          ${esDueno() ? '<button class="btn wa" id="empezar" style="align-self:flex-start">Activar Closer Gratis</button>' : ''}<p class="error" id="e-empezar" role="alert"></p></section>
        <div class="dos"><section class="tarjeta"><h2>Un chat en su web</h2><p class="muted">Concierge contesta y toma pedidos en su página.</p><a class="btn sec" href="${esDueno() ? '#plan/concierge' : '#productos'}" style="align-self:flex-start">Activar Concierge</a></section>
        <section class="tarjeta"><h2>Todo lo demás</h2><p class="muted">Cobros, imágenes, ganancia, envíos y mayoreo.</p><a class="btn sec" href="#productos" style="align-self:flex-start">Ver productos</a></section></div>`);
      const b = $('empezar');
      if (b) b.onclick = () => { location.hash = '#arranque/closer'; };
      return;
    }
    pintar(`${prueba(yo.modo !== 'live')}
      <div class="titulo"><div><h1>Hola, ${esc(yo.nombre)}</h1><p class="muted">${esc(d.periodo.etiqueta)}, comparado con el período anterior.</p></div>
        <div class="segmento" role="group" aria-label="Período">${PERIODOS.map((p) => `<button data-p="${p[0]}" aria-pressed="${p[0] === d.periodo.clave}">${p[1]}</button>`).join('')}<button id="p-rango" aria-pressed="${d.periodo.clave === 'rango'}">Fechas</button></div></div>
      <form class="tarjeta" id="f-rango" hidden><div class="formulario dos-col"><label class="c">Desde<input type="date" id="r-desde" value="${d.periodo.dias[0]}" max="${d.periodo.dias.at(-1)}"></label><label class="c">Hasta<input type="date" id="r-hasta" value="${d.periodo.dias.at(-1)}"></label></div><p class="fino">Hasta 180 días.</p><p class="error" id="e-rango" role="alert"></p><button class="btn chico" type="submit" style="align-self:flex-start">Ver</button></form>
      ${alertas(d.alertas)}
      ${retomar}
      ${falta ? `<section class="tarjeta"><div class="fila"><h2>Deje su cuenta lista</h2><span class="chip">${pasos.length - falta} de ${pasos.length}</span></div><div class="pasos-i">${pasos.map((p) => `<a href="${p[2]}" class="${p[1] ? 'hecho' : ''}"><span class="check" aria-hidden="true">${p[1] ? '✓' : ''}</span><span>${esc(p[0])}</span></a>`).join('')}</div></section>` : ''}
      <div class="metricas" role="group" aria-label="Elija qué graficar">${METRICAS.map(([k, n, dinero]) => `<button class="metrica" data-m="${k}" aria-pressed="${k === metrica}"><span>${n}</span><b>${dinero ? esc(corta(d.kpis[k].valor, m)) : miles(d.kpis[k].valor)}</b>${delta(d.kpis[k])}</button>`).join('')}</div>
      <section class="tarjeta">
        <div class="fila"><div><h2 id="g-t"></h2><p class="fino" id="g-nota" style="margin-top:2px"></p></div><div class="fila" style="gap:8px"><button class="btn sec chico" id="g-tabla">Ver tabla</button><button class="btn sec chico" id="g-csv">Descargar CSV</button></div></div>
        <div class="grafico" id="g"></div><div class="tabla" id="g-t2" hidden></div>
        ${d.notas.sin_monto && metrica !== 'chats' ? `<p class="fino">${d.notas.sin_monto} ${d.notas.sin_monto === 1 ? 'pedido no trae' : 'pedidos no traen'} total escrito: se cuentan como pedido, no como monto.</p>` : ''}
        ${d.notas.otra_moneda && metrica !== 'chats' ? `<p class="fino">${d.notas.otra_moneda} ${d.notas.otra_moneda === 1 ? 'pedido está' : 'pedidos están'} en otra moneda y no se suman al monto.</p>` : ''}
        ${!hayDatos ? `<p class="muted">Todavía no hay actividad en este período.${d.closer && !con.has('whatsapp') ? ' <a href="#whatsapp">Conecte su WhatsApp</a> y aquí aparece cada día.' : ''}</p>` : ''}
      </section>
      <div class="dos">
        ${d.closer ? `<section class="tarjeta"><div class="fila"><h2>Chats del mes</h2><a class="btn sec chico" href="${esDueno() ? '#billetera/chats' : '#chats'}">${esDueno() ? 'Sumar chats' : 'Ver chats'}</a></div>
          <p><span class="grande">${miles(cm.usados)}</span> <span class="muted num">de ${miles(cm.tope)}</span></p>
          <div class="barra ${cm.pct >= 80 ? 'alta' : ''}" role="progressbar" aria-label="Chats usados" aria-valuemin="0" aria-valuemax="${cm.tope}" aria-valuenow="${cm.usados}"><i style="width:${Math.min(100, cm.pct)}%"></i></div>
          <p class="fino">${cm.pct} % usado. Se reinicia el 1 de cada mes.</p></section>` : `<section class="tarjeta"><h2>Venda por WhatsApp</h2><p class="muted">Closer Gratis trae 50 chats al mes, sin tarjeta.</p><a class="btn wa" href="#productos" style="align-self:flex-start">Ver productos</a></section>`}
        ${d.saldo ? `<section class="tarjeta saldo-hero"><div class="fila"><h2>Su saldo</h2><a class="btn chico" href="#billetera">Recargar</a></div>
          <p class="grande">${esc(plata(d.saldo[m], m))}</p><p class="fino">${d.saldo[m === 'CRC' ? 'USD' : 'CRC'] ? 'También ' + esc(plata(d.saldo[m === 'CRC' ? 'USD' : 'CRC'], m === 'CRC' ? 'USD' : 'CRC')) + '. ' : ''}${d.proximo_cobro ? `Próximo cobro: ${esc(plata(d.proximo_cobro.monto, d.proximo_cobro.moneda))} el ${esc(fecha(d.proximo_cobro.proximo, { year: undefined }))}.` : 'No tiene cobros programados.'}</p></section>` : ''}
      </div>
      ${d.uso.length ? `<section class="tarjeta"><h2>Uso de cada producto</h2><div class="uso">${d.uso.map((u) => `<div><span>${esc(u.nombre)}</span><b>${u.valor === null ? '—' : miles(u.valor)}</b><span>${esc(u.valor === null ? 'sin datos todavía' : u.unidad)}</span>${u.valor === null ? '' : delta({ valor: u.valor, antes: u.antes, cambio: u.antes > 0 ? Math.round((u.valor - u.antes) / u.antes * 100) : null })}</div>`).join('')}</div></section>` : ''}
      ${d.conexiones.length ? `<section class="tarjeta"><div class="fila"><h2>Conexiones</h2>${esDueno() ? '<a class="btn sec chico" href="#conexiones">Ver todas</a>' : ''}</div><div>${d.conexiones.map((c) => `<div class="renglon"><span class="punto ${c.estado === 'conectado' ? 'ok' : c.estado === 'error' ? 'mal' : ''}"></span><div class="txt"><b>${esc(c.nombre)}</b></div><span class="fino">${c.estado === 'conectado' ? 'Conectado' : c.estado === 'error' ? 'Caída' : 'Sin conectar'}</span></div>`).join('')}</div></section>` : ''}`);

    const dibujar = () => {
      const x = METRICAS.find((y) => y[0] === metrica);
      const f = (v, eje) => x[2] ? (eje ? corta(v, m) : plata(v, m)) : miles(v);
      $('g-t').textContent = x[1]; $('g-nota').textContent = x[3] + ' La línea tenue es el período anterior.';
      grafico($('g'), d.periodo.dias, d.series[metrica], f, x[1], d.series_antes?.[metrica] || []);
      $('g-t2').innerHTML = d.periodo.dias.map((dia, i) => `<div class="renglon"><span>${esc(diaCorto(dia))}</span><span class="monto">${esc(f(d.series[metrica][i]))}</span></div>`).reverse().join('');
    };
    dibujar();
    $('p-rango').onclick = () => { $('f-rango').hidden = !$('f-rango').hidden; };
    $('f-rango').onsubmit = (e) => { e.preventDefault(); const a = $('r-desde').value, b = $('r-hasta').value; if (!a || !b || a > b) { $('e-rango').textContent = 'Revise las fechas.'; return; } poner('labs_periodo', `rango:${a}:${b}`); inicio().catch((x) => toast(x.message)); };
    C.vista.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { poner('labs_periodo', b.dataset.p); inicio().catch((e) => toast(e.message)); });
    C.vista.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { metrica = b.dataset.m; poner('labs_metrica', metrica); C.vista.querySelectorAll('[data-m]').forEach((o) => o.setAttribute('aria-pressed', o === b)); dibujar(); });
    $('g-tabla').onclick = () => { const t = $('g-t2'); t.hidden = !t.hidden; $('g').hidden = !t.hidden; $('g-tabla').textContent = t.hidden ? 'Ver tabla' : 'Ver gráfico'; };
    $('g-csv').onclick = () => descargar(`innova-labs-${d.periodo.clave}.csv`, csv([['Día', ...METRICAS.map((x) => x[1] + (x[2] ? ' ' + m : '')), 'Día anterior', ...METRICAS.map((x) => x[1] + ' antes')], ...d.periodo.dias.map((dia, i) => [dia, ...METRICAS.map((x) => d.series[x[0]][i]), d.periodo.dias_antes?.[i] || '', ...METRICAS.map((x) => d.series_antes?.[x[0]]?.[i] ?? '')])]), 'text/csv;charset=utf-8');
    let t; window.onresize = () => { clearTimeout(t); t = setTimeout(() => { if (sigue('inicio') && $('g') && !$('g').hidden) dibujar(); }, 150); };
  }

  // ================= PRODUCTOS =================
  const ESTADO = { activo: ['ok', 'Activo'], prueba: ['azul', 'En prueba'], incluido: ['ok', 'Incluido'], conexion: ['aviso', 'Necesita conexión'], cobro: ['mal', 'Cobro pendiente'], cancelando: ['aviso', 'Se cancela'], pausa: ['mal', 'En pausa'], pronto: ['', 'Muy pronto'], disponible: ['', 'Sin activar'], cotiza: ['', 'Se cotiza'] };
  const precioTxt = (p) => p.tipo === 'uso' ? p.precio_uso : p.tipo === 'creditos' ? 'Por paquetes' : !p.precio ? '' : p.tipo === 'closer' ? `Gratis o desde ${plata(p.precio, p.moneda)} al mes` : `${plata(p.precio, p.moneda)} al mes`;
  async function productos(filtro) {
    pintar(esqueleto());
    const guia = window.CuentaArranque;
    const [d, listos] = await Promise.all([api('productos'), esDueno() && guia ? guia.terminados(C) : new Set()]);
    if (!sigue('productos')) return;
    const mios = d.productos.filter((p) => p.tiene);
    const ver = filtro === 'mios' ? mios : d.productos;
    const grupos = [...new Set(ver.map((p) => p.grupo))];
    const hayGuia = (p) => esDueno() && guia?.tiene(p.clave);
    // Con producto activo y el paso a paso sin terminar, es lo primero que se ofrece.
    const botones = (p) => (hayGuia(p) && p.tiene && !listos.has(p.clave) && !['pronto', 'cobro', 'cancelando', 'pausa'].includes(p.estado) ? `<a class="btn chico" href="#arranque/${p.clave}">Configurar paso a paso</a>` : '') + botonesDe(p);
    const botonesDe = (p) => {
      if (p.estado === 'pronto') return p.tiene && !p.incluido && esDueno() ? `<button class="btn peligro chico" data-quitar="${p.clave}">Cancelar</button>` : '';
      if (p.estado === 'cotiza') return `<a class="btn sec chico" href="${p.configurar}">Cotizar</a>`;
      // Prueba gratis sin tarjeta (4-dic): Studio 2 imágenes, Showcase 1 página, Doorstep 60 pedidos.
      if (p.prueba && esDueno() && p.prueba.estado === 'disponible') return `<a class="btn chico" href="${p.clave === 'doorstep' ? '#cobros' : p.configurar}">Empezar gratis, sin tarjeta</a>`;
      if (p.prueba && esDueno() && p.prueba.estado === 'agotada' && !p.tiene) return `<a class="btn chico" href="${p.clave === 'doorstep' ? '#plan/doorstep' : '#billetera'}">Activar mi plan</a>`;
      if (p.tipo === 'uso') return !esDueno() ? '' : p.tiene ? `<a class="btn chico" href="${p.configurar}">Abrir</a><a class="btn sec chico" href="#billetera">Recargar</a>` : '<a class="btn chico" href="#billetera">Recargar para usar</a>';
      if (p.tipo === 'creditos' && !p.tiene && hayGuia(p)) return `<a class="btn chico" href="#arranque/${p.clave}">Empezar</a><a class="btn sec chico" href="#billetera/creditos/${p.clave}">Comprar créditos</a>`;
      if (p.tipo === 'creditos') return !esDueno() ? '' : `${p.tiene ? `<a class="btn chico" href="${p.configurar}">Abrir</a>` : ''}${esDueno() ? `<a class="btn ${p.tiene ? 'sec' : ''} chico" href="#billetera/creditos/${p.clave}">Comprar créditos</a>` : ''}`;
      if (!p.tiene) return !esDueno() ? '' : p.clave === 'closer' ? '<button class="btn wa chico" data-gratis>Activar gratis</button><a class="btn sec chico" href="#plan">Ver planes</a>' : `<a class="btn chico" href="#plan/${p.clave}">Activar</a>`;
      if (!esDueno()) return '';
      const conf = p.configurar ? `<a class="btn chico" href="${p.estado === 'conexion' && p.clave === 'closer' ? '#whatsapp' : p.estado === 'cobro' ? '#plan' : p.configurar}">${p.estado === 'conexion' ? 'Conectar' : p.estado === 'cobro' ? 'Cambiar tarjeta' : 'Configurar'}</a>` : '';
      if (p.estado === 'pausa') return `<a class="btn chico" href="#billetera/chats">Sumar chats</a>`;
      if (p.estado === 'cancelando') return `${conf}<button class="btn sec chico" data-conservar="${p.clave}">Conservar</button>`;
      if (p.clave === 'closer') return `${conf}<a class="btn sec chico" href="#plan">Plan</a>`;
      return `${conf}${p.incluido || p.regalo ? '' : `<button class="btn peligro chico" data-quitar="${p.clave}">Cancelar</button>`}`;
    };
    pintar(`${prueba(C.yo().modo !== 'live')}
      <div class="titulo"><div><h1>Productos</h1><p class="muted">${mios.length ? `Tiene ${mios.length} ${mios.length === 1 ? 'activo' : 'activos'}.` : 'Active lo que ocupe. Se cancela cuando quiera.'}</p></div>
      <div class="segmento" role="group" aria-label="Filtro"><button data-f="" aria-pressed="${filtro !== 'mios'}">Todos</button><button data-f="mios" aria-pressed="${filtro === 'mios'}">Los míos</button></div></div>
      <p class="error" id="e-prod" role="alert"></p>
      ${!ver.length ? vacio('Todavía no tiene productos', 'Closer empieza gratis.', '<a class="btn" href="#productos">Ver todos</a>') : ''}
      ${grupos.map((g) => `<h2>${esc(g)}</h2><div class="productos">${ver.filter((p) => p.grupo === g).map((p) => `<article class="producto" data-prod="${p.clave}">
        <div class="fila"><h3>${esc(p.nombre)}</h3><span class="chip ${ESTADO[p.estado][0]}">${ESTADO[p.estado][1]}</span></div>
        <p class="muted">${esc(p.que)}</p><p class="fino">${esc(p.detalle)}</p>
        ${precioTxt(p) && p.estado !== 'pronto' ? `<p style="font-weight:650">${esc(precioTxt(p))}</p>` : ''}<div class="botones">${botones(p)}</div></article>`).join('')}</div>`).join('')}`);
    C.vista.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { location.hash = b.dataset.f ? '#productos/mios' : '#productos'; });
    const g = C.vista.querySelector('[data-gratis]');
    if (g) g.onclick = () => { location.hash = '#arranque/closer'; };
    const cambiar = (b, clave, deshacer) => async () => {
      const p = d.productos.find((x) => x.clave === clave);
      const titulo = deshacer ? `Conservar ${p.nombre}` : `Cancelar ${p.nombre}`;
      const texto = deshacer ? 'Se le vuelve a cobrar en la fecha de siempre.' : p.principal ? 'Es su plan principal: también se cancela lo que tiene aparte. Sigue funcionando hasta el fin del período.' : 'Sigue funcionando hasta que termine lo ya pagado o la prueba, y no se le cobra de nuevo.';
      const baja = deshacer ? (await C.confirmar(titulo, texto, 'Conservar') ? {} : null) : await confirmarBaja(titulo, texto, 'Cancelar producto');
      if (!baja) return;
      correr(b, 'e-prod', async () => {
        await api(p.principal ? 'cancelar' : 'modulo', { body: p.principal ? { deshacer, ...baja } : { modulo: clave, accion: 'quitar', deshacer, ...baja } });
        toast(deshacer ? `${p.nombre} sigue activo` : `${p.nombre} quedó cancelado al final del período`); await productos(filtro);
      });
    };
    C.vista.querySelectorAll('[data-quitar]').forEach((b) => b.onclick = cambiar(b, b.dataset.quitar, false));
    C.vista.querySelectorAll('[data-conservar]').forEach((b) => b.onclick = cambiar(b, b.dataset.conservar, true));
  }

  // ================= BILLETERA =================
  // Una llave por cosa que se compra, guardada 30 minutos en la pestaña: si la red falla o recargan la página, el reintento no cobra de nuevo.
  const VIVE = 30 * 60000;
  const memoria = () => { try { return JSON.parse(sessionStorage.getItem('labs_llaves') || '{}'); } catch (_) { return {}; } };
  let enMano = memoria();
  const guardarLlaves = () => { try { sessionStorage.setItem('labs_llaves', JSON.stringify(enMano)); } catch (_) {} };
  const llaveDe = (k) => { if (!enMano[k] || Date.now() - enMano[k][1] > VIVE) { enMano[k] = [idem(), Date.now()]; guardarLlaves(); } return enMano[k][0]; };
  const soltar = (k) => { delete enMano[k]; guardarLlaves(); };
  async function pagarSaldo(pagar, alTerminar) {
    await C.sdkOnvo();
    const caja = $('caja-saldo'); caja.hidden = false; caja.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('saldo-titulo').textContent = `Pagar ${plata(pagar.monto, pagar.moneda)}`;
    const g = $('saldo-pagar'); const listo = () => { g.disabled = false; g.textContent = 'Pagar'; };
    const pago = onvo.pay({
      manualSubmit: true, publicKey: pagar.publicKey, paymentType: 'one_time', paymentIntentId: pagar.paymentIntentId, customerId: pagar.customerId, locale: 'es',
      onError: (x) => { $('e-saldo').textContent = (x && x.message) || 'La tarjeta no pasó. Pruebe otra.'; listo(); },
      onSuccess: async () => {
        // ONVO puede tardar unos segundos en dar el pago por hecho: se le pregunta varias veces al servidor, que lo relee.
        for (let i = 0; i < 5; i++) {
          try { await api('billetera/confirmar', { body: { paymentIntentId: pagar.paymentIntentId } }); caja.hidden = true; toast('Saldo recargado'); alTerminar(); return; }
          catch (err) { $('e-saldo').textContent = err.message; await new Promise((r) => setTimeout(r, 2500)); }
        }
        listo();
      },
    });
    $('sdk-saldo').innerHTML = ''; pago.render('#sdk-saldo'); listo();
    g.onclick = () => { $('e-saldo').textContent = ''; g.disabled = true; g.textContent = 'Pagando…'; pago.submitPayment(); };
    $('saldo-cerrar').onclick = () => { caja.hidden = true; };
  }

  async function billetera(sub) {
    pintar(esqueleto());
    const [parte, dato] = String(sub || '').split('/');
    const [d, cat] = await Promise.all([api('billetera'), fetch(API_COBRO + '/api/creditos/catalogo').then((r) => r.json()).catch(() => null)]);
    if (!sigue('billetera')) return;
    let moneda = leer('labs_moneda') === 'USD' || leer('labs_moneda') === 'CRC' ? leer('labs_moneda') : d.moneda;
    const sugerido = parte === 'recargar' && Number(dato) ? Number(dato) : null;
    let monto = sugerido || d.limites[moneda].sugeridos[1];
    let llave = idem(); // la misma llave mientras no cambie lo que se va a cobrar: un reintento no cobra dos veces
    const otra = moneda === 'CRC' ? 'USD' : 'CRC';
    const tarjetaOp = (sel) => d.tarjetas.map((t) => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(t.marca)} •••• ${esc(t.ultimos4)} · vence ${esc(t.vence)}</option>`).join('');
    const auto = (m) => d.auto.find((a) => a.moneda === m);

    pintar(`${prueba(d.modo_prueba)}
      <div class="titulo"><div><h1>Billetera</h1><p class="muted">Recargue y use: chats extra, ${d.uso ? 'imágenes' : 'créditos'} de Estudio y pedidos de Supply.</p></div>
        <div class="segmento" role="group" aria-label="Moneda"><button data-mon="CRC" aria-pressed="${moneda === 'CRC'}">Colones</button><button data-mon="USD" aria-pressed="${moneda === 'USD'}">Dólares</button></div></div>
      <section class="tarjeta saldo-hero"><p class="fino">Saldo disponible</p><p class="grande" id="saldo-num">${esc(plata(d.saldos[moneda], moneda))}</p>
        <p class="fino">${d.saldos[otra] ? `Además tiene ${esc(plata(d.saldos[otra], otra))}. ` : ''}${d.supply.saldo ? `${esc(plata(d.supply.saldo, 'CRC'))} ya apartados en Supply.` : ''}</p>
        ${d.supply.falta ? `<p class="aviso-prueba">Sus pedidos de Supply esperan ${esc(plata(d.supply.falta, 'CRC'))} más.</p>` : ''}
        ${d.supply.saldo > 0 && !d.supply.falta ? '<button class="btn sec chico" id="devolver" style="align-self:flex-start">Devolver lo de Supply a la billetera</button>' : ''}</section>
      <div class="segmento pestanas" role="group" aria-label="Partes de la billetera"><button data-tab="recargar">Recargar</button><button data-tab="usar">Usar saldo</button><button data-tab="tarjetas">Tarjetas</button><button data-tab="movs">Movimientos</button></div>
      ${d.pendientes.filter((p) => p.estado === 'pendiente').map((p) => `<div class="alerta info"><span class="ico">…</span><div class="txt"><b>Recarga de ${esc(plata(p.monto, p.moneda))} sin confirmar</b><span class="fino muted">Si ya salió de su tarjeta, se suma sola. Si cerró el pago, no se le cobra.</span></div><button class="btn sec chico" data-revisar="${esc(p.pi || '')}">Revisar</button></div>`).join('')}

      <section class="tarjeta" id="caja-saldo" hidden><h2 id="saldo-titulo"></h2><p class="fino">La tarjeta la captura ONVO Pay. Innova Labs nunca la ve.</p><div id="sdk-saldo"></div><p class="error" id="e-saldo" role="alert"></p>
        <div class="fila"><button class="btn" id="saldo-pagar">Pagar</button><button class="btn sec" id="saldo-cerrar">Cerrar</button></div></section>

      <section class="tarjeta" data-en="recargar"><h2>Recargar</h2>
        <div class="opciones-monto" role="group" aria-label="Montos sugeridos">${d.limites[moneda].sugeridos.map((s) => `<button data-monto="${s}" aria-pressed="${s === monto}">${esc(plata(s, moneda))}</button>`).join('')}</div>
        <div class="formulario dos-col"><label class="c">Otro monto<input id="r-monto" inputmode="numeric" placeholder="Entre ${esc(plata(d.limites[moneda].min, moneda))} y ${esc(plata(d.limites[moneda].max, moneda))}" value="${sugerido || ''}"></label>
          <label class="c">Con qué tarjeta<select id="r-tarjeta">${tarjetaOp(d.tarjetas[0]?.id)}<option value="">${d.tarjetas.length ? 'Otra tarjeta' : 'Escribir la tarjeta'}</option></select></label></div>
        ${!d.tarjetas_ok ? '<p class="fino">No pudimos leer sus tarjetas guardadas. Puede pagar escribiéndola.</p>' : ''}
        <p class="error" id="e-recarga" role="alert"></p><button class="btn ancho" id="recargar">Recargar ${esc(plata(monto, moneda))}</button></section>

      <section class="tarjeta" id="s-auto" data-en="recargar"><h2>Recarga automática</h2>
        <p class="muted">Cuando el saldo baje del tope que usted diga, recargamos solos. Como mucho 3 veces al día; si el banco rechaza 2 veces, se apaga.${d.uso ? ' También se dispara si el saldo no alcanza al usar Studio, Launcher o Retouch.' : ''}</p>
        ${d.tarjetas.length ? `<label class="interruptor"><span>Recargar automáticamente en ${moneda === 'CRC' ? 'colones' : 'dólares'}</span><input type="checkbox" id="a-on" ${auto(moneda)?.activa ? 'checked' : ''}></label>
        <div id="a-campos" ${auto(moneda)?.activa ? '' : 'hidden'} class="formulario dos-col">
          <label class="c">Cuando baje de<input id="a-umbral" inputmode="numeric" value="${auto(moneda)?.umbral ?? d.limites[moneda].sugeridos[0]}"></label>
          <label class="c">Recargar<input id="a-monto" inputmode="numeric" value="${auto(moneda)?.monto ?? d.limites[moneda].sugeridos[1]}"></label>
          <label class="c ancho-total">Tarjeta<select id="a-tarjeta">${tarjetaOp(auto(moneda)?.tarjeta_id)}</select></label>
          <label class="casilla ancho-total"><input type="checkbox" id="a-ok" ${auto(moneda)?.activa ? 'checked' : ''}><span>Autorizo a Innova Labs a cobrar ese monto a esa tarjeta cada vez que mi saldo baje del tope, hasta que yo lo apague aquí.</span></label>
          <button class="btn ancho-total" id="a-guardar">Guardar recarga automática</button></div>`
        : '<p class="fino">Primero haga una recarga con tarjeta: así queda guardada en ONVO y la puede elegir aquí.</p>'}
        ${auto(moneda)?.error ? `<p class="error">${esc(auto(moneda).error)}</p>` : ''}<p class="error" id="e-auto" role="alert"></p></section>

      <section class="tarjeta" id="s-chats" data-en="usar"><h2>Usar el saldo</h2>
        ${d.closer ? `<h3>Chats extra para este mes</h3><div class="opciones-monto tres-col">${d.paquetes.map((q) => `<button data-chats="${q.chats}" data-precio="${moneda === 'CRC' ? q.crc : q.usd}">+${miles(q.chats)} chats<br><span class="fino">${esc(plata(moneda === 'CRC' ? q.crc : q.usd, moneda))}</span></button>`).join('')}</div>
        <label class="c">Cuando Closer llegue al tope, comprar solo<select id="u-chats"><option value="0">No comprar, avisarme</option>${[100, 500, 1000].map((n) => `<option value="${n}" ${d.chats_auto === n ? 'selected' : ''}>+${miles(n)} chats, máximo 3 veces al mes</option>`).join('')}</select></label>` : '<p class="muted">Los chats extra son de <a href="#productos">Closer</a>.</p>'}
        <label class="interruptor"><span>Pagar mis pedidos de Supply con el saldo en colones</span><input type="checkbox" id="u-supply" ${d.supply_auto ? 'checked' : ''}></label>
        <p class="error" id="e-uso" role="alert"></p></section>

      ${d.uso ? `<section class="tarjeta" id="s-uso" data-en="usar"><h2>Imágenes, lanzamientos y fotos</h2><p class="muted">Recargue y use: se descuenta de su saldo cada vez. Si algo falla al generar, la plata vuelve sola.</p>
        <div>${d.uso.precios.map((p) => `<div class="renglon"><div class="txt"><b>${esc(p.nombre)}</b></div><span class="monto">${esc(plata(p[moneda], moneda))} por ${esc(p.unidad)}</span></div>`).join('')}</div>
        <div class="formulario dos-col"><label class="c">Tope de gasto por día<input id="tope" inputmode="numeric" value="${d.uso.tope[moneda]}"></label><p class="fino" style="align-self:end">Hoy lleva ${esc(plata(d.uso.hoy[moneda], moneda))}.</p></div>
        <p class="error" id="e-tope" role="alert"></p><button class="btn sec chico" id="tope-ok" style="align-self:flex-start">Guardar tope</button></section>` : ''}

      ${cat?.a_la_venta ? `<section class="tarjeta" id="s-creditos" data-en="usar"><h2>${d.uso ? 'Páginas de Showcase' : 'Créditos de Estudio'}</h2><p class="muted">Se pagan una vez y no vencen cada mes.</p>
        ${cat.productos.filter((p) => !d.uso?.precios.some((u) => u.clave === p.clave)).map((p) => `<div class="renglon" data-cred="${p.clave}" style="flex-wrap:wrap"><div class="txt"><b>${esc(p.nombre)}</b><span>${esc(p.unidad)}</span></div><div class="fila" style="gap:8px">${p.paquetes.map((q) => `<button class="btn sec chico" data-comprar="${p.clave}" data-n="${q.creditos}" data-precio="${moneda === 'CRC' ? q.crc : q.usd}">${q.creditos} por ${esc(plata(moneda === 'CRC' ? q.crc : q.usd, moneda))}</button>`).join('')}</div></div>`).join('')}
        <p class="error" id="e-cred" role="alert"></p></section>` : ''}

      <section class="tarjeta" data-en="tarjetas"><h2>Tarjetas guardadas</h2><p class="fino">Las guarda ONVO Pay. Aquí solo vemos los últimos 4 números.</p>
        ${d.tarjetas.length ? d.tarjetas.map((t) => `<div class="renglon"><div class="txt"><b>${esc(t.marca)} •••• ${esc(t.ultimos4)}</b><span>Vence ${esc(t.vence)}</span></div><button class="btn peligro chico" data-quitar-tj="${esc(t.id)}">Quitar</button></div>`).join('') : '<p class="muted">Todavía no hay tarjetas. Se guarda sola con su primera recarga.</p>'}
        <p class="error" id="e-tj" role="alert"></p></section>

      <section class="tarjeta" data-en="movs"><div class="fila"><h2>Movimientos</h2><div class="fila" style="gap:8px"><div class="segmento" role="group" aria-label="Ver"><button data-mv="" aria-pressed="true">Todo</button><button data-mv="mas" aria-pressed="false">Entradas</button><button data-mv="menos" aria-pressed="false">Salidas</button></div>${d.movimientos.length ? '<button class="btn sec chico" id="mv-csv">CSV</button>' : ''}</div></div>
        <div id="movs"></div></section>`);

    const movs = (f) => {
      const l = d.movimientos.filter((m) => !f || (f === 'mas' ? m.monto > 0 : m.monto < 0));
      $('movs').innerHTML = l.length ? l.map((m) => `<div class="renglon"><div class="txt"><b>${esc(m.descripcion)}</b><span>${esc(fecha(m.creado, { hour: 'numeric', minute: '2-digit' }))}</span></div><span class="monto ${m.monto > 0 ? 'mas' : ''}">${m.monto === 0 ? 'Con créditos' : (m.monto > 0 ? '+' : '') + esc(plata(m.monto, m.moneda))}</span></div>`).join('') : '<p class="muted">Todavía no hay movimientos.</p>';
    };
    movs('');
    const tab = (k) => { C.vista.querySelectorAll('[data-en]').forEach((x) => { x.hidden = x.dataset.en !== k; }); C.vista.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.tab === k)); };
    tab(parte === 'chats' || parte === 'creditos' || parte === 'usar' ? 'usar' : parte === 'tarjetas' || parte === 'movs' ? parte : 'recargar');
    C.vista.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => tab(b.dataset.tab));
    if ($('devolver')) $('devolver').onclick = async () => {
      if (!(await C.confirmar('Devolver a la billetera', `${plata(d.supply.saldo, 'CRC')} salen de Supply y quedan en su saldo en colones.`, 'Devolver'))) return;
      const k = 'devolver|' + C.yo().id + '|' + d.supply.saldo;
      correr($('devolver'), 'e-recarga', async () => { await api('billetera/supply/devolver', { body: { idem: llaveDe(k) } }); soltar(k); toast('Listo'); await billetera(''); });
    };
    C.vista.querySelectorAll('[data-quitar-tj]').forEach((b) => b.onclick = async () => {
      if (!(await C.confirmar('Quitar tarjeta', 'Deja de estar guardada. Si la usaba la recarga automática, se apaga.', 'Quitar'))) return;
      correr(b, 'e-tj', async () => { await api('billetera/tarjeta/quitar', { body: { tarjeta: b.dataset.quitarTj } }); toast('Tarjeta quitada'); await billetera('tarjetas'); });
    });
    C.vista.querySelectorAll('[data-mv]').forEach((b) => b.onclick = () => { C.vista.querySelectorAll('[data-mv]').forEach((o) => o.setAttribute('aria-pressed', o === b)); movs(b.dataset.mv); });
    if ($('mv-csv')) $('mv-csv').onclick = () => descargar('movimientos-innova-labs.csv', csv([['Fecha', 'Detalle', 'Monto', 'Moneda'], ...d.movimientos.map((m) => [m.creado, m.descripcion, m.monto, m.moneda])]), 'text/csv;charset=utf-8');
    C.vista.querySelectorAll('[data-mon]').forEach((b) => b.onclick = () => { poner('labs_moneda', b.dataset.mon); billetera(''); });

    const rotulo = () => { $('recargar').textContent = monto ? `Recargar ${plata(monto, moneda)}` : 'Recargar'; };
    C.vista.querySelectorAll('[data-monto]').forEach((b) => b.onclick = () => { monto = +b.dataset.monto; llave = idem(); $('r-monto').value = ''; C.vista.querySelectorAll('[data-monto]').forEach((o) => o.setAttribute('aria-pressed', o === b)); rotulo(); });
    $('r-monto').oninput = () => { monto = Number($('r-monto').value.replace(/\D/g, '')) || 0; llave = idem(); C.vista.querySelectorAll('[data-monto]').forEach((o) => o.setAttribute('aria-pressed', +o.dataset.monto === monto)); rotulo(); };
    $('r-tarjeta').onchange = () => { llave = idem(); };
    $('recargar').onclick = async () => {
      const tarjeta = $('r-tarjeta').value, t = d.tarjetas.find((x) => x.id === tarjeta);
      if (!monto) { $('e-recarga').textContent = 'Elija o escriba el monto.'; return; }
      if (t && !(await C.confirmar(`Recargar ${plata(monto, moneda)}`, `Se cobra ahora a su ${t.marca} •••• ${t.ultimos4}.`, 'Recargar'))) return;
      correr($('recargar'), 'e-recarga', async () => {
        try {
          const r = await api('billetera/recargar', { body: { moneda, monto, idem: llave, ...(tarjeta ? { tarjeta } : {}) } });
          if (r.pagar) await pagarSaldo(r.pagar, () => billetera(''));
          else if (r.estado === 'pagada') { toast('Saldo recargado'); await billetera(''); }
          else { toast('Estamos confirmando el cobro. Se suma solo.'); await billetera(''); }
        } catch (err) { if (/rechaz|no pas/i.test(err.message)) llave = idem(); throw err; }
      });
    };
    C.vista.querySelectorAll('[data-revisar]').forEach((b) => b.onclick = () => correr(b, 'e-recarga', async () => { await api('billetera/confirmar', { body: { paymentIntentId: b.dataset.revisar } }); await billetera(''); }));

    if ($('a-on')) {
      $('a-on').onchange = async () => {
        $('a-campos').hidden = !$('a-on').checked;
        if (!$('a-on').checked && auto(moneda)?.activa) { try { await api('billetera/auto', { method: 'PUT', body: { moneda, activa: false } }); toast('Recarga automática apagada'); billetera(''); } catch (e) { $('e-auto').textContent = e.message; $('a-on').checked = true; } }
      };
      $('a-guardar').onclick = async () => {
        const um = Number($('a-umbral').value.replace(/\D/g, '')), mo = Number($('a-monto').value.replace(/\D/g, ''));
        if ($('a-ok').checked && mo >= um && d.saldos[moneda] < um && !(await C.confirmar('Se cobra ahora', `Su saldo ya está por debajo de ${plata(um, moneda)}: al guardar se cobran ${plata(mo, moneda)} a su tarjeta.`, 'Guardar y cobrar'))) return;
        correr($('a-guardar'), 'e-auto', async () => {
        await api('billetera/auto', { method: 'PUT', body: { moneda, activa: true, autorizo: $('a-ok').checked, umbral: Number($('a-umbral').value.replace(/\D/g, '')), monto: Number($('a-monto').value.replace(/\D/g, '')), tarjeta: $('a-tarjeta').value } });
        toast('Recarga automática guardada'); await billetera('auto');
        });
      };
    }
    const comprar = (b, cuerpo, que) => async () => {
      const precio = +b.dataset.precio;
      if (d.saldos[moneda] < precio) { tab('recargar'); toast(`Le faltan ${plata(precio - d.saldos[moneda], moneda)}. Recargue primero.`); $('r-monto').value = Math.max(d.limites[moneda].min, Math.ceil(precio - d.saldos[moneda])); $('r-monto').oninput(); $('r-monto').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (!(await C.confirmar(que, `Se descuentan ${plata(precio, moneda)} de su saldo.`, 'Comprar'))) return;
      const cosa = [C.yo().id, moneda, JSON.stringify(cuerpo)].join('|');
      const html = b.innerHTML; b.disabled = true;
      try { await api('billetera/comprar', { body: { ...cuerpo, moneda, idem: llaveDe(cosa) } }); soltar(cosa); toast('Listo, comprado'); await billetera('usar'); }
      catch (e) { if (/no alcanza/i.test(e.message)) soltar(cosa); toast(e.message); b.disabled = false; b.innerHTML = html; }
    };
    C.vista.querySelectorAll('[data-chats]').forEach((b) => b.onclick = comprar(b, { tipo: 'chats', chats: +b.dataset.chats }, `Comprar ${miles(+b.dataset.chats)} chats`));
    C.vista.querySelectorAll('[data-comprar]').forEach((b) => b.onclick = comprar(b, { tipo: 'creditos', producto: b.dataset.comprar, creditos: +b.dataset.n }, `Comprar ${b.dataset.n} créditos`));
    const uso = async (cuerpo) => { try { await api('billetera/uso', { method: 'PUT', body: cuerpo }); toast('Guardado'); } catch (e) { $('e-uso').textContent = e.message; } };
    if ($('u-chats')) $('u-chats').onchange = () => uso({ chats_auto: +$('u-chats').value });
    $('u-supply').onchange = () => uso({ supply_auto: $('u-supply').checked });
    if ($('tope-ok')) $('tope-ok').onclick = () => correr($('tope-ok'), 'e-tope', async () => { await api('billetera/uso', { method: 'PUT', body: { moneda, tope: Number($('tope').value.replace(/\D/g, '')) } }); toast('Tope guardado'); });
    const destino = parte === 'chats' ? 's-chats' : parte === 'auto' ? 's-auto' : parte === 'creditos' ? (d.uso?.precios.some((u) => u.clave === dato) ? 's-uso' : 's-creditos') : parte === 'recargar' ? 'r-monto' : null;
    if (destino && $(destino)) setTimeout(() => (C.vista.querySelector(`[data-cred="${dato}"]`) || $(destino)).scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    if (sugerido) rotulo();
  }

  // ================= SUSCRIPCIÓN: los cobros de todo, arriba de «Plan» =================
  async function cobros(repintar) {
    const d = await api('suscripciones').catch(() => null);
    const h = C.vista.querySelector('h1');
    if (!d || !h || !sigue('plan')) return;
    h.textContent = 'Suscripción';
    const s = document.createElement('section'); s.className = 'tarjeta';
    s.innerHTML = `<div class="fila"><h2>Sus cobros</h2><a class="btn sec chico" href="#facturas">Recibos y facturas</a></div>
      ${d.cargos.length ? `<p><span class="grande">${esc(plata(d.al_mes, d.moneda))}</span> <span class="muted">al mes${d.cargos.some((c) => c.meses > 1) ? ' en promedio' : ''}</span></p>
      <div>${d.cargos.map((c) => `<div class="renglon" style="flex-wrap:wrap"><div class="txt"><b>${esc(c.nombre)}</b><span>${c.cancela ? `Cancelado. Sigue hasta el ${esc(fecha(c.hasta))}.` : `${c.estado === 'trialing' ? 'En prueba. Primer cobro' : c.estado === 'past_due' ? 'Cobro pendiente desde' : 'Próximo cobro'} ${esc(fecha(c.proximo))}`}</span></div>
        <span class="monto">${esc(plata(c.monto, c.moneda))}${c.meses > 1 ? `<small style="display:block;font-weight:500;text-align:right">${c.meses === 12 ? 'al año' : 'cada ' + c.meses + ' meses'}</small>` : ''}</span><button class="btn ${c.cancela ? 'sec' : 'peligro'} chico" data-sus="${esc(c.clave)}">${c.cancela ? 'Deshacer' : 'Cancelar'}</button></div>`).join('')}</div>
      <p class="fino">Cobros con fecha en los próximos 30 días: ${esc(plata(d.proximos_30, d.moneda))}.</p>` : '<p class="muted">No tiene cobros activos.</p>'}
      <p class="error" id="e-sus" role="alert"></p>`;
    h.insertAdjacentElement('afterend', s);
    s.querySelectorAll('[data-sus]').forEach((b) => b.onclick = async () => {
      const c = d.cargos.find((x) => x.clave === b.dataset.sus), deshacer = c.cancela;
      const baja = deshacer ? (await C.confirmar(`Conservar ${c.nombre}`, 'Se le vuelve a cobrar en la fecha de siempre.', 'Conservar') ? {} : null)
        : await confirmarBaja(`Cancelar ${c.nombre}`, c.principal ? 'Es su plan principal: también se cancela lo que tiene aparte. Sigue funcionando hasta el fin del período. Si lo que quiere es pagar menos, abajo puede cambiar de plan.' : 'Sigue funcionando hasta el fin del período y no se le cobra de nuevo.', 'Cancelar');
      if (!baja) return;
      correr(b, 'e-sus', async () => { await api(c.principal ? 'cancelar' : 'modulo', { body: c.principal ? { deshacer, ...baja } : { modulo: c.clave, accion: 'quitar', deshacer, ...baja } }); toast('Listo'); await repintar(); });
    });
  }

  // ================= RECIBOS =================
  async function facturas(id) {
    pintar(esqueleto());
    const d = await api('recibos');
    if (!sigue('facturas')) return;
    const TIPOS = [['', 'Todos'], ['suscripcion', 'Suscripción'], ['saldo', 'Saldo'], ['chats', 'Chats'], ['creditos', 'Créditos'], ['supply', 'Supply']];
    const bajar = (r) => descargar(`recibo-innova-labs-${String(r.fecha).slice(0, 10)}.pdf`, reciboPdf(r, d), 'application/pdf');
    pintar(`${prueba(d.modo_prueba)}
      <div class="titulo"><div><h1>Recibos</h1><p class="muted">Cada cobro, numerado y con su PDF. El de cada recarga también le llega al correo.</p></div></div>
      <section class="tarjeta"><div class="fila"><div><h3>Factura electrónica</h3><p class="fino">${d.datos_fiscales ? 'Sus datos fiscales ya están guardados.' : 'Deje sus datos fiscales listos desde ahora.'}</p></div><div class="fila" style="gap:8px"><span class="chip">Muy pronto</span><a class="btn sec chico" href="#ajustes/fiscal">${d.datos_fiscales ? 'Ver datos' : 'Completar datos'}</a></div></div></section>
      ${d.incompleto ? '<p class="aviso-prueba">ONVO no contestó por todos sus cargos: puede faltar algún recibo. Recargue en un momento.</p>' : ''}
      <section class="tarjeta"><div class="fila"><div class="segmento" role="group" aria-label="Tipo">${TIPOS.map((t, i) => `<button data-t="${t[0]}" aria-pressed="${!i}">${t[1]}</button>`).join('')}</div>${d.recibos.length ? '<button class="btn sec chico" id="rc-csv">CSV</button>' : ''}</div><div id="rc"></div></section>`);
    const lista = (t) => {
      const l = d.recibos.filter((r) => !t || r.tipo === t);
      $('rc').innerHTML = l.length ? l.map((r) => `<div class="renglon"><div class="txt"><b>${esc(r.concepto)}</b><span>${r.numero ? esc(r.numero) + ' · ' : ''}${esc(fecha(r.fecha))}${r.estado === 'pendiente' ? ' · pendiente' : ''}</span></div><span class="monto">${esc(plata(r.monto, r.moneda))}</span><button class="btn sec chico" data-r="${esc(r.id)}" aria-label="Descargar PDF de ${esc(r.concepto)}">PDF</button></div>`).join('') : '<p class="muted">Todavía no hay cobros de este tipo.</p>';
      $('rc').querySelectorAll('[data-r]').forEach((b) => b.onclick = () => bajar(d.recibos.find((r) => r.id === b.dataset.r)));
    };
    lista('');
    C.vista.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { C.vista.querySelectorAll('[data-t]').forEach((o) => o.setAttribute('aria-pressed', o === b)); lista(b.dataset.t); });
    if ($('rc-csv')) $('rc-csv').onclick = () => descargar('recibos-innova-labs.csv', csv([['Número', 'Fecha', 'Concepto', 'Monto', 'Moneda', 'Estado'], ...d.recibos.map((r) => [r.numero || '', r.fecha, r.concepto, r.monto, r.moneda, r.estado])]), 'text/csv;charset=utf-8');
    const pedido = id && d.recibos.find((r) => r.id === id);
    if (pedido) { history.replaceState(null, '', location.pathname + location.search + '#facturas'); bajar(pedido); }
  }

  // ================= CONEXIONES =================
  const CON = { conectado: ['ok', 'Conectado'], error: ['mal', 'Caída'], sin_conectar: ['', 'Sin conectar'], pronto: ['', 'Muy pronto'], cotiza: ['', 'Se cotiza'] };
  async function conexiones() {
    pintar(esqueleto());
    const d = await api('conexiones');
    if (!sigue('conexiones')) return;
    const usa = d.conexiones.filter((c) => c.usa), resto = d.conexiones.filter((c) => !c.usa);
    const tarjeta = (c) => `<article class="producto" data-con="${c.clave}"><div class="fila"><h3>${esc(c.nombre)}</h3><span class="chip ${CON[c.estado][0]}">${CON[c.estado][1]}</span></div>
      <p class="fino">${esc(c.para)}</p><p class="muted" style="overflow-wrap:anywhere">${esc(c.detalle)}</p>${c.ultimo ? `<p class="fino">Última vez: ${esc(fecha(c.ultimo, { hour: 'numeric', minute: '2-digit' }))}</p>` : ''}
      ${c.desde_cuando ? `<p class="error">Caída desde el ${esc(fecha(c.desde_cuando, { hour: 'numeric', minute: '2-digit' }))}</p>` : ''}
      <div class="botones">${c.enlace && c.boton ? `<a class="btn ${c.estado === 'error' || (c.usa && c.estado === 'sin_conectar') ? '' : 'sec'} chico" href="${esc(c.enlace)}">${esc(c.boton)}</a>` : ''}${c.probar && esDueno() ? `<button class="btn sec chico" data-probar="${c.clave}">Probar ahora</button>` : ''}</div></article>`;
    pintar(`<div class="titulo"><div><h1>Conexiones</h1><p class="muted">Lo que une Innova Labs con su tienda. Si algo se cae, sale en rojo y le avisamos.</p></div></div>
      ${usa.length ? `<h2>Las que usa</h2><div class="productos">${usa.map(tarjeta).join('')}</div>` : vacio('Todavía no usa ninguna', 'Active un producto y aquí ve lo que hay que conectar.', '<a class="btn" href="#productos">Ver productos</a>')}
      <h2>Otras</h2><div class="productos">${resto.map(tarjeta).join('')}</div>`);
    C.vista.querySelectorAll('[data-probar]').forEach((b) => b.onclick = () => correr(b, null, async () => { const r = await api('conexiones/probar', { body: { clave: b.dataset.probar } }); await conexiones(); toast(r.mensaje); }));
  }

  // ================= AJUSTES =================
  async function ajustes(sub) {
    pintar(esqueleto());
    const [d, cuentas, log] = await Promise.all([api('perfil'), api('equipo/mis-cuentas').catch(() => ({ cuentas: [] })), api('actividad').catch(() => ({ actividad: [] }))]);
    if (!sigue('ajustes')) return;
    const f = d.fiscal;
    const campo = (id, nombre, valor, extra = '') => `<label class="c">${nombre}<input id="${id}" value="${esc(valor)}" ${extra}></label>`;
    pintar(`<div class="titulo"><div><h1>Ajustes</h1><p class="muted">Su tienda, sus datos para facturar y sus avisos.</p></div></div>
      <form class="tarjeta" id="f-perfil" novalidate><h2>Tienda</h2><div class="formulario dos-col">
        ${campo('p-nombre', 'Nombre de la tienda', C.yo().sin_nombre ? '' : d.nombre, 'autocomplete="organization"')}${campo('p-wa', 'WhatsApp de contacto', d.whatsapp || '', 'inputmode="tel" autocomplete="tel"')}
        <label class="c ancho-total">Correo principal<input value="${esc(d.correo)}" readonly><span class="fino">Con este correo entra el dueño. Para que entre otra persona, invítela en <a href="#equipo">Equipo</a>.</span></label></div>
        <h2 id="s-fiscal" style="margin-top:10px">Datos fiscales</h2><p class="fino">Salen en sus recibos y se usarán en la factura electrónica.</p><div class="formulario dos-col">
        <label class="c">Tipo de identificación<select id="p-tipo"><option value="">Sin datos fiscales</option>${d.tipos_id.map((t) => `<option value="${t.clave}" ${f.fe_tipo_id === t.clave ? 'selected' : ''}>${esc(t.nombre)}</option>`).join('')}</select></label>
        ${campo('p-numero', 'Número', f.fe_numero)}${campo('p-razon', 'Nombre o razón social', f.fe_nombre)}${campo('p-fcorreo', 'Correo para facturas', f.fe_correo, 'type="email" inputmode="email"')}
        ${campo('p-pais', 'País, 2 letras', f.fe_pais, 'maxlength="2"')}${campo('p-tel', 'Teléfono', f.telefono, 'inputmode="tel"')}
        <label class="c ancho-total">Dirección<input id="p-dir" value="${esc(f.direccion)}"></label></div>
        <p class="error" id="e-perfil" role="alert"></p><button class="btn" type="submit" style="align-self:flex-start">Guardar</button></form>

      <section class="tarjeta"><h2>Avisos por correo</h2><div>${d.tipos_aviso.map((a) => `<label class="interruptor"><span>${esc(a.nombre)}</span><input type="checkbox" data-aviso="${a.clave}" ${d.notificaciones[a.clave] ? 'checked' : ''}></label>`).join('')}
        <label class="interruptor"><span>Avisos por WhatsApp<br><span class="fino">Muy pronto.</span></span><input type="checkbox" disabled></label></div>
        <div class="formulario dos-col"><label class="c">Avisarme si el saldo en colones baja de<input id="n-crc" inputmode="numeric" value="${d.saldo_bajo.CRC || ''}" placeholder="0 = sin aviso"></label>
        <label class="c">Y si el saldo en dólares baja de<input id="n-usd" inputmode="numeric" value="${d.saldo_bajo.USD || ''}" placeholder="0 = sin aviso"></label></div>
        <p class="error" id="e-avisos" role="alert"></p><button class="btn sec" id="n-guardar" style="align-self:flex-start">Guardar avisos</button></section>

      ${cuentas.cuentas.length > 1 ? `<section class="tarjeta"><h2>Cambiar de cuenta</h2>${cuentas.cuentas.map((c) => `<div class="renglon"><div class="txt"><b>${esc(c.nombre)}</b><span>${c.rol === 'principal' ? 'Principal' : c.rol === 'dueno' ? 'Dueño' : 'Asistente'}</span></div>${c.id === cuentas.actual ? '<span class="chip ok">Está aquí</span>' : `<button class="btn sec chico" data-cuenta="${c.id}">Entrar</button>`}</div>`).join('')}</section>` : ''}

      <form class="tarjeta" id="f-clave" novalidate><h2>Contraseña</h2><div class="formulario dos-col">
        <label class="c">Contraseña actual<input type="password" id="k-actual" autocomplete="current-password"></label>
        <label class="c">Contraseña nueva<input type="password" id="k-nueva" autocomplete="new-password" placeholder="Al menos 10 caracteres"></label></div>
        <p class="error" id="e-clave" role="alert"></p><button class="btn" type="submit" style="align-self:flex-start">Cambiar contraseña</button>
        <h3 style="margin-top:8px;border-top:1px solid var(--line);padding-top:14px">Segundo paso, opcional</h3>
        <label class="interruptor"><span>Pedir además un código al correo cada vez que entro<br><span class="fino">Escriba su contraseña actual y mueva el interruptor.</span></span><input type="checkbox" id="k-paso2" ${C.yo().seguridad?.segundo_paso ? 'checked' : ''}></label></form>

      <section class="tarjeta"><h2>Seguridad</h2><p class="muted">${d.otras_sesiones ? `Su cuenta está abierta en ${d.otras_sesiones} ${d.otras_sesiones === 1 ? 'sesión más' : 'sesiones más'}.` : 'Solo está abierta aquí.'}</p>
        <div class="fila" style="justify-content:flex-start"><button class="btn sec" id="cerrar-otras" ${d.otras_sesiones ? '' : 'disabled'}>Cerrar las demás sesiones</button><button class="btn sec" id="salir-aqui">Salir de aquí</button></div>
        <p class="fino">Cerrar las demás saca también a su equipo: vuelven a entrar con su correo. Para dejar de pagar, cancele en <a href="#plan">Suscripción</a>. Para borrar su WhatsApp y sus conversaciones, vaya a <a href="#whatsapp">WhatsApp</a>.</p></section>

      <section class="tarjeta"><h2>Actividad de la cuenta</h2>${log.actividad.length ? `<div class="tabla">${log.actividad.map((a) => `<div class="renglon"><div class="txt"><b>${esc(a.que)}</b><span>${esc(a.quien)} · ${esc(fecha(a.creado, { hour: 'numeric', minute: '2-digit' }))}</span></div></div>`).join('')}</div>` : '<p class="muted">Aquí queda quién cambió qué.</p>'}</section>`);
    $('f-perfil').onsubmit = (ev) => {
      ev.preventDefault();
      correr(ev.target.querySelector('button[type=submit]'), 'e-perfil', async () => {
        await api('perfil', { method: 'PUT', body: { nombre: $('p-nombre').value, whatsapp: $('p-wa').value, fe_tipo_id: $('p-tipo').value, fe_numero: $('p-numero').value, fe_nombre: $('p-razon').value, fe_correo: $('p-fcorreo').value, fe_pais: $('p-pais').value, telefono: $('p-tel').value, direccion: $('p-dir').value } });
        await C.refrescarYo(); toast('Guardado');
      });
    };
    const avisos = (cuerpo) => api('avisos', { method: 'PUT', body: cuerpo });
    C.vista.querySelectorAll('[data-aviso]').forEach((x) => x.onchange = async () => { try { await avisos({ notificaciones: { [x.dataset.aviso]: x.checked } }); toast('Guardado'); } catch (e) { x.checked = !x.checked; $('e-avisos').textContent = e.message; } });
    $('n-guardar').onclick = () => correr($('n-guardar'), 'e-avisos', async () => { await avisos({ saldo_bajo: { CRC: Number($('n-crc').value.replace(/\D/g, '')), USD: Number($('n-usd').value.replace(/\D/g, '')) } }); toast('Avisos guardados'); });
    C.vista.querySelectorAll('[data-cuenta]').forEach((b) => b.onclick = () => correr(b, 'e-avisos', async () => { const r = await api('equipo/cambiar', { body: { tienda_id: +b.dataset.cuenta } }); C.entrarCon(r.sesion); }));
    $('f-clave').onsubmit = (ev) => {
      ev.preventDefault();
      correr(ev.target.querySelector('button[type=submit]'), 'e-clave', async () => {
        await api('clave/cambiar', { body: { actual: $('k-actual').value, nueva: $('k-nueva').value } });
        $('k-actual').value = ''; $('k-nueva').value = ''; toast('Contraseña cambiada. Las demás sesiones se cerraron.');
      });
    };
    $('k-paso2').onchange = async () => {
      const x = $('k-paso2'); $('e-clave').textContent = '';
      try { await api('clave/segundo-paso', { body: { activo: x.checked, actual: $('k-actual').value } }); await C.refrescarYo(); $('k-actual').value = ''; toast(x.checked ? 'Segundo paso encendido' : 'Segundo paso apagado'); }
      catch (e) { x.checked = !x.checked; $('e-clave').textContent = $('k-actual').value ? e.message : 'Escriba primero su contraseña actual.'; }
    };
    $('cerrar-otras').onclick = () => correr($('cerrar-otras'), 'e-avisos', async () => { await api('sesiones/cerrar', { body: {} }); toast('Listo'); await ajustes(''); });
    $('salir-aqui').onclick = () => C.salir();
    if (sub === 'fiscal') setTimeout(() => $('s-fiscal').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  // ================= EQUIPO =================
  async function equipo(correoSugerido) {
    pintar(esqueleto());
    const d = await api('equipo');
    if (!sigue('equipo')) return;
    const ROL = { dueno: 'Dueño', asistente: 'Asistente' };
    pintar(`<div class="titulo"><div><h1>Equipo</h1><p class="muted">Cada persona entra con su propio correo y su propia contraseña.</p></div></div>
      <section class="tarjeta"><h2>Quién tiene acceso</h2>
        <div class="renglon"><div class="txt"><b>${esc(d.principal.nombre)}</b><span>${esc(d.principal.correo)}</span></div><span class="chip ok">Principal</span></div>
        ${d.miembros.map((m) => `<div class="renglon" style="flex-wrap:wrap" data-miembro="${m.id}"><div class="txt"><b>${esc(m.nombre || m.correo)}</b><span>${esc(m.correo)} · ${m.estado === 'invitado' ? 'invitación pendiente' : 'entró ' + esc(fecha(m.ultima_entrada))}</span></div>
          <select data-rol="${m.id}" aria-label="Rol de ${esc(m.correo)}" style="width:auto">${Object.entries(ROL).map(([k, v]) => `<option value="${k}" ${m.rol === k ? 'selected' : ''}>${v}</option>`).join('')}</select><button class="btn peligro chico" data-sacar="${m.id}">Quitar</button></div>`).join('')}
        <p class="error" id="e-equipo" role="alert"></p></section>
      <form class="tarjeta" id="f-invitar" novalidate><h2>Invitar</h2><div class="formulario dos-col">
        <label class="c">Correo<input id="i-correo" type="email" inputmode="email" value="${esc(correoSugerido || '')}" placeholder="persona@correo.com"></label>
        <label class="c">Nombre, si quiere<input id="i-nombre"></label>
        <label class="c ancho-total">Rol<select id="i-rol"><option value="asistente">Asistente: ve el panel, atiende chats y cuida Mi tienda</option><option value="dueno">Dueño: puede todo, también cobros y equipo</option></select></label></div>
        <p class="error" id="e-invitar" role="alert"></p><button class="btn" type="submit" style="align-self:flex-start">Mandar invitación</button></form>`);
    $('f-invitar').onsubmit = (ev) => {
      ev.preventDefault();
      correr(ev.target.querySelector('button[type=submit]'), 'e-invitar', async () => {
        const r = await api('equipo/invitar', { body: { correo: $('i-correo').value, nombre: $('i-nombre').value, rol: $('i-rol').value } });
        toast(r.correo_enviado ? 'Invitación enviada' : 'Agregado. El correo no salió: pídale que entre con su correo.'); history.replaceState(null, '', location.pathname + location.search + '#equipo'); await equipo('');
      });
    };
    C.vista.querySelectorAll('[data-sacar]').forEach((b) => b.onclick = async () => {
      if (!(await C.confirmar('Quitar el acceso', 'Se le cierra la sesión de inmediato.', 'Quitar'))) return;
      correr(b, 'e-equipo', async () => { await api('equipo/quitar', { body: { id: +b.dataset.sacar } }); await equipo(''); });
    });
    C.vista.querySelectorAll('[data-rol]').forEach((s) => s.onchange = async () => {
      try { await api('equipo/rol', { body: { id: +s.dataset.rol, rol: s.value } }); toast('Rol cambiado. Esa persona tiene que volver a entrar.'); } catch (e) { $('e-equipo').textContent = e.message; }
      equipo('');
    });
  }

  // ================= AYUDA =================
  let charla = [], charlaDe = null;
  function chatLabs(texto) {
    const abrir = () => { if (window.LabsChat?.abrir) { window.LabsChat.abrir(texto); return true; } return false; };
    if (abrir()) return;
    const s = document.createElement('script');
    s.src = LOCAL ? (new URLSearchParams(location.search).get('concierge') || 'http://127.0.0.1:8799') + '/w.js' : '/concierge/w.js';
    s.setAttribute('data-tienda', 'innova-labs'); s.setAttribute('data-globo', 'no');
    s.onerror = () => toast('No cargó el chat. Deje el caso y le respondemos.');
    document.body.appendChild(s);
    let n = 0; const t = setInterval(() => { if (abrir() || ++n > 40) clearInterval(t); }, 200);
  }
  async function ayuda() {
    pintar(esqueleto());
    const d = await api('ayuda');
    if (!sigue('ayuda')) return;
    if (charlaDe !== C.yo().id) { charla = []; charlaDe = C.yo().id; }
    pintar(`<div class="titulo"><div><h1>Ayuda</h1><p class="muted">Pídalo con sus palabras. Si cambia algo, primero le pedimos confirmar.</p></div></div>
      <div class="charla" id="charla" aria-live="polite"></div>
      <div class="sugerencias" id="sug">${d.sugerencias.map((s) => `<button type="button">${esc(s)}</button>`).join('')}</div>
      <p class="fino">¿Prefiere escribirnos? <a href="https://wa.me/50662578178?text=${encodeURIComponent('Soporte Innova Labs: ')}" data-wa="soporte">Soporte por WhatsApp</a>.</p>
      ${d.casos.length ? `<section class="tarjeta"><h2>Sus casos</h2>${d.casos.map((c) => `<div class="renglon"><div class="txt"><b>#${c.id} · ${esc(c.texto)}</b><span>${esc(fecha(c.creado))}${c.respuesta ? ' · ' + esc(c.respuesta) : ''}</span></div><span class="chip ${c.estado === 'cerrado' ? 'ok' : 'aviso'}">${c.estado === 'cerrado' ? 'Respondido' : 'Abierto'}</span></div>`).join('')}</section>` : ''}
      <form class="preguntar" id="f-ayuda"><input id="q" autocomplete="off" placeholder="¿En qué le ayudo?" maxlength="500" aria-label="Su consulta"><button class="btn" type="submit">Enviar</button></form>`);
    const caja = $('charla');
    const burbuja = (quien, texto) => { const m = document.createElement('div'); m.className = 'm ' + quien; m.textContent = texto; caja.appendChild(m); return m; };
    const respuesta = (r, pregunta) => {
      burbuja('ellos', r.texto);
      for (const t of r.tarjetas) {
        const a = document.createElement('div'); a.className = 'accion';
        a.innerHTML = `<div class="txt"><b>${esc(t.titulo)}</b>${t.detalle ? `<span>${esc(t.detalle)}</span>` : ''}</div>${t.enlace ? `<a class="btn sec chico" href="${esc(t.enlace)}">${esc(t.boton)}</a>` : t.accion ? `<button class="btn chico">${esc(t.boton)}</button>` : ''}`;
        const b = a.querySelector('button');
        if (b) {
          const llave = idem();
          b.onclick = async () => {
            const x = t.accion;
            if (!(await C.confirmar(x.confirmar.titulo, x.confirmar.texto, x.confirmar.si))) return;
            b.disabled = true; b.textContent = 'Un momento…';
            try {
              const res = await api(x.ruta, { body: x.idem ? { ...x.cuerpo, idem: llave } : x.cuerpo });
              if (res.pagar) { burbuja('ellos', 'Para esto ocupamos su tarjeta. Lo llevo a escribirla, la captura ONVO.'); location.hash = '#plan/' + (x.cuerpo.modulo || x.cuerpo.plan); return; }
              b.textContent = 'Hecho'; await C.refrescarYo();
              burbuja('ellos', x.ruta === 'catalogo' ? (res.error || res.ultimo_error ? 'No pude leer esa web: ' + (res.error || res.ultimo_error) : `Listo. Leí ${res.productos === 1 ? '1 producto' : `${res.productos ?? 'sus'} productos`}. Revíselos en Mi tienda.`) : 'Listo, quedó hecho.');
            } catch (e) { b.disabled = false; b.textContent = t.boton; burbuja('ellos', e.message); }
          };
        }
        caja.appendChild(a);
      }
      if (!r.resuelto) {
        const f = document.createElement('div'); f.className = 'sugerencias';
        f.innerHTML = '<button type="button" data-ia>Preguntar a Concierge</button><button type="button" data-caso>Dejar el caso a Innova Labs</button>';
        f.querySelector('[data-ia]').onclick = () => chatLabs(pregunta);
        f.querySelector('[data-caso]').onclick = async (ev) => {
          if (!(await C.confirmar('Dejar el caso', `Se registra: «${pregunta}». La respuesta le aparece aquí y en su correo.`, 'Registrar'))) return;
          ev.target.disabled = true;
          try { await api('ayuda/caso', { body: { texto: pregunta } }); charla = []; toast('Caso registrado'); await ayuda(); } catch (e) { ev.target.disabled = false; burbuja('ellos', e.message); }
        };
        caja.appendChild(f);
      }
    };
    burbuja('ellos', 'Hola. Puedo revisar por qué algo no funciona, cambiar su plan, comprar chats, cancelar, conectar y sacar sus recibos.');
    for (const x of charla) { burbuja('yo', x.q); respuesta(x.r, x.q); }
    const preguntar = async (q) => {
      if (!q.trim()) return;
      burbuja('yo', q); const p = burbuja('ellos', 'Revisando…');
      try { const r = await api('ayuda', { body: { texto: q } }); p.remove(); charla = [...charla, { q, r }].slice(-6); respuesta(r, q); }
      catch (e) { p.textContent = e.message; }
      caja.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    $('f-ayuda').onsubmit = (e) => { e.preventDefault(); const q = $('q').value; $('q').value = ''; preguntar(q); };
    $('sug').querySelectorAll('button').forEach((b) => b.onclick = () => preguntar(b.textContent));
  }

  const SECCIONES = { inicio, productos, billetera, facturas, conexiones, ajustes, equipo, ayuda };
  window.CuentaPanel = {
    secciones: Object.keys(SECCIONES),
    ver(ctx, sec, sub) { C = ctx; window.onresize = null; return SECCIONES[sec](sub); },
    cobros(ctx, repintar) { C = ctx; return cobros(repintar); },
  };
})();
