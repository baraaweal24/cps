from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':1000})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.locator('#opening').wait_for(state='detached')
    page.locator('.cps-picker a').nth(1).click()
    page.locator('#stage canvas').wait_for()
    page.locator('#scenarios button').nth(1).click()
    page.locator('#next').click()
    assert page.locator('#value').inner_text()=='22 °C'
    page.screenshot(path='tmp/review-thermostat.png',full_page=True)
    page.locator('[data-lab=battery]').click()
    page.locator('#scenarios button').nth(2).click()
    assert page.locator('#branch').is_visible()
    assert 'a · b' in page.locator('#events').inner_text()
    page.locator('#branch').select_option('input')
    assert 'a · b' not in page.locator('#events').inner_text()
    page.locator('#next').click()
    assert page.locator('#value').inner_text()=='1'
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.screenshot(path='tmp/review-battery.png',full_page=True)
    page.locator('nav a').first.click()
    page.locator('#customForm').wait_for(state='visible')
    assert not errors,errors
    print('PASS navigation, 3D rendering, both branches, mobile, traffic return')
    b.close()
