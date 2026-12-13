"""Run: python test_ui.py (Playwright and Microsoft Edge)."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge")
    page = browser.new_page(viewport={"width": 1440, "height": 1050})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(Path("index.html").resolve().as_uri())
    assert page.locator("#opening").inner_text().strip() == "CPS Simulation"
    page.locator("#opening").wait_for(state="detached")
    assert page.locator("#customForm").is_visible()
    assert page.locator(".simulation-grid").is_hidden()
    assert page.locator("#profileSelect").count() == 0
    page.locator('#customForm [name="arrivals"]').fill('100')
    page.locator('#customForm button[type="submit"]').click()
    assert page.locator("#customQuestion").is_visible()
    page.locator("#runCustom").click()
    page.wait_for_function("running")
    page.locator("#reset").click()
    page.locator("#jump").click()
    assert page.locator("#time").inner_text() == "130 s"
    assert page.locator("#stateLabel").inner_text() == "أحمر"
    page.locator('[data-tab="analysis"]').first.click()
    assert page.locator("#chart").is_visible()
    page.locator("#traceFilter").select_option("events")
    assert "sigY" in page.locator("#trace").inner_text()
    with page.expect_download() as d:
        page.locator("#export").click()
    assert d.value.suggested_filename == "traffic-trace.csv"
    assert page.locator('[data-tab="learn"]').count() == 0
    assert page.locator(".explanation").count() == 0
    page.locator('[data-tab="simulation"]').first.click()
    page.locator("#schedule").fill("١٠٠، ١٥٠")
    page.locator("#apply").click()
    assert page.locator("#time").inner_text() == "0 s"
    page.locator("#nextEvent").click()
    assert page.locator("#time").inner_text() == "60 s"
    page.locator("#nextEvent").click()
    assert page.locator("#stateLabel").inner_text().startswith("انتظار")
    page.locator("#nextEvent").click()
    assert page.locator("#time").inner_text() == "120 s"
    page.locator("#schedule").fill("invalid")
    page.locator("#apply").click()
    assert page.locator("#time").inner_text() == "120 s"
    page.locator("#reset").click()
    page.locator("#ped").click()
    assert page.evaluate("model.walkStart") == 0
    assert page.locator("#ped").is_enabled()
    page.locator("#step").click()
    assert page.locator("#ped").is_enabled()
    assert page.locator("#count").inner_text() == "1"
    page.locator("#play").click()
    page.wait_for_timeout(600)
    page.locator("#play").click()
    assert page.locator("#time").inner_text() != "1 s"
    page.locator("#reset").click()
    page.screenshot(path="tmp/new-desktop.png", full_page=True)
    for width in [390, 768, 1920]:
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.set_viewport_size({"width": 390, "height": 844})
    page.screenshot(path="tmp/new-mobile.png", full_page=True)
    page.get_by_role("button", name="عدّل المدخلات", exact=True).filter(visible=True).click()
    assert page.locator('#customForm [name="arrivals"]').input_value() == '100'
    page.locator('#customForm [name="red"]').fill('25')
    page.locator('#customForm button[type="reset"]').click()
    assert page.locator('#customForm [name="red"]').input_value() == '60'
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("PASS: tabs, lecture timings, next event, Arabic input, validation, manual pulse, pause, CSV, responsive widths; no JS errors.")
