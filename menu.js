/* Innova Labs · menú fijo de todas las páginas (Kevin 2-dic: «no veo dónde registrarme, no veo los productos, soluciones y demás»).
   Se carga con <script src="/menu.js"></script> justo después de <body>: pinta el menú antes que la página, sin parpadeo.
   Esconde el encabezado viejo de cada página para que haya uno solo. En /cuenta se ve solo mientras no ha entrado. */
(function () {
  'use strict';
  if (window.__labsMenu) return;
  window.__labsMenu = true;
  var ruta = location.pathname.replace(/index\.html$/, '');
  var enCuenta = /^\/cuenta\/$/.test(ruta);
  var RUBROS = [
    ['👗', 'Ropa y moda', '/para/ropa/'],
    ['🍔', 'Comida', '/para/comida/'],
    ['💄', 'Belleza', '/para/belleza/'],
    ['🛠️', 'Servicios', '/para/servicios/'],
    ['📱', 'Tecnología', '/para/tecnologia/'],
  ];
  var LINKS = [
    ['Productos', '/productos/'],
    ['Soluciones', null],
    ['Precios', '/productos/#precios'],
    ['Kommo', '/kommo/'],
    ['Mayoreo', '/mayoreo/'],
  ];
  var css =
    ':root{--lm-h:64px}' +
    'body>header.nav#nav,body>nav.top,.hero nav.top,body>header:not(.lm):not(.barra):not(.cabeza),body>nav:not(.lm-hoja):not([data-lm-queda]){display:none!important}' +
    'body{padding-top:var(--lm-h)}body.lm-sobre{padding-top:0}' +
    'header.barra{top:var(--lm-h)!important}' +
    '.lm{position:fixed;inset:0 0 auto 0;z-index:2147482000;height:calc(var(--lm-h) + env(safe-area-inset-top,0px));padding-top:env(safe-area-inset-top,0px);background:rgba(6,16,25,.82);backdrop-filter:saturate(1.4) blur(16px);-webkit-backdrop-filter:saturate(1.4) blur(16px);border-bottom:1px solid rgba(255,255,255,.08);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#E8F1F7}' +
    '.lm *{box-sizing:border-box}' +
    '.lm-in{max-width:1200px;margin:0 auto;height:var(--lm-h);padding-inline:clamp(16px,4vw,40px);display:flex;align-items:center;gap:18px}' +
    '.lm-logo{display:flex;align-items:center;text-decoration:none;flex:none}.lm-logo svg{height:30px;width:auto;display:block}' +
    '.lm-links{display:flex;align-items:center;gap:4px;margin-left:12px}' +
    '.lm-links>a,.lm-links>div>button{font:500 .93rem/1 Inter,system-ui,sans-serif;color:#B9CBD7;text-decoration:none;padding:10px 12px;border-radius:10px;background:none;border:0;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:color .15s,background .15s}' +
    '.lm-links>a:hover,.lm-links>div>button:hover,.lm-links>a[aria-current]{color:#fff;background:rgba(255,255,255,.06)}' +
    '.lm-sol{position:relative}.lm-sol svg{width:12px;height:12px;transition:transform .2s}.lm-sol.a svg{transform:rotate(180deg)}' +
    '.lm-drop{position:absolute;top:calc(100% + 8px);left:0;min-width:240px;background:#0D1F2E;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:8px;box-shadow:0 24px 60px -12px rgba(0,0,0,.6);opacity:0;transform:translateY(-6px);pointer-events:none;transition:.18s}' +
    '.lm-sol.a .lm-drop{opacity:1;transform:none;pointer-events:auto}' +
    '.lm-drop a{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;color:#E8F1F7;text-decoration:none;font-size:.95rem}.lm-drop a:hover{background:rgba(14,165,233,.14)}' +
    '.lm-drop a span{width:32px;height:32px;border-radius:9px;background:rgba(255,255,255,.06);display:grid;place-items:center;font-size:17px}' +
    '.lm-cta{margin-left:auto;display:flex;align-items:center;gap:8px}' +
    '.lm-b{font:700 .9rem/1 "Space Grotesk","Avenir Next",system-ui,sans-serif;text-decoration:none;border-radius:999px;padding:11px 18px;white-space:nowrap;transition:transform .15s,box-shadow .15s,border-color .15s}' +
    '.lm-b:hover{transform:translateY(-1px)}' +
    '.lm-e{color:#E8F1F7;border:1.5px solid rgba(255,255,255,.2)}.lm-e:hover{border-color:#0EA5E9}' +
    '.lm-c{background:#0EA5E9;color:#fff;box-shadow:0 8px 28px -8px rgba(14,165,233,.9)}' +
    '.lm-ham{display:none;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:none;color:#fff;cursor:pointer;place-items:center}' +
    '.lm-ham svg{width:22px;height:22px}' +
    '.lm-hoja{position:fixed;inset:0;z-index:2147482001;background:#061019;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 12px) 20px calc(env(safe-area-inset-bottom,0px) + 20px);overflow-y:auto;opacity:0;transform:translateY(-12px);pointer-events:none;transition:.22s;font-family:Inter,system-ui,sans-serif;color:#E8F1F7}' +
    '.lm-hoja.a{opacity:1;transform:none;pointer-events:auto}' +
    '.lm-hoja-top{display:flex;align-items:center;justify-content:space-between;height:52px;margin-bottom:12px}' +
    '.lm-hoja a.g{display:flex;justify-content:space-between;align-items:center;padding:16px 4px;border-bottom:1px solid rgba(255,255,255,.07);font:600 1.3rem/1.1 "Space Grotesk","Avenir Next",system-ui,sans-serif;color:#fff;text-decoration:none;letter-spacing:-.02em}' +
    '.lm-hoja a.g:after{content:"→";color:#0EA5E9;font-weight:500}' +
    '.lm-hoja .t{font:600 .72rem/1 "Space Grotesk",system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#0EA5E9;margin:22px 4px 8px}' +
    '.lm-hoja .r{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '.lm-hoja .r a{display:flex;align-items:center;gap:10px;padding:12px;border-radius:14px;background:#0D1F2E;border:1px solid rgba(255,255,255,.07);color:#E8F1F7;text-decoration:none;font-size:.95rem}' +
    '.lm-hoja .bb{margin-top:auto;padding-top:24px;display:flex;flex-direction:column;gap:10px}.lm-hoja .bb .lm-b{text-align:center;padding:16px;font-size:1.05rem}' +
    '@media (max-width:1020px){.lm-links>a.lm-x{display:none}}' +
    '@media (max-width:880px){.lm-links,.lm-cta .lm-e{display:none}.lm-ham{display:grid}.lm-cta .lm-c{padding:10px 14px;font-size:.84rem}}' +
    '@media (max-width:360px){.lm-cta .lm-c{display:none}}' +
    'body.lm-abierto{overflow:hidden}body.lm-abierto #labs-wa,body.lm-abierto [data-concierge]{display:none!important}' +
    (enCuenta ? 'body:has(#app:not([hidden])){padding-top:0}body:has(#app:not([hidden])) .lm{display:none}' : '');

  var LOGO = '<svg viewBox="0 0 330 80" role="img" aria-label="Innova Labs"><text x="0" y="52" font-family="Space Grotesk, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="42" font-weight="700" fill="#fff" letter-spacing="-1.2">Innova</text><rect x="152" y="14" width="118" height="52" rx="26" fill="#0EA5E9"/><text x="211" y="52" font-family="Space Grotesk, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">Labs</text></svg>';
  var FLECHA = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  var REG = '/cuenta/#nueva', ENT = '/cuenta/#entrar';
  var actual = function (h) { return h && h.indexOf('#') < 0 && h === ruta ? ' aria-current="page"' : ''; };

  var st = document.createElement('style');
  st.id = 'lm-css';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var links = LINKS.map(function (l, i) {
    if (!l[1]) {
      return '<div class="lm-sol"><button type="button" aria-expanded="false" aria-haspopup="true">' + l[0] + FLECHA + '</button><div class="lm-drop" role="menu">' +
        RUBROS.map(function (r) { return '<a role="menuitem" href="' + r[2] + '"><span>' + r[0] + '</span>' + r[1] + '</a>'; }).join('') + '</div></div>';
    }
    return '<a' + (i === 3 ? ' class="lm-x"' : '') + ' href="' + l[1] + '"' + actual(l[1]) + '>' + l[0] + '</a>';
  }).join('');

  var h = document.createElement('header');
  h.className = 'lm';
  h.innerHTML = '<div class="lm-in"><a class="lm-logo" href="/" aria-label="Innova Labs, inicio">' + LOGO + '</a>' +
    '<nav class="lm-links" aria-label="Principal">' + links + '</nav>' +
    '<div class="lm-cta"><a class="lm-b lm-e" href="' + ENT + '">Entrar</a><a class="lm-b lm-c" href="' + REG + '">Crear cuenta gratis</a>' +
    '<button class="lm-ham" type="button" aria-label="Abrir menú" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></div>';

  var hoja = document.createElement('nav');
  hoja.className = 'lm-hoja';
  hoja.setAttribute('aria-label', 'Menú');
  hoja.innerHTML = '<div class="lm-hoja-top"><a class="lm-logo" href="/">' + LOGO + '</a><button class="lm-ham" style="display:grid" type="button" aria-label="Cerrar menú"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
    '<a class="g" href="/productos/">Productos</a><a class="g" href="/productos/#precios">Precios</a><a class="g" href="/kommo/">Kommo</a><a class="g" href="/mayoreo/">Mayoreo</a>' +
    '<div class="t">Soluciones por rubro</div><div class="r">' + RUBROS.map(function (r) { return '<a href="' + r[2] + '"><span>' + r[0] + '</span>' + r[1] + '</a>'; }).join('') + '</div>' +
    '<div class="bb"><a class="lm-b lm-c" href="' + REG + '">Crear cuenta gratis</a><a class="lm-b lm-e" href="' + ENT + '">Entrar</a></div>';

  // Costo por hora junto a cada precio mensual (Kevin 3-dic).
  if (!window.Ventas && !window.__vm) { window.__vm = 1; var pv = document.createElement('script'); pv.src = '/ventas.js?v=1'; pv.async = true; (document.head || document.documentElement).appendChild(pv); }
  if (!window.LabsHora) { window.LabsHora = 1; var ph = document.createElement('script'); ph.src = '/hora.js?v=1'; ph.async = true; (document.head || document.documentElement).appendChild(ph); }

  function poner() {
    var b = document.body;
    if (!b || b.querySelector('header.lm')) return;
    b.insertBefore(hoja, b.firstChild);
    b.insertBefore(h, b.firstChild);
    // Portadas con héroe a pantalla completa que ya dejaban espacio para su menú fijo: el menú va encima, sin correr la página.
    if (document.querySelector('body>header.nav#nav')) b.classList.add('lm-sobre');
    var sol = h.querySelector('.lm-sol'), bs = sol.querySelector('button');
    bs.onclick = function (e) { e.stopPropagation(); var a = sol.classList.toggle('a'); bs.setAttribute('aria-expanded', a); };
    document.addEventListener('click', function () { sol.classList.remove('a'); bs.setAttribute('aria-expanded', 'false'); });
    var abrir = function (si) { hoja.classList.toggle('a', si); b.classList.toggle('lm-abierto', si); h.querySelector('.lm-ham').setAttribute('aria-expanded', si); };
    h.querySelector('.lm-ham').onclick = function () { abrir(true); };
    hoja.querySelector('.lm-ham').onclick = function () { abrir(false); };
    hoja.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { abrir(false); sol.classList.remove('a'); } });
  }
  if (document.body) poner(); else document.addEventListener('DOMContentLoaded', poner);
})();
