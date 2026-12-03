// Recibe lo que la persona respondió en el asistente de /cuenta (fotos y datos) y lo deja puesto en el formulario.
// No genera nada: el botón de crear lo toca ella. Los datos viajan por IndexedDB de este navegador y se borran al usarlos.
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  if (!q.get('arranque')) return;
  var FOTOS = { studio: 's-fotos', launcher: 'l-fotos', showcase: 'w-fotos', retouch: 'r-foto' };
  var r;
  try { r = indexedDB.open('labs_arranque', 1); } catch (_) { return; }
  r.onupgradeneeded = function () { r.result.createObjectStore('traspaso'); };
  r.onsuccess = function () {
    var db = r.result, t = db.transaction('traspaso', 'readwrite'), caja = t.objectStore('traspaso'), pide = caja.get('estudio');
    pide.onsuccess = function () {
      var d = pide.result;
      if (!d || d.p !== q.get('p') || Date.now() - d.creado > 30 * 60000) return;
      caja.delete('estudio');
      Object.keys(d.campos || {}).forEach(function (id) { var x = document.getElementById(id); if (x && d.campos[id]) { x.value = d.campos[id]; x.dispatchEvent(new Event('input', { bubbles: true })); } });
      if (d.marcas) [].forEach.call(document.querySelectorAll('#r-arr input'), function (i) { i.checked = d.marcas.indexOf(i.value) >= 0; });
      var entrada = document.getElementById(FOTOS[d.p]);
      if (entrada && d.fotos && d.fotos.length) {
        try { var dt = new DataTransfer(); d.fotos.forEach(function (f) { dt.items.add(f); }); entrada.files = dt.files; entrada.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
      }
    };
    t.oncomplete = function () { db.close(); };
  };
})();
