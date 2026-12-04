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
