const assert=require('node:assert/strict');
const {defaults,simulateMouse}=require('./mouse-engine.js');
const outputs=(config,clicks)=>simulateMouse(config,clicks).events.filter(row=>row.output).map(({t,output})=>[Number(t.toFixed(6)),output]);
assert.deepEqual(outputs(defaults,[1,1.6,4]),[[1.6,'double'],[5,'single']]);
assert.deepEqual(outputs(defaults,[1,2]),[[2,'single'],[3,'single']]);
assert.deepEqual(outputs({...defaults,tie:'double'},[1,2]),[[2,'double']]);
assert.deepEqual(outputs({...defaults,oneRate:0},[0,3,4]),[[3,'double']]);
assert.deepEqual(outputs({...defaults,start:'one',initial:.75},[]),[[.25,'single']]);
assert.deepEqual(outputs({...defaults,end:1},[0]),[[1,'single']]);
assert.deepEqual(outputs(defaults,[2,2,2]),[[2,'double'],[3,'single']]);
for(const limit of [.25,1,2.5,7])for(const oneRate of [.25,.5,1,4])for(const reset of [0,.1,.2]){
  const config={...defaults,limit,oneRate,reset,end:100};
  const timeout=1+(limit-reset)/oneRate;
  const early=(1+timeout)/2;
  assert.deepEqual(outputs(config,[1]),[[Number(timeout.toFixed(6)),'single']]);
  assert.deepEqual(outputs(config,[1,early]),[[Number(early.toFixed(6)),'double']]);
  assert.deepEqual(outputs({...config,tie:'double'},[1,timeout]),[[Number(timeout.toFixed(6)),'double']]);
}
console.log('PASS lecture, tie priorities, zero rate, reset, initial state, final-time output and 144 parameter checks.');
