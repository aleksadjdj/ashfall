'use strict'
const {obstacle}=require('./horde')
const random=(lo,hi)=>lo+Math.random()*(hi-lo)
const overlaps=(a,b,gap=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.z-b.z)<(a.d+b.d)/2+gap
function generate(){
 const cover=[],pits=[],gates=[],route=[{x:0,z:69}]
 const add=(type,x,z,w,d,h)=>cover.push({type,x,z,w,d,h})
 const types=['bridge','cave','gate']
 for(let i=2;i>0;i--){const j=Math.floor(random(0,i+1));[types[i],types[j]]=[types[j],types[i]]}
 let side=Math.random()<.5?-1:1
 for(const center of [35,0,-35]){
  const z=center+Math.round(random(-4,4)),x=side*Math.round(random(10,45))
  if(Math.random()<.72)side*=-1
  const kind=types.pop(),span=kind==='gate'?4:10
  gates.push({x,z,kind})
  route.push({x,z:z+span},{x,z:z-span})
  for(const dir of [-1,1]){
   const w=75-dir*x-4,cx=x+dir*(4+w/2)
   if(kind==='bridge')add('river',cx,z,w,14,1.25)
   else if(kind==='cave')add('cliff',cx,z,w,14,9)
   else add('fence',cx,z,w,1,3.8)
  }
 }
 const x=Math.round(random(-44,44)),z=-68
 const refuge={x,z,w:14,d:9,h:9,type:'refuge'}
 const door={x,z:z+4.5,w:5,d:.6,h:7,type:'shield'}
 route.push({x,z:-59},{x,z:-67})
 add('safe',x,z-4.5,14,.6,4)
 for(const dir of [-1,1]){
  add('safe',x+dir*6.7,z,.6,9,4)
  add('safe',x+dir*4.65,z+4.5,4.7,.6,4)
 }
 // Reserve a continuous corridor through all gates and the entrance.
 const reserved=o=>route.slice(1).some((end,i)=>obstacle(route[i],end,[o],2.65))
 const clear=o=>!reserved(o)&&!overlaps(o,refuge,2)&&!overlaps(o,{x:0,z:69,w:11,d:5},2)
  &&cover.every(b=>!overlaps(o,b,2.3))
 function place(type,count,dimensions){
  let made=0
  for(let j=0;j<1500&&made<count;j++){
   const [w,d,h]=dimensions(),o={type,x:random(-72+w/2,72-w/2),z:random(-71+d/2,71-d/2),w,d,h}
   if(!clear(o))continue
   cover.push(o);made++
  }
 }
 place('wreck',12,()=>[4.8,2.2,1.5])
 place('house',34,()=>[random(6,10),random(5,9),random(3.6,6)])
 place('platform',14,()=>[4,3,random(1,1.55)])
 place('crate',25,()=>[2,2,random(1.2,2.1)])
 place('pine',54,()=>[.86,.86,random(7,13)])
 place('rock',31,()=>[1.6,1.6,random(.5,.85)])
 for(let i=0;i<600&&pits.length<22;i++){
  const o={x:random(-69,69),z:random(-63,65),w:1.7,d:1.7}
  if(!overlaps(o,refuge,2)&&!reserved(o)&&cover.every(b=>!overlaps(o,b,.25))&&pits.every(([x,z])=>Math.hypot(o.x-x,o.z-z)>5))pits.push([o.x,o.z])
 }
 return {cover,pits,gates,refuge,route,door}
}
module.exports={generate,overlaps}
