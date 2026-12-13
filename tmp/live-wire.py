from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8').replace('<body>','<link rel="stylesheet" href="live-requests.css"><body>').replace('</body>','<script src="live-requests.js"></script></body>').replace('engine.js?v=6','engine.js?v=7').replace('app.js?v=5','app.js?v=6');p.write_text(s,encoding='utf8')
