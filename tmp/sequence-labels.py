from pathlib import Path
p=Path('index.html');s=p.read_text(encoding='utf8').replace('الرسم الزمني للمحاضرة','فحص الشرط بعد تحديث x').replace('حرفي: فحص الشرط ثم التحديث','فحص الشرط قبل تحديث x').replace('نسخة المحاضرة · 60 / 60 / 5','إعدادات التجربة');p.write_text(s,encoding='utf8')
p=Path('calculator.js');s=p.read_text(encoding='utf8').replace('100 · مثال المحاضرة','100').replace('20 · أثناء الأحمر','20').replace('وبنفس توقيت رسم المحاضرة','وبالإعدادات الحالية');p.write_text(s,encoding='utf8')
