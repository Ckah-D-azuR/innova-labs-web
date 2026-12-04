/* Innova Labs · pagar por 1, 3, 6 o 12 meses (Kevin 3-dic: que se vea cuánto descuento en porcentaje y cuánta plata se ahorra).
   Los precios y el ahorro los manda el cobro en /api/precios: si todavía no hay precios por varios meses, aquí no se pinta nada.
   Lo cargan /menu.js (páginas de precios), /suscribirse y /cuenta. */
(function () {
  'use strict';
  if (window.Ventas) return;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var q = new URLSearchParams(location.search);
  var API = local ? (q.get('api') || 'http://localhost:8787') : 'https://innova-labs-cobro.innovazone-cr.workers.dev';
  var EN = /^en/i.test(document.documentElement.lang || '');

  var css = '.vm-seg button span{letter-spacing:-.01em}@media(max-width:400px){.vm-seg button{font-size:.82rem}}.vm{display:flex;flex-direction:column;gap:12px;font-family:Inter,system-ui,-apple-system,sans-serif;text-align:left}' +
    '.vm-seg{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:4px;padding:4px;border-radius:16px;background:rgba(127,150,170,.16)}' +
    '.vm-seg button{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;border-radius:12px;padding:9px 4px;min-height:52px;display:flex;flex-direction:column;justify-content:center;gap:2px;font-weight:600;font-size:.9rem;line-height:1.15;white-space:nowrap}' +
    '.vm-seg button small{font-size:.72rem;font-weight:700;color:#1F9D55}' +
    '.vm-seg button[aria-checked="true"]{background:#fff;color:#0F2233;box-shadow:0 2px 10px rgba(0,0,0,.14)}' +
    '.vm-seg button[aria-checked="true"] small{color:#15803D}' +
    '.vm-seg button:focus-visible{outline:2px solid #2196D0;outline-offset:2px}' +
    '.vm-ahorro{border-radius:14px;padding:12px 14px;background:rgba(31,157,85,.12);border:1px solid rgba(31,157,85,.35);font-size:.95rem;line-height:1.45;margin:0}' +
    '.vm-ahorro b{font-size:1.02rem}' +
    '.vm-sec{max-width:760px;margin:28px auto 0;padding:22px;border-radius:24px;background:#0B1A27;color:#EAF3F9;border:1px solid rgba(255,255,255,.1)}' +
    '.vm-sec h3{margin:0;font-family:"Space Grotesk",system-ui,sans-serif;font-size:1.5rem;letter-spacing:-.02em;color:#fff;text-align:center}' +
    '.vm-sec .vm-seg button{color:#EAF3F9}.vm-sec .vm-seg button[aria-checked="true"]{color:#0F2233}' +
    '.vm-sec .vm-seg button small{color:#4ADE80}.vm-sec .vm-seg button[aria-checked="true"] small{color:#15803D}' +
    '.vm-plan{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;padding:16px 0;border-top:1px solid rgba(255,255,255,.1)}' +
    '.vm-plan:first-of-type{border-top:0}.vm-plan .vm-t{flex:1 1 240px;display:flex;flex-direction:column;gap:3px}' +
    '.vm-plan .vm-n{font-weight:600;color:#9FC0D6;font-size:.9rem}.vm-plan .vm-p{font-family:"Space Grotesk",system-ui,sans-serif;font-size:1.7rem;font-weight:700;color:#fff;font-variant-numeric:tabular-nums}' +
    '.vm-plan .vm-p small{font-size:.9rem;font-weight:500;color:#9FC0D6}.vm-plan .vm-e{color:#4ADE80;font-weight:600;font-size:.92rem}.vm-plan .vm-d{color:#9FC0D6;font-size:.85rem}' +
    '.vm-plan a{flex:0 0 auto;background:#0EA5E9;color:#fff!important;text-decoration:none;font-weight:700;border-radius:999px;padding:13px 22px}' +
    '.vm-pie{margin:12px 0 0;text-align:center;color:#9FC0D6;font-size:.82rem}' +
    '@media(max-width:520px){.vm-sec{margin:24px 12px 0;padding:18px 14px}.vm-plan a{flex:1 1 100%;text-align:center}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  function plata(n, moneda) {
    var p = Number(n).toFixed(2).split('.');
    return (moneda === 'CRC' ? '₡' : 'US$') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.') + (p[1] === '00' ? '' : (EN ? '.' : ',') + p[1]);
  }
  var cargando = null;
  function cargar() {
    if (!cargando) {
      cargando = fetch(API + '/api/precios').then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d && d.planes && Object.keys(d.planes).length ? d : null; }).catch(function () { return null; });
    }
    return cargando;
  }
  function lista(cat, clave, moneda) { return (cat && cat.planes[clave] && cat.planes[clave][moneda]) || null; }
  function opcion(cat, clave, moneda, meses) { var l = lista(cat, clave, moneda); return l ? l.filter(function (o) { return o.meses === meses; })[0] || null : null; }
  function cada(meses) { return meses === 12 ? (EN ? 'a year' : 'al año') : meses > 1 ? (EN ? 'every ' + meses + ' months' : 'cada ' + meses + ' meses') : (EN ? 'a month' : 'al mes'); }
  /* «Ahorra 20 %: ₡30.960 menos al año · US$69,60 en dólares» */
  function ahorro(cat, clave, moneda, meses) {
    var o = opcion(cat, clave, moneda, meses); if (!o || meses === 1) return '';
    var otra = moneda === 'CRC' ? 'USD' : 'CRC', x = opcion(cat, clave, otra, meses);
    var t = (EN ? 'Save ' : 'Ahorra ') + o.pct + ' %: ' + plata(o.ahorro_anual, moneda) + (EN ? ' less a year' : ' menos al año');
    if (meses < 12) t += ' · ' + plata(o.ahorro, moneda) + (EN ? ' on each payment' : ' en cada pago');
    if (x) t += ' · ' + plata(x.ahorro_anual, otra) + (otra === 'USD' ? (EN ? ' in dollars' : ' en dólares') : (EN ? ' in colones' : ' en colones'));
    return t;
  }
  var NOMBRE = { 1: EN ? 'Monthly' : '1 mes', 3: EN ? '3 months' : '3 meses', 6: EN ? '6 months' : '6 meses', 12: EN ? '12 months' : '12 meses' };
  /* Botones 1 · 3 · 6 · 12 con el porcentaje de cada uno. */
  function selector(cat, valor, alCambiar, claves) {
    var hay = [1, 3, 6, 12].filter(function (m) { return m === 1 || (claves || Object.keys(cat.planes)).some(function (k) { return opcion(cat, k, 'USD', m); }); });
    var d = document.createElement('div'); d.className = 'vm-seg'; d.style.setProperty('--n', hay.length);
    d.setAttribute('role', 'radiogroup'); d.setAttribute('aria-label', EN ? 'Billing period' : 'Cada cuánto quiere pagar');
    hay.forEach(function (m) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.meses = m;
      b.setAttribute('aria-checked', String(m === valor));
      b.innerHTML = '<span>' + NOMBRE[m] + '</span><small>' + (m === 1 ? '&nbsp;' : '−' + cat.descuentos[m] + ' %') + '</small>';
      b.onclick = function () { [].forEach.call(d.children, function (x) { x.setAttribute('aria-checked', String(x === b)); }); alCambiar(m); };
      d.appendChild(b);
    });
    return d;
  }

  var monedaGuardada = null;
  function monedaDePagina() {
    var m = String(q.get('moneda') || '').toUpperCase();
    if (m === 'CRC' || m === 'USD') return m;
    if (!monedaGuardada) { var p = document.querySelector('#precios .plans .plan.star .price'); if (p) return /₡/.test(p.textContent) ? 'CRC' : 'USD'; }
    var zona = ''; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) {}
    return monedaGuardada || (zona === 'America/Costa_Rica' && !EN ? 'CRC' : 'USD');
  }

  /* ---------- páginas de precios: un bloque al final de la sección de precios ---------- */
  var NOMBRES = { inicio: 'Closer · Inicio', crecer: 'Closer · Crecer', concierge: 'Concierge', conciliador: 'Conciliador', paylink: 'Paylink', doorstep: 'Doorstep', bridge: 'Bridge', margin: 'Margin', board: 'Board', dispatch: 'Dispatch', mayoreo: 'Supply', sync: 'Sync' };
  function clavesDeRuta() {
    var r = location.pathname.replace(/index\.html$/, '').replace(/^\/|\/$/g, '');
    if (r === 'closer' || /^para\//.test(r)) return ['inicio', 'crecer'];
    if (r === '' || r === 'productos') return ['inicio', 'concierge'];
    if (r === 'supply') return ['mayoreo'];
    return NOMBRES[r] ? [r] : [];
  }
  function enPrecios() {
    if (/^\/(suscribirse|cuenta|dueno|legal|privacidad)/.test(location.pathname)) return;
    var claves = clavesDeRuta(); if (!claves.length) return;
    var sec = document.getElementById('precios') || document.getElementById('precio');
    if (!sec) return;
    cargar().then(function (cat) {
      if (!cat || document.getElementById('vm-precios')) return;
      claves = claves.filter(function (k) { return lista(cat, k, 'USD'); }); if (!claves.length) return;
      var caja = document.createElement('div'); caja.className = 'vm vm-sec'; caja.id = 'vm-precios';
      var h = document.createElement('h3'); h.textContent = EN ? 'Pay for more months and save' : 'Pague más meses y ahorre'; caja.appendChild(h);
      var meses = 12, cuerpo = document.createElement('div');
      function pintar() {
        var mon = monedaDePagina();
        cuerpo.innerHTML = claves.map(function (k) {
          var o = opcion(cat, k, mon, meses); if (!o) return '';
          var href = '/suscribirse/?' + (k === 'inicio' || k === 'crecer' ? 'plan=' : 'modulo=') + k + '&moneda=' + mon + '&meses=' + meses;
          return '<div class="vm-plan"><div class="vm-t"><span class="vm-n">' + NOMBRES[k] + (k === 'inicio' && claves.length > 1 ? (EN ? ' · recommended' : ' · recomendado') : '') + '</span>' +
            '<span class="vm-p">' + plata(o.total, mon) + ' <small>' + cada(meses) + '</small></span>' +
            (meses > 1 ? '<span class="vm-e">' + ahorro(cat, k, mon, meses) + '</span><span class="vm-d">' + (EN ? 'Works out to ' : 'Le sale en ') + plata(o.por_mes, mon) + (EN ? ' a month, paid in one charge' : ' al mes, en un solo cobro') + '</span>' : '<span class="vm-d">' + (EN ? 'Month to month' : 'Mes a mes, sin descuento') + '</span>') +
            '</div><a href="' + href + '">' + (EN ? 'Try 14 days free' : 'Probar 14 días gratis') + '</a></div>';
        }).join('');
      }
      caja.appendChild(selector(cat, meses, function (m) { meses = m; pintar(); }, claves));
      caja.appendChild(cuerpo);
      var mon = document.createElement('p'); mon.className = 'vm-pie';
      var b = document.createElement('button'); b.type = 'button';
      b.style.cssText = 'all:unset;cursor:pointer;text-decoration:underline';
      function rotulo() { b.textContent = monedaDePagina() === 'CRC' ? (EN ? 'See in US dollars' : 'Ver en dólares') : (EN ? 'See in colones' : 'Ver en colones'); }
      b.onclick = function () { monedaGuardada = monedaDePagina() === 'CRC' ? 'USD' : 'CRC'; q.delete('moneda'); pintar(); rotulo(); };
      mon.textContent = (EN ? 'Nothing is charged today. Card required. Cancel before the trial ends and pay nothing. If you pay several months, changing plans opens one month before they end. ' : 'Hoy no se cobra nada. Pide tarjeta. Si cancela antes de que termine la prueba, no paga. Con varios meses pagados, el cambio de plan se habilita un mes antes de que venzan. ');
      mon.appendChild(b); caja.appendChild(mon);
      pintar(); rotulo();
      var grilla = sec.querySelector('.plans'); if (grilla) grilla.parentNode.insertBefore(caja, grilla.nextSibling); else sec.appendChild(caja);
      var precio = sec.querySelector('.plans .plan.star .price');
      if (precio && window.MutationObserver) new MutationObserver(function () { monedaGuardada = null; pintar(); rotulo(); }).observe(precio, { childList: true, subtree: true, characterData: true });
    });
  }

  window.Ventas = { cargar: cargar, lista: lista, opcion: opcion, ahorro: ahorro, selector: selector, plata: plata, cada: cada };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enPrecios); else enPrecios();
})();
