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

  // Con menos de 3 beneficios se completa con datos de la ficha de la tienda, sin repetir. Igual que nodosAnuncio del servidor.
  function llano(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  function nodosDe(d) {
    var out = (d.beneficios || []).slice();
    (d.ficha || []).forEach(function (f) { if (out.length < 3 && !out.some(function (b) { return llano(b).indexOf(llano(f.v)) >= 0; })) out.push(f.n + ': ' + f.v); });
    return out.slice(0, 5);
  }
  // Anuncio sin nodos: todo centrado, el producto en su cuadro lo más grande que quepa y precio con botón en una barra.
  function anuncioLimpio(g, img, d, logo, titular) {
    var W = 1080, ancho = d.off ? 790 : 1000;
    var f = ajustar(g, titular, '700', SG, 70, 40, ancho, 2);
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14;
    g.fillStyle = '#FFFFFF'; f.ls.forEach(function (l, i) { g.fillText(l, 40, 164 + i * f.t * 1.06); });
    var y = 164 + (f.ls.length - 1) * f.t * 1.06;
    if (titular !== d.nombre) { var sn = ajustar(g, d.nombre, '600', IN, 30, 24, ancho, 1); y += 48; g.fillStyle = '#A9DCF7'; g.fillText(sn.ls[0], 40, y); }
    g.shadowBlur = 0;
    var extras = (d.extras || []).slice(0, 3), hBarra = 104, yBarra = W - 24 - hBarra;
    var arriba = Math.max(y + 28, d.off ? 206 : 0), abajo = yBarra - 18 - (extras.length ? 44 : 0), S = Math.min(780, abajo - arriba);
    enCuadro(g, img, { x: (W - S) / 2, y: arriba + (abajo - arriba - S) / 2, lado: S });
    if (extras.length) { var e = ajustar(g, extras.map(function (t) { return '✓ ' + t; }).join('     '), '600', IN, 28, 17, 1000, 1); g.fillStyle = '#E2EEF6'; g.textAlign = 'center'; g.fillText(e.ls[0], W / 2, yBarra - 22); g.textAlign = 'left'; }
    var xb = 190, wb = 700;
    if (d.precio) {
      var fp = ajustar(g, d.precio, '700', SG, d.antes ? 54 : 66, 30, 420, 1);
      g.fillStyle = '#FFFFFF'; redondo(g, 40, yBarra, 480, hBarra, 28); g.fill(); g.textAlign = 'center';
      if (d.antes) { g.font = '500 28px ' + IN; var wa = g.measureText(d.antes).width; g.textAlign = 'left'; tachado(g, d.antes, 280 - wa / 2, yBarra + 34, '#7A8C99'); g.textAlign = 'center'; }
      g.font = '700 ' + fp.t + 'px ' + SG; g.fillStyle = '#0B5E8C'; g.fillText(d.precio, 280, yBarra + (d.antes ? 88 : 75)); g.textAlign = 'left';
      xb = 544; wb = 496;
    }
    g.fillStyle = '#0EA5E9'; redondo(g, xb, yBarra, wb, hBarra, 52); g.fill();
    var cta = ajustar(g, (d.cta || 'Pídalo hoy') + '  ›', '700', SG, 46, 22, wb - 50, 1); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(cta.ls[0], xb + wb / 2, yBarra + 68); g.textAlign = 'left';
  }

  /* ---------- anuncio 1:1 ---------- */
  // La imagen generada va ENTERA en su propio cuadro: ningún texto cae encima y nada se recorta. No depende de adivinar dónde
  // está el producto: una caja parcial del revisor ya tapaba y cortaba productos.
  var CUADRO = { x: 22, y: 318, lado: 740 };
  function fondo(g, img, W) { g.save(); g.filter = 'blur(40px) brightness(.32)'; g.drawImage(img, -90, -90, W + 180, W + 180); g.restore(); }
  function enCuadro(g, img, cuadro) {
    var q = cuadro || CUADRO, S = q.lado, x = q.x, y = q.y, k = Math.min(S / img.naturalWidth, S / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    g.save(); redondo(g, x + (S - w) / 2, y + (S - h) / 2, w, h, 18); g.clip(); g.drawImage(img, x + (S - w) / 2, y + (S - h) / 2, w, h); g.restore();
  }
  function anuncio(base, d, caja, logoSrc) {
    return Promise.all([FUENTES, cargarImg(base), logoSrc ? cargarImg(logoSrc) : null]).then(function (r) {
      var img = r[1], logo = r[2], W = 1080, c = lienzo(W, W), g = c.getContext('2d');
      g.fillStyle = '#07111C'; g.fillRect(0, 0, W, W);
      fondo(g, img, W);
      var todos = nodosDe(d), titular = d.titular || d.beneficios[0] || d.nombre, ancho = d.off ? 830 : 1000;
      var nodos = todos.filter(function (b) { return b !== titular; }).slice(0, 3), limpio = !nodos.length && !d.regalia;
      if (!limpio) enCuadro(g, img);
      g.textBaseline = 'alphabetic';
      logoEn(g, logo, d, 40, 84, '#E8F1F7');
      insignia(g, d.off, 970, 118, 76);
      if (limpio) { anuncioLimpio(g, img, d, logo, titular); return c; }
      var f = ajustar(g, titular, '700', SG, 66, 40, ancho, 2);
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14;
      g.fillStyle = '#FFFFFF'; f.ls.forEach(function (l, i) { g.fillText(l, 40, 164 + i * f.t * 1.06); });
      var y = 164 + (f.ls.length - 1) * f.t * 1.06;
      if (titular !== d.nombre) { var sn = ajustar(g, d.nombre, '600', IN, 30, 24, ancho, 1); g.fillStyle = '#A9DCF7'; g.fillText(sn.ls[0], 40, y + 50); }
      g.shadowBlur = 0;
      // Columna derecha, fuera del cuadro del producto.
      var cx = 782, cw = 276, ny = CUADRO.y + 6;
      if (d.regalia) {
        var rg = ajustar(g, '🎁 ' + d.regalia, '700', IN, 25, 18, cw - 30, 2), hr = rg.ls.length * rg.t * 1.25 + 24;
        g.fillStyle = '#FDE68A'; redondo(g, cx, ny, cw, hr, 20); g.fill(); g.fillStyle = '#5B3A00'; rg.ls.forEach(function (l, i) { g.fillText(l, cx + 16, ny + 12 + rg.t + i * rg.t * 1.25); }); ny += hr + 12;
      }
      var abajo = 1056, extras = (d.extras || []).slice(0, 2);
      extras.slice().reverse().forEach(function (t) { var e = ajustar(g, '✓ ' + t, '600', IN, 23, 16, cw, 1); g.fillStyle = '#E2EEF6'; g.fillText(e.ls[0], cx, abajo - 6); abajo -= 34; });
      var bh = 74, by = abajo - bh - (extras.length ? 6 : 0);
      g.fillStyle = '#0EA5E9'; redondo(g, cx, by, cw, bh, 37); g.fill();
      var cta = ajustar(g, (d.cta || 'Pídalo hoy') + '  ›', '700', SG, 34, 20, cw - 34, 1); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(cta.ls[0], cx + cw / 2, by + 49); g.textAlign = 'left';
      var tope = by - 14;
      if (d.precio) {
        var fp = ajustar(g, d.precio, '700', SG, 64, 30, cw - 30, 1), alto = d.antes ? 140 : 104, py = tope - alto;
        g.fillStyle = '#FFFFFF'; redondo(g, cx, py, cw, alto, 22); g.fill();
        if (d.antes) { g.font = '500 29px ' + IN; tachado(g, d.antes, cx + 16, py + 44, '#7A8C99'); }
        g.font = '700 ' + fp.t + 'px ' + SG; g.fillStyle = '#0B5E8C'; g.fillText(d.precio, cx + 16, py + alto - 28);
        tope = py - 14;
      }
      // Nodos con ícono, unidos al borde del cuadro, nunca encima del producto.
      var paso = Math.min(150, (tope - ny) / Math.max(1, nodos.length)), borde = CUADRO.x + CUADRO.lado, inicio = ny + Math.max(0, (tope - ny - paso * nodos.length) / 2);
      nodos.forEach(function (t, i) {
        var cy = inicio + paso * (i + 0.5);
        g.strokeStyle = 'rgba(125,211,252,.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(borde + 4, cy); g.lineTo(cx + 6, cy); g.stroke();
        g.fillStyle = '#7DD3FC'; g.beginPath(); g.arc(borde + 5, cy, 5, 0, 7); g.fill();
        icono(g, iconoDe(t), cx + 28, cy, 26, '#0EA5E9', '#FFFFFF');
        var l = ajustar(g, t, '600', IN, 26, 18, cw - 66, 3); g.fillStyle = '#FFFFFF';
        l.ls.forEach(function (x, j) { g.fillText(x, cx + 64, cy + l.t * 0.35 + (j - (l.ls.length - 1) / 2) * l.t * 1.18); });
      });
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
      // Dos píxeles seguidos: el ruido suelto no cuenta, lo casi blanco del producto sí.
      if (m < (umbral > 255 ? 256 : fondo - 4) && (xx + 1 >= W || Math.min(p[i + 4], p[i + 5], p[i + 6]) < (umbral > 255 ? 256 : fondo - 4))) { if (xx < x0) x0 = xx; if (yy < y0) y0 = yy; if (xx > x1) x1 = xx; if (yy > y1) y1 = yy; }
    }
    g.putImageData(d, 0, 0);
    if (x1 < 0 || (x1 - x0) < W * 0.15 || (y1 - y0) < H * 0.15) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
    var aire = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
    x0 = Math.max(0, x0 - aire); y0 = Math.max(0, y0 - aire); x1 = Math.min(W - 1, x1 + aire); y1 = Math.min(H - 1, y1 + aire);
    return { c: c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  // Tira con las fotos de la tienda: enteras, cada una en su tarjeta.
  function tiraDeFotos(g, fotos, y, alto) {
    g.fillStyle = '#12395A'; g.font = '700 38px ' + SG; g.fillText('Fotos del producto', 60, y + 40);
    var n = fotos.length, w = n === 1 ? 640 : (960 - (n - 1) * 18) / n, x = n === 1 ? 220 : 60, h = alto - 76;
    fotos.forEach(function (f) {
      var k = Math.min((w - 16) / f.naturalWidth, (h - 16) / f.naturalHeight), fw = f.naturalWidth * k, fh = f.naturalHeight * k;
      g.fillStyle = '#F2F7FA'; redondo(g, x, y + 62, w, h, 22); g.fill();
      g.save(); redondo(g, x + (w - fw) / 2, y + 62 + (h - fh) / 2, fw, fh, 14); g.clip(); g.drawImage(f, x + (w - fw) / 2, y + 62 + (h - fh) / 2, fw, fh); g.restore();
      x += w + 18;
    });
  }
  function infografia(base, d, logoSrc) {
    var reales = Promise.all((d.reales || []).slice(0, 3).map(function (u) { return cargarImg(u).catch(function () { return null; }); }));
    return Promise.all([FUENTES, cargarImg(base), logoSrc ? cargarImg(logoSrc) : null, reales]).then(function (r) {
      var fotos = r[3].filter(Boolean);
      var img = r[1], logo = r[2], W = 1080, H = 1920, c = lienzo(W, H), g = c.getContext('2d');
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); g.fillStyle = '#0EA5E9'; g.fillRect(0, 0, W, 14);
      logoEn(g, logo, d, 60, 96, '#1B4F72');
      insignia(g, d.off, 960, 128, 76);
      var anchoT = d.off ? 790 : 960;
      // Sin beneficios escritos, 3 o más datos de la ficha pasan a la columna. Con menos de 3 nodos la columna quedaría hueca:
      // el producto va al centro y grande, y lo poco que haya va en franjas debajo.
      var ben = (d.beneficios || []).slice(0, 5), ficha = (d.ficha || []).slice(0, 6), ideal = (d.idealPara || []).slice(0, 3), extras = (d.extras || []).slice(0, 3);
      if (!ben.length && ficha.length >= 3) { ben = ficha.slice(0, 5).map(function (x) { return x.n + ': ' + x.v; }); ficha = ficha.slice(5); }
      var solo = ben.length < 3, franjas = solo ? ben : [];
      if (solo) ben = [];
      var f = ajustar(g, d.nombre, '700', SG, solo ? 108 : 82, 50, anchoT, 3); g.fillStyle = '#12395A';
      f.ls.forEach(function (l, i) { g.fillText(l, 60, 208 + i * f.t * 1.06); });
      var yT = 208 + (f.ls.length - 1) * f.t * 1.06;
      if (d.titular && d.titular !== d.nombre) { var tt = ajustar(g, d.titular, '600', IN, 40, 28, anchoT, 1); g.fillStyle = '#0B7DBB'; yT += 60; g.fillText(tt.ls[0], 60, yT); }
      yT += 30; g.fillStyle = '#0EA5E9'; g.fillRect(60, yT, 150, 8);
      var arriba = yT + 36;
      // ---- Se mide de abajo hacia arriba para que no queden huecos ----
      var hPie = 74, hCta = 118, hPrecio = d.precio ? (solo ? 186 : 150) : 0, hConf = extras.length ? 112 : 0, hIdeal = ideal.length ? 132 : 0, hFicha = ficha.length ? 74 + Math.ceil(ficha.length / 2) * 96 : 0, hReg = d.regalia ? 80 : 0;
      var fijo = hPie + hCta + hPrecio + hConf + hIdeal + hFicha + hReg + franjas.length * 92;
      var hFotos = fotos.length && (d.beneficios || []).length + (d.ficha || []).length < 3 ? Math.max(0, Math.min(420, H - fijo - arriba - 640)) : 0;
      if (hFotos < 240) hFotos = 0;
      var abajo = H - (fijo + hFotos);
      var altoP = abajo - arriba - 20;
      // RIGHT SIDE: producto entero, sin recortar.
      var pr = limpiarBlanco(img), bx = solo ? 70 : 430, bw = solo ? W - 140 : W - bx - 40, k = Math.min(bw / pr.w, (solo ? altoP - 70 : altoP) / pr.h), pw = pr.w * k, ph = pr.h * k, px = bx + (bw - pw) / 2, py = arriba + (altoP - ph) / 2;
      var radio = Math.min(bw * 0.62, altoP / 2), hx = px + pw / 2, hy = py + ph / 2, halo = g.createRadialGradient(hx, hy, 20, hx, hy, radio); halo.addColorStop(0, '#DDF0FB'); halo.addColorStop(1, '#FFFFFF');
      if (solo) {
        // Escenario a todo lo ancho, para que alrededor del producto no quede una hoja en blanco.
        halo = g.createRadialGradient(hx, hy, 40, hx, hy, Math.max(560, altoP * 0.7)); halo.addColorStop(0, '#FFFFFF'); halo.addColorStop(1, '#CFE9F9');
        g.fillStyle = halo; redondo(g, 40, arriba, W - 80, altoP, 40); g.fill();
      } else { g.fillStyle = halo; g.beginPath(); g.arc(hx, hy, radio, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'multiply'; g.drawImage(pr.c, pr.x, pr.y, pr.w, pr.h, px, py, pw, ph); g.globalCompositeOperation = 'source-over';
      // LEFT COLUMN: nodos con icono unidos al producto.
      var paso = Math.min(190, altoP / Math.max(1, ben.length)), yb = arriba + (altoP - paso * ben.length) / 2 + paso / 2;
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
      franjas.forEach(function (t) {
        g.fillStyle = '#E6F4FB'; redondo(g, 60, y + 8, 960, 76, 38); g.fill(); icono(g, iconoDe(t), 102, y + 46, 28, '#0B7DBB', '#FFFFFF');
        var l = ajustar(g, t, '600', IN, 35, 24, 840, 1); g.fillStyle = '#0F2233'; g.fillText(l.ls[0], 148, y + 46 + l.t * 0.35); y += 92;
      });
      if (hFotos) { tiraDeFotos(g, fotos, y, hFotos); y += hFotos; }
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
        var tp = solo ? 138 : 108;
        g.font = '700 ' + tp + 'px ' + SG; var wp = g.measureText(d.precio).width, wa = 0;
        if (d.antes) { g.font = '500 48px ' + IN; wa = g.measureText(d.antes).width + 36; }
        var xx = (W - wp - wa) / 2;
        if (d.antes) { g.font = '500 48px ' + IN; tachado(g, d.antes, xx, y + tp + 4, '#7A8C99'); xx += wa; }
        g.font = '700 ' + tp + 'px ' + SG; g.fillStyle = '#0B5E8C'; g.fillText(d.precio, xx, y + tp + 10); y += hPrecio;
      }
      g.fillStyle = '#0EA5E9'; redondo(g, 150, y + 14, 780, 92, 46); g.fill();
      var cta = ajustar(g, (d.cta || 'Pídalo hoy') + '  ›', '700', SG, 44, 28, 720, 1); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(cta.ls[0], W / 2, y + 75);
      if (logo) { var tn = ajustar(g, d.tienda, '600', IN, 30, 22, 900, 1); g.fillStyle = '#12395A'; g.fillText(tn.ls[0], W / 2, H - 28); } g.textAlign = 'left';
      return c;
    });
  }

  window.Piezas = { anuncio: anuncio, infografia: infografia, cargarImg: cargarImg, CUADRO: CUADRO };
})();
