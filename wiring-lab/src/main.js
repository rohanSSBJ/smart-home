import {createIcons,MousePointer2,Move,Box,Layers3,Camera,ZoomIn,ZoomOut,RotateCcw,View,ScanLine,GitBranch,Download,Upload,Image,Unplug,X,Check,Trash2,Eye,EyeOff,ChevronRight,Link2,Info,Square,Settings2,Undo2,AlertTriangle,Maximize,PanelRight,Pin,Grip} from 'lucide';
import {components,pins,findComponent,findPin,types,initialWires,validateWire,normalizeWires} from './data.js';
import {createWorkbench} from './scene.js';
import './style.css';

const icons={MousePointer2,Move,Box,Layers3,Camera,ZoomIn,ZoomOut,RotateCcw,View,ScanLine,GitBranch,Download,Upload,Image,Unplug,X,Check,Trash2,Eye,EyeOff,ChevronRight,Link2,Info,Square,Settings2,Undo2,AlertTriangle,Maximize,PanelRight,Pin,Grip};
const icon=(name)=>`<i data-lucide="${name.replace(/([a-z0-9])([A-Z])/g,'$1-$2').toLowerCase()}"></i>`;
const button=(id,name,title,active=false)=>`<button id="${id}" class="tool ${active?'active':''}" title="${title}" aria-label="${title}" ${['labels','move','connect','explode'].includes(id)?`aria-pressed="${active}"`:''}>${icon(name)}</button>`;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let saved=null;try{saved=JSON.parse(localStorage.getItem('autohome-wiring-v1'));}catch{}
// Logical reference plan, never a claim that trainer PCB traces were verified.
let wires=Array.isArray(saved?.wires)&&saved.wires.length?normalizeWires(saved.wires).filter(w=>types[w.type]):initialWires.map(w=>({...w}));
if(saved?.schema!==5)for(const w of initialWires)if(!wires.some(old=>old.id===w.id))wires.push({...w});
let selected=null,connectMode=false,moveMode=false,firstPin=null,labels=false,exploded=false,currentFilter='all',history=[],photoSide='front',mirror=false;
let wb;
document.querySelector('#app').innerHTML=`
 <main id="workspace">
  <a class="wiring-review-status" href="/wiring-review.html">Wiring unverified · keep power disconnected</a>
  <div id="viewport"></div>
  <div class="top-left dock">
   ${button('reset','RotateCcw','Reset view')}
   ${button('top','ScanLine','Top view')}
   ${button('perspective','Box','Perspective view')}
   <span class="divider"></span>
   ${button('photo','Image','Compare board photos')}
   <a class="tool" href="/ground.html" title="Shared power and ground wiring" aria-label="Shared power and ground wiring">${icon('GitBranch')}</a>
   <a class="tool" href="/ldr-link.html" title="LDR to CH0 jumper close-up" aria-label="LDR to CH0 jumper close-up">${icon('Link2')}</a>
   <a class="tool" href="/gas-breadboard.html" title="Gas sensor breadboard wiring" aria-label="Gas sensor breadboard wiring">${icon('GitBranch')}</a>
  </div>
  <div class="top-right dock">
   ${button('export','Download','Export planned wiring JSON')}
   ${button('import','Upload','Import wiring JSON')}
   ${button('snapshot','Camera','Save image')}
   ${button('fullscreen','Maximize','Full screen')}
  </div>
  <div class="left-tools dock vertical">
   ${button('select','MousePointer2','Inspect components and pins',true)}
   ${button('move','Move','Move Pi and external modules')}
   ${button('connect','GitBranch','Draft a wire: select two pins')}
   <span class="divider"></span>
   ${button('explode','Layers3','Exploded view')}
   ${button('labels','Eye','Show component labels')}
   ${button('parts','Box','Select a component')}
  </div>
  <div id="parts-panel" class="floating parts-panel" hidden></div>
  <div class="bottom-left dock">
   ${button('zoom-in','ZoomIn','Zoom in')}
   ${button('zoom-out','ZoomOut','Zoom out')}
   <span class="divider"></span>
   ${button('undo','Undo2','Undo last wiring change')}
   ${button('nets','Link2','Inspect planned connections')}
  </div>
  <div class="bottom-right dock filters" role="group" aria-label="Wire visibility">
   <button class="swatch all selected" data-filter="all" aria-label="Show all wires" title="All wires">${icon('Layers3')}</button>
   ${Object.entries(types).map(([k,v])=>`<button class="swatch" style="--swatch:${v.color}" data-filter="${k}" aria-label="Show ${v.name} wires" title="${v.name}"><span></span></button>`).join('')}
  </div>
  <aside id="inspector" class="floating inspector" hidden></aside>
  <aside id="net-panel" class="floating net-panel" hidden></aside>
  <div id="hover" class="hover-label" hidden></div>
  <div id="draft" class="draft dock" hidden></div>
  <div id="toast" role="status" hidden></div>
  <input id="file-input" type="file" accept="application/json,.json" hidden>
  <dialog id="photo-dialog">
   <div class="photo-toolbar dock">
    ${button('front-photo','Square','Front photo',true)}
    ${button('back-photo','Layers3','Back photo')}
    ${button('reference-photo','Settings2','Exact board reference sheet')}
    ${button('mirror-photo','View','Mirror photo for front/back comparison')}
    ${button('close-photo','X','Close photo')}
   </div>
   <img id="board-photo" src="/trainer-front.png" alt="User's actual trainer board, front side">
  </dialog>
 </main>`;
