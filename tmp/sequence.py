from pathlib import Path
p=Path('models-ui.js'); s=p.read_text(encoding='utf8')
s=s[s.index('const contextLabel'):]
a=s.index('const modelAnswers'); b=s.index("document.getElementById('fsm').remove()",a)
s=s[:a]+'''function refreshModelAnswers() {
  const { red, green, pending = green, yellow } = trafficProfiles[activeProfileId];
  document.querySelector('header>.badge').textContent = 'إعدادات التجربة';
  document.querySelector('.calc-badge').textContent = `حدود x · أحمر ${red} · أخضر ${green} · Pending ${pending} · أصفر ${yellow}`;
  updateDiagram();
}

'''+s[b:]
a=s.index('const tabBeforeProfiles'); b=s.index('render = function',a);s=s[:a]+s[b:]
p.write_text(s,encoding='utf8')
p=Path('crossing.js');s=p.read_text(encoding='utf8');a=s.index('const experiments=');s=s[:a]+'''const area = document.querySelector('.scenarios');
const expected = document.createElement('p');
expected.className = 'expected-result';
area.after(expected);
let pickedArrivals = [];
function refreshExperimentCards() {
  const setup = trafficProfiles[activeProfileId];
  const greenAt = setup.initialState === 'green' ? 0 : setup.initialState === 'red' && model.rate('red') > 0
    ? Math.max(1, Math.ceil((setup.red - setup.initialCount) / model.rate('red'))) : null;
  const greenStartCount = setup.initialState === 'green' ? setup.initialCount : 0;
  const greenTime = model.rate('green') > 0 ? Math.ceil((setup.green - greenStartCount) / model.rate('green')) : null;
  const cases = [
    { title: 'المدخلات اللي اخترتها', times: setup.arrivals },
    { title: 'بدون طلبات', times: [] },
  ];
  if (setup.initialState === 'red' && (greenAt === null || greenAt > 1)) cases.push({ title: 'وصول أثناء الأحمر', times: [greenAt === null ? 1 : Math.max(1, Math.floor(greenAt / 2))] });
  if (greenAt !== null && greenStartCount + model.rate('green') < setup.green) cases.push({ title: 'طلب قبل حد الأخضر', times: [greenAt + 1] });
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
''';p.write_text(s,encoding='utf8')
p=Path('index.html');s=p.read_text(encoding='utf8').replace('<html lang="ar"','<html class="setup-mode" lang="ar"').replace('<body>', '<link rel="stylesheet" href="opening.css"><body><div id="opening" class="opening" dir="ltr" role="status"><div class="opening-grid"></div><div class="opening-title"><span class="opening-signal"><i></i><i></i><i></i></span><strong>CPS <b>Simulation</b></strong><i class="opening-line"></i></div></div><script src="opening.js"></script>')
a=s.index('<footer>');b=s.index('</footer>',a)+len('</footer>');s=s[:a]+s[b:]
s=s.replace('<script src="vendor/three.bundle.js?v=3"></script><script src="scene3d.js?v=8"></script>','').replace('models-ui.js?v=3','models-ui.js?v=4').replace('crossing.js?v=5','crossing.js?v=6').replace('custom.js?v=1','custom.js?v=2')
p.write_text(s,encoding='utf8')
