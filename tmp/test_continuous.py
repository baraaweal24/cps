from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('index.html').resolve().as_uri())
 page.locator('#opening').wait_for(state='detached')
 page.locator('[name=timeMode]').select_option('continuous')
 for name,value in {'red':'10','redRate':'3','green':'8','greenRate':'2','pending':'8','pendingRate':'2','yellow':'1','yellowRate':'2','arrivals':'5'}.items():page.locator(f'[name={name}]').fill(value)
 page.locator('#customForm button[type=submit]').click()
 assert 'مستمر' in page.locator('#customQuestion').inner_text()
 page.locator('#runCustom').click()
 page.wait_for_function('running')
 page.locator('#play').click()
 assert '2.833s' in page.locator('.custom-results').inner_text()
 page.locator('#showAnswer').click()
 assert abs(page.evaluate('model.t')-7.83333333335)<0.001
 assert page.evaluate('model.state')=='red'
 page.locator('#reset').click()
 page.locator('#speed').select_option('1')
 page.locator('#play').click()
 page.wait_for_timeout(250)
 page.locator('#play').click()
 assert 0<page.evaluate('model.t')<1
 assert page.evaluate('model.count')>0
 assert not errors,errors
 print('PASS continuous setup, exact fractional transitions, calculator replay, real-time clock, no JS errors')
 b.close()
