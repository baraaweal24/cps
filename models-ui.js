const contextLabel = document.createElement('label');
contextLabel.htmlFor = 'calcContext';
contextLabel.innerHTML = `نوع السؤال<select id="calcContext"><option value="single">وصول مستقل · بداية جديدة</option><option value="sequence">وصول ضمن التجربة المحددة</option></select>`;
document.getElementById('waitForm').insertBefore(contextLabel, document.querySelector('#waitForm button'));
document.getElementById('calcContext').onchange = () => {
  updateCalcHelp();
  compute();
};
function updateCalcHelp() {
  const sequential = document.getElementById('calcContext').value === 'sequence';
  document.getElementById('calcHelp').textContent = sequential
    ? 'الحساب يشمل طلبات الوصول المجدولة. الطلبات السابقة تؤثر في لون الإشارة ومدة انتظار القادم.'
    : 'الحساب يبدأ من الحالة الابتدائية بطلب واحد، وبإعدادات النموذج المحدد.';
}

function refreshModelAnswers() {
  const { red, green, pending = green, yellow } = trafficProfiles[activeProfileId];
  document.querySelector('header>.badge').textContent = 'إعدادات التجربة';
  document.querySelector('.calc-badge').textContent = `حدود x · أحمر ${red} · أخضر ${green} · Pending ${pending} · أصفر ${yellow}`;
  updateDiagram();
}

document.getElementById('fsm').remove();
const diagramPanel = document.createElement('section');
diagramPanel.className = 'panel diagram-panel';
diagramPanel.dataset.view = 'simulation';
document.getElementById('waitCalculator').before(diagramPanel);
function updateDiagram() {
  const { red, green, yellow, pending = green, rates } = trafficProfiles[activeProfileId];
  const symbols = { gte: '≥', gt: '&gt;', lte: '≤', lt: '&lt;', eq: '=' };
  const op = state => symbols[trafficProfiles[activeProfileId].operators?.[state] ?? 'gte'];
  diagramPanel.innerHTML = `<div class="section-title"><h2>مخطط الحالات والانتقالات</h2><span>الحالة النشطة مضيئة</span></div>
    <div class="diagram-scroll"><svg id="fsm" viewBox="0 0 900 470" aria-label="مخطط حالات مقروء">
      <defs><marker id="flowArrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9" fill="#849db4"/></marker></defs>
      <g class="flow-path"><path d="M200 222 Q215 78 352 78"/><path d="M493 78 Q720 65 720 200"/><path d="M720 270 Q720 400 493 400"/><path d="M423 114 L423 364"/><path d="M352 400 Q135 400 135 270"/></g>
      <g class="flow-label"><text x="210" y="53">x ${op('red')} ${red} / sigG</text><text x="210" y="82">count := 0</text><text x="677" y="52">ped ∧ NOT (x ${op('green')} ${green})</text><text x="677" y="81">keep counting</text><text x="629" y="420">x ${op('pending')} ${pending} / sigY</text><text x="629" y="450">count := 0</text><text x="230" y="415">x ${op('yellow')} ${yellow} / sigR</text><text x="230" y="445">count := 0</text><rect x="302" y="208" width="243" height="70" rx="10"/><text x="423" y="234">ped ∧ x ${op('green')} ${green}</text><text x="423" y="261">sigY · count := 0</text></g>
      <g class="node node-red" data-state="red"><rect x="64" y="200" width="140" height="70" rx="18"/><text x="134" y="242">RED</text></g>
      <g class="node node-green" data-state="green"><rect x="352" y="44" width="141" height="70" rx="18"/><text x="423" y="86">GREEN</text></g>
      <g class="node node-pending" data-state="pending"><rect x="650" y="200" width="151" height="70" rx="18"/><text x="725" y="242">PENDING</text></g>
      <g class="node node-yellow" data-state="yellow"><rect x="352" y="365" width="141" height="70" rx="18"/><text x="423" y="407">YELLOW</text></g>
    </svg></div><div class="diagram-key"><span><i class="key-red"></i>الأحمر للسيارات · عبور فوري</span><span><i class="key-green"></i>الأخضر · انتظار طلب</span><span><i class="key-blue"></i>Pending · الطلب محفوظ والضوء أخضر</span><span><i class="key-yellow"></i>الأصفر · حد x = ${yellow}</span></div>${rates ? `<p dir="ltr">ẋ · RED ${rates.red} / GREEN ${rates.green} / PENDING ${rates.pending} / YELLOW ${rates.yellow}</p>` : ''}`;
}

const renderBeforeProfiles = render;
render = function () {
  renderBeforeProfiles();
  const { red, green, yellow, continuous } = model.profile;
  const limit = model.state === 'red' ? red : model.state === 'yellow' ? yellow : green;
  const literalOffset = model.mode === 'literal' ? 1 : 0;
  document.getElementById('count').textContent = model.count + ' s';
  document.getElementById('stateElapsed').textContent = `${model.count} / ${limit} s`;
  document.getElementById('stateProgress').style.width = Math.min(100, model.count / limit * 100) + '%';
  document.getElementById('remaining').textContent = model.state === 'green' && model.count >= green ? 'بانتظار طلب' : Math.max(0, limit - model.count + literalOffset) + ' s';
  const descriptions = {
    red: `السيارات متوقفة لمدة ${red} ثانية. يمكن للمشاة العبور أثناء الأحمر.`,
    green: `الأخضر يستمر ${green} ثانية على الأقل، ثم يستمر حتى وصول طلب.`,
    pending: `الطلب محفوظ. عند اكتمال ${green} ثانية من الأخضر يبدأ الأصفر.`,
    yellow: `تنبيه لمدة ${yellow} ثانية ثم الأحمر وبداية العبور.`,
  };
  document.getElementById('stateDescription').textContent = descriptions[model.state];
  document.querySelector('.state-panel>.note').textContent = continuous ? 'في النموذج الهجين ẋ = 1. يستمر العداد في الزيادة أثناء الأخضر حتى وصول الطلب.' : 'العداد يزيد مع كل ثانية، ويثبت في الأخضر عند الحد الأدنى.';
  const events = model.history.filter(row => row.output);
  let greenAt, yellowAt, safe = true;
  for (const row of events) {
    if (row.output === 'sigG') greenAt = row.t;
    if (row.output === 'sigY') { safe &&= row.t - greenAt >= green; yellowAt = row.t; }
    if (row.output === 'sigR') safe &&= row.t - yellowAt >= yellow;
  }
  document.getElementById('checks').innerHTML = `<div class="check">${safe ? '✓' : '✗'} الحد الأدنى للأخضر ${green}s</div><div class="check">✓ الأصفر ${yellow}s</div><div class="check">✓ الأحمر ${red}s</div><div class="check">✓ طلبات متتابعة في نفس التجربة</div>`;
};
refreshModelAnswers();
render();
