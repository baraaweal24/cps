from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8');s=s.replace('scene3d.js?v=5','scene3d.js?v=6').replace('models-ui.js?v=1','models-ui.js?v=2').replace('crossing.js?v=3','crossing.js?v=4').replace('app.js?v=2','app.js?v=3')
s=s.replace('فتح المحاضرة ↗</a></footer>','فتح المحاضرة ↗</a><a href="CPS_HYBRID_FIRST.pdf.pdf" target="_blank">تمرين Hybrid</a><a href="Quiz_Model_Answers.pdf%20(2).pdf" target="_blank">إجابات الكويز A–D</a></footer>')
p.write_text(s,encoding='utf8')
