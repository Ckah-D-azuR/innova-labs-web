# -*- coding: utf-8 -*-
"""Portada de Innova Labs: necesidad, solución, productos y prueba real."""

# orden del anillo 3D: id, ícono, nombre, qué hace, ruta
ANILLO = [('closer', '🤖', 'Closer', 'Vende por WhatsApp', '/closer/'), ('conciliador', '🧾', 'Conciliador', 'Revisa comprobantes', '/conciliador/'),
          ('studio', '🎨', 'Studio', 'Hace sus anuncios', '/studio/'), ('margin', '📈', 'Margin', 'Su ganancia real', '/margin/'),
          ('supply', '📦', 'Supply', 'Producto sin inventario', '/supply/'), ('concierge', '⚡', 'Concierge', 'Vende en su web', '/concierge/'),
          ('paylink', '💳', 'Paylink', 'Cobra en cuotas', '/paylink/'), ('launcher', '🚀', 'Launcher', 'Sube productos', '/launcher/'),
          ('dispatch', '🚚', 'Dispatch', 'Guías y envíos', '/dispatch/'), ('showcase', '🛍️', 'Showcase', 'Páginas de venta', '/showcase/')]

# un día en la tienda: hora, dolor, texto, producto, ruta, pantalla
DIA = [
    ('4:27 a. m.', 'Alguien quiere comprar. Todos duermen.', 'En InnovaZone, el bot contestó ese mensaje en 4 segundos. A las 4:40 la clienta escribió «Lo quiero comprar».', 'Closer y Concierge', '/closer/', 'chat'),
    ('9:15 a. m.', '«Ya le pagué, mire la foto».', '¿Es de hoy? ¿Llegó a su cuenta? ¿Ya la habían mandado? Conciliador la revisa y usted confirma la plata con un toque.', 'Conciliador', '/conciliador/', 'conciliador-1'),
    ('11:00 a. m.', 'Llegó mercadería. No hay anuncio.', 'De la foto sobre la mesa a un anuncio y una infografía listos para publicar.', 'Studio y Launcher', '/studio/', 'estudio'),
    ('3:30 p. m.', 'La tarde se va copiando guías.', 'Cada pedido con su guía. Y si la entrega falla, el cliente decide desde un enlace. Dispatch sale muy pronto.', 'Dispatch', '/dispatch/', 'dispatch-2'),
    ('9:00 p. m.', '¿Hoy ganó o perdió?', 'Lo cobrado menos producto, envío, comisión, caídos y anuncios. Con la cifra, no con la corazonada.', 'Margin', '/margin/', 'margin-1'),
]

