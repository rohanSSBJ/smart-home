import {Vector3,CurvePath,LineCurve3,QuadraticBezierCurve3} from 'three';

// Rounded, parallel routing lanes. Endpoints remain exact, including after dragging.
export function harnessCurve(source,destination,{trainer=new Vector3(),pi=new Vector3(-9.2,0,-1.4),fromComponent='',toComponent='',lane=0}={}){
 const reversed=toComponent==='pi'&&fromComponent!=='pi';
 const a=(reversed?destination:source).clone(),b=(reversed?source:destination).clone();
 const target=reversed?fromComponent:toComponent;
 const local=fromComponent===toComponent&&a.distanceTo(b)<2;
 const level=Math.max(a.y,b.y)+(local?.24:.55)+(lane%3)*.045;
 const north=Math.min(trainer.z-6.05,pi.z-2.45,a.z-.65,b.z-.65)-lane*.085;
 const side=trainer.x+5.65+lane*.085;
 let approach=b.z-.42-(lane%4)*.08;
 if(target==='dht')approach=trainer.z+2.45-lane*.045;
 if(target==='oled')approach=trainer.z+2.62-lane*.045;
 const points=local?[a,new Vector3(a.x,level,a.z)]:[a,new Vector3(a.x,level,a.z),new Vector3(a.x,level,north)];
 if(!local)points.push(new Vector3(side,level,north),new Vector3(side,level,approach),new Vector3(b.x,level,approach));
 points.push(new Vector3(b.x,level,b.z),b);
 if(reversed)points.reverse();
 const clean=points.filter((p,i)=>!i||p.distanceTo(points[i-1])>.00001);
 const path=new CurvePath();let last=clean[0];
 for(let i=1;i<clean.length-1;i++){
  const prev=clean[i-1],corner=clean[i],next=clean[i+1];
  const round=Math.min(.22,prev.distanceTo(corner)*.35,next.distanceTo(corner)*.35);
  const entry=corner.clone().add(prev.clone().sub(corner).normalize().multiplyScalar(round));
  const exit=corner.clone().add(next.clone().sub(corner).normalize().multiplyScalar(round));
  if(last.distanceTo(entry)>.00001)path.add(new LineCurve3(last,entry));
  path.add(new QuadraticBezierCurve3(entry,corner,exit));last=exit;
 }
 path.add(new LineCurve3(last,clean.at(-1)));
 return path;
}
