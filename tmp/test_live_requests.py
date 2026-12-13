from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('index.html').resolve().as_uri())
 page.locator('#opening').wait_for(state='detached')
 page.locator('[name=initialState]').select_option('green')
 page.locator('[name=initialCount]').fill('40')
 page.locator('[name=arrivals]').fill('')
 page.locator('#customForm button[type=submit]').click()
 page.locator('#runCustom').click()
 page.wait_for_function('running')
 page.locator('#reset').click()
 page.locator('#ped').click()
 assert '25' in page.locator('#latestWait').inner_text()
 page.locator('#step').click()
 page.locator('#ped').click()
 assert page.locator('#requestCount').inner_text()=='2'
 assert '24' in page.locator('#latestWait').inner_text()
 page.locator('#jump').click()
 assert 'بدأ العبور' in page.locator('#latestWait').inner_text()
 assert '24s' in page.locator('#liveRequestRows tr').first.text_content()
 page.locator('#reset').click()
 assert page.locator('#requestCount').inner_text()=='0'
 page.locator('#ped').click()
 page.locator('[data-force=yellow]').click()
 assert 'تغيّرت الحالة' in page.locator('#latestWait').inner_text()
 assert page.evaluate('manual')==False
 page.locator('[data-force=red]').click()
 page.locator('#ped').click()
 assert 'الانتظار الفعلي 0' in page.locator('#latestWait').inner_text()
 page.set_viewport_size({'width':390,'height':844})
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS immediate prediction, repeated persons, actual service, reset, manual invalidation, red-zero, mobile, no JS errors')
 b.close()
