/* Configurable extended FSM. The pedestrian clock visualizes permitted passage. */
(function (root) {
  const defaultProfile = { red: 60, green: 60, yellow: 5, continuous: false };
  class TrafficFSM {
    constructor(mode = 'timing', profile = 'lecture') {
      this.mode = mode;
      this.profile = typeof profile === 'object' ? profile : root.trafficProfiles?.[profile] || defaultProfile;
      this.reset();
    }
    reset() {
      this.t = 0; this.state = this.profile.initialState ?? 'red'; this.count = this.profile.initialCount ?? 0;
      this.walkStart = null; this.walkDuration = 12; this.walkCycle = 0;
      this.history = [{ t: 0, state: this.state, count: this.count, input: false, output: '', rule: `initial: x := ${this.count}` }];
      this.revision = 0;
    }
    rate(state = this.state) {
      return this.profile.rates?.[state] ?? 1;
    }
    limit(state = this.state) {
      return state === 'pending' ? this.profile.pending ?? this.profile.green : this.profile[state];
    }
    operator(state = this.state) {
      return this.profile.operators?.[state] ?? 'gte';
    }
    guard(state, value) {
      const difference = value - this.limit(state);
      const epsilon = 1e-8;
      switch (this.operator(state)) {
        case 'gt': return difference > epsilon;
        case 'lt': return difference < -epsilon;
        case 'eq': return Math.abs(difference) <= epsilon;
        case 'lte': return difference <= epsilon;
        default: return difference >= -epsilon;
      }
    }
    timeToGuard(state = this.state, value = this.count) {
      const rate = this.rate(state);
      if (this.profile.timeMode === 'continuous') {
        if (this.guard(state, value)) return 0;
        if (rate === 0) return Infinity;
        const crossing = (this.limit(state) - value) / rate;
        if (crossing < 0) return Infinity;
        if (this.operator(state) === 'gt') return crossing + 2e-8 / rate;
        if (this.operator(state) === 'gte' || this.operator(state) === 'eq') return crossing;
        return Infinity;
      }
      const offset = this.mode === 'literal' ? 1 : 0;
      if (this.guard(state, value + (1 - offset) * rate)) return 1;
      if (rate === 0) return Infinity;
      const boundary = (this.limit(state) - value) / rate + offset;
      const candidates = [Math.floor(boundary), Math.ceil(boundary), Math.floor(boundary) + 1];
      return Math.min(...candidates.filter(t => t >= 1 && this.guard(state, value + (t - offset) * rate)));
    }
    forceState(state) {
      if (!['red', 'green', 'pending', 'yellow'].includes(state)) return;
      const before = this.state;
      const old = this.count;
      this.state = state;
      this.count = 0;
      this.revision++;
      if (state !== 'red') this.walkStart = null;
      if (state === 'red' && (before === 'pending' || before === 'yellow')) this.beginCrossing();
      const output = { red: 'sigR', green: 'sigG', pending: '', yellow: 'sigY' }[state];
      Object.assign(this.history.at(-1), { before, old, state, count: 0, output, rule: `manual → ${state} / x := 0`, walkStart: this.walkStart, walkDuration: this.walkDuration });
    }
    beginCrossing() {
      if (this.state !== 'red') return false;
      if (this.walkStart !== null && this.t < this.walkStart + this.walkDuration) return false;
      this.walkStart = this.t;
      const left = this.timeToGuard();
      this.walkDuration = Math.max(1e-7, Math.min(12, left));
      this.walkCycle++;
      return true;
    }
    predictPedestrianWait() {
      const probe = new TrafficFSM(this.mode, this.profile);
      probe.t = this.t;
      probe.state = this.state;
      probe.count = this.count;
      if (this.state === 'red') return 0;
      if (this.profile.timeMode === 'continuous') probe.advance(0, [probe.t]);
      else probe.step(true);
      let wait = probe.t - this.t;
      if (probe.state === 'red') return wait;
      if (probe.state === 'pending') {
        wait += probe.timeToGuard();
        wait += probe.timeToGuard('yellow', 0);
        return wait;
      }
      if (probe.state === 'yellow') return wait + probe.timeToGuard();
      return Infinity;
    }
    step(input = false) {
      if (this.profile.timeMode === 'continuous') return this.advance(1, input ? [this.t + 1] : []);
      const before = this.state, old = this.count;
      const { red, green, yellow, continuous } = this.profile;
      const rate = this.rate(before);
      const nextCount = Math.round((old + rate) * 1e8) / 1e8;
      const elapsed = this.mode === 'literal' ? old : nextCount;
      let output = '', rule = `default / x := x + ${rate}`;
      this.t++;
      const symbols = { gt: '>', lt: '<', eq: '=', gte: '≥', lte: '≤' };
      const condition = state => `x ${symbols[this.operator(state)]} ${this.limit(state)}`;
      if (before === 'red' && this.guard('red', elapsed)) {
        this.state = 'green'; output = 'sigG';
        rule = `${condition('red')} / sigG; x := 0`;
      } else if (before === 'green' && input && this.guard('green', elapsed)) {
        this.state = 'yellow'; output = 'sigY';
        rule = `pedestrian ∧ ${condition('green')} / sigY; x := 0`;
      } else if (before === 'green' && input) {
        this.state = 'pending';
        rule = `pedestrian ∧ NOT (${condition('green')}) / keep x`;
      } else if (before === 'pending' && this.guard('pending', elapsed)) {
        this.state = 'yellow'; output = 'sigY';
        rule = `${condition('pending')} / sigY; x := 0`;
      } else if (before === 'yellow' && this.guard('yellow', elapsed)) {
        this.state = 'red'; output = 'sigR';
        rule = `${condition('yellow')} / sigR; x := 0`;
      }
      this.count = output ? 0 : nextCount;
      if (!continuous && this.count > green && before === 'green') {
        this.count = green; rule = 'implicit default / count unchanged';
      }
      if (this.state === 'red' && (output === 'sigR' || input)) this.beginCrossing();
      const row = { t: this.t, state: this.state, count: this.count, input: Boolean(input), output, rule, before, old, walkStart: this.walkStart, walkDuration: this.walkDuration };
      this.history.push(row);
      return row;
    }
    advance(duration, arrivals = []) {
      if (!Number.isFinite(duration) || duration < 0) throw new Error('Invalid duration');
      const end = this.t + duration;
      const pulses = [...arrivals].filter(t => t >= this.t && t <= end).sort((a, b) => a - b);
      let pulseIndex = 0;
      this.lastEvents = [];
      const record = (before, old, input, output, rule) => {
        const row = { t: this.t, state: this.state, count: this.count, before, old, input, output, rule, walkStart: this.walkStart, walkDuration: this.walkDuration };
        this.history.push(row);
        if (input || output) this.lastEvents.push(row);
        return row;
      };
      let remaining = true;
      while (remaining) {
        const before = this.state;
        const old = this.count;
        const delay = before === 'green' ? Infinity : this.timeToGuard();
        const boundary = this.t + delay;
        const pulse = pulses[pulseIndex] ?? Infinity;
        const next = Math.min(end, boundary, pulse);
        this.count = Math.round((this.count + (next - this.t) * this.rate()) * 1e10) / 1e10;
        this.t = next;
        if (boundary <= end && boundary <= pulse) {
          record(before, old, false, '', 'continuous flow before transition');
          this.state = { red: 'green', pending: 'yellow', yellow: 'red' }[before];
          this.count = 0;
          if (this.state === 'red') this.beginCrossing();
          record(before, old, false, { green: 'sigG', yellow: 'sigY', red: 'sigR' }[this.state], 'guard / x := 0');
          continue;
        }
        if (pulse <= end) {
          pulseIndex++;
          let output = '';
          if (before === 'green') {
            this.state = this.guard('green', this.count) ? 'yellow' : 'pending';
            if (this.state === 'yellow') { this.count = 0; output = 'sigY'; }
          }
          if (this.state === 'red') this.beginCrossing();
          record(before, old, true, output, 'pedestrian / evaluate guard');
          continue;
        }
        record(before, old, false, '', `continuous flow / ẋ = ${this.rate()}`);
        remaining = false;
      }
      return this.history.at(-1);
    }
  }
  root.TrafficFSM = TrafficFSM;
  if (typeof module !== 'undefined') module.exports = TrafficFSM;
})(typeof window === 'undefined' ? globalThis : window);
