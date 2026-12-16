(() => {
  const sections = [
    ['scenarios', 'التجارب'],
    ['states', 'الحالات'],
    ['calculator', 'حاسبة الانتظار'],
  ];
  const sidebar = document.querySelector('.sidebar');
  const sidebarBottom = document.querySelector('.sidebar-bottom');
  const mobileTabs = document.querySelector('.mobile-tabs');
  for (const [name, label] of sections) {
    for (const [parent, before] of [[sidebar, sidebarBottom], [mobileTabs, null]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = parent === sidebar ? 'nav' : '';
      button.dataset.tab = name;
      button.textContent = label;
      button.onclick = () => tab(name);
      parent.insertBefore(button, before);
    }
  }
  const settingsButton = document.createElement('button');
  settingsButton.type = 'button';
  settingsButton.className = 'nav';
  settingsButton.textContent = 'الإعدادات';
  settingsButton.onclick = () => document.querySelector('.toolbar button:first-child')?.click();
  sidebar.insertBefore(settingsButton, sidebarBottom);
  const mobileSettings = document.createElement('button');
  mobileSettings.type = 'button';
  mobileSettings.textContent = 'الإعدادات';
  mobileSettings.onclick = settingsButton.onclick;
  mobileTabs.append(mobileSettings);
  document.querySelector('.toolbar').dataset.view = 'simulation';
  document.querySelector('.lower').dataset.view = 'scenarios';
  document.querySelector('.diagram-panel').dataset.view = 'states';
  document.querySelector('.calculator').dataset.view = 'calculator';
  const customResults = document.querySelector('.custom-results');
  if (customResults) customResults.dataset.view = 'calculator';
  const calculatorLink = document.querySelector('.calculator-link');
  if (calculatorLink) calculatorLink.onclick = event => { event.preventDefault(); tab('calculator'); window.scrollTo(0, 0); };
  tab('simulation');

  const toolbar = document.querySelector('.toolbar');
  const request = document.querySelector('.scene-panel .request');
  const scene = document.getElementById('scene');
  if (scene && request) scene.after(request);
  const feedback = document.querySelector('.scene-panel .live-requests');
  const pedestrianStatus = document.getElementById('pedStatus');
  if (request && feedback) request.after(feedback);
  if (feedback && pedestrianStatus) feedback.after(pedestrianStatus);

  const brand = document.createElement('div');
  brand.className = 'atlas-brand';
  brand.innerHTML = '<strong>ستوديو أطلس</strong><span>STUDIO ATLAS</span><i aria-hidden="true"></i>';
  sidebar.prepend(brand);
  const atlasNav = document.createElement('nav');
  atlasNav.className = 'atlas-nav';
  atlasNav.setAttribute('aria-label', 'أقسام الموقع');
  sidebar.querySelectorAll(':scope > .nav').forEach(button => atlasNav.append(button));
  sidebar.append(atlasNav);
  const grid = document.querySelector('.simulation-grid');
  const intro = document.createElement('section');
  intro.className = 'atlas-intro';
  intro.innerHTML = '<small>01 / TRAFFIC SIGNAL</small><h2>محاكاة<br>إشارة المرور</h2><p class="atlas-english">TRAFFIC SIGNAL<br>SIMULATION</p><i aria-hidden="true"></i><p>تحكّم في الإشارة، جرّب طلبات عبور المشاة، وراقب انتقال الحالات لحظة بلحظة.</p><span>نموذج تفاعلي لدراسة التنسيق بين حالة الإشارة وطلبات العبور.</span>';
  grid.prepend(intro);
  const details = document.createElement('section');
  details.className = 'atlas-details';
  details.dataset.view = 'simulation';
  details.innerHTML = '<div class="atlas-details-title"><b>تفاصيل المحاكاة</b><small>SIMULATION DETAILS</small></div>';
  toolbar.after(details);
  if (request) toolbar.append(request);
  for (const item of [feedback, pedestrianStatus, document.querySelector('.scene-panel .metrics'), document.querySelector('.scene-panel>.note')]) {
    if (item) details.append(item);
  }
  const signal = document.createElement('div');
  signal.className = 'atlas-signal';
  signal.setAttribute('aria-hidden', 'true');
  signal.innerHTML = '<i></i><i></i><i></i>';
  document.querySelector('.state-summary')?.prepend(signal);

  const sceneTitle = document.querySelector('.scene-panel>.section-title');
  if (sceneTitle) {
    const actions = document.createElement('div');
    actions.className = 'atlas-scene-actions';
    sceneTitle.append(actions);
    const restart = document.getElementById('crossingDemo');
    if (restart) actions.append(restart);
    const viewButton = document.createElement('button');
    viewButton.type = 'button';
    viewButton.className = 'scene-view-toggle';
    actions.append(viewButton);
    const syncViewButton = () => {
      const active = document.body.classList.contains('scene-success');
      viewButton.textContent = active ? 'عرض 2D' : 'عرض 3D';
      viewButton.setAttribute('aria-pressed', String(active));
    };
    new MutationObserver(syncViewButton).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    syncViewButton();
    viewButton.onclick = async () => {
      const show3d = !document.body.classList.contains('scene-success');
      if (!document.querySelector('.scene3d')) await loadTrafficScene();
      const stage = document.querySelector('.scene3d');
      if (!stage) return;
      stage.hidden = !show3d;
      scene.hidden = show3d;
      document.body.classList.toggle('scene-success', show3d);
      syncViewButton();
    };
  }

  const panel = document.querySelector('.state-panel');
  const progress = panel?.querySelector('.progress-label');
  if (!progress) return;
  const flow = document.createElement('div');
  flow.className = 'reference-flow';
  flow.innerHTML = '<h3>تسلسل الحالات <small>STATE FLOW</small></h3><div class="reference-flow-steps" aria-label="تسلسل حالات الإشارة"><span data-flow="red"><i></i>RED</span><b>←</b><span data-flow="green"><i></i>GREEN</span><b>←</b><span data-flow="pending"><i></i>PENDING</span><b>←</b><span data-flow="yellow"><i></i>YELLOW</span></div>';
  progress.after(flow);
  const state = document.getElementById('stateBig');
  const stateArabic = document.createElement('span');
  stateArabic.className = 'reference-state-ar';
  state.before(stateArabic);
  const update = () => {
    const active = state.textContent.toLowerCase();
    stateArabic.textContent = {red:'أحمر',green:'أخضر',pending:'انتظار',yellow:'أصفر'}[active] || '';
    panel.dataset.currentState = active;
    flow.querySelectorAll('[data-flow]').forEach(item => item.classList.toggle('active', item.dataset.flow === active));
  };
  new MutationObserver(update).observe(state, { childList: true, characterData: true, subtree: true });
  update();

  if (!document.documentElement.classList.contains('setup-mode')) {
    loadTrafficScene();
  }
})();
