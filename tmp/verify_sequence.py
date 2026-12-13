from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.locator('#customForm').wait_for()
    assert page.locator('#opening').count()==0
    page.locator('[name=red]').fill('25')
    page.locator('[name=redRate]').fill('0.5')
    page.locator('#customForm button[type=submit]').click()
    page.locator('#runCustom').click()
    page.wait_for_function('running')
    page.locator('.scene3d').wait_for()
    page.get_by_role('button',name='بدون طلبات').click()
    page.locator('#runExperiment').click()
    assert page.evaluate('[model.profile.red, model.rate("red"), schedule.size]')==[25,0.5,0]
    assert 'مفيش طلبات' in page.locator('.custom-results').inner_text()
    assert not errors,errors
    print('PASS custom rates, derived scenarios, mobile, reduced motion, WebGL')
    b.close()
