/* Innova Labs · pinta las tarjetas de producto desde /productos/datos.js. Lo usan /productos/ y la portada.
   <div data-lp-grupo="cobrar"></div> → todas las del grupo. <div data-lp-ids="closer,concierge"></div> → esas, en ese orden. */
(function () {
  'use strict';
  var P = window.LABS_PRODUCTOS || [];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function waUrl(t) { return window.LabsWA && window.LabsWA.url ? window.LabsWA.url(t) : 'https://wa.me/50662578178?text=' + encodeURIComponent(t); }
  function tarjeta(p) {
    var precio = p.desdeUsd
      ? '<b>Desde ' + esc(p.usd) + '</b><span class="per">' + esc(p.per) + '</span>'
      : '<b>' + esc(p.crc) + '</b><span class="u">' + esc(p.usd) + '</span><span class="per">' + esc(p.per) + (p.desde ? ' · ' + esc(p.desde) : '') + '</span>';
    var bts = [];
    if (p.pronto) bts.push('<a class="w" href="' + waUrl(p.wa) + '" data-wa="' + esc(p.wa) + '" target="_blank" rel="noopener">Avisarme por WhatsApp</a>');
    else if (p.wa) bts.push('<a class="w" href="' + waUrl(p.wa) + '" data-wa="' + esc(p.wa) + '" target="_blank" rel="noopener">' + esc(p.activarTxt || 'Escribirnos') + '</a>');
    else bts.push('<a class="a" href="' + esc(p.activar) + '">' + esc(p.activarTxt || 'Activar') + '</a>');
    if (p.ver && p.ver !== p.activar) bts.push('<a class="v" href="' + esc(p.ver) + '">Cómo funciona</a>');
    var planes = p.planes ? '<div class="lp-planes">' + p.planes.map(function (x) { return '<div class="lp-plan"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span><small>' + esc(x[2]) + '</small></div>'; }).join('') + '</div>' : '';
    var tag = p.estrella ? '<span class="lp-tag s">⭐ El más pedido</span>' : p.pronto ? '<span class="lp-tag">Muy pronto</span>' : '';
    return '<article class="lp-card' + (p.estrella ? ' estrella' : '') + '" id="p-' + esc(p.id) + '">' + tag +
      '<div class="lp-top"><div class="lp-ico" aria-hidden="true">' + p.ico + '</div><div class="lp-n">' + esc(p.nombre) + '<small>' + esc(p.marca || 'by Innova Labs') + '</small></div></div>' +
      '<p class="lp-que">' + esc(p.que) + '</p>' + (p.gratis ? '<p class="lp-gratis" style="margin:0 0 10px;font-weight:700;color:var(--acc,#0EA5E9)">' + esc(p.gratis) + '</p>' : '') + planes +
      '<div class="lp-precio">' + precio + '</div><div class="lp-bt">' + bts.join('') + '</div></article>';
  }
  function pintar(raiz) {
    (raiz || document).querySelectorAll('[data-lp-grupo],[data-lp-ids]').forEach(function (el) {
      var lista = el.hasAttribute('data-lp-ids')
        ? el.getAttribute('data-lp-ids').split(',').map(function (id) { return P.filter(function (p) { return p.id === id.trim(); })[0]; }).filter(Boolean)
        : P.filter(function (p) { return p.g === el.getAttribute('data-lp-grupo'); });
      el.classList.add('lp-grid');
      el.innerHTML = lista.map(tarjeta).join('');
    });
  }
  window.LabsTarjetas = { pintar: pintar, tarjeta: tarjeta };
  // Doorstep y Bridge nacen en «Muy pronto» y se abren solos cuando pagos confirma que Shopify ya funciona (/disponibles).
  if (P.some(function (p) { return p.requiere === 'shopify'; })) {
    fetch((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? (new URLSearchParams(location.search).get('pagos') || 'http://localhost:8882') : 'https://innova-labs-pagos.innovazone-cr.workers.dev') + '/disponibles').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.shopify !== true) return;
      P.forEach(function (p) { if (p.requiere === 'shopify') { p.pronto = false; delete p.wa; } });
      pintar();
      ['doorstep', 'bridge'].forEach(function (k) { [].forEach.call(document.querySelectorAll('.g-prods a[href="/' + k + '/"] small'), function (e) { e.textContent = 'US$5 al mes'; }); });
      document.dispatchEvent(new Event('labs:disponibles'));
    }).catch(function () {});
  }
  // Sync y la compra de Kommo se abren solos cuando el cobro dice que ya vende (/api/conexiones).
  if (P.some(function (p) { return p.requiere === 'sync' || p.requiere === 'kommo'; })) {
    fetch((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:' + (new URLSearchParams(location.search).get('api') || '8787') : 'https://innova-labs-cobro.innovazone-cr.workers.dev') + '/api/conexiones').then(function (r) { return r.json(); }).then(function (d) {
      var ids = [];
      if (d.venta_sync === true) ids.push('sync');
      if (d.venta_kommo === true) ids.push('kommo');
      if (!ids.length) return;
      P.forEach(function (p) {
        if (ids.indexOf(p.requiere) < 0) return;
        p.pronto = false; delete p.wa;
        if (p.id === 'sync') p.per = 'al mes · 14 días gratis';
        if (p.id === 'kommo') p.activarTxt = 'Elegir plan';
      });
      pintar();
      document.dispatchEvent(new Event('labs:disponibles'));
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { pintar(); }); else pintar();
})();
