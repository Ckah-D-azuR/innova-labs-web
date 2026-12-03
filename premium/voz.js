/* Brief y Reply: demostración de dictado. Mantenga la tecla fn (o tóquela) y vea cómo lo dictado sale limpio.
   Son ejemplos escritos de antemano: la página no graba ni manda audio. */
(function () {
  var raiz = document.querySelector('.voz-demo'); if (!raiz) return;
  var CASOS = {
    whatsapp: { app: 'WhatsApp', clase: 'wa', previo: [['', 'Hola, ¿todavía tienen el reloj T99 en negro? ¿Cuánto cuesta?']],
      dicho: 'eh dile que sí, que sí tenemos el T99 en negro, que cuesta dieciocho mil novecientos y que si me confirma hoy le llega mañana, ah y que puede pagar contra entrega',
      sale: 'Buenas tardes 😊 Sí tenemos el reloj T99 en color negro, a ₡18.900. Si me confirma hoy, le llega mañana y puede pagar contra entrega.', modo: 'reply' },
    kommo: { app: 'Kommo · Ana Solís', clase: 'wa', previo: [['', 'El pedido no me ha llegado y ya pasaron dos días']],
      dicho: 'este pídele disculpas, dile que ya revisé y el mensajero lo tiene para hoy en la tarde, y que cualquier cosa me escribe a este mismo número',
      sale: 'Doña Ana, le pido disculpas por la espera. Ya lo revisé: el mensajero lo tiene para entregárselo hoy en la tarde. Cualquier cosa, me escribe a este mismo número.', modo: 'reply' },
    gmail: { app: 'Gmail · Responder', clase: 'mail', asunto: 'Re: Cotización de 20 audífonos',
      dicho: 'mira respóndele que por veinte unidades le damos a nueve mil novecientos cada uno, que el envío va incluido en la GAM y que la oferta vale hasta el viernes, firma como Ana de Tienda Sol',
      sale: 'Buenas tardes:\n\nGracias por escribirnos. Por 20 unidades, el precio es de ₡9.900 cada una, con envío incluido dentro de la GAM. La oferta es válida hasta el viernes.\n\nQuedo atenta a su confirmación.\n\nAna, de Tienda Sol', modo: 'reply' },
    chatgpt: { app: 'ChatGPT', clase: 'ia',
      dicho: 'eh necesito que me hagas este, una descripción para el reloj T99, que sea corta, o sea para Instagram, digamos que resalte la batería de siete días y que es resistente al agua, y ponle tres hashtags',
      sale: 'Escribe una descripción corta para Instagram del reloj T99.\n- Resalta la batería de 7 días y que es resistente al agua.\n- Agrega 3 hashtags.', modo: 'brief' },
    cursor: { app: 'Cursor · tienda/checkout.ts', clase: 'ia',
      dicho: 'mira el botón de pagar en el checkout se queda pegado cuando la tarjeta falla, eh revisa por qué y que vuelva a quedar habilitado, y no toques lo del cupón',
      sale: 'El botón de pagar del checkout se queda deshabilitado cuando la tarjeta falla.\n- Revisa por qué pasa.\n- Haz que vuelva a quedar habilitado después del error.\n- No toques la lógica del cupón.', modo: 'brief' },
    claude: { app: 'Claude', clase: 'ia',
      dicho: 'ayúdame con un correo para mi proveedor, que le pido que me mande las fotos reales del producto antes del lunes, este que sea amable pero firme',
      sale: 'Redacta un correo para mi proveedor pidiéndole que me envíe las fotos reales del producto antes del lunes. Tono amable pero firme.', modo: 'brief' },
  };
  var chips = raiz.querySelectorAll('.chip'), tecla = raiz.querySelector('.tecla'), crudo = raiz.querySelector('.crudo');
  var cuerpo = raiz.querySelector('.cuerpo'), barra = raiz.querySelector('.barra span'), pas = raiz.querySelector('.pastilla');
  var ondas = pas.querySelectorAll('.ondas i'), ico = pas.querySelector('svg use');
  var caso, timers = [], anim, t0, ocupado = false, abajo = false;
  var lento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function limpiar() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(anim); }
  function despues(ms, f) { timers.push(setTimeout(f, lento ? 0 : ms)); }
  function txt(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML.replace(/\n/g, '<br>'); }

  function montar(k) {
    limpiar(); ocupado = false; abajo = false; tecla.classList.remove('abajo'); caso = CASOS[k];
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.v === k ? 'true' : 'false'); });
    barra.textContent = caso.app;
    cuerpo.className = 'cuerpo ' + caso.clase;
    var h = '';
    if (caso.asunto) h += '<div class="asunto">' + txt(caso.asunto) + '</div>';
    (caso.previo || []).forEach(function (m) { h += '<div class="b ' + m[0] + '">' + txt(m[1]) + '</div>'; });
    h += '<div class="entrada" data-ph="' + (caso.clase === 'ia' ? 'Pregunte lo que quiera…' : caso.clase === 'mail' ? 'Escriba su respuesta…' : 'Escriba un mensaje') + '"></div>';
    cuerpo.innerHTML = h;
    crudo.innerHTML = 'Mantenga apretada la tecla <b>fn</b> para dictar.';
    pas.className = 'pastilla';
  }

  function ondear() {
    var t = (performance.now() - t0) / 1000;
    ondas.forEach(function (o, i) {
      var d = (i - 6) / 6, v = 0.55 + 0.45 * Math.sin(t * 8.5 + i * 0.85), env = Math.exp(-d * d * 1.6), vol = 0.55 + 0.45 * Math.sin(t * 2.3);
      o.style.height = (3 + 18 * vol * env * v) + 'px'; o.style.opacity = 0.55 + 0.45 * env;
    });
    anim = requestAnimationFrame(ondear);
  }

  function bajar() {
    if (ocupado || abajo) return;
    montar(raiz.querySelector('.chip[aria-pressed="true"]').dataset.v);
    abajo = true; tecla.classList.add('abajo');
    pas.className = 'pastilla on'; ico.setAttribute('href', '#v-mic');
    t0 = performance.now(); ondear();
    crudo.innerHTML = '';
    var palabras = caso.dicho.split(' '), i = 0;
    (function sig() { if (i >= palabras.length || !abajo) return; crudo.innerHTML = '<b>Usted dice:</b> «' + txt(palabras.slice(0, ++i).join(' ')) + '»'; despues(55, sig); })();
    // Si suelta antes, igual se completa el ejemplo; si solo toca, se dicta solo.
    despues(palabras.length * 55 + 150, function () { if (abajo) subir(); });
  }

  function subir(soltar) {
    if (!abajo) return;
    // Un toque corto deja que el ejemplo se dicte completo; soltar después de medio segundo lo corta ahí, como la app.
    if (soltar && performance.now() - t0 < 500) return;
    abajo = false; tecla.classList.remove('abajo');
    if (ocupado) return; ocupado = true;
    crudo.innerHTML = '<b>Usted dijo:</b> «' + txt(caso.dicho) + '»';
    cancelAnimationFrame(anim);
    pas.className = 'pastilla on piensa'; ico.setAttribute('href', caso.modo === 'reply' ? '#v-burbuja' : '#v-chispa');
    ondas.forEach(function (o, i) { o.style.height = ''; o.style.animationDelay = (i * 0.07) + 's'; });
    despues(700, function () {
      var e = cuerpo.querySelector('.entrada');
      e.innerHTML = txt(caso.sale); e.classList.add('lleno');
      pas.className = 'pastilla on'; ico.setAttribute('href', '#v-ok');
      ondas.forEach(function (o) { o.style.height = '3px'; o.style.opacity = .35; });
      despues(700, function () { pas.className = 'pastilla'; ocupado = false; });
    });
  }

  chips.forEach(function (c) { c.addEventListener('click', function () { montar(c.dataset.v); }); });
  tecla.addEventListener('pointerdown', function (e) { e.preventDefault(); bajar(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { tecla.addEventListener(n, function () { subir(true); }); });
  tecla.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); bajar(); } });
  tecla.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') subir(true); });
  montar(chips[0].dataset.v);
  // Se muestra solo una vez cuando la demostración entra en pantalla.
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); despues(600, function () { bajar(); }); } }, { threshold: .5 }).observe(raiz);
})();
