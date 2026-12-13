from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8').replace('<body>','<link rel="stylesheet" href="models-ui.css?v=1"><body>').replace('<script src="calculator.js?v=4"></script>','<script src="calculator.js?v=5"></script><script src="models-ui.js?v=1"></script>');s=s.replace('waiting.js?v=2','waiting.js?v=3');p.write_text(s,encoding='utf8')
