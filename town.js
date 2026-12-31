'use strict'
const {obstacle}=require('./horde')
const random=(lo,hi)=>lo+Math.random()*(hi-lo)
const overlaps=(a,b,gap=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.z-b.z)<(a.d+b.d)/2+gap
function generate(){
 const cover=[],pits=[],gates=[],route=[{x:0,z:44}]
 const add=(type,x,z,w,d,h)=>cover.push({type,x,z,w,d,h})
 let side=Math.random()<.5?-1:1
 for(const center of [23,0,-23]){
  const z=center+Math.round(random(-2,2)),x=side*Math.round(random(7,28))
  side*=-1
  gates.push({x,z})
  route.push({x,z:z+4},{x,z:z-4})
  for(const dir of [-1,1]){
   const w=50-dir*x-4
   add('fence',x+dir*(4+w/2),z,w,1,3.8)
  }
 }
 const x=Math.round(random(-29,29)),z=-43
 const refuge={x,z,w:14,d:9,h:9,type:'refuge'}
 const door={x,z:z+4.5,w:5,d:.6,h:7,type:'shield'}
 route.push({x,z:-34},{x,z:-42})
 add('safe',x,z-4.5,14,.6,4)
 for(const dir of [-1,1]){
  add('safe',x+dir*6.7,z,.6,9,4)
  add('safe',x+dir*4.65,z+4.5,4.7,.6,4)
 }
 // Reserve a continuous corridor through all gates and the entrance.
 const reserved=o=>route.slice(1).some((end,i)=>obstacle(route[i],end,[o],2.65))
 const clear=o=>!reserved(o)&&!overlaps(o,refuge,2)&&!overlaps(o,{x:0,z:44,w:11,d:5},2)
  &&cover.every(b=>!overlaps(o,b,2.3))
 function place(type,count,dimensions){
  let made=0
  for(let j=0;j<1500&&made<count;j++){
   const [w,d,h]=dimensions(),o={type,x:random(-47+w/2,47-w/2),z:random(-46+d/2,46-d/2),w,d,h}
   if(!clear(o))continue
   cover.push(o);made++
  }
 }
 place('house',17,()=>[random(6,10),random(5,9),random(3.6,6)])
 place('platform',6,()=>[4,3,random(1,1.55)])
 place('crate',11,()=>[2,2,random(1.2,2.1)])
 place('pine',24,()=>[.86,.86,random(7,13)])
 place('rock',14,()=>[1.6,1.6,random(.5,.85)])
 for(let i=0;i<600&&pits.length<10;i++){
  const o={x:random(-44,44),z:random(-38,40),w:1.7,d:1.7}
  if(!overlaps(o,refuge,2)&&!reserved(o)&&cover.every(b=>!overlaps(o,b,.25))&&pits.every(([x,z])=>Math.hypot(o.x-x,o.z-z)>5))pits.push([o.x,o.z])
 }
 return {cover,pits,gates,refuge,route,door}
}
module.exports={generate,overlaps}
