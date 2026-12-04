# -*- coding: utf-8 -*-
"""Datos de las landings «historia con scroll». Una entrada por producto en HIST; gen.py hace el resto.

Cómo se llena una entrada nueva (las 15 que faltan): ver el comentario largo al final del archivo.
Reglas: de usted, frases cortas, sin paréntesis ni corchetes en el texto visible, sin cifras ni testimonios inventados.
Todo lo que sea un ejemplo lleva la etiqueta «Escena de ejemplo». Las cifras reales son de InnovaZone y ya estaban en la web."""

# En «dicho», las muletillas que Brief y Reply quitan van entre llaves: {eh}. Se ven tachadas al limpiar.

# Voz de InnovaZone: mensaje real del bot, copiado de /closer/ sin editar.
MSG_COTIZA = ('📦 Sí, hacemos envíos a todo Costa Rica.\n🏢 Somos InnovaZone S.R.L., empresa registrada en Costa Rica y Estados Unidos.\n'
              '💰 *₡33.600*\n🚚 En el GAM: *₡35.500* con envío, le llega mañana lunes; paga al recibir.\n'
              '📦 Fuera del GAM: *₡36.500* con envío; solo ahí se adelantan ₡2.900 del envío por SINPE Móvil.\n*¿Le tomo el pedido?*')
MSG_PEDIDO = ('💰 En total le queda en *₡36.500*.\n📦 ¿Se lo despacho?\n🆔 Pedido #24598296\n'
              'Si prefiere, también puede pagarlo con tarjeta por adelantado con un enlace seguro: son *₡41.200*. '
              'O en 4 pagos semanales de *₡8.400* sin recargo.')

PAIN_FILAS = [['¿Precio?', '2:47'], ['Hola, ¿hacen envíos a Cartago?', '2:46'], ['¿Lo tiene en negro?', '2:44'], ['Buenas, me interesa', '2:41'],
              ['¿Cuánto sale con envío?', '2:39'], ['¿Todavía lo tienen?', '2:33'], ['¿Lo entregan mañana?', '2:30'],
              ['¿Puedo pagar al recibir?', '2:26'], ['Hola, ¿siguen abiertos?', '2:19'], ['¿Tiene garantía?', '2:12']]

# Closer no está en productos.py: su landing vieja se editaba a mano. Aquí queda como un producto más.
CLOSER = dict(
    id='closer', nombre='Closer', ico='🤖', grupo='Vender por chat', acc=('#0EA5E9', '#7DD3FC'),
    precio=dict(crc='₡12.900', usd='US$29', per='al mes · plan Inicio, 500 chats', cta='Probar 14 días gratis', href='/suscribirse/?plan=inicio',
                sellos=['14 días gratis', 'Sin permanencia', 'Pago seguro con ONVO']),
    title='Closer, by Innova Labs · Ventas en piloto automático',
    desc='Closer, by Innova Labs: el vendedor con IA que atiende el WhatsApp de InnovaZone día y noche. Contesta en segundos, cotiza con envío y toma el pedido. Desde US$0.',
    benes=[('💬', 'Contesta en segundos', 'De día y de madrugada. Entiende fotos y audios.'),
           ('🚚', 'Cotiza y toma el pedido', 'Precio con envío, día de entrega y ubicación con un toque.'),
           ('💳', 'Cobra en el mismo chat', 'Contra entrega por SINPE Móvil, tarjeta con enlace seguro o 4 pagos semanales.')],
    faq=[('¿Necesito saber de tecnología?', 'No. Ocupa su número de WhatsApp y su lista de productos con precios. Si ya está en Shopify, la leemos de ahí.'),
         ('¿Puedo probarlo gratis?', 'Sí. Hay un plan gratis de 50 chats sin tarjeta. Los planes pagos arrancan con 14 días gratis.'),
         ('¿Y si no me cierra ventas?', 'Si en 30 días no le cierra ventas, le devolvemos su primer mes. Aplica solo al primer mes pagado. El bot tuvo que estar conectado y con el catálogo cargado.'),
         ('¿Puedo llevarme solo una parte?', 'Sí. El vendedor con IA va por US$15 al mes. Seguimiento, recompra, garantías y cobro, por US$9 cada uno.'),
         ('¿Hay contrato?', 'No. Cancela cuando quiera, sin permanencia y sin letra chica.')],
    incluye=['Vendedor con IA que contesta, cotiza y toma el pedido', 'Entiende fotos y audios, de día y de madrugada', 'Cobra desde el chat',
             'Seguimiento a quien no compró', 'Plan gratis de 50 chats, sin tarjeta'],
    rel=['concierge', 'conciliador', 'sync'])

