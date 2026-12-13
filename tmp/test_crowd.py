from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':1050})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function('document.querySelector(".scene3d").dataset.crowdCount === "5"')
    assert page.locator('[data-tab=learn]').count()==0
    assert page.locator('.explanation').count()==0
    page.locator('#crowdCount').select_option('12')
    page.wait_for_function('document.querySelector(".scene3d").dataset.crowdCount === "12"')
    page.locator('#jump').click()
    page.wait_for_function('Number(document.querySelector(".scene3d").dataset.walk)>0')
    page.locator('[data-camera=top]').click()
    page.locator('.scene3d').screenshot(path='tmp/crowd-12.png')
    page.locator('#crowdCount').select_option('1')
    page.wait_for_function('document.querySelector(".scene3d").dataset.crowdCount === "1"')
    page.locator('#reset').click()
    page.wait_for_function('document.querySelector(".scene3d").dataset.pedestrianPosition === "0.000"')
    assert page.locator('#crowdCount').input_value()=='1'
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('PASS: default 5, twelve walkers crossing, single-person experiment, reset, removed guide, mobile, no JS errors')
    b.close()
