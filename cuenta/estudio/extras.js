/* Studio, 22-dic: margen y precio sugerido, igual al del servidor, y el logo real encima de la imagen terminada. */
(function (raiz) {
  var S = { CRC: { anuncio: 3300, envio: 1000, devolucionPct: 14, costoDevolucion: 2900, ganancia: 2000, umbral: 8500 }, USD: { anuncio: 6.5, envio: 2, devolucionPct: 14, costoDevolucion: 6, ganancia: 4, umbral: 17 } };
  function bonito(n, m) { return m === 'CRC' ? Math.max(900, Math.ceil((n + 100) / 1000) * 1000 - 100) : Math.max(0.99, Math.ceil(n) - 0.01); }
  function gastos(costo, m) { var s = S[m], r = s.devolucionPct / 100; return (s.anuncio + r * s.costoDevolucion / (1 - r)) * Math.min(1, costo / s.umbral) + s.envio; }
  /** Precio sugerido, el mínimo para no perder y lo que queda con el precio escrito. */
  function margen(costo, precio, m) {
    if (!(costo > 0)) return null;
    var g = gastos(costo, m), minimo = bonito(costo + g + S[m].ganancia, m), sugerido = Math.max(minimo, bonito(costo * 2, m)), p = precio > 0 ? precio : sugerido, queda = p - costo - g;
    return { gastos: g, minimo: minimo, sugerido: sugerido, precio: p, queda: queda, pct: Math.round(queda / p * 100) };
  }
  function cargar(src) { return new Promise(function (ok, mal) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { ok(i); }; i.onerror = function () { mal(new Error('No se pudo abrir la imagen.')); }; i.src = src; }); }
  function luz(g, x, y, w, h) { var d = g.getImageData(x, y, w, h).data, s = 0, n = 0; for (var i = 0; i < d.length; i += 16) { var a = d[i + 3] / 255; s += (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * a; n += a; } return n ? s / n : 128; }
  /** Pone el logo en la esquina de arriba a la izquierda. Si no contrasta con el fondo, lleva una placa clara u oscura detrás. */
  function ponerLogo(url, logo, pieza) {
    return Promise.all([cargar(url), cargar(logo)]).then(function (r) {
      var img = r[0], l = r[1], W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = W; c.height = H; g.drawImage(img, 0, 0);
      var k = Math.min(W * 0.3 / l.naturalWidth, (pieza === 'anuncio' ? H * 0.085 : H * 0.055) / l.naturalHeight), w = Math.max(1, Math.round(l.naturalWidth * k)), h = Math.max(1, Math.round(l.naturalHeight * k)), x = Math.round(W * 0.045), y = Math.round(W * 0.045);
      var t = document.createElement('canvas'), tg = t.getContext('2d'); t.width = w; t.height = h; tg.drawImage(l, 0, 0, w, h);
      var tono = luz(tg, 0, 0, w, h), fondo = luz(g, x, y, w, h);
      if (Math.abs(tono - fondo) < 85) {
        var p = Math.round(W * 0.014); g.fillStyle = tono < 140 ? 'rgba(255,255,255,.94)' : 'rgba(8,18,28,.86)';
        g.beginPath(); if (g.roundRect) g.roundRect(x - p, y - p, w + 2 * p, h + 2 * p, p); else g.rect(x - p, y - p, w + 2 * p, h + 2 * p); g.fill();
      }
      g.imageSmoothingQuality = 'high'; g.drawImage(l, x, y, w, h);
      return c;
    });
  }
  /** Medidas por plataforma. `de` = de cuál pieza sale. Todo se arma en el navegador: no gasta créditos. */
  var PLATAFORMAS = [
    { k: 'feed', n: 'Facebook e Instagram', d: 'Publicación, 4:5', de: 'anuncio', w: 1080, h: 1350 },
    { k: 'historias', n: 'Historias y Reels', d: 'Vertical, 9:16', de: 'anuncio', w: 1080, h: 1920 },
    { k: 'tiktok', n: 'TikTok', d: 'Vertical, 9:16', de: 'anuncio', w: 1080, h: 1920, sube: 0.06 },
    { k: 'marketplace', n: 'Marketplace', d: 'Cuadrada, 1:1', de: 'anuncio', w: 1080, h: 1080 },
    { k: 'web', n: 'Google y su página', d: 'Horizontal, 1.91:1', de: 'anuncio', w: 1200, h: 628 },
    { k: 'whatsapp', n: 'WhatsApp', d: 'Estado y chat, 9:16', de: 'infografia', w: 1080, h: 1920 }
  ];
  /** Pone la pieza completa, sin cortarle nada, y llena lo que sobra con su mismo fondo desenfocado. */
  function adaptar(url, f) {
    return cargar(url).then(function (img) {
      var W = f.w, H = f.h, c = document.createElement('canvas'), g = c.getContext('2d'), iw = img.naturalWidth, ih = img.naturalHeight; c.width = W; c.height = H;
      var chico = document.createElement('canvas'), cg = chico.getContext('2d'); chico.width = 36; chico.height = Math.max(1, Math.round(36 * H / W));
      var kc = Math.max(chico.width / iw, chico.height / ih); cg.imageSmoothingQuality = 'high'; cg.drawImage(img, (chico.width - iw * kc) / 2, (chico.height - ih * kc) / 2, iw * kc, ih * kc);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if ('filter' in g) g.filter = 'blur(' + Math.round(W * 0.03) + 'px)'; g.drawImage(chico, -W * 0.08, -H * 0.08, W * 1.16, H * 1.16); if ('filter' in g) g.filter = 'none';
      var k = Math.min(W / iw, H / ih), w = Math.round(iw * k), h = Math.round(ih * k), x = Math.round((W - w) / 2), y = Math.round((H - h) / 2 - H * (f.sube || 0));
      if (h < H - 8 || w < W - 8) { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = Math.round(W * 0.03); g.fillStyle = '#000'; g.fillRect(x, y, w, h); g.restore(); }
      g.drawImage(img, x, y, w, h);
      return c;
    });
  }
  var E = { PLATAFORMAS: PLATAFORMAS, adaptar: adaptar, margen: margen, gastos: gastos, ponerLogo: ponerLogo };
  if (typeof module === 'object' && module.exports) module.exports = E; else raiz.Extras = E;
})(typeof window === 'object' ? window : this);