GRUPOS = [
    ('💬', 'Vender por chat', 'El cliente le compra al que contesta primero.', 'Contestan en segundos, cotizan con envío y toman el pedido, en su WhatsApp y en su web.',
     ['Atienden de madrugada', 'La suma la hace el sistema', 'Dan seguimiento a quien no compró'], [('Closer', 'US$29 al mes · gratis hasta 50 chats', '/closer/'), ('Concierge', 'US$9 al mes', '/concierge/')], ('chat', None)),
    ('💳', 'Cobrar', 'Vender sin cobrar bien es regalar mercadería.', 'Comprobantes revisados, enlaces de pago en cuotas, pago al recibir y órdenes en Shopify.',
     ['Repetidos y dudosos a la vista', '2 a 6 cuotas sin recargo', 'La plata va directo a usted'], [('Conciliador', 'US$5 al mes', '/conciliador/'), ('Paylink', 'US$5 al mes', '/paylink/'), ('Doorstep', 'Muy pronto', '/doorstep/'), ('Bridge', 'Muy pronto', '/bridge/')], ('conciliador-1', 'paylink-1')),
    ('🎨', 'Contenido', 'Un producto sin anuncio es plata quieta.', 'Anuncios, fichas y páginas de venta hechas desde sus fotos reales. Pago único, sin mensualidad.',
     ['Sin diseñador', 'Sin precios del proveedor en sus fotos', 'Si falla, el crédito vuelve'], [('Studio', 'Desde US$2', '/studio/'), ('Launcher', 'Desde US$2', '/launcher/'), ('Showcase', 'Desde US$1', '/showcase/'), ('Retouch', 'Desde US$1', '/retouch/')], ('studio-anuncio', 'studio-info')),
    ('📊', 'Control', 'Vender mucho no es ganar.', 'La ganancia real por día, por producto y por anuncio. Y pronto, las decisiones cada mañana y las guías solas.',
     ['Cobrado contra caído', 'Anuncios que pierden, en rojo', 'Con el costo de cada producto'], [('Margin', 'US$5 al mes', '/margin/'), ('Board', 'Muy pronto', '/board/'), ('Dispatch', 'Muy pronto', '/dispatch/')], ('margin-1', 'board-1')),
    ('📦', 'Mayoreo y CRM', '¿No tiene qué vender, o no sabe a quién le vendió?', 'Productos reales de InnovaZone sin comprar inventario, y Kommo al precio oficial para ordenar cada conversación.',
     ['Desde 1 unidad con Supply', 'El paquete sin precios', 'Sus clientes en un embudo'], [('Supply', 'US$5 al mes · por mayor gratis', '/supply/'), ('Kommo', 'Desde US$25 por usuario', '/kommo/'), ('Sync', 'Muy pronto', '/sync/')], ('supply-1', 'showcase-cel')),
]


def anillo_css():
    n = len(ANILLO)
    return ''.join('<a class="orb" href="%s" style="--i:%d;--n:%d" data-id="%s"><i aria-hidden="true">%s</i><b>%s</b><small>%s</small></a>' % (r, i, n, k, ic, nom, q)
                   for i, (k, ic, nom, q, r) in enumerate(ANILLO))


def pantalla(k):
    if k == 'chat':
        return '''<div class="s-chat"><div class="s-cab"><i>IZ</i><div><b>InnovaZone</b><small>en línea</small></div></div>
<div class="s-b yo">¡Hola! Quiero más información del Perfume Árabe ASADA MYSTICAL.<time>4:27</time></div>
<div class="s-b card"><img src="/img/p-perfume.jpg" alt="Perfume árabe" loading="lazy"><b>Perfume Árabe ASADA MYSTICAL 100 ml</b><small>Paga al recibir · Envío a todo el país</small></div>
<div class="s-b yo">Lo quiero comprar<time>4:40</time></div>
<div class="s-b">📍 Para coordinar su envío, toque el botón y mándeme su <b>ubicación</b> 😊<time>4:40</time></div></div>'''
    if k == 'estudio':
        return '<div class="s-est"><figure><img src="/img/pm/studio-antes.jpg" alt="Foto casera de unos abanicos" loading="lazy"><figcaption>Su foto</figcaption></figure><figure><img src="/img/pm/studio-anuncio.jpg" alt="Anuncio hecho por Studio" loading="lazy"><figcaption>Su anuncio</figcaption></figure></div>'
    return '<img class="s-img" src="/img/pm/%s.jpg" alt="Pantalla real del producto" loading="lazy">' % k


def grupo(i, g):
    ico, nom, titulo, texto, puntos, prods, (a, b) = g
    if a == 'chat':
        vis = '<div class="pila"><div class="fono f1"><div class="isla"></div><div class="pant">%s</div></div></div>' % pantalla('chat')
    else:
        vis = '<div class="pila dos"><div class="lam f1"><img src="/img/pm/%s.jpg" alt="Pantalla real de %s" loading="lazy"></div><div class="lam f2"><img src="/img/pm/%s.jpg" alt="Otra pantalla real de %s" loading="lazy"></div></div>' % (a, nom, b, nom)
    return '''<article class="grupo%s"><div class="g-txt rv"><div class="eyebrow">%s %s</div><h3>%s</h3><p class="lead">%s</p><ul class="sellos">%s</ul>
<div class="g-prods">%s</div></div><div class="g-vis">%s</div></article>''' % (
        ' inv' if i % 2 else '', ico, nom, titulo, texto, ''.join('<li>%s</li>' % x for x in puntos),
        ''.join('<a href="%s"><b>%s</b><small>%s</small><span aria-hidden="true">→</span></a>' % (r, n, p) for n, p, r in prods), vis)


