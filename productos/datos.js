/* Innova Labs · catálogo de productos, una sola fuente para /productos/ y la portada (Kevin 2-dic).
   Precios = innova-labs-cobro src/reglas.ts y las landings de cada uno. Cambiar un precio = cambiarlo en los tres lados.
   «pronto: true» = todavía no se vende: sale con botón a WhatsApp, nunca con «Activar».
   Doorstep, Bridge, Board y Dispatch están así por la revisión del 2-dic; quitarlo cuando su Worker conteste «disponible». */
window.LABS_GRUPOS = [
  { id: 'vender', ico: '💬', titulo: 'Vender por chat', sub: 'Un vendedor con IA que contesta en segundos, cotiza con envío y toma el pedido, de día y de noche.' },
  { id: 'cobrar', ico: '💳', titulo: 'Cobrar', sub: 'Comprobantes revisados, enlaces de pago, pago al recibir y órdenes en Shopify.' },
  { id: 'contenido', ico: '🎨', titulo: 'Contenido', sub: 'Anuncios, fichas y páginas de venta hechas desde sus fotos reales. Pago único.' },
  { id: 'control', ico: '📊', titulo: 'Control', sub: 'Ganancia real, decisiones cada mañana y envíos que salen solos.' },
  { id: 'mayoreo', ico: '📦', titulo: 'Mayoreo', sub: 'Los productos reales de InnovaZone, por mayor o por dropshipping.' },
  { id: 'kommo', ico: '🔗', titulo: 'CRM y Kommo', sub: 'Sus chats y pedidos, solos en su CRM.' },
  { id: 'voz', ico: '🎙️', titulo: 'Dictado con IA', sub: 'Mantenga la tecla fn, hable, y el texto sale listo donde usted escribe. App para Mac y Windows.' },
];