HIST = {}

# ───────────────────────────── CLOSER ─────────────────────────────
HIST['closer'] = dict(
    p=CLOSER,
    dolor='A las 2:47 de la madrugada le escriben. Nadie contesta.',
    sub='Le compran al primero que conteste. Mañana ya le habrán comprado a otro.',
    problema=dict(
        kick='Esto pasa cada noche', t='El cliente le compra al que contesta primero.',
        s='No al más barato. Al primero. Y de noche no contesta nadie.',
        viz='pila', cls='hv dos', ej=True, mal=True,
        cfg=dict(hora='2:47 a. m. · su tienda está cerrada', filas=PAIN_FILAS, fin=40, etiqueta='clientes sin respuesta'),
        sin='Le escribieron 40 clientes. Nadie les contestó.'),
    solucion=dict(
        kick='La solución, funcionando', t='Closer contesta en segundos, cotiza y cierra.',
        s='Es un chat real de InnovaZone, sin editar. Solo tapamos datos de clientes.',
        viz='chat', cls='hv dos',
        cfg=dict(nombre='InnovaZone', estado='en línea', ini='IZ',
                 msgs=[dict(r='in', x='¿Hacen envíos?', t='5:06 p. m.'), dict(r='out', x=MSG_COTIZA, t='5:06 p. m.'),
                       dict(r='in', x='Sí, lo quiero', t='5:17 p. m.'), dict(r='out', x=MSG_PEDIDO, t='5:29 p. m.', btn='🔒 Pagar con tarjeta · enlace seguro')],
                 lado=dict(rotulo='Respondió en', ini='0 s', fin=15, suf=' s', etq='Chat real, domingo 29 de noviembre'),
                 chips=['Cotizó con envío', 'Pedido #24598296']),
        sin='Quince segundos después de «¿Hacen envíos?», la venta estaba armada: precio, envío, día de entrega y número de pedido.'),
    extra=[dict(
        kick='La cuenta', t='Menos que un día de salario.', s='Y trabaja todo el mes, de día y de noche.',
        viz='contador', cls='hv',
        cfg=dict(izq=dict(rot='Una persona', pre='₡', fin=450000, nota='al mes, con cargas sociales. Salario de referencia en Costa Rica; varía por país.'),
                 der=dict(rot='Closer', txt='US$29', nota='al mes, plan Inicio. 24 horas, los 7 días de la semana.'),
                 pie='35 veces más barato que una persona.'),
        sin='Una persona cuesta ₡450.000 al mes con cargas sociales. Closer, US$29 al mes: 35 veces más barato.')],
    prueba=dict(
        kick='Probado en nuestra tienda', t='No es una demo. Es el vendedor de InnovaZone.',
        s='Primero vendió lo nuestro. Ahora vende lo suyo. Todo sale del sistema que hoy atiende la tienda.',
        cifras=[(959, '', 'pedidos en noviembre', 'Registrados en InnovaZone'), (16, ' s', 'en contestar', 'Mediana de 12.842 respuestas del bot'),
                (23704, '', 'respuestas del bot', 'Del 16 al 30 de noviembre de 2026')],
        grafico=dict(titulo='Pedidos por mes en InnovaZone', barras=[('Julio', 662), ('Agosto', 605), ('Setiembre', 820), ('Octubre', 892), ('Noviembre', 959)],
                     fuente='Pedidos registrados de InnovaZone, de julio a noviembre de 2026.'),
        fuente='Datos de InnovaZone, nuestra propia tienda. Muestran dónde nace Closer; no son una promesa de resultados.'),
    planes=[('Gratis', 'US$0', 'Hasta 50 chats al mes. Sin tarjeta.'), ('Inicio', 'US$29', '500 chats al mes. 14 días gratis.'),
            ('Crecer', 'US$99', '1.000 chats al mes. 14 días gratis.')],
    garantia='Si en 30 días no le cierra ventas, le devolvemos su primer mes.',
    cierre='Que no vuelva a pasar.',
)

