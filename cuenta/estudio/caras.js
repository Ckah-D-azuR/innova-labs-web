/* Retouch: la identidad nunca depende de la IA. Se detectan las caras en la foto original (completa y por pedazos, para fotos de
   grupo), se emparejan con las del retoque por posición y tamaño, se pega encima la cara ORIGINAL alineada por ojos, nariz y boca,
   a la resolución de la foto original, y se mide el parecido. Si algo no calza, no se entrega. */
(function () {
  'use strict';
  var CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  var MODELOS = 'https://storage.googleapis.com/mediapipe-models';
  var motor = null;
  function cargar() {
    if (motor) return motor;
    motor = import(CDN + '/vision_bundle.mjs').then(function (v) {
      return v.FilesetResolver.forVisionTasks(CDN + '/wasm').then(function (fs) {
        return Promise.all([
          v.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: MODELOS + '/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' }, runningMode: 'IMAGE', minDetectionConfidence: 0.5 }),
          v.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: MODELOS + '/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true })
        ]);
      });
    }).then(function (x) { return { detector: x[0], segmentador: x[1] }; });
    motor.catch(function () { motor = null; });
    return motor;
  }
  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function iou(a, b) { var x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), i = x * y; return i / (a.w * a.h + b.w * b.h - i || 1); }

  // Detecta en la foto entera y en pedazos solapados: así salen también las caras pequeñas o lejanas.
  function detectar(m, cv) {
    var W = cv.width, H = cv.height, hallazgos = [];
    function en(x, y, w, h, min) {
      var k = Math.min(1, 960 / Math.max(w, h)), t = lienzo(w * k, h * k); t.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, t.width, t.height);
      m.detector.detect(t).detections.forEach(function (d) {
        var s = d.categories && d.categories[0] ? d.categories[0].score : 1; if (s < min) return;
        var b = d.boundingBox;
        hallazgos.push({ x: x + b.originX / k, y: y + b.originY / k, w: b.width / k, h: b.height / k, s: s, p: (d.keypoints || []).slice(0, 4).map(function (q) { return { x: x + q.x * w, y: y + q.y * h }; }) });
      });
    }
    en(0, 0, W, H, 0.5);
    [2, 3].concat(Math.max(W, H) > 2000 ? [4] : []).forEach(function (n) {
      var w = W / (n * 0.75 + 0.25), h = H / (n * 0.75 + 0.25);
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) en(i * w * 0.75, j * h * 0.75, w, h, 0.65);
    });
    hallazgos.sort(function (a, b) { return b.s - a.s; });
    var quedan = [];
    hallazgos.forEach(function (f) { if (f.p.length === 4 && f.w > 14 && !quedan.some(function (q) { return iou(q, f) > 0.25; })) quedan.push(f); });
    return quedan;
  }

  /** Empareja por posición y tamaño. `principales` son las que no pueden faltar. PURA. */
  function emparejar(orig, ret, quitando) {
    var mayor = orig.reduce(function (m, f) { return Math.max(m, f.w * f.h); }, 0), libres = ret.slice(), pares = [], faltan = 0, quitadas = 0;
    orig.slice().sort(function (a, b) { return b.w * b.h - a.w * a.h; }).forEach(function (o) {
      var mejor = -1, dist = 1e9;
      libres.forEach(function (r, i) {
        var d = Math.hypot((r.x + r.w / 2) - (o.x + o.w / 2), (r.y + r.h / 2) - (o.y + o.h / 2)) / o.w, k = r.w / o.w;
        if (d < 0.7 && k > 0.65 && k < 1.5 && d < dist) { dist = d; mejor = i; }
      });
      if (mejor >= 0) pares.push({ o: o, r: libres.splice(mejor, 1)[0] });
      else if (quitando && o.w * o.h < mayor * 0.35) quitadas++;
      else faltan++;
    });
    var inventadas = libres.filter(function (r) { return r.w * r.h > mayor * 0.2; }).length;
    return { pares: pares, faltan: faltan, quitadas: quitadas, inventadas: inventadas };
  }

  /** Giro, escala y traslado que llevan los puntos `a` sobre los puntos `b` (mínimos cuadrados). PURA. */
  function semejanza(a, b) {
    var n = a.length, ax = 0, ay = 0, bx = 0, by = 0;
    for (var i = 0; i < n; i++) { ax += a[i].x / n; ay += a[i].y / n; bx += b[i].x / n; by += b[i].y / n; }
    var p = 0, q = 0, d = 0;
    for (var j = 0; j < n; j++) { var x = a[j].x - ax, y = a[j].y - ay, u = b[j].x - bx, v = b[j].y - by; p += x * u + y * v; q += x * v - y * u; d += x * x + y * y; }
    var c = p / d, s = q / d;
    return { a: c, b: s, c: -s, d: c, e: bx - c * ax + s * ay, f: by - s * ax - c * ay, escala: Math.hypot(c, s), giro: Math.atan2(s, c) };
  }

  // Máscaras del segmentador: 0 fondo, 1 pelo, 2 piel del cuerpo, 3 piel de la cara, 4 ropa, 5 accesorios (lentes, gorra).
  function segmentar(m, cv) {
    var r = m.segmentador.segment(cv), ms = r.confidenceMasks, w = ms[0].width, h = ms[0].height, c = ms.map(function (x) { return x.getAsFloat32Array().slice(); });
    ms.forEach(function (x) { x.close(); });
    return { w: w, h: h, c: c, de: function (clases, x, y, W, H) { var i = Math.min(w - 1, (x / W * w) | 0), j = Math.min(h - 1, (y / H * h) | 0), k = j * w + i, s = 0; for (var n = 0; n < clases.length; n++) s += c[clases[n]][k]; return s; } };
  }

  function estadistica(px, mascara) { var s = [0, 0, 0], s2 = [0, 0, 0], n = 0; for (var i = 0; i < px.length; i += 4) { var w = mascara[i >> 2]; if (w < 0.6 || px[i + 3] < 200) continue; for (var c = 0; c < 3; c++) { s[c] += px[i + c]; s2[c] += px[i + c] * px[i + c]; } n++; } return [0, 1, 2].map(function (c) { var mu = s[c] / Math.max(1, n); return { mu: mu, sd: Math.sqrt(Math.max(1, s2[c] / Math.max(1, n) - mu * mu)) }; }); }

  /** Correlación de grises dentro del óvalo: 1 es idéntica salvo la luz. PURA. */
  function parecido(a, b, m) {
    var n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (var i = 0; i < m.length; i++) {
      if (m[i] < 0.95) continue;
      var x = a[i * 4] * 0.3 + a[i * 4 + 1] * 0.59 + a[i * 4 + 2] * 0.11, y = b[i * 4] * 0.3 + b[i * 4 + 1] * 0.59 + b[i * 4 + 2] * 0.11;
      n++; sa += x; sb += y; saa += x * x; sbb += y * y; sab += x * y;
    }
    if (n < 30) return 0;
    var va = saa - sa * sa / n, vb = sbb - sb * sb / n;
    if (va < 1e-3 || vb < 1e-3) return va < 1e-3 && vb < 1e-3 ? 1 : 0;
    return (sab - sa * sb / n) / Math.sqrt(va * vb);
  }

  /**
   * Parecido de dos recortes ya alineados: la peor de dos medidas. La forma, por correlación de grises. El color, por bloques:
   * un cambio de color en un solo lugar, como la boca, baja la nota aunque el resto sea idéntico. PURA.
   */
  function comparar(a, b, m, w, h) {
    var forma = parecido(a, b, m), B = 6, ref = [0, 0], n = 0, bloques = [];
    for (var k = 0; k < B * B; k++) bloques.push([0, 0, 0]);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = y * w + x; if (m[i] < 0.95) continue;
      var p = i * 4, u = (a[p] - a[p + 1]) - (b[p] - b[p + 1]), v = (a[p + 2] - a[p + 1]) - (b[p + 2] - b[p + 1]);
      var q = bloques[Math.min(B - 1, y * B / h | 0) * B + Math.min(B - 1, x * B / w | 0)]; q[0] += u; q[1] += v; q[2]++; ref[0] += u; ref[1] += v; n++;
    }
    if (!n) return 0;
    var peor = 0; bloques.forEach(function (q) { if (q[2] > n / 150) peor = Math.max(peor, Math.hypot(q[0] / q[2] - ref[0] / n, q[1] / q[2] - ref[1] / n)); });
    return Math.min(forma, 1 - Math.max(0, peor - 8) / 120);
  }

  /**
   * Medida independiente del pegado: se vuelven a detectar las caras en la foto FINAL y cada una se compara con el archivo
   * original, alineada con los puntos recién detectados. Devuelve el peor parecido, o 0 si alguna cara no aparece.
   */
  function medirCaras(m, original, final, pares) {
    var finales = detectar(m, final), e = emparejar(pares.map(function (p) { return p.o; }), finales, false), minimo = 1;
    if (e.faltan) return 0;
    e.pares.forEach(function (par) {
      var o = par.o, N = 96, T = semejanza(o.p, par.r.p), cx = par.r.x + par.r.w / 2, cy = par.r.y + par.r.h / 2, lado = par.r.w * 0.9, k = N / lado, mejor = 0;
      var m1 = new Float32Array(N * N); for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) m1[y * N + x] = Math.hypot((x - N / 2) / (N * 0.47), (y - N * 0.54) / (N * 0.47)) < 1 ? 1 : 0;
      var f = lienzo(N, N), fg = f.getContext('2d'); fg.drawImage(final, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, N, N); var fd = fg.getImageData(0, 0, N, N).data;
      var paso = Math.max(1, par.r.w * 0.012);
      // El detector tiembla uno o dos pixeles: se busca el mejor calce cercano antes de juzgar.
      [-2, -1, 0, 1, 2].forEach(function (dx) { [-2, -1, 0, 1, 2].forEach(function (dy) { [0.98, 1, 1.02].forEach(function (s) {
        var c = lienzo(N, N), g = c.getContext('2d'); g.setTransform(k * s, 0, 0, k * s, N / 2 - (cx + dx * paso) * k * s, N / 2 - (cy + dy * paso) * k * s); g.transform(T.a, T.b, T.c, T.d, T.e, T.f); g.drawImage(original, 0, 0);
        mejor = Math.max(mejor, comparar(fd, g.getImageData(0, 0, N, N).data, m1, N, N));
      }); }); });
      minimo = Math.min(minimo, mejor);
    });
    return minimo;
  }
  var PARECIDO_MINIMO = 0.9;
  function medir(original, final) { return cargar().then(function (m) { var o = detectar(m, original), e = emparejar(o, detectar(m, final), false); return o.length ? medirCaras(m, original, final, o.map(function (x) { return { o: x }; })) : 0; }); }

  // Pega una cara original sobre el lienzo del retoque. Devuelve el parecido medido DESPUÉS de pegar.
  function pegar(m, original, final, par) {
    var o = par.o, T = semejanza(o.p, par.r.p);
    if (Math.abs(T.giro) > 0.3 || T.escala < 0.65 || T.escala > 1.5) return { ok: false, motivo: 'la cara cambió de posición' };
    // Zona de trabajo en la foto final.
    var cx = o.x + o.w / 2, cy = o.y + o.h * 0.45, rx = o.w * 0.78, ry = o.h * 0.98;
    var X = T.a * cx + T.c * cy + T.e, Y = T.b * cx + T.d * cy + T.f, R = Math.max(rx, ry) * T.escala * 1.35;
    var x0 = Math.max(0, Math.floor(X - R)), y0 = Math.max(0, Math.floor(Y - R)), x1 = Math.min(final.width, Math.ceil(X + R)), y1 = Math.min(final.height, Math.ceil(Y + R)), w = x1 - x0, h = y1 - y0;
    if (w < 8 || h < 8) return { ok: false, motivo: 'la cara quedó fuera de la foto' };
    // La cara original, ya alineada, sola en su capa.
    var capa = lienzo(w, h), g = capa.getContext('2d'); g.imageSmoothingQuality = 'high'; g.setTransform(T.a, T.b, T.c, T.d, T.e - x0, T.f - y0); g.drawImage(original, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    var seg = segmentar(m, capa);
    var inv = 1 / (T.a * T.d - T.b * T.c), mask = new Float32Array(w * h), nucleo = new Float32Array(w * h), cubre = 0, ovalo = 0;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var u = i + x0 - T.e, v = j + y0 - T.f, ox = (T.d * u - T.c * v) * inv, oy = (-T.b * u + T.a * v) * inv;
      var d = Math.hypot((ox - cx) / rx, (oy - cy) / ry), k = j * w + i;
      var dn = Math.hypot((ox - (o.x + o.w / 2)) / (o.w * 0.42), (oy - (o.y + o.h * 0.55)) / (o.h * 0.46));
      nucleo[k] = dn < 1 ? 1 : 0;
      if (d >= 1.12) continue;
      var persona = Math.min(1, seg.de([1, 3, 5], i, j, w, h));       // pelo, cara y accesorios según la silueta
      var forma = d < 0.7 ? 1 : Math.max(0, (1.12 - d) / 0.42);
      mask[k] = Math.max(dn < 1 ? 1 : dn < 1.3 ? (1.3 - dn) / 0.3 : 0, persona * forma);
      if (dn < 1) { ovalo++; if (persona > 0.5) cubre++; }
    }
    var tienesilueta = ovalo && cubre / ovalo > 0.5;
    var fg = final.getContext('2d'), antes = fg.getImageData(x0, y0, w, h), pd = g.getImageData(0, 0, w, h);
    var sp = estadistica(pd.data, nucleo), sr = estadistica(antes.data, nucleo), orig = new Uint8ClampedArray(pd.data);
    for (var q = 0; q < pd.data.length; q += 4) {
      var a = mask[q >> 2]; if (!tienesilueta) a = nucleo[q >> 2] || a * 0.6;
      if (!a || pd.data[q + 3] < 200) { pd.data[q + 3] = 0; continue; }
      for (var ch = 0; ch < 3; ch++) { var ratio = Math.min(1.15, Math.max(0.87, sr[ch].sd / sp[ch].sd)), mu = sp[ch].mu + (sr[ch].mu - sp[ch].mu) * 0.7; pd.data[q + ch] = (pd.data[q + ch] - sp[ch].mu) * ratio + mu; }
      pd.data[q + 3] = Math.round(255 * Math.min(1, a));
    }
    g.putImageData(pd, 0, 0); fg.drawImage(capa, x0, y0);
    var s = parecido(fg.getImageData(x0, y0, w, h).data, orig, nucleo);
    return { ok: s >= 0.9, parecido: s, motivo: s >= 0.9 ? '' : 'la cara no quedó igual' };
  }

  // El recorte de silueta del navegador solo es confiable en retratos de cerca: la cara tiene que ocupar buena parte del alto.
  var CARA_MINIMA_FONDO = 0.15; // con la prueba de duda del recorte detrás
  function sirveParaFondo(caras, alto) { return caras.some(function (f) { return f.h / alto >= CARA_MINIMA_FONDO; }); }
  /** Qué tan dudoso salió el recorte: pixeles a medias contra pixeles de persona. Un recorte roto tiene muchos. PURA. */
  function duda(alfas) { var medias = 0, persona = 0; for (var i = 0; i < alfas.length; i++) { if (alfas[i] > 0.15 && alfas[i] < 0.85) medias++; if (alfas[i] >= 0.5) persona++; } return persona ? medias / persona : 1; }
  var DUDA_MAXIMA = 0.22; // medido: retrato bien recortado 0,18; cuerpo entero roto 0,27; grupo 0,56
  /** De la silueta solo quedan los pedazos unidos a una cara: fuera las manchas sueltas que el modelo confunde. PURA. */
  function soloConCara(alfa, w, h, semillas) {
    var queda = new Uint8Array(w * h), pila = [];
    semillas.forEach(function (s) { for (var y = Math.max(0, s.y0 | 0); y < Math.min(h, s.y1); y++) for (var x = Math.max(0, s.x0 | 0); x < Math.min(w, s.x1); x++) if (alfa[y * w + x] >= 0.6 && !queda[y * w + x]) { queda[y * w + x] = 1; pila.push(y * w + x); } });
    while (pila.length) { var k = pila.pop(), i = k % w; [i > 0 ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w].forEach(function (n) { if (n >= 0 && n < w * h && !queda[n] && alfa[n] >= 0.6) { queda[n] = 1; pila.push(n); } }); }
    var out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var j = y * w + x, cerca = queda[j];
      for (var dy = -2; !cerca && dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w && b < h && queda[b * w + a]) { cerca = 1; break; } }
      out[j] = cerca ? alfa[j] : 0;
    }
    return out;
  }

  // Fondo de estudio: se recorta a la persona con su silueta y se pone sobre un fondo liso con luz. La persona no se toca.
  function fondoEstudio(m, cv, caras) {
    var chico = lienzo(Math.min(1024, cv.width), Math.min(1024, cv.width) * cv.height / cv.width); chico.getContext('2d').drawImage(cv, 0, 0, chico.width, chico.height);
    var seg = segmentar(m, chico), w = seg.w, h = seg.h, mk = lienzo(w, h), g = mk.getContext('2d'), d = g.createImageData(w, h), n = 0;
    if (duda(seg.c[0]) > DUDA_MAXIMA) return false;
    var persona = new Float32Array(w * h); for (var q0 = 0; q0 < w * h; q0++) persona[q0] = 1 - seg.c[0][q0];
    var limpia = soloConCara(persona, w, h, caras.map(function (f) { return { x0: f.x / cv.width * w, y0: f.y / cv.height * h, x1: (f.x + f.w) / cv.width * w, y1: (f.y + f.h) / cv.height * h }; }));
    for (var i = 0; i < w * h; i++) { var a = limpia[i]; a = a < 0.35 ? 0 : a > 0.75 ? 1 : (a - 0.35) / 0.4; d.data[i * 4 + 3] = Math.round(a * 255); if (a > 0.5) n++; }
    if (n < w * h * 0.04 || n > w * h * 0.95) return false;
    g.putImageData(d, 0, 0);
    var p = lienzo(cv.width, cv.height), q = p.getContext('2d'); q.drawImage(cv, 0, 0); q.globalCompositeOperation = 'destination-in'; q.filter = 'blur(' + Math.max(1, Math.round(cv.width / 900)) + 'px)'; q.imageSmoothingQuality = 'high'; q.drawImage(mk, 0, 0, cv.width, cv.height);
    var f = cv.getContext('2d'), gr = f.createRadialGradient(cv.width / 2, cv.height * 0.35, cv.width * 0.05, cv.width / 2, cv.height * 0.45, Math.max(cv.width, cv.height) * 0.85);
    gr.addColorStop(0, '#F1F2F4'); gr.addColorStop(0.55, '#C9CDD3'); gr.addColorStop(1, '#7F8792');
    f.fillStyle = gr; f.fillRect(0, 0, cv.width, cv.height); f.drawImage(p, 0, 0);
    return true;
  }

  /** Caras de la foto original, antes de gastar un crédito. */
  function mirar(original) { return cargar().then(function (m) { return detectar(m, original); }); }

  /** Arma la foto final a la resolución del original. { ok, canvas, caras, parecido } o { ok:false, motivo }. */
  function componer(original, retoqueImg, arreglos, personas) {
    personas = personas || 0;
    return cargar().then(function (m) {
      var W = original.width, H = original.height, cv = lienzo(W, H), g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
      var k = Math.max(W / retoqueImg.naturalWidth, H / retoqueImg.naturalHeight), rw = retoqueImg.naturalWidth * k, rh = retoqueImg.naturalHeight * k;
      g.drawImage(retoqueImg, (W - rw) / 2, (H - rh) / 2, rw, rh);
      var o = detectar(m, original), r = detectar(m, cv), minimo = 1, protegidas = [];
      if (arreglos.indexOf('fondo_estudio') >= 0 && !sirveParaFondo(o, H)) return { ok: false, motivo: 'el fondo de estudio solo sirve en retratos de cerca' };
      if (o.length) {
        var e = emparejar(o, r, arreglos.indexOf('quitar_personas') >= 0);
        if (e.faltan) return { ok: false, motivo: 'no pudimos ubicar todas las caras en el retoque' };
        if (e.inventadas) return { ok: false, motivo: 'el retoque agregó una cara que no estaba' };
        for (var i = 0; i < e.pares.length; i++) { var p = pegar(m, original, cv, e.pares[i]); if (!p.ok) return { ok: false, motivo: p.motivo }; }
        protegidas = e.pares;
        minimo = medirCaras(m, original, cv, protegidas);
        if (minimo < PARECIDO_MINIMO) return { ok: false, motivo: 'al revisarla, la cara no quedó igual', parecido: minimo };
      }
      if (protegidas.length < personas) return { ok: false, motivo: 'no pudimos proteger todas las caras' };
      if (arreglos.indexOf('fondo_estudio') >= 0 && !fondoEstudio(m, cv, o)) return { ok: false, motivo: 'no pudimos separar a la persona del fondo' };
      return { ok: true, canvas: cv, caras: protegidas.length, parecido: Math.floor(minimo * 1000) / 1000 };
    });
  }

  function medirFondo(cv) { return cargar().then(function (m) { var c = lienzo(Math.min(1024, cv.width), Math.min(1024, cv.width) * cv.height / cv.width); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); return duda(segmentar(m, c).c[0]); }); }
  window.Caras = { medir: medir, comparar: comparar, mirar: mirar, componer: componer, emparejar: emparejar, semejanza: semejanza, parecido: parecido, soloConCara: soloConCara, duda: duda, sirveParaFondo: sirveParaFondo, medirFondo: medirFondo };
})();
