from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('index.html').resolve().as_uri())
 page.locator('#openBuilder').click()
 for key,value in {'red':'10','redRate':'2','green':'8','greenRate':'2','pending':'10','pendingRate':'0.5','yellow':'4','yellowRate':'2','arrivals':'٧'}.items():
  page.locator(f'#customForm [name={key}]').fill(value)
 page.locator('#customForm button[type=submit]').click()
 assert page.locator('#customQuestion').is_visible()
 assert '0.5' in page.locator('#customQuestion').inner_text()
 page.locator('#runCustom').click()
 page.locator('#play').click()
 assert page.locator('#profileSelect').input_value()=='custom'
 assert page.locator('.custom-results tbody').inner_text().split()==['7s','14s','21s']
 page.locator('[data-force=pending]').click()
 assert page.evaluate('[model.state,model.count,model.rate()]')==['pending',0,0.5]
 page.locator('#step').click()
 assert page.evaluate('model.count')==0.5
 page.locator('[data-force=red]').click()
 assert page.evaluate('model.state')=='red'
 page.locator('.scene3d').scroll_into_view_if_needed()
 page.wait_for_function('document.querySelector(".scene3d").dataset.light==="red"')
 page.locator('[data-force=yellow]').click()
 page.wait_for_function('document.querySelector(".scene3d").dataset.light==="yellow"')
 page.locator('#profileSelect').select_option('A')
 assert page.locator('.custom-live').is_hidden()
 assert page.locator('.answer-matched').count()==5
 page.set_viewport_size({'width':390,'height':844})
 page.locator('#openBuilder').click()
 page.locator('#openBuilder').click()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors, errors
 print('PASS custom input, preview, rates, expected waits, manual 3D lights, Quiz A, mobile')
 b.close()
