from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 page.goto(Path('index.html').resolve().as_uri())
 page.locator('.scene3d').wait_for(state='visible')
 page.locator('.scene3d').scroll_into_view_if_needed()
 page.evaluate("""window.bench={frames:[],renders:[],last:0}; const original=TrafficThree.EffectComposer.prototype.render; TrafficThree.EffectComposer.prototype.render=function(){const t=performance.now();const r=original.apply(this,arguments);bench.renders.push(performance.now()-t);return r;}; model.state='green';play(); function sample(t){if(bench.last)bench.frames.push(t-bench.last);bench.last=t;requestAnimationFrame(sample)}requestAnimationFrame(sample);""")
 page.wait_for_timeout(6000)
 print(page.evaluate("({fps:1000/(bench.frames.reduce((a,b)=>a+b,0)/bench.frames.length),renderMs:bench.renders.reduce((a,b)=>a+b,0)/bench.renders.length,frames:bench.frames.length})"))
 b.close()
