# -*- coding: utf-8 -*-
"""Comparativa honesta contra la competencia, una por landing (Kevin 3-dic: «revisa quién más vende esos productos… y mejora todo»).

Reglas:
- Solo precios vistos en la página OFICIAL de cada marca, con su enlace. Nada de cifras de terceros.
- Fecha visible: los precios de otros cambian.
- Sin paréntesis ni corchetes en el texto visible (regla de Kevin, la revisa gen.sin_parentesis).
- Cada fila: (marca, precio, nota corta, url). La nuestra va primero y sale destacada.
Fuentes completas: notas competencia-*-3dic.md de la carpeta compartida de Innova Labs.
"""

FECHA = '3 de diciembre de 2026'

COMPETENCIA = {
    'closer': {
        'titulo': 'Closer completo, por US$29 al mes.',
        'nuestra': ('US$29 al mes', 'Plan Inicio: Closer completo con 500 chats. Y un plan gratis de 50 chats, sin tarjeta'),
        'otros': [
            ('Wati', 'US$45 al mes', 'Plan Growth con pago anual', 'https://www.wati.io/pricing/'),
            ('Respond.io', 'US$79 al mes', 'Plan Starter con pago anual', 'https://respond.io/pricing'),
            ('Leadsales', 'US$97 al mes', 'Plan Básico con pago mensual', 'https://leadsales.io/precios/'),
            ('Cliengo', 'US$119 al mes', 'Plan Premium con pago mensual', 'https://www.cliengo.com/pricing'),
        ],
    },
    'brief': {
        'titulo': 'El mismo dictado con IA, por la mitad o menos.',
        'nuestra': ('US$5 al mes', '3.000 dictados, ordena la idea para ChatGPT, Claude o Cursor, en colones o dólares'),
        'otros': [
            ('Wispr Flow', 'US$15 al mes', 'Plan Pro, o US$12 pagando el año', 'https://wisprflow.ai/pricing'),
            ('Superwhisper', 'US$8,49 al mes', 'Plan Pro, los modos de IA van en Pro', 'https://superwhisper.com/docs/billing/plans'),
        ],
    },
    'reply': {
        'titulo': 'Usted dicta la idea y sale el mensaje, sin pagar por usuario.',
        'nuestra': ('US$9 al mes', 'Por tienda, con la voz de su tienda y los precios de su catálogo, de usted'),
        'otros': [
            ('Kommo AI', 'US$25 por usuario al mes', 'Plan Base, sugiere respuestas pero no se dicta', 'https://www.kommo.com/blog/kommo-ai-pricing/'),
            ('Grammarly Pro', 'US$12 al mes', 'Pago anual, ajusta el tono de lo que usted escribe, sin dictado', 'https://www.grammarly.com/pro'),
            ('Wispr Flow', 'US$15 al mes', 'Dicta, pero no conoce su catálogo ni su forma de tratar al cliente', 'https://wisprflow.ai/pricing'),
        ],
    },
    'concierge': {
        'titulo': 'La misma IA, desde US$9 y no desde US$33.',
        'nuestra': ('US$9 al mes', '1.000 chats al mes, IA incluida, cotiza con envío y toma el pedido'),
        'otros': [
            ('Tidio', 'US$33 al mes', 'Starter con 50 conversaciones', 'https://www.tidio.com/pricing/'),
            ('Chatbase', 'US$40 al mes', 'Plan Hobby', 'https://www.chatbase.co/pricing'),
            ('Crisp', 'US$45 al mes', 'Plan Mini, la IA se paga en créditos aparte', 'https://crisp.chat/pricing'),
            ('Intercom Fin', 'US$0,99 por resolución', 'Mil respuestas resueltas serían US$990', 'https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-pricing'),
        ],
    },
    'sync': {
        'titulo': 'Sus chats en su CRM, sin pagar por asiento.',
        'nuestra': ('US$9 al mes', 'Por tienda, no por usuario; US$4 si ya tiene Closer'),
        'otros': [
            ('TimelinesAI', 'US$35 por asiento al mes', 'Cada número o persona paga aparte', 'https://timelines.ai/pricing'),
            ('SleekFlow', 'US$99 al mes', 'Plan Pro, pago anual', 'https://sleekflow.io/en-asean/pricing'),
        ],
    },
    'conciliador': {
        'titulo': 'Hecho para SINPE Móvil y por una fracción.',
        'nuestra': ('US$5 al mes', '500 comprobantes, lee SINPE Móvil, transferencias, Yape y Nequi'),
        'otros': [
            ('EasySlip', 'Desde 99 baht al mes', 'Hecho para bancos de Tailandia', 'https://easyslip.com'),
            ('Veryfi', 'US$500 al mes', 'Plan Starter, para facturas y recibos', 'https://www.veryfi.com/pricing/'),
        ],
    },
    'paylink': {
        'titulo': 'Cuotas sin que usted pierda hasta un 14 %.',
        'nuestra': ('US$5 al mes', 'Cuotas sin recargo; su pasarela cobra solo su tarifa normal de tarjeta'),
        'otros': [
            ('Tilopay cuotas', '7,5 % a 14 % por venta', 'Comisión por plazo de 3 a 12 meses', 'https://tilopay.com/tarifas'),
            ('ONVO tarjeta', '3,9 % más US$0,35', 'Tarifa normal de tarjeta, la que usted ya paga', 'https://onvopay.com/pricing'),
        ],
    },
    'doorstep': {
        'titulo': 'Pago al recibir, con cantón y distrito.',
        'nuestra': ('US$5 al mes', 'Con cantón y distrito, y confirmación antes de entrar a Shopify'),
        'otros': [
            ('Releasit COD Form', 'US$11,49 al mes', 'Gratis solo hasta 60 pedidos', 'https://apps.shopify.com/releasit-cod-order-form'),
            ('EasySell', 'US$9,95 al mes', 'Gratis solo hasta 60 pedidos', 'https://apps.shopify.com/easy-order-form'),
        ],
    },
    'bridge': {
        'titulo': 'La venta del chat, en Shopify, por una fracción.',
        'nuestra': ('US$5 al mes', 'Ventas de Closer y Concierge como órdenes, con inventario real'),
        'otros': [
            ('Wati', 'US$45 al mes más US$4,99', 'Plan Growth anual más el conector de Shopify', 'https://www.wati.io/pricing/'),
            ('Zoko', 'US$49,99 al mes', 'Más US$0,015 por conversación', 'https://www.zoko.io/pricing'),
            ('Interakt', 'US$55 al mes', 'Plan Growth', 'https://www.interakt.shop/pricing/'),
        ],
    },
    'studio': {
        'titulo': 'Sin mensualidad: paga solo lo que usa.',
        'nuestra': ('US$2 una vez', '10 imágenes que no vencen, anuncio e infografía para WhatsApp'),
        'otros': [
            ('Pebblely', 'US$9 al mes', '30 imágenes cada mes, sin infografía para WhatsApp', 'https://pebblely.com/pricing/'),
            ('Photoroom API', 'US$0,10 por edición con IA', 'Para programadores, no trae el anuncio armado', 'https://www.photoroom.com/api/pricing'),
        ],
    },
    'retouch': {
        'titulo': 'Cinco fotos por un dólar, sin suscripción.',
        'nuestra': ('US$1 una vez', '5 fotos, su cara original se conserva'),
        'otros': [
            ('Picsart Pro', 'US$10,50 al mes', 'Con pago anual', 'https://picsart.com/pricing'),
            ('Facetune', 'US$77,99 al año', 'Suscripción anual', 'https://www.facetuneapp.com/pricing'),
        ],
    },
    'showcase': {
        'titulo': 'Una página que vende por WhatsApp, por un dólar.',
        'nuestra': ('US$1 una vez', '3 páginas con sus fotos reales y botón a su WhatsApp'),
        'otros': [
            ('Take App', 'US$29 al mes', 'Gratis solo hasta 50 pedidos', 'https://www.take.app/help/subscription-plans-and-features'),
            ('WEBI', 'US$1 al mes', 'Una página, solo dentro de Shopify y cada mes', 'https://apps.shopify.com/webi-landing-page-builder-cod'),
            ('Carrd Pro Lite', 'US$9 al año', '3 páginas; usted las arma y las escribe', 'https://carrd.co/pro'),
        ],
    },
    'launcher': {
        'titulo': 'Del enlace a su ficha, sin mensualidad.',
        'nuestra': ('US$2 una vez', '5 productos en borrador con texto en español, precio sugerido y anuncio'),
        'otros': [
            ('PagePilot', 'US$39 al mes', 'Constructor de páginas de producto', 'https://apps.shopify.com/pagepilotai'),
            ('AutoDS', 'US$26,90 al mes', 'Importador de 200 productos', 'https://apps.shopify.com/autods'),
            ('Zenfeed', 'US$24,99 al mes', '10 páginas al mes', 'https://apps.shopify.com/zenfeed-ai'),
        ],
    },
    'margin': {
        'titulo': 'Su ganancia real, por una fracción.',
        'nuestra': ('US$5 al mes', 'Cobrado, por cobrar y caído, con envío, comisión y Meta'),
        'otros': [
            ('TrueProfit', 'US$35 al mes', 'Plan de entrada', 'https://trueprofit.io/pricing'),
            ('BeProfit', 'US$29 al mes', 'Gratis solo hasta 150 pedidos', 'https://beprofit.ai/pricing'),
            ('Lifetimely', 'US$149 al mes', 'Plan M', 'https://useamp.com/pricing'),
        ],
    },
    'board': {
        'titulo': 'No espera a que usted pregunte.',
        'nuestra': ('US$5 al mes', 'Cada mañana, en su correo, las 3 decisiones que más plata mueven'),
        'otros': [
            ('Shopify Sidekick', 'Incluido en Shopify', 'Responde si usted le pregunta, no le escribe solo', 'https://www.shopify.com/ai'),
        ],
    },
    'dispatch': {
        'titulo': 'La guía y el rescate de la entrega fallida.',
        'nuestra': ('US$5 al mes', 'Guía, archivo para Istmo y enlace para reintentar la entrega fallida'),
        'otros': [
            ('Shipday', 'US$29 al mes', 'Gratis solo hasta 300 pedidos', 'https://www.shipday.com/pricing'),
            ('Upplify PYMEXPRESS', 'Desde gratis', 'Solo Correos de Costa Rica', 'https://apps.shopify.com/pymexpress-v2'),
        ],
    },
    'supply': {
        'titulo': 'Venda desde 1 unidad, enviado dentro de Costa Rica.',
        'nuestra': ('US$5 al mes', 'Catálogo de InnovaZone desde 1 unidad, enviado en Costa Rica a nombre suyo'),
        'otros': [
            ('Spocket', 'US$39,99 al mes', 'Plan Starter, 25 productos', 'https://spocket.co/pricing'),
            ('CJ Dropshipping', 'Sin cuota visible', 'Cobra producto y envío desde China', 'https://cjdropshipping.com'),
        ],
    },
}


def seccion(pid, nombre, e):
    """HTML de «Comparado con». e = escape html. Devuelve '' si el producto no tiene comparativa."""
    c = COMPETENCIA.get(pid)
    if not c:
        return ''
    precio, nota = c['nuestra']
    fila = '<li class="cmp-f%s"><span class="cmp-m">%s</span><b class="cmp-p">%s</b><small>%s</small>%s</li>'
    filas = [fila % (' cmp-yo', e(nombre), e(precio), e(nota), '')]
    for marca, p, n, url in c['otros']:
        filas.append(fila % ('', e(marca), e(p), e(n), '<a class="cmp-src" href="%s" target="_blank" rel="noopener nofollow">Fuente</a>' % e(url)))
    return ('<section class="sec" id="compara"><div class="wrap"><div class="head rv"><div class="eyebrow">Comparado con</div><h2>%s</h2></div>'
            '<ul class="cmp rv">%s</ul><p class="fuente">Precios públicos de cada marca, vistos el %s en su página oficial. Pueden cambiar; toque Fuente para verlos.</p></div></section>') % (
        e(c['titulo']), ''.join(filas), FECHA)
