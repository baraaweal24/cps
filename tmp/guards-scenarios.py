from pathlib import Path
p=Path('crossing.js');s=p.read_text(encoding='utf8');a=s.index('  const greenAt =');b=s.index('  const cases =',a)
s=s[:a]+'''  const configured = new TrafficFSM('timing', setup);
  const redDelay = configured.timeToGuard('red', setup.initialCount ?? 0);
  const greenAt = setup.initialState === 'green' ? 0 : setup.initialState === 'red' && Number.isFinite(redDelay) ? redDelay : null;
  const greenStartCount = setup.initialState === 'green' ? setup.initialCount : 0;
  const delay = configured.timeToGuard('green', greenStartCount);
  const greenTime = Number.isFinite(delay) ? delay : null;
'''+s[b:]
s=s.replace("greenStartCount + model.rate('green') < setup.green","!configured.guard('green', greenStartCount + configured.rate('green'))")
p.write_text(s,encoding='utf8')
p=Path('index.html');s=p.read_text(encoding='utf8').replace('crossing.js?v=6','crossing.js?v=7').replace('custom.css?v=1','custom.css?v=2');p.write_text(s,encoding='utf8')
