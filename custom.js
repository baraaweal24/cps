(() => {
  const states = [['red', 'أحمر'], ['green', 'أخضر'], ['pending', 'انتظار'], ['yellow', 'أصفر']];
  const comparisons = { gte: '≥ أكبر من أو يساوي', gt: '> أكبر من', lte: '≤ أصغر من أو يساوي', lt: '< أصغر من', eq: '= يساوي' };
  const symbols = { gte: '≥', gt: '>', lte: '≤', lt: '<', eq: '=' };
  const limits = { red: 60, green: 60, pending: 60, yellow: 5 };
  const builder = document.createElement('section');
  builder.className = 'panel custom-builder';
  builder.dataset.view = 'simulation';
  builder.innerHTML = `<div class="section-title"><h1 tabindex="-1">إعداد المحاكاة</h1></div>
    <div id="builderSteps">
      <ol class="builder-progress" aria-label="خطوات إعداد المسألة"><li>١. المدخلات</li><li>٢. معاينة السؤال</li><li>٣. المحاكاة</li></ol>
      <form id="customForm"><label class="time-mode-field">نوع الزمن<select name="timeMode"><option value="discrete">متقطع · خطوة كل ثانية</option><option value="continuous">هجين بزمن مستمر · ẋ = dx/dt</option></select></label><p id="timeModeHelp"></p>
        <div class="builder-grid">${states.map(([id, name]) => `<fieldset class="edit-${id}"><legend>${name}</legend><label>نوع المقارنة<select name="${id}Operator">${Object.entries(comparisons).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label><label>حد الانتقال x<input required name="${id}" type="number" min="0" max="600" step="0.01" value="${limits[id]}"></label><label>معدل العداد ẋ<input required name="${id}Rate" type="number" min="0" max="20" step="0.01" value="1"></label></fieldset>`).join('')}</div>
        <div class="builder-inputs"><label>حالة البداية<select name="initialState">${states.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label><label>قيمة x عند البداية<input required name="initialCount" type="number" min="0" max="600" step="0.01" value="0"></label><label>وصول المشاة بالثواني<input name="arrivals" dir="ltr" value="30, 90, 120, 140, 260" placeholder="30, 90, 120"></label></div>
        <p>المعدل صفر يثبت x. طلب المشاة المبكر يدخل حالة الانتظار مع الاحتفاظ بقيمة x.</p>
        <p id="builderError" role="alert"></p><div class="experiment-actions"><button class="primary" type="submit">راجع الإعدادات ←</button><button type="reset">استرجع القيم الافتراضية</button></div>
      </form>
      <div id="customPreview" hidden><h3>ملخص التجربة</h3><div id="customQuestion"></div><div class="experiment-actions"><button id="runCustom" class="primary">ابدأ المحاكاة</button><button id="editCustom">عدّل المدخلات</button></div></div>
    </div>`;
  document.querySelector('.toolbar').before(builder);
  const form = $('customForm');
  const steps = $('builderSteps');
  const preview = $('customPreview');
  let draft;
  function timeHelp(){
    $('timeModeHelp').textContent=form.elements.timeMode.value==='continuous'?'x يتغير باستمرار بمعدل ẋ. الانتقالات عند تحقق الشرط، وقد تحدث عند أجزاء من الثانية. للشروط الصارمة > نستخدم هامشًا عدديًا صغيرًا بعد الحد.':'x يزيد مرة كل ثانية بمقدار ẋ. شرط المساواة يحتاج الوصول للقيمة في إحدى الخطوات.';
  }
  form.elements.timeMode.onchange=timeHelp;
  timeHelp();
  function goToStep(number) {
    form.hidden = number !== 1;
    preview.hidden = number === 1;
    builder.querySelectorAll('.builder-progress li').forEach((item, index) => {
      item.classList.toggle('current', index + 1 === number);
      if (index + 1 === number) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }
  const editSettings = document.createElement('button');
  editSettings.type = 'button';
  editSettings.textContent = 'عدّل المدخلات';
  document.querySelector('.toolbar').prepend(editSettings);
  editSettings.onclick = () => {
    tab('simulation');
    pause();
    document.documentElement.classList.add('setup-mode');
    goToStep(1);
    window.scrollTo(0, 0);
    form.elements.red.focus({ preventScroll: true });
  };
  form.onreset = () => { $('builderError').textContent = ''; setTimeout(timeHelp,0); };
  $('editCustom').onclick = () => goToStep(1);
  form.onsubmit = event => {
    event.preventDefault();
    const values = new FormData(form);
    const text = values.get('arrivals').replace(/[٠-٩۰-۹]/g, digit => digit.charCodeAt(0) & 15).trim();
    const entries = text ? text.split(/[,،\s]+/) : [];
    if (entries.length > 50 || entries.some(value => !/^\d+$/.test(value) || +value < 1 || +value > 10000)) {
      $('builderError').textContent = 'أدخل حتى 50 وقت وصول. كل وقت عدد صحيح من 1 إلى 10000 ثانية.';
      return;
    }
    const rates = Object.fromEntries(states.map(([id]) => [id, Number(values.get(`${id}Rate`))]));
    if (Object.values(rates).some(rate => rate > 0 && rate < 0.1)) {
      $('builderError').textContent = 'معدل ẋ يكون صفر أو من 0.1 إلى 20.';
      return;
    }
    $('builderError').textContent = '';
    draft = {
      name: 'إعدادات التجربة', continuous: true, timeMode: values.get('timeMode'),
      ...Object.fromEntries(states.map(([id]) => [id, Number(values.get(id))])),
      operators: Object.fromEntries(states.map(([id]) => [id, values.get(`${id}Operator`)])),
      rates, initialState: values.get('initialState'), initialCount: Number(values.get('initialCount')),
      arrivals: [...new Set(entries.map(Number))].sort((a, b) => a - b),
    };
    const stateName = states.find(([id]) => id === draft.initialState)[1];
    $('customQuestion').innerHTML = `<p>الزمن <b>${draft.timeMode==='continuous'?'مستمر':'متقطع'}</b>. تبدأ الإشارة في حالة <b>${stateName}</b> عند <b dir="ltr">x = ${draft.initialCount}</b>. ${draft.arrivals.length ? 'احسب وقت الانتظار لكل طلب وصول.' : 'تابع حالة الإشارة بدون طلبات مجدولة.'}</p><div class="custom-values">${states.map(([id, name]) => `<div><b>${name}</b><span dir="ltr">x ${symbols[draft.operators[id]]} ${draft[id]} · ẋ = ${rates[id]}</span></div>`).join('')}</div><p>أوقات الوصول <b dir="ltr">${draft.arrivals.join(' · ') || '—'}</b></p>`;
    goToStep(2);
    $('runCustom').focus();
  };

  const controls = document.createElement('div');
  controls.className = 'custom-live';
  controls.hidden = true;
  controls.innerHTML = `<b>تغيير الحالة مباشرة</b>${states.map(([id, name]) => `<button type="button" class="edit-${id}" data-force="${id}" title="انتقل لهذه الحالة وصفّر x">${name}</button>`).join('')}<span id="customClock" dir="ltr"></span>`;
  document.querySelector('.scene-panel .section-title').after(controls);
  controls.querySelectorAll('[data-force]').forEach(button => button.onclick = () => {
    model.forceState(button.dataset.force);
    manual = false;
    render();
  });
  const results = document.createElement('section');
  results.className = 'panel custom-results';
  results.hidden = true;
  document.querySelector('#waitCalculator').after(results);

  function refreshResults(arrivals) {
    const rows = arrivals.map(arrival => {
      const answer = calculateWaiting(arrival, 'absolute', 'custom', arrivals);
      return `<tr><td>${arrival}s</td><td>${answer.accepted ? `${Number(answer.wait.toFixed(3))}s` : '—'}</td><td>${answer.accepted ? `${Number(answer.red.toFixed(3))}s` : 'لا يوجد عبور تلقائي'}</td></tr>`;
    }).join('');
    results.innerHTML = `<h2>نتيجة المسألة</h2><p>الحساب مبني على المدخلات المجدولة.</p>${rows ? `<div class="answers-table-wrap"><table><thead><tr><th>الوصول</th><th>الانتظار</th><th>بداية العبور</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p>مفيش طلبات مجدولة. جرّب زر المشاة أثناء التشغيل.</p>'}`;
    results.dataset.ready = 'true';
  }
  const baseApply = apply;
  apply = function () {
    const applied = baseApply();
    if (applied && activeProfileId === 'custom') {
      refreshResults([...schedule]);
      compute();
    }
    return applied;
  };
  $('apply').onclick = apply;

  $('runCustom').onclick = async () => {
    trafficProfiles.custom = draft;
    activeProfileId = 'custom';
    $('timeBasis').value = 'absolute';
    $('mode').value = 'timing';
    $('schedule').value = draft.arrivals.join(', ');
    $('calcContext').value = 'sequence';
    $('arrivalInput').value = draft.arrivals[0] ?? 100;
    const shortcuts = document.querySelector('.quick-values');
    shortcuts.replaceChildren();
    for (const time of draft.arrivals.slice(0, 8)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${time} s`;
      button.onclick = () => {
        $('timeBasis').value = 'absolute';
        $('arrivalInput').value = time;
        compute();
      };
      shortcuts.append(button);
    }
    schedule = new Set(draft.arrivals);
    reset();
    refreshModelAnswers();
    updateCalcHelp();
    compute();
    refreshResults(draft.arrivals);
    goToStep(3);
    document.documentElement.classList.remove('setup-mode');
    tab('simulation');
    refreshExperimentCards();
    document.querySelector('.toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
    const currentModel = model;
    await loadTrafficScene();
    if (model === currentModel && !running && !document.documentElement.classList.contains('setup-mode')) play();
  };

  const baseRender = render;
  render = function () {
    baseRender();
    const custom = activeProfileId === 'custom';
    controls.hidden = !custom || currentTab !== 'simulation';
    results.hidden = !custom || currentTab !== 'calculator' || !results.dataset.ready;
    $('timeBasis').options[1].disabled = activeProfileId === 'custom';
    if (activeProfileId !== 'custom') return;
    const rate = model.rate();
    const limit = model.limit();
    const remaining = model.timeToGuard();
    $('customClock').textContent = `x = ${Number(model.count.toFixed(3))}   ·   ẋ = ${rate}`;
    controls.querySelectorAll('[data-force]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.force === model.state)));
    $('count').textContent = String(Number(model.count.toFixed(3)));
    $('remaining').textContent = model.state === 'green' && model.guard('green',model.count) ? 'بانتظار طلب' : !Number.isFinite(remaining) ? 'الشرط لن يتحقق تلقائيًا' : `${Number(remaining.toFixed(3))} s`;
    $('stateElapsed').textContent = `${Number(model.count.toFixed(3))} / ${limit}`;
    $('stateProgress').style.width = `${limit === 0 ? 100 : Math.min(100, model.count / limit * 100)}%`;
    const rules = { red: 'يتحوّل إلى الأخضر عند تحقق الحد.', green: 'ينتظر طلب المشاة. الطلب المبكر يدخل Pending.', pending: 'الطلب محفوظ. يتحوّل إلى الأصفر عند تحقق حد Pending.', yellow: 'يتحوّل إلى الأحمر عند تحقق الحد.' };
    $('stateDescription').textContent = rules[model.state];
    document.querySelector('.state-panel>.note').textContent = model.profile.timeMode==='continuous'?`نظام هجين · dx/dt = ${rate}`:`كل ثانية يتغير x بمقدار ${rate}.`;
    $('checks').textContent = `الحالة الحالية ${model.state} · x = ${model.count} · ẋ = ${rate}`;
  };
  const baseTab = tab;
  tab = function (name) { baseTab(name); render(); };
  goToStep(1);
})();
