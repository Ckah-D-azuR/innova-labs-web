# -*- coding: utf-8 -*-
"""Contenido de cada landing de producto. Reglas: al cliente de usted, sin paréntesis, sin cifras ni testimonios inventados.
Lo que promete cada página sigue la revisión del 2-dic (ramas nivel-iz-*): lo que no funciona todavía sale «Muy pronto»."""


def chips(id_, items, on=0):
    return '<div class="chips" id="%s">%s</div>' % (id_, ''.join(
        '<button type="button" class="chip" data-v="%s" aria-pressed="%s">%s</button>' % (v, 'true' if i == on else 'false', t)
        for i, (v, t) in enumerate(items)))


def rango(id_, etiqueta, mini, maxi, paso, val, out_id, txt):
    return ('<label class="campo" for="%s"><span>%s <output id="%s">%s</output></span>'
            '<input type="range" id="%s" min="%s" max="%s" step="%s" value="%s"></label>') % (id_, etiqueta, out_id, txt, id_, mini, maxi, paso, val)


def chat(id_, msgs, on=False):
    return '<div class="chat" id="%s">%s</div>' % (id_, ''.join(
        '<div class="b %s%s">%s</div>' % (q, ' on' if on else '', t) for q, t in msgs))


# ───────────────────────── demostraciones ─────────────────────────
D_CONC = '''<div class="demo" id="d-conc">
<div class="chips" style="margin-bottom:22px">
<button type="button" class="chip" data-v="bueno" aria-pressed="true">Un pago bueno</button>
<button type="button" class="chip" data-v="repetido" aria-pressed="false">La misma foto otra vez</button>
<button type="button" class="chip" data-v="otra" aria-pressed="false">Plata a otra cuenta</button>
<button type="button" class="chip" data-v="editado" aria-pressed="false">Foto retocada</button>
</div>
<div class="dgrid"><div><div class="recibo"><div class="laser"></div><div class="bco">SINPE Móvil · comprobante</div><div class="monto" data-c="monto">₡18.800</div>
<div class="l"><span>Referencia</span><b data-c="ref">2026120215283000999111</b></div><div class="l"><span>Cuenta destino</span><b data-c="cta">La de la tienda</b></div><div class="l"><span>Fecha</span><b data-c="fecha">Hoy, 2:32 p. m.</b></div></div></div>
<div class="caja" aria-live="polite"><h3>Lo que revisa</h3><div class="filas"></div><div class="veredicto">Toque un caso</div><button type="button" class="btn btn-p" id="conc-ok" style="width:100%;margin-top:14px" hidden>La plata entró</button></div></div></div>'''

D_PAY = '''<div class="demo" id="d-pay"><div class="dgrid">
<div class="caja"><h3>Usted arma el enlace</h3>''' + rango('pay-monto', 'Monto', 10000, 200000, 1000, 60000, 'pay-total', '₡60.000') + '''
<div class="campo"><span>El cliente paga en</span>''' + chips('pay-n', [('1', '1 pago'), ('2', '2'), ('3', '3'), ('4', '4'), ('6', '6')], 2) + '''</div>
<div class="campo" id="pay-cada-caja"><span>Una cuota cada</span>''' + chips('pay-cada', [('7', '7 días'), ('15', '15 días'), ('30', '30 días')], 1) + '''</div>
<div class="campo"><span>El mensaje queda listo para pegar</span><div class="globo-wa" id="pay-msg"></div></div></div>
<div class="claro" aria-live="polite"><div class="sub">Lo que ve su cliente</div><div class="gr" id="pay-cli-total">₡60.000</div><div class="sub" id="pay-cli-n"></div><div class="filas" id="pay-cli-filas" style="margin-top:12px"></div><div class="bt" id="pay-cli-btn">💳 Pagar</div><p class="sub" style="text-align:center;margin-top:12px">La plata va directo a su pasarela.</p></div>
</div></div>'''

D_DOOR = '''<div class="demo" id="d-door"><div class="dgrid">
<form class="claro" id="door-form"><div class="sub">Su página de producto</div><div style="font:700 1.4rem var(--display)">Audífonos inalámbricos</div><div class="gr">₡12.900</div>
<label class="campo" style="color:#40566A;margin-top:12px" for="door-nombre">Nombre<input type="text" id="door-nombre" value="Laura Mora" autocomplete="off" style="background:#fff;color:#14212C;border-color:#D5DFE7"></label>
<label class="campo" style="color:#40566A" for="door-prov">Provincia<select id="door-prov" style="background:#fff;color:#14212C;border-color:#D5DFE7"><option>Heredia</option><option>San José</option><option>Alajuela</option><option>Cartago</option><option>Puntarenas</option><option>Guanacaste</option><option>Limón</option></select></label>
<button class="bt" type="submit">Comprar y pagar al recibir</button></form>
<div class="caja" aria-live="polite"><h3>Pedidos que le llegan</h3><div class="ordenes" id="door-lista"><div class="orden"><div><b>#1042 · Andrés Solís</b><small>Alajuela · ₡12.900 · Contra entrega</small></div><span class="pill ok">En Shopify</span></div></div><div class="veredicto" id="door-v" hidden></div><p class="nota" style="margin-top:14px">Haga la prueba con el botón. No se envía nada.</p></div>
</div></div>'''

D_BRIDGE = '''<div class="demo" id="d-bridge"><div class="dgrid">
<div>''' + chat('bridge-chat', [('yo', 'Quiero 2 relojes negros, para Liberia'), ('', '2 × Reloj inteligente: ₡37.600<br>Envío: ₡2.900<br><b>Total: ₡40.500</b>'), ('yo', 'Sí, a nombre de Andrés'), ('', '✅ Listo. Su pedido quedó anotado.')]) + '''</div>
<div class="caja" style="perspective:900px"><h3>Su Shopify</h3><div class="orden" id="bridge-orden"><div><b>#1001 · Andrés</b><small>Reloj inteligente × 2 · ₡40.500</small></div><span class="pill ok">Creada</span></div>
<div class="stock"><span>Inventario del reloj negro</span><b id="bridge-stock">12</b></div><button type="button" class="btn btn-g" id="bridge-otra" style="width:100%;margin-top:14px">Ver otra vez</button></div>
</div></div>'''

D_STUDIO = '''<div class="demo" id="d-studio"><div class="chips" style="justify-content:center;margin-bottom:18px"><button type="button" class="chip" data-v="ad" aria-pressed="true">Anuncio 1:1</button><button type="button" class="chip" data-v="info" aria-pressed="false">Infografía 9:16</button></div>
<div style="max-width:600px;margin:0 auto"><div class="ab"><img class="antes" src="/img/pm/studio-antes.jpg" alt="Foto casera de tres abanicos sobre una mesa" loading="lazy"><img class="despues" src="/img/pm/studio-anuncio.jpg" alt="Anuncio hecho por Studio con los mismos abanicos" loading="lazy"><div class="barra-ab"></div><span class="l1">Su foto</span><span class="l2">Anuncio</span><input type="range" min="0" max="100" value="50" aria-label="Mueva para comparar la foto con el resultado"></div></div>
<p class="nota" style="text-align:center;margin-top:16px">Corrida real de Studio en una tienda de prueba. Mueva la barra.</p></div>'''

D_LAUNCH = '''<div class="demo" id="d-launch"><div class="url"><div>🔗 aliexpress.com/item/ reloj inteligente 46 mm</div><button type="button" class="btn btn-p" id="launch-go">Armar la ficha</button></div>
<div class="dgrid"><div class="caja"><h3>Lo que trae el proveedor</h3><div class="prov"><img src="/img/pm/launcher-prov.jpg" alt="Página del proveedor en inglés" loading="lazy"></div>
<div class="filas" id="launch-pasos" style="margin-top:12px">
<div class="fila" data-ok="Leído"><span>Lee el producto</span><b>En espera</b></div>
<div class="fila" data-ok="Fuera las que traen texto"><span>Escoge fotos limpias</span><b>En espera</b></div>
<div class="fila" data-ok="En español"><span>Escribe título y descripción</span><b>En espera</b></div>
<div class="fila" data-ok="Listo"><span>Hace el anuncio</span><b>En espera</b></div></div></div>
<div style="perspective:1000px"><div class="claro" id="launch-ficha"><img src="/img/pm/launcher-anuncio.jpg" alt="Anuncio del reloj hecho por Launcher" loading="lazy"><div style="font:700 1.15rem var(--display);margin-top:14px">Watch8 46mm Reloj Inteligente con Bisel Giratorio</div><div class="sub">Llamadas Bluetooth · Resistencia al agua</div><div class="bt">Borrador para su Shopify</div></div></div></div>
<p class="nota" style="margin-top:16px">Foto, anuncio y título salen de una corrida real de Launcher en una tienda de prueba.</p></div>'''

D_SHOW = '''<div class="demo" id="d-show"><div class="dgrid">
<div class="caja"><h3>Cámbiela usted</h3>
<label class="campo" for="show-n">Nombre del producto<input type="text" id="show-n" value="Abanico Mini Cute recargable" maxlength="48"></label>
<label class="campo" for="show-p">Precio en colones<input type="text" id="show-p" value="7900" inputmode="numeric" maxlength="8"></label>
<label class="campo" for="show-f">Una frase<input type="text" id="show-f" value="Aire fresco donde usted esté." maxlength="70"></label>
<div class="campo" style="margin-bottom:8px"><span>Color del botón</span></div>
<div class="chips"><button type="button" class="chip" data-v="#1B76B8" aria-pressed="true">Azul</button><button type="button" class="chip" data-v="#178A55" aria-pressed="false">Verde</button><button type="button" class="chip" data-v="#C2415B" aria-pressed="false">Rojo</button></div>
<div class="veredicto" id="show-v" hidden></div></div>
<div class="claro" id="show-pag"><img src="/img/pm/studio-antes.jpg" alt="Tres abanicos de mano" loading="lazy"><div id="sp-n" style="font:700 1.4rem var(--display);margin-top:14px;line-height:1.15"></div><p class="sub" id="sp-f" style="margin-top:8px"></p><div class="gr" id="sp-p" style="margin:10px 0"></div><button type="button" class="bt" id="sp-btn">💬 Lo quiero</button><p class="sub" style="margin:18px 0">Fotos reales, rápida en el celular y con botón a su WhatsApp.</p><img src="/img/pm/studio-antes.jpg" alt="" loading="lazy" style="object-position:right"></div>
</div></div>'''

