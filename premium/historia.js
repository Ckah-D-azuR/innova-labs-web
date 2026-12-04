/* Innova Labs · molde «historia con scroll». Sin librerías.
   Hace cinco cosas: enciende la frase del dolor con el scroll, hace aparecer los bloques, cuenta los números,
   muestra la barra de comprar y corre las visualizaciones animadas (data-viz) solo mientras se ven.
   Sin este archivo la página se lee completa; con prefers-reduced-motion todo sale ya terminado. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hayIO = 'IntersectionObserver' in window;
  html.classList.add('h-js');
  var sd = !quieto && window.CSS && CSS.supports && CSS.supports('animation-timeline', 'view()');
  if (sd) html.classList.add('h-sd');
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>'); }
  function el(tag, cls, html_) { var e = d.createElement(tag); if (cls) e.className = cls; if (html_ != null) e.innerHTML = html_; return e; }
  function mmss(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  var CANCEL = { cancel: true };

  /* ---------- aparición al bajar ---------- */
  var porVer = $$('.rv').concat(sd ? [] : $$('.h-rev'));
  if (!quieto && hayIO) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    porVer.forEach(function (e) { io.observe(e); });
  } else porVer.forEach(function (e) { e.classList.add('in'); });

  /* ---------- números que suben: el valor final ya está escrito en la página ---------- */
  function contar(e) {
    var fin = parseFloat(e.dataset.n), dec = +(e.dataset.dec || 0), t0 = null;
    function paso(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1500), v = fin * (1 - Math.pow(1 - k, 3));
      e.textContent = (e.dataset.pre || '') + (dec ? v.toFixed(dec).replace('.', ',') : miles(Math.round(v))) + (e.dataset.suf || '');
      if (k < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }
  if (!quieto && hayIO) {
    var ioc = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { contar(e.target); ioc.unobserve(e.target); } }); }, { threshold: .5 });
    $$('[data-n]').forEach(function (e) { ioc.observe(e); });
    var iog = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('go'); iog.unobserve(e.target); } }); }, { threshold: .35 });
    $$('.h-g').forEach(function (e) { iog.observe(e); });
  } else $$('.h-g').forEach(function (e) { e.classList.add('go'); });

  /* ---------- frase del dolor: se enciende palabra por palabra con el scroll ---------- */
  var hero = $('.h-hero'), palabras = hero ? $$('.h-dolor .w', hero) : [], bar = $('.h-bar'), pendiente = false;
  function cuadro() {
    pendiente = false;
    var y = scrollY, h = innerHeight;
    if (hero && !quieto) {
      var r = hero.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - h)));
      hero.style.setProperty('--p', p.toFixed(3));
      var n = palabras.length, avance = Math.min(1, p * 1.5) * n;
      palabras.forEach(function (w, i) { var o = (.34 + .66 * Math.max(0, Math.min(1, avance - i))).toFixed(2); if (w._o !== o) { w._o = o; w.style.opacity = o; } });
    }
    if (bar) bar.classList.toggle('ver', y > h * .5);
  }
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(cuadro); } }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  cuadro();

  /* ---------- motor de visualizaciones: corren solo mientras se ven y se repiten con calma ---------- */
  function motor(caja, fn) {
    var cfg = {};
    try { cfg = JSON.parse(caja.getAttribute('data-cfg') || '{}'); } catch (x) { }
    var vivo = false, tok = 0;
    function ayudas(my) {
      var H = { q: quieto, cfg: cfg, caja: caja };
      H.vivo = function () { return my === tok && vivo; };
      H.esperar = function (ms) {
        return new Promise(function (ok, no) {
          if (quieto) return ok();
          setTimeout(function () { if (H.vivo()) ok(); else no(CANCEL); }, ms);
        });
      };
      H.escribir = function (nodo, texto, ms) {
        if (quieto) { nodo.textContent = texto; return Promise.resolve(); }
        var i = 0, paso = 2;
        return new Promise(function (ok, no) {
          (function sig() {
            if (!H.vivo()) return no(CANCEL);
            i = Math.min(texto.length, i + paso); nodo.textContent = texto.slice(0, i);
            if (i >= texto.length) return ok();
            setTimeout(sig, ms || 24);
          })();
        });
      };
      H.cuenta = function (nodo, hasta, ms, f) {
        f = f || function (v) { return miles(Math.round(v)); };
        if (quieto) { nodo.textContent = f(hasta); return Promise.resolve(); }
        return new Promise(function (ok, no) {
          var t0 = null;
          (function paso(t) {
            if (!H.vivo()) return no(CANCEL);
            if (!t0) t0 = t;
            var k = Math.min(1, (t - t0) / ms);
            nodo.textContent = f(hasta * (1 - Math.pow(1 - k, 2)));
            if (k < 1) requestAnimationFrame(paso); else ok();
          })(performance.now());
        });
      };
      return H;
    }
    async function bucle() {
      var my = ++tok;
      while (vivo && my === tok) {
        caja.innerHTML = '';
        try { await fn(caja, cfg, ayudas(my)); } catch (e) { if (e !== CANCEL) console.error(e); }
        if (quieto) break;
        try { await ayudas(my).esperar(cfg.pausa || 5500); } catch (e) { }
      }
    }
    caja._reiniciar = function () { tok++; if (vivo) bucle(); };
    return {
      entrar: function () { if (!vivo) { vivo = true; bucle(); } },
      salir: function () { vivo = false; tok++; }
    };
  }

  /* piezas comunes */
  function burbuja(m) {
    return el('div', 'bb ' + (m.r === 'in' ? 'in' : 'out'), fmt(m.x) + (m.t ? '<em>' + esc(m.t) + '</em>' : '') + (m.btn ? '<div class="bt">' + esc(m.btn) + '</div>' : ''));
  }
  function telefono(nombre, estado, ini) {
    var t = el('div', 'wa', '<div class="wa-p"><div class="wa-h"><div class="av">' + esc(ini || 'IZ') + '</div><div><b>' + esc(nombre) + '</b><small>' + esc(estado || 'en línea') + '</small></div></div><div class="wa-c"></div></div>');
    return t;
  }
  function tipeando() { return el('div', 'tipeando', '<i></i><i></i><i></i>'); }
  function cola(c, nodo) { c.appendChild(nodo); }

  /* «{eh} dile que sí» → palabras sueltas; las que van entre llaves son muletillas */
  function trozos(txt) {
    var r = [], re = /\{([^}]+)\}(\S*)|\S+/g, m;
    while ((m = re.exec(txt))) r.push(m[1] ? { t: m[1] + m[2], mu: true } : { t: m[0], mu: false });
    return r;
  }

  var V = {};

  /* PROBLEMA · chats que entran y nadie contesta */
  V.pila = async function (caja, c, H) {
    var izq = el('div', 'pila', '<div class="hora">' + esc(c.hora) + '</div><div class="lista"></div>');
    var der = el('div', '', '<div class="h-num rojo">0</div><div class="h-etq">' + esc(c.etiqueta) + '</div>');
    caja.appendChild(izq); caja.appendChild(der);
    var lista = $('.lista', izq), num = $('.h-num', der);
    var filas = (async function () {
      for (var i = 0; i < c.filas.length; i++) {
        lista.appendChild(el('div', 'fil', '<span>' + esc(c.filas[i][0]) + '</span><i>' + esc(c.filas[i][1]) + '</i><u>' + (1 + i % 3) + '</u>'));
        await H.esperar(280);
      }
    })();
    await Promise.all([filas, H.cuenta(num, c.fin, 3400)]);
    await H.esperar(400);
  };

  /* PROBLEMA · el cliente espera y se enfría */
  V.espera = async function (caja, c, H) {
    var tel = telefono(c.nombre || 'Cliente', 'escribiendo…', '👤'), cc = $('.wa-c', tel);
    var der = el('div', '', '<div class="h-etq" style="margin:0 0 6px">' + esc(c.etiqueta) + '</div><div class="reloj">0:00</div><div class="sello-lugar"></div>');
    caja.appendChild(tel); caja.appendChild(der);
    var rel = $('.reloj', der);
    cc.appendChild(burbuja({ r: 'in', x: c.cliente, t: c.hora }));
    await H.esperar(700);
    cc.appendChild(el('div', 'bb in', fmt(c.cliente2 || '¿Hola? ¿Me pueden contestar?') + '<em>' + esc(c.hora2 || '') + '</em>'));
    await H.cuenta(rel, c.segundos, 4200, mmss);
    rel.classList.add('rojo');
    $('.sello-lugar', der).appendChild(el('div', 'sello', esc(c.sello)));
    await H.esperar(600);
  };

  /* PROBLEMA · dictado crudo, enredado */
  V.enredo = async function (caja, c, H) {
    var envol = el('div', '', '<div class="chips2" style="justify-content:flex-start;margin-bottom:12px"><span class="h-kick" style="margin:0">' + esc(c.rotulo || 'Usted habla así') + '</span></div><div class="crudo"></div><div class="ia-lugar"></div>');
    caja.appendChild(envol);
    var cr = $('.crudo', envol), ts = trozos(c.dicho);
    for (var i = 0; i < ts.length; i++) {
      cr.appendChild(el('span', ts[i].mu ? 'mu' : '', esc(ts[i].t) + ' '));
      await H.esperar(95);
    }
    await H.esperar(500);
    var lugar = $('.ia-lugar', envol);
    lugar.appendChild(el('div', 'ia mal', '<b>' + esc(c.ia.quien) + '</b>' + esc(c.ia.txt)));
    await H.esperar(700);
    lugar.appendChild(el('div', 'sello', esc(c.sello)));
    await H.esperar(500);
  };

  /* ================= Lote B: escenas propias (prefijo b_) ================= */
  function bCrc(v) { var r = Math.round(v); return (r < 0 ? '−' : '') + '₡' + miles(Math.abs(r)); }
  function bAnim(H, de, a, ms, fn) {
    if (H.q) { fn(a); return Promise.resolve(); }
    return new Promise(function (ok, no) {
      var t0 = null;
      (function paso(t) {
        if (!H.vivo()) return no(CANCEL);
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / ms);
        fn(de + (a - de) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(paso); else ok();
      })(performance.now());
    });
  }

  /* Retouch · foto cruda que se arregla paso a paso, o foto que se pierde */
  V.b_foto = async function (caja, c, H) {
    var mal = c.modo === 'mal';
    var marco = el('div', 'bf-m', '<div class="bf-ph"><img alt="" src="' + esc(c.img) + '"><i class="bf-vi"></i><span class="bf-et">Antes</span></div>');
    var der = el('div', 'bf-d', '<div class="h-etq" style="margin:0 0 12px">' + esc(c.rotulo) + '</div><ul class="bf-l"></ul><div class="sello-lugar"></div>');
    caja.appendChild(marco); caja.appendChild(der);
    var ph = $('.bf-ph', marco), img = $('img', ph), lista = $('.bf-l', der);
    img.style.filter = c.crudo;
    await H.esperar(500);
    for (var i = 0; i < c.items.length; i++) {
      var it = c.items[i];
      var li = el('li', mal ? 'mal' : '', '<i>' + (mal ? '✕' : '○') + '</i>' + esc(it.t));
      lista.appendChild(li);
      await H.esperar(mal ? 650 : 500);
      if (!mal) {
        li.classList.add('ok'); $('i', li).textContent = '✓';
        if (it.f) img.style.filter = it.f;
        if (it.cara) ph.appendChild(el('span', 'bf-cara', 'Su cara original'));
        await H.esperar(1000);
      }
    }
    if (mal) { $('.sello-lugar', der).appendChild(el('div', 'sello', esc(c.sello))); }
    else { $('.bf-et', ph).textContent = 'Después'; $('.bf-et', ph).classList.add('ok'); $('.sello-lugar', der).appendChild(el('div', 'h-chip', esc(c.fin))); }
    await H.esperar(1800);
  };

  /* Studio · la caja pagada que nadie anunció */
  V.b_caja = async function (caja, c, H) {
    var izq = el('div', 'bca-g', '');
    for (var k = 0; k < c.cajas; k++) izq.appendChild(el('span', '', '📦'));
    var der = el('div', '', '<div class="h-etq" style="margin:0 0 6px">' + esc(c.rotulo) + '</div><div class="h-num rojo">0</div><div class="h-etq">' + esc(c.etiqueta) + '</div><div class="sello-lugar"></div>');
    caja.appendChild(izq); caja.appendChild(der);
    var cs = $$('span', izq), num = $('.h-num', der);
    var p = H.cuenta(num, c.fin, 3600);
    for (var i = 0; i < cs.length; i++) { cs[i].classList.add('on'); await H.esperar(420); }
    await p; $('.sello-lugar', der).appendChild(el('div', 'sello', esc(c.sello)));
    await H.esperar(1200);
  };

  /* Studio · de la foto apagada a anuncio e infografía */
  V.b_anuncio = async function (caja, c, H) {
    var foto = el('div', 'ba-f', '<div class="ba-ph"><img alt="" src="' + esc(c.img) + '" style="filter:' + c.crudo + '"></div><small>' + esc(c.rot1) + '</small>');
    var fl = el('div', 'flecha', '<span>→</span>');
    var par = el('div', 'ba-par', '<div class="ba-c"><div class="ba-ad"><div class="ba-im"><img alt="" src="' + esc(c.img) + '"></div><b class="ba-t"></b><span class="ba-p"></span></div><small>' + esc(c.rot2) + '</small></div>' +
      '<div class="ba-c"><div class="ba-in"><div class="ba-im2"><img alt="" src="' + esc(c.img) + '"></div><b class="ba-t2"></b><ul></ul><span class="ba-p2"></span></div><small>' + esc(c.rot3) + '</small></div>');
    caja.appendChild(foto); caja.appendChild(fl); caja.appendChild(par);
    var ad = $('.ba-ad', par), inf = $('.ba-in', par);
    await H.esperar(700);
    ad.classList.add('on'); await H.esperar(700);
    await H.escribir($('.ba-t', ad), c.titulo, 30); await H.esperar(250);
    $('.ba-p', ad).textContent = c.precio; $('.ba-p', ad).classList.add('on'); await H.esperar(500);
    inf.classList.add('on'); await H.escribir($('.ba-t2', inf), c.titulo, 30);
    for (var i = 0; i < c.puntos.length; i++) { $('ul', inf).appendChild(el('li', '', '✓ ' + esc(c.puntos[i]))); await H.esperar(420); }
    $('.ba-p2', inf).textContent = c.precio; $('.ba-p2', inf).classList.add('on');
    await H.esperar(2200);
  };

  /* Launcher · la página del proveedor, o la ficha que se arma sola */
  V.b_ficha = async function (caja, c, H) {
    var mal = c.modo === 'mal';
    var nav = el('div', 'bw', '<div class="bw-b"><i></i><i></i><i></i><span class="bw-u"></span></div><div class="bw-c"><div class="bw-z">' + esc(c.zh) + '</div><div class="bw-e">' + esc(c.en) + '</div><div class="bw-pr">' + esc(c.pre) + '</div>' +
      '<div class="bw-fs"><span><img alt="" src="' + esc(c.img) + '"><u>' + esc(c.marca) + '</u></span><span><img alt="" src="' + esc(c.img) + '" style="filter:grayscale(1) opacity(.6)"></span><span><img alt="" src="' + esc(c.img) + '" style="filter:sepia(.6)"></span></div></div>');
    caja.appendChild(nav);
    var url = $('.bw-u', nav);
    if (mal) {
      var der = el('div', '', '<ul class="bf-l"></ul><div class="sello-lugar"></div>');
      caja.appendChild(der); url.textContent = c.url;
      for (var i = 0; i < c.flags.length; i++) { $('.bf-l', der).appendChild(el('li', 'mal', '<i>✕</i>' + esc(c.flags[i]))); await H.esperar(700); }
      $('.sello-lugar', der).appendChild(el('div', 'sello', esc(c.sello)));
      await H.esperar(1500); return;
    }
    var ficha = el('div', 'bfi', '<h4>' + esc(c.titulo) + '</h4>');
    c.campos.forEach(function (f) { ficha.appendChild(el('div', 'f', '<span>' + esc(f[0]) + '</span><b></b>')); });
    var fotos = el('div', 'bfi-fs', ''); c.fotos.forEach(function (s) { fotos.appendChild(el('img', '', '')); fotos.lastChild.src = s; fotos.lastChild.alt = ''; });
    ficha.appendChild(fotos);
    caja.appendChild(ficha);
    await H.escribir(url, c.url, 30); await H.esperar(500);
    var fs = $$('.f', ficha);
    for (var j = 0; j < fs.length; j++) { await H.escribir($('b', fs[j]), c.campos[j][1], 26); fs[j].classList.add('ok'); await H.esperar(260); }
    fotos.classList.add('on'); await H.esperar(600);
    ficha.appendChild(el('div', 'dup', esc(c.fin)));
    await H.esperar(2200);
  };

  /* Showcase · el perfil que distrae, o la página que se arma */
  V.b_pagina = async function (caja, c, H) {
    if (c.modo === 'mal') {
      var g = el('div', 'bpg-perfil', ''); c.tiles.forEach(function (t) { g.appendChild(el('span', '', t)); });
      var d = el('div', 'bpg-lado', '<div class="h-num rojo">0</div><div class="h-etq">' + esc(c.etiqueta) + '</div><div class="sello-lugar"></div>');
      caja.appendChild(g); caja.appendChild(d);
      var num = $('.h-num', d), n = 0;
      async function visita(k) {
        await H.esperar(k * 700);
        var p = el('i', 'bpg-v', ''); p.style.left = '50%'; p.style.top = '-6%'; g.appendChild(p);
        await H.esperar(60);
        for (var s = 0; s < 3; s++) {
          var t = Math.floor(Math.random() * 9); p.style.left = ((t % 3) + .5) / 3 * 100 + '%'; p.style.top = (Math.floor(t / 3) + .5) / 3 * 100 + '%'; await H.esperar(750);
        }
        p.classList.add('fue'); n++; num.textContent = n;
      }
      var vs = []; for (var k = 0; k < c.visitas; k++) vs.push(visita(k));
      await Promise.all(vs);
      $('.sello-lugar', d).appendChild(el('div', 'sello', esc(c.sello)));
      await H.esperar(1500); return;
    }
    var f = el('div', 'bpg-form', ''); c.campos.forEach(function (x) { f.appendChild(el('div', 'f', '<span>' + esc(x[0]) + '</span><b></b>')); });
    var tel = el('div', 'bpg-tel', '<div class="bpg-p"><div class="bpg-ft"><img alt="" src="' + esc(c.img) + '"></div><h3></h3><div class="px"></div><p></p><div class="bpg-b">' + esc(c.boton) + '</div></div>');
    caja.appendChild(f); caja.appendChild(tel);
    var fs = $$('.f b', f), dest = [$('h3', tel), $('.px', tel), $('p', tel)];
    await H.esperar(500);
    for (var i = 0; i < c.campos.length; i++) { await Promise.all([H.escribir(fs[i], c.campos[i][1], 30), H.escribir(dest[i], c.campos[i][1], 30)]); await H.esperar(300); }
    $('.bpg-b', tel).classList.add('on'); await H.esperar(900);
    var ch = el('div', 'h-chips', ''); ch.style.gridColumn = '1/-1'; caja.appendChild(ch);
    for (var q = 0; q < c.chips.length; q++) { ch.appendChild(el('span', 'h-chip', esc(c.chips[q]))); await H.esperar(260); }
    await H.esperar(1800);
  };

  /* Margin · de lo vendido a lo que de verdad queda */
  V.b_margen = async function (caja, c, H) {
    var izq = el('div', '', '<div class="h-etq" style="margin:0 0 8px">' + esc(c.rot) + '</div><div class="h-num bm-n">' + bCrc(c.ini) + '</div><div class="h-etq bm-e"></div>');
    var der = el('ul', 'bm-l', '');
    caja.appendChild(izq); caja.appendChild(der);
    var num = $('.bm-n', izq), cur = c.ini, mx = c.ini;
    await H.esperar(900);
    for (var i = 0; i < c.pasos.length; i++) {
      var p = c.pasos[i], li = el('li', p.mal ? 'mal' : '', '<span>' + esc(p.t) + '</span><b>−' + bCrc(p.m) + '</b><i style="--w:' + (p.m * 100 / mx).toFixed(1) + '%"></i>');
      der.appendChild(li);
      var de = cur; cur -= p.m;
      await bAnim(H, de, cur, 750, function (v) { num.textContent = bCrc(v); num.classList.toggle('rojo', v < 0); });
      await H.esperar(250);
    }
    num.classList.toggle('rojo', cur < 0); num.classList.toggle('verde', cur >= 0);
    $('.h-etq', izq).textContent = c.fin; $('.bm-e', izq).textContent = '';
    if (c.sello) der.parentNode.appendChild(el('div', 'sello', esc(c.sello)));
    await H.esperar(2000);
  };

  /* Margin · qué anuncio deja plata y cuál la quema */
  V.b_ranking = async function (caja, c, H) {
    var mx = Math.max.apply(null, c.filas.map(function (f) { return Math.abs(f[1]); }));
    var lista = el('div', 'bk-l', '<div class="bk-eje"></div>');
    var der = el('div', '', '<div class="h-etq" style="margin:0 0 8px">' + esc(c.rot) + '</div><div class="h-num bk-n">' + bCrc(0) + '</div><div class="h-chips bk-c"></div>');
    caja.appendChild(lista); caja.appendChild(der);
    var filas = c.filas.map(function (f) {
      var r = el('div', 'bk-f ' + (f[1] < 0 ? 'neg' : 'pos'), '<span>' + esc(f[0]) + '</span><div><i style="--w:' + (Math.abs(f[1]) * 100 / mx / 2).toFixed(1) + '%"></i></div><b>' + (f[1] < 0 ? '−' : '+') + bCrc(Math.abs(f[1])) + '</b>');
      lista.appendChild(r); return r;
    });
    var total = 0, num = $('.bk-n', der);
    await H.esperar(600);
    for (var i = 0; i < filas.length; i++) {
      filas[i].classList.add('on'); var de = total; total += c.filas[i][1];
      await bAnim(H, de, total, 650, function (v) { num.textContent = bCrc(v); num.classList.toggle('rojo', v < 0); num.classList.toggle('verde', v >= 0); });
      await H.esperar(300);
    }
    var ch = $('.bk-c', der);
    for (var k = 0; k < c.chips.length; k++) { ch.appendChild(el('span', 'h-chip', esc(c.chips[k]))); await H.esperar(260); }
    await H.esperar(2000);
  };

  /* Board · cinco paneles abiertos y ninguna respuesta */
  V.b_paneles = async function (caja, c, H) {
    var g = el('div', 'bpa-g', '');
    c.paneles.forEach(function (p) {
      g.appendChild(el('div', 'bpa', '<small>' + esc(p[0]) + '</small><b>' + esc(p[1]) + '</b><i><u style="height:' + p[2] + '%"></u><u style="height:' + p[3] + '%"></u><u style="height:' + p[4] + '%"></u><u style="height:' + p[5] + '%"></u></i>'));
    });
    var d = el('div', 'bpa-d', '<div class="h-etq" style="margin:0 0 6px">' + esc(c.rotulo) + '</div><div class="reloj">' + c.h0 + '</div><div class="bpa-q">' + esc(c.pregunta) + '</div><div class="sello-lugar"></div>');
    caja.appendChild(g); caja.appendChild(d);
    var ps = $$('.bpa', g), rel = $('.reloj', d);
    for (var i = 0; i < ps.length; i++) { ps[i].classList.add('on'); await H.esperar(450); }
    $('.bpa-q', d).classList.add('on');
    await bAnim(H, 0, 1, 3200, function (v) { var m = Math.round(c.m0 + (60 - c.m0) * v); rel.textContent = (m >= 60 ? '9:00' : '8:' + ('0' + m).slice(-2)) + ' a. m.'; rel.classList.toggle('rojo', v > .7); });
    $('.sello-lugar', d).appendChild(el('div', 'sello', esc(c.sello)));
    await H.esperar(1500);
  };

  /* Board · el correo de la mañana que se llena */
  V.b_correo = async function (caja, c, H) {
    var mx = Math.max.apply(null, c.decisiones.map(function (d) { return d[1]; }));
    var m = el('div', 'bco', '<div class="bco-h"><small>' + esc(c.de) + '</small><b>' + esc(c.asunto) + '</b></div><div class="bco-c"><div class="bco-g"><span>' + esc(c.neta[0]) + '</span><b class="bco-n">' + bCrc(0) + '</b></div><div class="bco-s"></div></div>');
    var lado = el('div', 'bco-lado', '<div class="h-etq" style="margin:0 0 8px">' + esc(c.rotulo) + '</div><div class="bco-dec"></div>');
    caja.appendChild(m); caja.appendChild(lado);
    await H.esperar(700);
    await bAnim(H, 0, c.neta[1], 1200, function (v) { $('.bco-n', m).textContent = bCrc(v); });
    $('.bco-n', m).classList.add('verde');
    var s = $('.bco-s', m);
    for (var k = 0; k < c.lineas.length; k++) { s.appendChild(el('div', 'bco-l', esc(c.lineas[k]))); await H.esperar(400); }
    var dec = $('.bco-dec', lado), cajas = [];
    for (var i = 0; i < c.decisiones.length; i++) {
      var d = c.decisiones[i];
      var r = el('div', 'bco-d', '<span class="bco-k">' + (i + 1) + '</span><div><b>' + esc(d[0]) + '</b><div class="bco-b"><i style="--w:' + (d[1] * 100 / mx).toFixed(0) + '%"></i></div></div><em>' + esc(d[2]) + '</em>');
      dec.appendChild(r); cajas.push(r);
      await H.esperar(500); r.classList.add('on'); await H.esperar(500);
    }
    for (var j = 0; j < cajas.length; j++) { cajas[j].classList.add('hecha'); await H.esperar(600); }
    await H.esperar(1800);
  };

  /* Dispatch · la ruta que se dibuja, falla o llega */
  V.b_ruta = async function (caja, c, H) {
    var NS = 'http://www.w3.org/2000/svg', mal = c.modo === 'mal';
    var mapa = el('div', 'bru-m', '<svg viewBox="0 0 520 300" role="img" aria-label="' + esc(c.alt) + '"><g class="bru-calles"><path d="M0 70 H520 M0 150 H520 M0 230 H520 M110 0 V300 M250 0 V300 M390 0 V300"/></g>' +
      '<g class="bru-n"><circle cx="60" cy="230" r="11"/><text x="60" y="262">' + esc(c.origen) + '</text></g>' +
      '<g class="bru-n cli"><circle cx="450" cy="70" r="11"/><text x="450" y="46">' + esc(c.destino) + '</text></g>' +
      (mal ? '<g class="bru-n mal"><circle cx="400" cy="232" r="11"/><text x="400" y="262">' + esc(c.falso) + '</text></g>' : '') +
      '<text class="bru-t" x="0" y="0">🚚</text></svg>');
    var lado = el('div', 'bru-lado', '');
    caja.appendChild(mapa); caja.appendChild(lado);
    var svg = $('svg', mapa), camion = $('.bru-t', svg);
    camion.setAttribute('transform', 'translate(48,238)');
    function ruta(d, cls, ms) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'bru-p ' + cls); svg.insertBefore(p, camion);
      var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      return bAnim(H, 0, 1, ms, function (k) { p.style.strokeDashoffset = L * (1 - k); var pt = p.getPointAtLength(L * k); camion.setAttribute('transform', 'translate(' + (pt.x - 12) + ',' + (pt.y + 8) + ')'); });
    }
    function marca(x, y, t, cls) { var g = document.createElementNS(NS, 'text'); g.setAttribute('x', x); g.setAttribute('y', y); g.setAttribute('class', 'bru-x ' + cls); g.textContent = t; svg.appendChild(g); return g; }
    await H.esperar(600);
    if (mal) {
      await ruta('M60 230 H250 V150 H400 V232', 'rojo', 2200);
      marca(400, 206, '✕', 'rojo'); await H.esperar(500);
      lado.appendChild(el('div', 'bru-f', '<b>Dirección mala</b><span>' + esc(c.f1) + '</span>')); await H.esperar(600);
      await ruta('M400 232 V150 H250 V230 H60', 'rojo ret', 2000);
      var ch = el('div', 'h-chips', ''); ch.style.justifyContent = 'flex-start'; lado.appendChild(ch);
      for (var i = 0; i < c.chips.length; i++) { ch.appendChild(el('span', 'h-chip mal', esc(c.chips[i]))); await H.esperar(320); }
      lado.appendChild(el('div', 'sello', esc(c.sello)));
      await H.esperar(1800); return;
    }
    await ruta('M60 230 H250 V150 H450 V70', 'ver', 2200);
    var cruz = marca(450, 108, '✕', 'rojo'); await H.esperar(500);
    var card = el('div', 'bru-card', '<small>' + esc(c.cl0) + '</small><b>' + esc(c.cl1) + '</b><div class="bru-bs"></div>');
    lado.appendChild(card);
    c.botones.forEach(function (b) { $('.bru-bs', card).appendChild(el('span', '', esc(b))); });
    await H.esperar(1100);
    $('.bru-bs span', card).classList.add('sel'); await H.esperar(700);
    await ruta('M60 230 H250 V150 H450 V70', 'ver2', 2200);
    cruz.remove(); marca(450, 108, '✓', 'verde');
    lado.appendChild(el('div', 'h-chip', esc(c.fin)));
    await H.esperar(2000);
  };

  /* Supply · cajas que se quedan, o inventario que baja y se pide solo */
  V.b_stock = async function (caja, c, H) {
    if (c.modo === 'mal') {
      var g = el('div', 'bst-g', ''); for (var k = 0; k < 12; k++) g.appendChild(el('span', '', '📦'));
      var d = el('div', '', '<div class="h-etq" style="margin:0 0 6px">' + esc(c.rotulo) + '</div><div class="h-num rojo">' + bCrc(12 * c.costo) + '</div><div class="h-etq">' + esc(c.etiqueta) + '</div><div class="sello-lugar"></div>');
      caja.appendChild(g); caja.appendChild(d);
      var cs = $$('span', g), num = $('.h-num', d), vivo = 12;
      await H.esperar(800);
      for (var i = 0; i < c.vendidas; i++) {
        cs[i * 2].classList.add('vend'); vivo--; num.textContent = bCrc(vivo * c.costo); await H.esperar(900);
      }
      cs.forEach(function (x) { if (!x.classList.contains('vend')) x.classList.add('quieta'); });
      $('.sello-lugar', d).appendChild(el('div', 'sello', esc(c.sello)));
      await H.esperar(1800); return;
    }
    var cat = el('div', 'bst-cat', '<img alt="" src="' + esc(c.img) + '"><b>' + esc(c.nombre) + '</b><small>' + esc(c.fuente) + '</small><div class="bst-m"></div><small class="bst-mt">' + esc(c.medidor) + '</small>');
    var m = $('.bst-m', cat); for (var q = 0; q < 8; q++) m.appendChild(el('i', '', ''));
    var pasos = el('ol', 'bst-p', ''); c.pasos.forEach(function (t, n) { pasos.appendChild(el('li', '', '<span>' + (n + 1) + '</span>' + esc(t))); });
    caja.appendChild(cat); caja.appendChild(pasos);
    var is = $$('i', m), ps = $$('li', pasos);
    await H.esperar(700);
    ps[0].classList.add('on'); await H.esperar(900);
    ps[1].classList.add('on'); is[is.length - 1].classList.add('baja'); await H.esperar(900);
    ps[2].classList.add('on'); await H.esperar(900);
    ps[3].classList.add('on'); await H.esperar(700);
    var ch = el('div', 'h-chips', ''); pasos.appendChild(ch);
    for (var z = 0; z < c.chips.length; z++) { ch.appendChild(el('span', 'h-chip', esc(c.chips[z]))); await H.esperar(260); }
    await H.esperar(1800);
  };

  /* PROBLEMA · copiar a mano al CRM */
  function crm(titulo, campos) {
    var t = el('div', 'crm', '<h4>' + esc(titulo) + '</h4>');
    campos.forEach(function (f) { t.appendChild(el('div', 'f', '<span>' + esc(f[0]) + '</span><b></b>')); });
    return t;
  }
  V.manual = async function (caja, c, H) {
    var izq = el('div', '', '<div class="h-num rojo">0</div><div class="h-etq">' + esc(c.etiqueta) + '</div>');
    var tabla = crm(c.titulo, c.campos);
    caja.appendChild(izq); caja.appendChild(tabla);
    var filas = $$('.f', tabla), n = c.campos.length - (c.faltan || 0);
    var cuentaP = H.cuenta($('.h-num', izq), c.fin, 6200);
    var tecleo = (async function () {
      for (var i = 0; i < filas.length; i++) {
        var b = $('b', filas[i]);
        if (i < n) { await H.escribir(b, c.campos[i][1], 70); }
        else { filas[i].classList.add('falta'); b.textContent = 'Se olvidó'; await H.esperar(500); }
        await H.esperar(250);
      }
    })();
    await Promise.all([cuentaP, tecleo]);
    await H.esperar(400);
  };

  /* SOLUCIÓN · chat que se escribe solo */
  V.chat = async function (caja, c, H) {
    var tel = telefono(c.nombre, c.estado, c.ini), cc = $('.wa-c', tel), est = $('.wa-h small', tel);
    var lado = el('div', '', '');
    if (c.lado) lado.innerHTML = '<div class="h-etq" style="margin:0 0 8px">' + esc(c.lado.rotulo) + '</div><div class="h-num verde">' + esc(c.lado.ini || '0') + esc(c.lado.suf || '') + '</div><div class="h-etq">' + esc(c.lado.etq || '') + '</div><div class="h-chips"></div>';
    caja.appendChild(tel);
    if (c.lado) caja.appendChild(lado);
    var primera = true;
    for (var i = 0; i < c.msgs.length; i++) {
      var m = c.msgs[i];
      if (m.r === 'in') { await H.esperar(650); }
      else {
        est.textContent = 'escribiendo…';
        var ty = tipeando(); cc.appendChild(ty);
        if (primera && c.lado) { primera = false; H.cuenta($('.h-num', lado), c.lado.fin, 1500, function (v) { return Math.round(v) + (c.lado.suf || ''); }).catch(function () { }); }
        await H.esperar(Math.min(1900, 800 + m.x.length * 5));
        ty.remove(); est.textContent = 'en línea';
      }
      cc.appendChild(burbuja(m));
      await H.esperar(m.r === 'out' ? 900 : 450);
    }
    if (c.chips) {
      var ch = $('.h-chips', lado) || el('div', 'h-chips'); if (!ch.parentNode) tel.parentNode.appendChild(ch);
      for (var k = 0; k < c.chips.length; k++) { ch.appendChild(el('span', 'h-chip', esc(c.chips[k]))); await H.esperar(260); }
    }
    await H.esperar(600);
  };

  /* SOLUCIÓN · voz que se vuelve texto */
  var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 1 0-8 0v5a4 4 0 0 0 4 4zm6-4a1 1 0 1 1 2 0 8 8 0 0 1-7 7.94V21h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-2.06A8 8 0 0 1 4 11a1 1 0 1 1 2 0 6 6 0 0 0 12 0z"/></svg>';
  V.voz = async function (caja, c, H) {
    var idx = (caja._idx = (caja._idx == null ? 0 : caja._idx % c.casos.length)), caso = c.casos[idx];
    var chips = el('div', 'chips2'); chips.style.gridColumn = '1/-1';
    c.casos.forEach(function (x, i) {
      var b = el('button', '', esc(x.k)); b.type = 'button'; b.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
      b.addEventListener('click', function () { caja._idx = i; caja._reiniciar(); });
      chips.appendChild(b);
    });
    var izq = el('div', '', '<div class="mic">' + MIC + '</div><div class="ondas">' + new Array(13).join('<i></i>') + '</div><div class="crudo"></div><p class="nota" style="margin-top:8px">Ejemplo escrito de antemano. La página no graba su voz.</p>');
    var der = el('div', 'dest', '<div class="tit">' + esc(caso.app) + '</div>');
    caja.appendChild(chips); caja.appendChild(izq); caja.appendChild(der);
    caja._idx = idx + 1;
    var mic = $('.mic', izq), ondas = $$('.ondas i', izq), cr = $('.crudo', izq);
    if (caso.previo) der.appendChild(burbuja({ r: 'in', x: caso.previo }));
    var timer = null;
    try {
      mic.classList.add('on');
      if (!quieto) timer = setInterval(function () { ondas.forEach(function (o) { o.style.height = (6 + Math.random() * 28).toFixed(0) + 'px'; }); }, 110);
      var ts = trozos(caso.dicho);
      for (var i = 0; i < ts.length; i++) {
        cr.appendChild(el('span', ts[i].mu ? 'mu' : '', esc(ts[i].t) + ' '));
        await H.esperar(75);
      }
      mic.classList.remove('on'); clearInterval(timer); timer = null;
      ondas.forEach(function (o) { o.style.height = '6px'; });
      $$('.mu', cr).forEach(function (x) { x.classList.add('fuera'); });
      await H.esperar(600);
      var salida = caso.tipo === 'chat' ? el('div', 'bb out', '<span class="txt cur"></span>') : el('div', 'txt cur', '');
      der.appendChild(salida);
      await H.escribir(salida.classList.contains('txt') ? salida : $('.txt', salida), caso.sale, 20);
      var cur = $('.cur', der); if (cur) cur.classList.remove('cur');
      der.appendChild(el('div', 'nota2', '✓ ' + esc(caso.nota)));
      await H.esperar(2600);
    } finally { if (timer) clearInterval(timer); }
  };

  /* SOLUCIÓN · del chat al CRM, solo */
  V.flujo = async function (caja, c, H) {
    caja.classList.add('tres');
    var tel = telefono(c.nombre, c.estado, c.ini), cc = $('.wa-c', tel);
    tel.style.width = 'min(300px,100%)'; $('.wa-p', tel).style.height = '330px';
    var fl = el('div', 'flecha', '<span>→</span>');
    var tabla = crm(c.titulo, c.campos);
    caja.appendChild(tel); caja.appendChild(fl); caja.appendChild(tabla);
    for (var i = 0; i < c.msgs.length; i++) {
      var m = c.msgs[i];
      if (m.r === 'out') { var ty = tipeando(); cc.appendChild(ty); await H.esperar(900); ty.remove(); } else await H.esperar(500);
      cc.appendChild(burbuja(m)); await H.esperar(450);
    }
    var filas = $$('.f', tabla);
    for (var j = 0; j < filas.length; j++) {
      $('b', filas[j]).textContent = c.campos[j][1]; filas[j].classList.add('ok'); await H.esperar(380);
    }
    tabla.appendChild(el('div', 'dup', esc(c.dup)));
    await H.esperar(1800);
  };

  /* SOLUCIÓN · cuánto cuesta una persona contra la herramienta */
  V.contador = async function (caja, c, H) {
    caja.classList.remove('hv');
    var g = el('div', 'plata2', '<div class="pc"><div class="rot">' + esc(c.izq.rot) + '</div><div class="h-num rojo">' + esc(c.izq.pre) + '0</div><small>' + esc(c.izq.nota) + '</small></div><div class="pc ganar"><div class="rot">' + esc(c.der.rot) + '</div><div class="h-num verde">' + esc(c.der.txt) + '</div><small>' + esc(c.der.nota) + '</small></div>');
    caja.appendChild(g);
    await H.cuenta($('.rojo', g), c.izq.fin, 2400, function (v) { return c.izq.pre + miles(Math.round(v)); });
    g.parentNode.appendChild(el('p', 'pie2', esc(c.pie)));
    await H.esperar(2200);
    var p = $('.pie2', caja); if (p) p.remove();
  };

  /* ---------- ¿Para quién es?: toque su oficio y vea su caso ---------- */
  $$('.pq').forEach(function (caja) {
    var bs = $$('.pq-b', caja), ps = $$('.pq-panel', caja), tm = null;
    function ver(i, anim) {
      clearTimeout(tm);
      bs.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      ps.forEach(function (p, k) { p.hidden = k !== i; });
      var a = $('.pq-tx', ps[i]), full = a.getAttribute('data-t');
      if (quieto || !anim) { a.textContent = full; return; }
      var n = 0; a.textContent = '';
      (function sig() { n = Math.min(full.length, n + 2); a.textContent = full.slice(0, n); if (n < full.length) tm = setTimeout(sig, 22); })();
    }
    bs.forEach(function (b, k) { b.addEventListener('click', function () { ver(k, true); }); });
    ver(0, false);
    if (!quieto && hayIO) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); ver(0, true); } }, { threshold: .5 }).observe(caja);
  });

  /* arranque */
  $$('[data-viz]').forEach(function (caja) {
    var f = V[caja.getAttribute('data-viz')]; if (!f) return;
    var m = motor(caja, f);
    if (quieto || !hayIO) { m.entrar(); return; }
    new IntersectionObserver(function (es) { es[0].isIntersecting ? m.entrar() : m.salir(); }, { threshold: .2 }).observe(caja);
  });
})();
