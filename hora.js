/* Innova Labs · pone el costo por hora junto a cada precio mensual (precio del mes ÷ 730 horas, Kevin 3-dic).
   Se calcula del precio que se ve en pantalla: si el precio o la moneda cambian, la hora cambia sola. Lo carga /menu.js. */
(function () {
  'use strict';
  var HORAS = 730;
  var EN = /^en/i.test(document.documentElement.lang || '');
  function limpio(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    [].forEach.call(c.querySelectorAll('.porhora'), function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function esMensual(t) { return /(al|por) mes|\/ ?mes\b|a month|\/ ?mo\b/i.test(t); }
  function porHora(texto) {
    var re = /(US\$|₡)\s?(\d+(?:[.  ]\d{3})*)/g, m, r = [];
    while ((m = re.exec(texto))) {
      var mes = Number(m[2].replace(/\D/g, ''));
      if (!mes) continue;
      var usd = m[1] === 'US$';
      var h = (mes / HORAS).toFixed(usd ? 3 : 1);
      r.push(m[1] + (EN ? h : h.replace('.', ',')) + (EN ? '/hour' : '/hora'));
    }
    return r.join(' · ');
  }
  // Deja una sola línea «porhora» en el lugar pedido; si ya dice lo mismo no toca nada (así el observador no se cicla).
  function poner(ancla, donde, texto, clase) {
    var n = donde === 'dentro' ? ancla.querySelector(':scope > .porhora') : ancla.nextElementSibling;
    if (n && !n.classList.contains('porhora')) n = null;
    if (!texto) { if (n) n.remove(); return; }
    if (!n) {
      n = document.createElement('em');
      n.className = 'porhora' + (clase ? ' ' + clase : '');
      if (donde === 'dentro') ancla.appendChild(n); else ancla.parentNode.insertBefore(n, ancla.nextSibling);
    }
    if (n.textContent !== texto) n.textContent = texto;
  }
  var NOTA = EN ? '\nBilled monthly' : '\nSe cobra por mes';
  function cada(sel, fn) { [].forEach.call(document.querySelectorAll(sel), fn); }
  function pintar() {
    // Portada de cada producto: ₡ y US$ grandes con «al mes».
    cada('.hero .precio', function (el) {
      var t = limpio(el); if (!esMensual(t)) return poner(el, 'dentro', '');
      var h = porHora([].map.call(el.querySelectorAll(':scope > b, :scope > span:not(.porhora)'), limpio).join(' '));
      if (h && /por usuario/i.test(t)) h += ' por usuario';
      poner(el, 'dentro', h && h + NOTA, 'grande');
    });
    // Bloque «Un precio, sin letra chica».
    cada('#precio .plan .u', function (u) {
      var t = limpio(u); if (!esMensual(t)) return poner(u, 'despues', '');
      var p = u.parentNode.querySelector('.p');
      var h = porHora(limpio(p) + ' ' + t);
      if (h && /por usuario/i.test(t)) h += ' por usuario';
      poner(u, 'despues', h && h + NOTA);
    });
    // Planes, funciones sueltas y combo de Closer y sus landings.
    cada('.plans .price, .sueltos .suelto .sp, .combo .kprice, .planes .plan .p', function (el) {
      var t = limpio(el); if (!esMensual(t)) return poner(el, 'despues', '');
      var h = porHora(t);
      if (h && /por usuario/i.test(t)) h += ' por usuario';
      poner(el, 'despues', h);
    });
    cada('#amtB', function () {
      var per = document.getElementById('perB'); if (!per) return;
      var t = limpio(per);
      poner(per, 'despues', esMensual(t) ? porHora(limpio(document.getElementById('amtB'))) : '');
    });
    // Tarjetas de producto (portada y /productos/).
    cada('.lp-precio', function (el) {
      var t = limpio(el); if (!esMensual(t)) return poner(el, 'dentro', '');
      var h = porHora([].map.call(el.querySelectorAll(':scope > b, :scope > .u'), limpio).join(' '));
      if (h && /por usuario/i.test(t)) h += ' por usuario';
      poner(el, 'dentro', h);
    });
    cada('.lp-plan > span:not(.porhora), .funs li b', function (el) { poner(el, 'despues', porHora(limpio(el))); });
    cada('#lista a .p', function (el) {
      var t = limpio(el); if (!esMensual(t)) return;
      var h = porHora(t);
      if (h && /por usuario/i.test(t)) h += ' por usuario';
      poner(el, 'dentro', h);
    });
    // Compra de Kommo: los tres planes.
    cada('.calc .planes label > span:not(.porhora)', function (el) {
      var t = limpio(el); if (!/(US\$|₡)/.test(t) || !esMensual(t)) return;
      poner(el, 'despues', porHora(t) + ' por usuario');
    });
    cada('#r-plan', function (el) { var t = limpio(el); poner(el, 'despues', esMensual(t) ? porHora(t) : ''); });
    // Una sola aclaración bajo cada lista de planes o de productos.
    cada('.plans, #lista, .cat-home', function (el) {
      poner(el, 'despues', el.querySelector('.porhora') ? (EN ? 'Billed monthly. Hourly cost is the monthly price ÷ 730 hours.' : 'Se cobra por mes. El costo por hora es el precio del mes entre 730 horas.') : '', 'nota');
    });
    // Cuenta: planes y productos con «/mes».
    cada('.tarjeta .precio', function (el) {
      var t = limpio(el); if (!esMensual(t)) return poner(el, 'despues', '');
      poner(el, 'despues', porHora(t));
    });
  }
  var css = document.createElement('style');
  css.textContent = '.porhora{display:block;max-width:none;text-wrap:wrap;font-style:normal;white-space:pre-line;color:inherit;flex-basis:100%;width:100%;margin:2px 0 0;font:500 .82rem/1.35 inherit;font-family:inherit;font-weight:500;letter-spacing:0;text-transform:none;opacity:.78;font-variant-numeric:tabular-nums}' +
    '.porhora.nota{text-align:center;margin:14px 0 0;grid-column:1/-1;font-size:.8rem}.hero .precio{flex-wrap:wrap}.porhora.grande{font-size:.9rem;margin:2px 0 0}.lp-plan .porhora,.funs li .porhora,#lista .porhora,.calc .porhora{font-size:.74rem}#lista .p .porhora{white-space:nowrap}';
  document.head.appendChild(css);
  var pendiente = false;
  function pronto() { if (pendiente) return; pendiente = true; setTimeout(function () { pendiente = false; pintar(); }, 30); }
  function arrancar() { pintar(); new MutationObserver(pronto).observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