# ───────────────────────────── REPLY ─────────────────────────────
HIST['reply'] = dict(
    dolor='Mientras usted escribe, su cliente se enfría.',
    sub='Contestar rápido sale seco. Contestar bien toma tiempo. Reply hace las dos.',
    problema=dict(
        kick='Esto pasa todos los días', t='Un cliente que espera le compra a otro.',
        s='Usted busca el precio, piensa cómo decirlo y escribe. Mientras tanto, el cliente abrió otra pestaña.',
        viz='espera', cls='hv dos', ej=True, mal=True,
        cfg=dict(nombre='Cliente', cliente='Hola, ¿todavía tienen el reloj T99 en negro? ¿Cuánto cuesta?', hora='2:41 p. m.',
                 cliente2='¿Hola? ¿Me pueden contestar?', etiqueta='Su cliente esperando', segundos=840, sello='Le compró a otro'),
        sin='Mientras usted escribe, su cliente se enfría. Un cliente que espera le compra a otro.'),
    solucion=dict(
        kick='Mantenga fn y hable', t='Usted dice la idea. Sale el mensaje.',
        s='De usted, corto y con el precio de su catálogo. En WhatsApp, Kommo o Gmail.',
        viz='voz', cls='hv dos',
        cfg=dict(casos=[
            dict(k='WhatsApp', app='WhatsApp · su cliente', tipo='chat', previo='Hola, ¿todavía tienen el reloj T99 en negro? ¿Cuánto cuesta?',
                 dicho='{eh} dile que sí, que sí tenemos el T99 en negro, que cuesta dieciocho mil novecientos y que si me confirma hoy le llega mañana, {ah} y que puede pagar contra entrega',
                 sale='Buenas tardes 😊 Sí tenemos el reloj T99 en color negro, a ₡18.900. Si me confirma hoy, le llega mañana y puede pagar contra entrega.',
                 nota='Listo en su chat. Usted decide si lo envía.'),
            dict(k='Kommo', app='Kommo · Ana Solís', tipo='chat', previo='El pedido no me ha llegado y ya pasaron dos días',
                 dicho='{este} pídele disculpas, dile que ya revisé y el mensajero lo tiene para hoy en la tarde, y que cualquier cosa me escribe a este mismo número',
                 sale='Doña Ana, le pido disculpas por la espera. Ya lo revisé: el mensajero lo tiene para entregárselo hoy en la tarde. Cualquier cosa, me escribe a este mismo número.',
                 nota='Listo en su chat. Usted decide si lo envía.'),
            dict(k='Gmail', app='Gmail · Re: Cotización de 20 audífonos', tipo='correo',
                 dicho='{mira} respóndele que por veinte unidades le damos a nueve mil novecientos cada uno, que el envío va incluido en la GAM y que la oferta vale hasta el viernes, firma como Ana de Tienda Sol',
                 sale='Buenas tardes:\n\nGracias por escribirnos. Por 20 unidades, el precio es de ₡9.900 cada una, con envío incluido dentro de la GAM. La oferta es válida hasta el viernes.\n\nQuedo atenta a su confirmación.\n\nAna, de Tienda Sol',
                 nota='Listo en su correo. Usted decide si lo envía.')]),
        sin='Usted dicta la idea y Reply escribe el mensaje de usted, corto, con el precio de su catálogo. Usted lo ve antes de enviarlo.'),
    benes=[('🤝', 'Siempre de usted', 'Formal, cálido y corto. Con la voz de su tienda, sin enredos.'),
           ('🏷️', 'Con su catálogo', 'Si usted nombra un producto, usa el precio de Mi tienda. Si no lo tiene, no lo inventa.'),
           ('🔒', 'Usted manda', 'Nunca envía solo: usted ve el mensaje antes de mandarlo. Lo interno se queda fuera.')],
    prueba=dict(
        kick='Nació en una tienda real', t='Así les escribe InnovaZone a sus clientes.',
        s='Las reglas de Reply salen de cómo contesta InnovaZone todos los días: de usted, corto y claro.',
        burbujas=[('Chat real de InnovaZone, sin editar', [('in', '¿Hacen envíos?'), ('out', MSG_COTIZA)])],
        fuente='Mensaje real del vendedor con IA de InnovaZone, del 29 de noviembre de 2026.'),
    descargas=[('Descargar para Mac', '/descargas/mac/'), ('Descargar para Windows', '/descargas/windows/')],
    cierre='Conteste mejor, y primero.',
)

