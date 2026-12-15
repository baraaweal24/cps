const $ = id => document.getElementById(id);
const { defaults, simulateMouse } = MouseDetector;
let config = {...defaults}, clicks = [1, 1.6, 4], t = 0, trace;
let running = false, last = 0, frameId = 0, flash = 0;
const fmt = value => String(Number(value.toFixed(3)));
const fields = [['limit','حد المؤقت'],['oneRate','معدل ẋ في One'],['idleRate','معدل ẋ في Idle'],['initial','قيمة x الابتدائية'],['reset','قيمة x عند أول كليك'],['end','مدة المحاكاة بالثواني']];
$('fields').innerHTML = fields.map(([name,label])=>`<label>${label}<input type="number" name="${name}" step="any" required dir="ltr"></label>`).join('') +
  '<label>حالة البداية<select name="start"><option value="idle">Idle</option><option value="one">One</option></select></label><label>أولوية الكليك عند الحد<select name="tie"><option value="single">انتهاء المهلة أولًا · Single</option><option value="double">الكليك أولًا · Double</option></select></label>';
function fillSettings(){
  for(const [key,value] of Object.entries(config))$('settings').elements[key].value=value;
}
const chart=$('chart');
function draw(){
  const w=chart.clientWidth,h=chart.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(!w||!h||!trace)return;
  if(chart.width!==Math.round(w*dpr)||chart.height!==Math.round(h*dpr)){chart.width=Math.round(w*dpr);chart.height=Math.round(h*dpr);}
  const c=chart.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const left=61,right=w-16,top=69,bottom=h-108;
  const X=time=>left+time/config.end*(right-left);
  const Y=x=>bottom-(x-trace.low)/trace.range*(bottom-top);
  function line(x1,y1,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
  c.font='12px Segoe UI';c.textAlign='center';c.textBaseline='middle';
  for(const phase of trace.segments){
    c.fillStyle=phase.mode==='one'?'#ffb67d22':'#87c5dd22';c.fillRect(X(phase.start),10,X(phase.end)-X(phase.start),23);
    if(X(phase.end)-X(phase.start)>34){c.fillStyle='#d8e5f2';c.fillText(phase.mode,(X(phase.start)+X(phase.end))/2,22);}
    line(X(phase.start),Y(phase.x),X(phase.end),Y(phase.x+(phase.end-phase.start)*phase.rate),'#76d4ff',2.5);
  }
  c.fillStyle='#a7bed0';c.fillText('mode',23,22);c.fillText('x(t)',22,top);
  c.setLineDash([4,4]);line(left,Y(config.limit),right,Y(config.limit),'#a87d5b');c.setLineDash([]);
  c.fillStyle='#e8b684';c.fillText(fmt(config.limit),36,Y(config.limit));
  for(const [signal,yy,color] of [['click',bottom+20,'#cab4ff'],['double',bottom+45,'#91e8c7'],['single',bottom+70,'#ffc281']]){
    c.fillStyle=color;c.fillText(signal,26,yy);line(left,yy,right,yy,'#35516a');
    for(const row of trace.events)if(signal==='click'?row.click:row.output===signal)line(X(row.t),yy,X(row.t),yy-14,color,2);
  }
  for(const row of trace.events)if(row.x!==row.old)line(X(row.t),Y(row.old),X(row.t),Y(row.x),'#76d4ff',1.5);
  for(let i=0;i<=5;i++){const v=config.end*i/5;c.fillStyle='#afc7da';c.fillText(fmt(v),X(v),h-12);}
  c.setLineDash([4,4]);line(X(t),8,X(t),h-25,'#e3edf6');c.setLineDash([]);
  c.fillStyle='#edf8ff';c.beginPath();c.arc(X(t),Y(trace.sample(t).x),4,0,Math.PI*2);c.fill();
}
function present(){
  const state=trace.sample(t), lastOutput=trace.events.findLast(event=>event.t<=t&&event.output);
  $('time').textContent=fmt(t)+' s';$('value').textContent=fmt(state.x);$('mode').textContent=state.mode;
  $('mouseStage').dataset.mode=state.mode;
  $('output').textContent=lastOutput?`${lastOutput.output} @ ${fmt(lastOutput.t)}s`:'—';
  $('seek').value=t;
  draw();
}
function rebuild(){
  trace=simulateMouse(config,clicks);
  let low=Math.min(config.initial,config.reset,config.limit,0),high=Math.max(config.initial,config.reset,config.limit);
  for(const phase of trace.segments){const end=phase.x+(phase.end-phase.start)*phase.rate;low=Math.min(low,end);high=Math.max(high,end);}
  const padding=Math.max(.01,(high-low)*.08);trace.low=low-padding;trace.range=high-low+2*padding;
  $('seek').max=config.end;
  $('events').innerHTML=trace.events.map(row=>`<tr><td>${fmt(row.t)}</td><td>${fmt(row.x)}</td><td dir="ltr">${row.before} → ${row.mode}</td><td>${row.click?'click':'—'}</td><td class="pulse">${row.output||'—'}</td></tr>`).join('');
  const counts=['single','double'].map(name=>`${name} · ${trace.events.filter(row=>row.output===name).length}`);
  $('summary').textContent=counts.join(' | ');
  present();
}
function pause(){running=false;cancelAnimationFrame(frameId);$('play').textContent='تشغيل';}
function frame(now){
  const next=Math.min(config.end,t+Math.min(.1,(now-last)/1000)*Number($('speed').value));
  if(trace.events.some(row=>row.click&&row.t>t&&row.t<=next))flashMouse();
  t=next;last=now;present();
  if(t>=config.end)pause();else if(running)frameId=requestAnimationFrame(frame);
}
function start(){running=true;last=performance.now();$('play').textContent='إيقاف مؤقت';frameId=requestAnimationFrame(frame);}
$('play').onclick=()=>{if(running)return pause();if(t>=config.end)t=0;start();};
$('reset').onclick=()=>{pause();t=0;present();};
$('next').onclick=()=>{pause();t=trace.events.find(row=>row.t>t+1e-9)?.t??config.end;present();};
$('seek').oninput=()=>{pause();t=Number($('seek').value);present();};
chart.onclick=event=>{pause();t=Math.max(0,Math.min(config.end,(event.clientX-chart.getBoundingClientRect().left-61)/(chart.clientWidth-77)*config.end));present();};
function applyClicks(times){pause();t=0;clicks=times;$('clicks').value=times.join(', ');$('clickError').textContent='';rebuild();}
$('settings').onsubmit=event=>{
  event.preventDefault();
  const values=new FormData(event.currentTarget), next={start:values.get('start'),tie:values.get('tie')};
  for(const [key] of fields)next[key]=Number(values.get(key));
  if(Object.values(next).some(value=>typeof value==='number'&&(!Number.isFinite(value)||Math.abs(value)>10000))||next.end<=0||next.limit<=0){$('setupError').textContent='أدخل أرقامًا محدودة، وحدًا ومدة أكبر من صفر.';return;}
  if(clicks.some(time=>time>next.end)){$('setupError').textContent='فيه كليكات خارج المدة الجديدة. عدّل أوقاتها أو امسحها أولًا.';return;}
  config=next;$('setupError').textContent='';pause();t=0;rebuild();
};
$('clickForm').onsubmit=event=>{
  event.preventDefault();const raw=$('clicks').value.replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).trim();
  const parts=raw?raw.split(/[,،\s]+/):[];
  if(parts.length>200||parts.some(value=>!/^\d+(?:\.\d+)?$/.test(value)||Number(value)>config.end)){$('clickError').textContent=`أدخل حتى 200 وقت كليك بين 0 و${config.end} ثانية.`;return;}
  applyClicks(parts.map(Number));
};
document.querySelector('[data-case=lecture]').onclick=()=>{
  if(config.end<4){$('clickError').textContent='أوقات المثال تتجاوز المدة الحالية.';return;}
  applyClicks([1,1.6,4]);
};
document.querySelector('[data-case=boundary]').onclick=()=>{
  const delay=(config.limit-config.reset)/config.oneRate;
  if(config.start!=='idle'||config.oneRate<=0||delay<=0||delay>config.end){$('clickError').textContent='لتجربة الحد، اختر Idle ومعدل One موجبًا ومدة تكفي للوصول للحد.';return;}
  applyClicks([0,delay]);
};
document.querySelector('[data-case=empty]').onclick=()=>applyClicks([]);
$('restore').onclick=()=>{config={...defaults};fillSettings();$('setupError').textContent='';applyClicks([1,1.6,4]);};
function flashMouse(){clearTimeout(flash);$('liveClick').classList.add('flash');flash=setTimeout(()=>$('liveClick').classList.remove('flash'),110);}
$('liveClick').onclick=()=>{
  if(clicks.length>=200){$('clickError').textContent='وصلت إلى 200 كليك. امسح بعض الأوقات لتكمل.';return;}
  if(t>=config.end)t=0;
  clicks=[...clicks,t].sort((a,b)=>a-b);$('clicks').value=clicks.join(', ');flashMouse();rebuild();
  if(!running)start();
};
new ResizeObserver(draw).observe(chart);
fillSettings();rebuild();
