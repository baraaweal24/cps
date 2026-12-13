/* Predict from the current state, then track the request against actual transitions. */
(() => {
  const panel = document.createElement('section');
  panel.className = 'live-requests';
  panel.innerHTML = '<div id="latestWait" role="status" aria-live="polite">اضغط طلب المشاة لمعرفة مدة انتظار الشخص من اللحظة الحالية.</div><details><summary>طلبات المشاة أثناء التشغيل <span id="requestCount">0</span></summary><div class="answers-table-wrap"><table><thead><tr><th>الطلب</th><th>وقت الطلب</th><th>الانتظار المتوقع</th><th>المتبقي</th><th>الحالة</th></tr></thead><tbody id="liveRequestRows"></tbody></table></div></details>';
  document.querySelector('.request').after(panel);
  let trackedModel = model;
  let requests = [];
  const number = value => Number(value.toFixed(3));
  function updateRequests() {
    if (trackedModel !== model) {
      trackedModel = model;
      requests = [];
    }
    for (const request of requests) {
      if (request.status !== 'waiting') continue;
      if (request.revision !== model.revision) {
        if (model.state === 'red') {
          request.status = 'served';
          request.servedAt = model.t;
        } else request.status = 'changed';
        continue;
      }
      for (let index = request.cursor; index < model.history.length; index++) {
        const row = model.history[index];
        if (row.output === 'sigR' && row.t >= request.arrival) {
          request.status = 'served';
          request.servedAt = row.t;
          break;
        }
      }
      request.cursor = model.history.length;
    }
    const latest = requests.at(-1);
    let message = 'اضغط طلب المشاة لمعرفة مدة انتظار الشخص من اللحظة الحالية.';
    if (latest) {
      const header = `طلب الشخص ${latest.id} عند ${number(latest.arrival)}s`;
      if (latest.status === 'served') message = `${header} · بدأ العبور عند ${number(latest.servedAt)}s · الانتظار الفعلي ${number(latest.servedAt - latest.arrival)} ثانية.`;
      else if (latest.status === 'changed') message = `${header} · تغيّرت الحالة يدويًا. أرسل طلبًا جديدًا لحساب الانتظار من الحالة الجديدة.`;
      else if (!Number.isFinite(latest.wait)) message = `${header} · لا يوجد موعد عبور تلقائي بهذه الشروط والمعدلات. راجع الشرط أو غيّر الحالة يدويًا.`;
      else message = `${header} · مدة انتظاره ${number(latest.wait)} ثانية · العبور المتوقع عند ${number(latest.expectedAt)}s · متبقي ${number(Math.max(0, latest.expectedAt - model.t))} ثانية.`;
    }
    if ($('latestWait').textContent !== message) $('latestWait').textContent = message;
    $('requestCount').textContent = requests.length;
    $('liveRequestRows').innerHTML = requests.slice(-30).reverse().map(request => {
      const status = request.status === 'served' ? `بدأ العبور · انتظر ${number(request.servedAt - request.arrival)}s` : request.status === 'changed' ? 'تغيير يدوي' : Number.isFinite(request.wait) ? 'ينتظر' : 'الشرط لا يتحقق';
      const remaining = request.status === 'served' ? '0s' : request.status === 'changed' || !Number.isFinite(request.wait) ? '—' : number(Math.max(0, request.expectedAt - model.t)) + 's';
      return `<tr><td>${request.id}</td><td>${number(request.arrival)}s</td><td>${Number.isFinite(request.wait) ? number(request.wait) + 's' : '—'}</td><td>${remaining}</td><td>${status}</td></tr>`;
    }).join('');
  }
  submitPedestrian = function () {
    if (manual) return;
    updateRequests();
    const wait = model.predictPedestrianWait();
    requests.push({
      id: requests.length + 1, arrival: model.t, wait, expectedAt: model.t + wait,
      revision: model.revision, cursor: model.history.length,
      status: model.state === 'red' ? 'served' : 'waiting', servedAt: model.state === 'red' ? model.t : null,
    });
    if (model.state === 'red') {
      model.beginCrossing();
      Object.assign(model.history.at(-1), { input: true, walkStart: model.walkStart, walkDuration: model.walkDuration });
    } else if (model.profile.timeMode === 'continuous') model.advance(0, [model.t]);
    else manual = true;
    render();
  };
  const previousRender = render;
  render = function () { previousRender(); updateRequests(); };
  updateRequests();
})();
