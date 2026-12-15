(function(root){
  const defaults = {limit:1, oneRate:1, idleRate:0, initial:0, reset:0, start:'idle', end:6, tie:'single'};
  function simulateMouse(config, clicks) {
    const times=[...clicks].sort((a,b)=>a-b);
    const events=[], segments=[];
    let t=0, x=config.initial, mode=config.start, cursor=0;
    const epsilon=1e-9;
    while (t<=config.end) {
      const rate=mode==='one'?config.oneRate:config.idleRate;
      const timeout=mode==='idle'?Infinity:x>=config.limit-epsilon?t:rate>0?t+(config.limit-x)/rate:Infinity;
      const click=times[cursor]??Infinity;
      const next=Math.min(config.end,timeout,click);
      if(next>t)segments.push({start:t,end:next,x,rate,mode});
      x+=(next-t)*rate;
      t=next;
      const hasClick=Math.abs(click-t)<=epsilon;
      const expired=Math.abs(timeout-t)<=epsilon;
      if(!hasClick&&!expired)break;
      const before=mode, old=x;
      let output='', usedClick=false;
      if(expired&&(!hasClick||config.tie==='single')) {
        mode='idle';output='single';
      } else if(mode==='one') {
        mode='idle';output='double';usedClick=true;
      } else {
        mode='one';x=config.reset;usedClick=true;
      }
      if(usedClick)cursor++;
      events.push({t,x,old,mode,before,output,click:usedClick});
    }
    return {events,segments,sample(t){
      const event=events.findLast(row=>row.t===t);
      if(event)return event;
      const segment=segments.find(row=>t>=row.start&&t<=row.end);
      return segment?{mode:segment.mode,x:segment.x+(t-segment.start)*segment.rate}:{mode:config.start,x:config.initial};
    }};
  }
  root.MouseDetector={defaults,simulateMouse};
  if(typeof module!=='undefined')module.exports=root.MouseDetector;
})(typeof window==='undefined'?globalThis:window);
