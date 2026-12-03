/* Pocos datos: antes de crear se le pide a la tienda lo que falta, con preguntas cortas.
   Todo lo que se agrega lo escribe o lo marca la tienda: nada viene marcado y nada se inventa. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return String($(id).value || '').trim(); };
  var lineas = function (id) { return val(id).split(/\n|;/).map(function (s) { return s.trim(); }).filter(Boolean); };
  var fichas = function (id) { return lineas(id).filter(function (l) { var i = l.indexOf(':'); return i > 0 && l.slice(i + 1).trim(); }); };

  var DATOS = [['medida', 'Medida', '¿Cuánto mide o pesa?', 'Ejemplo: 30 cm de alto'], ['material', 'Material', '¿De qué material es?', 'Ejemplo: acero inoxidable'], ['alimentacion', 'Alimentación', '¿Cómo se carga o se conecta?', 'Ejemplo: cable USB']];
  var CHIPS = [['pago', 'Pago contra entrega'], ['envio', 'Envíos a todo el país']];

  /** Qué tiene y qué le falta a lo que se va a crear. */
  function estado(p) {
    if (p === 'studio') {
      var n = lineas('s-benef').length + fichas('s-ficha').length;
      return [
        { que: 'Nombre', hay: !!val('s-nombre'), campo: 's-nombre' },
        { que: 'Precio', hay: !!val('s-precio'), campo: 's-precio', pide: true },
        { que: n >= 3 ? 'Datos del producto' : 'Datos del producto, ' + n + ' de 3', hay: n >= 3, campo: 's-benef', pide: true },
        { que: 'Pago o envío, si lo ofrece', hay: !!val('s-conf'), campo: 's-conf' }
      ];
    }
    var d = fichas('w-ficha').length + lineas('w-trae').length;
    return [
      { que: 'Para qué sirve', hay: val('w-desc').length >= 15, campo: 'w-desc', pide: true },
      { que: 'Precio', hay: !!val('w-precio'), campo: 'w-precio', pide: true },
      { que: d >= 2 ? 'Datos y qué trae' : 'Datos y qué trae, ' + d + ' de 2', hay: d >= 2, campo: 'w-ficha', pide: true },
      { que: 'Pago, envío o garantía', hay: !!(val('w-pago') || val('w-envio') || val('w-gar')), campo: 'w-envio' },
      { que: 'WhatsApp o enlace', hay: !!(val('w-wa') || val('w-link')), campo: 'w-wa' }
    ];
  }

  function medidor(p) {
    var caja = $((p === 'studio' ? 's' : 'w') + '-fuerza'); if (!caja) return;
    var e = estado(p), listos = e.filter(function (x) { return x.hay; }).length;
    caja.innerHTML = '<p class="fino"><b>Su ' + (p === 'studio' ? 'diseño' : 'página') + ' tiene ' + listos + ' de ' + e.length + '.</b> Entre más datos ciertos, más completo queda.</p><div class="faltas">' +
      e.map(function (x) { return '<button type="button" class="falta' + (x.hay ? ' hay' : '') + '" data-ir="' + x.campo + '">' + (x.hay ? '✅ ' : '➕ ') + x.que + '</button>'; }).join('') + '</div>';
  }

  var campo = function (k, rotulo, ejemplo, extra) { return '<label>' + rotulo + '<input data-c="' + k + '" placeholder="' + ejemplo + '" ' + (extra || 'maxlength="40"') + '></label>'; };

  function formulario(p) {
    var h = '';
    if (p === 'studio') {
      if (!val('s-nombre')) h += campo('nombre', '¿Cómo se llama el producto?', 'Con su marca, si la tiene', 'maxlength="90"');
      if (!val('s-precio')) h += campo('precio', '¿Cuánto cuesta?', 'Ejemplo: 12.900', 'inputmode="decimal"');
      if (lineas('s-benef').length + fichas('s-ficha').length < 3) {
        h += campo('bueno1', '¿Qué es lo mejor del producto?', 'Pocas palabras') + campo('bueno2', '¿Qué otra cosa buena tiene?', 'Pocas palabras');
        h += DATOS.map(function (d) { return campo(d[0], d[2], d[3]); }).join('') + campo('caja', '¿Qué viene en la caja?', 'Ejemplo: cable y estuche');
      }
    } else {
      if (!val('w-wa') && !val('w-link')) h += campo('wa', '¿A cuál WhatsApp le escriben?', '8888 7777', 'inputmode="tel"');
      if (!val('w-precio')) h += campo('precio', '¿Cuánto cuesta?', 'Ejemplo: 12.900', 'inputmode="decimal"');
      if (val('w-desc').length < 15) h += '<label class="ancho">¿Para qué sirve y a quién le sirve?<textarea data-c="desc" maxlength="500" placeholder="Cuéntelo como se lo diría a un cliente"></textarea></label>';
      if (fichas('w-ficha').length + lineas('w-trae').length < 2) h += DATOS.map(function (d) { return campo(d[0], d[2], d[3]); }).join('') + campo('caja', '¿Qué viene en la caja?', 'Ejemplo: lámpara y cable', 'maxlength="90"');
      if (!val('w-gar')) h += campo('garantia', '¿Qué garantía da? Solo si da', 'Escríbala como usted la ofrece', 'maxlength="150"');
    }
    var chips = CHIPS.filter(function (c) { return p === 'studio' ? !val('s-conf') : !val(c[0] === 'pago' ? 'w-pago' : 'w-envio'); });
    return '<div class="ficha completar" role="region" aria-label="Complete los datos"><h3>✋ Antes de crear: complete lo que falta</h3>' +
      '<p class="fino">Con los datos que hay, quedaría con poca información. Conteste solo lo que sepa y sea cierto. <b>Todavía no se le cobra nada.</b></p><div class="preg">' + h + '</div>' +
      (chips.length ? '<p class="fino">Toque solo lo que usted sí ofrece:</p><div class="chips">' + chips.map(function (c) { return '<label><input type="checkbox" data-chip="' + c[0] + '"> ' + c[1] + '</label>'; }).join('') + '</div>' : '') +
      '<div class="fila acciones"><button type="button" class="btn" data-agregar>✅ Agregar y crear</button><button type="button" class="btn sec" data-asi>Crear así, con lo que hay</button></div></div>';
  }

  function sumar(id, nuevas, sep) { if (!nuevas.length) return; var a = val(id); $(id).value = (a ? a + sep : '') + nuevas.join(sep); }

  /** Pasa las respuestas a los campos del formulario. `r` son los textos y `chips` lo marcado. */
  function aplicar(p, r, chips) {
    var s = p === 'studio' ? 's' : 'w', v = function (k) { return String(r[k] || '').replace(/[\n;]+/g, ' ').trim(); };
    if (v('nombre')) $('s-nombre').value = v('nombre');
    if (v('precio')) { $(s + '-precio').value = v('precio'); if ($(s + '-precio').repintar) $(s + '-precio').repintar(); }
    sumar(s + '-ficha', DATOS.filter(function (d) { return v(d[0]); }).map(function (d) { return d[1] + ': ' + v(d[0]); }), '\n');
    if (p === 'studio') {
      sumar('s-benef', [v('bueno1'), v('bueno2')].filter(Boolean), '\n');
      if (v('caja')) sumar('s-ficha', ['Incluye: ' + v('caja')], '\n');
      sumar('s-conf', CHIPS.filter(function (c) { return chips[c[0]]; }).map(function (c) { return c[1]; }), '; ');
    } else {
      if (v('wa')) $('w-wa').value = v('wa');
      sumar('w-desc', v('desc') ? [v('desc')] : [], '\n');
      if (v('caja')) sumar('w-trae', [v('caja')], '\n');
      if (v('garantia')) $('w-gar').value = v('garantia');
      CHIPS.forEach(function (c) { if (chips[c[0]]) $(c[0] === 'pago' ? 'w-pago' : 'w-envio').value = c[1]; });
    }
    medidor(p);
  }

  /** Si falta algo importante muestra las preguntas y devuelve true. `seguir` crea. */
  function preguntar(p, caja, seguir) {
    // Con las preguntas ya a la vista, el botón de crear vale como «Agregar y crear»: lo contestado no se pierde.
    var abierto = caja.querySelector('[data-agregar]');
    if (abierto) { abierto.onclick(); return true; }
    if (!estado(p).some(function (x) { return x.pide && !x.hay; })) return false;
    caja.innerHTML = formulario(p);
    var todos = function (sel) { return [].slice.call(caja.querySelectorAll(sel)); };
    caja.querySelector('[data-agregar]').onclick = function () {
      var r = {}, c = {};
      todos('[data-c]').forEach(function (i) { r[i.getAttribute('data-c')] = i.value; });
      todos('[data-chip]').forEach(function (i) { c[i.getAttribute('data-chip')] = i.checked; });
      aplicar(p, r, c); caja.innerHTML = ''; seguir();
    };
    caja.querySelector('[data-asi]').onclick = function () { caja.innerHTML = ''; seguir(); };
    if (caja.scrollIntoView) caja.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  function iniciar() {
    ['studio', 'showcase'].forEach(function (p) {
      var panel = document.querySelector('[data-panel="' + p + '"]'); if (!panel) return;
      panel.addEventListener('input', function (ev) { if (ev.target.id) medidor(p); });
      panel.addEventListener('click', function (ev) {
        var b = ev.target.closest && ev.target.closest('[data-ir]'); if (!b) return;
        var i = $(b.getAttribute('data-ir')), d = i.closest('details'); if (d) d.open = true;
        i.scrollIntoView({ behavior: 'smooth', block: 'center' }); i.focus({ preventScroll: true });
      });
      medidor(p);
    });
  }

  window.Completar = { estado: estado, medidor: medidor, preguntar: preguntar, aplicar: aplicar, iniciar: iniciar };
})();