D_RETOUCH = '''<div class="demo" id="d-retouch"><div class="dgrid w6"><div class="caja"><h3>Qué quiere arreglar</h3><div class="chips"><button type="button" class="chip" data-v="luz" aria-pressed="true">Luz</button><button type="button" class="chip" data-v="color" aria-pressed="true">Color</button><button type="button" class="chip" data-v="nitidez" aria-pressed="true">Nitidez</button></div><p class="nota" style="margin-top:18px">Retouch además limpia el fondo, quita gente de atrás y las arrugas de la ropa. Encima vuelve a poner su cara original.</p></div>
<div><div class="ab" style="aspect-ratio:4/5;max-width:460px;margin:0 auto"><img class="antes" src="/img/ej/blowdrying-hair.jpg" alt="Foto antes del retoque, apagada" loading="lazy"><img class="despues" src="/img/ej/blowdrying-hair.jpg" alt="La misma foto con luz y color corregidos" loading="lazy"><div class="barra-ab"></div><span class="l1">Antes</span><span class="l2">Después</span><input type="range" min="0" max="100" value="50" aria-label="Mueva para comparar antes y después"></div><p class="nota" style="text-align:center;margin-top:12px">Ejemplo ilustrativo del control, hecho sobre una foto libre. No es un retrato de un cliente.</p></div></div></div>'''

D_MARGIN = '''<div class="demo" id="d-margin"><div class="dgrid"><div class="caja"><h3>Ponga los números de un día suyo</h3>''' + \
    rango('m-ped', 'Pedidos del día', 1, 60, 1, 12, 'o-ped', '12') + rango('m-pre', 'Venta promedio', 3000, 60000, 500, 18000, 'o-pre', '₡18.000') + \
    rango('m-cos', 'Costo del producto sobre la venta', 20, 80, 1, 45, 'o-cos', '45 %') + rango('m-env', 'Envío por pedido', 0, 6000, 100, 2500, 'o-env', '₡2.500') + \
    rango('m-ads', 'Anuncios del día', 0, 150000, 1000, 30000, 'o-ads', '₡30.000') + rango('m-cai', 'Pedidos que se caen', 0, 50, 1, 12, 'o-cai', '12 %') + \
    '''</div><div class="caja" aria-live="polite"><div class="nota">Usted vendió <b id="m-vend" class="num" style="color:var(--ink)"></b>, pero de verdad le queda</div><b class="num" id="m-neta"></b><div id="m-cascada"></div><p class="nota" style="margin-top:10px">Ejemplo con comisión de pasarela del 4 %. En Margin los números salen de su tienda.</p></div></div></div>'''

D_BOARD = '''<div class="demo" id="d-board"><div class="chips" style="justify-content:center;margin-bottom:20px"><button type="button" class="chip" data-v="lun" aria-pressed="false">Lunes</button><button type="button" class="chip" data-v="mar" aria-pressed="true">Martes</button><button type="button" class="chip" data-v="mie" aria-pressed="false">Miércoles</button></div>
<div class="correo" style="max-width:620px;margin:0 auto"><div class="cab"><small>Board · 7:00 a. m.</small><b>Lo que conviene decidir hoy</b></div><div class="cu"><div style="color:#5F7482;font-size:.86rem">Ganancia neta de ayer</div><div class="num" id="board-neta" style="font-size:2.6rem"></div><div id="board-lista" aria-live="polite"></div></div></div>
<p class="nota" style="text-align:center;margin-top:16px">Correo de ejemplo. Toque una decisión para marcarla como hecha.</p></div>'''

D_DISP = '''<div class="demo" id="d-disp"><div class="dgrid"><div class="caja"><h3>Pedido #1042</h3><ul class="linea" id="disp-linea">
<li><b>Entra el pedido</b><small>Pagado o contra entrega</small></li><li><b>Sale la guía</b><small>Con código de barras y monto a cobrar</small></li><li><b>Va en camino</b><small>Con el courier que usted escoja</small></li><li><b>No se pudo entregar</b><small>El cliente recibe un enlace para decidir</small></li></ul></div>
<div class="claro" aria-live="polite"><div class="sub">Lo que ve su cliente si la entrega falla</div><div style="font:700 1.3rem var(--display);margin:8px 0 14px">El mensajero no logró entregar su pedido. ¿Qué hacemos?</div>
<div id="disp-acc" hidden><button type="button" class="chip bt" data-v="otra">Llevarlo otra vez</button><button type="button" class="chip bt" data-v="dir">Corregir la dirección</button><button type="button" class="chip bt" data-v="no" style="background:#FDECEC;color:#B42318">Ya no lo quiero</button></div>
<div class="veredicto" id="disp-v" hidden style="background:#0F2536"></div><button type="button" class="bt" id="disp-otra" style="background:#E1E9EF;color:#14212C">Repetir el recorrido</button></div></div></div>'''

D_SUPPLY = '''<div class="demo" id="d-sup"><div class="chips" id="sup-modo" style="margin-bottom:18px"><button type="button" class="chip" data-v="cliente" aria-pressed="true">A mi cliente, desde 1 unidad</button><button type="button" class="chip" data-v="tienda" aria-pressed="false">A mi tienda, por mayor</button></div>
<div class="dgrid"><div class="cat">
<div class="prod"><img src="/img/p-perfume.jpg" alt="Perfume árabe" loading="lazy"><div><b>Perfume Árabe ASADA MYSTICAL 100 ml</b><button type="button" data-add="Perfume ASADA MYSTICAL">Agregar 1</button></div></div>
<div class="prod"><img src="/img/p-camara.jpg" alt="Cámara de seguridad de cuatro lentes" loading="lazy"><div><b>Cámara PTZ WiFi 4G de cuatro lentes</b><button type="button" data-add="Cámara PTZ 4G">Agregar 1</button></div></div>
<div class="prod"><img src="/img/p-reloj.jpg" alt="Reloj inteligente" loading="lazy"><div><b>Samsung Galaxy Watch 7 44 mm</b><button type="button" data-add="Reloj Galaxy 7">Agregar 1</button></div></div></div>
<div class="caja" aria-live="polite"><h3>Su pedido de prueba</h3><div class="filas" id="sup-car"></div><div class="veredicto" id="sup-v" hidden></div><p class="nota" style="margin-top:12px">Productos reales de InnovaZone. La existencia se confirma antes de despachar.</p></div></div>
<div class="caja" style="margin-top:22px"><h3>Haga su cuenta por unidad</h3><div class="dgrid"><label class="campo" for="sup-venta">Usted lo vende en<input type="number" id="sup-venta" value="15000" min="0" step="500" inputmode="numeric"></label><label class="campo" for="sup-costo">Le cuesta con envío<input type="number" id="sup-costo" value="9000" min="0" step="500" inputmode="numeric"></label></div><div>Le queda <b class="num" id="sup-gana" style="font-size:2.2rem"></b></div><p class="nota">Escriba sus propios números. Los precios de mayoreo se ven al entrar con su cuenta gratis.</p></div></div>'''

D_SYNC = '''<div class="demo" id="d-sync"><div class="dgrid"><div>''' + chat('sync-chat', [('yo', 'Sí, confirmo el parlante. A nombre de Ana Solís, en Heredia, contra entrega.'), ('', 'Listo, Ana. Su pedido quedó confirmado.')]) + '''</div>
<div class="caja"><h3>Su CRM, sin que nadie copie nada</h3><div class="filas" id="sync-crm"><div class="fila" data-v="Ana Solís"><span>Contacto</span><b>…</b></div><div class="fila" data-v="+506 8888 7777"><span>Teléfono</span><b>…</b></div><div class="fila" data-v="Parlante X"><span>Negocio</span><b>…</b></div><div class="fila" data-v="₡37.800"><span>Monto</span><b>…</b></div><div class="fila" data-v="Heredia · contra entrega"><span>Nota</span><b>…</b></div></div><button type="button" class="btn btn-g" id="sync-otra" style="width:100%;margin-top:14px">Ver otra vez</button></div></div></div>'''

D_KOMMO = '''<div class="demo" id="d-kommo"><div class="dgrid"><div class="caja"><h3>Arme su licencia</h3><div class="campo"><span>Plan</span><div class="chips" id="k-plan"><button type="button" class="chip" data-v="25" data-nom="Base" aria-pressed="true">Base US$25</button><button type="button" class="chip" data-v="35" data-nom="Advanced" aria-pressed="false">Advanced US$35</button><button type="button" class="chip" data-v="45" data-nom="Pro" aria-pressed="false">Pro US$45</button></div></div>''' + \
    rango('k-u', 'Usuarios', 1, 15, 1, 2, 'k-uo', '2') + '''<div class="campo"><span>Meses</span>''' + chips('k-meses', [('6', '6'), ('9', '9'), ('12', '12'), ('24', '24')]) + '''</div></div>
<div class="caja" style="text-align:center" aria-live="polite"><div class="nota">Estimado al precio mensual oficial</div><b class="num" id="k-total" style="font-size:clamp(3rem,9vw,5rem);display:block">US$300</b><p class="nota" id="k-det"></p><a class="btn btn-wa" id="k-wa" style="width:100%;margin-top:18px" target="_blank" rel="noopener" href="https://wa.me/50662578178">Cotizar por WhatsApp</a><p class="nota" style="margin-top:14px">Precios publicados en kommo.com, revisados el 2 de diciembre de 2026. Mínimo 6 meses. Kommo cobra en dólares.</p></div></div></div>'''

D_CONCIERGE = '''<div class="demo"><div class="demo-top"><span class="tag">En vivo, no es un video</span><span class="nota">Le cargamos los datos de Innova Labs</span></div><div id="demoChat"></div>
<div class="chips preg" style="margin-top:16px"><button type="button" class="chip" data-q="¿Cuánto cuesta y qué incluye?">¿Cuánto cuesta y qué incluye?</button><button type="button" class="chip" data-q="Tengo Shopify, ¿cómo lo instalo?">Tengo Shopify, ¿cómo lo instalo?</button><button type="button" class="chip" data-q="¿Qué diferencia hay con Closer?">¿Qué diferencia hay con Closer?</button><button type="button" class="chip" data-q="Do you speak English?">Do you speak English?</button></div></div>
<div class="caja" style="margin-top:22px"><h3>Una sola línea en su tienda</h3><pre class="codigo">&lt;script src="https://labs.innovazone.shop/concierge/w.js" data-tienda="su-tienda" async&gt;&lt;/script&gt;</pre></div>'''


# ───────────────────────── productos ─────────────────────────
def mensual(k, crc, usd):
    return dict(crc=crc, usd=usd, per='al mes', cta='Activar 14 días gratis', href='/cuenta/?activar=%s#nueva' % k,
                pagar='/suscribirse/?modulo=%s' % k, sellos=['14 días gratis', 'Sin permanencia', 'Pago seguro con ONVO'])


def unico(k, crc, usd, per):
    return dict(crc=crc, usd=usd, per=per, cta='Activar en mi cuenta', href='/cuenta/estudio/?p=%s' % k,
                sellos=['Pago único, sin mensualidad', 'Los créditos no vencen', 'Si falla, el crédito vuelve'])


