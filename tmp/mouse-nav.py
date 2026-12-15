from pathlib import Path
for name in ['index.html','review.html']:
 p=Path(name);s=p.read_text(encoding='utf8');s=s.replace('</nav>','<a href="mouse.html">كليكات الماوس</a></nav>',1);p.write_text(s,encoding='utf8')