# ───────────────────────────── BRIEF ─────────────────────────────
HIST['brief'] = dict(
    dolor='Hablar es rápido. Escribirle bien a la IA, no.',
    sub='Y si dicta crudo, sale enredado. Y la respuesta también.',
    problema=dict(
        kick='Dictar crudo tampoco sirve', t='El dictado normal copia cada eh y cada vuelta.',
        s='La IA recibe el enredo tal cual. Y responde igual de enredado.',
        viz='enredo', cls='hv', ej=True, mal=True,
        cfg=dict(rotulo='Usted habla así',
                 dicho='{eh} necesito que me hagas {este}, una descripción para el reloj T99, que sea corta, {digamos} para Instagram, {este}, que resalte la batería, {eh}, y que es resistente al agua, y ponle tres hashtags',
                 ia=dict(quien='ChatGPT', txt='¿Podría darme más detalles? No me queda claro qué quiere resaltar.'), sello='Y otra vez desde cero'),
        sin='El dictado normal copia cada eh y cada vuelta. La IA no entiende y hay que explicarle otra vez.'),
    solucion=dict(
        kick='Mantenga fn y hable', t='Hable como habla. Sale una instrucción clara.',
        s='Brief quita las muletillas, ordena la idea y respeta cada dato que usted dijo.',
        viz='voz', cls='hv dos',
        cfg=dict(casos=[
            dict(k='ChatGPT', app='ChatGPT', tipo='ia',
                 dicho='{eh} necesito que me hagas {este}, una descripción para el reloj T99, que sea corta, {o sea} para Instagram, {digamos} que resalte la batería de siete días y que es resistente al agua, y ponle tres hashtags',
                 sale='Escribe una descripción corta para Instagram del reloj T99.\n- Resalta la batería de 7 días y que es resistente al agua.\n- Agrega 3 hashtags.',
                 nota='Instrucción lista. Se escribe donde usted está escribiendo.'),
            dict(k='Cursor', app='Cursor · tienda/checkout.ts', tipo='ia',
                 dicho='{mira} el botón de pagar en el checkout se queda pegado cuando la tarjeta falla, {eh} revisa por qué y que vuelva a quedar habilitado, y no toques lo del cupón',
                 sale='El botón de pagar del checkout se queda deshabilitado cuando la tarjeta falla.\n- Revisa por qué pasa.\n- Haz que vuelva a quedar habilitado después del error.\n- No toques la lógica del cupón.',
                 nota='Instrucción lista. Se escribe donde usted está escribiendo.'),
            dict(k='Claude', app='Claude', tipo='ia',
                 dicho='ayúdame con un correo para mi proveedor, que le pido que me mande las fotos reales del producto antes del lunes, {este} que sea amable pero firme',
                 sale='Redacta un correo para mi proveedor pidiéndole que me envíe las fotos reales del producto antes del lunes. Tono amable pero firme.',
                 nota='Instrucción lista. Se escribe donde usted está escribiendo.')]),
        sin='Usted dicta con muletillas y Brief entrega una instrucción corta, ordenada y lista para ChatGPT, Claude o Cursor.'),
    prueba=dict(
        kick='Nació en una tienda real', t='Es la herramienta con la que el dueño de InnovaZone le habla a la IA.',
        s='Brief es la versión para todos de lo que él usa cada día, sin escribir.',
        fuente='InnovaZone es la tienda del dueño de Innova Labs y usa estas herramientas a diario.'),
    descargas=[('Descargar para Mac', '/descargas/mac/'), ('Descargar para Windows', '/descargas/windows/')],
    cierre='Hable. Su IA entiende.',
)