# Prueba gratis sin tarjeta (Kevin 4-dic, «Sí, dar gratis»). Los mismos números de los Workers: Studio 2 imágenes, Showcase 1 página, Doorstep 60 pedidos.
# `despues` dice lo que pasa al llegar al tope. Sin paréntesis: es texto visible para el cliente.
GRATIS = dict(
    studio=dict(que='2 imágenes gratis, sin tarjeta', despues='Al terminar las 2, sigue desde su saldo a ₡99 por imagen, o en paquete de 10 por ₡990. Sin mensualidad.',
                cta='Empezar gratis, sin tarjeta', href='/cuenta/estudio/?p=studio'),
    showcase=dict(que='Su primera página gratis, sin tarjeta', despues='Al terminar, siga con 3 páginas por ₡500 o 10 por ₡1.500. Pago único, sin mensualidad.',
                  cta='Empezar gratis, sin tarjeta', href='/cuenta/estudio/?p=showcase'),
    doorstep=dict(que='Hasta 60 pedidos gratis, sin tarjeta', despues='Al llegar a 60 le avisamos, y los pedidos que ya estaban en camino se terminan normal. Para seguir, ₡2.500 al mes con 14 días de prueba. Cancela cuando quiera.',
                  cta='Empezar gratis, sin tarjeta', href='/cuenta/#cobros'),
)


def con_gratis(k, precio):
    return dict(precio, gratis=GRATIS[k])


PRODUCTOS = []


def P(**kw):
    PRODUCTOS.append(kw)


P(id='conciliador', nombre='Conciliador', ico='🧾', grupo='Cobrar', acc=('#0EA5E9', '#7DD3FC'), precio=mensual('conciliador', '₡2.500', 'US$5'),
  title='Conciliador, by Innova Labs · Cada comprobante, revisado antes de despachar',
  desc='La IA lee cada comprobante, avisa si es repetido o dudoso y lo pega al pedido correcto. US$5 o ₡2.500 al mes.',
  h1='Antes de entregar, <em class="g">revise el comprobante.</em>',
  lead='Suba la foto. Conciliador lee monto, fecha, referencia y cuenta, avisa si algo no cuadra y la deja pegada al pedido correcto para que usted confirme la plata.',
  hero=('conciliador-1', 'cover', 'Pantalla de Conciliador con un comprobante por confirmar'),
  flot=[('bad', 'Referencia repetida', 'Ya se usó en otro pedido'), ('ok', 'Pedido #1042', 'Calza con uno solo')],
  necesidad='Una foto bonita no es plata en su cuenta. Y revisar cada una a ojo, todos los días, cansa.',
  dolores=[('📸', 'Ya le pagué, mire', 'Llega la foto cuando usted está ocupado. Si la da por buena sin ver, el producto ya salió.'),
           ('♻️', 'La misma foto, dos veces', 'Un comprobante viejo se manda otra vez y a simple vista se ve igual de bueno.'),
           ('🧩', '¿De quién eran esos ₡18.800?', 'Varios pagos parecidos en un día y nadie sabe a cuál pedido va cada uno.')],
  plata=('Un comprobante falso le quita tres cosas: el producto, el envío y el rato de perseguirlo.', 'Con un pedido de ₡18.800, basta uno que se cuele para perder más de lo que cuesta Conciliador en siete meses.'),
  demo=('Pruébelo con cuatro comprobantes', 'Toque un caso y vea cómo lo revisa.', D_CONC),
  pasos=[('Llega el comprobante', 'Suba la foto desde su celular o su computadora.'), ('La IA lo lee y lo revisa', 'Monto, fecha, referencia, cuenta destino y señales de que algo no es real.'), ('Usted confirma la plata', 'Mira su banco y toca un botón. La foto sola nunca marca un pedido como pagado.')],
  benes=[('🛡️', 'No despache a ciegas', 'Marca la plata que fue a otra cuenta, la fecha que no calza y las señales de edición.'), ('♻️', 'Los repetidos saltan solos', 'La misma foto o la misma referencia usada antes queda señalada.'), ('🧩', 'Cada pago en su pedido', 'Solo lo pega cuando calza con uno. Si hay duda, no adivina.')],
  fotos=[('conciliador-1', 'Por confirmar', 'Calza con un pedido y espera que usted vea la plata.'), ('conciliador-2', 'Pagado', 'Confirmado, con el botón para avisarle al cliente.')],
  prueba=('InnovaZone cobra por SINPE Móvil todos los días.', 'Conciliador nació de revisar comprobantes en nuestra propia tienda.'),
  obj=('¿Y si la IA se equivoca?', 'Por eso nada queda pagado solo. Conciliador revisa y marca; quien confirma que la plata entró es usted. Cuando algo no calza, lo deja a la vista.'),
  faq=[('¿Funciona con mi banco?', 'Lee comprobantes de SINPE Móvil, transferencias, Pix, Yape, Nequi y de otros bancos, porque lee la imagen y no depende de una conexión con el banco.'), ('¿Detecta comprobantes falsos?', 'Marca señales claras: otra cuenta, fecha que no calza, referencia usada o edición visible. No reemplaza ver su banco.'), ('¿Cuántos puedo revisar?', '500 comprobantes al mes.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas. En los 14 días de prueba no se le cobra nada.')],
  incluye=['500 comprobantes al mes', 'Lee monto, fecha, referencia y cuenta', 'Marca repetidos y dudosos', 'Nada queda pagado sin que usted confirme', 'Con Paylink marca la cuota pagada al confirmar'],
  rel=['paylink', 'doorstep', 'bridge'])

P(id='paylink', disponible=True, nombre='Paylink', ico='💳', grupo='Cobrar', acc=('#22C1A6', '#8BF0DA'), precio=mensual('paylink', '₡2.500', 'US$5'),
  title='Paylink, by Innova Labs · Cobre con tarjeta, en cuotas sin recargo',
  desc='Un enlace de pago para WhatsApp con 2, 3, 4 o 6 cuotas sin recargo. La plata va directo a su tienda.',
  h1='«Está caro de una sola vez». <em class="g">Cóbrelo en cuotas.</em>',
  lead='Arme el enlace, péguelo en el chat y su cliente elige si paga todo o en 2, 3, 4 o 6 cuotas sin recargo. La plata va directo a su pasarela.',
  hero=('paylink-1', 'cover', 'Pantalla de pago del cliente en Paylink'),
  flot=[('', '3 cuotas de ₡20.000', 'Sin recargo'), ('ok', 'Cuota 1 pagada', 'La siguiente en 15 días')],
  necesidad='El cliente sí lo quiere. Lo que no quiere es soltar toda la plata hoy.',
  dolores=[('🤔', '¿Se puede en cuotas?', 'Si la respuesta es no, muchas veces ahí termina la conversación.'), ('🏦', 'Páseme su cuenta', 'Datos que se escriben mal, montos que no cuadran y capturas que hay que revisar.'), ('📅', 'Se me olvidó la segunda', 'Cobrar a mano cada cuota es perseguir gente.')],
  plata=('Cada venta que se enfría por el precio completo es plata que ya casi tenía.', 'Con cuotas sin recargo usted ofrece una salida sin bajar el precio.'),
  demo=('Arme un enlace ahora', 'Mueva el monto y escoja las cuotas. Así lo va a ver su cliente.', D_PAY),
  pasos=[('Cree el enlace', 'Desde su cuenta, con el monto y las cuotas que ofrece.'), ('Péguelo en el chat', 'El mensaje para WhatsApp ya viene escrito.'), ('Su cliente paga', 'Todo de una vez o cuota por cuota, siempre en el mismo enlace.')],
  benes=[('🧮', 'Cuotas claras', '2, 3, 4 o 6, una cada 7, 15 o 30 días. Usted escoge cuáles ofrece.'), ('🏦', 'La plata es suya', 'Va directo a su pasarela. Innova Labs no la toca.'), ('💬', 'Hecho para el chat', 'Un enlace y un mensaje listo para pegar. Sin tienda en línea.')],
  fotos=[('paylink-1', 'El cliente elige', 'Un solo pago o cuotas, con las fechas a la vista.'), ('paylink-2', 'Cada cuota, ahí mismo', 'Ve lo pagado, lo que sigue y puede adelantarlo.')],
  prueba=('InnovaZone ofrece pago en cuotas dentro del mismo chat.', 'En nuestra tienda el cliente elige cómo pagar sin salir de WhatsApp.'),
  obj=('¿Y si el cliente no paga la siguiente cuota?', 'Paylink no es un préstamo ni asume el riesgo: son pagos separados que el cliente hace uno por uno. Usted decide cuándo entregar: puede enviar cuando se complete el último pago.'),
  faq=[('¿Es Tasa Cero del banco?', 'No. Son pagos separados, sin recargo y sin intereses, en el mismo enlace.'), ('¿Cobran comisión sobre mi plata?', 'Nosotros no tocamos el dinero. Va a su pasarela y ahí aplican las tarifas que usted ya tenga.'), ('¿Qué pasarela necesito?', 'Su cuenta de ONVO. Si usa otro enlace de pago, usted marca cada cuota cuando le entra.'), ('¿Las cuotas se pueden cobrar solas?', None, ('paylink_auto', 'Sí, con ONVO o Stripe. Su cliente lo autoriza al pagar la primera cuota, viendo montos y fechas, y las siguientes se cobran en su día con aviso por correo antes y después. Usted o su cliente lo cancelan con un toque. Si algo no está claro, no se cobra. Con su propio enlace de pago, cada cuota se sigue pagando a mano.')), ('¿Puedo cancelar?', 'Cuando quiera, sin multas. En los 14 días de prueba no se le cobra nada.')],
  incluye=['Enlaces de pago con tarjeta para WhatsApp', 'Cuotas de 2, 3, 4 o 6 sin recargo', 'Cada 7, 15 o 30 días', 'Mensaje listo para pegar', 'La plata va directo a su tienda'],
  rel=['conciliador', 'doorstep', 'closer'])

