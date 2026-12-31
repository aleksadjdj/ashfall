'use strict'
const http=require('http'),os=require('os'),fs=require('fs'),{WebSocketServer}=require('ws')
const score=require('./score'),horde=require('./horde')
let epoch=0,speed=1,song=null
const port=Number(process.env.PORT)||3000
const access=require('./access')
const server=http.createServer((req,res)=>{
 if(!access.gate(req,res))return
 const track=/^\/track\/\d+$/.test(req.url)&&score.tracks[Number(req.url.slice(7))]
 if(track?.file){
  if(track.browserTiming)res.setHeader('X-Analyze-Tempo','1')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type',track.mime||'audio/ogg')
  fs.createReadStream(track.file).on('error',()=>res.destroy()).pipe(res)
  return
 }
 const path={'/':'index.html','/game.js':'game.js','/three.js':'three.js'}[req.url]
 if(typeof path!=='string')return res.writeHead(404).end()
 res.setHeader('Content-Type',path.endsWith('js')?'text/javascript':'text/html')
 fs.createReadStream(__dirname+'/public/'+path).pipe(res)
})
const sockets=new WebSocketServer({server,maxPayload:16384,verifyClient:({req})=>req.url==='/'&&!!access.originOK(req)&&access.authorized(req)})
server.listen(port,'0.0.0.0',()=>console.log('Ashfall listening on port',port))
const players=new Map(),rand=Math.random,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(x,m,M)=>Math.max(m,Math.min(M,x))
// The host publishes a single layout to all clients on each level change.
const town=require('./town')
let cover,trees,pits,map,nav,layoutId=0
function layout(){
 map=town.generate();layoutId++
 cover=map.cover;pits=map.pits
 nav=cover.filter(b=>b.type!=='safe').concat(map.refuge)
 trees=nav.filter(b=>['pine','house','refuge','fence','cliff','river'].includes(b.type))
}
function safe(p){return Math.abs(p.x-map.refuge.x)<6.4&&p.z<map.door.z-.05&&p.z>map.refuge.z-map.refuge.d/2}
function inside(x,z,r){return town.overlaps({x,z,w:r*2,d:r*2},map.refuge)}
layout()
function mapData(){return JSON.stringify({...map,layoutId})}
let phase='lobby',level=1,total=150,kills=0,spawned=0,time=0,wait=0,next=0,id=0,mobs=[],build=[],items=[],events=[],blocks=cover
const guns=[[12,.26,42,1,1.1],[60,.085,19,1,1.8],[8,.78,23,10,1.6]]
const kinds={alien:[88,2.1,10,2.12],spitter:[76,1.95,8,1.85],walker:[66,2.45,10,1.85],burst:[95,1.95,18,2.1],witch:[140,1.25,18,2.2],stinker:[85,1.5,7,1.85],stitcher:[110,1.6,12,2],runner:[41,4.85,7,1.65],crawler:[34,2.4,9,.58],boss:[2600,4.4,24,4.8],hound:[38,4.5,9,1.05]}
const team=()=>[...players.values()]
function refill(p){
 Object.assign(p,{y:0,vy:0,jumpPressed:false,hp:100,ammo:guns.map(g=>g[0]),shove:null,gear:[0,0,0,4,4,5,3,8,3],grenades:3,grenadeAt:0,sawEnd:-10,sawPulse:0,gun:0,cd:0,reload:0,down:0,fire:false,slow:0,effects:{},lastHit:"",fallen:0,standAt:0,immuneUntil:0,helpId:0})
}
let grace=5,wallTime=0,history=[]
function record(msg){history.unshift(Math.floor(wallTime)+"s  "+msg);history.length=Math.min(4,history.length)}
let musicMode=false,lastFast=false,lastKick=-Infinity,kickAge=99,bossSent=false,elapsedLoop=0,restEnd=0,round=0,rounds=0,breakLeft=0,quota=0,roundLeft=0,roundStart=0
function start(){
 score.reset();level=1;time=0
 for(const p of team()){p.score=0;p.kills=0}
 wave(performance.now())
}
function wave(now){
 layout();blocks=cover;build=[];items=[];events=[];mobs=[]
 grace=5;wallTime=0;history=[];record("Level "+level+" ready")
 epoch=now;speed=1;song=score.position(level,0);wait=0
 total=level===1?150:Math.round(total*1.2)
 musicMode=lastFast=bossSent=false;lastKick=-Infinity;kickAge=99;quota=elapsedLoop=0;spawned=kills=round=breakLeft=0;phase='wave';next=.25
 rounds=song.duration<24?1:Math.max(2,Math.round(song.duration/24))
 const data=mapData()
 for(const ws of players.keys())ws.send(data)
 team().forEach((p,i)=>{
  refill(p);p.x=i*2-3;p.z=map.route[0].z;p.k=0;p.hold=false;p.levelScore=0;p.levelKills=0
 })
}
function intermission(now){
 phase='rest';restEnd=now+10000;wait=10;song=null;speed=1
 mobs=[];items=[];events=[]
 for(const p of team()){p.fire=p.hold=false;p.k=0}
}
sockets.on('connection',(ws,req)=>{
 ws.on('error',()=>{})
 ws.send(mapData())
 let p
 ws.on('message',raw=>{
 let m;try{m=JSON.parse(raw)}catch{return}
 if(!m||typeof m!=='object')return
 if(!p){
 if(typeof m.join!=='string')return
 if(players.size>=4)return ws.close(4000,'Squad full')
 p={id:++id,name:m.join.replace(/[^a-z0-9 _-]/gi,'').trim().slice(0,14)||'Scout',x:0,z:map.route[0].z,a:0,b:0,k:0,score:0,kills:0,levelKills:0,levelScore:0}
 refill(p);players.set(ws,p);ws.send(JSON.stringify({you:p.id}));return
 }
 if(typeof m.tempo==='string'){
  const track=Number.isInteger(m.index)&&score.tracks[m.index]
  if(track?.browserTiming&&/^[0-4]+$/.test(m.tempo)&&Math.abs(m.tempo.length-Math.ceil(track.duration/2))<=1){
   track.cues=Array.from(m.tempo,(code,i)=>[2*i,[65,90,120,145,180][code]])
   track.browserTiming=false
   console.log('Tempo ready:',track.title)
  }
  return
 }
 if(phase==='rest')return
 if(m.start&&(phase==='lobby'||phase==='lost'))start()
 if(m.assist===true&&p.hp&&!p.fallen){
  const other=nearby(p)
  if(other){stand(other);record(p.name+' helped '+other.name)}
 }
 if(p.fallen)return
 if(![m.a,m.b,m.k,m.g].every(Number.isFinite))return
 p.a=m.a%6.283185307179586;p.b=clamp(m.b,-1.5,1.5);p.k=m.k&63
 const g=clamp(m.g|0,0,9)
 if(g!==p.gun){p.reload=0;p.gun=g;p.fire=false}
 p.hold=!!m.hold&&g===1;p.last=Date.now()
 if(m.grenade===true&&g===1&&p.hp&&!safe(p)&&p.grenades&&wallTime>=p.grenadeAt&&(phase==='wave'||phase==='boss')){
  const [x,y,z]=dir(p)
  items.push({id:++id,type:'grenade',owner:p.id,x:p.x,y:p.y+1.5,z:p.z,vx:x*24,vy:y*24+3,vz:z*24,g:14,life:3.8})
  p.grenades--;p.grenadeAt=wallTime+.55
  events.push(['thump',p.id])
 }
 if(m.jump&&p.hp)p.jumpPressed=true
 if(m.fire)p.fire=true
 if(m.r&&g<3&&p.ammo[g]<guns[g][0]&&!p.reload)p.reload=guns[g][4]
 })
 ws.on('close',()=>{players.delete(ws)
 if(p){build=build.filter(b=>b.type!=='turret'||b.owner!==p.id);blocks=cover.concat(build)}
 if(!players.size)phase='lobby'})
})
function spawn(type){
 const a=rand()*Math.PI*2
 let [hp,speed,dmg,h]=kinds[type]
 // Keep the fastest special enemies controllable during blast beats.
 speed*=type==='runner'?1.2:type==='boss'||type==='witch'?1.25:1.4
 if(type==='boss')hp*=Math.sqrt(players.size)
 const live=team().filter(p=>p.hp&&!safe(p)),anchor=live[Math.floor(rand()*live.length)]
 if(!anchor)return
 let x,z,found=false
 for(let i=0;i<100;i++){
  const angle=a+i*2.4,radius=(type==='spitter'?12:type==='alien'?17:18)+rand()*6
  x=anchor.x+radius*Math.sin(angle);z=anchor.z+radius*Math.cos(angle)
  if(Math.max(Math.abs(x),Math.abs(z))>73||inside(x,z,1.2)||coll(x,z,1)||live.some(p=>dist({x,z},p)<10)||mobs.some(m=>dist({x,z},m)<1.5))continue
  if(i<35&&map.gates.some(g=>(anchor.z-g.z)*(z-g.z)<0))continue
  found=true;break
 }
 if(!found)return
 mobs.push({...(type==='boss'?{y:0,jumpCD:.5+rand()*2}:{}),id:++id,type,x,z,hp,max:hp,speed,dmg,h,a:0,cd:0})
 return true
}
function coll(x,z,r){return blocks.find(o=>Math.abs(o.x-x)<o.w/2+r&&Math.abs(o.z-z)<o.d/2+r)}
function move(p,x,z,r=.32){
 let a=clamp(p.x+x,-74.6,74.6),b=clamp(p.z+z,-74.6,74.6)
 const blocked=(x,z)=>p.vy===undefined?(inside(x,z,r)||coll(x,z,r)):blocks.some(o=>
  (o.type==='pine'||o.type==='river'||o.h>p.y+.001)&&Math.abs(o.x-x)<o.w/2+r&&Math.abs(o.z-z)<o.d/2+r)
 if(!blocked(a,p.z))p.x=a
 if(!blocked(p.x,b))p.z=b
}
function dir(p){return [Math.sin(p.a)*Math.cos(p.b),Math.sin(p.b),-Math.cos(p.a)*Math.cos(p.b)]}
function ray(p,y,v,o,w,h,d,base=0){
 let lo=0,hi=145
 for(const [delta,s,i] of [[o.x-p.x,w,0],[base+h/2-y,h,1],[o.z-p.z,d,2]]){
 if(Math.abs(v[i])<1e-7){if(Math.abs(delta)>s/2)return Infinity;continue}
 const a=(delta-s/2)/v[i],b=(delta+s/2)/v[i]
 lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
 if(lo>hi)return Infinity
 }
 return lo
}
const ailments={
 walker:['slow',2],runner:['fatigue',3],hound:['bleed',3],crawler:['cripple',2.5],
 alien:['shock',3],spitter:['poison',5],stinker:['choke',3],burst:['concussion',3],
 witch:['curse',5],stitcher:['snare',1.8],boss:['stagger',1.5]
}
function afflict(p,type){
 if(!p.hp||safe(p)||!ailments[type])return
 const [name,duration]=ailments[type]
 p.lastHit=type
 p.effects[name]=duration
 movementPenalty(p)
}
function movementPenalty(p){
 const e=p.effects
 p.slow=Math.max(e.snare||0,e.slow||0,e.cripple||0,e.stagger||0)
 return e.snare?.4:e.stagger?.5:e.cripple?.55:e.slow?.7:1
}
function cleanse(p){p.effects={};p.slow=0;p.shove=null}
function decay(p,dt){
 for(const [key,left] of Object.entries(p.effects)){
  if(key==='poison'||key==='bleed')hurt(p,Math.min(dt,left)*(key==='poison'?2:1.5))
  if(!p.hp)return
  if(left<=dt)delete p.effects[key]
  else p.effects[key]-=dt
 }
}
function nearby(p){
 if(!p.hp||p.fallen||safe(p))return
 return team().filter(q=>q.hp&&q.fallen&&Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<=3&&!horde.obstacle(p,q,blocks,0))
  .sort((a,b)=>dist(p,a)-dist(p,b))[0]
}
function stand(p){
 p.fallen=p.standAt=0
 p.immuneUntil=wallTime+10
}
function trip(p,m,roll=rand()){
 if(!p.hp||safe(p)||p.fallen||wallTime<p.immuneUntil||roll>=(m.type==='boss'?.35:.12))return
 p.standAt=wallTime+2.5;p.fallen=2.5
 p.fire=p.hold=p.jumpPressed=false;p.k=0
 p.shove={x:Math.sin(m.a),z:-Math.cos(m.a),left:.24}
 record(p.name+' knocked down')
}
function hurt(p,n,enemy=false,source){
 if(!p.hp||safe(p))return
 if(enemy&&p.hp>0)events.push(['impact',p.id,Math.min(n,p.hp),enemy,source?.x,source?.z])
 p.hp=Math.max(0,p.hp-n);if(!p.hp){p.down=12;stand(p);cleanse(p)}else afflict(p,enemy)}