# ───────────────────────────── SYNC ─────────────────────────────
CRM_CAMPOS = [['Contacto', 'Ana Solís'], ['Teléfono', '+506 8888 7777'], ['Negocio', 'Parlante X'], ['Monto', '₡37.800'], ['Nota', 'Heredia · contra entrega']]
HIST['sync'] = dict(
    dolor='Su equipo vende dos veces: al cliente y al CRM.',
    sub='Copiar a mano cada pedido se olvida, se pisa y se pierde.',
    problema=dict(
        kick='Esto pasa hoy', t='Un cliente que no quedó anotado es una recompra que no va a pasar.',
        s='Nombre, teléfono, monto. Uno por uno. Y siempre se queda algo sin anotar.',
        viz='manual', cls='hv dos', ej=True, mal=True,
        cfg=dict(titulo='CRM · anotando a mano', campos=CRM_CAMPOS, faltan=2, fin=5, etiqueta='pedidos sin anotar'),
        sin='Copiar a mano: nombre, teléfono, monto, uno por uno. El que no se anotó no recibe seguimiento.'),
    solucion=dict(
        kick='Mire el recorrido', t='Del chat al CRM, sin copiar nada.',
        s='Contacto, negocio y detalle del pedido, solos.',
        viz='flujo', cls='hv',
        cfg=dict(nombre='Ana Solís', estado='en línea', ini='AS', titulo='Su CRM',
                 msgs=[dict(r='in', x='Sí, confirmo el parlante. A nombre de Ana Solís, en Heredia, contra entrega.', t=''), dict(r='out', x='Listo, Ana. Su pedido quedó confirmado.', t='')],
                 campos=CRM_CAMPOS, dup='Si el mismo pedido llega otra vez, ya estaba. No se duplica.'),
        sin='Sync pasa a su CRM el contacto, el negocio y el detalle de cada pedido, sin que nadie copie nada.'),
    prueba=dict(
        kick='Nació en una tienda real', t='InnovaZone trabaja sus ventas en un CRM todos los días.',
        s='Y la regla es la misma: la automatización llena campos, jamás borra.',
        fuente='InnovaZone es la tienda del dueño de Innova Labs y usa estas herramientas a diario.'),
    cierre='Que ningún cliente se quede sin anotar.',
)


# ───────────────────── ¿PARA QUIÉN ES? una tarjeta por oficio ─────────────────────
# c = dict(k=oficio, ico, necesidad, sol, de=(rótulo, texto de partida), a=(rótulo, lo que sale), href=/para/... opcional)
# Los textos de «de» y «a» son ejemplos escritos de antemano. Las páginas /para/ ya existen: aquí solo se enlazan.
RUBROS = {'ropa': '/para/ropa/', 'comida': '/para/comida/', 'belleza': '/para/belleza/', 'servicios': '/para/servicios/', 'tecnologia': '/para/tecnologia/'}