P(id='doorstep', nombre='Doorstep', ico='🚪', grupo='Cobrar', acc=('#F5A524', '#FFD58A'), precio=con_gratis('doorstep', mensual('doorstep', '₡2.500', 'US$5')), pronto='pagos',
  title='Doorstep, by Innova Labs · Comprar y pagar al recibir en Shopify',
  desc='Un botón en su página de producto: el cliente compra sin tarjeta y paga al recibir.',
  h1='Que le compren <em class="g">sin sacar la tarjeta.</em>',
  lead='Un botón en la página del producto. Su cliente pone sus datos, paga cuando le llega y usted recibe el pedido para confirmarlo y pasarlo a Shopify.',
  hero=('doorstep-2', 'cover', 'Formulario Pague al recibir'),
  flot=[('', 'Sin tarjeta', 'Paga al recibir'), ('ok', 'Pedido recibido', 'Con provincia y señas')],
  necesidad='Mucha gente quiere ver el producto en la mano antes de pagarlo. Si su tienda no lo deja, se va.',
  dolores=[('😟', 'No me fío de pagar antes', 'El miedo a la estafa frena más compras que el precio.'), ('📝', 'Un formulario eterno', 'Crear cuenta, correo, tarjeta, dirección. En el celular nadie llega al final.'), ('📦', 'Pedidos regados', 'Los que llegan por mensaje se copian a mano y algo se pierde.')],
  plata=('Cada visita pagada con anuncios que se va por no tener contra entrega ya le costó plata.', 'El botón le deja decir que sí a quien solo paga cuando ve.'),
  demo=('Haga un pedido de prueba', 'Toque el botón como lo haría su cliente.', D_DOOR),
  pasos=[('Conecte su tienda', 'Su Shopify y el botón en el editor de temas.'), ('El cliente compra', 'Nombre, teléfono y dirección con señas. Sin tarjeta.'), ('Usted confirma', 'Revisa el pedido y entra a Shopify como pendiente de pago, con la etiqueta Contra entrega.')],
  benes=[('🤝', 'Quita el miedo', 'Su cliente paga cuando tiene el producto.'), ('🔒', 'El precio no se toca', 'Sale de su Shopify, nunca del navegador.'), ('✋', 'Usted confirma', 'El pedido espera su visto bueno antes de entrar a Shopify y bajar inventario.')],
  fotos=[('doorstep-1', 'El botón', 'Al lado de Agregar al carrito.'), ('doorstep-2', 'El formulario', 'Todo en un solo paso.'), ('doorstep-3', 'Listo', 'Con botón para confirmar por WhatsApp.')],
  prueba=('En InnovaZone el pago contra entrega es la forma principal.', 'Sabemos lo que cuesta un pedido que nadie confirma. Por eso Doorstep confirma antes.'),
  obj=('¿No me van a llenar de pedidos falsos?', 'Con la confirmación encendida, ningún pedido entra a Shopify ni baja inventario sin que usted lo apruebe. Usted descarta el que no le calce.'),
  faq=[('¿Ya se puede comprar?', 'Estamos terminando la conexión con Shopify. Mientras no esté, no se vende ni se cobra.'), ('¿Hay prueba gratis?', 'Sí. Hasta 60 pedidos sin tarjeta. Al llegar a 60 le avisamos y los pedidos que ya estaban en camino se terminan normal. Para seguir, ₡2.500 al mes con 14 días de prueba, y cancela cuando quiera.'), ('¿Funciona solo en Shopify?', 'Sí.'), ('¿Necesito saber de código?', 'No. Se activa desde el editor de temas.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['Botón Comprar y pagar al recibir', 'Un solo paso con cantón y distrito', 'Confirmación antes de entrar a Shopify', 'Orden pendiente de pago con etiqueta Contra entrega', 'Precio tomado de Shopify'],
  rel=['bridge', 'conciliador', 'dispatch'])

P(id='bridge', nombre='Bridge', ico='🛒', grupo='Cobrar', acc=('#8B7CF6', '#C9C0FF'), precio=mensual('bridge', '₡2.500', 'US$5'), pronto='pagos',
  title='Bridge, by Innova Labs · Lo que vende por chat, como orden en Shopify',
  desc='Las ventas de Closer y Concierge quedan como órdenes en Shopify, con el inventario al día.',
  h1='Lo que vende en el chat, <em class="g">solo en su Shopify.</em>',
  lead='Bridge está hecho para que la venta que cierra en el chat quede como orden en Shopify, con el producto, el cliente y el total.',
  hero=('bridge-1', 'contain', 'Pedidos del chat convertidos en órdenes de Shopify'),
  flot=[('ok', 'Orden creada', 'Desde WhatsApp'), ('', 'Inventario', 'De 12 a 10')],
  necesidad='Vender por chat y copiar a mano a Shopify es trabajar dos veces.',
  dolores=[('⌨️', 'Copie y pegue', 'Cada pedido hay que volverlo a escribir, con nombre, teléfono y dirección.'), ('📉', 'El inventario miente', 'Se vende por chat y la web sigue ofreciendo lo que ya no está.'), ('👯', 'Órdenes dobles', 'Dos personas anotan lo mismo y salen dos paquetes.')],
  plata=('Un pedido que no se anotó no se despacha. Uno anotado dos veces se paga dos veces.', 'Bridge crea una sola orden por pedido.'),
  demo=('Mire una venta pasar del chat a Shopify', 'La orden aparece y el inventario baja.', D_BRIDGE),
  pasos=[('Conecte Shopify', 'Una sola vez.'), ('Venda por chat', 'Con Closer en WhatsApp o con Concierge en su web.'), ('Despache desde Shopify', 'La orden ya está ahí, lista.')],
  benes=[('🎯', 'Producto real', 'Cuando lo encuentra en su Shopify, liga la orden y baja el inventario.'), ('1️⃣', 'Sin duplicados', 'Si el pedido ya pasó, no lo vuelve a crear.'), ('✅', 'Pago al día', 'Con Conciliador, la orden queda pagada cuando usted confirma el SINPE.')],
  fotos=[('bridge-1', 'Pedidos del chat', 'Los que ya están en Shopify y los que esperan su confirmación.', True)],
  prueba=('En InnovaZone los pedidos del chat son el corazón del negocio.', 'Bridge nació para que no haya que copiarlos.'),
  obj=('Ya los anoto yo, no es tanto.', 'Con pocos pedidos se aguanta. El día que entra una tanda, el error sale caro: dirección mal copiada, producto equivocado o paquete doble.'),
  faq=[('¿Ya se puede comprar?', 'Estamos terminando la conexión con Shopify. Mientras no esté, no se vende ni se cobra.'), ('¿Necesito Closer o Concierge?', 'Sí. Bridge pasa a Shopify lo que se vende con ellos.'), ('¿Baja el inventario?', 'Sí, cuando encuentra el producto real en su Shopify.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['Ventas de Closer y Concierge como órdenes', 'Producto real e inventario', 'Una sola orden por pedido', 'Aviso por correo si algo falla', 'Con Conciliador queda pagada al confirmar'],
  rel=['closer', 'concierge', 'conciliador'])

P(id='studio', nombre='Studio', ico='🎨', grupo='Contenido', acc=('#F472B6', '#FBCFE8'), precio=con_gratis('studio', unico('studio', '₡990', 'US$2', '10 imágenes')),
  title='Studio, by Innova Labs · Anuncios e infografías desde su foto real',
  desc='De la foto real de su producto a un anuncio y una infografía listos para publicar. Desde ₡990, pago único.',
  h1='La foto de su mesa, <em class="g">convertida en anuncio.</em>',
  lead='Suba la foto real del producto y reciba un anuncio cuadrado para Facebook e Instagram y una infografía vertical para WhatsApp.',
  hero=('studio-info', 'cover', 'Infografía hecha con Studio'),
  flot=[('', '📷 Su foto real', 'La del celular sirve'), ('ok', 'Listo para publicar', 'Anuncio e infografía')],
  necesidad='Un producto bueno con una foto apagada se ve barato. Y un diseñador no contesta hoy.',
  dolores=[('🕐', 'El anuncio toma días', 'Mientras llega el diseño, la mercadería sigue en la caja.'), ('💸', 'Cada pieza se paga aparte', 'Anuncio, historia, cambio de precio. Todo vuelve a cobrarse.'), ('🙃', 'La IA que deforma', 'Imágenes bonitas con un producto que no es el suyo.')],
  plata=('Un producto sin anuncio no se vende, y ya está pagado.', 'Desde ₡70 por imagen en el paquete de 50.'),
  demo=('Antes y después, con un producto real', 'Mueva la barra y cambie entre anuncio e infografía.', D_STUDIO),
  pasos=[('Suba la foto', 'La que tenga: del celular o la del proveedor.'), ('Escriba lo básico', 'Nombre, precio y tres beneficios. Si no los sabe, la IA los saca de la foto.'), ('Descargue', 'Anuncio 1:1 e infografía 9:16, listos.')],
  benes=[('🔎', 'Parte de su foto', 'Todo nace de la foto real. Sin foto no se genera nada.'), ('👀', 'Usted revisa', 'Vea cada imagen antes de publicarla. Usted tiene la última palabra.'), ('↩️', 'Si falla, no paga', 'Si una imagen no sale, el crédito vuelve solo.')],
  fotos=[('studio-antes', 'La foto de entrada', 'Tomada sobre una mesa.'), ('studio-anuncio', 'El anuncio', 'Fondo oscuro, precio y beneficios.', True), ('studio-info', 'La infografía', 'Vertical, para WhatsApp.')],
  prueba=('En InnovaZone ningún anuncio sale sin foto real del producto.', 'Studio trabaja con esa misma regla.'),
  obj=('¿La IA no me va a cambiar el producto?', 'Studio parte de su foto y ese es el producto que se publica. Revise cada imagen antes de usarla; si una no sale, el crédito vuelve.'),
  faq=[('¿Puedo probarlo sin tarjeta?', 'Sí. Al entrar con su correo le damos 2 imágenes gratis, sin tarjeta. Si se acaban, sigue desde su saldo a ₡99 la imagen o en paquete, sin mensualidad.'), ('¿Necesito saber de diseño?', 'No. Sube la foto, escribe lo básico y descarga.'), ('¿Es una mensualidad?', 'No. Compra un paquete una vez y los créditos no vencen.'), ('¿Puedo pagar en colones?', 'Sí, con tarjeta por ONVO, en colones o en dólares.'), ('¿Y mis imágenes?', 'Descárguelas apenas salgan y guárdelas con las fotos de su producto.')],
  paquetes=[('10 imágenes', '₡990', 'US$2'), ('50 imágenes', '₡3.500', 'US$7')],
  incluye=['Anuncio de fondo oscuro 1:1', 'Infografía de fondo claro 9:16', 'Con el nombre de su tienda', 'Créditos que no vencen'],
  rel=['launcher', 'showcase', 'retouch'])

P(id='launcher', nombre='Launcher', ico='🚀', grupo='Contenido', acc=('#FB7C45', '#FFC4A3'), precio=unico('launcher', '₡990', 'US$2', '5 productos'),
  title='Launcher, by Innova Labs · Del enlace del proveedor a su ficha',
  desc='Pegue el enlace del proveedor y reciba la ficha en borrador con fotos limpias y anuncio. Desde ₡990, pago único.',
  h1='Del enlace del proveedor <em class="g">a la ficha lista.</em>',
  lead='Pegue el enlace o suba las fotos. Launcher le prepara título, descripción, precio sugerido, fotos limpias y el anuncio, todo en borrador para que usted revise.',
  hero=('launcher-anuncio', 'contain', 'Anuncio de reloj hecho con Launcher'),
  flot=[('', '🔗 Un enlace', 'En inglés y con precios ajenos'), ('ok', 'Ficha en borrador', 'Usted la revisa')],
  necesidad='La mercadería llega en un día. Subirla bien toma toda la semana.',
  dolores=[('🈶', 'Todo en inglés o en chino', 'Traducir, ordenar y escribir cada ficha a mano.'), ('🚫', 'Fotos con precios ajenos', 'Una foto del proveedor puede enseñarle su costo al cliente.'), ('🧮', '¿A cuánto lo pongo?', 'Entre costo, envío y anuncios, el precio se adivina.')],
  plata=('Cada día que el producto no está publicado es un día de plata quieta.', 'Desde ₡125 por producto en el paquete de 20.'),
  demo=('Mire cómo arma una ficha', 'Con el material real de un reloj.', D_LAUNCH),
  pasos=[('Pegue el enlace', 'O suba las fotos si el proveedor no deja leer su página.'), ('Ponga su costo', 'Recibe un precio sugerido que usted puede cambiar.'), ('Revise y publique', 'Queda como borrador. Nada se publica solo.')],
  benes=[('🧼', 'Solo fotos limpias', 'Las que traen precios, marcas de agua o texto ajeno no entran.'), ('📝', 'Usted corrige', 'La IA escribe a partir de los datos del proveedor. Revise cada dato antes de publicar.'), ('🖼️', 'Con su anuncio', 'Un anuncio hecho con la foto real va de primero.')],
  fotos=[('launcher-prov', 'Lo que entra', 'La página del proveedor, en inglés.'), ('launcher-foto', 'La foto limpia', 'El producto sin texto ajeno.'), ('launcher-anuncio', 'El anuncio', 'Va de primero en la ficha.', True)],
  prueba=('InnovaZone sube productos nuevos desde material del proveedor.', 'Launcher parte de la foto real y deja todo en borrador para que usted lo revise.'),
  obj=('¿Va a publicar cosas sin que yo vea?', 'No. Todo queda en borrador. Usted lee, corrige y publica.'),
  faq=[('¿Funciona con cualquier proveedor?', 'Leemos la página cuando el proveedor lo permite. Si la bloquea, sube las fotos y escribe el nombre.'), ('¿Y si no tengo Shopify?', 'Igual recibe título, descripción, fotos limpias, anuncio y precio sugerido.'), ('¿Es una mensualidad?', 'No. Paga un paquete una vez.'), ('¿Qué pasa si falla?', 'Si la ficha no sale, el crédito vuelve solo.')],
  paquetes=[('5 productos', '₡990', 'US$2'), ('20 productos', '₡2.500', 'US$5')],
  incluye=['Título y descripción en español', 'Precio sugerido', 'Fotos limpias', 'Anuncio de primera foto', 'Siempre en borrador'],
  rel=['studio', 'showcase', 'supply'])

P(id='showcase', nombre='Showcase', ico='🛍️', grupo='Contenido', acc=('#38BDF8', '#BAE6FD'), precio=con_gratis('showcase', unico('showcase', '₡500', 'US$1', '3 páginas')),
  title='Showcase, by Innova Labs · Una página de venta con sus fotos reales',
  desc='Una página para un producto, con sus fotos y botón a su WhatsApp. Desde ₡500, pago único.',
  h1='Un producto, una página, <em class="g">un botón a su WhatsApp.</em>',
  lead='Suba sus fotos, cuente qué es y ponga su número. Recibe una página liviana, lista para mandar la gente de sus anuncios.',
  hero=('showcase-cel', 'cover', 'Página de venta hecha con Showcase en un celular'),
  flot=[('', 'Fotos reales', 'Las suyas'), ('ok', '💬 Lo quiero', 'Directo a su WhatsApp')],
  necesidad='Si el anuncio manda a la gente a un perfil lleno de cosas, se pierden por el camino.',
  dolores=[('🌀', 'Se distraen', 'Entran a ver un producto y terminan en cualquier otra cosa.'), ('🧱', 'Hacer una web es caro', 'Dominio, plantilla, programador. Para vender una sola cosa.'), ('🐢', 'Páginas pesadas', 'En el celular, si tarda, se van.')],
  plata=('Usted paga cada clic del anuncio. Que caigan en una página hecha para decidir.', 'Desde ₡150 por página en el paquete de 10.'),
  demo=('Arme su página aquí mismo', 'Cambie el nombre, el precio y la frase. Mire el celular.', D_SHOW),
  pasos=[('Suba sus fotos', 'De 2 a 8 fotos reales.'), ('Cuente qué es', 'Precio y cómo se compra. La IA escribe la página.'), ('Comparta el enlace', 'En anuncios, estados y perfil.')],
  benes=[('📱', 'Rápida en el celular', 'Hecha para quien llega de un anuncio.'), ('📊', 'Visitas y clics', 'Ve cuántos entraron y cuántos tocaron comprar.'), ('🤝', 'Solo lo que usted dice', 'Envío, pago y garantía salen únicamente si usted los escribe.')],
  fotos=[('showcase-cel', 'Una página real', 'De una tienda de prueba.')],
  prueba=('InnovaZone vende producto por producto, con su foto y su botón de chat.', 'Showcase le da esa misma entrada a su tienda.'),
  obj=('¿Para qué una página si ya tengo redes?', 'La red la distrae con todo lo demás. La página habla de un solo producto y tiene un solo botón.'),
  faq=[('¿Puedo probarlo sin tarjeta?', 'Sí. Su primera página es gratis, sin tarjeta. Para más, 3 páginas por ₡500, pago único.'), ('¿Necesito dominio?', 'No. Queda publicada con su propio enlace.'), ('¿Cuánto dura publicada?', 'Mientras exista su cuenta.'), ('¿Usan fotos de internet?', 'No. Solo las suyas.'), ('¿Es una mensualidad?', 'No. Paga un paquete una vez.')],
  paquetes=[('3 páginas', '₡500', 'US$1'), ('10 páginas', '₡1.500', 'US$3')],
  incluye=['Página con sus fotos reales', 'Botón a su WhatsApp', 'Visitas y clics', 'Su propio enlace'],
  rel=['studio', 'launcher', 'closer'])

P(id='retouch', nombre='Retouch', ico='✨', grupo='Contenido', acc=('#C084FC', '#E9D5FF'), precio=unico('retouch', '₡500', 'US$1', '5 fotos'),
  title='Retouch, by Innova Labs · Su foto arreglada, su cara intacta',
  desc='Luz, color, fondo y gente que estorba, sin cambiarle la cara. Desde ₡500, pago único.',
  h1='Su foto, arreglada. <em class="g">Su cara, intacta.</em>',
  lead='Retouch corrige luz, color y nitidez, limpia el fondo en retratos de cerca, y encima vuelve a poner su cara original, para que siga siendo usted.',
  hero=(None, 'cover', ''),
  hero_img='/img/ej/blowdrying-hair.jpg',
  flot=[('', '💡 Mejor luz', 'Sin filtro de plástico'), ('ok', '⇆ Antes y después', 'Compárelo con la barra')],
  necesidad='La foto del recuerdo salió oscura, con gente atrás. Y los filtros le cambian la cara.',
  dolores=[('🌑', 'Quedó oscura', 'El momento no se repite.'), ('👥', 'Gente que estorba', 'Alguien cruzó justo en la foto buena.'), ('🎭', 'Ese no soy yo', 'La IA común rehace la cara y sale otra persona.')],
  plata=('Una sesión nueva cuesta tiempo y plata. A veces ni se puede repetir.', 'Desde ₡75 por foto en el paquete de 20.'),
  demo=('Juegue con el antes y el después', 'Encienda y apague cada arreglo.', D_RETOUCH),
  pasos=[('Suba la foto', 'Del celular, como esté.'), ('Elija qué arreglar', 'Luz, color, nitidez, fondo, gente atrás o ropa arrugada.'), ('Compare y descargue', 'Con la barra de antes y después.')],
  benes=[('🙂', 'Su cara original', 'La IA no se la cambia: se pone encima de la foto retocada.'), ('🧹', 'Fondo limpio', 'Fondo de estudio en retratos de cerca, o el mismo lugar sin distracciones.'), ('🔒', 'Privada', 'Sus fotos se borran solas a los 30 días.')],
  fotos=[],
  prueba=('La regla de Retouch es una sola: la cara no se toca.', 'Si usted no se reconoce, la foto no sirve.'),
  obj=('¿Me va a cambiar la cara?', 'No. Se detecta su cara en la foto original y se pone encima del retoque, con la luz nueva.'),
  faq=[('¿Qué pasa con mis fotos?', 'Solo se usan para su retoque y se borran solas a los 30 días.'), ('¿Con cuáles fotos funciona mejor?', 'Con retratos donde la cara se ve de frente y con buen tamaño. Revise el resultado antes de usarlo.'), ('¿Es una mensualidad?', 'No. Paga un paquete una vez.'), ('¿Y si falla?', 'El crédito vuelve solo.')],
  paquetes=[('5 fotos', '₡500', 'US$1'), ('20 fotos', '₡1.500', 'US$3')],
  incluye=['Luz, color y nitidez', 'Fondo y gente que estorba', 'Su cara original encima', 'Antes y después para comparar'],
  rel=['studio', 'showcase', 'launcher'])

P(id='margin', nombre='Margin', ico='📈', grupo='Control', acc=('#3CCB7F', '#B7F5D3'), precio=mensual('margin', '₡2.500', 'US$5'),
  title='Margin, by Innova Labs · Su ganancia real, todos los días',
  desc='Lo cobrado menos producto, envío, comisión, caídos y anuncios. Shopify o WooCommerce.',
  h1='Vender mucho no es ganar. <em class="g">Vea lo que le queda.</em>',
  lead='Margin cruza lo cobrado, lo caído, el costo de cada producto, el envío, la comisión y sus anuncios, y le dice cuánto ganó por día, qué producto deja plata y qué anuncio la quema.',
  hero=('margin-1', 'cover', 'Panel de ganancia real de Margin'),
  flot=[('bad', 'Anuncio que pierde', '−₡14.900 en 7 días'), ('ok', 'Ganancia neta', 'Con todo restado')],
  necesidad='El panel de su tienda le dice cuánto vendió. No le dice cuánto le quedó.',
  dolores=[('❓', '¿Gané o perdí ayer?', 'Entre costos, envíos y anuncios, la respuesta llega a fin de mes o nunca.'), ('🔥', '¿Qué anuncio quema plata?', 'Muchos mensajes no significan ganancia.'), ('🚚', '¿Cuánto se me cayó?', 'Cancelados, devueltos y contra entrega sin pagar.')],
  plata=('Un anuncio que pierde y nadie ve, sigue cobrando todos los días.', 'Margin le enseña cuánto deja cada anuncio, con la cifra al lado. Lo que viene en camino todavía no cuenta como cobrado.'),
  demo=('Mueva los números y vea qué queda', 'Suba los anuncios o los caídos y mire la ganancia.', D_MARGIN),
  pasos=[('Conecte su tienda', 'Shopify o WooCommerce.'), ('Complete costos', 'Los toma de su tienda; usted completa lo que falte.'), ('Mire cada día', 'Lee los pedidos cada 15 minutos. Meta es opcional.')],
  benes=[('💰', 'Ganancia neta', 'Por día, por producto y por anuncio.'), ('🧾', 'Cobrado contra caído', 'Sabe qué plata entró y cuál se quedó en la puerta.'), ('🏷️', 'Con su costo real', 'Si falta un costo, lo marca como aproximado.')],
  fotos=[('margin-1', 'Panel real', 'De una tienda de prueba, en el celular.')],
  prueba=('Son los libros con los que InnovaZone decide cada día.', 'Apagamos y prendemos anuncios con esta misma cuenta: lo cobrado menos producto, envío, devolución y anuncios.'),
  obj=('Yo ya lo llevo en Excel.', 'El Excel dice la verdad el día que alguien lo llena. Margin lee los pedidos solo y resta lo caído, que es lo que casi siempre falta.'),
  faq=[('¿De dónde sale el costo?', 'De su tienda: el costo por artículo en Shopify o el del producto en WooCommerce. Si falta, lo escribe una vez.'), ('¿Qué es caído?', 'Un pedido que no se cobró: cancelado, reembolsado, devuelto o contra entrega con más de 15 días sin pagar.'), ('¿Necesito Meta?', 'No. Es opcional, para ver la ganancia por anuncio.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['Ganancia neta por día, producto y anuncio', 'Cobrado, por cobrar y caído', 'Costo de producto, envío y comisión', 'Gasto de Meta por anuncio'],
  rel=['board', 'dispatch', 'closer'])

P(id='board', nombre='Board', ico='🧠', grupo='Control', acc=('#60A5FA', '#BFDBFE'), precio=mensual('board', '₡2.500', 'US$5'), pronto='control',
  title='Board, by Innova Labs · Qué decidir hoy, en su correo',
  desc='Cada mañana, un correo con la ganancia de ayer y las 3 decisiones que más plata mueven.',
  h1='Cada mañana, <em class="g">qué decidir hoy.</em>',
  lead='Board lee los números de su tienda y le manda a su correo cuánto ganó ayer, qué se cayó y las tres decisiones que más plata mueven, ordenadas por plata.',
  hero=('board-1', 'cover', 'Correo de la mañana de Board'),
  flot=[('', '☀️ 7:00 a. m.', 'En su correo'), ('ok', '3 decisiones', 'Ordenadas por plata')],
  necesidad='Los números están. Lo difícil es saber qué hacer con ellos antes de las nueve.',
  dolores=[('📊', 'Cinco paneles abiertos', 'Ventas, anuncios, envíos, costos. Y ninguna respuesta.'), ('⏳', 'Se decide tarde', 'El anuncio que perdía siguió toda la semana.'), ('🤷', 'Se decide a ojo', 'Sin ver la plata, gana la corazonada.')],
  plata=('Una decisión que llega una semana tarde ya se pagó.', 'Board la pone de primera en su correo, con la cifra que la respalda.'),
  demo=('Lea el correo antes de comprarlo', 'Cambie de día y marque lo que haría.', D_BOARD),
  pasos=[('Conecte su tienda', 'Shopify o WooCommerce.'), ('Elija la hora', 'Entre las 5 y las 11 de la mañana.'), ('Lea y decida', 'Un correo corto, ordenado por plata.')],
  benes=[('🧮', 'Cifras calculadas', 'Los números los calcula el sistema. La IA solo los explica.'), ('👥', 'Para su equipo', 'Le llega a usted y a quien usted diga.'), ('🎯', 'Al grano', 'Tres decisiones, no treinta gráficos.')],
  fotos=[('board-1', 'El correo', 'De una tienda de prueba.')],
  prueba=('Así le reporta a su dueño el consejo de InnovaZone.', 'Asesores por área y las decisiones del día cada mañana. Board es ese formato para su tienda.'),
  obj=('¿La IA no se inventa los números?', 'Cada cifra la calcula el sistema y lo que escribe la IA se revisa contra esas cifras. Si no cuadra, queda la frase del sistema.'),
  faq=[('¿Ya se puede comprar?', 'Board está en preparación. Todavía no se vende.'), ('¿Necesito Margin?', 'No. Board se vende solo.'), ('¿Y si un día la IA falla?', 'El reporte sale igual, con las mismas cifras.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['Correo cada mañana, a su hora', 'Ganancia neta de ayer y de 7 días', 'Anuncios que pierden plata', 'Pedidos caídos y atrasados', 'Las 3 decisiones del día'],
  rel=['margin', 'dispatch', 'closer'])

P(id='dispatch', nombre='Dispatch', ico='🚚', grupo='Control', acc=('#2DD4BF', '#99F6E4'), precio=mensual('dispatch', '₡2.500', 'US$5'), pronto='control',
  title='Dispatch, by Innova Labs · Guías de envío y rescate de entregas',
  desc='Cada pedido con su guía y código de barras. Si la entrega falla, el cliente decide en un enlace.',
  h1='Cada pedido sale con guía. <em class="g">El que se cae, vuelve.</em>',
  lead='Dispatch arma la guía de cada pedido para su courier. Si la entrega falla, su cliente recibe un enlace para reintentar, corregir la dirección o cancelar.',
  aviso_hero=('istmo_auto', '📦 Con Istmo la carga se sube a mano: usted la descarga, la sube al portal y toca «Ya la subí».', '📦 Con Istmo la carga sube sola y solo cuenta la que el portal confirma.'),
  hero=('dispatch-2', 'cover', 'Pantalla del cliente cuando falla una entrega'),
  flot=[('bad', 'No se entregó', 'El cliente ya fue avisado'), ('ok', 'Reintento pedido', 'Sin llamar a nadie')],
  necesidad='Copiar pedidos al courier toma horas. Y cada entrega fallida se paga igual.',
  dolores=[('⌨️', 'Guía por guía', 'La tarde se va copiando nombres y direcciones.'), ('📵', 'No contestó', 'Nadie da seguimiento y el paquete se devuelve.'), ('🗺️', 'Dirección mala', 'Un distrito equivocado y el viaje se pierde.')],
  plata=('Una devolución es envío de ida, de vuelta y un producto que no se vendió.', 'Rescatar una sola ya paga el mes.'),
  demo=('Siga un envío que falla', 'Y escoja como si fuera el cliente.', D_DISP),
  pasos=[('Conecte su tienda', 'Shopify o WooCommerce.'), ('Escoja cómo envía', 'Guía propia para su courier. Para Istmo se arma el archivo de carga.'), ('Atienda solo lo caído', 'Si algo falla, el cliente con correo recibe un enlace. Si no, usted tiene el WhatsApp listo.')],
  benes=[('🏷️', 'Guía con código', 'Con la dirección validada y el monto a cobrar.'), ('🔁', 'Rescate', 'Reintentar, corregir o cancelar, desde un enlace.'), ('🛵', 'Su mensajero también', 'Puede marcar la entrega desde la etiqueta.')],
  fotos=[('dispatch-1', 'La etiqueta', 'Con código de barras. De una tienda de prueba.'), ('dispatch-2', 'El rescate', 'Lo que ve el cliente.')],
  prueba=('Hecho con lo aprendido mandando los pedidos de InnovaZone.', 'Con reglas claras: pocos avisos, nunca de noche y sin prometer hora.'),
  obj=('¿Tengo que cambiar de courier?', 'No. Le hace la guía con código de barras para el courier que ya tiene.'),
  faq=[('¿Ya se puede comprar?', 'Dispatch está en preparación. Todavía no se vende.'), ('¿Con Istmo la carga sube sola?', 'No. Se sube a mano: usted descarga el archivo, lo sube en el portal de Istmo y toca «Ya la subí». Hasta entonces la guía no le llega al cliente.', ('istmo_auto', 'Sí. Dispatch sube la carga al portal de Istmo y solo da por buena la que el portal confirma.')), ('¿Quién paga el envío?', 'Usted, directo a su courier.'), ('¿Cobran por guía?', 'No. Es un precio fijo al mes.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['Guía de cada pedido', 'Guía propia para su courier', 'Archivo de carga para Istmo', 'Etiqueta con código de barras', 'Rescate de entregas fallidas', 'Enlace para su mensajero'],
  rel=['margin', 'board', 'doorstep'])

P(id='supply', nombre='Supply', ico='📦', grupo='Mayoreo', acc=('#EAB308', '#FDE68A'),
  precio=dict(crc='₡2.500', usd='US$5', per='al mes para vender desde 1 unidad', cta='Ver productos y activar', href='/mayoreo/', sellos=['Por mayor es gratis', 'Entre sin tarjeta', 'Se confirma existencia']),
  title='Supply, by Innova Labs · Venda productos reales sin comprar inventario',
  desc='El catálogo de InnovaZone por mayor o por dropshipping, despachado a su cliente en Costa Rica.',
  h1='Venda hoy <em class="g">sin comprar inventario.</em>',
  lead='Escoja productos del catálogo de InnovaZone. Cómprelos por mayor para su tienda, o véndalos desde 1 unidad y nosotros los enviamos a su cliente en Costa Rica, a nombre suyo.',
  hero=(None, 'cover', ''), hero_img='/img/p-camara.jpg',
  flot=[('', '📦 Miles de productos', 'Del catálogo real'), ('ok', 'A nombre suyo', 'Sin precios en el paquete')],
  necesidad='Para empezar a vender hace falta producto. Y llenar un cuarto de cajas es apostar la plata.',
  dolores=[('💸', 'Plata amarrada', 'Compra por docena y la mitad se queda guardada.'), ('🎲', '¿Qué vendo?', 'Escoger a ciegas sale caro.'), ('🕵️', 'Proveedor dudoso', 'Fotos que no son, existencias que no están.')],
  plata=('Cada caja que no se mueve es plata que no puede usar.', 'Con Supply pide la unidad cuando ya tiene al cliente.'),
  demo=('Arme un pedido de prueba', 'Escoja el modo, agregue productos y haga su cuenta.', D_SUPPLY),
  pasos=[('Entre gratis', 'Ve el catálogo y el precio por cantidad.'), ('Pida', 'Desde la misma página. Se paga de su saldo.'), ('Nosotros despachamos', 'Confirmamos existencia y lo preparamos a nombre de su tienda.')],
  benes=[('🧊', 'Sin inventario', 'Desde 1 unidad, directo a su cliente.'), ('🏬', 'O por mayor', 'Cinco o más de cada producto, gratis y sin membresía.'), ('🙈', 'Su marca, sus precios', 'El paquete va sin precios.')],
  fotos=[('supply-1', 'Un pedido en camino', 'Con su guía y botón para avisar al cliente. Tienda de prueba.')],
  prueba=('Es el mismo catálogo con el que vende InnovaZone.', 'Nosotros ya movemos esos productos todos los días.'),
  obj=('¿Y si no hay existencia?', 'Antes de despachar la confirmamos y, si algo falta, le avisamos.'),
  faq=[('¿Cuánto cuesta entrar?', 'La cuenta es gratis. Por mayor no lleva membresía. Para vender desde 1 unidad son ₡2.500 o US$5 al mes.'), ('¿Dónde veo los precios?', 'Al entrar con su cuenta gratis.'), ('¿Envían fuera de Costa Rica?', 'Hoy el despacho es en Costa Rica.'), ('¿Puedo cancelar?', 'Cuando quiera.')],
  incluye=['Catálogo de InnovaZone', 'Desde 1 unidad con Supply', 'Por mayor sin membresía', 'Paquete a nombre de su tienda, sin precios'],
  rel=['launcher', 'closer', 'showcase'])

P(id='concierge', nombre='Concierge', ico='⚡', grupo='Vender por chat', acc=('#0EA5E9', '#7DD3FC'), precio=dict(mensual('concierge', '₡3.900', 'US$9'), per='al mes · 1.000 chats'),
  title='Concierge, by Innova Labs · Un vendedor con IA dentro de su web',
  desc='Contesta, cotiza con envío y toma el pedido en su web. Una línea de código. US$9 al mes.',
  h1='Su web ya tiene visitas. <em class="g">Póngale quién les venda.</em>',
  lead='Concierge contesta las dudas, cotiza con envío y toma el pedido ahí mismo, en su página. Shopify, WooCommerce o web propia.',
  hero=(None, 'chat', ''),
  hero_chat=[('yo', '¿Llegan a Heredia? ¿Cuánto sale?'), ('', '¡Claro! Los audífonos cuestan ₡12.900 y el envío a Heredia ₡1.900.'), ('yo', 'Los quiero'), ('', '🧾 Total: <b>₡14.800</b><br>¿A nombre de quién?'), ('yo', 'Laura Mora'), ('', '✅ Listo, Laura. Su pedido quedó anotado.')],
  flot=[('', '🌙 11:48 p. m.', 'Chat de ejemplo'), ('ok', 'Pedido tomado', 'Sin que usted escriba')],
  necesidad='En una tienda física alguien contesta. En su web, el cliente duda y cierra la pestaña.',
  dolores=[('🚚', '¿Cuánto sale con envío?', 'Si tiene que buscarlo, no lo busca.'), ('🎨', '¿Lo tienen en negro?', 'Una duda pequeña detiene toda la compra.'), ('🌙', 'Son las once de la noche', 'Nadie va a contestar hasta mañana, y mañana ya no lo quiere igual.')],
  plata=('Usted paga por traer cada visita. La que se va con una duda ya le costó.', 'Concierge la atiende en el momento, con los precios de su catálogo.'),
  demo=('Háblele ahora mismo', 'Este chat es Concierge. Pregúntele lo que quiera.', D_CONCIERGE),
  pasos=[('Escoja su tienda', 'Shopify y WooCommerce: leemos su catálogo. Web propia: escribe sus productos.'), ('Pegue una línea', 'Igual que el código de Google o de Meta.'), ('Reciba pedidos', 'Con nombre, teléfono, dirección y total.')],
  benes=[('⚡', 'Contesta al instante', 'En español, inglés o portugués.'), ('🧮', 'La suma cuadra', 'El total lo hace el sistema, no la IA.'), ('📋', 'Toma el pedido', 'Confirma con el cliente y se lo deja anotado.')],
  fotos=[],
  prueba=('Usa el motor de Closer, que atiende el WhatsApp de InnovaZone.', 'Ese mismo motor ya contesta el chat de innovazone.shop.'),
  obj=('¿Y si le inventa un precio a mi cliente?', 'Los precios y la existencia salen de su catálogo y la suma la hace el sistema. Si el cliente pide una persona, le pasa su WhatsApp.'),
  faq=[('¿Cuántos chats incluye?', '1.000 al mes.'), ('¿Necesito un programador?', 'No. Es una sola línea.'), ('¿Sirve en celular?', 'Sí, en celular y en computadora.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['1.000 chats al mes', 'Cotiza con envío', 'Toma el pedido', 'Español, inglés y portugués', 'Shopify, WooCommerce o web propia'],
  rel=['closer', 'bridge', 'sync'])

P(id='sync', nombre='Sync', ico='🔄', grupo='CRM y Kommo', acc=('#22D3EE', '#A5F3FC'),
  precio=dict(crc='₡3.900', usd='US$9', per='al mes · muy pronto', cta='Avíseme por WhatsApp', wa='Quiero Sync, el conector de CRM de Innova Labs', sellos=['Todavía no se cobra', 'Le avisamos cuando abra']),
  title='Sync, by Innova Labs · Sus chats y pedidos, solos en su CRM',
  desc='Cada cliente y cada pedido de Closer y Concierge en su CRM, sin copiar nada. Muy pronto.',
  h1='Cada cliente y cada pedido, <em class="g">solos en su CRM.</em>',
  lead='Closer vende por WhatsApp y Concierge en su web. Sync le pasa a su CRM el contacto, el negocio y el detalle del pedido.',
  hero=(None, 'chat', ''), hero_chat=[('yo', 'Sí, confirmo el parlante'), ('', 'Listo, Ana. Pedido confirmado.'), ('', '🔄 Contacto y negocio creados en su CRM')],
  flot=[('', '👤 Contacto', 'Creado solo'), ('ok', '₡37.800', 'En el negocio')],
  necesidad='Si el pedido se queda en el chat, su equipo vende dos veces: una al cliente y otra al CRM.',
  dolores=[('⌨️', 'Copiar a mano', 'Nombre, teléfono, monto. Uno por uno.'), ('🕳️', 'Clientes que se pierden', 'El que no se anotó no recibe seguimiento.'), ('🧨', 'Datos pisados', 'Una mala integración borra lo que su equipo escribió.')],
  plata=('Un cliente que no quedó anotado es una recompra que no va a pasar.', 'Sync está pensado para anotar solo y completar solo lo vacío.'),
  demo=('Mire el recorrido', 'Del chat al CRM.', D_SYNC),
  pasos=[('Conecte su CRM', 'Desde su cuenta.'), ('Venda por chat', 'Con Closer y Concierge.'), ('Siga a su cliente', 'El contacto y el pedido ya están ahí.')],
  benes=[('➕', 'Solo llena', 'Completa lo vacío. No borra ni cambia lo que su equipo escribió.'), ('🔁', 'Reintenta', 'Si el CRM no responde, vuelve a intentar.'), ('1️⃣', 'Sin duplicar', 'Cada pedido tiene una sola entrada.')],
  fotos=[],
  prueba=('InnovaZone trabaja sus ventas en un CRM todos los días.', 'Y la regla es la misma: la automatización llena campos, jamás borra.'),
  obj=('¿Me va a desordenar el CRM?', 'Está diseñado para crear y completar. Lo que usted ya escribió se queda como está.'),
  faq=[('¿Ya se puede comprar?', 'Todavía no. Escríbanos y le avisamos.'), ('¿Con cuáles CRM?', 'Se está preparando para los más usados. Díganos el suyo por WhatsApp.'), ('¿Necesito Closer o Concierge?', 'Sí, Sync lleva a su CRM lo que ellos venden.')],
  incluye=['Contacto y negocio de cada conversación con teléfono o correo', 'Pedido con producto, total y dirección', 'Solo completa campos vacíos'],
  rel=['kommo', 'closer', 'concierge'])

P(id='kommo', nombre='Kommo', marca='con Innova Labs', ico='💼', grupo='CRM y Kommo', acc=('#7C9CFF', '#C7D4FF'),
  precio=dict(crc='US$25', usd='', per='por usuario al mes · precio oficial, mínimo 6 meses', cta='Cotizar por WhatsApp', wa='Quiero cotizar Kommo con Innova Labs', sellos=['Precio oficial de Kommo', 'Mínimo 6 meses']),
  title='Kommo con Innova Labs · El CRM para vender por WhatsApp',
  desc='Kommo al precio oficial, con acompañamiento de Innova Labs. Desde US$25 por usuario al mes, mínimo 6 meses.',
  h1='Todos sus chats <em class="g">en un solo embudo.</em>',
  lead='Kommo junta WhatsApp, Instagram y Facebook con un embudo de ventas. Cómprelo con Innova Labs, al precio oficial.',
  hero=('kommo-1', 'contain', 'Closer conectado a Kommo en una cuenta de prueba'),
  flot=[('', '💬 WhatsApp, Instagram y Facebook', 'En un lugar'), ('ok', 'Precio oficial', 'Sin recargo nuestro')],
  necesidad='Con los chats repartidos entre celulares, nadie sabe a quién falta contestarle.',
  dolores=[('📱', 'Un celular, un dueño', 'Si esa persona no está, la conversación tampoco.'), ('🧠', 'Seguimiento de memoria', 'El que dijo mañana se olvida.'), ('👀', 'No se ve el embudo', 'Usted no sabe cuántas ventas hay a medio camino.')],
  plata=('Cada conversación sin dueño es una venta que se enfría sola.', 'Un embudo la pone a la vista.'),
  demo=('Calcule su licencia', 'Escoja plan, usuarios y meses.', D_KOMMO),
  pasos=[('Cotice', 'Díganos plan y cuántas personas.'), ('Active', 'Con su cuenta de Kommo nueva o la que ya tiene.'), ('Ordene sus ventas', 'Cada chat en una etapa.')],
  benes=[('📥', 'Una sola bandeja', 'Su equipo ve los mismos chats.'), ('🪜', 'Embudo claro', 'Sabe en qué va cada cliente.'), ('🤖', 'Se lleva con Closer', 'Conectar Closer dentro de Kommo viene muy pronto.')],
  fotos=[('kommo-1', 'Closer dentro de Kommo', 'Vista de una cuenta de prueba. La conexión sale muy pronto.', True)],
  prueba=('InnovaZone vende todos los días con Kommo.', 'Lo conocemos por dentro porque es donde trabajamos.'),
  obj=('¿Me sale más caro comprarlo con ustedes?', 'No. La licencia va al precio oficial publicado por Kommo.'),
  faq=[('¿Se puede pagar mes a mes?', 'No. Kommo vende mínimo 6 meses.'), ('¿Qué planes hay?', 'Base US$25, Advanced US$35 y Pro US$45 por usuario al mes.'), ('¿Closer funciona dentro de Kommo?', 'Esa conexión sale muy pronto.')],
  incluye=['Licencia al precio oficial', 'Acompañamiento de Innova Labs', 'Mínimo 6 meses'],
  rel=['sync', 'closer', 'concierge'])

# ───────────────────────── Brief y Reply: dictado con la tecla fn (3-dic, DRAFT; nombres y precios aprobados por Kevin el 3-dic) ─────────────────────────
VOZ_ICONOS = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="v-mic" viewBox="0 0 24 24"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 1 0-8 0v5a4 4 0 0 0 4 4zm6-4a1 1 0 1 1 2 0 8 8 0 0 1-7 7.94V21h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-2.06A8 8 0 0 1 4 11a1 1 0 1 1 2 0 6 6 0 0 0 12 0z"/></symbol>
<symbol id="v-chispa" viewBox="0 0 24 24"><path d="M10 2l1.8 5.2L17 9l-5.2 1.8L10 16l-1.8-5.2L3 9l5.2-1.8zM18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9z"/></symbol>
<symbol id="v-burbuja" viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></symbol>
<symbol id="v-ok" viewBox="0 0 24 24"><path d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5z"/></symbol></svg>'''


def pastilla(icono='v-mic', on=False):
    return '<div class="pastilla%s"><svg><use href="#%s"></use></svg><div class="ondas">%s</div></div>' % (' on' if on else '', icono, '<i></i>' * 13)


def D_VOZ(casos):
    return VOZ_ICONOS + '''<div class="demo voz-demo"><div class="chips" style="justify-content:center;margin-bottom:22px">%s</div>
<div class="dgrid"><div class="control"><button type="button" class="tecla" aria-label="Mantener apretado para dictar el ejemplo">fn<small>mantener</small></button>
<div class="crudo" aria-live="polite"></div><p class="nota">Ejemplo escrito de antemano. La página no graba su voz.</p></div>
<div class="escena-voz"><div class="mac"><div class="barra"><i></i><i></i><i></i><span></span></div><div class="cuerpo"></div>%s</div></div></div></div>''' % (
        ''.join('<button type="button" class="chip" data-v="%s" aria-pressed="%s">%s</button>' % (v, 'true' if i == 0 else 'false', t) for i, (v, t) in enumerate(casos)), pastilla())


HERO_BRIEF = VOZ_ICONOS + '''<div class="mac"><div class="barra"><i></i><i></i><i></i><span>ChatGPT</span></div><div class="cuerpo ia" style="min-height:300px;padding-bottom:70px">
<div class="b" style="align-self:flex-end;background:#2A3A48">Escribe una descripción corta para Instagram del reloj T99.<br>- Resalta la batería de 7 días y que es resistente al agua.<br>- Agrega 3 hashtags.</div>
<div class="entrada" data-ph="Pregunte lo que quiera…"></div></div>''' + pastilla('v-chispa', True) + '</div>'

P(id='brief', nombre='Brief', ico='🎙️', grupo='Dictado con IA', acc=('#A78BFA', '#DDD6FE'), precio=dict(mensual('brief', '₡2.500', 'US$5'), per='al mes · Mac y Windows'),
  css='/premium/voz.css?v=2', js='/premium/voz.js?v=2',
  title='Brief, by Innova Labs · Hable como habla y su IA entiende a la primera',
  desc='Mantenga la tecla fn, hable, y ChatGPT, Claude o Cursor reciben una instrucción clara. App para Mac y Windows. US$5 o ₡2.500 al mes.',
  h1='Hable como habla. <em class="g">Su IA entiende a la primera.</em>',
  lead='Mantenga apretada la tecla fn y diga lo que necesita. Brief quita las muletillas, ordena la idea y la escribe donde usted está escribiendo: ChatGPT, Claude, Cursor o cualquier app.',
  hero=(None, 'html', ''), hero_html=HERO_BRIEF,
  flot=[('', '🎙️ fn', 'Mantener y hablar'), ('ok', 'Lista para pegar', 'Sin muletillas')],
  necesidad='Escribirle bien a una IA toma tiempo. Dictarle crudo sale enredado, y la respuesta también.',
  dolores=[('⌨️', 'Escribir largo', 'Una buena instrucción son varios párrafos que nadie tiene tiempo de teclear.'), ('🌀', 'Dictado enredado', 'El dictado normal copia cada eh y cada vuelta.'), ('🔁', 'Ir y volver', 'La IA no entendió y hay que explicarle otra vez.')],
  plata=('Cada vez que la IA no entiende, usted paga con su tiempo.', 'Brief le entrega la idea ordenada a la primera.'),
  demo=('Pruébelo aquí', 'Elija una app y mantenga apretada la tecla fn.', D_VOZ([('chatgpt', 'ChatGPT'), ('cursor', 'Cursor'), ('claude', 'Claude')])),
  pasos=[('Descargue la app', 'Desde su cuenta, para Mac o Windows.'), ('Enlácela', 'Con un código de 8 letras, sin contraseñas nuevas.'), ('Mantenga fn y hable', 'Al soltar, el texto aparece donde está escribiendo.')],
  benes=[('🧹', 'Sin muletillas', 'Quita los eh, o sea y las repeticiones, y respeta cada dato que usted dijo.'), ('🧭', 'Idea ordenada', 'Primero lo que quiere, después los detalles, en lista si son varias cosas.'), ('⌨️', 'En cualquier app', 'ChatGPT, Claude, Cursor, Notas o el navegador. Con fn y shift pega lo dictado tal cual.')],
  fotos=[],
  prueba=('Nació en InnovaZone, para hablarle a la IA sin escribir.', 'Brief es la versión para todos de la herramienta que usa el dueño de InnovaZone.'),
  obj=('¿Y si entiende mal lo que dije?', 'Brief no inventa: conserva cada dato que usted dijo y, si algo no se entendió, se lo marca para que lo revise.'),
  faq=[('¿Funciona en Windows o en el celular?', 'En Mac, con macOS 13 o más nuevo, y en Windows. Por ahora no hay versión para celular. La app de Windows se baja en labs.innovazone.shop/descargas/windows.'), ('¿Por qué la Mac muestra un aviso la primera vez?', 'Apple lo muestra con las apps que se bajan desde la web. Se permite una sola vez en Ajustes, Privacidad y seguridad, Abrir igualmente. El paso a paso está en labs.innovazone.shop/descargas/mac.'), ('¿Se guarda mi voz?', 'No. El audio se usa para transcribir y se borra. Si no aprieta fn, no escucha nada.'),
       ('¿En qué idioma?', 'En español. Las marcas y los nombres en inglés los escribe bien, y usted puede agregar los suyos.'), ('¿Cuántos dictados incluye?', '3.000 al mes.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['App para Mac, Apple Silicon e Intel, y para Windows', '3.000 dictados al mes', 'Hasta 5 computadoras por cuenta', 'Sus marcas y nombres bien escritos', 'Modo tal cual con fn y shift'],
  rel=['reply', 'closer', 'concierge'])

P(id='reply', nombre='Reply', ico='💬', grupo='Dictado con IA', acc=('#34D399', '#A7F3D0'), precio=dict(mensual('reply', '₡3.900', 'US$9'), per='al mes · Mac y Windows'),
  css='/premium/voz.css?v=2', js='/premium/voz.js?v=2',
  title='Reply, by Innova Labs · Dicte la idea y su cliente recibe el mensaje perfecto',
  desc='Mantenga la tecla fn, diga qué responder, y sale un mensaje de usted, corto y con la voz de su tienda, en WhatsApp, Kommo o Gmail. App para Mac y Windows. US$9 o ₡3.900 al mes.',
  h1='Usted dice la idea. <em class="g">Su cliente recibe el mensaje perfecto.</em>',
  lead='En WhatsApp, Kommo o Gmail, mantenga apretada la tecla fn y diga qué quiere responder. Reply lo escribe de usted, corto, con los precios de su catálogo y la voz de su tienda.',
  hero=(None, 'chat', ''), hero_chat=[('', 'Hola, ¿tienen el reloj T99 en negro?'), ('yo', 'Buenas tardes 😊 Sí tenemos el reloj T99 en color negro, a ₡18.900. Si me confirma hoy, le llega mañana.')],
  flot=[('', '🎙️ fn y hable', 'Desde su Mac'), ('ok', 'De usted', 'Corto y sin enredos')],
  necesidad='Contestar bien a cada cliente toma tiempo. Contestar rápido sale seco, con errores o en tú.',
  dolores=[('⏳', 'Chats que esperan', 'Mientras usted escribe, el cliente se enfría.'), ('😬', 'No suena a su tienda', 'Cada persona del equipo escribe distinto.'), ('🧮', 'Precios de memoria', 'Un precio viejo es una discusión o una venta perdida.')],
  plata=('Un cliente que espera es un cliente que le compra a otro.', 'Reply le deja el mensaje listo en segundos, con su precio correcto.'),
  demo=('Pruébelo aquí', 'Elija dónde contesta y mantenga apretada la tecla fn.', D_VOZ([('whatsapp', 'WhatsApp'), ('kommo', 'Kommo'), ('gmail', 'Gmail')])),
  pasos=[('Descargue y enlace', 'Desde su cuenta, para Mac o Windows, con un código.'), ('Ponga su voz', 'Firma, usted o tú, emojis y lo que siempre se respeta.'), ('Mantenga fn y hable', 'En WhatsApp, Kommo o Gmail el mensaje aparece listo.')],
  benes=[('🤝', 'Siempre de usted', 'Formal y cálido, corto, sin paréntesis ni corchetes, con emojis medidos.'), ('🏷️', 'Con su catálogo', 'Si nombra un producto, usa el precio de Mi tienda. Si no lo tiene, no lo inventa.'), ('🔒', 'Lo interno no sale', 'Costos o comentarios sobre el cliente se quedan fuera del mensaje.')],
  fotos=[],
  prueba=('Las reglas salen de cómo contesta InnovaZone.', 'De usted, cortos y sin paréntesis: así les escribe InnovaZone a sus clientes todos los días.'),
  obj=('¿Y si pone un precio que no es?', 'Solo usa los precios de su catálogo o los que usted dicta. Además, Reply nunca envía solo: usted ve el mensaje antes de mandarlo.'),
  faq=[('¿Envía los mensajes solo?', 'No. Lo deja escrito en el chat y usted decide si lo envía.'), ('¿Sirve con WhatsApp Web y la app de WhatsApp?', 'Sí, con las dos, y con Kommo, Gmail, Outlook o cualquier chat en su Mac.'),
       ('¿Se guarda mi voz?', 'No. El audio se usa para transcribir y se borra.'), ('¿Funciona en Windows o en el celular?', 'En Mac, con macOS 13 o más nuevo, y en Windows. Por ahora no hay versión para celular. La app de Windows se baja en labs.innovazone.shop/descargas/windows.'), ('¿Por qué la Mac muestra un aviso la primera vez?', 'Apple lo muestra con las apps que se bajan desde la web. Se permite una sola vez en Ajustes, Privacidad y seguridad, Abrir igualmente. El paso a paso está en labs.innovazone.shop/descargas/mac.'), ('¿Puedo cancelar?', 'Cuando quiera, sin multas.')],
  incluye=['App para Mac, Apple Silicon e Intel, y para Windows', '3.000 mensajes al mes', 'La voz de su tienda: firma, trato y emojis', 'Precios de su catálogo de Mi tienda', 'Hasta 5 computadoras por cuenta'],
  rel=['brief', 'closer', 'kommo'])

CLOSER_REL = dict(id='closer', nombre='Closer', ico='🤖', corto='Vende por WhatsApp', url='/closer/')
