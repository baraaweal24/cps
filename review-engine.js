(function (root) {
  const models = {
    thermostat: { end:16, initial:18, low:18, high:22, start:'Heating', rates:{Heating:1,Cooling:-.5}, reactsToA:{Cooling:true}, scenarios:[['بدون مدخلات',[]],['نبضات عند 6 و13',[6,13]]] },
    battery: { end:12, initial:4, low:1, high:4, start:'Discharge', rates:{Discharge:-.5,Charge:1,Full:0}, reactsToA:{Discharge:true,Full:true}, scenarios:[['بدون مدخلات',[]],['نبضات عند 2 و4 و9',[2,4,9]],['تزامن الشرطين عند 6',[6]]] },
  };
  const eps = 1e-9;
  function simulate(id, arrivals, priority = 'threshold', config = models[id]) {
    const model = config;
    const inputs = [...new Set(arrivals)].filter(time=>Number.isFinite(time)&&time>=0&&time<=model.end).sort((a,b)=>a-b);
    let mode=model.start, time=0, s=model.initial, cursor=0;
    const segments=[], events=[];
    while (time < model.end || inputs[cursor] === time) {
      const slope=model.rates[mode];
      if(events.length>=10000)throw new Error('عدد الانتقالات كبير جدًا. زوّد المسافة بين الحدين أو قلّل المدة أو المعدل.');
      const target = {Heating:model.high,Cooling:model.low,Discharge:model.low,Charge:model.high}[mode];
      const delta = (target-s)/slope;
      const guardAt = Math.abs(target-s)<eps ? time : delta>0&&Number.isFinite(delta) ? time+delta : Infinity;
      const inputAt=inputs[cursor] ?? Infinity;
      const next=Math.min(guardAt,inputAt,model.end);
      const hasGuard=Math.abs(next-guardAt)<eps;
      const hasInput=Math.abs(next-inputAt)<eps;
      const activeInput=hasInput&&model.reactsToA[mode];
      if (next>time) segments.push({start:time,end:next,s,slope,mode});
      s=hasGuard?target:s+slope*(next-time);
      time=next;
      if (!hasInput && !hasGuard) break;
      if (hasInput) cursor++;
      let output='', destination=mode, cause='نبضة a بلا انتقال';
      const tie=mode==='Discharge'&&hasGuard&&activeInput;
      if (mode==='Heating'&&hasGuard) {destination='Cooling';output='b';cause=`s = ${target}`;}
      if (mode==='Cooling'&&(hasGuard||activeInput)) {destination='Heating';cause=activeInput?'a':`s = ${target}`;}
      if (mode==='Discharge'&&(hasGuard||activeInput)) {
        destination='Charge';
        const low=hasGuard&&(!tie||priority==='threshold');
        output=low?'b':'';cause=low?`s = ${target}`:'a';
      }
      if (mode==='Charge'&&hasGuard) {destination='Full';output='c';cause=`s = ${target}`;}
      if (mode==='Full'&&activeInput) {destination='Discharge';cause='a';}
      events.push({time,s,from:mode,mode:destination,input:hasInput,output,cause,tie});
      mode=destination;
      if (time===model.end) break;
    }
    return {model,segments,events, sample(t) {
      const event=events.findLast(row=>Math.abs(row.time-t)<eps);
      if(event) return {s:event.s,mode:event.mode};
      const phase=segments.find(row=>t>=row.start&&t<=row.end) ?? segments.at(-1);
      return {s:phase.s+(t-phase.start)*phase.slope,mode:phase.mode};
    }};
  }
  root.ReviewModels={models,simulate};
  if(typeof module!=='undefined')module.exports=root.ReviewModels;
})(typeof window==='undefined'?globalThis:window);
