from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8').replace('<script src="engine.js?v=2">','<script src="profiles.js?v=1"></script><script src="engine.js?v=3">');p.write_text(s,encoding='utf8')
p=Path('app.js');s=p.read_text(encoding='utf8').replace("new TrafficFSM($('mode').value)","new TrafficFSM($('mode').value,activeProfileId)");p.write_text(s,encoding='utf8')
