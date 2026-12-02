/* Compositor de piezas: la IA entrega la imagen SIN texto y aquí se escribe encima, con ortografía y ₡ exactos.
   Dos reglas fijas: el producto jamás queda tapado y el texto jamás queda sin contraste. */
(function () {
  'use strict';
  var SG = '"Space Grotesk", system-ui, sans-serif', IN = 'Inter, system-ui, sans-serif';
  var FUENTES = (document.fonts ? Promise.all([document.fonts.load('700 80px "Space Grotesk"'), document.fonts.load('600 40px Inter'), document.fonts.load('500 40px Inter')]) : Promise.resolve()).catch(function () {});

  function cargarImg(src) { return new Promise(function (ok, mal) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { ok(i); }; i.onerror = function () { mal(new Error('No pudimos abrir la imagen.')); }; i.src = src; }); }
  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function lineas(g, texto, ancho, max) {
    var ps = String(texto || '').split(/\s+/), out = [], l = '';
    ps.forEach(function (p) { var t = l ? l + ' ' + p : p; if (g.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; });
    if (l) out.push(l);
    if (out.some(function (x) { return g.measureText(x).width > ancho; })) return null;
    return out.length > max ? null : out;
  }
  function ajustar(g, texto, peso, familia, desde, hasta, ancho, max) {
    for (var t = desde; t >= hasta; t -= 2) { g.font = peso + ' ' + t + 'px ' + familia; var ls = lineas(g, texto, ancho, max); if (ls) return { t: t, ls: ls }; }
    g.font = peso + ' ' + hasta + 'px ' + familia;
    var r = (lineas(g, texto, ancho, 99) || [texto]).slice(0, max), u = r[r.length - 1];
    while (u.length > 3 && g.measureText(u + '…').width > ancho) u = u.slice(0, -1);
    if (g.measureText(r[r.length - 1]).width > ancho || (lineas(g, texto, ancho, 99) || []).length > max) r[r.length - 1] = u + '…';
    return { t: hasta, ls: r };
  }
  function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function tachado(g, texto, x, y, color) { var w = g.measureText(texto).width; g.fillStyle = color; g.fillText(texto, x, y); g.strokeStyle = color; g.lineWidth = 4; var yy = y - parseInt(g.font.match(/(\d+)px/)[1], 10) * 0.32; g.beginPath(); g.moveTo(x - 4, yy); g.lineTo(x + w + 4, yy); g.stroke(); return w; }

  // Iconos de línea en una caja de 24 × 24.
  var ICONOS = {
    bateria: 'M3 8h15v8H3z M21 11v2 M6 11v2 M9 11v2 M12 11v2',
    agua: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
    rayo: 'M13 2 4 14h7l-1 8 9-12h-7z',
    escudo: 'M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z M9 12l2 2 4-4',
    luz: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z',
    sonido: 'M4 9h4l5-4v14l-5-4H4z M16 9c1.5 1.5 1.5 4.500 0 6 M19 6c3 3 3 9 0 12',
    camara: 'M4 7h3l2-2h6l2 2h3v12H4z M12 9.500a3.500 3.500 0 1 0 .01 0',
    medida: 'M3 17 17 3l4 4L7 21z M8 12l2 2 M11 9l2 2 M14 6l2 2',
    check: 'M5 12l5 5 9-10'
  };
  function iconoDe(t) {
    t = String(t).toLowerCase();
    if (/bater|hora|autonom|recarg/.test(t)) return 'bateria';
    if (/agua|lluvia|sumerg|ip6/.test(t)) return 'agua';
    if (/r[aá]pid|carga|usb|potenc|watt|\bw\b|energ|solar/.test(t)) return 'rayo';
    if (/resist|segur|garant|protec|duradero|material/.test(t)) return 'escudo';
    if (/luz|led|ilumin|brillo/.test(t)) return 'luz';
    if (/sonido|audio|bluetooth|m[uú]sica|altavoz|micr/.test(t)) return 'sonido';
    if (/c[aá]mara|video|foto|1080|4k|hd/.test(t)) return 'camara';
    if (/cm|tama|medida|compact|bolsa|liviano|port[aá]til|ligero/.test(t)) return 'medida';
    return 'check';
  }
  function icono(g, nombre, cx, cy, r, fondo, trazo) {
    g.fillStyle = fondo; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.save(); var k = (r * 1.15) / 24; g.translate(cx - 12 * k, cy - 12 * k); g.scale(k, k); g.strokeStyle = trazo; g.lineWidth = 2.1; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(ICONOS[nombre])); g.restore();
  }
  function logoEn(g, logo, d, x, y, color) {
    if (logo) { var k = Math.min(300 / logo.naturalWidth, 70 / logo.naturalHeight); g.drawImage(logo, x, y - 46, logo.naturalWidth * k, logo.naturalHeight * k); return; }
    g.fillStyle = color; var t = ajustar(g, d.tienda, '700', SG, 36, 24, 420, 1); g.fillText(t.ls[0], x, y);
  }
  function insignia(g, off, cx, cy, r) {
    if (!off) return;
    g.fillStyle = '#E5484D'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.font = '700 ' + Math.round(r * 0.66) + 'px ' + SG; g.fillText('-' + off + '%', cx, cy + r * 0.22); g.textAlign = 'left';
  }

  /* ---------- anuncio 1:1 ---------- */
  // La caja del revisor no se cree a ciegas: el fondo va desenfocado, así que los bordes nítidos son del producto. Si buena parte
  // queda fuera de la caja, o no hay caja, se usa el diseño de cuadro, donde nada puede tapar el producto.
  var NITIDEZ_DENTRO = 0.85; // medido el 2-dic: caja correcta 0,99; caja que deja fuera parte del producto 0,73; caja corrida 0,16 a 0,38
  function nitidezDentro(img, caja) {
    var N = 220, c = lienzo(N, N), g = c.getContext('2d'); g.drawImage(img, 0, 0, N, N);
    var d = g.getImageData(0, 0, N, N).data, L = function (x, y) { var i = (y * N + x) * 4; return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; };
    var dentro = 0, total = 0, m = 0.03;
    for (var y = 1; y < N - 1; y++) for (var x = 1; x < N - 1; x++) {
      var e = Math.abs(L(x + 1, y) - L(x - 1, y)) + Math.abs(L(x, y + 1) - L(x, y - 1)); if (e < 34) continue;
      total += e; var u = x / N, v = y / N; if (u >= caja[0] - m && u <= caja[2] + m && v >= caja[1] - m && v <= caja[3] + m) dentro += e;
    }
    return total ? dentro / total : 0;
  }
  function cajaConfiable(img, caja) { return caja && nitidezDentro(img, caja) >= NITIDEZ_DENTRO ? caja : null; }
  // Diseño de cuadro: la imagen generada entera en su propio cuadro, abajo a la izquierda, sin nada encima.
  function enCuadro(g, img, y0) {
    var S = Math.min(1068 - y0, 652), x = 22, y = 1068 - S, k = Math.max(S / img.naturalWidth, S / img.naturalHeight);
    g.save(); redondo(g, x, y, S, S, 28); g.clip(); g.drawImage(img, x + (S - img.naturalWidth * k) / 2, y + (S - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k); g.restore();
  }
  var ZONA = { x0: 30, y0: 372, x1: 650, y1: 1056 };
  // Coloca la escena de modo que el producto caiga entero en su zona. Devuelve la caja del producto en el lienzo.
  function escena(g, img, caja, ZONA) {
    var W = 1080, k = Math.max(W / img.naturalWidth, W / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k, ix = (W - iw) / 2, iy = (W - ih) / 2;
    if (!caja) { g.drawImage(img, ix, iy, iw, ih); return null; }
    var b = { x0: ix + caja[0] * iw, y0: iy + caja[1] * ih, x1: ix + caja[2] * iw, y1: iy + caja[3] * ih };
    if (b.x0 >= ZONA.x0 - 20 && b.y0 >= ZONA.y0 - 12 && b.x1 <= ZONA.x1 + 20 && b.y1 <= W) { g.drawImage(img, ix, iy, iw, ih); return b; }
    var bw = b.x1 - b.x0, bh = b.y1 - b.y0, s = Math.min((ZONA.x1 - ZONA.x0) / bw, (ZONA.y1 - ZONA.y0) / bh, 1.5);
    var nx = ZONA.x0 + ((ZONA.x1 - ZONA.x0) - bw * s) / 2, ny = ZONA.y1 - bh * s;
    var dx = nx - (b.x0 - ix) * s, dy = ny - (b.y0 - iy) * s;
    // Fondo: la misma escena desenfocada y oscura; encima la escena movida, con los bordes fundidos.
    g.save(); g.filter = 'blur(36px) brightness(.55)'; g.drawImage(img, ix - 80, iy - 80, iw + 160, ih + 160); g.restore();
    var p = lienzo(Math.round(iw * s), Math.round(ih * s)), q = p.getContext('2d'); q.drawImage(img, 0, 0, p.width, p.height);
    q.globalCompositeOperation = 'destination-in';
    var m = Math.min(90, p.width * 0.1);
    [[0, 0, m, 0], [p.width, 0, p.width - m, 0], [0, 0, 0, m], [0, p.height, 0, p.height - m]].forEach(function (a) {
      var gr = q.createLinearGradient(a[0], a[1], a[2], a[3]); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); q.fillStyle = gr; q.fillRect(0, 0, p.width, p.height);
    });
    g.drawImage(p, dx, dy);
    return { x0: nx, y0: ny, x1: nx + bw * s, y1: ny + bh * s };
  }
  function velo(g, x0, y0, x1, y1, paradas, rx, ry, rw, rh) {
    var gr = g.createLinearGradient(x0, y0, x1, y1); paradas.forEach(function (p) { gr.addColorStop(p[0], 'rgba(3,9,17,' + p[1] + ')'); }); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
  }
  function anuncio(base, d, caja, logoSrc) {
    return Promise.all([FUENTES, cargarImg(base), logoSrc ? cargarImg(logoSrc) : null]).then(function (r) {
      var img = r[1], logo = r[2], W = 1080, c = lienzo(W, W), g = c.getContext('2d');
      g.fillStyle = '#07111C'; g.fillRect(0, 0, W, W);
      var zona = d.regalia ? { x0: ZONA.x0, y0: 436, x1: ZONA.x1, y1: ZONA.y1 } : ZONA, buena = cajaConfiable(img, caja), prod = null;
      if (buena) prod = escena(g, img, buena, zona);
      else { g.save(); g.filter = 'blur(40px) brightness(.42)'; g.drawImage(img, -90, -90, W + 180, W + 180); g.restore(); }
      // Contraste garantizado aunque la escena salga clara.
      velo(g, 0, 0, 0, 450, [[0, 0.94], [0.72, 0.78], [1, 0]], 0, 0, W, 450);
      velo(g, 600, 0, 1080, 0, [[0, 0], [0.3, 0.72], [1, 0.9]], 600, 280, 480, 800);
      if (!buena) enCuadro(g, img, zona.y0);
      g.textBaseline = 'alphabetic';
      logoEn(g, logo, d, 56, 92, '#E8F1F7');
      insignia(g, d.off, 964, 124, 80);
      var titular = d.titular || d.beneficios[0] || d.nombre, ancho = d.off ? 790 : 968;
      var f = ajustar(g, titular, '700', SG, 82, 46, ancho, 2);
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14;
      g.fillStyle = '#FFFFFF'; f.ls.forEach(function (l, i) { g.fillText(l, 56, 190 + i * f.t * 1.06); });
      var y = 190 + (f.ls.length - 1) * f.t * 1.06;
      if (titular !== d.nombre) { var sn = ajustar(g, d.nombre, '600', IN, 34, 26, ancho, 1); g.fillStyle = '#A9DCF7'; g.fillText(sn.ls[0], 56, y + 54); }
      g.shadowBlur = 0;
      if (d.regalia) { // La promoción va bajo el nombre, arriba de la zona del producto.
        var rg = ajustar(g, '🎁 ' + d.regalia, '700', IN, 28, 20, 560, 1), wr = g.measureText(rg.ls[0]).width + 44, yr = Math.min(368, y + 76);
        g.fillStyle = '#FDE68A'; redondo(g, 56, yr, wr, 54, 27); g.fill(); g.fillStyle = '#5B3A00'; g.fillText(rg.ls[0], 78, yr + 37);
      }
      // Columna derecha: nodos con icono unidos al producto.
      var nodos = d.beneficios.filter(function (b) { return b !== titular; }).slice(0, 3), ny = 420;
      nodos.forEach(function (t, i) {
        if (prod && prod.x1 < 688) {
          var py = prod.y0 + (prod.y1 - prod.y0) * (i + 0.5) / nodos.length; // cada línea a una altura distinta del producto
          g.strokeStyle = 'rgba(125,211,252,.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(690, ny); g.lineTo(prod.x1 - 14, py); g.stroke();
          g.fillStyle = '#7DD3FC'; g.beginPath(); g.arc(prod.x1 - 14, py, 6, 0, 7); g.fill();
        }
        icono(g, iconoDe(t), 722, ny, 32, '#0EA5E9', '#FFFFFF');
        var l = ajustar(g, t, '600', IN, 31, 23, 268, 2); g.fillStyle = '#FFFFFF';
        l.ls.forEach(function (x, j) { g.fillText(x, 770, ny + (l.ls.length === 1 ? 11 : -6 + j * l.t * 1.2)); });
        ny += 100;
      });
      var cx = 682, cw = 358, abajo = 1048;
      var extras = (d.extras || []).slice(0, 2);
      extras.slice().reverse().forEach(function (t) { var e = ajustar(g, '✓ ' + t, '600', IN, 26, 19, cw, 1); g.fillStyle = '#E2EEF6'; g.fillText(e.ls[0], cx, abajo); abajo -= 38; });
      // Botón dibujado.
      var bh = 78, by = abajo - bh + (extras.length ? 4 : -8);
      g.fillStyle = '#0EA5E9'; redondo(g, cx, by, cw, bh, 39); g.fill();
      var cta = ajustar(g, (d.cta || 'Pídalo hoy') + '  ›', '700', SG, 38, 24, cw - 44, 1); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(cta.ls[0], cx + cw / 2, by + 52); g.textAlign = 'left';
      var tope = by - 16;
      if (d.precio) {
        var fp = ajustar(g, d.precio, '700', SG, 82, 40, cw - 44, 1), alto = d.antes ? 160 : 118, pyy = tope - alto;
        g.fillStyle = '#FFFFFF'; redondo(g, cx, pyy, cw, alto, 24); g.fill();
        if (d.antes) { g.font = '500 34px ' + IN; tachado(g, d.antes, cx + 22, pyy + 50, '#7A8C99'); }
        g.font = '700 ' + fp.t + 'px ' + SG; g.fillStyle = '#0B5E8C'; g.fillText(d.precio, cx + 22, pyy + alto - 28);
        tope = pyy - 14;
      }
      return c;
    });
  }

  /* ---------- infografía 9:16 ---------- */
  // El casi blanco de la IA se vuelve blanco puro (sin cuadro gris) y se mide dónde está el producto.
  function limpiarBlanco(img) {
    var k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = lienzo(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)), g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    var d = g.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, H = c.height;
    // Color del fondo según el borde.
    var borde = [];
    for (var x = 0; x < W; x += 4) { borde.push(x * 4, ((H - 1) * W + x) * 4); }
    for (var y = 0; y < H; y += 4) { borde.push(y * W * 4, (y * W + W - 1) * 4); }
    var lum = borde.map(function (i) { return Math.min(p[i], p[i + 1], p[i + 2]); }).sort(function (a, b) { return a - b; });
    var fondo = lum[Math.floor(lum.length / 2)], umbral = fondo > 205 ? fondo - 9 : 256;
    var x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
      var i = (yy * W + xx) * 4, m = Math.min(p[i], p[i + 1], p[i + 2]);
      if (m >= umbral) { p[i] = p[i + 1] = p[i + 2] = 255; continue; }
      if (m > umbral - 14) { var t = (m - (umbral - 14)) / 14; p[i] += (255 - p[i]) * t; p[i + 1] += (255 - p[i + 1]) * t; p[i + 2] += (255 - p[i + 2]) * t; }
      if (m < (umbral > 255 ? 256 : umbral - 12)) { if (xx < x0) x0 = xx; if (yy < y0) y0 = yy; if (xx > x1) x1 = xx; if (yy > y1) y1 = yy; }
    }
    g.putImageData(d, 0, 0);
    if (x1 < 0 || (x1 - x0) < W * 0.15 || (y1 - y0) < H * 0.15) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
    var aire = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
    x0 = Math.max(0, x0 - aire); y0 = Math.max(0, y0 - aire); x1 = Math.min(W - 1, x1 + aire); y1 = Math.min(H - 1, y1 + aire);
    return { c: c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  function infografia(base, d, logoSrc) {
    return Promise.all([FUENTES, cargarImg(base), logoSrc ? cargarImg(logoSrc) : null]).then(function (r) {
      var img = r[1], logo = r[2], W = 1080, H = 1920, c = lienzo(W, H), g = c.getContext('2d');
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); g.fillStyle = '#0EA5E9'; g.fillRect(0, 0, W, 14);
      logoEn(g, logo, d, 60, 96, '#1B4F72');
      insignia(g, d.off, 960, 128, 76);
      var anchoT = d.off ? 790 : 960;
      var f = ajustar(g, d.nombre, '700', SG, 82, 50, anchoT, 3); g.fillStyle = '#12395A';
      f.ls.forEach(function (l, i) { g.fillText(l, 60, 208 + i * f.t * 1.06); });
      var yT = 208 + (f.ls.length - 1) * f.t * 1.06;
      if (d.titular && d.titular !== d.nombre) { var tt = ajustar(g, d.titular, '600', IN, 40, 28, anchoT, 1); g.fillStyle = '#0B7DBB'; yT += 60; g.fillText(tt.ls[0], 60, yT); }
      yT += 30; g.fillStyle = '#0EA5E9'; g.fillRect(60, yT, 150, 8);
      var arriba = yT + 36;
      // ---- Se mide de abajo hacia arriba para que no queden huecos ----
      var ficha = (d.ficha || []).slice(0, 6), ideal = (d.idealPara || []).slice(0, 3), extras = (d.extras || []).slice(0, 3);
      var hPie = 74, hCta = 118, hPrecio = d.precio ? 150 : 0, hConf = extras.length ? 112 : 0, hIdeal = ideal.length ? 132 : 0, hFicha = ficha.length ? 74 + Math.ceil(ficha.length / 2) * 96 : 0, hReg = d.regalia ? 80 : 0;
      var abajo = H - (hPie + hCta + hPrecio + hConf + hIdeal + hFicha + hReg);
      var altoP = abajo - arriba - 20;
      // RIGHT SIDE: producto entero, sin recortar.
      var pr = limpiarBlanco(img), bx = 430, bw = W - bx - 40, k = Math.min(bw / pr.w, altoP / pr.h), pw = pr.w * k, ph = pr.h * k, px = bx + (bw - pw) / 2, py = arriba + (altoP - ph) / 2;
      var radio = Math.min(bw * 0.62, altoP / 2), hx = px + pw / 2, hy = py + ph / 2, halo = g.createRadialGradient(hx, hy, 20, hx, hy, radio); halo.addColorStop(0, '#DDF0FB'); halo.addColorStop(1, '#FFFFFF');
      g.fillStyle = halo; g.beginPath(); g.arc(hx, hy, radio, 0, 7); g.fill();
      g.globalCompositeOperation = 'multiply'; g.drawImage(pr.c, pr.x, pr.y, pr.w, pr.h, px, py, pw, ph); g.globalCompositeOperation = 'source-over';
      // LEFT COLUMN: nodos con icono unidos al producto.
      var ben = d.beneficios.slice(0, 5), paso = Math.min(190, altoP / Math.max(1, ben.length)), yb = arriba + (altoP - paso * ben.length) / 2 + paso / 2;
      ben.forEach(function (t, i) {
        var destino = py + ph * (i + 0.5) / ben.length;
        g.strokeStyle = '#9BD3F2'; g.lineWidth = 3; g.beginPath(); g.moveTo(150, yb); g.lineTo(398, yb); g.lineTo(Math.max(412, px + 8), destino); g.stroke();
        g.fillStyle = '#0EA5E9'; g.beginPath(); g.arc(Math.max(412, px + 8), destino, 7, 0, 7); g.fill();
        icono(g, iconoDe(t), 104, yb, 44, '#0B7DBB', '#FFFFFF');
        var l = ajustar(g, t, '600', IN, 35, 26, 226, 3);
        var y0 = yb - (l.ls.length - 1) * l.t * 0.6 + l.t * 0.35;
        l.ls.forEach(function (x, j) { var yy = y0 + j * l.t * 1.2; g.fillStyle = '#FFFFFF'; g.fillRect(166, yy - l.t, g.measureText(x).width + 14, l.t * 1.3); g.fillStyle = '#0F2233'; g.fillText(x, 172, yy); });
        yb += paso;
      });
      // BOTTOM: ficha técnica, ideal para, sello de confianza, precio y botón.
      var y = abajo;
      if (ficha.length) {
        g.fillStyle = '#12395A'; g.font = '700 38px ' + SG; g.fillText('Ficha técnica', 60, y + 46); y += 74;
        ficha.forEach(function (x, i) {
          var col = i % 2, fy = y + Math.floor(i / 2) * 96, fx = 60 + col * 488, ancho = ficha.length % 2 && i === ficha.length - 1 ? 960 : 472;
          g.fillStyle = '#F2F7FA'; redondo(g, fx, fy, ancho, 84, 16); g.fill();
          g.fillStyle = '#5F7482'; var a = ajustar(g, x.n, '500', IN, 25, 20, ancho - 36, 1); g.fillText(a.ls[0], fx + 18, fy + 33);
          g.fillStyle = '#0F2233'; var v = ajustar(g, x.v, '700', IN, 31, 21, ancho - 36, 1); g.fillText(v.ls[0], fx + 18, fy + 70);
        });
        y += Math.ceil(ficha.length / 2) * 96;
      }
      if (ideal.length) {
        g.fillStyle = '#12395A'; g.font = '700 34px ' + SG; g.fillText('Ideal para', 60, y + 40);
        var x = 60; g.font = '600 29px ' + IN;
        ideal.forEach(function (t) { var w = g.measureText(t).width + 84; if (x + w > 1030) return; g.fillStyle = '#E6F4FB'; redondo(g, x, y + 60, w, 58, 29); g.fill(); icono(g, 'check', x + 30, y + 89, 17, '#0B7DBB', '#FFFFFF'); g.fillStyle = '#0F2233'; g.fillText(t, x + 58, y + 99); x += w + 14; });
        y += hIdeal;
      }
      if (d.regalia) { g.fillStyle = '#FEF3C7'; redondo(g, 60, y + 10, 960, 62, 31); g.fill(); var rg = ajustar(g, '🎁 ' + d.regalia, '700', IN, 32, 22, 900, 1); g.fillStyle = '#7A4B00'; g.textAlign = 'center'; g.fillText(rg.ls[0], W / 2, y + 51); g.textAlign = 'left'; y += hReg; }
      if (extras.length) {
        g.fillStyle = '#12395A'; g.fillRect(0, y + 14, W, 86);
        var e = ajustar(g, extras.map(function (t) { return '✓ ' + t; }).join('     '), '600', IN, 33, 21, 1010, 1); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(e.ls[0], W / 2, y + 68); g.textAlign = 'left'; y += hConf;
      }
      if (d.precio) {
        g.font = '700 108px ' + SG; var wp = g.measureText(d.precio).width, wa = 0;
        if (d.antes) { g.font = '500 48px ' + IN; wa = g.measureText(d.antes).width + 36; }
        var xx = (W - wp - wa) / 2;
        if (d.antes) { g.font = '500 48px ' + IN; tachado(g, d.antes, xx, y + 112, '#7A8C99'); xx += wa; }
        g.font = '700 108px ' + SG; g.fillStyle = '#0B5E8C'; g.fillText(d.precio, xx, y + 118); y += hPrecio;
      }
      g.fillStyle = '#0EA5E9'; redondo(g, 150, y + 14, 780, 92, 46); g.fill();
      var cta = ajustar(g, (d.cta || 'Pídalo hoy') + '  ›', '700', SG, 44, 28, 720, 1); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(cta.ls[0], W / 2, y + 75);
      if (logo) { var tn = ajustar(g, d.tienda, '600', IN, 30, 22, 900, 1); g.fillStyle = '#12395A'; g.fillText(tn.ls[0], W / 2, H - 28); } g.textAlign = 'left';
      return c;
    });
  }

  window.Piezas = { anuncio: anuncio, infografia: infografia, cargarImg: cargarImg, nitidezDentro: nitidezDentro };
})();
