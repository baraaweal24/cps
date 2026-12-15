const $=id=>document.getElementById(id);
const id=new URLSearchParams(location.search).get('sim')==='battery'?'battery':'thermostat';
const battery=id==='battery';
const {models,simulate}=ReviewModels;
const defaults=models[id];
let base=defaults;
const format=n=>Number(n.toFixed(3)).toString();
const colors={Heating:'#ffad79',Cooling:'#80ccff',Discharge:'#f7bd77',Charge:'#77d6ff',Full:'#9ee6b4'};
const chapter=battery?'مدير البطارية':'الثرموستات الهجين';
document.querySelector(`[data-lab=${id}]`).setAttribute('aria-current','page');
$('title').textContent=chapter;
$('description').textContent=battery?'نبضة a تبدأ الشحن أثناء التفريغ أو تعيد التفريغ بعد الامتلاء. قيمة s تستمر عند كل انتقال.':'نبضة a تعيد التسخين أثناء التبريد. درجة الحرارة s تستمر عند تبديل الحالة.';
const stateNames=Object.keys(defaults.rates);
const fieldSpecs=[['initial','قيمة s عند البداية'],['low',battery?'حد الشحن المنخفض · b':'حد بدء التسخين'],['high',battery?'حد الامتلاء · c':'حد إيقاف التسخين · b'],['end','مدة المحاكاة بالثواني'],...stateNames.map(name=>[name,`معدل ṡ في ${name}`])];
$('fields').innerHTML=fieldSpecs.map(([name,label])=>`<label>${label}<input type="number" step="any" required name="${name}" dir="ltr"></label>`).join('')+`<label>حالة البداية<select name="start">${stateNames.map(name=>`<option>${name}</option>`).join('')}</select></label>`;
$('switches').innerHTML=Object.keys(defaults.reactsToA).map(name=>`<label><input type="checkbox" name="a${name}"> تفعيل الانتقال بمدخل a في ${name}</label>`).join('');
function fillFields(config){
  const fields=$('settings').elements;
  for(const [name] of fieldSpecs)fields[name].value=config[name]??config.rates[name];
  fields.start.value=config.start;
  for(const name of Object.keys(defaults.reactsToA)) fields[`a${name}`].checked=config.reactsToA[name];
}
fillFields(defaults);
$('valueLabel').textContent=battery?'مستوى الشحن s':'درجة الحرارة s';
$('seek').max=base.end;
const renderScene=makeReviewScene($('stage'),id);
if(renderScene)$('fallback').hidden=true;
let arrivals=[], time=0, running=false, lastFrame=0, frameId=0, trace;
const chart=$('chart');
function draw(){
  const w=chart.clientWidth,h=chart.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(chart.width!==Math.round(w*dpr)||chart.height!==Math.round(h*dpr)){chart.width=Math.round(w*dpr);chart.height=Math.round(h*dpr);}
  const c=chart.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const left=37,right=w-15,top=49,bottom=h-(battery?113:91);
  const x=t=>left+t/base.end*(right-left);
  const {low,high}=trace.chartBounds;
  const y=s=>bottom-(s-low)/(high-low)*(bottom-top);
  c.font='12px Segoe UI';c.textAlign='center';c.textBaseline='middle';
  for(const phase of trace.segments){
    c.fillStyle=colors[phase.mode];c.globalAlpha=.18;c.fillRect(x(phase.start),10,x(phase.end)-x(phase.start),23);c.globalAlpha=1;
    if(x(phase.end)-x(phase.start)>57)c.fillText(phase.mode,(x(phase.end)+x(phase.start))/2,22);
  }
  for(let index=0;index<=5;index++){
    const s=low+(high-low)*index/5;
    c.strokeStyle='#284156';c.beginPath();c.moveTo(left,y(s));c.lineTo(right,y(s));c.stroke();
    c.fillStyle='#b4c7da';c.fillText(format(s),18,y(s));
  }
  const divisions=w<480?4:8;
  for(let i=0;i<=divisions;i++){const t=base.end*i/divisions;c.fillStyle='#aac0d2';c.fillText(format(t),x(t),h-12);}
  c.lineWidth=3;
  for(const phase of trace.segments){c.strokeStyle=colors[phase.mode];c.beginPath();c.moveTo(x(phase.start),y(phase.s));c.lineTo(x(phase.end),y(phase.s+(phase.end-phase.start)*phase.slope));c.stroke();}
  c.lineWidth=1;
  for(const [index,signal] of (battery?['a','b','c']:['a','b']).entries()){
    const yy=bottom+24+22*index;c.fillStyle='#b4c7da';c.fillText(signal,19,yy);c.strokeStyle='#35516a';c.beginPath();c.moveTo(left,yy);c.lineTo(right,yy);c.stroke();
    c.strokeStyle={a:'#c4acff',b:'#ffbc79',c:'#8ceab7'}[signal];c.lineWidth=2;
    for(const row of trace.events){if(signal==='a'?!row.input:row.output!==signal)continue;c.beginPath();c.moveTo(x(row.time),yy);c.lineTo(x(row.time),yy-13);c.stroke();}
    c.lineWidth=1;
  }
  const sample=trace.sample(time);
  c.strokeStyle='#e8f1fb88';c.setLineDash([4,5]);c.beginPath();c.moveTo(x(time),9);c.lineTo(x(time),h-24);c.stroke();c.setLineDash([]);
  c.fillStyle='#edf8ff';c.beginPath();c.arc(x(time),y(sample.s),4.5,0,Math.PI*2);c.fill();
}
function present(){
  const sample=trace.sample(time);
  $('mode').textContent=sample.mode;$('mode').style.color=colors[sample.mode];
  $('time').textContent=format(time)+' s';$('value').textContent=format(sample.s)+(battery?'':' °C');$('slope').textContent=format(base.rates[sample.mode])+' /s';
  $('seek').value=time;
  if(renderScene)renderScene(sample,time,base);
  else $('fallback').innerHTML=`<span>${sample.mode} · ${format(sample.s)}</span><div class="fill"><i style="width:${Math.max(0,Math.min(100,(sample.s-base.low)/(base.high-base.low)*100))}%"></i></div>`;
  draw();
}
function rebuild(simulation = simulate(id,arrivals,$('branch').value,base)){
  trace=simulation;
  let minimum=base.low, maximum=base.high;
  for(const phase of trace.segments){const end=phase.s+(phase.end-phase.start)*phase.slope;minimum=Math.min(minimum,phase.s,end);maximum=Math.max(maximum,phase.s,end);}
  const padding=(maximum-minimum)*.12;
  trace.chartBounds={low:minimum-padding,high:maximum+padding};
  $('seek').max=base.end;
  $('parameters').textContent=`s(0) = ${format(base.initial)}  ·  thresholds ${format(base.low)} / ${format(base.high)}`;
  $('branchLabel').hidden=!battery||!trace.events.some(row=>row.tie);
  $('events').innerHTML=trace.events.map(row=>`<tr class="${row.tie?'focus':''}"><td>${format(row.time)}</td><td>${format(row.s)}</td><td dir="ltr">${row.from===row.mode?row.mode:`${row.from} → ${row.mode}`}</td><td>${row.cause}</td><td class="pulse" dir="ltr">${[row.input?'a':'',row.output].filter(Boolean).join(' · ')||'—'}</td></tr>`).join('');
  const pulses=signal=>trace.events.filter(row=>row.output===signal).map(row=>format(row.time)).join('، ')||'—';
  const heatTime=base.rates.Heating>0?(base.high-base.low)/base.rates.Heating:Infinity;
  const coolTime=base.rates.Cooling<0?(base.high-base.low)/-base.rates.Cooling:Infinity;
  const period=heatTime+coolTime;
  $('result').textContent=battery
    ? `نبضات b عند ${pulses('b')} s. نبضات c عند ${pulses('c')} s.${$('branchLabel').hidden?'':' الاختيار غير حتمي. المساران يعطيان نفس s(t)، وتظهر b فقط عند اختيار شرط مستوى الشحن.'}`
    : `نبضات b عند ${pulses('b')} s. ${Number.isFinite(period)?`الدورة بين الحدين من غير a تستغرق ${format(period)} ثانية. التسخين ${format(heatTime)} ثانية والتبريد ${format(coolTime)} ثانية، ونسبة تشغيل السخان ${format(100*heatTime/period)}%.`:'المعدلات الحالية لا تحقق دورة تسخين وتبريد بين الحدين تلقائيًا.'}`;
  present();
}
function pause(){running=false;cancelAnimationFrame(frameId);$('play').textContent='تشغيل';}
function frame(now){
  time=Math.min(base.end,time+Math.min(.1,(now-lastFrame)/1000)*Number($('speed').value));lastFrame=now;present();
  if(time>=base.end)pause();else if(running)frameId=requestAnimationFrame(frame);
}
$('play').onclick=()=>{if(running)return pause();if(time>=base.end)time=0;running=true;lastFrame=performance.now();$('play').textContent='إيقاف مؤقت';frameId=requestAnimationFrame(frame);};
$('reset').onclick=()=>{pause();time=0;present();};
$('next').onclick=()=>{pause();time=trace.events.find(row=>row.time>time+1e-8)?.time??base.end;present();};
$('seek').oninput=()=>{pause();time=Number($('seek').value);present();};
chart.onclick=event=>{const rect=chart.getBoundingClientRect();pause();time=Math.max(0,Math.min(base.end,(event.clientX-rect.left-37)/(rect.width-52)*base.end));present();};
$('branch').onchange=rebuild;
function applyInputs(times){
  let simulation;
  try { simulation=simulate(id,times,$('branch').value,base); }
  catch(error){$('error').textContent=error.message;return;}
  pause();time=0;arrivals=times;$('arrivals').value=times.join(', ');$('error').textContent='';rebuild(simulation);
}
$('settings').onsubmit=event=>{
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  const config={...defaults,start:data.get('start'),rates:{},reactsToA:{}};
  for(const [name] of fieldSpecs){
    const value=Number(data.get(name));
    if(!Number.isFinite(value)||Math.abs(value)>10000){$('settingsError').textContent='أدخل قيمًا رقمية بين −10000 و10000.';return;}
    if(stateNames.includes(name))config.rates[name]=value;
    else config[name]=value;
  }
  if(config.low>=config.high||config.end<=0){$('settingsError').textContent='الحد الأعلى لازم يكون أكبر من الحد الأدنى، والمدة أكبر من صفر.';return;}
  for(const name of Object.keys(defaults.reactsToA))config.reactsToA[name]=data.has(`a${name}`);
  if(arrivals.some(t=>t>config.end)){$('settingsError').textContent='فيه نبضات بعد نهاية المدة الجديدة. عدّل أوقات النبضات أولًا.';return;}
  try { simulate(id,arrivals,$('branch').value,config); }
  catch(error){$('settingsError').textContent=error.message;return;}
  $('settingsError').textContent='';
  base=config;
  applyInputs(arrivals);
};
$('restore').onclick=()=>{base=defaults;fillFields(defaults);$('settingsError').textContent='';$('scenarios').firstElementChild.click();};
$('inputs').onsubmit=event=>{
  event.preventDefault();
  const raw=$('arrivals').value.replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).trim();
  const values=raw?raw.split(/[,،\s]+/):[];
  if(values.length>100||values.some(value=>!/^\d+(?:\.\d+)?$/.test(value)||Number(value)>base.end)){$('error').textContent=`أدخل أوقاتًا من 0 إلى ${base.end} ثانية، مفصولة بفاصلة.`;return;}
  document.querySelectorAll('#scenarios button').forEach(button=>button.setAttribute('aria-pressed','false'));
  applyInputs(values.map(Number));
};
$('pulse').onclick=()=>{arrivals=[...new Set([...arrivals,time])].sort((a,b)=>a-b);$('arrivals').value=arrivals.join(', ');document.querySelectorAll('#scenarios button').forEach(button=>button.setAttribute('aria-pressed','false'));rebuild();};
for(const [label,times] of base.scenarios){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>{
    if(times.some(t=>t>base.end)){$('error').textContent='أوقات السيناريو تتجاوز مدة المحاكاة الحالية.';return;}
    for(const item of $('scenarios').children)item.setAttribute('aria-pressed',String(item===button));$('branch').value='threshold';applyInputs(times);
  };
  $('scenarios').append(button);
}
if(battery){
  const tie=document.createElement('button');tie.type='button';tie.textContent='جرّب التزامن بإعداداتك';
  tie.onclick=()=>{
    const automatic=simulate(id,[],'threshold',base).events.find(row=>row.output==='b');
    if(!automatic||!base.reactsToA.Discharge){$('error').textContent='التزامن يحتاج وصولًا تلقائيًا لحد التفريغ وانتقال a مفعّلًا في Discharge.';return;}
    for(const item of $('scenarios').children)item.setAttribute('aria-pressed',String(item===tie));
    applyInputs([automatic.time]);
  };
  $('scenarios').append(tie);
}
new ResizeObserver(draw).observe(chart);
$('scenarios').firstElementChild.click();
