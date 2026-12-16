// Interaction and presentation layer; the lecture FSM remains in engine.js.
let currentTab='simulation', toastTimer, previousFrame=0;
const descriptions={red:'السيارات متوقفة. يتحول الضوء إلى الأخضر عند اكتمال فترة الأحمر.',green:'السيارات تعبر. يستمر الأخضر حتى وصول طلب مشاة، ولمدة 60 ثانية على الأقل.',pending:'تم حفظ طلب العبور. يظل الضوء أخضر حتى يكتمل الحد الأدنى.',yellow:'مرحلة التنبيه قبل التوقف. يعود الضوء إلى الأحمر بعد 5 ثوانٍ.'};
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500);}
function tab(name){currentTab=name;document.querySelectorAll('[data-view]').forEach(el=>el.hidden=el.dataset.view!==name);document.querySelectorAll('[data-tab]').forEach(el=>{el.classList.toggle('active',el.dataset.tab===name);el.setAttribute('aria-selected',el.dataset.tab===name);});$('pageTitle').textContent={simulation:'محاكاة إشارة المرور',scenarios:'التجارب والطلبات المجدولة',states:'مخطط الحالات والانتقالات',calculator:'حاسبة مدة الانتظار',analysis:'تحليل الإشارة والسجل'}[name];requestAnimationFrame(()=>{if(name==='analysis')draw();});}
document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>tab(el.dataset.tab));
const originalRender=render;
render=function(){originalRender();const state=model.state,last=model.history.at(-1),limit=state==='yellow'?5:60;
 $('stateBig').textContent=state.toUpperCase();$('stateBig').style.color={red:'#c66b60',green:'#4e9569',pending:'#6d9161',yellow:'#c09a42'}[state];$('stateDescription').textContent=descriptions[state];$('stateProgress').style.width=Math.min(100,model.count/limit*100)+'%';$('stateElapsed').textContent=model.count+' / '+limit+' s';$('runStatus').textContent=running?'المحاكاة تعمل':'المحاكاة متوقفة';
 $('remaining').textContent=state==='green'?(model.count<60?(60-model.count)+'s للحد الأدنى':'بانتظار طلب'):Math.max(0,limit-model.count+(model.mode==='literal'?1:0))+' s';
 $('ped').disabled=manual;$('ped').textContent=manual?'الطلب جاهز للثانية القادمة':'طلب عبور';$('ped').setAttribute('aria-label','إرسال نبضة طلب مشاة في الثانية القادمة');
 $('requestText').textContent=manual?'اضغط تشغيل أو خطوة لمعالجة الطلب.':state==='pending'?'طلبك محفوظ؛ لا حاجة لتكراره.':state==='red'||state==='yellow'?'الطلب في هذه الحالة لا يُحفظ حسب نموذج المحاضرة.':'اضغط لطلب العبور، أو استخدم Space.';
 if(currentTab==='analysis'&&$('traceFilter').value==='events')$('trace').innerHTML=model.history.filter(r=>r.output||r.input).slice(-100).reverse().map(x=>`<tr class="event"><td>${Number(x.t.toFixed(3))}</td><td>${x.state}</td><td>${Number(x.count.toFixed(3))}</td><td>${x.input?'●':'—'}</td><td>${x.output||'—'}</td></tr>`).join('')||'<tr><td colspan="5">لم يحدث انتقال أو طلب بعد.</td></tr>';
};
const originalPause=pause;pause=function(){originalPause();$('runStatus').textContent='المحاكاة متوقفة';};
const originalPlay=play;play=function(){originalPlay();$('runStatus').textContent=running?'المحاكاة تعمل':'المحاكاة متوقفة';};$('play').onclick=play;
$('traceFilter').onchange=render;
$('nextEvent').onclick=()=>{pause();let steps=0;while(steps<10000){const r=model.profile.timeMode==='continuous'?model.advance(1,[...schedule].filter(t=>t>model.t&&t<=model.t+1).concat(manual?[model.t]:[])):model.step(manual||schedule.has(model.t+1));manual=false;steps++;if(r.output||r.input)break;if(((model.state==='green')||(model.rate()===0&&model.count<model.limit()))&&![...schedule].some(t=>t>model.t))break;}render();toast(model.history.at(-1).output?'تم الوصول إلى انتقال '+model.history.at(-1).output:model.history.at(-1).input?'تم الوصول إلى طلب المشاة':'الأخضر مستمر؛ أرسل طلب مشاة للانتقال.');};
const oldReset=reset;reset=function(){oldReset();resetCars();};$('reset').onclick=reset;$('mode').onchange=()=>{reset();toast('تغيرت طريقة العد وبدأت تجربة جديدة.');};
apply=function(){const raw=$('schedule').value.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).trim();const values=raw?raw.split(/[,،\s]+/).map(Number):[];if(values.some(x=>!Number.isSafeInteger(x)||x<1||x>1000000)){toast('أدخل ثواني صحيحة من 1 إلى 1000000، مفصولة بفاصلة.');$('schedule').focus();return false;}schedule=new Set(values.sort((a,b)=>a-b));reset();toast('تم تجهيز التجربة. اضغط تشغيل للبدء.');return true;};$('apply').onclick=apply;
document.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{$('schedule').value={100:'100',none:'',late:'150',repeat:'20, 80, 100, 110, 123, 210'}[b.dataset.scenario];document.querySelectorAll('[data-scenario]').forEach(x=>x.classList.toggle('selected',x===b));apply();});
// Smooth illustrative traffic. Front-to-back updates keep cars queued at red.
const cars=[{id:'car',x:720,dir:-1},{id:'car3',x:890,dir:-1},{id:'car2',x:80,dir:1}];
function resetCars(){cars[0].x=720;cars[1].x=890;cars[2].x=80;}
function animate(now){if(document.body.classList.contains('scene-success')){requestAnimationFrame(animate);return;}const dt=Math.min(.05,(now-previousFrame)/1000||0);previousFrame=now;const road=document.querySelector('.road'),width=road.clientWidth;
 if(!width){requestAnimationFrame(animate);return;}
 if(running){const move=dt*65*Math.sqrt(Number($('speed').value)),green=model.state==='green'||model.state==='pending';
  for(const c of cars){const pos=c.x/1000*width, stop=c.dir<0?width*.4+91:width*.4-84;let next=pos+c.dir*move;
   if(!green){if(c.dir<0&&pos>=stop)next=Math.max(stop,next);if(c.dir>0&&pos<=stop)next=Math.min(stop,next);}
   if(c.id==='car3'){const front=cars[0].x/1000*width;if(pos>front)next=Math.max(next,front+80);}
   if(next< -70)next=width+70;if(next>width+100)next=-60;c.x=next/width*1000;
  }
 }
 for(const c of cars)$(c.id).style.left=c.x/10+'%';requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
// Accessible keyboard controls without interfering with form fields.
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement.tagName))return;if(e.code==='KeyP'){e.preventDefault();play();}if(e.code==='ArrowRight'){e.preventDefault();pause();tick();}if(e.code==='KeyR'){reset();}});
// Chart uses the light dashboard palette and keeps hidden canvases valid.
const oldDraw=draw;draw=function(){if($('chart').clientWidth===0)return;oldDraw();};
// Keep the trace with the analysis rather than crowding the experiment controls.
const tracePanel=document.querySelector('.trace-panel');tracePanel.dataset.view='analysis';
document.querySelector('[data-view="analysis"]').after(tracePanel);
document.querySelector('.lower').classList.add('scenario-wide');
tab('simulation');render();
