/* WhatsApp de Innova Labs (Kevin 2-dic: «whatsapp para innova vamos a usar el de innovazone»).
   Innova Labs atiende en el +506 6257-8178, el mismo número de InnovaZone. El texto prellenado es LA MARCA: agent-core reconoce
   «Innova Labs» en el mensaje y le pasa el chat al vendedor de Innova Labs en vez de al de la tienda. Si se cambia el texto,
   tiene que seguir diciendo «Innova Labs» (agent-core, src/lib/innova-labs-6257.ts, esMarcaInnovaLabs).

   Uso:
   - <script src="/wa.js" defer></script> en la página: pone el botón flotante abajo a la izquierda (la burbuja de Concierge va
     a la derecha). En /cuenta no flota si la página trae la barra de abajo: ahí van los enlaces con data-wa.
   - Cualquier elemento con data-wa abre WhatsApp: data-wa="" usa el texto de la página, data-wa="soporte" el de soporte,
     data-wa="Otro texto" ese texto, y si no dice «Innova Labs» se le agrega.
   - window.LabsWA.url(texto) y window.LabsWA.abrir(texto) para usarlo desde otro script. */
(function () {
  var NUMERO = '50662578178';
  var MARCA = 'Innova Labs';

  function producto() {
    var p = location.pathname.replace(/\/+$/, '/');
    var t = (document.title || '').split(/,\s*by\s+Innova Labs/i)[0].trim();
    if (/,\s*by\s+Innova Labs/i.test(document.title) && t) return t;
    if (/^\/concierge\//.test(p)) return 'Concierge';
    if (/^\/mayoreo\//.test(p)) return 'Supply';
    return 'Closer';
  }

  function esCuenta() { return /^\/cuenta(\/|$)/.test(location.pathname); }

  function tienda() {
    var el = document.getElementById('cab-tienda') || document.getElementById('lado-tienda');
    var n = el ? (el.textContent || '').trim() : '';
    return n.length > 60 ? n.slice(0, 60) : n;
  }

  function textoSoporte() {
    var n = tienda();
    return 'Soporte ' + MARCA + (n ? ', tienda ' + n : '') + ': ';
  }

  function textoPagina() {
    return esCuenta() ? textoSoporte() : 'Hola, quiero información de ' + producto() + ' de ' + MARCA;
  }

  function conMarca(t) {
    t = String(t || '').trim();
    if (!t) return textoPagina();
    if (t === 'soporte') return textoSoporte();
    return /innova\s*labs/i.test(t) ? t : t + ' · ' + MARCA;
  }

  function url(t) { return 'https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(conMarca(t)); }
  function abrir(t) { window.open(url(t), '_blank', 'noopener'); }
  window.LabsWA = { numero: NUMERO, url: url, abrir: abrir, texto: conMarca };

  var ICONO = '<svg viewBox="0 0 32 32" aria-hidden="true" width="28" height="28"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2.1 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.9-1.9-6 0-5.9 4.9-10.6 11-10.6s11 4.8 11 10.6-4.9 10.9-10.9 10.9zm6-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1c-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

  function flotante() {
    if (document.documentElement.getAttribute('data-wa-flotante') === 'no') return;
    if (document.querySelector('nav.abajo')) return;
    if (document.getElementById('labs-wa')) return;
    var s = document.createElement('style');
    s.textContent = '#labs-wa{position:fixed;left:20px;bottom:20px;z-index:2147482999;display:flex;align-items:center;gap:8px;height:56px;padding:0 18px 0 14px;border-radius:28px;background:#25D366;color:#fff;font:600 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-decoration:none;box-shadow:0 10px 28px -6px rgba(0,0,0,.35);transition:transform .2s}' +
      '#labs-wa:hover{transform:scale(1.05)}#labs-wa:focus-visible{outline:3px solid #0EA5E9;outline-offset:3px}' +
      '@media (max-width:560px){#labs-wa{width:56px;padding:0;justify-content:center;left:16px;bottom:16px}#labs-wa span{display:none}}' +
      '@media print{#labs-wa{display:none}}';
    document.head.appendChild(s);
    var a = document.createElement('a');
    a.id = 'labs-wa';
    a.href = url('');
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'Escribirnos por WhatsApp al +506 6257-8178');
    a.innerHTML = ICONO + '<span>' + (esCuenta() ? 'Soporte' : 'WhatsApp') + '</span>';
    a.addEventListener('click', function () { a.href = url(''); });
    document.body.appendChild(a);
  }

  function enlaces() {
    document.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('[data-wa]') : null;
      if (!el) return;
      ev.preventDefault();
      abrir(el.getAttribute('data-wa'));
    });
    var els = document.querySelectorAll('a[data-wa]');
    for (var i = 0; i < els.length; i++) {
      els[i].href = url(els[i].getAttribute('data-wa'));
      els[i].target = '_blank';
      els[i].rel = 'noopener';
    }
  }

  function iniciar() { flotante(); enlaces(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
