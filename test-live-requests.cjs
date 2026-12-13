const assert = require('node:assert/strict');
const FSM = require('./engine.js');
for (const mode of ['timing', 'literal']) {
  for (const state of ['red', 'green', 'pending', 'yellow']) {
    for (let count = 0; count < 70; count++) {
      const machine = new FSM(mode);
      machine.t = 100; machine.state = state; machine.count = count;
      const wait = machine.predictPedestrianWait();
      if (state === 'red') { assert.equal(wait, 0); continue; }
      let served;
      for (let tick = 0; tick < 150; tick++) {
        const row = machine.step(tick === 0);
        if (row.output === 'sigR') { served = row.t; break; }
      }
      assert.equal(wait, served === undefined ? Infinity : served - 100);
    }
  }
}
for (const operator of ['gte', 'gt', 'lt', 'lte', 'eq']) {
  for (const rate of [0, 0.1, 0.3, 2]) {
    for (const state of ['green', 'pending', 'yellow']) {
      const machine = new FSM('timing', {
        timeMode: 'continuous', continuous: true, red: 7, green: 5, pending: 5, yellow: 3,
        rates: { green: rate, pending: rate, yellow: rate },
        operators: { green: operator, pending: operator, yellow: operator },
      });
      machine.t = 10; machine.state = state; machine.count = 1;
      const wait = machine.predictPedestrianWait();
      machine.advance(100, [10]);
      const served = machine.history.find(row => row.output === 'sigR');
      if (served) assert(Math.abs(wait - (served.t - 10)) < 1e-6);
      else assert.equal(wait, Infinity);
    }
  }
}
const shortRed = new FSM('timing', { red: 1, green: 2, yellow: 1, timeMode: 'continuous', rates: { red: 2 } });
shortRed.beginCrossing();
assert.equal(shortRed.walkDuration, 0.5);
console.log('PASS 560 discrete and 60 continuous predictions, all guards, zero rates, fractional crossing.');
