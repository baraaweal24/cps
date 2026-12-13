from pathlib import Path
p=Path('custom.js');s=p.read_text(encoding='utf8').replace('<form id="customForm">','<form id="customForm"><label class="time-mode-field">نوع الزمن<select name="timeMode"><option value="discrete">متقطع · خطوة كل ثانية</option><option value="continuous">هجين بزمن مستمر · ẋ = dx/dt</option></select></label><p id="timeModeHelp"></p>')
s=s.replace('name: \'إعدادات التجربة\', continuous: true,', "name: 'إعدادات التجربة', continuous: true, timeMode: values.get('timeMode'),")
s=s.replace('  let draft;', '''  let draft;
  function timeHelp(){
    $('timeModeHelp').textContent=form.elements.timeMode.value==='continuous'?'x يتغير باستمرار بمعدل ẋ. الانتقالات عند تحقق الشرط، وقد تحدث عند أجزاء من الثانية. للشروط الصارمة > نستخدم هامشًا عدديًا صغيرًا بعد الحد.':'x يزيد مرة كل ثانية بمقدار ẋ. شرط المساواة يحتاج الوصول للقيمة في إحدى الخطوات.';
  }
  form.elements.timeMode.onchange=timeHelp;
  timeHelp();''')
s=s.replace("form.onreset = () => { $('builderError').textContent = ''; };", "form.onreset = () => { $('builderError').textContent = ''; setTimeout(timeHelp,0); };")
s=s.replace('تبدأ الإشارة في حالة <b>', "الزمن <b>${draft.timeMode==='continuous'?'مستمر':'متقطع'}</b>. تبدأ الإشارة في حالة <b>")
s=s.replace('String(model.count)',"String(Number(model.count.toFixed(3)))").replace('`${Math.max(1,remaining)} s`', '`${Number(remaining.toFixed(3))} s`')
s=s.replace('`كل ثانية يتغير x بمقدار ${rate}.`', "model.profile.timeMode==='continuous'?`نظام هجين · dx/dt = ${rate}`:`كل ثانية يتغير x بمقدار ${rate}.`")
p.write_text(s,encoding='utf8')
p=Path('app.js');s=p.read_text(encoding='utf8').replace('const row=model.step(manual||schedule.has(model.t+1));', "const row=model.profile.timeMode==='continuous'?model.advance(1,[...schedule].filter(t=>t>model.t&&t<=model.t+1).concat(manual?[model.t+1]:[])):model.step(manual||schedule.has(model.t+1));")
s=s.replace('row.input||row.output||','row.input||row.output||model.lastEvents?.length||')
s=s.replace('ctx.lineTo(x,80-history[i-1].count/maximum*58);',"if(model.profile.timeMode!=='continuous')ctx.lineTo(x,80-history[i-1].count/maximum*58);")
p.write_text(s,encoding='utf8')
p=Path('index.html');s=p.read_text(encoding='utf8').replace('engine.js?v=5','engine.js?v=6').replace('custom.js?v=3','custom.js?v=4').replace('app.js?v=4','app.js?v=5').replace('waiting.js?v=5','waiting.js?v=6');p.write_text(s,encoding='utf8')
