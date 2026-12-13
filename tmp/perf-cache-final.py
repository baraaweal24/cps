from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8').replace('scene3d.js?v=7','scene3d.js?v=8').replace('scene3d.css?v=5','scene3d.css?v=6');p.write_text(s,encoding='utf8')
