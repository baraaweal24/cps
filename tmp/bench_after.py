from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('index.html').resolve().as_uri())
 stage=page.locator('.scene3d')
 stage.wait_for(state='visible')
 stage.scroll_into_view_if_needed()
 page.evaluate("""window.bench={frames:[],last:0}; model.state='green';play();function sample(t){if(bench.last)bench.frames.push(t-bench.last);bench.last=t;requestAnimationFrame(sample)}requestAnimationFrame(sample);""")
 page.wait_for_timeout(6000)
 print('DEFAULT',page.evaluate("({fps:1000/(bench.frames.reduce((a,b)=>a+b,0)/bench.frames.length),scene:document.querySelector('.scene3d').dataset,frames:bench.frames.length})"))
 page.locator('#crowdCount').select_option('12')
 page.locator('#speed').select_option('60')
 page.wait_for_timeout(3500)
 print('12 WALKERS 60x',stage.get_attribute('data-fps'))
 stage.screenshot(path='tmp/optimized.png')
 page.locator('.graphics-quality select').select_option('high')
 page.wait_for_timeout(4500)
 print('CINEMATIC ADAPTIVE',page.evaluate('({...document.querySelector(".scene3d").dataset})'))
 assert not errors,errors
 b.close()