def barras():
    datos = [('Jul', 662), ('Ago', 605), ('Set', 820), ('Oct', 892), ('Nov', 959)]
    return ''.join('<div class="bar" style="--h:%.3f;--d:%.2fs"><b>%d</b><i></i><span>%s</span></div>' % (v / 959, k * .12, v, m) for k, (m, v) in enumerate(datos))


ARRANQUE = '''<section class="arr" id="arr"><div class="arr-fijo">
<div class="arr-fondo" aria-hidden="true"><i style="width:26px;height:26px;left:12%;top:18%;background:#ffb340"></i><i style="width:40px;height:40px;left:84%;top:12%;background:#0ea5e9;animation-delay:-3s"></i><i style="width:18px;height:18px;left:92%;top:70%;background:#ffd60a;animation-delay:-5s"></i><i style="width:30px;height:30px;left:45%;top:86%;background:#bf5af2;animation-delay:-7s"></i></div>
<div class="arr-escena" aria-hidden="true"><div class="arr-mundo"><div class="piso"></div><div class="cel"><div class="cel-p"><div class="cel-isla"></div><div class="cel-reloj"><small>miércoles 2 de diciembre</small>2:47</div><div class="cel-pila"></div></div></div></div></div>
<div class="arr-txt"><div class="arr-hora"><i></i>2:47 a. m. · su tienda está cerrada</div>
<div class="arr-actos">
<div class="acto on"><h2>Usted duerme. <em>Ellos no.</em></h2></div>
<div class="acto"><h2>Le compran <em>al que conteste.</em></h2><p>Si es mañana, ya le compraron a otro.</p></div>
<div class="acto ok"><h2>Closer <em>contesta.</em></h2><p>Precio, envío y pedido, en segundos.</p></div>
<div class="acto ok"><h2>Usted siga <em>durmiendo.</em></h2><div class="ctas"><a class="btn btn-p" href="/closer/">Quiero que conteste solo</a></div></div>
</div>
<div class="arr-cuenta" aria-live="off"><b class="num" id="arr-n">0</b><span id="arr-rot">clientes sin contestar</span></div>
<div class="arr-nota">Escena de ejemplo</div></div>
<div class="arr-baje" aria-hidden="true">Baje y contéstelos</div></div></section>'''

def escena(k, inv, hora, mal_t, mal_p, quien, bien_t, bien_p, href, boton):
    return '''<section class="arr esc%s" id="e-%s" data-k="%s"><div class="arr-fijo"><div class="arr-fondo" aria-hidden="true"></div>
<div class="arr-escena" aria-hidden="true"><div class="arr-mundo"><div class="piso"></div><div class="cel"><div class="cel-p"><div class="cel-isla"></div><img alt="" loading="lazy"></div></div></div></div>
<div class="arr-txt"><div class="arr-hora"><i></i>%s</div><div class="arr-actos">
<div class="acto on"><h2>%s</h2><p>%s</p></div>
<div class="acto ok"><span class="quien">%s</span><h2>%s</h2><p>%s</p><div class="ctas"><a class="btn btn-p" href="%s">%s</a></div></div></div>
<div class="arr-nota">Escena de ejemplo</div></div></div></section>''' % (' inv' if inv else '', k, k, hora, mal_t, mal_p, quien, bien_t, bien_p, href, boton)


