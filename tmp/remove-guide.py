from pathlib import Path
import re
p=Path('index.html')
s=p.read_text(encoding='utf8')
s=re.sub(r'<button class="nav" data-tab="learn">.*?</button>', '', s)
s=re.sub(r'<button data-tab="learn">.*?</button>', '', s)
s=re.sub(r'<section class="panel explanation".*?</section>', '', s, flags=re.S)
s=s.replace('scene3d.js?v=2','scene3d.js?v=3').replace('scene3d.css?v=2','scene3d.css?v=3').replace('enhancements.js?v=3','enhancements.js?v=4')
p.write_text(s,encoding='utf8')
p=Path('enhancements.js'); s=p.read_text(encoding='utf8').replace(",learn:'من السؤال إلى آلة الحالات.'",'');p.write_text(s,encoding='utf8')
