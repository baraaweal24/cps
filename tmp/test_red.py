from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':1050})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.locator('.scene3d').wait_for(state='visible')
    page.locator('#ped').click()
    assert page.evaluate('model.walkStart')==0
    assert page.evaluate('model.state')=='red'
    page.locator('#step').click()
    page.wait_for_function('Number(document.querySelector(".scene3d").dataset.walk)>0')
    page.locator('#arrivalInput').fill('20')
    assert page.locator('.main-answer strong').inner_text().startswith('0')
    page.locator('#showAnswer').click()
    assert page.locator('#time').inner_text()=='20 s'
    assert page.evaluate('model.walkStart')==20
    page.locator('[data-experiment=red]').click()
    page.locator('#runExperiment').click()
    page.wait_for_function('model.t>=21')
    page.locator('#play').click()
    assert page.evaluate('model.walkStart')==20
    page.screenshot(path='tmp/red-improved.png',full_page=True)
    page.locator('[data-experiment=lecture]').click()
    page.locator('#jump').click()
    assert page.evaluate('model.walkStart')==125
    assert page.evaluate('model.state')=='red'
    page.locator('#arrivalInput').fill('100')
    assert page.locator('.main-answer strong').inner_text().startswith('25')
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('PASS immediate red button, red schedule, zero-wait calculator/replay, scenario launch, lecture timings, mobile, no JS errors')
    b.close()
