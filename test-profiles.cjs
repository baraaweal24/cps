const assert = require('node:assert/strict');
global.window = global;
require('./profiles.js');
require('./engine.js');
const calculateWaiting = require('./waiting.js');

for (const [id, profile] of Object.entries(trafficProfiles)) {
  if (!profile.expected) continue;
  const waits = profile.arrivals.map(time => calculateWaiting(time, 'absolute', id, profile.arrivals).wait);
  assert.deepEqual(waits, profile.expected, `${id}: sequential PDF answers`);
  const machine = new TrafficFSM('timing', id);
  const inputs = new Set(profile.arrivals);
  const last = Math.max(...profile.arrivals) + profile.red + profile.green + profile.yellow;
  while (machine.t < last) machine.step(inputs.has(machine.t + 1));
  let greenAt, yellowAt;
  for (const row of machine.history) {
    if (row.output === 'sigG') greenAt = row.t;
    if (row.output === 'sigY') { assert(row.t - greenAt >= profile.green); yellowAt = row.t; }
    if (row.output === 'sigR') assert.equal(row.t - yellowAt, profile.yellow);
  }
}
assert.equal(calculateWaiting(140, 'absolute', 'A', trafficProfiles.A.arrivals).wait, 32);
assert.equal(calculateWaiting(140, 'absolute', 'A').wait, 6);
assert.equal(calculateWaiting(30, 'absolute', 'hybrid').wait, 0);
const b = new TrafficFSM('timing', 'B');
while (b.t < 235) b.step(trafficProfiles.B.arrivals.includes(b.t + 1));
assert.equal(b.history[234].count, 100, 'Hybrid green clock continues beyond minimum');
console.log('PASS: all 25 PDF waiting-time answers, sequential vs independent, phase timing and hybrid clock.');
