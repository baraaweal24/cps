from pathlib import Path
p=Path('app.js');s=p.read_text(encoding='utf8');s=s.replace('function tick(){model.step(manual||schedule.has(model.t+1));manual=false;render();}', '''let lastUIRenderAt=0;
function tick(){
 const row=model.step(manual||schedule.has(model.t+1));
 manual=false;
 const now=performance.now();
 if(!running||row.input||row.output||now-lastUIRenderAt>=100){
  render();
  lastUIRenderAt=now;
 }
}''')
a=s.index(' const h=model.history;');b=s.index('draw();}',a);s=s[:a]+' draw();}'+s[b+len('draw();}'):];p.write_text(s,encoding='utf8')
p=Path('enhancements.js');s=p.read_text(encoding='utf8').replace("if($('traceFilter').value==='events')", "if(currentTab==='analysis'&&$('traceFilter').value==='events')")
s=s.replace("function animate(now){const dt=", "function animate(now){if(document.body.classList.contains('scene-success')){requestAnimationFrame(animate);return;}const dt=");p.write_text(s,encoding='utf8')
p=Path('crossing.js');s=p.read_text(encoding='utf8');s=s.replace(" const distance=document.querySelector('.road').offsetHeight+36;", " if(document.body.classList.contains('scene-success')){person.dataset.progress=progress.toFixed(3);requestAnimationFrame(walkFrame);return;}\n const distance=document.querySelector('.road').offsetHeight+36;");p.write_text(s,encoding='utf8')
p=Path('index.html');s=p.read_text(encoding='utf8')
for old,new in [('scene3d.js?v=6','scene3d.js?v=7'),('app.js?v=3','app.js?v=4'),('enhancements.js?v=4','enhancements.js?v=5'),('crossing.js?v=4','crossing.js?v=5'),('vendor/three.bundle.js?v=2','vendor/three.bundle.js?v=3'),('scene3d.css?v=4','scene3d.css?v=5')]:s=s.replace(old,new)
p.write_text(s,encoding='utf8')