function refreshIcons(){createIcons({icons,attrs:{'stroke-width':1.65}});}
function toast(text){const e=document.querySelector('#toast');e.textContent=text;e.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.hidden=true,4500);}
function save(){try{localStorage.setItem('autohome-wiring-v1',JSON.stringify({schema:5,wires,layout:wb?.getLayout?.()}));}catch{toast('Local storage unavailable; export JSON to keep your plan.');}}
function checkpoint(){history.push(JSON.stringify(wires));if(history.length>30)history.shift();}
function updateWires(){wb?.drawWires(wires.map(w=>({...w,hidden:currentFilter!=='all'&&w.type!==currentFilter})));save();renderNets();}
function setActive(id,v){const e=document.getElementById(id);e.classList.toggle('active',v);e.setAttribute('aria-pressed',String(v));}
function cancelDraft(){firstPin=null;document.querySelector('#draft').hidden=true;}
function select(s){
 if(connectMode&&s?.kind==='pin'&&findPin(s.id)?.connectable===false){selected=s;wb?.select(s);renderInspector();toast('This unlabelled pin is not assigned. Leave it disconnected.');return;}
 if(connectMode&&s?.kind==='pin'){
  if(!firstPin){firstPin=s.id;const el=document.querySelector('#draft');el.innerHTML=`<span class="net-dot" style="background:${types[findPin(s.id).type].color}"></span><code>${escape(findPin(s.id).label)}</code>${icon('ChevronRight')}${button('cancel-draft','X','Cancel wire')}`;el.hidden=false;document.querySelector('#cancel-draft').onclick=cancelDraft;refreshIcons();}
  else if(firstPin!==s.id){const from=findPin(firstPin),to=findPin(s.id),type=from.type==='ground'||to.type==='ground'?'ground':from.type.startsWith('power')?from.type:to.type.startsWith('power')?to.type:from.type;const wire={id:crypto.randomUUID(),name:`${from.component} → ${to.component}`,from:firstPin,to:s.id,type,status:'proposed',note:''};const errors=validateWire(wire,wires);if(errors.some(e=>e.startsWith('Blocked:'))){toast(errors.find(e=>e.startsWith('Blocked:')));return;}checkpoint();wires.push(wire);cancelDraft();updateWires();s={kind:'wire',id:wire.id};}
 }
 selected=s;wb?.select(s);renderInspector();
}
function pinButtons(component){return pins.filter(p=>p.component===component&&p.visible!==false).map(p=>`<button class="pin-row ${selected?.kind==='pin'&&selected.id===p.id?'chosen':''}" data-pin="${p.id}" title="${escape(p.note??p.label)}"><span class="net-dot" style="background:${types[p.type].color}"></span><span>${escape(p.component==='pi'?p.signal:p.label)}</span>${p.physical?`<code>${p.physical}</code>`:icon('Pin')}</button>`).join('');}
function renderInspector(){
 const el=document.querySelector('#inspector');if(!selected){el.hidden=true;return;}el.hidden=false;
 if(selected.kind==='wire'){
  const w=wires.find(w=>w.id===selected.id);if(!w){el.hidden=true;return;}const a=findPin(w.from),b=findPin(w.to),issues=validateWire(w,wires);
  el.innerHTML=`<div class="panel-tools"><span class="net-dot" style="background:${types[w.type].color}"></span><code>${escape(types[w.type].name)}</code><span class="spacer"></span><span class="status" title="Proposed route only. Electrical verification is still required.">${icon('AlertTriangle')}</span>${button('close-inspector','X','Close inspector')}</div>
   <div class="endpoint"><button data-go="${w.from}">${escape(findComponent(a.component).name)}<code>${escape(a.label)}</code></button>${icon('ChevronRight')}<button data-go="${w.to}">${escape(findComponent(b.component).name)}<code>${escape(b.label)}</code></button></div>
   <div class="wire-colors">${Object.entries(types).map(([k,v])=>`<button class="swatch ${w.type===k?'selected':''}" data-type="${k}" style="--swatch:${v.color}" title="${v.name}" aria-label="${v.name}"><span></span></button>`).join('')}</div>
   <div class="panel-footer">${button('wire-info','Info','Show route verification notes')}${button('remove-wire','Trash2','Delete this planned wire')}<span class="spacer"></span>${button('focus-from','View','Focus source component')}</div>
   <div id="wire-notes" class="notes" hidden>${escape(w.note)}<ul>${issues.map(i=>`<li>${escape(i)}</li>`).join('')}</ul></div>`;
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>select({kind:'pin',id:b.dataset.go}));el.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{checkpoint();w.type=b.dataset.type;updateWires();renderInspector();});document.querySelector('#wire-info').onclick=()=>{const n=document.querySelector('#wire-notes');n.hidden=!n.hidden;};document.querySelector('#remove-wire').onclick=()=>{checkpoint();wires=wires.filter(a=>a.id!==w.id);select(null);updateWires();};document.querySelector('#focus-from').onclick=()=>wb.focus(a.component);
 }else{
  const p=selected.kind==='pin'?findPin(selected.id):null,c=findComponent(p?.component??selected.id);
  el.innerHTML=`<div class="panel-tools"><span class="part-dot"></span><strong>${escape(c.name)}</strong><span class="spacer"></span>${button('focus-part','View','Focus this component')}${button('close-inspector','X','Close inspector')}</div>
   ${p?`<div class="selected-pin"><span class="net-dot" style="background:${types[p.type].color}"></span><code>${escape(p.label)}</code><span class="status" title="${p.status==='reference'?'Documented Pi pin reference; proposed connections still need verification.':'Physical pin order or board routing unverified'}">${icon(p.status==='reference'?'Info':'AlertTriangle')}</span></div>`:''}
   <div class="pin-list ${c.id==='pi'?'pi-list':''}">${pinButtons(c.id)}</div>
   <div class="panel-footer">${button('part-info','Info','Show component identification and verification notes')}${p&&p.connectable!==false?button('wire-from','GitBranch','Start a wire at this pin'):''}<span class="spacer"></span>${p?.source?`<a class="tool" href="${p.source}" target="_blank" rel="noopener" title="Manufacturer pin reference" aria-label="Manufacturer pin reference">${icon('Link2')}</a>`:''}</div>
   <div id="part-notes" class="notes" hidden>${escape(c.note)}${p?.note?`<p>${escape(p.note)}</p>`:''}</div>`;
  el.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>select({kind:'pin',id:b.dataset.pin}));document.querySelector('#focus-part').onclick=()=>wb.focus(c.id);document.querySelector('#part-info').onclick=()=>{const n=document.querySelector('#part-notes');n.hidden=!n.hidden;};if(p&&p.connectable!==false)document.querySelector('#wire-from').onclick=()=>{connectMode=true;moveMode=false;wb.setMove?.(false);setActive('connect',true);setActive('move',false);cancelDraft();select({kind:'pin',id:p.id});};
 }
 document.querySelector('#close-inspector').onclick=()=>select(null);refreshIcons();
}
function renderNets(){const el=document.querySelector('#net-panel');el.innerHTML=`<div class="panel-tools">${icon('GitBranch')}<code>${wires.length}</code><span class="spacer"></span>${button('reference-dht','Unplug','Restore proposed wiring references')}${button('close-nets','X','Close connections')}</div>${wires.map(w=>`<button class="net-row" data-wire="${w.id}"><span class="net-dot" style="background:${types[w.type].color}"></span><code>${escape(w.from)}</code>${icon('ChevronRight')}<code>${escape(w.to)}</code>${icon('AlertTriangle')}</button>`).join('')}`;el.querySelectorAll('[data-wire]').forEach(b=>b.onclick=()=>select({kind:'wire',id:b.dataset.wire}));el.querySelector('#close-nets').onclick=()=>el.hidden=true;el.querySelector('#reference-dht').onclick=()=>{checkpoint();for(const w of initialWires)if(!wires.some(a=>a.id===w.id))wires.push({...w});updateWires();toast('Restored proposed reference routes. Trainer mapping remains unverified.');};refreshIcons();}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportPlan(){download(new Blob([JSON.stringify({format:'autohome-wiring-v1',board:{model:'TMI-IoT-PRJ-RPi-02',dimensions_cm:[14,15],dimensions_source:'user measurement',geometry:'approximate photo-derived',electrical_mapping:'unverified'},primary_sensor:'DHT22',layout:wb.getLayout?.(),wires:wires.map(w=>({...w,status:'proposed',validation:validateWire(w,wires)})),pins:pins.map(({position,...p})=>p),exported_at:new Date().toISOString()},null,2)],{type:'application/json'}),'autohome-planned-wiring.json');}
document.querySelector('#export').onclick=exportPlan;
document.querySelector('#import').onclick=()=>document.querySelector('#file-input').click();
document.querySelector('#file-input').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>2e6)throw Error('File too large');const json=JSON.parse(await file.text());if(json.format!=='autohome-wiring-v1'||!Array.isArray(json.wires)||json.wires.length>500)throw Error('Invalid wiring format');const next=json.wires.map(w=>{if(!findPin(w.from)||!findPin(w.to)||!types[w.type])throw Error('Unknown endpoint or wire type');const n={id:crypto.randomUUID(),from:w.from,to:w.to,type:w.type,name:String(w.name??'').slice(0,120),note:String(w.note??'').slice(0,2000),status:'proposed'};if(validateWire(n).some(v=>v.startsWith('Blocked:')))throw Error('Unsafe rail connection in imported file');return n;});checkpoint();wires=normalizeWires(next);if(json.layout)wb.setLayout?.(json.layout);select(null);updateWires();toast('Imported planned connections.');}catch(err){toast(`Import failed: ${err.message}`);}e.target.value='';};
document.querySelector('#undo').onclick=()=>{if(history.length){wires=JSON.parse(history.pop());select(null);updateWires();}else toast('No wiring changes to undo.');};
document.querySelector('#reset').onclick=()=>wb.view('perspective');document.querySelector('#top').onclick=()=>wb.view('top');document.querySelector('#perspective').onclick=()=>wb.view('perspective');document.querySelector('#zoom-in').onclick=()=>wb.zoom(.83);document.querySelector('#zoom-out').onclick=()=>wb.zoom(1.2);
document.querySelector('#select').onclick=()=>{moveMode=connectMode=false;wb.setMove?.(false);cancelDraft();setActive('select',true);setActive('move',false);setActive('connect',false);};
document.querySelector('#move').onclick=()=>{moveMode=!moveMode;connectMode=false;cancelDraft();wb.setMove?.(moveMode,save);setActive('move',moveMode);setActive('connect',false);setActive('select',!moveMode);};
document.querySelector('#connect').onclick=()=>{connectMode=!connectMode;moveMode=false;cancelDraft();wb.setMove?.(false);setActive('connect',connectMode);setActive('move',false);setActive('select',!connectMode);};
document.querySelector('#explode').onclick=()=>{exploded=!exploded;wb.setExploded(exploded);setActive('explode',exploded);};
document.querySelector('#labels').onclick=()=>{labels=!labels;wb.labels(labels);setActive('labels',labels);};
document.querySelector('#parts').onclick=()=>{const e=document.querySelector('#parts-panel');e.hidden=!e.hidden;};
document.querySelector('#parts-panel').innerHTML=components.map(c=>`<button data-part="${c.id}" title="${escape(c.subtitle)}">${icon(c.kind==='controller'?'Box':c.kind==='board'?'Layers3':c.kind==='output'?'Unplug':'Square')}<span>${escape(c.name)}</span></button>`).join('');document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{select({kind:'component',id:b.dataset.part});wb.focus(b.dataset.part);document.querySelector('#parts-panel').hidden=true;});
document.querySelector('#nets').onclick=()=>{const e=document.querySelector('#net-panel');e.hidden=!e.hidden;renderNets();};
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{currentFilter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(a=>a.classList.toggle('selected',a===b));updateWires();});
const dialog=document.querySelector('#photo-dialog'),photo=document.querySelector('#board-photo');
function updatePhoto(){photo.src=`/trainer-${photoSide}.png`;photo.alt=`User's trainer board ${photoSide} photo${mirror?', mirrored for comparison':''}`;photo.classList.toggle('mirrored',mirror);setActive('front-photo',photoSide==='front');setActive('back-photo',photoSide==='back');setActive('reference-photo',photoSide==='reference');setActive('mirror-photo',mirror);}
document.querySelector('#photo').onclick=()=>dialog.showModal();document.querySelector('#front-photo').onclick=()=>{photoSide='front';updatePhoto();};document.querySelector('#back-photo').onclick=()=>{photoSide='back';updatePhoto();};document.querySelector('#reference-photo').onclick=()=>{photoSide='reference';updatePhoto();};document.querySelector('#mirror-photo').onclick=()=>{mirror=!mirror;updatePhoto();};document.querySelector('#close-photo').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
document.querySelector('#snapshot').onclick=()=>{const a=document.createElement('a');a.download='autohome-3d-wiring.png';a.href=wb.screenshot();a.click();};document.querySelector('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('#workspace').requestFullscreen();}catch{toast('Full screen unavailable in this browser.');}};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){cancelDraft();select(null);document.querySelector('#parts-panel').hidden=true;document.querySelector('#net-panel').hidden=true;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();document.querySelector('#undo').click();}});
try{wb=createWorkbench(document.querySelector('#viewport'),select,s=>{const e=document.querySelector('#hover');if(!s){e.hidden=true;return;}let label=s.kind==='component'?findComponent(s.id)?.name:s.kind==='pin'?findPin(s.id)?.label:types[wires.find(w=>w.id===s.id)?.type]?.name;e.textContent=label??'';e.hidden=!label;});wb.labels(false);if([4,5].includes(saved?.schema)&&saved?.layout)wb.setLayout?.(saved.layout);updateWires();}catch(err){document.querySelector('#viewport').innerHTML=`<div class="fatal">3D view could not start. Enable WebGL/hardware acceleration and reload.<br><code>${escape(err.message)}</code></div>`;console.error(err);}
refreshIcons();

