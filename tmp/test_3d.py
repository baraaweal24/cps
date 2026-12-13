from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1440,'height':1000})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    stage = page.locator('.scene3d')
    stage.wait_for(state='visible', timeout=15000)
    assert stage.get_attribute('data-light') == 'red'
    page.screenshot(path='tmp/3d-desktop.png')
    page.locator('#nextEvent').click()
    stage.scroll_into_view_if_needed()
    page.wait_for_function('document.querySelector(".scene3d").dataset.light === "green"')
    page.locator('#nextEvent').click()
    stage.scroll_into_view_if_needed()
    assert stage.get_attribute('data-light') == 'green'
    page.locator('#nextEvent').click()
    stage.scroll_into_view_if_needed()
    page.wait_for_function('document.querySelector(".scene3d").dataset.light === "yellow"')
    page.locator('#nextEvent').click()
    stage.scroll_into_view_if_needed()
    page.wait_for_function('document.querySelector(".scene3d").dataset.light === "red"')
    page.locator('#step').click()
    stage.scroll_into_view_if_needed()
    page.wait_for_function('Number(document.querySelector(".scene3d").dataset.walk) > 0')
    page.locator('[data-camera=top]').click()
    assert page.locator('[data-camera=top]').get_attribute('aria-pressed') == 'true'
    stage.screenshot(path='tmp/3d-top.png')
    page.set_viewport_size({'width':390,'height':844})
    page.locator('[data-camera=street]').click()
    stage.screenshot(path='tmp/3d-mobile.png')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('PASS: local WebGL, all signal phases, pedestrian movement, camera presets, mobile sizing')
