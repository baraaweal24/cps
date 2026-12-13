// Pedestrian animation is a visualization, separate from the lecture controller.
const person=$('person');
person.innerHTML='<svg viewBox="0 0 30 48" aria-hidden="true"><circle cx="15" cy="7" r="5" fill="#e8bb92"/><path d="M15 16 L15 30 M15 20 L5 27 M15 20 L24 25" stroke="#d6c0ef" stroke-width="5" stroke-linecap="round"/><path class="leg one" d="M15 30 L8 43"/><path class="leg two" d="M15 30 L23 43"/></svg>';
const pedStatus=document.createElement('div');pedStatus.className='ped-status';pedStatus.id='pedStatus';document.querySelector('.request').after(pedStatus);
const demo=document.createElement('button');demo.id='crossingDemo';demo.className='primary';demo.textContent='شاهد طلب المشاة والعبور';document.querySelector('.scene-panel .section-title').append(demo);
let walkStart=null,lastTick=-1,subTick=0,frameTime=0;
const renderWithUI=render;
render=function(){renderWithUI();
 if(manual&&model.state==='red'){
  model.beginCrossing();
  Object.assign(model.history.at(-1),{input:true,walkStart:model.walkStart,walkDuration:model.walkDuration});
  manual=false;
  $('ped').disabled=false;
 }
 if(lastTick!==model.t){lastTick=model.t;subTick=0;}
 walkStart=model.walkStart;
 const latest=model.history.findLast(r=>r.input);
 let text=model.state==='red'?'إشارة السيارات حمراء. العبور متاح الآن ومدة الانتظار صفر.':'المشاة ينتظرون على الرصيف. أرسل طلبًا أثناء الأخضر.';
 if(model.state==='pending')text='تم حفظ الطلب؛ المشاة ينتظرون اكتمال زمن الأخضر.';
 else if(model.state==='yellow')text='انتظار انتهاء الأصفر وتوقف السيارات قبل العبور.';
 else if(model.state==='red'&&walkStart!==null)text=model.t-walkStart<model.walkDuration?'المشاة يعبرون الآن على الممر.':'اكتمل العبور. الأحمر مستمر والعبور متاح.';
 else if(latest&&latest.t===model.t&&latest.before==='red'&&model.state==='green')text='انتهى الأحمر عند هذه الثانية. أرسل طلب العبور في الأخضر.';
 pedStatus.textContent=text;pedStatus.dataset.phase=model.state;
 $('person').style.opacity='1';
 $('ped').textContent=manual?'جاهز للثانية القادمة':model.state==='red'?'اعبر الآن':'اطلب العبور';
 $('ped').setAttribute('aria-label',model.state==='red'?'بدء العبور أثناء الأحمر':'طلب عبور المشاة');
 $('requestText').textContent=model.state==='red'?'السيارات متوقفة. ابدأ العبور مباشرة، وشغّل الزمن لمشاهدة الحركة.':model.state==='yellow'?'انتظر اكتمال الأصفر، ثم اعبر عند الأحمر.':model.state==='pending'?'الطلب محفوظ. العبور يبدأ عند الأحمر.':'طلبك يوقف السيارات بعد اكتمال الحد الأدنى للأخضر والأصفر.';
};
function walkFrame(now){const dt=Math.min(.05,(now-frameTime)/1000||0);frameTime=now;if(running)subTick=Math.min(.99,subTick+dt*Number($('speed').value));
 const progress=walkStart===null?0:Math.min(1,(model.t-walkStart+subTick)/model.walkDuration);
 if(document.body.classList.contains('scene-success')){person.dataset.progress=progress.toFixed(3);requestAnimationFrame(walkFrame);return;}
 const distance=document.querySelector('.road').offsetHeight+36;
 person.style.transform=`translateY(${-distance*progress}px)`;
 person.classList.toggle('walking',running&&progress>0&&progress<1);
 person.dataset.progress=progress.toFixed(3);
 requestAnimationFrame(walkFrame);
}
requestAnimationFrame(walkFrame);
const area = document.querySelector('.scenarios');
const expected = document.createElement('p');
expected.className = 'expected-result';
area.after(expected);
let pickedArrivals = [];
function refreshExperimentCards() {
  const setup = trafficProfiles[activeProfileId];
  const configured = new TrafficFSM('timing', setup);
  const redDelay = configured.timeToGuard('red', setup.initialCount ?? 0);
  const greenAt = setup.initialState === 'green' ? 0 : setup.initialState === 'red' && Number.isFinite(redDelay) ? redDelay : null;
  const greenStartCount = setup.initialState === 'green' ? setup.initialCount : 0;
  const delay = configured.timeToGuard('green', greenStartCount);
  const greenTime = Number.isFinite(delay) ? delay : null;
  const cases = [
    { title: 'المدخلات اللي اخترتها', times: setup.arrivals },
    { title: 'بدون طلبات', times: [] },
  ];
  if (setup.initialState === 'red' && (greenAt === null || greenAt > 1)) cases.push({ title: 'وصول أثناء الأحمر', times: [greenAt === null ? 1 : Math.max(1, Math.floor(greenAt / 2))] });
  if (greenAt !== null && !configured.guard('green', greenStartCount + configured.rate('green'))) cases.push({ title: 'طلب قبل حد الأخضر', times: [greenAt + 1] });
  const late = greenAt !== null && greenTime !== null ? greenAt + Math.max(1, greenTime) + 1 : null;
  if (late !== null && late <= 10000) cases.push({ title: 'طلب بعد حد الأخضر', times: [late] });
  area.replaceChildren();
  for (const { title, times } of cases) {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = `<b>${title}</b><small>${times.length ? times.join(' · ') + ' s' : 'بدون وصول مجدول'}</small>`;
    button.onclick = () => {
      pickedArrivals = [...times];
      area.querySelectorAll('button').forEach(item => item.classList.toggle('selected', item === button));
      expected.textContent = times.length ? times.map(t => {
        const result = calculateWaiting(t, 'absolute', activeProfileId, times);
        return `وصول ${t}s: ${result.accepted ? 'الانتظار ' + result.wait + 's' : 'في انتظار انتقال أو تدخل يدوي'}`;
      }).join(' · ') : 'شغّل التجربة لمراقبة سلوك الإشارة بدون أي طلبات مشاة.';
    };
    area.append(button);
  }
  area.firstElementChild.click();
}
function runArrivals(times) {
  $('schedule').value = times.join(', ');
  if (!apply()) return;
  compute();
  play();
  document.querySelector('.toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const experimentActions = document.createElement('div');
experimentActions.className = 'experiment-actions';
experimentActions.innerHTML = '<button type="button" class="primary" id="runExperiment">شغّل السيناريو المختار</button>';
expected.after(experimentActions);
$('runExperiment').onclick = () => runArrivals(pickedArrivals);
demo.textContent = 'أعد تشغيل التجربة';
demo.onclick = () => runArrivals([...schedule]);
render();
