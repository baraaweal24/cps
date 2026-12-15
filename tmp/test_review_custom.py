from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 url=Path('review.html').resolve().as_uri()
 page.goto(url)
 fields=page.locator('#settings')
 for k,v in {'initial':'25','low':'24','high':'31','Heating':'2','Cooling':'-1','end':'20'}.items():fields.locator(f'[name={k}]').fill(v)
 fields.get_by_role('button',name='طبّق الإعدادات').click()
 page.locator('#next').click()
 assert page.locator('#time').inner_text()=='3 s'
 assert page.locator('#value').inner_text()=='31 °C'
 page.locator('#restore').click()
 assert fields.locator('[name=high]').input_value()=='22'
 page.goto(url+'?sim=battery')
 for k,v in {'initial':'9','low':'3','high':'9','Discharge':'-2','Charge':'1.5','Full':'0.5','end':'20'}.items():fields.locator(f'[name={k}]').fill(v)
 fields.get_by_role('button',name='طبّق الإعدادات').click()
 page.get_by_role('button',name='جرّب التزامن بإعداداتك').click()
 assert page.locator('#branchLabel').is_visible()
 assert page.locator('#arrivals').input_value()=='3'
 page.locator('#next').click()
 assert page.locator('#value').inner_text()=='3'
 page.set_viewport_size({'width':390,'height':844})
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS custom settings on both simulators, default restore, dynamic collision, mobile and WebGL')
 b.close()