HIST['brief']['para'] = [
    dict(k='Oficina', ico='🏢', necesidad='Correos, actas y resúmenes que nadie quiere teclear.',
         sol='Usted dicta el correo con sus palabras y sale una instrucción ordenada, lista para pegar en su IA.',
         de=('Usted dice', 'eh dile a Marta que la reunión pasa al jueves, este, a las dos, y que traiga el informe'),
         a=('Sale', 'Redacta un correo para Marta.\n- La reunión pasa al jueves a las 2:00 p. m.\n- Pide que traiga el informe.')),
    dict(k='Docentes y estudiantes', ico='🎓', necesidad='Planes de clase, guías y trabajos que toman horas de escribir.',
         sol='Dicte lo que necesita y la IA recibe un pedido claro, con el nivel, el tema y el tiempo.',
         de=('Usted dice', 'necesito un plan de clase de ciencias para quinto grado, este, sobre el ciclo del agua, que dure cuarenta minutos y tenga una actividad'),
         a=('Sale', 'Crea un plan de clase de ciencias para quinto grado sobre el ciclo del agua.\n- Duración: 40 minutos.\n- Incluye una actividad.')),
    dict(k='Salud', ico='🩺', necesidad='Notas de consulta y resúmenes al final de un día largo.',
         sol='Dicte la nota y sale ordenada. Dicte sin nombres ni datos que identifiquen a la persona.',
         de=('Usted dice', 'eh ordena esta nota, adulto con dolor de espalda hace tres semanas, este, que mejora con reposo'),
         a=('Sale', 'Ordena esta nota de consulta.\n- Dolor de espalda desde hace 3 semanas.\n- Mejora con reposo.')),
    dict(k='Abogados y contadores', ico='⚖️', necesidad='Explicarle lo mismo a cada cliente, una y otra vez, por escrito.',
         sol='Dicte lo que quiere decirle a su cliente y sale claro, sin vueltas, listo para revisar.',
         de=('Usted dice', 'redacta un correo al cliente explicándole que el trámite tarda dos semanas, eh y que necesito los documentos antes del lunes'),
         a=('Sale', 'Redacta un correo para el cliente.\n- El trámite tarda 2 semanas.\n- Necesito los documentos antes del lunes.')),
    dict(k='Creadores de contenido', ico='🎬', necesidad='Guiones, descripciones y títulos para cada publicación.',
         sol='Hable la idea mientras camina y la IA recibe un pedido ordenado.',
         de=('Usted dice', 'o sea quiero un guion de un reel de treinta segundos, este, sobre cómo organizar el escritorio, con un gancho al inicio'),
         a=('Sale', 'Escribe el guion de un reel de 30 segundos sobre cómo organizar el escritorio.\n- Empieza con un gancho.')),
    dict(k='Comercio y tiendas', ico='🛍️', necesidad='Descripciones, anuncios y respuestas para cada producto nuevo.',
         sol='Dicte el producto y lo que quiere resaltar. La IA recibe todo claro.',
         de=('Usted dice', 'eh una descripción corta del reloj T99, digamos para Instagram, que resalte la batería'),
         a=('Sale', 'Escribe una descripción corta para Instagram del reloj T99.\n- Resalta la batería.'), href=RUBROS['tecnologia']),
]

HIST['reply']['para'] = [
    dict(k='Comercio y tiendas', ico='🛍️', necesidad='Clientes que preguntan precio y disponibilidad mientras usted atiende el mostrador.',
         sol='Dicte la idea y el cliente recibe un mensaje de usted, corto y con el precio de su catálogo.',
         de=('Usted dice', 'eh dile que sí tenemos el T99 en negro y que le llega mañana si confirma hoy'),
         a=('Sale', 'Buenas tardes 😊 Sí tenemos el reloj T99 en negro. Si me confirma hoy, le llega mañana.'), href=RUBROS['tecnologia']),
    dict(k='Oficina', ico='🏢', necesidad='Una bandeja llena de correos que hay que contestar bien y rápido.',
         sol='Dicte la respuesta en Gmail y sale un correo formal, corto y cordial.',
         de=('Usted dice', 'mira respóndele al proveedor que recibimos el pedido y que el pago sale el viernes'),
         a=('Sale', 'Buenas tardes:\n\nRecibimos su pedido. El pago sale el viernes.\n\nQuedo atento a cualquier consulta.')),
    dict(k='Servicios', ico='🛠️', necesidad='Agendar visitas y citas por WhatsApp sin dejar el trabajo a medias.',
         sol='Dicte el espacio que tiene y el cliente recibe la propuesta de horario, de usted.',
         de=('Usted dice', 'dile que tengo espacio el martes a las diez y que me confirme'),
         a=('Sale', 'Buenas tardes. Tengo espacio el martes a las 10:00 a. m. ¿Me confirma si le queda bien?'), href=RUBROS['servicios']),
    dict(k='Docentes', ico='🎓', necesidad='Mensajes a padres de familia y estudiantes, siempre con buen trato.',
         sol='Dicte la idea y sale un mensaje respetuoso, claro y corto.',
         de=('Usted dice', 'eh avísale a la mamá que mañana hay prueba de matemática y que repase los quebrados'),
         a=('Sale', 'Buenas tardes, señora. Mañana tenemos prueba de matemática. Le agradezco que repase los quebrados con su hijo.')),
    dict(k='Salud', ico='🩺', necesidad='Confirmar citas y dar indicaciones sin pasar la tarde escribiendo.',
         sol='Dicte la indicación y el paciente recibe un mensaje claro. No dicte datos clínicos privados.',
         de=('Usted dice', 'dile que su cita es el jueves a las nueve y que llegue diez minutos antes'),
         a=('Sale', 'Buenos días. Su cita es el jueves a las 9:00 a. m. Le pedimos llegar 10 minutos antes.')),
    dict(k='Abogados y contadores', ico='⚖️', necesidad='Clientes que escriben a todas horas y esperan una respuesta seria.',
         sol='Dicte la respuesta y sale formal, precisa y lista para que usted la revise.',
         de=('Usted dice', 'este dile que ya presenté la declaración y que le mando el comprobante hoy'),
         a=('Sale', 'Estimado cliente, ya presenté su declaración. Hoy mismo le envío el comprobante.')),
    dict(k='Creadores de contenido', ico='🎬', necesidad='Marcas y seguidores que escriben, y cada mensaje cuenta.',
         sol='Dicte la respuesta y sale cordial y profesional, con su estilo.',
         de=('Usted dice', 'eh dile a la marca que me interesa y que me mande la propuesta con fechas'),
         a=('Sale', 'Buenas tardes. Me interesa la colaboración. ¿Me puede enviar la propuesta con las fechas?')),
]

