(function (root) {
  function calculateWaiting(value, basis = 'absolute', profileId = 'lecture', priorArrivals = []) {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 10000) throw new Error('أدخل عددًا صحيحًا من 1 إلى 10000.');
    const profile = root.trafficProfiles?.[profileId] || { red: 60, green: 60, yellow: 5 };
    const arrival = basis === 'green' ? profile.red + n : n;
    const inputs = new Set([...priorArrivals, arrival]);
    const machine = new root.TrafficFSM('timing', profileId);
    while (machine.t < arrival) {
      if (profile.timeMode === 'continuous') machine.advance(Math.min(1, arrival - machine.t), [...inputs].filter(t => t > machine.t && t <= Math.min(arrival, machine.t + 1)));
      else machine.step(inputs.has(machine.t + 1));
    }
    const at = machine.history.at(-1);
    if (at.state === 'red') return { arrival, accepted: true, immediate: true, state: 'red', count: at.count, red: arrival, toYellow: 0, wait: 0, profile };
    if (at.output === 'sigG') return { arrival, accepted: false, reason: 'الوصول عند بداية الأخضر يتزامن مع الانتقال من الأحمر. أرسل طلبًا جديدًا في الثانية التالية.', profile };
    let yellow = at.state === 'yellow' ? machine.history.findLast(row => row.output === 'sigY')?.t ?? 0 : null;
    const duration = state => { const delay = machine.timeToGuard(state, state === machine.state ? machine.count : 0); return Number.isFinite(delay) ? delay : 0; };
    const deadline = arrival + duration('pending') + duration('yellow') + 3;
    while (machine.t < deadline) {
      const row = machine.step(inputs.has(machine.t + 1));
      for (const event of machine.lastEvents ?? [row]) {
        if (event.output === 'sigY') yellow = event.t;
        if (event.output === 'sigR') return { arrival, accepted: true, state: at.state, count: at.count, yellow, red: event.t, toYellow: Math.max(0, yellow - arrival), yellowWait: event.t - Math.max(arrival, yellow), wait: event.t - arrival, profile };
      }
    }
    return { arrival, accepted: false, reason: 'لا يوجد موعد عبور تلقائي بهذه الإعدادات. راجع حد الانتقال وقيمة ẋ أو غيّر الحالة يدويًا.', profile };
  }
  root.calculateWaiting = calculateWaiting;
  if (typeof module !== 'undefined') module.exports = calculateWaiting;
})(typeof window === 'undefined' ? globalThis : window);
