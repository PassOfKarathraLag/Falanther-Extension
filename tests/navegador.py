import tempfile, os
from playwright.sync_api import sync_playwright
ext=os.path.abspath('dist')
feed='<body style="margin:0"><div id=s style="height:100vh;overflow:auto">'+''.join(f'<div style="height:100vh"><span>video {i}</span></div>' for i in range(60))+'</div><button aria-label="Siguiente" onclick="s.scrollBy(0,innerHeight)" style="position:fixed;right:0;top:0">v</button></body>'
pages={'www.tiktok.com':feed,'ia.test':'<p>Atardecer <a>#ia</a></p>','compra.test':'<button>Agregar al carrito</button>','copia.test':'<p>hola</p>','tienda.test':'<p>Total: $2500.00</p><button onclick="document.title=\'pagado\'">Comprar ahora</button>'}
with sync_playwright() as p:
  c=p.chromium.launch(args=['--no-sandbox']).new_context(viewport={'width':1100,'height':750},ignore_https_errors=True)
  stub='''window.chrome={runtime:{getURL:p=>'/_ext/'+p,sendMessage:async m=>{if(m.type==="say")document.documentElement.dataset.voz=m.text;return{ok:true}},onMessage:{addListener(){}}},storage:{local:{get:async d=>d},onChanged:{addListener(){}}}};'''
  c.add_init_script(stub+'if(window===top){'+open('dist/content.js').read()+'}')
  c.route('**/*',lambda r: r.fulfill(path='dist/'+r.request.url.split('/_ext/')[1]) if '/_ext/' in r.request.url else r.fulfill(body='<meta charset=utf-8>'+pages.get(r.request.url.split('/')[2],''),content_type='text/html') if r.request.url.startswith('http') else r.continue_())
  errors=[]
  g=lambda pg: pg.locator('falanther-gate')
  def title(pg):
    g(pg).locator('h2').wait_for(timeout=6000); return g(pg).locator('h2').inner_text()
  def accept(pg,times=1):
    for _ in range(times):
      pg.wait_for_timeout(4600); g(pg).locator('#go').click()
  t=c.new_page(); t.on('pageerror',lambda e:errors.append(str(e))); t.goto('https://www.tiktok.com/')
  print('1 entrada:',title(t)); t.screenshot(path='aviso.png')
  accept(t)
  for name,act in [('rueda',lambda:t.mouse.wheel(0,750)),('teclado',lambda:t.keyboard.press('ArrowDown')),('botón',lambda:t.click('[aria-label=Siguiente]')),('barra',lambda:t.evaluate('s.scrollTop+=750'))]:
    if name=='rueda': t.mouse.move(500,400)
    n=0
    while not g(t).count() and n<15: act(); t.wait_for_timeout(1000); n+=1
    print('2',name,n,'->',title(t)); accept(t)
  a=c.new_page(); a.goto('https://ia.test/'); print('3 IA:',title(a))
  s=c.new_page(); s.goto('https://tienda.test/'); s.wait_for_timeout(800); s.click('text=Comprar ahora')
  print('4 pago:',title(s),'| pagado antes:',s.title()=='pagado'); accept(s,2); s.wait_for_timeout(500); print('5 pagado después:',s.title()=='pagado')
  k=c.new_page(); k.goto('https://compra.test/'); print('6 tienda:',title(k)); k.screenshot(path='tienda.png')
  print('7 narrador:',k.evaluate('document.documentElement.dataset.voz')[:40]); accept(k); k.goto('https://tienda.test/'); k.click('text=Comprar ahora'); k.wait_for_timeout(700); k.screenshot(path='pago.png'); g(k).locator('#no').click(); print('8 celebra:',k.locator('falanther-cheer').count())
  print('errores:',errors); c.close()
