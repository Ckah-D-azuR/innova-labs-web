/* Qué vende hoy el cobro de Sync y Kommo (/api/conexiones). [data-si="clave"] se ve solo si es verdad; sin respuesta, queda cerrado. */
(function () {
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = LOCAL ? 'http://localhost:' + (new URLSearchParams(location.search).get('api') || '8787') : 'https://innova-labs-cobro.innovazone-cr.workers.dev';
  var listo = fetch(API + '/api/conexiones').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  listo.then(function (d) { [].forEach.call(document.querySelectorAll('[data-si]'), function (e) { if (d[e.getAttribute('data-si')] === true) e.hidden = false; }); });
  window.LabsAbiertos = { listo: listo };
})();
