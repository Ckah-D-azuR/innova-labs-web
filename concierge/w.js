/* Concierge, by Innova Labs · chat con IA para su tienda · https://labs.innovazone.shop/concierge/ */
(function () {
  'use strict';
  var s = document.currentScript || document.querySelector('script[data-tienda][src*="/w.js"]');
  if (!s) return;
  // data-contenedor="#id": el chat va dentro de ese elemento, siempre abierto, sin burbuja (una página de contacto o una demo).
  var sel = s.getAttribute('data-contenedor');
  var caja = sel ? document.querySelector(sel) : null;
  if (!caja && window.Concierge && window.Concierge.__listo) return;
  var tienda = s.getAttribute('data-tienda') || '';
  // El script se sirve desde labs.innovazone.shop/concierge/w.js (GitHub Pages, Kevin 1-dic: todo bajo labs.innovazone.shop);
  // la API es el Worker. Servido desde el Worker mismo (local o workers.dev), la API es su propio origen.
  var src = new URL(s.src, location.href);
  var api = s.getAttribute('data-api') || (/(^|\.)innovazone\.shop$/.test(src.hostname) ? 'https://innova-labs-concierge.innovazone-cr.workers.dev' : src.origin);
  var izq = s.getAttribute('data-posicion') === 'izquierda';
  var sug = (s.getAttribute('data-sugerencias') || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4);
  var LS = 'concierge:' + tienda + (caja ? ':' + sel : '');
  var st = { sid: '', msgs: [], visto: false, botones: [], pago: null, ubic: false };
  try { var g = JSON.parse(localStorage.getItem(LS) || 'null'); if (g && g.sid) st = g; } catch (e) {}
  if (!st.sid) { var a = new Uint8Array(12); crypto.getRandomValues(a); st.sid = Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  function guardar() { try { localStorage.setItem(LS, JSON.stringify({ sid: st.sid, msgs: st.msgs.slice(-40), visto: st.visto, botones: st.botones || [], pago: st.pago || null, ubic: !!st.ubic })); } catch (e) {} }

  var cfg = { nombre: '', persona: 'Asistente', color: s.getAttribute('data-color') || '#2196D0', saludo: '' };
  var host = document.createElement('div');
  host.setAttribute('data-concierge', '');
  var root = host.attachShadow({ mode: 'open' });

  function texto(c) { var m = /^#?([0-9a-f]{6})$/i.exec(c); if (!m) return '#fff'; var n = parseInt(m[1], 16); var l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.62 ? '#0B1B26' : '#fff'; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(t) {
    return esc(t)
      .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
      .replace(/\n[ \t]*\n+/g, '<i class="sp"></i>')
      .replace(/\n/g, '<br>');
  }

  // Solo enlaces https en tarjetas y botones: nada que venga del catálogo se ejecuta.
  function url(u) { return /^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : ''; }
  function enlace(u, texto, clase) { return url(u) ? '<a class="' + clase + '" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(texto) + '</a>' : ''; }
  // La tarjeta del producto, como en WhatsApp: foto, nombre, precio en negrita, ver y comprar.
  function tarjetas(lista) {
    var f = document.createElement('div'); f.className = 'cs' + (lista.length > 1 ? ' var' : '');
    lista.slice(0, 3).forEach(function (c) {
      var d = document.createElement('div'); d.className = 'c';
      d.innerHTML = (url(c.imagen) ? '<img alt="' + esc(c.titulo) + '" src="' + esc(c.imagen) + '" loading="lazy">' : '') +
        '<div class="ci"><span>' + esc(c.titulo) + '</span><b>' + esc(c.precioTxt) + '</b><div class="ca">' + enlace(c.url, '🔗 Ver producto', 'cv') + enlace(c.comprar, '💳 Comprar', 'cp') + '</div></div>';
      var img = d.querySelector('img'); if (img) { img.onerror = function () { img.remove(); }; img.onload = function () { B.scrollTop = B.scrollHeight; }; }
      f.appendChild(d);
    });
    B.appendChild(f); B.scrollTop = B.scrollHeight;
  }

  root.innerHTML =
    '<style>' +
    ':host{all:initial}*{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.l{position:fixed;bottom:20px;' + (izq ? 'left' : 'right') + ':20px;z-index:2147483000;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:var(--c);color:var(--t);box-shadow:0 10px 30px -6px rgba(0,0,0,.35);display:grid;place-items:center;transition:transform .2s}' +
    '.l:hover{transform:scale(1.06)}.l svg{width:28px;height:28px}.l i{position:absolute;top:4px;right:4px;width:12px;height:12px;border-radius:50%;background:#22C55E;border:2px solid #fff}' +
    '.g{position:fixed;bottom:92px;' + (izq ? 'left' : 'right') + ':20px;z-index:2147483000;max-width:260px;background:#fff;color:#0B1B26;border-radius:16px 16px 4px 16px;padding:12px 14px;font-size:14px;line-height:1.4;box-shadow:0 12px 34px -8px rgba(0,0,0,.3);cursor:pointer;opacity:0;transform:translateY(8px);transition:.3s}' +
    '.g.v{opacity:1;transform:none}' +
    '.p{position:fixed;bottom:92px;' + (izq ? 'left' : 'right') + ':20px;z-index:2147483001;width:380px;height:min(600px,calc(100vh - 120px));background:#F4F7F9;border-radius:20px;box-shadow:0 24px 70px -12px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden;opacity:0;transform:translateY(16px) scale(.98);pointer-events:none;transition:.25s}' +
    '.p.a{opacity:1;transform:none;pointer-events:auto}' +
    '.h{background:var(--c);color:var(--t);padding:14px 14px 14px 16px;display:flex;align-items:center;gap:12px}' +
    '.av{width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.22);display:grid;place-items:center;font-weight:700;font-size:17px;flex:none}' +
    '.h b{display:block;font-size:15px}.h small{font-size:12px;opacity:.85}.h small:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#4ADE80;margin-right:6px}' +
    '.x{margin-left:auto;background:transparent;border:0;color:inherit;cursor:pointer;width:36px;height:36px;border-radius:50%;font-size:22px;line-height:1}.x:hover{background:rgba(255,255,255,.15)}' +
    '.b{flex:1;overflow-y:auto;padding:16px 14px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}' +
    '.m{max-width:85%;padding:10px 13px;border-radius:16px;font-size:14.5px;line-height:1.45;word-wrap:break-word;animation:e .25s ease}' +
    '.m .sp{display:block;height:10px}.m a{color:inherit;text-decoration:underline}.bot{background:#fff;color:#0B1B26;border-bottom-left-radius:4px;align-self:flex-start;box-shadow:0 1px 2px rgba(0,0,0,.06)}' +
    '.yo{background:var(--c);color:var(--t);border-bottom-right-radius:4px;align-self:flex-end}' +
    '@keyframes e{from{opacity:0;transform:translateY(6px)}}' +
    '.d{display:inline-flex;gap:4px;align-items:center;height:18px}.d span{width:7px;height:7px;border-radius:50%;background:#9AB0BE;animation:k 1.2s infinite}.d span:nth-child(2){animation-delay:.15s}.d span:nth-child(3){animation-delay:.3s}' +
    '@keyframes k{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}' +
    '.s{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px}.s button{border:1px solid var(--c);color:var(--c);background:#fff;border-radius:999px;padding:8px 13px;font-size:13.5px;font-weight:600;cursor:pointer;animation:e .25s ease;transition:background .15s,color .15s}.s button:hover{background:var(--c);color:var(--t)}' +
    '.cs{display:flex;gap:8px;align-self:flex-start;width:85%;animation:e .25s ease;flex:none}.cs.var{width:100%;overflow-x:auto;padding-bottom:4px}' +
    '.c{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);flex:1 0 100%;min-width:0}.cs.var .c{flex:0 0 68%}' +
    '.c img{width:100%;height:170px;object-fit:contain;background:#fff;display:block}.ci{padding:10px 12px;color:#0B1B26;font-size:13.5px;line-height:1.35}.ci b{display:block;font-size:16px;margin-top:3px}' +
    '.ca{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}.ca a{flex:1;text-align:center;white-space:nowrap;border-radius:10px;padding:8px 10px;font-weight:600;font-size:13px;text-decoration:none;border:1px solid var(--c);color:var(--c)}.ca a.cp{background:var(--c);color:var(--t)}' +
    '.s a{border:1px solid var(--c);background:var(--c);color:var(--t);border-radius:999px;padding:8px 13px;font-size:13.5px;font-weight:600;text-decoration:none}.s button.ub{background:var(--c);color:var(--t)}' +
    '.f{display:flex;gap:8px;padding:10px;background:#fff;border-top:1px solid #E3EAEF;align-items:flex-end}' +
    '.f textarea{flex:1;resize:none;border:1px solid #D6E0E7;border-radius:14px;padding:10px 12px;font-size:16px;line-height:1.35;max-height:110px;outline:0;background:#F8FAFB;color:#0B1B26}' +
    '.f textarea:focus{border-color:var(--c);background:#fff}' +
    '.f button{width:44px;height:44px;flex:none;border-radius:50%;border:0;background:var(--c);color:var(--t);cursor:pointer;display:grid;place-items:center}.f button:disabled{opacity:.5}' +
    '.pie{text-align:center;font-size:11px;color:#7B8E9B;padding:0 0 8px;background:#fff}.pie a{color:inherit;text-decoration:none}.pie a:hover{text-decoration:underline}' +
    '.p.in{position:relative;inset:auto;bottom:auto;left:auto;right:auto;width:100%;height:100%;opacity:1;transform:none;pointer-events:auto;box-shadow:none}.p.in .x{display:none}' +
    '@media (max-width:520px){.p{inset:0;width:100%;height:100%;height:100dvh;border-radius:0;bottom:0}.p.a~.l{display:none}.h{padding-top:max(14px,env(safe-area-inset-top))}.f{padding-bottom:max(10px,env(safe-area-inset-bottom))}.p.in{position:relative;height:100%;border-radius:18px}.p.in .h{padding-top:14px}.p.in .f{padding-bottom:10px}}' +
    '</style>' +
    '<div class="g" part="globo"></div>' +
    '<div class="p" role="dialog" aria-label="Chat"><div class="h"><div class="av"></div><div><b class="n"></b><small class="sub">En línea</small></div><button class="x" aria-label="Cerrar">×</button></div>' +
    '<div class="b" aria-live="polite"></div><div class="s"></div>' +
    '<form class="f"><textarea rows="1" placeholder="Escriba su mensaje…" aria-label="Mensaje"></textarea><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg></button></form>' +
    '<div class="pie"><a href="https://labs.innovazone.shop/concierge/" target="_blank" rel="noopener">⚡ Concierge · by Innova Labs</a></div></div>' +
    '<button class="l" aria-label="Abrir chat"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.4 1.1 4.6 3 6.2L4.2 21.5l4.2-1.9c1.1.3 2.3.5 3.6.5 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/></svg><i></i></button>';

  var $ = function (q) { return root.querySelector(q); };
  var P = $('.p'), B = $('.b'), T = $('textarea'), F = $('form'), L = $('.l'), G = $('.g'), S = $('.s');
  var abierto = false, ocupado = false;

  function pintar() {
    host.style.setProperty('--c', cfg.color);
    root.host.style.setProperty('--c', cfg.color);
    root.host.style.setProperty('--t', texto(cfg.color));
    $('.n').textContent = cfg.persona;
    $('.sub').textContent = (cfg.nombre ? cfg.nombre + ' · ' : '') + 'en línea';
    $('.av').textContent = (cfg.persona || 'A').trim().charAt(0).toUpperCase();
  }
  function burbuja(t, quien) { var d = document.createElement('div'); d.className = 'm ' + quien; d.innerHTML = fmt(t); B.appendChild(d); B.scrollTop = B.scrollHeight; return d; }
  // Antes del primer mensaje: las sugerencias de la tienda. Después: ubicación, pagar con tarjeta y las respuestas rápidas.
  function chip(t, alTocar, clase) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (clase) b.className = clase; b.onclick = alTocar; S.appendChild(b); }
  function sugerencias() {
    S.innerHTML = '';
    var yaHablo = st.msgs.some(function (m) { return m.r === 'yo'; });
    var lista = yaHablo ? (st.botones || []) : sug;
    if (yaHablo && st.ubic && navigator.geolocation) chip('📍 Compartir mi ubicación', ubicar, 'ub');
    if (yaHablo && st.pago && url(st.pago.url)) { S.insertAdjacentHTML('beforeend', enlace(st.pago.url, st.pago.titulo, '')); lista = lista.filter(function (x) { return !/pagar con tarjeta|pay by card/i.test(x); }); }
    lista.forEach(function (x) { chip(x, function () { enviar(x); }); });
    B.scrollTop = B.scrollHeight;
  }
  function ubicar() {
    S.innerHTML = '';
    navigator.geolocation.getCurrentPosition(
      function (p) { enviar('[ubicación] https://maps.google.com/?q=' + p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6), '📍 Ubicación enviada'); },
      function () { st.ubic = false; burbuja('No pude leer su ubicación. Escríbame su dirección con una seña, por favor.', 'bot'); sugerencias(); },
      { enableHighAccuracy: true, timeout: 12000 });
  }
  function pintarMsg(m) { if (m.r === 'card') tarjetas(m.c || []); else burbuja(m.t, m.r); }
  function historia() {
    B.innerHTML = '';
    if (!st.msgs.length && cfg.saludo) st.msgs.push({ r: 'bot', t: cfg.saludo });
    st.msgs.forEach(pintarMsg);
    sugerencias();
  }
  function abrir() {
    abierto = true; P.classList.add('a'); G.classList.remove('v'); st.visto = true; guardar();
    if (!B.children.length) historia();
    setTimeout(function () { if (window.matchMedia('(min-width:521px)').matches) T.focus(); }, 250);
  }
  function cerrar() { if (caja) return; abierto = false; P.classList.remove('a'); }

  function enviar(t, visible) {
    t = String(t || '').trim();
    if (!t || ocupado) return;
    ocupado = true; $('.f button').disabled = true; S.innerHTML = ''; st.botones = []; st.pago = null; st.ubic = false;
    var ve = visible || t;
    st.msgs.push({ r: 'yo', t: ve }); guardar(); burbuja(ve, 'yo');
    var d = burbuja('', 'bot'); d.innerHTML = '<span class="d"><span></span><span></span><span></span></span>';
    fetch(api + '/api/chat?tienda=' + encodeURIComponent(tienda), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid: st.sid, texto: t, pagina: { url: location.href.slice(0, 300), titulo: document.title.slice(0, 200) } }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        d.remove();
        var j = x.ok ? x.j : {};
        var nuevos = (j.mensajes || ['Perdón, se me fue la señal un momento. ¿Me lo repite?']).map(function (m) { return { r: 'bot', t: m }; });
        var cartas = j.tarjetas || [];
        // En la web el enlace ya está en el botón «Ver producto» de la tarjeta: no se repite largo dentro del mensaje.
        cartas.forEach(function (c) {
          if (!url(c.url)) return;
          nuevos.forEach(function (m) { m.t = m.t.split('\n').filter(function (l) { return l.replace(/^[^h]{0,4}/, '').trim() !== c.url; }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); });
        });
        // Una tarjeta va arriba del mensaje, como la foto en WhatsApp; varias opciones van debajo.
        if (cartas.length === 1) nuevos.unshift({ r: 'card', c: cartas });
        else if (cartas.length > 1) nuevos.splice(1, 0, { r: 'card', c: cartas });
        nuevos.forEach(function (m, i) { setTimeout(function () { pintarMsg(m); }, i * 350); st.msgs.push(m); });
        st.botones = Array.isArray(j.botones) ? j.botones.slice(0, 3) : [];
        st.pago = j.botonPago || null; st.ubic = !!j.pideUbicacion;
        setTimeout(sugerencias, nuevos.length * 350);
        guardar();
      })
      .catch(function () { d.remove(); burbuja('Perdón, se me fue la señal un momento. ¿Me lo repite?', 'bot'); })
      .then(function () { ocupado = false; $('.f button').disabled = false; });
  }

  L.onclick = function () { abierto ? cerrar() : abrir(); };
  $('.x').onclick = cerrar;
  G.onclick = abrir;
  F.onsubmit = function (e) { e.preventDefault(); var v = T.value; T.value = ''; T.style.height = ''; enviar(v); };
  T.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); F.requestSubmit ? F.requestSubmit() : F.onsubmit(e); } });
  T.addEventListener('input', function () { T.style.height = 'auto'; T.style.height = Math.min(T.scrollHeight, 110) + 'px'; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) cerrar(); });

  pintar();
  if (caja) {
    P.classList.add('in', 'a'); L.style.display = 'none'; G.style.display = 'none'; abierto = true;
    host.style.cssText = 'display:block;width:100%;height:100%';
    caja.appendChild(host);
  } else (document.body || document.documentElement).appendChild(host);
  fetch(api + '/api/hola?tienda=' + encodeURIComponent(tienda))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j) return;
      cfg.nombre = j.nombre || ''; cfg.persona = j.persona || cfg.persona; cfg.saludo = j.saludo || '';
      if (!s.getAttribute('data-color') && j.color) cfg.color = j.color;
      pintar();
      if (abierto && !st.msgs.length) historia();
      if (caja) historia();
      else if (!st.visto && s.getAttribute('data-globo') !== 'no') setTimeout(function () { if (!abierto) { G.textContent = cfg.saludo; G.classList.add('v'); setTimeout(function () { G.classList.remove('v'); }, 8000); } }, 4000);
    })
    .catch(function () {});

  var api_ = { __listo: true, abrir: function (t) { abrir(); if (typeof t === 'string' && t.trim()) enviar(t); }, cerrar: cerrar, enviar: function (t) { abrir(); enviar(t); } };
  if (caja) { window.ConciergeIncrustado = api_; return; }
  window.Concierge = api_;
  if (!window.LabsChat) window.LabsChat = window.Concierge;
})();
