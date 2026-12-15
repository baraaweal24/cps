window.makeReviewScene = function (host, id) {
  const T=window.TrafficThree;
  if(!T) return null;
  let renderer;
  try {renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});} catch {return null;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  host.prepend(renderer.domElement);
  const world=new T.Scene();
  const camera=new T.PerspectiveCamera(31,1,.1,45);
  camera.position.set(7,5,9);
  const orbit=new T.OrbitControls(camera,renderer.domElement);
  orbit.target.set(0,.8,0);orbit.enablePan=false;orbit.minDistance=6;orbit.maxDistance=18;orbit.update();
  world.add(new T.HemisphereLight(0xc2e4ff,0x33405d,2));
  const key=new T.DirectionalLight(0xffd8ac,3);key.position.set(4,6,4);world.add(key);
  const geometry=new T.RoundedBoxGeometry(1,1,1,3,.12);
  function box(parent,color,size,position,emit=0){
    const material=new T.MeshStandardMaterial({color,roughness:.4,metalness:.18,emissive:color,emissiveIntensity:emit});
    const mesh=new T.Mesh(geometry,material);mesh.scale.set(...size);mesh.position.set(...position);parent.add(mesh);return mesh;
  }
  const rig=new T.Group();world.add(rig);
  box(rig,0x263e59,[6,.25,4],[0,-.15,0]);
  box(rig,0x51a8ad,[5.8,.04,3.8],[0,-.29,0],.25);
  let update;
  if(id==='thermostat') {
    box(rig,0x253d53,[5,1.4,.12],[0,.7,-1.5]);
    box(rig,0x3e5571,[.12,1.4,3],[-2.45,.7,0]);
    box(rig,0x111e32,[2.4,1.16,.55],[0,.6,-.38]);
    const fins=Array.from({length:8},(_,i)=>box(rig,0xea8c53,[.14,.84,.23],[-.93+i*.266,.65,-.02]));
    box(rig,0x293c55,[.47,1.83,.38],[1.65,.92,-.13]);
    const mercury=box(rig,0xffa35e,[.2,1,.09],[1.65,.55,.1],.65);
    for(let i=0;i<6;i++)box(rig,0xb1dbea,[.08,.025,.05],[1.8,.27+i*.24,.1]);
    const air=Array.from({length:20},(_,i)=>box(rig,0xc3e4ff,[.055,.055,.055],[(i%8-3.5)*.24,.9,0]));
    update=(sample,t,config)=>{
      const heat=sample.mode==='Heating', fill=Math.max(0,Math.min(1,(sample.s-config.low)/(config.high-config.low)));
      mercury.scale.y=Math.max(.05,fill*1.43);mercury.position.y=.16+mercury.scale.y/2;
      mercury.material.color.setHex(heat?0xff9f56:0x6ecbff);
      mercury.material.emissive.copy(mercury.material.color);
      fins.forEach(mesh=>{mesh.material.emissiveIntensity=heat?1.15:.05;mesh.material.color.setHex(heat?0xff8b47:0x7189a4);});
      air.forEach((mesh,i)=>{const drift=(t*.8+i*.139)%1;mesh.position.y=.98+drift*1.55;mesh.position.z=.3+Math.sin(drift*3+i)*.15;mesh.material.color.setHex(heat?0xffa674:0x73ccff);});
    };
  } else {
    box(rig,0x263f56,[4.8,1.6,1.9],[-.17,.94,0]);
    box(rig,0x92a6bc,[.36,.63,.75],[2.39,.94,0]);
    box(rig,0x0c1725,[4.34,1.22,.075],[-.17,.94,.976]);
    const cells=Array.from({length:16},(_,i)=>box(rig,0x557889,[.21,.92,.065],[-2.13+i*.258,.94,1.035]));
    const lamp=box(rig,0x65c2ff,[.24,.06,.2],[1.85,1.76,0],1);
    update=(sample,t,config)=>{
      const color=sample.mode==='Discharge'?0xffb15e:sample.mode==='Charge'?0x60caff:0x7af3a4;
      const empty=Math.min(0,config.low);
      const bars=(sample.s-empty)/(config.high-empty)*cells.length;
      cells.forEach((cell,i)=>{const fill=Math.max(0,Math.min(1,bars-i));cell.material.color.setHex(fill>0?color:0x293d50);cell.material.emissive.setHex(color);cell.material.emissiveIntensity=fill*.58;cell.scale.y=.24+.68*fill;});
      lamp.material.emissive.setHex(color);lamp.material.emissiveIntensity=sample.mode==='Charge'?.7+.45*Math.sin(t*8):.75;
    };
  }
  let current;
  function render(){renderer.render(world,camera);}
  const observer=new ResizeObserver(()=>{if(!host.clientWidth)return;renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();render();});
  observer.observe(host);orbit.addEventListener('change',render);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer.domElement.hidden=true;document.getElementById('fallback').hidden=false;});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{renderer.domElement.hidden=false;document.getElementById('fallback').hidden=true;if(current)render();});
  return (sample,time,config)=>{current=sample;update(sample,time,config);render();};
};
