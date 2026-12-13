from pathlib import Path
p=Path('index.html'); s=p.read_text(encoding='utf8')
s=s.replace('<body>','<link rel="stylesheet" href="experience.css?v=1"><body>')
s=s.replace('crossing.js?v=1','crossing.js?v=2').replace('calculator.js?v=3','calculator.js?v=4').replace('scene3d.js?v=3','scene3d.js?v=4').replace('src="engine.js"','src="engine.js?v=2"').replace('src="waiting.js"','src="waiting.js?v=2"')
s=s.replace('كل ثانية، قرار جديد.','محاكاة عبور المشاة').replace('متحكم إشارة مرور عند معبر مشاة، مطابق لمثال المحاضرة.','أحمر للسيارات؟ اعبر مباشرة. أخضر؟ اطلب العبور وشاهد مدة الانتظار.')
p.write_text(s,encoding='utf8')
p=Path('enhancements.js'); s=p.read_text(encoding='utf8').replace("simulation:'كل ثانية، قرار جديد.'","simulation:'محاكاة عبور المشاة'")
p.write_text(s,encoding='utf8')
