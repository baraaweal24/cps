from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader'])
 for reduced in ['no-preference','reduce']:
  page=b.new_page(viewport={'width':1440,'height':1000},reduced_motion=reduced)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(Path('index.html').resolve().as_uri())
  for attempt in range(2):
   if attempt:page.reload()
   page.wait_for_timeout(1000)
   assert page.locator('#opening').is_visible()
   assert page.locator('.opening-title strong').inner_text()=='CPS Simulation'
   assert float(page.locator('#opening').evaluate('(e)=>getComputedStyle(e).opacity'))>0.9
   page.locator('#opening').wait_for(state='detached')
   assert page.locator('#customForm').is_visible()
  page.locator('[name=redOperator]').select_option('gt')
  page.locator('[name=red]').fill('5')
  page.locator('[name=redRate]').fill('2')
  page.locator('[name=arrivals]').fill('4')
  page.locator('#customForm button[type=submit]').click()
  assert 'x > 5' in page.locator('#customQuestion').inner_text()
  page.locator('#runCustom').click()
  page.wait_for_function('running')
  assert page.evaluate('model.profile.operators.red')=='gt'
  assert page.evaluate("(()=>{const m=new TrafficFSM('timing',trafficProfiles.custom);m.step();m.step();m.step();return m.state})()")=='green'
  assert not errors,errors
  page.close()
 b.close()
 print('PASS intro visible after repeated reloads and reduced motion, comparison input/preview/engine, default flow')
