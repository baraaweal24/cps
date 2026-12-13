const assert=require('node:assert/strict');const FSM=require('./engine.js');
function run(mode,inputs,n){const f=new FSM(mode);for(let i=1;i<=n;i++)f.step(inputs.includes(i));return f;}
const f=run('timing',[100],130);assert.deepEqual(f.history.filter(r=>r.output).map(r=>[r.t,r.output]),[[60,'sigG'],[120,'sigY'],[125,'sigR']]);assert.equal(f.history[100].state,'pending');assert.equal(f.history[100].count,40);
const none=run('timing',[],400);assert.equal(none.state,'green');assert.equal(none.count,60);
const late=run('timing',[150],155);assert.equal(late.history[150].output,'sigY');assert.equal(late.history[155].output,'sigR');
const early=run('timing',[20],150);assert.equal(early.state,'green');
for(const time of [61,119,120,121]){const b=run('timing',[time],130);assert.equal(b.history.find(r=>r.output==='sigY').t,Math.max(120,time));}
assert.deepEqual(run('literal',[100],130).history.filter(r=>r.output).map(r=>[r.t,r.output]),[[61,'sigG'],[122,'sigY'],[128,'sigR']]);
let seed=13;for(const mode of ['timing','literal']){const m=new FSM(mode);let g=null,y=null;for(let i=0;i<10000;i++){seed=(seed*1664525+1013904223)>>>0;const r=m.step(seed%11===0);assert(r.count>=0&&r.count<=60);if(r.output==='sigG')g=r.t;if(r.output==='sigY'){assert(r.t-g>=60);y=r.t;}if(r.output==='sigR')assert(r.t-y>=5);if(r.state==='pending')assert.equal(r.output,'');}}
console.log('PASS: lecture trace, no request, late/ignored requests, boundary ticks, literal semantics, 20,000 invariant reactions.');
