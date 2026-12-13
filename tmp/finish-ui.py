from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8').replace('<body>','<link rel="stylesheet" href="finish.css?v=1"><body>');p.write_text(s,encoding='utf8')
p=Path('app.js');s=p.read_text(encoding='utf8').replace("const left=75,right=w-15", "const maximum=Math.max(60,...model.history.slice(-181).map(row=>row.count));const left=75,right=w-15").replace('r.count/60*58','r.count/maximum*58').replace('history[i-1].count/60*58','history[i-1].count/maximum*58');p.write_text(s,encoding='utf8')
