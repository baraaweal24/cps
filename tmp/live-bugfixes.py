from pathlib import Path
p=Path('app.js');s=p.read_text(encoding='utf8').replace('<td>${x.t}</td><td>${x.state}</td><td>${x.count}</td>', '<td>${Number(x.t.toFixed(3))}</td><td>${x.state}</td><td>${Number(x.count.toFixed(3))}</td>');p.write_text(s,encoding='utf8')
p=Path('enhancements.js');s=p.read_text(encoding='utf8').replace('<td>${x.t}</td><td>${x.state}</td><td>${x.count}</td>', '<td>${Number(x.t.toFixed(3))}</td><td>${x.state}</td><td>${Number(x.count.toFixed(3))}</td>');p.write_text(s,encoding='utf8')
p=Path('index.html');s=p.read_text(encoding='utf8').replace('custom.js?v=4','custom.js?v=5').replace('enhancements.js?v=7','enhancements.js?v=8');p.write_text(s,encoding='utf8')