window.LABS_PRODUCTOS = [
  { id: 'closer', g: 'vender', estrella: true, ico: '🤖', nombre: 'Closer', que: 'Vendedor con IA para el WhatsApp de su tienda. Contesta en segundos, cotiza con envío, toma el pedido y le da seguimiento a quien no compró.',
    crc: '₡12.900', usd: 'US$29', per: 'al mes · plan Inicio, 500 chats', desde: 'Gratis hasta 50 chats',
    planes: [['Gratis', '₡0', '50 chats al mes, sin tarjeta'], ['Inicio', '₡12.900 · US$29', '500 chats al mes'], ['Crecer', '₡44.900 · US$99', '1.000 chats al mes']],
    ver: '/closer/', activar: '/cuenta/#nueva', activarTxt: 'Probar gratis' },
  { id: 'concierge', g: 'vender', ico: '⚡', nombre: 'Concierge', que: 'El mismo vendedor con IA, dentro de su página web. Shopify, WooCommerce o web propia, con una sola línea de código.',
    crc: '₡3.900', usd: 'US$9', per: 'al mes · 1.000 chats', ver: '/concierge/', activar: '/suscribirse/?modulo=concierge' },
  { id: 'conciliador', g: 'cobrar', ico: '🧾', nombre: 'Conciliador', que: 'La IA lee el comprobante, marca los repetidos y dudosos y lo pega al pedido correcto. SINPE Móvil, transferencia, Pix, Yape y Nequi.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/conciliador/', activar: '/cuenta/?activar=conciliador#nueva' },
  { id: 'paylink', g: 'cobrar', ico: '💳', nombre: 'Paylink', que: 'Enlace de pago con tarjeta para mandar por WhatsApp, con cuotas sin recargo cada 7, 15 o 30 días.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/paylink/', activar: '/cuenta/?activar=paylink#nueva' },
  { id: 'doorstep', g: 'cobrar', ico: '🚪', nombre: 'Doorstep', que: 'Botón «Comprar y pagar al recibir» para Shopify. El cliente compra en un solo paso, sin tarjeta.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/doorstep/', activar: '/cuenta/#cobros', gratis: 'Hasta 60 pedidos gratis, sin tarjeta', activarTxt: 'Empezar gratis, sin tarjeta', pronto: true, requiere: 'shopify', wa: 'Quiero que me avisen cuando esté Doorstep de Innova Labs' },
  { id: 'bridge', g: 'cobrar', ico: '🛒', nombre: 'Bridge', que: 'Lo que vende por WhatsApp o en su web, como orden en su Shopify.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/bridge/', activar: '/cuenta/?activar=bridge#nueva', pronto: true, requiere: 'shopify', wa: 'Quiero que me avisen cuando esté Bridge de Innova Labs' },
  { id: 'studio', g: 'contenido', ico: '🎨', nombre: 'Studio', que: 'Suba la foto real de su producto y reciba un anuncio para Facebook e Instagram y una infografía para WhatsApp.',
    crc: '₡990', usd: 'US$2', per: 'pago único · 10 imágenes', ver: '/studio/', activar: '/cuenta/estudio/?p=studio', gratis: '2 imágenes gratis, sin tarjeta', activarTxt: 'Empezar gratis, sin tarjeta' },
  { id: 'launcher', g: 'contenido', ico: '🚀', nombre: 'Launcher', que: 'Pegue el enlace del proveedor y reciba la ficha lista para su Shopify, en borrador, con fotos limpias y su anuncio.',
    crc: '₡990', usd: 'US$2', per: 'pago único · 5 productos', ver: '/launcher/', activar: '/cuenta/estudio/?p=launcher' },
  { id: 'showcase', g: 'contenido', ico: '🛍️', nombre: 'Showcase', que: 'Una página de venta para un producto, con sus fotos reales y botón a su WhatsApp. Lista para anuncios.',
    crc: '₡500', usd: 'US$1', per: 'pago único · 3 páginas', ver: '/showcase/', activar: '/cuenta/estudio/?p=showcase', gratis: 'Su primera página gratis, sin tarjeta', activarTxt: 'Empezar gratis, sin tarjeta' },
  { id: 'retouch', g: 'contenido', ico: '✨', nombre: 'Retouch', que: 'Retoque de fotos personales con IA: luz, color, fondo y gente que estorba. Su cara original queda intacta.',
    crc: '₡500', usd: 'US$1', per: 'pago único · 5 fotos', ver: '/retouch/', activar: '/cuenta/estudio/?p=retouch' },
  { id: 'margin', g: 'control', ico: '📈', nombre: 'Margin', que: 'Su ganancia neta real por día, por producto y por anuncio, con el costo de cada producto. Shopify o WooCommerce.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/margin/', activar: '/suscribirse/?modulo=margin' },
  { id: 'board', g: 'control', ico: '🧠', nombre: 'Board', que: 'Cada mañana, asesores con IA le mandan por correo qué decidir según los números de su tienda.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/board/', activar: '/suscribirse/?modulo=board', pronto: true, wa: 'Quiero que me avisen cuando esté Board de Innova Labs' },
  { id: 'dispatch', g: 'control', ico: '🚚', nombre: 'Dispatch', que: 'Guías para su courier sin repetidos ni cancelados, y rescate de envíos caídos.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/dispatch/', activar: '/suscribirse/?modulo=dispatch', pronto: true, wa: 'Quiero que me avisen cuando esté Dispatch de Innova Labs' },
  { id: 'supply', g: 'mayoreo', ico: '📦', nombre: 'Supply', que: 'Productos reales de InnovaZone por mayor y por dropshipping desde 1 unidad, despachados a su cliente con su marca.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes', ver: '/supply/', activar: '/mayoreo/', activarTxt: 'Ver productos' },
  { id: 'sync', g: 'kommo', ico: '🔄', nombre: 'Sync', que: 'Cada chat y cada pedido de Closer y Concierge, solos en su CRM.',
    crc: '₡3.900', usd: 'US$9', per: 'al mes', pronto: true, requiere: 'sync', activar: '/cuenta/?activar=sync#nueva', ver: '/sync/', wa: 'Quiero Sync, el conector de CRM de Innova Labs' },
  { id: 'kommo', g: 'kommo', ico: '💼', nombre: 'Kommo', marca: 'con Innova Labs', que: 'El CRM para vender por WhatsApp, al precio oficial, con Innova Labs como partner. La conexión con Closer sale muy pronto.',
    crc: '', usd: 'US$25', per: 'por usuario al mes · precio oficial, mínimo 6 meses', desdeUsd: true, requiere: 'kommo', activar: '/kommo/comprar/#comprar', ver: '/kommo/', wa: 'Quiero cotizar Kommo con Innova Labs', activarTxt: 'Cotizar por WhatsApp' },
  { id: 'brief', g: 'voz', ico: '🎙️', nombre: 'Brief', que: 'Hable como habla y ChatGPT, Claude o Cursor reciben una instrucción clara y ordenada. App para Mac y Windows.',
    crc: '₡2.500', usd: 'US$5', per: 'al mes · 3.000 dictados', ver: '/brief/', activar: '/cuenta/?activar=brief#nueva' },
  { id: 'reply', g: 'voz', ico: '💬', nombre: 'Reply', que: 'Dicte la idea y su cliente recibe un mensaje de usted, corto y con los precios de su catálogo, en WhatsApp, Kommo o Gmail. App para Mac y Windows.',
    crc: '₡3.900', usd: 'US$9', per: 'al mes · 3.000 mensajes', ver: '/reply/', activar: '/cuenta/?activar=reply#nueva' },
];

window.LABS_FUNCIONES = [
  ['Vendedor con IA', '₡6.900 · US$15', 'vendedor'], ['Seguimiento a quien no compró', '₡3.900 · US$9', 'seguimiento'], ['Recompra', '₡3.900 · US$9', 'recompra'],
  ['Atención y garantías', '₡3.900 · US$9', 'atencion'], ['Cobra desde el chat', '₡3.900 · US$9', 'cobro'], ['Conexión con Shopify o Kommo', '₡3.900 · US$9', 'conexion'],
  ['Reporte de ventas', '₡2.500 · US$5', 'reporte'], ['Botón de ubicación', '₡2.500 · US$5', 'ubicacion'], ['Panel de chats y pedidos', '₡2.500 · US$5', 'panel'],
];