HIST['closer']['para'] = [
    dict(k='Comercio y tiendas', ico='🛍️', necesidad='Clientes que escriben de noche y le compran al que contesta primero.',
         sol='Closer contesta, cotiza con envío y toma el pedido, a cualquier hora.',
         de=('Cliente escribe', '¿Todavía lo tienen? ¿Cuánto sale con envío?'),
         a=('Closer contesta', 'Sí, lo tenemos. Le doy el precio con envío y, si quiere, le tomo el pedido ahora mismo.'), href=RUBROS['ropa']),
    dict(k='Comida', ico='🍔', necesidad='Pedidos que entran en plena hora pico y se quedan sin contestar.',
         sol='Closer atiende cada consulta al momento para que usted cocine.',
         de=('Cliente escribe', 'Hola, ¿hacen entregas hoy?'),
         a=('Closer contesta', 'Sí, hacemos entregas hoy. ¿Qué le gustaría pedir?'), href=RUBROS['comida']),
    dict(k='Belleza', ico='💄', necesidad='Preguntas sobre productos y tonos mientras usted atiende a otra clienta.',
         sol='Closer responde dudas y toma el pedido sin que usted deje de trabajar.',
         de=('Cliente escribe', '¿Ese tono sirve para piel morena?'),
         a=('Closer contesta', 'Con gusto le ayudo. Cuénteme cómo es su piel y le recomiendo el tono.'), href=RUBROS['belleza']),
    dict(k='Servicios', ico='🛠️', necesidad='Consultas de gente que quiere saber si usted llega a su zona.',
         sol='Closer contesta primero, pide los datos y le deja la consulta lista.',
         de=('Cliente escribe', 'Buenas, ¿hacen visitas en Heredia?'),
         a=('Closer contesta', 'Buenas tardes. Cuénteme qué necesita y en qué zona está para ayudarle.'), href=RUBROS['servicios']),
    dict(k='Educación', ico='🎓', necesidad='Interesados en un curso que preguntan fechas y precios fuera de horario.',
         sol='Closer da la información del curso y deja registrado al interesado.',
         de=('Cliente escribe', 'Hola, ¿cuándo empieza el próximo curso?'),
         a=('Closer contesta', 'Hola. Con gusto le cuento. ¿Qué curso le interesa?')),
]

