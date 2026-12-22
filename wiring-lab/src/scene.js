import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {components,pins,findPin,types,boardLayout} from './data.js';
import {harnessCurve} from './routing.js';

export function createWorkbench(container,onSelect,onHover){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#eaf0f4');
 const camera=new THREE.PerspectiveCamera(38,1,.1,180);camera.position.set(0,28,.01);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#eaf0f4');container.append(renderer.domElement);
 renderer.domElement.setAttribute('aria-label','Interactive 3D hardware assembly. Drag to rotate, scroll to zoom. Use the component list and pin table for keyboard access.');
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.1;controls.target.set(0,.2,0);controls.maxPolarAngle=Math.PI*.48;controls.minDistance=6;controls.maxDistance=160;
 scene.add(new THREE.HemisphereLight(0xffffff,0x657880,2.4));const sun=new THREE.DirectionalLight(0xffffff,3.0);sun.position.set(-7,22,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:18,bottom:-18,near:.1,far:65});sun.shadow.bias=-.0007;scene.add(sun);scene.add(new THREE.AmbientLight(0xffffff,.3));
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(150,150),new THREE.MeshStandardMaterial({color:'#eaf0f4',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.42;floor.receiveShadow=true;scene.add(floor);const grid=new THREE.GridHelper(70,70,0xc7d3d9,0xdce4e9);grid.position.y=-.41;scene.add(grid);
 const hardwareRig=new THREE.Group();hardwareRig.rotation.y=-Math.PI/2;hardwareRig.scale.set(11.1/10.36,1,10.36/11.1);scene.add(hardwareRig);
 const roots=new Map(),targets=[],pinMeshes=new Map(),labels=[];let exploded=false,current=null,currentWires=[],wireGroup=new THREE.Group(),wireMeshes=new Map(),hover=null,showLabels=false,disposed=false,frame,moveMode=false,drag=null,onMoveDone=()=>{};
 scene.add(wireGroup);
 function mat(color,metalness=0,roughness=.55){return new THREE.MeshStandardMaterial({color,metalness,roughness});}
 const green=mat('#1a704d',.15,.6),pcbBlue=mat('#185c8e',.2),gold=mat('#d2ac50',.8,.26),silver=mat('#b6c2ca',.85,.25),black=mat('#20272d',.15),cream=mat('#f2f0e4',.05),white=mat('#d9e5df',0,.8);
 function mesh(g,geometry,material,pos,pick){const m=new THREE.Mesh(geometry,material);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;g.add(m);if(pick){m.userData.selection=pick;targets.push(m);}return m;}
 function box(g,w,h,d,pos,m,pick){return mesh(g,new THREE.BoxGeometry(w,h,d),m,pos,pick);}
 function cyl(g,r,h,pos,m,pick){return mesh(g,new THREE.CylinderGeometry(r,r,h,40),m,pos,pick);}
 function textTexture(text,fg='#e4f4e9',bg=null,size=48){const c=document.createElement('canvas');const cx=c.getContext('2d');cx.font=`600 ${size}px Segoe UI, sans-serif`;c.width=Math.ceil(cx.measureText(text).width+28);c.height=size+24;cx.font=`600 ${size}px Segoe UI, sans-serif`;if(bg){cx.fillStyle=bg;cx.fillRect(0,0,c.width,c.height);}cx.fillStyle=fg;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(text,c.width/2,c.height/2);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;return {tx,aspect:c.width/c.height};}
 function flatText(g,t,pos,w=2,fg='#d8f2e4'){const {tx,aspect}=textTexture(t,fg);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/aspect),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.rotation.set(-Math.PI/2,0,Math.PI/2);m.position.set(...pos);g.add(m);return m;}
 function silk(g,t,x,y,w=1){return flatText(g,t,[(y/750-.5)*10.36,.115,(.5-x/694)*11.1],w,'#eff9eb');}
 function billboard(g,t,pos,width=2,fg='#294151',bg='#ffffff'){const {tx,aspect}=textTexture(t,fg,bg,38);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}));s.position.set(...pos);s.scale.set(width,width/aspect,1);g.add(s);return s;}
 function screw(g,x,z){cyl(g,.12,.08,[x,.19,z],silver);box(g,.13,.012,.025,[x,.235,z],black);}
 function chip(g,w,d,pos,pick){box(g,w,.27,d,pos,black,pick);for(let i=0;i<8;i++)for(const s of [-1,1])box(g,.12,.12,.14,[pos[0]-w*.43+i*w*.123,pos[1]-.09,pos[2]+s*(d/2+.04)],silver,pick);}
 function header(g,n,pos,along='x',pick,pitch=.25){for(let i=0;i<n;i++){const x=pos[0]+(along==='x'?i*pitch:0),z=pos[2]+(along==='z'?i*pitch:0);box(g,Math.min(.23,pitch*.92),.16,.23,[x,pos[1],z],black,pick);box(g,.065,.32,.065,[x,pos[1]+.17,z],gold,pick);}}
 for(const c of components){const g=new THREE.Group();g.position.set(...c.position);hardwareRig.add(g);roots.set(c.id,g);const pick={kind:'component',id:c.id};
  if(c.id==='trainer'){
   box(g,10.36,.19,11.1,[0,0,0],green,pick);for(const x of [-4.75,4.75])for(const z of [-5.1,5.1]){cyl(g,.18,.14,[x,.14,z],silver);cyl(g,.085,.15,[x,.16,z],black);}
   silk(g,'TMI-IoT-PRJ-RPi-02',220,730,4.0);silk(g,'40 PIN FRC',330,315,1.9);silk(g,'SPI LINES',220,563,1.3);silk(g,'I²C LINES',440,510,1.3);silk(g,'SERVO MOTOR',550,279,1.5);
   const frc=boardLayout.frc,[fx,,fz]=frc.center;box(g,frc.width,.08,frc.depth,[fx,.18,fz],black,pick);
   for(const side of [-1,1]){box(g,.09,.45,frc.depth,[fx+side*(frc.width/2-.045),.36,fz],black,pick);box(g,frc.width,.45,.12,[fx,.36,fz+side*(frc.depth/2-.06)],black,pick);}
   for(const [z,t] of [[-.69,'+3V3'],[-.2,'+5V'],[.27,'GND']])flatText(g,t,[4.5,.12,z],.65);
   for(const z of [-1.45,-1.8])header(g,2,[1.1,.22,z],'x',pick);
   flatText(g,'RLY BUZ',[3.8,.12,-5.2],1.1);flatText(g,'SWITCH & LED',[.85,.12,2.65],1.6);
   for(const x of [-4.687,-1.513])for(const z of [-1.14,4.88]){cyl(g,.15,.97,[x,.58,z],silver,pick);cyl(g,.07,.99,[x,.59,z],black,pick);}
   cyl(g,.25,.75,[-3.6,.4,4.6],mat('#ab6f30'),pick);cyl(g,.19,.65,[-2.9,.35,4.65],black,pick);box(g,.48,.1,.4,[-3.7,.19,3.7],black,pick);flatText(g,'POWER',[-3.2,.13,3.1],1.1);
   cyl(g,.22,.3,[-3.8,.26,-2.2],pcbBlue,pick);cyl(g,.16,.05,[-3.8,.45,-2.2],cream,pick);
   const traceMat=new THREE.LineBasicMaterial({color:'#58a17d',transparent:true,opacity:.25});for(let i=0;i<15;i++){const pts=[new THREE.Vector3(-4+i*.12,.106,-1),new THREE.Vector3(-4+i*.12,.106,3-i*.13),new THREE.Vector3(-1.5,.106,3-i*.13)];g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),traceMat));}
   // Decorative traces intentionally have no endpoint metadata and are not exported as nets.
  }else if(c.id==='pi'){
   g.rotation.y=-Math.PI/2;g.scale.set(1.204,1,1.044);
   box(g,5.6,.17,3.7,[0,0,0],green,pick);for(const x of [-2.5,2.5])for(const z of [-1.52,1.52])screw(g,x,z);chip(g,1.25,1.25,[-.25,.24,0],pick);flatText(g,'RP1',[-.25,.39,0],.65);chip(g,.7,.6,[1.1,.22,.4],pick);
   for(const z of [-.9,.25]){box(g,1.0,.86,.85,[2.35,.5,z],silver,pick);box(g,.04,.5,.6,[2.86,.52,z],pcbBlue,pick);}box(g,1.05,1.03,1,[2.3,.58,1.3],silver,pick);box(g,.045,.63,.78,[2.84,.52,1.3],black,pick);
   box(g,.62,.22,.3,[-1.8,.2,1.8],silver,pick);box(g,.55,.18,.27,[-.7,.18,1.8],silver,pick);box(g,.55,.18,.27,[.05,.18,1.8],silver,pick);flatText(g,'Raspberry Pi 5',[-1.0,.105,.9],1.85);flatText(g,'1',[-2.42,.12,-1.1],.22);
  }else if(c.id==='mq'){
   box(g,boardLayout.mq.width,.14,boardLayout.mq.depth,[0,.03,0],pcbBlue,pick);cyl(g,.50,.7,[0,.46,-.05],silver,pick);cyl(g,.46,.025,[0,.83,-.05],mat('#8a9ca3',.65,.65),pick);
   const dots=new THREE.Group();for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++)if(x*x+z*z<27)cyl(dots,.014,.01,[x*.08,.85,z*.08-.05],black,pick);g.add(dots);flatText(g,'MQ-2',[0,.11,.58],1.0);
  }else if(c.id==='ldr'){cyl(g,.31,.1,[0,.08,0],mat('#b58a68'),pick);for(let i=0;i<5;i++)box(g,.035,.01,.31,[-.15+i*.075,.14,0],black,pick);}
  else if(c.id==='driver'){box(g,.62,.3,1.9,[0,.05,0],black,pick);for(let i=0;i<8;i++)for(const side of [-1,1])box(g,.14,.12,.1,[side*.36,-.02,-.78+i*.22],silver,pick);flatText(g,'U1',[0,.21,0],.4);}
  else if(c.id==='adc'){chip(g,boardLayout.adc.width,boardLayout.adc.depth,[0,.1,0],pick);flatText(g,'MCP3008',[0,.245,0],1.2);flatText(g,'U4',[.98,-.05,0],.25);}
  else if(c.id==='dht'){box(g,1.26,.55,1.72,[0,.1,0],cream,pick);for(let r=0;r<5;r++)for(let col=0;col<3;col++)box(g,.17,.018,.12,[-.35+col*.35,.387,-.58+r*.27],black,pick);flatText(g,'DHT22',[0,.4,.7],.8,'#394954');}
  else if(c.id==='relay'){box(g,1.65,1.1,1.6,[0,.15,0],cream,pick);flatText(g,'5 V COIL',[0,.71,-.2],1.3,'#56635e');flatText(g,'RELAY',[0,.71,.22],1.1,'#56635e');box(g,.38,.45,1.7,[1.08,0,-.28],mat('#72b96b'),pick);for(let i=0;i<3;i++)cyl(g,.12,.03,[1.08,.25,-.8+i*.52],silver,pick);}
  else if(c.id==='buzzer'){cyl(g,.6,.8,[0,.2,0],black,pick);cyl(g,.12,.03,[0,.62,0],mat('#070c10'),pick);flatText(g,'+',[.33,.625,0],.24);}
  else if(c.id==='oled'){box(g,boardLayout.oled.width,.12,boardLayout.oled.depth,[0,0,0],pcbBlue,pick);box(g,1.65,.12,1.8,[0,.1,0],black,pick);box(g,1.42,.015,1.57,[0,.168,0],mat('#112d35'),pick);for(const x of [-.87,.87])for(const z of [-.94,.94])screw(g,x,z);}
  else if(c.id==='controls'){for(const [i,s] of [[0,'SW2'],[1,'SW1']]){box(g,.57,.16,.57,[-.45+i*.9,.05,0],silver,pick);cyl(g,.2,.15,[-.45+i*.9,.21,0],black,pick);flatText(g,s,[-.45+i*.9,.13,.65],.55);}for(let i=0;i<2;i++)cyl(g,.15,.2,[1.2,.15,i*.9],mat('#65bd4c'),pick);}
  else if(c.id==='adxl'){box(g,2.05,.12,1.45,[0,.02,0],pcbBlue,pick);chip(g,.55,.45,[0,.2,0],pick);flatText(g,'ADXL335',[0,.1,-.5],1.5);for(const [x,z] of [[-.82,-.5],[.82,-.5]])screw(g,x,z);}
  else if(c.id==='hall'){box(g,1.5,.12,1.5,[0,0,0],pcbBlue,pick);box(g,.48,.42,.27,[0,.28,-.4],black,pick);flatText(g,'HALL ?',[0,.09,.1],1.1);}
  else if(c.id==='ds18'){cyl(g,.3,.5,[0,.37,0],black,pick);box(g,.48,.4,.19,[0,.36,.16],black,pick);for(let i=0;i<3;i++)box(g,.04,.035,.8,[-.2+i*.2,.16,.55],silver,pick);box(g,.7,.15,.2,[1.0,.1,-.1],mat('#d5bc80'),pick);for(let i=0;i<4;i++)box(g,.035,.16,.21,[.78+i*.12,.1,-.1],mat(['#e6c72d','#8648a2','#b34036','#d1ac44'][i]),pick);flatText(g,'4.7 kΩ',[1.0,.22,-.5],1.0,'#394954');}
  const title=billboard(g,c.id==='trainer'?'Your trainer board':c.name,[0,c.id==='trainer'?.22:1.5,c.id==='trainer'?-5.9:-1.45],c.id==='trainer'?3.2:Math.min(3.2,c.name.length*.12+.8));labels.push({obj:title,component:c.id,kind:'component'});
 }
 // All pin positions are illustrative except the relative Pi header arrangement.
 const printedHeaders=new Set();
 for(const p of pins){if(p.visible===false)continue;const c=components.find(c=>c.id===p.component),g=roots.get(c.id),offset=p.position.map((v,i)=>v-c.position[i]);
  const socket=p.geometry==='socket',terminal=p.geometry==='terminal',frc=p.id.startsWith('trainer.FRC'),height=socket?.006:terminal?.014:frc?.12:.28;
  if(!frc&&!terminal)box(g,.19,.15,.2,[offset[0],offset[1]-(socket?.075:.16),offset[2]],black,{kind:'pin',id:p.id});
  const tip=[offset[0],offset[1]+(socket?.004:0),offset[2]],pick={kind:'pin',id:p.id};const pm=terminal?cyl(g,.085,height,tip,silver,pick):box(g,socket?.11:.075,height,socket?.11:.075,tip,socket?mat('#050a0d'):gold,pick);pinMeshes.set(p.id,pm);
  if(p.header&&!printedHeaders.has(p.header)){printedHeaders.add(p.header);flatText(roots.get('trainer'),p.header,[p.position[0]-.3,.116,p.position[2]],.42,'#f1f7df');}
  if(p.header&&p.silkscreen!==null&&p.component==='trainer'&&!p.id.startsWith('trainer.J12'))flatText(g,p.label.split(' · ').at(-1),[offset[0],.116,offset[2]-.20],.25,'#f1f7df');
  if(p.component==='adc'&&p.id.includes('.CH'))flatText(g,p.id.split('.')[1],[offset[0],-.16,offset[2]-.19],.35,'#f1f7df');
  const s=billboard(g,p.component==='pi'?String(p.physical):p.label,[offset[0],offset[1]+.34,offset[2]],p.component==='pi'?.32:1.0,types[p.type]?.color??'#294151');s.visible=false;labels.push({obj:s,component:p.component,kind:'pin',header:p.header,id:p.id});
 }
 const selectionRing=new THREE.Mesh(new THREE.TorusGeometry(.22,.035,8,30),new THREE.MeshBasicMaterial({color:'#06a99b',depthTest:false}));selectionRing.rotation.x=-Math.PI/2;selectionRing.visible=false;scene.add(selectionRing);
 const selectionOutline=new THREE.BoxHelper(new THREE.Object3D(),0x16a394);selectionOutline.material.depthTest=false;selectionOutline.visible=false;scene.add(selectionOutline);
 function worldPin(id){const pm=pinMeshes.get(id);if(!pm)return null;const position=pm.getWorldPosition(new THREE.Vector3());position.y+=pm.geometry.parameters.height/2*pm.getWorldScale(new THREE.Vector3()).y;return position;}
 function select(s){current=s;selectionRing.visible=s?.kind==='pin';selectionOutline.visible=s?.kind==='component';if(s?.kind==='pin'){selectionRing.position.copy(worldPin(s.id));selectionRing.position.y+=.16;}if(s?.kind==='component'){const g=roots.get(s.id);selectionOutline.setFromObject(g);}
  for(const l of labels){const p=s?.kind==='pin'?findPin(s.id):null;l.obj.visible=l.kind==='component'?showLabels:(p?l.id===p.id:s?.kind==='wire'?[currentWires.find(w=>w.id===s.id)?.from,currentWires.find(w=>w.id===s.id)?.to].includes(l.id):s?.kind==='component'&&s.id===l.component&&s.id!=='trainer');}
  drawWires(currentWires);
 }
 function drawWires(wires){
  currentWires=wires;for(const m of wireGroup.children){m.geometry?.dispose();m.material?.dispose();}wireGroup.clear();wireMeshes.clear();
  const ordered=[...wires].sort((a,b)=>a.type.localeCompare(b.type)||a.id.localeCompare(b.id));
  for(const w of wires){if(w.hidden)continue;const a=worldPin(w.from),b=worldPin(w.to),active=current?.kind==='wire'&&current.id===w.id;if(!a||!b)continue;
   const curve=harnessCurve(a,b,{trainer:roots.get('trainer').getWorldPosition(new THREE.Vector3()),pi:roots.get('pi').getWorldPosition(new THREE.Vector3()),fromComponent:findPin(w.from)?.component,toComponent:findPin(w.to)?.component,lane:ordered.findIndex(v=>v.id===w.id)});
   const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,180,active?.06:.036,8,false),new THREE.MeshStandardMaterial({color:types[w.type]?.color??'#778899',roughness:.38,metalness:.08,transparent:current?.kind==='wire'&&!active,opacity:current?.kind==='wire'&&!active?.23:1}));
   tube.userData.selection={kind:'wire',id:w.id};tube.castShadow=true;wireGroup.add(tube);wireMeshes.set(w.id,tube);
   for(const position of [a,b]){const collar=new THREE.Mesh(new THREE.SphereGeometry(active?.105:.055,12,8),new THREE.MeshStandardMaterial({color:types[w.type]?.color??'#778899',roughness:.3}));collar.position.copy(position);collar.userData.selection={kind:'wire',id:w.id};wireGroup.add(collar);}
  }
 }
 function setExploded(value){if(value===exploded)return;for(const c of components)if(c.parent==='trainer')roots.get(c.id).position.y+=value?1.8:-1.8;exploded=value;select(current);drawWires(currentWires);}
 const raycaster=new THREE.Raycaster();raycaster.params.Line.threshold=.13;const mouse=new THREE.Vector2(-10,-10);let pointerDown=[0,0],pointerInside=false;
 renderer.domElement.addEventListener('pointermove',e=>{const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);pointerInside=true;});renderer.domElement.addEventListener('pointerleave',()=>{pointerInside=false;mouse.set(-10,-10);onHover(null);});
 const movePlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 function eventPoint(e){const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(mouse,camera);return raycaster.ray.intersectPlane(movePlane,new THREE.Vector3());}
 renderer.domElement.addEventListener('pointerdown',e=>{pointerDown=[e.clientX,e.clientY];if(moveMode&&hover&&hover.kind!=='wire'){let id=hover.kind==='pin'?findPin(hover.id)?.component:hover.id;const c=components.find(c=>c.id===id);if(c?.parent==='trainer')id='trainer';const p=eventPoint(e);if(id&&p){controls.enabled=false;drag={id,start:p.clone(),positions:new Map()};for(const item of components)if(item.id===id||(id==='trainer'&&item.parent==='trainer'))drag.positions.set(item.id,roots.get(item.id).position.clone());renderer.domElement.setPointerCapture(e.pointerId);}}},true);
 renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;const p=eventPoint(e);if(!p)return;const worldDelta=p.sub(drag.start);worldDelta.y=0;const delta=hardwareRig.worldToLocal(worldDelta.clone()).sub(hardwareRig.worldToLocal(new THREE.Vector3()));for(const [id,start]of drag.positions){const next=start.clone().add(delta);next.x=THREE.MathUtils.clamp(Math.round(next.x*10)/10,-24,24);next.z=THREE.MathUtils.clamp(Math.round(next.z*10)/10,-20,20);roots.get(id).position.copy(next);}drawWires(currentWires);if(current?.kind==='pin'){selectionRing.position.copy(worldPin(current.id));selectionRing.position.y+=.16;}if(current?.kind==='component')selectionOutline.setFromObject(roots.get(current.id));});
 renderer.domElement.addEventListener('pointerup',e=>{if(drag){drag=null;controls.enabled=true;onMoveDone();if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);return;}if(Math.hypot(e.clientX-pointerDown[0],e.clientY-pointerDown[1])<5&&hover)onSelect(hover);});
 renderer.domElement.addEventListener('pointercancel',()=>{drag=null;controls.enabled=true;});
 function getLayout(){return Object.fromEntries(components.filter(c=>!c.parent).map(c=>[c.id,roots.get(c.id).position.toArray()]));}
 function setLayout(layout){if(!layout||typeof layout!=='object')return;for(const c of components.filter(c=>!c.parent)){const p=layout[c.id];if(Array.isArray(p)&&p.length===3&&p.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<50))roots.get(c.id).position.set(...p);}const trainer=components.find(c=>c.id==='trainer'),delta=roots.get('trainer').position.clone().sub(new THREE.Vector3(...trainer.position));for(const c of components.filter(c=>c.parent==='trainer')){roots.get(c.id).position.set(...c.position).add(delta);if(exploded)roots.get(c.id).position.y+=1.8;}drawWires(currentWires);}
 let aspectScale=1;
 function view(name){controls.target.set(0,.2,0);camera.up.set(0,1,0);if(name==='top')camera.position.set(0,28,.01);else if(name==='front')camera.position.set(0,10,32);else camera.position.set(12,23,20);camera.position.sub(controls.target).multiplyScalar(aspectScale).add(controls.target);controls.update();}
 const observer=new ResizeObserver(()=>{const {width,height}=container.getBoundingClientRect();camera.aspect=width/height;const scale=Math.max(1,1.4/camera.aspect);camera.position.sub(controls.target).multiplyScalar(scale/aspectScale).add(controls.target);aspectScale=scale;camera.updateProjectionMatrix();renderer.setSize(width,height);controls.update();});observer.observe(container);
 function animate(){if(disposed)return;frame=requestAnimationFrame(animate);controls.update();if(pointerInside){raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects([...targets,...wireGroup.children],false);const pHit=hits.find(h=>h.object.userData.selection?.kind==='pin'&&h.distance<(hits[0]?.distance??Infinity)+.8);const next=(pHit??hits[0])?.object.userData.selection??null;if(JSON.stringify(next)!==JSON.stringify(hover)){hover=next;renderer.domElement.style.cursor=hover?'pointer':'grab';onHover(hover);}}renderer.render(scene,camera);}animate();
 return {select,drawWires,setExploded,view,getLayout,setLayout,setMove(v,callback){moveMode=v;onMoveDone=callback??(()=>{});},zoom(f){camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();},focus(id){const g=roots.get(id);if(g){const dir=camera.position.clone().sub(controls.target).normalize(),pos=g.getWorldPosition(new THREE.Vector3());controls.target.copy(pos);camera.position.copy(pos).add(dir.multiplyScalar(id==='trainer'?21:10));controls.update();}},labels(v){showLabels=v;select(current);},screenshot(){renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');},dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.dispose();},get camera(){return camera;},get controls(){return controls;}};
}