ESCENAS = [
    ('conciliador', True, '9:15 a. m.', '¿Pagó <em>o no pagó?</em>', 'Llueven fotos. Una es repetida.', 'Conciliador', 'Revise antes <em>de entregar.</em>', 'Le marca lo que no calza.', '/conciliador/', 'Quiero revisar mis pagos'),
    ('studio', False, '11:00 a. m.', 'Llegó producto. <em>Cero anuncios.</em>', 'La caja está pagada y nadie la ha visto.', 'Studio', 'Su foto <em>ya vende.</em>', 'Anuncio e infografía, desde ₡990.', '/studio/', 'Hacer mi anuncio'),
    ('paylink', True, '2:00 p. m.', '«Así de una vez, <em>no.</em>»', 'La venta se enfría en el chat.', 'Paylink', 'Cobrado <em>en cuotas.</em>', 'Un enlace. Sin recargo.', '/paylink/', 'Cobrar en cuotas'),
    ('margin', False, '9:00 p. m.', 'Vendió mucho. <em>¿Y ganó?</em>', 'La plata se va por cinco huecos.', 'Margin', 'Esto sí <em>es suyo.</em>', 'Todo restado, día por día.', '/margin/', 'Ver mi ganancia'),
    ('supply', True, 'Mañana', 'Quiere vender. <em>No tiene qué.</em>', 'Comprar inventario es apostar la plata.', 'Supply', 'Ya tiene <em>catálogo.</em>', 'Desde 1 unidad, a su cliente.', '/supply/', 'Ver productos'),
]


PERDIDA = '''<section class="sec perdida" id="perdida"><div class="wrap"><div class="head c rv"><div class="eyebrow">Haga su cuenta</div><h2>¿Cuánta plata se le va sin contestar?</h2></div>
<b class="cuanta" id="pe-total" aria-live="polite">₡0</b><p class="al">al mes, con sus números.</p>
<div class="mandos">
<label class="campo" for="pe-c"><span>Chats sin contestar al día <output id="pe-oc">5</output></span><input type="range" id="pe-c" min="1" max="60" step="1" value="5"></label>
<label class="campo" for="pe-b"><span>Cuántos le compraban <output id="pe-ob">2 de 10</output></span><input type="range" id="pe-b" min="1" max="8" step="1" value="2"></label>
<label class="campo" for="pe-v"><span>Venta promedio <output id="pe-ov">₡15.000</output></span><input type="range" id="pe-v" min="3000" max="80000" step="1000" value="15000"></label></div>
<div class="ctas"><a class="btn btn-wa" id="pe-wa" href="https://wa.me/" target="_blank" rel="noopener">Compartir mi número</a><a class="btn btn-p" href="/closer/">Que no se me vayan</a></div>
<p class="nota">Es una cuenta con los datos que usted pone, no una promesa de ventas.</p></div></section>'''