HIST['sync']['para'] = [
    dict(k='Comercio y tiendas', ico='🛍️', necesidad='Pedidos que se venden por chat y nadie anota en el CRM.',
         sol='Sync crea el contacto y el negocio solos, con el detalle del pedido.',
         de=('En el chat', 'Confirmo el parlante, a nombre de Ana Solís, en Heredia.'),
         a=('En su CRM', 'Contacto: Ana Solís\nNegocio: Parlante X\nNota: Heredia, contra entrega')),
    dict(k='Servicios', ico='🛠️', necesidad='Consultas por WhatsApp que se pierden entre mensajes.',
         sol='Cada conversación con teléfono queda como contacto, para darle seguimiento.',
         de=('En el chat', 'Necesito una revisión eléctrica, mi número es 8888 7777.'),
         a=('En su CRM', 'Contacto nuevo\nTeléfono: 8888 7777\nNota: revisión eléctrica'), href=RUBROS['servicios']),
    dict(k='Equipos de ventas', ico='🏢', necesidad='Varias personas atendiendo y cada una anota distinto, o no anota.',
         sol='Todos los pedidos llegan igual al CRM, sin pisar lo que su equipo escribió.',
         de=('Antes', 'Cada vendedor copia a mano, a su manera.'),
         a=('Con Sync', 'Una sola entrada por pedido, siempre con los mismos campos.')),
    dict(k='Abogados y contadores', ico='⚖️', necesidad='Clientes nuevos que escriben y hay que dejarlos anotados para no perderlos.',
         sol='Cada cliente nuevo queda como contacto, con lo que dijo en el chat.',
         de=('En el chat', 'Quiero que me ayuden con una sucesión.'),
         a=('En su CRM', 'Contacto nuevo\nNota: consulta por una sucesión')),
]

# ──────────────────────────────────────────────────────────────────────────────────────────────
# CÓMO SE LLENA UNA ENTRADA NUEVA (para las otras 15)
#
#   HIST['id'] = dict(
#       dolor='Una frase grande, la que el cliente siente.',   # va como h1, se enciende con el scroll
#       sub='Una línea de apoyo.',
#       problema=dict(kick=..., t=..., s=..., viz='pila'|'espera'|'enredo'|'manual', cls='hv dos', ej=True, mal=True,
#                     cfg={...}, sin='Texto para quien no tiene JavaScript.'),
#       solucion=dict(kick=..., t=..., s=..., viz='chat'|'voz'|'flujo'|'contador', cls='hv dos', cfg={...}, sin=...),
#       extra=[dict(...)],                    # opcional: más escenas, misma forma que solucion
#       benes=[(emoji, titulo, texto)] * 3,   # opcional: si falta, usa los de productos.py
#       prueba=dict(kick, t, s, cifras=[(n, sufijo, etiqueta, fuente)], grafico=dict(titulo, barras=[(etq, valor)], fuente),
#                   burbujas=[(rotulo, [(in|out, texto)])], fuente=...),   # todo opcional salvo kick, t, s
#       planes=[(nombre, precio, detalle)],   # opcional: 3 tarjetas de plan en vez del precio único
#       para=[dict(k, ico, necesidad, sol, de=(rótulo, texto), a=(rótulo, texto), href=/para/x/)],   # «¿Para quién es?», 4 a 7 oficios
#       descargas=[(texto, href)], garantia=..., cierre='Frase del botón final.',
#       faq=[...], incluye=[...],             # opcional: si faltan, usa los de productos.py
#   )
# Todo lo que no se pone sale de productos.py: precio, botón, sellos, comparativa, preguntas, relacionados.
# Escenas disponibles en premium/historia.js, variable V: pila, espera, enredo, manual, chat, voz, flujo, contador.
# Una escena nueva = una función más en V y su cfg aquí. Productos de pago único o sin chat pueden usar
# «contador» y el gráfico de la prueba, que no necesitan JavaScript propio.
# ──────────────────────────────────────────────────────────────────────────────────────────────

import historias_lote_b  # noqa: E402,F401  lote B de landings con historia
import historias_lote_a  # noqa: E402,F401  Lote A: concierge, conciliador, paylink, doorstep, bridge, supply y kommo
