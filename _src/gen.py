#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera la portada y las landings de producto. Correr: python3 _src/gen.py
La landing de Closer (/closer/) NO se genera: es la que Kevin aprobó y se edita a mano."""
import html, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from productos import PRODUCTOS  # noqa: E402
from portada import portada  # noqa: E402
from competencia import seccion as compara  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
V = '15'  # sube al cambiar css o js, para que el navegador no use el viejo
POR_ID = {p['id']: p for p in PRODUCTOS}
RUTA = {p['id']: '/%s/' % p['id'] for p in PRODUCTOS}
RUTA['closer'] = '/closer/'
CORTO = {'closer': ('🤖', 'Closer', 'Vende por WhatsApp')}
for p in PRODUCTOS:
    CORTO[p['id']] = (p['ico'], p['nombre'], p['grupo'])

FAVICON = "data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 64%27%3E%3Crect x=%274%27 y=%2716%27 width=%2756%27 height=%2732%27 rx=%2716%27 fill=%27%230EA5E9%27/%3E%3C/svg%3E"


def e(s):
    return html.escape(str(s), quote=True)


def cabeza(title, desc, url, extra=''):
    return '''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>%s</title>
<meta name="description" content="%s">
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:url" content="https://labs.innovazone.shop%s">
<meta name="theme-color" content="#061019">
<link rel="icon" href="%s">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/premium/base.css?v=%s">
%s<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window)document.documentElement.classList.add('anim')</script>
</head>
''' % (e(title), e(desc), e(title), e(desc), url, FAVICON, V, extra)


PIE = '''<footer class="pie"><div class="wrap"><span>Innova Labs · una empresa de InnovaZone S.R.L. · Cédula jurídica 3-102-942590 · Empresa registrada en Costa Rica y Estados Unidos</span>
<span><a href="/productos/">Productos</a> · <a href="/closer/">Closer</a> · <a href="/privacidad/">Privacidad</a> · <a href="/legal/">Términos</a></span></div></footer>'''


def wa_url(t):
    return 'https://wa.me/50662578178?text=' + urllib.parse.quote(t)


def clave(p):
    """Llave con la que el servidor dice «disponible»: pagos contesta shopify; control, board y dispatch."""
    return 'shopify' if p.get('pronto') == 'pagos' else p['id']


def boton(p, clase='btn btn-p', texto=None):
    """Botón principal. Los productos en preparación nacen como «avíseme» y disponible.js los abre cuando el servidor lo confirma."""
    pr = p['precio']
    if pr.get('wa'):
        return '<a class="btn btn-wa" href="%s" data-wa="%s" target="_blank" rel="noopener">%s</a>' % (wa_url(pr['wa']), e(pr['wa']), e(texto or pr['cta']))
    a = '<a class="%s" href="%s">%s</a>' % (clase, e(pr['href']), e(texto or pr['cta']))
    if not p.get('pronto'):
        return a
    aviso = 'Quiero que me avisen cuando esté %s de Innova Labs' % p['nombre']
    no = '<a class="btn btn-wa" data-no="%s" href="%s" data-wa="%s" target="_blank" rel="noopener">Muy pronto: avíseme</a>' % (clave(p), wa_url(aviso), e(aviso))
    return no + a.replace('<a ', '<a data-si="%s" hidden ' % clave(p), 1)


def doble(p, etiqueta, cerrado, abierto, attrs=''):
    """Texto que cambia solo al abrirse la venta: uno mientras está en preparación y otro cuando el servidor confirma que funciona."""
    return '<%s%s data-no="%s">%s</%s><%s%s data-si="%s" hidden>%s</%s>' % (
        etiqueta, attrs, clave(p), cerrado, etiqueta, etiqueta, attrs, clave(p), abierto, etiqueta)


def sellos(p):
    li = lambda xs, extra: ''.join('<li%s>%s</li>' % (extra, e(x)) for x in xs)
    if not p.get('pronto'):
        return li(p['precio']['sellos'], '')
    return li(['Todavía no se vende', 'No se le cobra nada', 'Le avisamos cuando abra'], ' data-no="%s"' % clave(p)) + li(
        p['precio']['sellos'], ' data-si="%s" hidden' % clave(p))


def pregunta(p, a, b, i):
    d = '<details class="rv"%s><summary>%s</summary><p>%s</p></details>'
    if p.get('pronto') and a == '¿Ya se puede comprar?':
        return d % (' data-no="%s"' % clave(p), e(a), e(b)) + d % (
            ' data-si="%s" hidden' % clave(p), e(a), 'Sí. Toque el botón de activar y empiece sus 14 días gratis.')
    if len(i) == 1:  # respuesta que cambia con su propia llave: (llave, respuesta cuando ya funciona)
        llave, despues = i[0]
        return d % (' data-no="%s"' % llave, e(a), e(b)) + d % (' data-si="%s" hidden' % llave, e(a), e(despues))
    return d % ('', e(a), e(b))


def telefono_chat(msgs):
    return '<div class="fono"><div class="isla"></div><div class="pant" style="background:#0B141A;display:flex;flex-direction:column;justify-content:flex-end;gap:8px;padding:56px 12px 18px"><span class="tag" style="align-self:center">Ejemplo</span>%s</div></div>' % ''.join(
        '<div style="max-width:88%%;padding:9px 12px;border-radius:13px;font-size:.84rem;background:%s;align-self:%s">%s</div>' % (
            '#005C4B' if q == 'yo' else '#202C33', 'flex-end' if q == 'yo' else 'flex-start', t) for q, t in msgs)


def escena(p):
    img, ajuste, alt = p['hero']
    if ajuste == 'chat':
        cuerpo = telefono_chat(p['hero_chat'])
    elif ajuste == 'html':
        cuerpo = p['hero_html']
    elif ajuste == 'contain':
        cuerpo = '<div style="border-radius:24px;overflow:hidden;border:8px solid #1A2D3C;background:#fff;box-shadow:0 50px 90px -36px #000,0 0 90px -30px var(--acc)"><img src="/img/pm/%s.jpg" alt="%s" fetchpriority="high"></div>' % (img, e(alt))
    else:
        src = p.get('hero_img') or '/img/pm/%s.jpg' % img
        cuerpo = '<div class="fono"><div class="pant"><img src="%s" alt="%s" fetchpriority="high"></div></div>' % (src, e(alt or p['nombre']))
    flot = ''.join('<div class="flot %s %s"><b>%s</b><small>%s</small></div>' % (c, 'a' if i == 0 else 'b', t, s) for i, (c, t, s) in enumerate(p['flot']))
    ancho = ' style="width:min(520px,80vw)"' if ajuste == 'contain' else ''
    return '<div class="escena"><div class="rot"%s>%s%s</div></div>' % (ancho, cuerpo, flot)


CIFRAS = '''<div class="cifras">
<div class="cifra rv"><b data-n="959">959</b><span>pedidos en noviembre</span><small>Registrados en InnovaZone</small></div>
<div class="cifra rv" style="--d:.1s"><b data-n="16" data-suf=" s">16 s</b><span>en contestar</span><small>Mediana de 12.842 respuestas del bot</small></div>
<div class="cifra rv" style="--d:.2s"><b data-n="23704">23.704</b><span>respuestas del bot</span><small>Del 16 al 30 de noviembre de 2026</small></div></div>
<p class="fuente">Datos de InnovaZone, nuestra propia tienda, en noviembre de 2026. Muestran dónde nacen estos sistemas: no son una promesa de resultados.</p>'''


def landing(p):
    pr = p['precio']
    acc = p['acc']
    estilo = '<link rel="stylesheet" href="/premium/demos.css?v=%s">\n<link rel="stylesheet" href="/premium/compara.css?v=%s">\n<style>:root{--acc:%s;--acc2:%s}</style>\n' % (V, V, acc[0], acc[1])
    if p.get('css'):
        estilo += '<link rel="stylesheet" href="%s">\n' % p['css']
    o = [cabeza(p['title'], p['desc'], RUTA[p['id']], estilo)]
    o.append('<body%s>\n<script src="/menu.js"></script>\n<main>' % (' data-producto="%s"' % p['id'] if p.get('pronto') else ''))
    # hero
    pago = ''
    if pr.get('pagar'):
        s = ' data-si="%s" hidden' % clave(p) if p.get('pronto') else ''
        pago = '<p class="nota" style="margin-top:14px"%s>¿Prefiere pagar ya? <a href="%s">Pagar con tarjeta ahora</a></p>' % (s, pr['pagar'])
    aviso = '<p class="nota" data-no="%s" style="margin-top:14px;color:var(--warn)">Estamos terminando %s. Todavía no se vende ni se cobra.</p>' % (
        clave(p), 'la conexión con Shopify' if p.get('pronto') == 'pagos' else p['nombre']) if p.get('pronto') else ''
    usd = '<span>%s</span>' % e(pr['usd']) if pr['usd'] else ''
    o.append('''<section class="hero"><div class="aurora"></div><div class="rejilla"></div><div class="wrap"><div>
<div class="eyebrow">%s %s, %s · %s</div>
<h1>%s</h1>
<p class="lead" style="margin-top:22px">%s</p>
<div class="precio"><b>%s</b>%s<small>%s</small></div>
<div class="ctas">%s<a class="btn btn-g" href="#demo">Véalo funcionar ↓</a></div>%s%s
<ul class="sellos">%s</ul></div>%s</div></section>''' % (
        p['ico'], p['nombre'], p.get('marca', 'by Innova Labs'), p['grupo'], p['h1'], e(p['lead']), e(pr['crc']), usd, e(pr['per']),
        boton(p), pago, aviso, sellos(p), escena(p)))
    if p.get('aviso_hero'):
        llave, antes, despues = p['aviso_hero']
        extra = '<p class="nota" data-no="%s" style="margin-top:12px">%s</p><p class="nota" data-si="%s" hidden style="margin-top:12px">%s</p>' % (llave, e(antes), llave, e(despues))
        o[-1] = o[-1].replace('<ul class="sellos">', extra + '<ul class="sellos">', 1)
    # necesidad
    o.append('''<section class="sec alt"><div class="wrap"><div class="eyebrow rv" style="margin-bottom:22px">La necesidad</div><p class="grande">%s</p>
<div class="dolor">%s</div><div class="plata rv"><b>%s</b><p>%s</p></div></div></section>''' % (
        e(p['necesidad']), ''.join('<article class="glob rv" style="--d:%.2fs"><span class="ico" aria-hidden="true">%s</span><q>%s</q><p>%s</p></article>' % (i * .1, a, e(b), e(c)) for i, (a, b, c) in enumerate(p['dolores'])),
        e(p['plata'][0]), e(p['plata'][1])))
    # demo
    t, s, h = p['demo']
    o.append('<section class="sec" id="demo"><div class="aurora"></div><div class="wrap" style="position:relative"><div class="head c rv"><div class="eyebrow">La solución, funcionando</div><h2>%s</h2><p class="lead">%s</p></div><div class="rv">%s</div></div></section>' % (e(t), e(s), h))
    # pasos
    o.append('<section class="sec alt"><div class="wrap"><div class="head rv"><div class="eyebrow">Cómo funciona</div><h2>Tres pasos.</h2></div><div class="pasos">%s</div></div></section>' %
             ''.join('<article class="paso rv" style="--d:%.2fs"><h3>%s</h3><p>%s</p></article>' % (i * .12, e(a), e(b)) for i, (a, b) in enumerate(p['pasos'])))
    # beneficios
    o.append('<section class="sec"><div class="wrap"><div class="head rv"><div class="eyebrow">Lo que gana</div><h2>%s le quita este problema de encima.</h2></div><div class="benes">%s</div></div></section>' % (
        e(p['nombre']), ''.join('<div class="rv" style="--d:%.2fs"><div class="tilt" style="height:100%%"><article class="bene"><div class="ico" aria-hidden="true">%s</div><h3>%s</h3><p>%s</p></article></div></div>' % (i * .12, a, e(b), e(c)) for i, (a, b, c) in enumerate(p['benes']))))
    # pantallas
    if p['fotos']:
        figs = []
        for f in p['fotos']:
            img, tit, cap = f[:3]
            ancha = len(f) > 3
            figs.append('<figure class="rv%s"><div class="marco%s"><img src="/img/pm/%s.jpg" alt="%s: %s" loading="lazy"></div><figcaption><b>%s</b>%s</figcaption></figure>' % (
                ' w' if ancha else '', ' osc' if img in ('studio-anuncio', 'launcher-anuncio', 'kommo-1') else '', img, e(p['nombre']), e(tit), e(tit), e(cap)))
        o.append('<section class="sec alt" style="overflow:hidden"><div class="wrap"><div class="head rv"><div class="eyebrow">Imágenes reales</div><h2>Así se ve por dentro.</h2></div></div><div class="galeria" tabindex="0" aria-label="Capturas del producto">%s</div></section>' % ''.join(figs))
    # prueba
    o.append('<section class="sec prueba"><div class="wrap"><div class="head c rv"><div class="eyebrow">Nacido en una tienda real</div><h2>%s</h2><p class="lead">%s</p></div>%s</div></section>' % (e(p['prueba'][0]), e(p['prueba'][1]), CIFRAS))
    # objeción y preguntas
    o.append('<section class="sec"><div class="wrap"><div class="obj rv"><div><div class="eyebrow" style="margin-bottom:18px">La duda de siempre</div><q>%s</q></div><p>%s</p></div><div class="faq">%s</div></div></section>' % (
        e(p['obj'][0]), e(p['obj'][1]), ''.join(pregunta(p, f[0], f[1], f[2:]) for f in p['faq'])))
    # comparado con la competencia, con fuente de cada precio
    o.append(compara(p['id'], p['nombre'], e))
    # precio
    paq = ''
    if p.get('paquetes'):
        paq = '<div class="paquetes">%s</div>' % ''.join('<div class="paquete"><span>%s</span><b>%s</b><span class="u">%s</span></div>' % tuple(map(e, x)) for x in p['paquetes'])
        precio = paq
    else:
        precio = '<div class="p">%s</div><div class="u">%s%s</div>' % (e(pr['crc']), (e(pr['usd']) + ' · ') if pr['usd'] else '', e(pr['per']))
    o.append('<section class="sec alt" id="precio"><div class="wrap"><div class="plan rv"><div class="eyebrow">%s</div>%s<ul>%s</ul>%s%s</div></div></section>' % (
        'Pago único, sin mensualidad' if p.get('paquetes') else 'Un precio, sin letra chica', precio, ''.join('<li>%s</li>' % e(x) for x in p['incluye']), boton(p),
        doble(p, 'p', 'Todavía no se vende. Estas son las condiciones con las que va a salir.', ' · '.join(map(e, pr['sellos'])), ' class="nota" style="margin-top:14px"')
        if p.get('pronto') else '<p class="nota" style="margin-top:14px">%s</p>' % ' · '.join(map(e, pr['sellos']))))
    # relacionados
    o.append('<section class="sec"><div class="wrap"><div class="head rv"><div class="eyebrow">Combina con</div></div><div class="rel">%s</div></div></section>' %
             ''.join('<a class="rv" href="%s"><i aria-hidden="true">%s</i><span><b>%s</b><small>%s</small></span></a>' % (RUTA[r], CORTO[r][0], CORTO[r][1], CORTO[r][2]) for r in p['rel']))
    o.append('</main>')
    o.append(PIE)
    o.append('<div class="fija">%s</div>' % boton(p, texto=None if p['precio'].get('wa') else 'Activar %s' % p['nombre']))
    o.append('<script src="/premium/base.js?v=%s"></script>\n<script src="/premium/demos.js?v=%s"></script>' % (V, V))
    if p.get('js'):
        o.append('<script src="%s"></script>' % p['js'])
    if p['id'] == 'concierge':
        o.append(CONCIERGE_JS)
    if p.get('pronto'):
        o.append('<script src="/disponible.js"></script>')
    o.append('<script src="/wa.js" defer></script>\n%s</body>\n</html>\n' % ('' if p['id'] == 'concierge' else CHAT_DUDAS))
    return '\n'.join(x for x in o if x)


# Chat de dudas de Concierge en todas las páginas generadas menos la de Concierge, que trae el suyo.
CHAT_DUDAS = """<script>
(function () {
  var s = document.createElement('script');
  s.src = /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname) ? 'http://127.0.0.1:8799/w.js' : '/concierge/w.js';
  s.async = true; s.setAttribute('data-tienda', 'innova-labs'); s.setAttribute('data-globo', 'no');
  document.body.appendChild(s);
})();
</script>
"""


CONCIERGE_JS = '''<script>
// El chat en vivo. En local, el widget lo sirve wrangler dev; publicado, labs.innovazone.shop/concierge/w.js.
(function () {
  window.CONCIERGE_W = /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname) ? 'http://127.0.0.1:8799/w.js' : '/concierge/w.js';
  var caja = document.getElementById('demoChat'), cargado = false;
  function cargar(extra) {
    var s = document.createElement('script');
    s.src = window.CONCIERGE_W; s.async = true; s.setAttribute('data-tienda', 'innova-labs');
    for (var k in extra) s.setAttribute(k, extra[k]);
    document.body.appendChild(s);
  }
  function ya() { if (cargado) return; cargado = true; cargar({ 'data-contenedor': '#demoChat', 'data-sugerencias': '' }); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); ya(); } }, { rootMargin: '600px' }).observe(caja); else ya();
  document.querySelectorAll('.preg button').forEach(function (b) { b.addEventListener('click', function () { if (window.ConciergeIncrustado) window.ConciergeIncrustado.enviar(b.dataset.q); }); });
})();
</script>'''


def escribir(ruta, texto):
    f = os.path.join(RAIZ, ruta)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, 'w', encoding='utf-8').write(texto)
    print('%-26s %5d KB' % (ruta, len(texto.encode()) // 1024))


def sin_parentesis(ruta, texto):
    """Regla de Kevin: al cliente, sin paréntesis ni corchetes en el texto visible."""
    t = re.sub(r'<(script|style|pre)[^>]*>.*?</\1>', ' ', texto, flags=re.S)
    t = re.sub(r'<[^>]+>', '\n', t)
    malos = [l.strip() for l in t.split('\n') if re.search(r'[()\[\]]', l)]
    if malos:
        raise SystemExit('Paréntesis en %s: %s' % (ruta, malos[:5]))


if __name__ == '__main__':
    for p in PRODUCTOS:
        h = landing(p)
        sin_parentesis(p['id'], h)
        escribir('%s/index.html' % p['id'], h)
    h = portada(cabeza, PIE, V).replace('</body>', CHAT_DUDAS + '</body>')
    sin_parentesis('portada', h)
    escribir('index.html', h)
