from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8')
for old,new in [('scene3d.js?v=4','scene3d.js?v=5'),('scene3d.css?v=3','scene3d.css?v=4'),('src="app.js"','src="app.js?v=2"'),('crossing.js?v=2','crossing.js?v=3'),('vendor/three.bundle.js"','vendor/three.bundle.js?v=2"')]:s=s.replace(old,new)
p.write_text(s,encoding='utf8')
