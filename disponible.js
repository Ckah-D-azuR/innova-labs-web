/* Qué se puede vender hoy (2-dic). Doorstep, Bridge, Board y Dispatch nacen «muy pronto» y solo se abren cuando su Worker
   confirma que funcionan. Sin respuesta, se quedan cerrados: nunca se promete ni se vende lo que no está.
   - [data-si="clave"] se ve solo si está disponible; [data-no="clave"] solo si no.
   - En /suscribirse/?modulo=board|dispatch no se muestra el formulario mientras no esté.
   - En /cuenta manda lo que dice el cobro (pronto y sin_cobro). Une las dos versiones de las ramas nivel-iz-pagos y nivel-iz-control. */
(function () {
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var q = new URLSearchParams(location.search);
  var PAGOS = LOCAL ? (q.get('pagos') || 'http://localhost:8882') : 'https://innova-labs-pagos.innovazone-cr.workers.dev';
  var CONTROL = LOCAL ? (q.get('control') || 'http://127.0.0.1:8891') : 'https://innova-labs-control.innovazone-cr.workers.dev';
  var NOMBRE = { board: 'Board', dispatch: 'Dispatch' };
  function leer(u) { return fetch(u).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  var listo = Promise.all([leer(PAGOS + '/disponibles'), leer(CONTROL + '/api/control/disponible')]).then(function (v) { return Object.assign({}, v[0], v[1]); });
  function ver(sel, si) { [].forEach.call(document.querySelectorAll(sel), function (e) { e.hidden = !si; }); }
  // /productos/: Board y Dispatch nacen «muy pronto» en datos.js y se prenden solos cuando de verdad funcionan.
  function catalogo() {
    if (!window.LABS_PRODUCTOS) return;
    listo.then(function (d) {
      var cambio = false;
      window.LABS_PRODUCTOS.forEach(function (p) { if (NOMBRE[p.id] && d[p.id] === true) { p.pronto = false; delete p.wa; cambio = true; } });
      if (cambio) document.dispatchEvent(new Event('labs:disponibles'));
    });
  }
  function pagina() {
    catalogo();
    listo.then(function (d) {
      Object.keys(d).forEach(function (k) { if (d[k] === true) { ver('[data-si="' + k + '"]', true); ver('[data-no="' + k + '"]', false); } });
    });
    var m = q.get('modulo'), f = document.getElementById('form');
    if (!/^\/suscribirse/.test(location.pathname) || !NOMBRE[m] || !f) return;
    f.style.display = 'none';
    var a = document.createElement('div'); a.setAttribute('role', 'status'); a.style.marginTop = '22px'; a.textContent = 'Revisando…';
    f.parentNode.insertBefore(a, f);
    listo.then(function (d) {
      if (d[m]) { a.remove(); f.style.display = ''; return; }
      a.innerHTML = '<p><b>' + NOMBRE[m] + ' está en preparación.</b></p><p>Todavía no se vende y no se le cobra nada.</p><p><a class="btn" style="display:block;text-align:center;text-decoration:none" href="https://wa.me/50662578178?text=' + encodeURIComponent('Hola, quiero que me avisen cuando esté ' + NOMBRE[m] + ' de Innova Labs') + '" target="_blank" rel="noopener">Avíseme por WhatsApp</a></p>';
    });
  }
  window.LabsDisponible = {
    listo: listo,
    puede: function (p) { return listo.then(function (d) { return !NOMBRE[p] || !!d[p]; }); },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pagina); else pagina();
})();
