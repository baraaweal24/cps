from pathlib import Path
p=Path('app.js');s=p.read_text(encoding='utf8').replace('e.preventDefault();manual=true;render();','e.preventDefault();submitPedestrian();');p.write_text(s,encoding='utf8')
