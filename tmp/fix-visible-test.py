from pathlib import Path
p=Path('tmp/test_3d.py');s=p.read_text(encoding='utf8').replace("    page.locator('#nextEvent').click()", "    page.locator('#nextEvent').click()\n    stage.scroll_into_view_if_needed()").replace("    page.locator('#step').click()", "    page.locator('#step').click()\n    stage.scroll_into_view_if_needed()");p.write_text(s,encoding='utf8')
