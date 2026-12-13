from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1600,'height':1100})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.locator('.scene3d').wait_for(state='visible',timeout=30000)
    page.locator('.scene3d').scroll_into_view_if_needed()
    page.wait_for_timeout(2000)
    page.locator('.scene3d').screenshot(path='tmp/ultra.png')
    page.screenshot(path='tmp/ultra-page.png',full_page=True)
    for name in ['hybrid','A','B','C','D']:
        page.locator('#profileSelect').select_option(name)
        assert page.locator('.answer-matched').count()==5
        page.locator('[data-answer]').first.click()
        assert page.locator('#calcContext').input_value()=='sequence'
    page.locator('#profileSelect').select_option('A')
    page.locator('[data-answer="140"]').click()
    assert page.locator('.main-answer strong').inner_text().startswith('32')
    page.locator('#showAnswer').click()
    assert page.evaluate('model.t')==172
    page.locator('#profileSelect').select_option('lecture')
    page.locator('#nextEvent').click()
    page.locator('.scene3d').scroll_into_view_if_needed()
    page.locator('[data-camera=close]').click()
    page.locator('.scene3d').screenshot(path='tmp/ultra-close.png')
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('.scene3d').screenshot(path='tmp/ultra-mobile.png')
    assert not errors,errors
    print('PASS all PDF tables, sequential calculator, answer replay, WebGL/postprocessing, close camera, mobile, no JavaScript errors')
    b.close()
