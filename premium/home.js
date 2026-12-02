/* Portada: órbita 3D, un día en la tienda, chats reales. En celular la órbita es CSS; en computadora capaz sube a Three.js. */
(function () {
  'use strict';
  var L = window.LabsP; if (!L) return;
  var $ = L.$, $$ = L.$$;

  /* ---------- órbita ---------- */
  var orbita = $('#orbita'), anillo = $('#anillo');
  var giro = 0, vel = L.quieto ? 0 : .16, arr = false, x0 = 0, movido = 0, visible = true, motor = null;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) latir(); }).observe(orbita);
  orbita.addEventListener('pointerdown', function (e) { arr = true; x0 = e.clientX; movido = 0; });
  addEventListener('pointerup', function () { arr = false; });
  addEventListener('pointercancel', function () { arr = false; });
  addEventListener('pointermove', function (e) { if (!arr) return; var d = e.clientX - x0; x0 = e.clientX; movido += Math.abs(d); giro += d * .35; if (L.quieto) pintar(); }, { passive: true });
  orbita.addEventListener('click', function (e) { if (movido > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  orbita.addEventListener('dragstart', function (e) { e.preventDefault(); });
  function pintar() { var g = giro - scrollY * .08; if (motor) motor(g); else anillo.style.setProperty('--g', g.toFixed(2) + 'deg'); }
  var vivo = false;
  function latir() {
    if (vivo || L.quieto) return pintar();
    vivo = true;
    (function paso() { if (!visible || document.hidden) { vivo = false; return; } if (!arr) giro += vel; pintar(); requestAnimationFrame(paso); })();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) latir(); });
  anillo.addEventListener('pointerenter', function () { if (!L.quieto) vel = .03; });
  anillo.addEventListener('pointerleave', function () { if (!L.quieto) vel = .16; });
  // un enlace enfocado con teclado gira hasta el frente
  $$('.orb').forEach(function (a, i, t) { a.addEventListener('focus', function () { vel = 0; giro = -i * 360 / t.length + scrollY * .08; pintar(); }); });
  latir();

  /* Three.js solo en pantallas grandes, con ratón, memoria suficiente y sin «menos movimiento». */
  var capaz = !L.quieto && L.fino && innerWidth >= 1024 && (navigator.deviceMemory || 8) >= 4 && !(navigator.connection && navigator.connection.saveData);
  if (capaz) {
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = function () { try { escena3d(); } catch (e) { orbita.classList.remove('gl'); motor = null; } };
    (window.requestIdleCallback || function (f) { setTimeout(f, 300); })(function () { document.body.appendChild(s); });
  }

  function escena3d() {
    var THREE = window.THREE;
    var r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    var esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 100);
    cam.position.set(0, 6.4, 19.5); cam.lookAt(0, -.25, 0);
    var mundo = new THREE.Group(); esc.add(mundo);
    function redondo(c, x, y, w, h, q) { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); }
    var tarjetas = [], datos = $$('.orb');
    function textura(a) {
      var cv = document.createElement('canvas'); cv.width = 384; cv.height = 456; var c = cv.getContext('2d');
      var g = c.createLinearGradient(0, 0, 384, 456); g.addColorStop(0, '#265a7e'); g.addColorStop(.55, '#0f2a40'); g.addColorStop(1, '#081723');
      redondo(c, 4, 4, 376, 448, 54); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(125,211,252,.55)'; c.stroke();
      var b = c.createRadialGradient(320, 40, 0, 320, 40, 300); b.addColorStop(0, 'rgba(14,165,233,.45)'); b.addColorStop(1, 'rgba(14,165,233,0)'); c.fillStyle = b; c.fill();
      c.font = '110px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.fillText(a.querySelector('i').textContent, 34, 158);
      c.font = '700 54px "Space Grotesk",system-ui,sans-serif'; c.fillText(a.querySelector('b').textContent, 34, 334);
      c.font = '500 30px Inter,system-ui,sans-serif'; c.fillStyle = '#7DD3FC';
      var pal = a.querySelector('small').textContent.split(' '), lin = '', y = 380;
      pal.forEach(function (p) { if (c.measureText(lin + p).width > 316 && lin) { c.fillText(lin, 34, y); y += 38; lin = ''; } lin += p + ' '; });
      c.fillText(lin, 34, y);
      var t = new THREE.CanvasTexture(cv); t.anisotropy = r.capabilities.getMaxAnisotropy(); return t;
    }
    var R = 5.4, n = datos.length, geo = new THREE.PlaneGeometry(2.4, 2.85);
    datos.forEach(function (a, i) {
      var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textura(a), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      var ang = i / n * Math.PI * 2; m.position.set(Math.sin(ang) * R, Math.sin(ang * 2) * .3 - .5, Math.cos(ang) * R); m.rotation.y = ang;
      m.userData = { url: a.getAttribute('href'), ang: ang, y: m.position.y }; mundo.add(m); tarjetas.push(m);
    });
    // núcleo: la píldora de la marca, en volumen
    var pil = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x0b86c4, metalness: .45, roughness: .34, emissive: 0x04263a });
    var cil = new THREE.Mesh(new THREE.CylinderGeometry(.82, .82, 1.9, 48, 1, true), mat); cil.rotation.z = Math.PI / 2; pil.add(cil);
    [-.95, .95].forEach(function (x) { var e = new THREE.Mesh(new THREE.SphereGeometry(.82, 48, 32), mat); e.position.x = x; pil.add(e); });
    var cv2 = document.createElement('canvas'); cv2.width = 512; cv2.height = 160; var c2 = cv2.getContext('2d');
    c2.font = '700 104px "Space Grotesk",system-ui,sans-serif'; c2.fillStyle = '#fff'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('Labs', 256, 84);
    var rot = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv2), depthTest: false, transparent: true })); rot.scale.set(2.7, .85, 1); rot.renderOrder = 2;
    var centro = new THREE.Group(); centro.add(pil); centro.add(rot); centro.position.y = 1.15; centro.scale.setScalar(.92); esc.add(centro);
    esc.add(new THREE.AmbientLight(0xffffff, .55)); var luz = new THREE.DirectionalLight(0xffffff, .75); luz.position.set(4, 6, 8); esc.add(luz); var luz2 = new THREE.PointLight(0x7dd3fc, .9, 30); luz2.position.set(-6, -2, 5); esc.add(luz2);
    var N = 260, pos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 26; pos[i * 3 + 1] = (Math.random() - .5) * 15; pos[i * 3 + 2] = (Math.random() - .5) * 16; }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var polvo = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7dd3fc, size: .055, transparent: true, opacity: .75 })); esc.add(polvo);

    var el = r.domElement; el.setAttribute('aria-hidden', 'true'); orbita.appendChild(el);
    function talla() { var w = orbita.clientWidth, h = orbita.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .78 ? 46 : w / h < .95 ? 39 : 33; cam.updateProjectionMatrix(); }
    talla(); addEventListener('resize', talla);
    var mx = 0, my = 0, ray = new THREE.Raycaster(), p = new THREE.Vector2(), sobre = null;
    function apunta(e) { var b = el.getBoundingClientRect(); p.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(p, cam); var h = ray.intersectObjects(tarjetas); return h.length ? h[0].object : null; }
    el.addEventListener('pointermove', function (e) { mx = p.x; my = p.y; sobre = apunta(e); el.style.cursor = sobre ? 'pointer' : 'grab'; vel = sobre ? .02 : .16; });
    el.addEventListener('pointerleave', function () { sobre = null; vel = .16; });
    el.addEventListener('click', function (e) { var o = apunta(e); if (o && movido <= 8) location.href = o.userData.url; });
    var t0 = performance.now();
    motor = function (g) {
      var t = (performance.now() - t0) / 1000;
      mundo.rotation.y = g * Math.PI / 180;
      mundo.rotation.x += (-my * .07 - mundo.rotation.x) * .05;
      mundo.position.x += (mx * .3 - mundo.position.x) * .05;
      tarjetas.forEach(function (m) {
        m.position.y = m.userData.y + Math.sin(t * .9 + m.userData.ang * 3) * .14;
        var z = Math.cos(m.userData.ang + mundo.rotation.y);
        m.material.opacity = .22 + .78 * Math.max(0, (z + .55) / 1.55);
        var s = m === sobre ? 1.13 : 1; m.scale.x += (s - m.scale.x) * .15; m.scale.y = m.scale.x;
        m.renderOrder = z > 0 ? 3 : 0;
      });
      pil.rotation.x = t * .5; pil.rotation.y = Math.sin(t * .5) * .35 + mx * .4; polvo.rotation.y = t * .025;
      r.render(esc, cam);
    };
    orbita.classList.add('gl'); pintar();
  }

  /* ---------- un día en la tienda ---------- */
  var moms = $$('.mom'), lams = $$('.lamina'), reloj = $('#reloj'), fono = $('#visorFono'), actual = 0;
  function dia() {
    var medio = innerHeight * .55, i = 0;
    moms.forEach(function (m, k) { if (m.getBoundingClientRect().top < medio) i = k; });
    moms.forEach(function (m, k) { m.classList.toggle('on', k === i); });
    if (i !== actual) { actual = i; lams.forEach(function (l, k) { l.classList.toggle('on', k === i); }); reloj.textContent = moms[i].querySelector('.hora').textContent; fono.style.setProperty('--vy', (i % 2 ? 14 : -14) + 'deg'); }
  }
  /* inclinación de las pantallas por grupo según el scroll */
  var pilas = $$('.pila');
  function girar() {
    if (L.quieto) return;
    var h = innerHeight;
    pilas.forEach(function (p) { var r = p.getBoundingClientRect(); if (r.bottom < 0 || r.top > h) return; var k = (r.top + r.height / 2) / h - .5; p.style.setProperty('--s', (k * -34).toFixed(1) + 'deg'); });
  }
  var pend = false;
  addEventListener('scroll', function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; dia(); girar(); }); }, { passive: true });
  dia(); girar();

  /* ---------- chats reales de InnovaZone, con nombres y direcciones tapados ---------- */
  var CHATS = window.LABS_CHATS;
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/▮▮▮▮/g, '<span class="red">nombre</span>').replace(/##/g, '<span class="red">dirección tapada</span>'); }
  function burbuja(m) {
    var d = document.createElement('div');
    if (m.r === 'card') { d.className = 's-b card'; d.innerHTML = '<img src="' + m.img + '" alt=""><b>' + esc(m.x) + '</b><small>' + esc(m.s) + '</small>'; }
    else if (m.r === 'loc') { d.className = 's-b yo'; d.innerHTML = '📍 <b>Ubicación</b> <span class="red">dirección tapada</span><time>' + m.t + '</time>'; }
    else d.className = 's-b ' + (m.r === 'in' ? 'yo' : ''), d.innerHTML = fmt(m.x) + '<time>' + m.t + '</time>' + (m.btn ? '<div class="wbtn">' + (m.btn === 'pay' ? '🔒 Pagar con tarjeta · enlace seguro' : '📍 Enviar ubicación') + '</div>' : '');
    return d;
  }
  var cuerpo = $('#waCuerpo'), st = $('#waSt'), turno = 0;
  function dormir(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function tocar(k) {
    var mi = ++turno, c = CHATS[k];
    cuerpo.innerHTML = '<div class="dia-sep">' + c.day + '</div>';
    for (var i = 0; i < c.msgs.length; i++) {
      var m = c.msgs[i];
      if (!L.quieto) {
        if (m.r === 'out' || m.r === 'card') { st.textContent = 'escribiendo…'; await dormir(Math.min(1300, 450 + m.x.length * 3)); } else await dormir(600);
        if (mi !== turno) return;
        st.textContent = 'en línea';
      }
      cuerpo.appendChild(burbuja(m));
      while (cuerpo.children.length > 7) cuerpo.removeChild(cuerpo.firstChild);
    }
  }
  var bs = $$('#chatSel .chip');
  bs.forEach(function (b) { b.addEventListener('click', function () { bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); tocar(b.dataset.v); }); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); if (!turno) tocar('perfume'); } }, { threshold: .3 }).observe($('#waFono'));
  else tocar('perfume');
})();
