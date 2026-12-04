(function () {
  if (window.top !== window.self) return;
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = LOCAL ? 'http://localhost:8897' : 'https://innova-labs-cobro.innovazone-cr.workers.dev';
  var $ = function (id) { return document.getElementById(id); };
  var token = (/^#t=([\w-]{20,100})$/.exec(location.hash) || [])[1] || '';
  // El enlace no se queda a la vista ni en el historial.
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  function enviar(ruta, cuerpo) {
    return fetch(API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json().catch(function () { return { error: 'El servidor falló. Intente de nuevo.' }; }); }, function () { return { error: 'No hay conexión. Intente de nuevo.', red: true }; });
  }
  function terminado(texto) { $('leyendo').hidden = true; $('f').hidden = true; $('fin').hidden = false; $('razon').textContent = texto; }
  function lista(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  if (!token) { terminado('Abra el enlace desde el correo, o entre a su cuenta con «Olvidé mi contraseña».'); return; }
  enviar('/api/regalo/ver', { token: token }).then(function (d) {
    if (!d.ok) { if (d.entrar) return terminado(d.error); $('leyendo').hidden = true; $('aviso').textContent = d.error; return; }
    $('leyendo').hidden = true; $('f').hidden = false;
    $('titulo').textContent = 'Le regalaron ' + lista(d.productos);
    $('detalle').textContent = d.hasta ? 'Activo hasta el ' + new Date(d.hasta).toLocaleDateString('es-CR', { timeZone: 'America/Costa_Rica', day: 'numeric', month: 'long', year: 'numeric' }) + '.' : 'Activo para siempre.';
    $('usuario').value = d.correo;
  });
  $('ver').addEventListener('click', function () { var c = $('clave'), v = c.type === 'password'; c.type = v ? 'text' : 'password'; this.textContent = v ? 'Ocultar' : 'Mostrar'; this.setAttribute('aria-pressed', v); });
  $('f').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = this.querySelector('.boton'); if (b.disabled) return; b.disabled = true; $('aviso').textContent = '';
    var recordar = $('recordar').checked;
    enviar('/api/regalo/clave', { token: token, clave: $('clave').value, recordar: recordar }).then(function (d) {
      if (!d.sesion) { b.disabled = false; if (d.entrar) return terminado(d.error); $('aviso').textContent = d.error || 'No se pudo guardar.'; return; }
      // La misma llave con que /cuenta recuerda la sesión.
      try { localStorage.setItem('closer_sesion', d.sesion); localStorage.setItem('labs_ya_entro', '1'); } catch (e2) {}
      location.href = '/cuenta/';
    });
  });
})();