def portada(cabeza, PIE, V):
    extra = '<link rel="stylesheet" href="/productos/productos.css?v=%s">\n<link rel="stylesheet" href="/premium/home.css?v=%s">\n<link rel="stylesheet" href="/premium/arranque.css?v=%s">\n' % (V, V, V)
    o = [cabeza('Innova Labs · Su tienda vende, cobra y cuenta la plata',
                'Los sistemas que nacieron en InnovaZone, nuestra tienda en Costa Rica: vender por chat, cobrar, hacer anuncios, controlar la ganancia y conseguir producto. Cuenta gratis, sin tarjeta.', '/', extra)]
    o.append('<body class="portada">\n<script src="/menu.js"></script>\n<main>')
    o.append(ARRANQUE)
    o.append('''<section class="h0"><div class="aurora"></div><div class="rejilla"></div>
<div class="wrap h0-txt"><div class="eyebrow">Innova Labs · nacido en una tienda real</div>
<h2>Y eso es <em class="g">solo el chat.</em></h2>
<p class="lead">Hay más fugas en su tienda. Estos sistemas salieron de taparlas en InnovaZone, nuestra propia tienda.</p>
<div class="ctas"><a class="btn btn-p" href="/cuenta/#nueva">Crear cuenta gratis</a><a class="btn btn-g" href="#e-conciliador">Siga el día ↓</a></div>
<ul class="sellos"><li>Sin tarjeta</li><li>En colones o en dólares</li><li>Se activa solo, desde su cuenta</li></ul></div>
<div class="orbita" id="orbita" aria-label="Productos de Innova Labs"><div class="anillo" id="anillo">%s</div><div class="nucleo" aria-hidden="true"><span>Innova</span><b>Labs</b></div></div>
<p class="gira nota">Deslice para girar. Toque un producto.</p></section>''' % anillo_css())

    cinta = ''.join('<span><b>%s</b> %s</span>' % x for x in [('959', 'pedidos en noviembre'), ('16 s', 'mediana en contestar'), ('23.704', 'respuestas del bot del 16 al 30 de noviembre'), ('466', 'chats nuevos en un día'), ('4:27 a. m.', 'también se contesta')])
    o.append('<div class="cinta" aria-label="Cifras de InnovaZone"><div>%s%s</div></div>' % (cinta, cinta.replace('<span>', '<span aria-hidden="true">')))

    o.append('<div id="dia">%s</div>' % ''.join(escena(*x) for x in ESCENAS))

    o.append(PERDIDA)

    o.append('''<section class="sec prueba" id="prueba" data-lluvia="Pedido tomado|Precio enviado|Ubicación recibida|¿Se lo aparto?|Contestado en segundos"><div class="wrap" style="position:relative"><div class="head c rv"><div class="eyebrow">Prueba real</div><h2 class="gigante">Primero vendió lo nuestro.</h2><p class="lead">InnovaZone es nuestra tienda en Costa Rica. Esto es lo que pasó ahí, sacado del sistema. Sin proyecciones.</p></div>
<div class="monstruo rv"><b class="num" data-n="23704">23.704</b><span>respuestas del bot, del 16 al 30 de noviembre</span></div>
<div class="cifras">
<div class="cifra rv"><b data-n="959">959</b><span>pedidos en noviembre</span><small>Registrados en InnovaZone</small></div>
<div class="cifra rv" style="--d:.1s"><b data-n="16" data-suf=" s">16 s</b><span>en contestar</span><small>Mediana de 12.842 respuestas medidas</small></div>
<div class="cifra rv" style="--d:.2s"><b data-n="466">466</b><span>chats nuevos en un día</span><small>Domingo 22 de noviembre</small></div>
<div class="cifra rv" style="--d:.3s"><b data-n="441">441</b><span>mensajes de madrugada</span><small>De 12 a 5 a. m., del 16 al 30 de noviembre</small></div></div>
<div class="graficas">
<figure class="graf rv"><figcaption><b>Pedidos por mes</b><small>InnovaZone, julio a noviembre de 2026</small></figcaption><div class="barras">%s</div></figure>
<figure class="graf rv"><figcaption><b>Clientes que mandan su ubicación</b><small>Cuando el bot se la pide con el botón</small></figcaption><div class="salto"><div><b class="num">36,6 %%</b><span>semana del 24 de agosto</span></div><i aria-hidden="true">→</i><div class="hoy"><b class="num" data-n="57.6" data-dec="1" data-suf=" %%">57,6 %%</b><span>semana del 23 de noviembre</span></div></div></figure></div>
<p class="fuente">Fuente: bases de datos de InnovaZone, del 16 al 30 de noviembre de 2026 salvo donde se indica. Son resultados de nuestra tienda, no una promesa para la suya.</p></div></section>''' % barras())

    o.append('''<section class="sec chats" id="chats"><div class="wrap chats-grid"><div class="rv"><div class="eyebrow">Chats reales</div><h2>Véalo trabajar.</h2><p class="lead">Tres conversaciones reales de InnovaZone, sin editar. Solo tapamos los datos de los clientes.</p>
<div class="chips sel" id="chatSel"><button type="button" class="chip" data-v="perfume" aria-pressed="true"><b>4:27 a. m.</b> Contesta de madrugada</button><button type="button" class="chip" data-v="camara" aria-pressed="false"><b>5:04 p. m.</b> Cotiza y cierra</button><button type="button" class="chip" data-v="reloj" aria-pressed="false"><b>9:49 a. m.</b> Toma el pedido y vuelve</button></div>
<div class="ctas"><a class="btn btn-p" href="/closer/">Conocer a Closer</a></div></div>
<div class="escena rv"><div class="fono wa" id="waFono"><div class="isla"></div><div class="pant"><div class="wa-cab"><i>IZ</i><div><b>InnovaZone</b><small id="waSt">en línea</small></div></div><div class="wa-cuerpo" id="waCuerpo" aria-live="off"></div></div></div></div></div></section>''')

    o.append('''<section class="sec alt" id="productos"><div class="wrap"><div class="head c rv"><div class="eyebrow">Todo el catálogo</div><h2>Escoja por dónde empezar.</h2><p class="lead">Cada producto se activa por separado, sin llamadas.</p></div>
<div class="cat-home"><div data-lp-ids="closer,concierge,conciliador,paylink,studio,launcher,margin,supply"></div></div><div class="ctas" style="justify-content:center"><a class="btn btn-g" href="/productos/">Ver todos los productos y precios</a></div></div></section>''')

    o.append('''<section class="sec"><div class="wrap"><div class="head rv"><div class="eyebrow">Cómo empieza</div><h2>Hoy mismo, sin programador.</h2></div><div class="pasos">
<article class="paso rv"><h3>Cree su cuenta</h3><p>Gratis y sin tarjeta. Le llega un código al correo.</p></article>
<article class="paso rv" style="--d:.12s"><h3>Active lo que le duele</h3><p>Un producto o varios. Antes de activar siempre le preguntamos.</p></article>
<article class="paso rv" style="--d:.24s"><h3>Véalo trabajar</h3><p>Con sus productos y sus precios. Si no le sirve, lo cancela desde su cuenta.</p></article></div>
<div class="confianza"><div class="rv"><i aria-hidden="true">🏢</i><b>Empresa real</b><span>InnovaZone S.R.L., cédula jurídica 3-102-942590. Empresa registrada en Costa Rica y Estados Unidos.</span></div><div class="rv" style="--d:.1s"><i aria-hidden="true">🔒</i><b>Pago seguro</b><span>Con ONVO. Nosotros nunca vemos su tarjeta.</span></div><div class="rv" style="--d:.2s"><i aria-hidden="true">✋</i><b>Sin amarres</b><span>Las mensualidades se cancelan cuando quiera.</span></div><div class="rv" style="--d:.3s"><i aria-hidden="true">🛡️</i><b>Sus datos</b><span>Protegidos según la Ley 8968 de Costa Rica.</span></div></div></div></section>''')

    o.append('''<section class="final" id="precio" data-lluvia="Contestado|Cobrado|Anuncio listo|Pedido tomado|Revisado"><div class="wrap"><h2 class="gigante rv">Esta noche alguien va a escribirle.</h2><p class="lead rv">Que su tienda esté lista para contestar, cobrar y saber cuánto ganó.</p><div class="ctas rv"><a class="btn btn-p" href="/cuenta/#nueva">Crear cuenta gratis</a><a class="btn btn-wa" data-wa="Hola, quiero información de Innova Labs" href="https://wa.me/50662578178" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div></div></section>''')
    o.append('</main>')
    o.append(PIE)
    o.append('<div class="fija"><a class="btn btn-p" href="/cuenta/#nueva">Crear cuenta gratis</a></div>')
    o.append('''<script src="/premium/base.js?v=%s"></script>
<script src="/premium/chats.js?v=%s"></script>
<script src="/premium/home.js?v=%s"></script>
<script src="/premium/arranque.js?v=%s"></script>
<script src="/premium/escenas.js?v=%s"></script>
<script src="/productos/datos.js?v=%s"></script>
<script src="/productos/tarjetas.js?v=%s"></script>
<script src="/wa.js" defer></script>
</body>
</html>
''' % (V, V, V, V, V, V, V))
    return '\n'.join(o)
