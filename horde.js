'use strict'
// Server-only steering memory. No path data is sent to players.
const brains=new WeakMap()
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function brain(m){
 if(!brains.has(m))brains.set(m,{target:null,delay:0,route:[],retry:0})
 return brains.get(m)
}
function target(m,live){
 const b=brain(m)
 let chosen=null,best=Infinity
 for(const p of live){
  if(p.hp<=0)continue
  const d=distance(m,p)
  // Missing health offsets up to 18 metres. Stick to close fights.
  const cost=d-18*(1-p.hp/100)-(p===b.target?2:0)-(d<1.5?20:0)
  if(cost<best){best=cost;chosen=p}
 }
 if(b.target!==chosen){
  b.target=chosen;b.route=[];b.delay=0;b.grouped=false;b.ready=false
 }
 return chosen
}
// Slab intersection against expanded footprints, including the mob radius.
function obstacle(a,b,blocks,r){
 const dx=b.x-a.x,dz=b.z-a.z
 let first=Infinity,hit=null
 for(const o of blocks){
  const x=o.x-a.x,z=o.z-a.z,w=o.w/2+r,h=o.d/2+r
  if(x-w>Math.max(0,dx)||x+w<Math.min(0,dx)||z-h>Math.max(0,dz)||z+h<Math.min(0,dz))continue
  let lo=0,hi=1
  if(dx){lo=Math.max(lo,(x-Math.sign(dx)*w)/dx);hi=Math.min(hi,(x+Math.sign(dx)*w)/dx)}
  if(dz){lo=Math.max(lo,(z-Math.sign(dz)*h)/dz);hi=Math.min(hi,(z+Math.sign(dz)*h)/dz)}
  if(lo<=hi&&lo<first){first=lo;hit=o}
 }
 return hit
}
// Search only the corners of obstacles that interrupt the route.
// Destructible barricades are left to the normal attack system.
function plan(m,goal,cover,r){
 const open=[{p:m,cost:0,rank:0,path:[]}],seen=new Map()
 for(let n=0;open.length&&n<96;n++){
  open.sort((a,b)=>b.rank-a.rank)
  const node=open.pop(),o=obstacle(node.p,goal,cover,r)
  if(!o)return node.path
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const p={x:o.x+sx*(o.w/2+r+.22),z:o.z+sz*(o.d/2+r+.22)}
   const cost=node.cost+distance(node.p,p),key=p.x+','+p.z
   if((seen.get(key)??Infinity)<=cost||obstacle(node.p,p,cover,r))continue
   seen.set(key,cost)
   open.push({p,cost,rank:cost+distance(p,goal),path:node.path.concat(p)})
  }
 }
 return []
}
function steer(m,t,mobs,cover,r,dt){
 const b=brain(m),d=distance(m,t),lured=!t.hp
 b.retry-=dt
 if(b.goal!==t){b.goal=t;b.route=[];b.retry=0}
 // If a player hugs cover, the centre of a wider attacker cannot
 // reach their coordinates. Project the destination onto the free side.
 let destination=t
 for(const o of cover){
  const ax=t.x-o.x,az=t.z-o.z
  const x=o.w/2+r+.03-Math.abs(ax),z=o.d/2+r+.03-Math.abs(az)
  if(x>0&&z>0){
   destination=x<z?{x:t.x+(Math.sign(ax)||1)*x,z:t.z}:{x:t.x,z:t.z+(Math.sign(az)||1)*z}
   break
  }
 }
 const block=obstacle(m,destination,cover,r-.00001)
 if(!block)b.route=[]
 else{
  while(b.route.length&&distance(m,b.route[0])<.09)b.route.shift()
  if(b.retry<=0||!b.route.length||obstacle(m,b.route[0],cover,r-.00001)){
   b.route=plan(m,destination,cover,r-.00001);b.retry=.9
  }
 }
 const aim=b.route[0]||destination
 const len=distance(m,aim)||.001
 let x=(aim.x-m.x)/len,z=(aim.z-m.z)/len
 let sx=0,sz=0,pack=0,cx=0,cz=0
 for(const o of mobs){
  if(o===m||o.hp<=0)continue
  const ax=o.x-m.x,az=o.z-m.z,q=ax*ax+az*az
  if(q>36)continue
  const gap=r+(o.type==='boss'?.84:.36)+.2
  if(q<gap*gap){
   const l=Math.sqrt(q)||.001,f=(gap-l)/gap
   sx-=q?ax/l*f:(m.id<o.id?1:-1);sz-=az/l*f
  }
  if(o.type==='walker'&&brain(o).target===t){cx+=ax;cz+=az;pack++}
 }
 // Briefly collect around nearby walkers, then commit to the rush.
 if(!lured&&m.type==='walker'&&!block&&d>3&&d<15&&pack){
  x+=cx/pack*.075;z+=cz/pack*.075
  if(!b.grouped&&d<9){b.grouped=true;b.gather=.35+(m.id%5)*.1}
 }
 let pace=1
 if(b.gather>0){
  b.gather-=dt
  if(!lured&&!block&&d>3&&pack)pace=.4
 }
 if(!block){
  const push=Math.max(1,Math.hypot(sx,sz)/.7)
  x+=sx/push;z+=sz/push
 }
 const norm=Math.hypot(x,z)||1
 return {x:x/norm,z:z/norm,pace,limit:len}
}
function windup(m,dt,inReach){
 const b=brain(m)
 if(!inReach){b.delay=0;b.ready=false;return false}
 if(b.ready)return true
 b.delay+=dt
 b.ready=b.delay>=.27+(m.id%6)*.065
 return b.ready
}
module.exports={target,obstacle,steer,windup}