function hit(m,n,owner){
 if(m.hp<=0)return
 m.hp-=n;events.push(['blood',m.x,(m.y||0)+m.h*.57,m.z,m.hp<=0?35:10])
 if(m.hp>0)return
 const p=team().find(p=>p.id===owner);if(p){
  const points=m.type==='boss'?250:m.type==='walker'?10:25
  p.score+=points;p.levelScore+=points;p.kills++;p.levelKills++;kills++
  events.push(['kill',p.id])
 }

 if(m.type==='burst')blast(m,4,90,owner,19)
 if(m.type==='stinker')zone(m,'gas',6,3.5)
 if(rand()<.095)zone(m,'supply',30,1)
}
function zone(o,type,life,r,owner){items.push({id:++id,x:o.x,z:o.z,y:.1,type,life,r,owner})}
function blast(o,r,n,owner,friendly=0){
 events.push(['boom',o.x,.65,o.z,100])
 for(const m of mobs)if(n&&m.hp>0&&dist(m,o)<r)hit(m,n,owner)
 for(const p of team())if(p.hp&&dist(p,o)<r&&friendly)hurt(p,friendly,o.type,o)
 for(const b of build)if(dist(b,o)<r)b.hp-=friendly
}
// Transform the ray into the dog's frame so a side shot can hit its long body.
function houndHit(p,y,v,m){
 const c=Math.cos(m.a),s=Math.sin(m.a),x=p.x-m.x,z=p.z-m.z
 const local={x:c*x+s*z,z:-s*x+c*z}
 const direction=[c*v[0]+s*v[2],v[1],-s*v[0]+c*v[2]]
 const body=ray(local,y,direction,{x:0,z:0},.56,.7,1.16,.1)
 const head=ray(local,y,direction,{x:0,z:-.7},.46,.46,.58,.56)
 return [body,head]
}
function shot(p,y,v,n){
 let t=v[1]<0?Math.min(145,-y/v[1]):145,target,head
 for(const b of blocks) if(b!==p)t=Math.min(t,ray(p,y,v,b,b.w,b.h,b.d))
 for(const m of mobs)if(m.hp>0){
 const w=m.type==='crawler'?.85:m.h*.47
 const [l,u]=m.type==='hound'?houndHit(p,y,v,m):[
  ray(p,y,v,m,w,m.h*.68,w,m.y||0),ray(p,y,v,m,w*.81,m.h*.32,w*.81,(m.y||0)+m.h*.68)]
 if(Math.min(l,u)<t){t=Math.min(l,u);target=m;head=u<=l}
 }
 events.push(['line',p.x,y,p.z,p.x+t*v[0],y+t*v[1],p.z+t*v[2],p.id,!!target])
 if(target)hit(target,n*(head?2:1),p.id)
}
function cut(p){
 if(p.gun!==9||wallTime>=p.sawEnd||wallTime<p.sawPulse)return
 p.sawPulse=Math.max(wallTime,p.sawPulse)+.095
 for(const m of mobs){
  const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz)
  if(m.hp<=0||d>2.65||(m.y||0)>p.y+2||(m.y||0)+m.h<p.y)continue
  if(dx*Math.sin(p.a)-dz*Math.cos(p.a)<d*.5||horde.obstacle(p,m,blocks,.01))continue
  hit(m,32,p.id)
 }
}
function use(p){
 let g=p.gun,v=dir(p)
 if(g<3){
 let [cap,cd,n,count,reload]=guns[g]
 if(!p.ammo[g]){p.reload=reload;return}
 p.ammo[g]--;p.cd=cd
 for(let i=0;i<count;i++)shot(p,p.y+1.62,i?v.map(x=>x+(rand()-.5)*.17):v,n)
 if(!p.ammo[g])p.reload=reload
 return
 }
 if(g===9){
  if(wallTime>=p.sawEnd+10){p.sawEnd=wallTime+4;p.sawPulse=wallTime}
  return
 }
 if(!p.gear[g])return
 if(g===8){if(p.hp===100)return;p.hp=Math.min(100,p.hp+(p.effects.curse?30:60))}
 else if(g<6){
 items.push({id:++id,type:['pipe','fuel','flare'][g-3],x:p.x,y:p.y+1.62,z:p.z,v:v.map(x=>x*16),life:2.5,owner:p.id})
 }else{
 let x=Math.round(p.x+3*Math.sin(p.a)),z=Math.round(p.z-3*Math.cos(p.a)),w=g===6?1:3,d=1
 if(Math.abs(v[0])>Math.abs(v[2]))[w,d]=[d,w]
 if(inside(x,z,5)||map.gates.some(g=>dist(g,{x,z})<5)||Math.max(Math.abs(x),Math.abs(z))>73||coll(x,z,Math.max(w,d)/2+.05)||[...team(),...mobs].some(o=>dist({x,z},o)<Math.max(w,d)/2+.4||o.jump&&dist({x,z},o.jump)<Math.max(w,d)/2+1.3))return
 build.push({x,z,w,d,h:g===6?1.3:1.55,type:g===6?'turret':'wall',hp:g===6?160:300,owner:p.id,cd:0,a:p.a})
 blocks=cover.concat(build)
 }
 p.gear[g]--;p.cd=.45
}
// Lock the warning to a world position so a player can dodge after the cue.
function leap(m,t,dt){
 m.jumpCD-=dt
 if(m.recover>0){m.recover-=dt;return true}
 if(!m.jump){
  const d=dist(m,t)
  if(m.jumpCD>0||d<4||d>19)return false
  const land={x:t.x,z:t.z}
  // Avoid landing inside cover. Never jump through a tree.
  for(let i=0;i<12&&coll(land.x,land.z,.85);i++){
   land.x+=(m.x-t.x)*.25/d;land.z+=(m.z-t.z)*.25/d
  }
  if(inside(land.x,land.z,1)||coll(land.x,land.z,.85)||horde.obstacle(m,land,trees,.84))return false
  m.jump={...land,fromX:m.x,fromZ:m.z,elapsed:0}
  events.push(['warn',land.x,0,land.z])
 }
 const j=m.jump
 j.elapsed+=dt
 if(j.elapsed<.95)return true
 const u=Math.min(1,(j.elapsed-.95)/.78)
 m.x=j.fromX+(j.x-j.fromX)*u;m.z=j.fromZ+(j.z-j.fromZ)*u
 m.y=4*5.4*u*(1-u)
 if(u<1)return true
 events.push(['boom',m.x,.25,m.z,60])
 for(const p of team()){
  const d=dist(m,p)
  if(!p.hp||safe(p)||d>3.6||horde.obstacle(m,p,cover,0))continue
  const a=d>.05?Math.atan2(p.x-m.x,p.z-m.z):m.a
  hurt(p,38,'boss',m)
  p.shove={x:Math.sin(a),z:Math.cos(a),left:.36}
 }
 for(const b of build)if(dist(m,b)<4)b.hp-=170
 delete m.jump;m.y=0;m.jumpCD=m.hp<m.max*.35?3.6:6;m.recover=.68;m.cd=.8
 return true
}
// Vertical movement is simulated on the host, including step-off and landing.
function floorAt(p){
 let floor=0
 for(const o of blocks)if(o.type!=='pine'&&o.type!=='river'&&o.h<=p.y+.001&&
  Math.abs(p.x-o.x)<o.w/2+.32&&Math.abs(p.z-o.z)<o.d/2+.32)floor=Math.max(floor,o.h)
 return floor
}
function vertical(p,dt){
 const floor=floorAt(p)
 if(p.jumpPressed&&!p.effects.cripple&&p.vy===0&&Math.abs(p.y-floor)<.001)p.vy=8.6
 p.jumpPressed=false
 p.y+=p.vy*dt-10*dt*dt;p.vy-=20*dt
 if(p.y<=floor){p.y=floor;p.vy=0}
}
function fireAt(m,t,d,dt){
 const acid=m.type==='spitter',range=acid?15:24
 if(!t.hp||d>range||d<2){m.aimTime=0;return false}
 const y=acid?1.46:1.35,dy=t.y+.94-y
 const v=[(t.x-m.x)/d,dy/d,(t.z-m.z)/d]
 if(blocks.some(o=>ray(m,y,v,o,o.w,o.h,o.d)<d)){m.aimTime=0;return false}
 if(m.cd<=0){
  m.aimTime=(m.aimTime||0)+dt
  if(m.aimTime>=(acid?.65:.45)){
   const speed=acid?10:16,g=acid?6:0
   items.push({id:++id,type:acid?'spit':'bolt',x:m.x,y,z:m.z,
    vx:v[0]*speed,vy:v[1]*speed+g*d/(2*speed),vz:v[2]*speed,g,life:3})
   events.push(['launch',m.x,y,m.z,acid?1:0])
   m.cd=acid?3.6:2.35;m.aimTime=0
  }
 }
 return d<(acid?12:19)||m.aimTime>0
}
// Commit to a fixed point before release so sidestepping works at any tempo.
function throwRock(m,t,d,dt){
 m.rockCD=(m.rockCD||0)-dt
 if(!m.windup){
  if(m.jump||m.recover>0||m.rockCD>0||d<9||d>29||horde.obstacle(m,t,trees,.25))return false
  m.windup={x:t.x,z:t.z,y:t.y+.85,left:1.25}
  events.push(['warn',t.x,0,t.z]);record('Warden aiming rock')
 }
 const goal=m.windup
 m.a=Math.atan2(goal.x-m.x,m.z-goal.z)
 if((goal.left-=dt)>0)return true
 const flight=.85+dist(m,goal)/40,g=13,y=4.9
 items.push({type:'boulder',id:++id,x:m.x,y,z:m.z,goal,
  vx:(goal.x-m.x)/flight,vz:(goal.z-m.z)/flight,vy:(goal.y-y)/flight+g*flight/2,g,life:3})
 delete m.windup
 m.rockCD=7;m.recover=.55;m.jumpCD=Math.max(1.6,m.jumpCD)
 return true
}
function projectile(o,dt){
 const radius=o.type==='boulder'?.48:0
 const v=[o.vx,o.vy-o.g*dt/2,o.vz]
 let stop=v[1]<0?Math.min(dt,(radius-o.y)/v[1]):dt,victim,wall
 let impact=stop<dt
 for(const b of [...blocks,map.door]){
  const t=ray(o,o.y,v,b,b.w+.1+2*radius,b.h+.05+radius,b.d+.1+2*radius)
  if(t<=stop){stop=t;wall=b;impact=true}
 }
 if(o.type==='grenade'){
  for(const m of mobs)if(m.hp>0){
   const t=ray(o,o.y,v,m,1,m.h,1,m.y||0)
   if(t<stop){stop=t;impact=true}
  }
 }else for(const p of team())if(p.hp&&!safe(p)){
  const t=ray(o,o.y,v,p,.77+2*radius,1.88+2*radius,.77+2*radius,p.y-radius)
  if(t<stop){stop=t;victim=p;impact=true}
 }
 o.x+=v[0]*stop;o.y+=v[1]*stop;o.z+=v[2]*stop;o.vy-=o.g*dt
 if(o.type==='grenade'){
  if(impact||o.life<=0){
   o.life=0
   events.push(['boom',o.x,o.y,o.z,72])
   for(const m of mobs)if(m.hp>0&&Math.hypot(o.x-m.x,o.z-m.z,o.y-(m.y||0)-m.h/2)<=5)hit(m,210,o.owner)
  }
  return
 }
 if(!impact)return
 if(radius){
  o.life=0
  events.push(['break',o.x,o.y,o.z,32])
  if(wall?.hp)wall.hp-=85
  if(victim){
   hurt(victim,28,'boulder',o)
   afflict(victim,'boss')
   const speed=Math.hypot(o.vx,o.vz)||1
   victim.shove={x:o.vx/speed,z:o.vz/speed,left:.31}
   record(victim.name+' hit by rock')
  }
  return
 }
 const acid=o.type==='spit'
 if(victim)hurt(victim,acid?8:11,acid?'spitter':'alien',o)
 else if(wall?.hp)wall.hp-=acid?16:20
 if(acid&&(!wall||o.y>=wall.h)){
  const h=wall?.h??(victim?floorAt(victim):0)
  items.push({id:++id,type:'acid',x:o.x,z:o.z,y:h+.035,r:1.75,life:3})
 }
 o.life=0
}

