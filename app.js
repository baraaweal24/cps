const $=id=>document.getElementById(id), names={red:'أحمر',green:'أخضر',pending:'انتظار · الضوء أخضر',yellow:'أصفر'};
let model=new TrafficFSM(), running=false, manual=false, schedule=new Set([100]), timer=null;
function pause(){running=false;clearInterval(timer);$('play').textContent='▶ تشغيل';}
function submitPedestrian(){manual=true;render();}
function reset(){pause();manual=false;model=new TrafficFSM($('mode').value,activeProfileId);render();}
let lastUIRenderAt=0;
let lastContinuousTick=0;
function tick(){
 const elapsedMs=performance.now()-lastContinuousTick;
 lastContinuousTick=performance.now();
 const duration=running?Math.min(elapsedMs/1000,0.2)*Number($('speed').value):1;
 const row=model.profile.timeMode==='continuous'?model.advance(duration,[...schedule].filter(t=>t>model.t&&t<=model.t+duration).concat(manual?[model.t]:[])):model.step(manual||schedule.has(model.t+1));
 manual=false;
 const now=performance.now();
 if(!running||row.input||row.output||model.lastEvents?.length||now-lastUIRenderAt>=100){
  render();
  lastUIRenderAt=now;
 }
}
function play(){if(running)return pause();running=true;$('play').textContent='❚❚ إيقاف';lastContinuousTick=performance.now();timer=setInterval(tick,model.profile.timeMode==='continuous'?50:1000/Number($('speed').value));}
function render(){const r=model.history.at(-1),light=model.state==='pending'?'green':model.state;
 $('clock').textContent=String(Math.floor(model.t/60)).padStart(2,'0')+':'+String(Math.floor(model.t%60)).padStart(2,'0');$('time').textContent=Number(model.t.toFixed(3))+' s';$('count').textContent=model.count+' / 60';$('stateLabel').textContent=names[model.state];$('output').textContent=r.output||'—';$('remaining').textContent=model.state==='green'?'بانتظار طلب':Math.max(0,(model.state==='yellow'?5:60)-model.count)+' s';
 for(const s of ['red','yellow','green'])$(s).classList.toggle('on',s===light);
 document.querySelectorAll('.node').forEach(n=>n.classList.toggle('active',n.dataset.state===model.state));$('rule').textContent=r.rule;
 $('requestText').textContent=manual?'طلب جاهز للـtick القادم':model.state==='pending'?'الطلب محفوظ حتى اكتمال زمن الأخضر.':'نبضة واحدة تُقرأ في رد الفعل القادم.';
 $('roadNote').textContent=light==='red'?'توقّف':light==='yellow'?'استعد للتوقف':'مرور السيارات';$('car').style.left=light==='green'?(37+(model.t*7)%60)+'%':'43%';$('person').style.opacity=model.state==='pending'?'1':'.55';
 $('scheduled').textContent='الطلبات المجدولة: '+([...schedule].join('، ')||'لا يوجد')+' ثانية. الطلب اليدوي يُضاف عند رد الفعل القادم.';
 $('trace').innerHTML=model.history.slice(-12).reverse().map(x=>`<tr class="${x.output?'event':''}"><td>${Number(x.t.toFixed(3))}</td><td>${x.state}</td><td>${Number(x.count.toFixed(3))}</td><td>${x.input?'●':'—'}</td><td>${x.output||'—'}</td></tr>`).join('');
 draw();}
function draw(){const canvas=$('chart'),dpr=devicePixelRatio||1,w=canvas.clientWidth;canvas.width=w*dpr;canvas.height=230*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const maximum=Math.max(60,...model.history.slice(-181).map(row=>row.count));const left=75,right=w-15,start=Math.max(0,model.t-180),end=Math.max(130,model.t),X=t=>left+(t-start)/(end-start)*(right-left);ctx.font='11px Segoe UI';ctx.textAlign='right';const lanes=[['count',80],['pedestrian',112],['sigG',143],['sigY',174],['sigR',205]];lanes.forEach(([label,y])=>{ctx.fillStyle='#93adc4';ctx.fillText(label,left-10,y);ctx.strokeStyle='#263b50';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();});for(let t=Math.ceil(start/20)*20;t<=end;t+=20){ctx.fillStyle='#7892aa';ctx.fillText(t+'s',X(t)+6,225);}let history=model.history.filter(x=>x.t>=start);ctx.strokeStyle='#65aaff';ctx.lineWidth=2;ctx.beginPath();history.forEach((r,i)=>{const x=X(r.t),y=80-r.count/maximum*58;if(i){if(model.profile.timeMode!=='continuous')ctx.lineTo(x,80-history[i-1].count/maximum*58);ctx.lineTo(x,y);}else ctx.moveTo(x,y);});ctx.stroke();for(const r of history){for(const [cond,y,color] of [[r.input,112,'#ffb65f'],[r.output==='sigG',143,'#4ee0b2'],[r.output==='sigY',174,'#ffd366'],[r.output==='sigR',205,'#ff7282']])if(cond){ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(X(r.t),y);ctx.lineTo(X(r.t),y-17);ctx.lineTo(X(r.t)+3,y-17);ctx.lineTo(X(r.t)+3,y);ctx.stroke();}}}
function apply(){const text=$('schedule').value.trim();const values=text?text.split(/[,،\s]+/).map(Number):[];if(values.some(x=>!Number.isSafeInteger(x)||x<1)){alert('اكتب أوقاتًا صحيحة موجبة، مثل 100, 150');return;}schedule=new Set(values);reset();}
$('play').onclick=play;$('step').onclick=()=>{pause();tick();};$('reset').onclick=reset;$('ped').onclick=()=>submitPedestrian();$('speed').onchange=()=>{if(running){pause();play();}};$('mode').onchange=reset;$('apply').onclick=apply;$('jump').onclick=()=>{pause();for(let i=0;i<130;i++){model.profile.timeMode==='continuous'?model.advance(1,[...schedule].filter(t=>t>model.t&&t<=model.t+1).concat(manual?[model.t]:[])):model.step(manual||schedule.has(model.t+1));manual=false;}render();};
document.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{const v={100:'100',none:'',late:'150',repeat:'20, 80, 100, 110, 123, 210'}[b.dataset.scenario];$('schedule').value=v;apply();});
$('export').onclick=()=>{const rows=[['time','state','count','pedestrian','output','rule'],...model.history.map(r=>[r.t,r.state,r.count,r.input,r.output,r.rule])];const blob=new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='traffic-trace.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();submitPedestrian();}});window.addEventListener('resize',draw);render();
