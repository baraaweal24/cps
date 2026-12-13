from pathlib import Path
p=Path('crossing.js');s=p.read_text(encoding='utf8').replace("(model.profile.timeMode==='continuous'?0:subTick)",'subTick');p.write_text(s,encoding='utf8')
p=Path('custom.js');s=p.read_text(encoding='utf8').replace('`x = ${model.count}   ·   ẋ = ${rate}`','`x = ${Number(model.count.toFixed(3))}   ·   ẋ = ${rate}`').replace('`${model.count} / ${limit}`','`${Number(model.count.toFixed(3))} / ${limit}`');p.write_text(s,encoding='utf8')
p=Path('index.html');s=p.read_text(encoding='utf8').replace('crossing.js?v=8','crossing.js?v=9');p.write_text(s,encoding='utf8')