function rush(){
 return song?.bpm>=160?1+.38*clamp((speed-1)/.8,0,1):1
}
function tick(dt=.05){
 if(phase!=='wave'&&phase!=='boss')return
 time+=dt
 for(const p of team()){
 if(Date.now()-p.last>500)p.k=p.hold=p.fire=0
 if(!p.hp){p.fire=false;if((p.down-=dt)<=0){p.hp=65;p.y=p.vy=0;p.jumpPressed=false;const mate=team().find(q=>q!==p&&q.hp&&!safe(q));p.x=mate?.x??0;p.z=mate?.z??map.route[0].z;p.y=mate?.y??0}continue}
 vertical(p,dt)
 if(p.shove){
  const v=p.shove,step=Math.min(dt,v.left)*23*v.left/.36
  for(let i=0;i<6;i++)move(p,v.x*step/6,v.z*step/6)
  if((v.left-=dt)<=0)p.shove=null
 }
 let dx=!!(p.k&8)-!!(p.k&4),dz=!!(p.k&1)-!!(p.k&2),s=movementPenalty(p)*(p.k&16&&!p.effects.fatigue&&!p.effects.choke?6:4)*rush()*dt/(Math.hypot(dx,dz)||1)
 move(p,(Math.cos(p.a)*dx+Math.sin(p.a)*dz)*s,(Math.sin(p.a)*dx-Math.cos(p.a)*dz)*s)
 if(safe(p)){if(p.fallen)stand(p);cleanse(p);p.fire=p.hold=false;continue}
 decay(p,dt)
 if(!p.hp||p.fallen)continue
 movementPenalty(p)
 p.cd-=dt*(p.effects.shock?.55:1)
 if(p.reload>0&&(p.reload-=dt*(p.effects.concussion?.5:1))<=0)p.ammo[p.gun]=guns[p.gun][0]
 if((p.fire||p.hold)&&p.cd<=0&&p.reload<=0)use(p)
 cut(p)
 p.fire=false
 }
 if(!breakLeft&&(!musicMode||roundLeft>0)&&spawned<quota&&mobs.length<52+players.size*12&&(next-=dt)<=0){
  const slot=spawned%20
  const roster=['walker','walker','alien','walker','spitter','runner','walker','walker','hound','hound',
   'walker','burst','walker','crawler','walker','witch','walker','stitcher','stinker','walker']
  if(spawn(roster[slot]))spawned++
  // Fit larger waves into the available song time even during breakdowns.
  next+=Math.min((musicMode?.16:.29)/(1+.26*(players.size-1)),.85*roundLeft*speed/Math.max(1,quota-spawned))
 }
 for(const o of [...items]){
 o.life-=dt
 if(o.type==='bolt'||o.type==='spit'||o.type==='boulder'||o.type==='grenade'){projectile(o,dt);continue}
 if(o.v){
 o.v[1]-=14*dt
 const x=o.x+o.v[0]*dt,z=o.z+o.v[2]*dt,b=coll(x,z,.1)
 if((b&&b.h>o.y)||Math.max(Math.abs(x),Math.abs(z))>74.6)o.v[0]=o.v[2]=0
 else{o.x=x;o.z=z}
 o.y=Math.max(.1,o.y+o.v[1]*dt)
 if(o.y<=.1||o.life<=0){
 delete o.v
 if(o.type==='fuel'){zone(o,'fire',8,4,o.owner);blast(o,3,65,o.owner);o.life=0}
 if(o.type==='flare')o.life=14
 }
 }
 if(o.type==='pipe'&&o.life<=0)blast(o,6,260,o.owner)
 if(o.type==='fire')for(const m of mobs)if(dist(o,m)<o.r)hit(m,80*dt,o.owner)
 for(const p of team())if(p.hp&&!safe(p)&&dist(p,o)<o.r){
 if(o.type==='acid'&&Math.abs(p.y-o.y)<.32)hurt(p,7*dt)
 if(o.type==='gas'){hurt(p,7*dt);afflict(p,'stinker')}
 if(o.type==='supply'&&o.life>0){p.hp=Math.min(100,p.hp+(p.effects.curse?12.5:25));p.gear[[3,4,5,7,8][Math.floor(rand()*5)]]++;o.life=0}
 }
 }
 items=items.filter(o=>o.life>0)
 for(const b of build)if(b.type==='turret'&&(b.cd-=dt)<=0){
 let m=mobs.filter(m=>m.hp>0&&dist(m,b)<14).sort((a,c)=>dist(a,b)-dist(c,b))[0]
 if(m){b.a=Math.atan2(m.x-b.x,b.z-m.z);shot(b,1.33,dir({a:b.a,b:Math.atan2((m.y||0)+m.h*.55-1.33,dist(m,b))}),15);b.cd=.35}
 }
 const live=team().filter(p=>p.hp&&!safe(p))
 for(const m of mobs){
 if(m.hp<=0)continue
 m.cd-=dt
 if(!live.length)break
 let t=horde.target(m,live)
 if(!t)break
 const lure=items.find(o=>['pipe','flare'].includes(o.type)&&dist(o,m)<14)
 if(lure&&m.type!=='boss')t=lure
 let d=dist(m,t)||.01,dx=(t.x-m.x)/d,dz=(t.z-m.z)/d
 m.a=Math.atan2(dx,-dz)
 let boss=m.type==='boss',r=boss?.84:.36,s=m.speed*dt
 if(boss&&(throwRock(m,t,d,dt)||leap(m,t,dt)))continue
 if((m.type==='alien'||m.type==='spitter')&&fireAt(m,t,d,dt))continue
 if(m.type==='hound'){
  if(t.hp&&d<10&&!m.alert){events.push(['snarl',m.x,.7,m.z]);m.alert=true}
  if(d>14)m.alert=false
  if(d<5&&d>1.3)s*=1.18
 }
 if(m.type==='witch'&&(d<9||m.hp<m.max))m.rage=true
 if(m.type==='walker')s*=1+.95*clamp((speed-1)/.8,0,1)
 if(m.rage)s*=3.35
 if(m.type==='stitcher'&&d<8&&d>2&&t.hp&&m.cd<=0&&!blocks.some(b=>ray(m,1,[dx,0,dz],b,b.w,b.h,b.d)<d)){
 afflict(t,'stitcher');move(t,-dx*.55,-dz*.55);m.cd=3;events.push(['line',m.x,1,m.z,t.x,1,t.z,-1])
 }
 // A blocking barricade takes priority over reaching through it.
 const barrier=horde.obstacle(m,t,build,r)
 if(barrier&&barrier.hp>0&&Math.hypot(Math.max(0,Math.abs(m.x-barrier.x)-barrier.w/2),Math.max(0,Math.abs(m.z-barrier.z)-barrier.d/2))<r+.55){
  if(m.cd<=0){barrier.hp-=boss?150:36;m.cd=.6}
  continue
 }
 const close=(t.y||0)<(boss?3:m.type==='hound'?.65:1.05)&&d<(boss?2:1.22)&&!horde.obstacle(m,t,blocks,0)
 const ready=horde.windup(m,dt,close&&!!t.hp)
 if(close){
 if(ready&&t.hp&&m.cd<=0){
 if(m.type==='burst'){hit(m,999,0);continue}
 hurt(t,m.dmg,m.type,m);trip(t,m);m.cd=m.type==='hound'?.85:1
 if(m.type==='stinker')zone(m,'gas',3,2)
 if(boss)blast(m,3,0,0,6)
 }
 continue
 }
 const heading=horde.steer(m,t,mobs,nav,r,dt)
 dx=heading.x;dz=heading.z;s=Math.min(heading.limit,s*heading.pace)
 m.a=Math.atan2(dx,-dz)
 const b=coll(m.x+dx*s,m.z+dz*s,r)
 if(b&&b.hp!==undefined&&m.cd<=0){b.hp-=boss?150:36;m.cd=.6}
 move(m,dx*s,dz*s,r)
 }
 for(const b of build)if(b.hp<=0)events.push(['break',b.x,.55,b.z,24])
 build=build.filter(b=>b.hp>0);blocks=cover.concat(build);mobs=mobs.filter(m=>m.hp>0)
 const alive=team().filter(p=>p.hp)
 if(!alive.length){phase='lost';return}
 if(alive.every(safe))intermission(performance.now())
}
// Song deadlines use the monotonic clock, independent of the simulation multiplier.
function advance(now){
 if(phase==='lobby'||phase==='lost'){song=null;speed=1;return}
 if(phase==='rest'){
  wait=Math.max(0,(restEnd-now)/1000)
  if(wait>0)return
  level++;wave(now)
 }
 song=score.position(level,(now-epoch)/1000)
 const clock=(now-epoch)/1000
 wallTime=clock;grace=Math.max(0,5-clock)
 for(const p of team())if(p.fallen){
  if(p.standAt<=clock)stand(p)
  else p.fallen=p.standAt-clock
 }
 const track=score.tracks[song.index],cues=track?.cues||[]
 const fast=song.bpm>=160
 // Trigger only on entry into a blast section. Keep enemies, traps and shots alive.
 const musical=!song.silent&&cues.some(c=>c[1]>=160)
 const looped=elapsedLoop!==song.loop
 elapsedLoop=song.loop
 function begin(n){
  round=n;spawned=0;next=.01;record("Wave "+n+" / "+(clock<5.1?"opening":musicMode?"music":"timer"))
  quota=Math.min(80,Math.round((16+4*(players.size-1))*total/150*1.5**(round-1)))
 }
 song.analyzing=!!track?.browserTiming&&!musical&&clock<6
 if(grace>0){
  quota=round=spawned=breakLeft=roundLeft=0
 }else if(musical){
  if(!musicMode)lastFast=false
  musicMode=true;breakLeft=0
  if(!round||(fast&&(!lastFast||looped)&&clock-lastKick>=3)){
   lastKick=clock;begin(round+1)
  }
  kickAge=clock-lastKick
  roundLeft=Math.max(0,8-kickAge)
  lastFast=fast
 }else{
  if(musicMode||looped)round=0
  musicMode=lastFast=false;kickAge=99
  const combat=(song.duration-6*(rounds-1))/rounds
  const number=Math.min(rounds,Math.floor(song.offset/(combat+6))+1)
  if(number!==round)begin(number)
  roundStart=(round-1)*(combat+6)
  roundLeft=Math.max(0,roundStart+combat-song.offset)
  breakLeft=round<rounds&&!roundLeft?roundStart+combat+6-song.offset:0
 }
 if(!grace&&!bossSent&&!breakLeft&&team().some(p=>p.hp&&!safe(p)&&p.z<map.gates[1].z)){
  phase='boss';bossSent=true;record('Warden arrival')
  for(let i=0;i<level;i++)spawn('boss')
 }
 const target=song.bpm>=160?1.8:song.bpm>=140?1.32:song.bpm>=105?1:song.bpm>=80?.72:.45
 speed+=(target-speed)*.22
 if(Math.abs(speed-target)<.001)speed=target
 const steps=Math.ceil(speed)
 for(let i=0;i<steps;i++)tick(.05*speed/steps)
}
setInterval(()=>{
 advance(performance.now())
 const upcoming=score.tracks[score.indexAt(level+1)].title
 for(const p of team()){p.safe=safe(p);p.helpId=nearby(p)?.id||0}
 const data=JSON.stringify({wallTime,grace,history,musicMode,kickAge:Number.isFinite(kickAge)?kickAge:99,quota,spawned,song,upcoming,round,rounds,breakLeft,roundLeft,speed,rush:rush(),phase,level,total,kills,time,wait,players:team(),mobs,build,items,events},(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
 for(const ws of players.keys())if(ws.bufferedAmount<131072)ws.send(data)
 events=[]
},50)
