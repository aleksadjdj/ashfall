import * as T from './three.js'
const $=s=>document.getElementById(s),R=Math.random,C=Math.cos,S=Math.sin,PI=Math.PI
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'}),canvas=renderer.domElement
document.body.prepend(canvas)
T.ShaderChunk.fog_vertex=T.ShaderChunk.fog_vertex.replace('- mvPosition.z','length( mvPosition.xyz )')
const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.035,220)
scene.add(cam);cam.rotation.order='YXZ'
const quality=$('quality'),stats=$('stats')
function resize(){
 const low=quality.value==='low'
 const scale=quality.value==='high'?1:Math.min(low?.68:1,Math.sqrt((low?720000:1440000)/(innerWidth*innerHeight)))
 renderer.setDrawingBufferSize(innerWidth,innerHeight,scale)
 canvas.style.width='100vw';canvas.style.height='100vh'
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
quality.onchange=resize
stats.onchange=()=>{$('fps').hidden=!stats.checked}
onresize=resize;resize()
const cube=new T.BoxGeometry(),mat=new T.MeshLambertMaterial(),color=new T.Color(),obj=new T.Object3D()
function batch(n,material=mat){
 let b=new T.InstancedMesh(cube,material,n);b.count=0;b.frustumCulled=false;scene.add(b);return b
}
const terrain=batch(36000),dyn=batch(14500),glow=batch(7000,new T.MeshBasicMaterial())
let dst=terrain
function box(x,y,z,w,h,d,c,a=0,p=0,B=dst){
 if(B.count>=B.instanceMatrix.count)return
 obj.position.set(x,y,z);obj.rotation.set(p,-a,0,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
 B.setMatrixAt(B.count,obj.matrix);B.setColorAt(B.count++,color.set(c))
}
function upload(b){
 if(!b.count)return
 for(const attr of [b.instanceMatrix,b.instanceColor]){
  if(!attr)continue
  attr.clearUpdateRanges()
  attr.addUpdateRange(0,b.count*attr.itemSize)
  attr.needsUpdate=true
 }
}
const hemi=new T.HemisphereLight(0xffeedc,0xa298b0,1.8),sun=new T.DirectionalLight(0xffc68a,2.1)
scene.add(hemi,sun)
scene.fog=new T.Fog(0x283444,6,38)
const sky=new T.Mesh(new T.SphereGeometry(195,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},edge:{value:scene.fog.color}},
 vertexShader:'varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 pos;uniform vec3 top,edge;void main(){gl_FragColor=vec4(mix(edge,top,smoothstep(0.,.68,normalize(pos).y)),1.);\n#include <colorspace_fragment>\n}'
}))
scene.add(sky)
const orb=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xfff4b0,fog:false}));scene.add(orb)
const pick=a=>a[Math.floor(R()*a.length)]
box(0,-.55,0,240,1,240,0x55573f)
for(let x=-77;x<77;x+=2)for(let z=-77;z<77;z+=2){
 box(x+1,-.11,z+1,2,.22,2,pick([0x64653d,0x64613c,0x595e3a,0x666b43]))
 if(R()<.4)box(x+2*R(),.1,z+2*R(),.09,.2+R()*.2,.1,0x818040)

}
for(let i=0;i<620;i++){
 let a=R()*PI*2,r=79/Math.max(Math.abs(S(a)),Math.abs(C(a)))+R()*34,x=S(a)*r,z=C(a)*r,h=4+R()*10
 box(x,h*.32,z,.62,h*.66,.62,0x402b29)
 for(let j=0;j<5;j++){let w=h*(.44-j*.085);box(x,h*(.44+j*.14),z,w,h*.16,w,pick([0x153a35,0x234537,0x1b3933]))}
}
for(let i=0;i<80;i++){
 let a=i*.28,h=12+R()*24
 for(let j=0;j<4;j++)box(S(a)*135,h*j*.25,C(a)*135,24-5*j,h*.5,24-5*j,j===3&&h>28?0xb4b4ab:0x454659)
}
for(let j=0;j<4;j++)for(let i=-74;i<=74;i+=2){
 let a=j*PI/2,x=i*C(a)-75.5*S(a),z=i*S(a)+75.5*C(a)
 box(x,1,z,.28,2.2,.28,0x45342e)
 for(let y of [.6,1.45])box(x,y,z,2,.22,.16,0x79523b,a)
 if((i+74)%8===0){box(x,2.2,z,.45,.22,.45,0x29242b);box(x,2.5,z,.3,.46,.3,0xffb639,0,0,glow)}
}
const lanterns=glow.count
for(let [x,z] of [[-61,-76],[59,76],[76,-56],[-76,51]]){
 for(let i of [-2,2])for(let j of [-2,2])box(x+i,4,z+j,.5,8,.5,0x433330)
 box(x,8,z,6,1,6,0x783924);box(x,9.5,z,4,2,4,0x382d2d)
 box(x,10,z,4.1,.6,4.1,0xffc45c);box(x,11,z,6,.6,6,0x392a2b)
 box(x,14,z,.14,6,.14,0x2b2d34)
}
// Static details use a shared seed so the same landmarks appear on every PC.
let seed=98761
function scatter(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
let pits=[]
function buildPits(){
for(const [x,z] of pits){
 box(x,.02,z,1.32,.04,1.32,0x241f20,.3)
 for(let j=0;j<10;j++){
  const a=j*PI/5
  box(x+S(a)*.74,.13,z+C(a)*.74,.44,.22+scatter()*.13,.27,j%2?0x494343:0x74655b,a)
 }
 for(const a of [.72,-.72])box(x,.2,z,1.08,.18,.19,0x321d19,a)
}
}
for(let i=0;i<230;i++){
 const x=(scatter()-.5)*142,z=(scatter()-.5)*142
 if(Math.hypot(x,z-4)<3)continue
 for(let j=0;j<4;j++){
  const a=scatter()*6,u=x+scatter()*1.9,v=z+scatter()*1.9
  if(j===0){
   box(u,.08,v,.15,.15,.31,0x99422e,a)
   box(u,.08,v,.16,.16,.12,0xaba483,a)
  }else if(j===1){
   box(u,.045,v,.68,.08,.14,0x67462d,a)
   box(u+.11,.038,v,.48,.07,.12,0x433929,a+.55)
  }else box(u,.018,v,.17+scatter()*.2,.022,.21,j===2?0xbab19a:0x43484a,a)
 }
}
// Small painted decals reuse the same four transparent textures.
const paint=['RUN','09','SOS','X'].map((word,i)=>{
 const board=document.createElement('canvas');board.width=384;board.height=160
 const g=board.getContext('2d')
 g.fillStyle=g.strokeStyle=i%2?'#ff4929':'#ffe6ab'
 g.translate(192,80);g.rotate(-.09);g.transform(1,0,-.19,1,0,0)
 g.font='1000 114px sans-serif';g.textAlign='center';g.fillText(word,0,32)
 g.lineWidth=7;g.beginPath();g.moveTo(-112,46);g.lineTo(131,37);g.stroke()
 for(let j=0;j<18;j++)g.fillRect(scatter()*200-100,42,scatter()*4,scatter()*32)
 g.globalCompositeOperation='destination-out'
 for(let j=0;j<1800;j++)g.fillRect(scatter()*300-150,scatter()*150-75,scatter()*5,scatter()*3)
 const texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.84})
})
const panel=new T.PlaneGeometry()
let tagIndex=0,crateTags=[]
function tag(x,y,z,w,yaw,flat=false){
 const mesh=new T.Mesh(panel,paint[tagIndex++%paint.length])
 mesh.scale.set(w,w*.417,1)
 mesh.position.set(x,y,z);mesh.rotation.set(flat?-PI/2:0,yaw,flat?.3:0)
 scene.add(mesh)
 if(!flat)crateTags.push(mesh)
}
for(const [x,z] of [[-2,-4],[2,11],[15,-1],[-21,1],[1,-30]])tag(x,.026,z,2.65,0,true)
// Draw the expanded back faces only where the opaque teammate mesh ends.
const rim=batch(100,new T.MeshBasicMaterial({side:T.BackSide,transparent:true,opacity:.9,depthWrite:false}))
const aura=batch(100,new T.MeshBasicMaterial({side:T.BackSide,transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending}))
const labels=new Map()
function teammate(p,view,blend,sight){
 const actor=smooth(p,blend),d=Math.hypot(actor.x-view.x,actor.z-view.z)
 if(d>=sight)return
 model({...actor,type:'friend',h:1.9},state.time)
 let label=labels.get(p.id)
 if(!label){
  const board=document.createElement('canvas');board.width=384;board.height=76
  const g=board.getContext('2d')
  g.font='bold 39px monospace';g.textAlign='center';g.lineWidth=9
  g.strokeStyle='#07161f';g.strokeText(p.name,192,45)
  g.fillStyle='#91fff4';g.fillText(p.name,192,45)
  g.beginPath();g.moveTo(180,57);g.lineTo(204,57);g.lineTo(192,72);g.fill()
  const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace
  label=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true}))
  labels.set(p.id,label);scene.add(label)
 }
 label.visible=true
 const width=Math.max(1.5,Math.min(4,d*.26))
 label.scale.set(width,width*.198,1);label.position.set(actor.x,actor.y+(p.fallen?.88:2.13)+width*.095,actor.z)
}
// A shared feathered texture for low, moving banks of mist.
const veil=document.createElement('canvas');veil.width=256;veil.height=64
const ink=veil.getContext('2d')
for(let j=0;j<70;j++){
 const x=28+scatter()*200,y=23+scatter()*18,r=8+scatter()*14
 const haze=ink.createRadialGradient(x,y,0,x,y,r)
 haze.addColorStop(0,'rgba(255,255,255,.65)');haze.addColorStop(1,'rgba(255,255,255,0)')
 ink.fillStyle=haze;ink.fillRect(x-r,y-r,r*2,r*2)
}
const cloudMap=new T.CanvasTexture(veil)
const banks=Array.from({length:34},(_,i)=>{
 const puff=new T.Sprite(new T.SpriteMaterial({map:cloudMap,depthWrite:false,transparent:true,fog:false}))
 puff.scale.set(18+scatter()*14,3+scatter()*4,1);scene.add(puff)
 return {puff,x:scatter()*68,z:scatter()*68,rate:.26+scatter()*.48}
})
function drift(t,low){
 for(let i=0;i<banks.length;i++){
  const {puff,x,z,rate}=banks[i]
  const dx=wrap(x+t*(rate+1.1)-cam.position.x,68)-34,dz=wrap(z-cam.position.z,68)-34
  const d=Math.hypot(dx,dz)
  puff.visible=(!low||i<16)&&d>4&&d<32
  if(!puff.visible)continue
  puff.position.set(cam.position.x+dx,.79+.31*S(t*.47+i),cam.position.z+dz)
  puff.material.color.copy(scene.fog.color).lerp(color.set(0xb8d6df),.48)
  puff.material.opacity=.235*Math.min(1,(d-4)/6,(32-d)/8)
 }
}

const rainCoords=new Float32Array(940*6),rainGeo=new T.BufferGeometry()
rainGeo.setAttribute('position',new T.BufferAttribute(rainCoords,3).setUsage(T.DynamicDrawUsage))
const drops=Array.from({length:940},()=>[scatter()*30,scatter()*14,scatter()*30,11+scatter()*6])
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbed5e6,transparent:true,opacity:.48,depthWrite:false}))
rain.frustumCulled=false;scene.add(rain)
const wrap=(x,n)=>x-n*Math.floor(x/n)
function weather(t){
 const low=quality.value==='low',count=low?400:940
 drift(t,low)
 const wind=4.3*t+4*S(.52*t)+.65*S(1.7*t),gust=4.3+2.08*C(.52*t)+1.105*C(1.7*t)
 const cave=town?.gates.find(g=>g.kind==='cave')
 for(let j=0;j<count;j++){
  const [u,v,w,s]=drops[j],k=6*j
  const x=cam.position.x+wrap(u+wind-cam.position.x,30)-15
  const z=cam.position.z+wrap(w-cam.position.z,30)-15
  const y=wrap(v-t*s,14)
  if(cave&&Math.abs(x-cave.x)<4.2&&Math.abs(z-cave.z)<7){rainCoords.fill(0,k,k+6);continue}
  rainCoords[k]=x;rainCoords[k+1]=y;rainCoords[k+2]=z
  rainCoords[k+3]=x-gust*.032;rainCoords[k+4]=y+s*.032;rainCoords[k+5]=z
  // Follow ground impacts for 0.12 seconds with two diverging beads.
  const age=(14-y)/s
  if(age<.12&&Math.abs(x-cam.position.x)<8&&Math.abs(z-cam.position.z)<8){
   const f=age/.12
   for(const side of [-1,1])box(x-age*1.8+side*f*.105,.025+.29*f*(1-f),z+side*f*.047,.022,.036,.022,0x92baca,0,side*f,glow)
  }
 }
 rainGeo.setDrawRange(0,count*2)
 const pos=rainGeo.attributes.position
 pos.clearUpdateRanges();pos.addUpdateRange(0,count*6);pos.needsUpdate=true
 for(const [x,z] of pits){
  if(Math.hypot(x-cam.position.x,z-cam.position.z)>scene.fog.far)continue
  for(let i=0;i<(low?7:15);i++){
   const a=i*2.4,h=wrap(t*(1.1+.05*i)+i*.31,1),r=.4*(1-h)
   const size=.26*(1-h)+.025
   box(x+C(a)*r+.16*h,.28+h*(.75+.26*S(a)),z+S(a)*r,size,size*1.65,size,h<.27?0xffdb65:h<.7?0xff7b1b:0xe63e12,a,.2,glow)
  }
 }
}

let town
const pickSeed=values=>values[Math.floor(scatter()*values.length)]
const signs=new Map()
function sign(text,x,y,z,width,green=false){
 if(!signs.has(text)){
  const page=document.createElement('canvas');page.width=512;page.height=128
  const g=page.getContext('2d')
  g.fillStyle=green?'#06382e':'#1d292e';g.fillRect(0,0,512,128)
  g.fillStyle=g.strokeStyle=green?'#6affc6':'#ffb349';g.lineWidth=9;g.strokeRect(5,5,502,118)
  g.textAlign='center';g.font='900 64px sans-serif';g.fillText(text,256,86,476)
  const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace
  signs.set(text,new T.MeshBasicMaterial({map:tex}))
 }
 const mesh=new T.Mesh(panel,signs.get(text))
 mesh.position.set(x,y,z);mesh.scale.set(width,width/4,1);scene.add(mesh);crateTags.push(mesh)
}
function townDetails(map){
 town=map
 for(const [i,g] of map.gates.entries()){
  if(g.kind==='bridge'){
   const {x,z}=g
   for(let j=-14;j<=14;j++)box(x,.018,z+j*.5,8,.035,.475,pickSeed([0x715445,0x544439,0x614938]))
   for(const side of [-1,1]){
    const u=x+side*4
    for(const y of [.42,1.16])box(u,y,z,.22,.18,14,0xab5a32)
    for(let j=-6;j<=6;j+=2){
     box(u,.7,z+j,.3,1.4,.32,0x323e49)
     box(u,1.42,z+j,.26,.12,.3,0xffc359)
     if(Math.abs(j)===6){
      box(u,2.8,z+j,.52,5.6,.54,0x813c2e)
      box(u,5.68,z+j,.54,.24,.56,0xffb244)
     }
     box(u,3.9-(36-j*j)*.064,z+j,.08,(36-j*j)*.128+2,.08,0x393332)
    }
    for(let j=-6;j<6;j+=.25)box(u,2.55+.068*j*j,z+j,.16,.23,.32,0x262b31)
   }
   box(x,5.08,z+6,8,.38,.4,0x823b2b)
   sign('BRIDGE',x,5,z+6.25,4)
   continue
  }
  if(g.kind==='cave'){
   const {x,z}=g
   box(x,8.6,z,9,3,14,0x343844)
   for(let j=-7;j<=7;j++){
    box(x,7.2,z+j,8.8,1+scatter()*1.5,1.24,0x484952)
    for(const side of [-1,1]){
     box(x+side*3.84,5.2,z+j,.9,2+scatter()*2,1.3,0x414453)
     if(j%3===0){
      box(x+side*3.92,2.4,z+j,.33,4.8,.38,0x735038)
      box(x+side*3.68,2.6,z+j,.22,.5,.2,0xffb542)
     }
    }
   }
   for(const j of [-6,0,6])box(x,4.95,z+j,8,.4,.45,0x634938)
   sign('CAVE',x,4.95,z+6.28,4)
   continue
  }
  for(const side of [-1,1]){
   box(g.x+side*4.28,2.2,g.z,.52,4.4,1.2,0xff9816)
   for(let k=0;k<4;k++)box(g.x+side*4.28,.43+k,g.z,.54,.4,1.24,0x202a32)
  }
  box(g.x,4.6,g.z,9.1,1.18,.5,0x24282d)
  sign('GATE 0'+(i+1),g.x,4.6,g.z+.27,4.5)
 }
 const {x,z}=map.refuge
 box(x,4.15,z,14.6,.38,10,0x172c30)
 box(x,.022,z,13,.04,8.94,0x384a49)
 for(const side of [-1,1]){
  box(x+side*2.38,1.91,z+4.8,.17,3.84,.22,0x62ffbf)
  box(x+side*4.6,2.15,z+4.83,1.4,.35,.13,0x81ffd3)
  box(x+side*4.6,2.15,z+4.83,.35,1.4,.13,0x81ffd3)
 }
 box(x,3.76,z+4.5,5,1.34,.6,0x102622)
 sign('SAFE HOUSE',x,3.76,z+4.83,5,true)
 box(x,.046,z+4.42,4.6,.06,.31,0x5dffc8)
 for(let i=1;i<map.road.length;i++){
  const p=map.road[i-1],q=map.road[i],dx=q.x-p.x,dz=q.z-p.z
  box((p.x+q.x)/2,.004,(p.z+q.z)/2,i%2?6.4:4,.007,Math.hypot(dx,dz)+1.8,0x4e5051,Math.atan2(dx,-dz))
 }
 for(let i=1;i<map.route.length;i++){
  const p=map.route[i-1],q=map.route[i],dx=q.x-p.x,dz=q.z-p.z
  const a=Math.atan2(dx,-dz),len=Math.hypot(dx,dz)

  for(let j=1;j<len;j+=3.6){
   const cx=p.x+dx*j/len,cz=p.z+dz*j/len
   for(const side of [-1,1])box(cx+side*C(a)*.26,.052,cz+side*S(a)*.26,.16,.026,.85,i===map.route.length-1?0x69ffc7:0xffb447,a-side*.75)
  }
 }
}
function guide(s){
 const alive=s.players.filter(p=>p.hp),safe=alive.filter(p=>p.safe).length
 const g=town.gates.find(g=>me.z>g.z-1.2)
 const goal=g||town.door
 const a=Math.atan2(goal.x-me.x,me.z-goal.z)-aim
 $('compass').style.transform='rotate('+a+'rad)'
 $('compass').hidden=me.safe
 const title=g?g.kind.toUpperCase()+' 0'+(town.gates.indexOf(g)+1):'SAFE HOUSE'
 hud('goalText',me.safe?'SHELTERED':title+' · '+Math.ceil(Math.hypot(goal.x-me.x,goal.z-me.z))+' m')
 hud('rescued',safe+'/'+alive.length+' SAFE')
 $('timeBar').style.width=(me.safe?100:Math.max(0,Math.min(99,(town.route[0].z-me.z)/(town.route[0].z-town.door.z+.05)*100)))+'%'
}

function crate(o){
 let {x,z,w,h,d}=o
 if(o.type==='river'){
  box(x,.032,z,w,.055,d,0x16435b)
  for(let j=0;j<w*2;j++)box(x+(scatter()-.5)*(w-2),.067,z+(scatter()-.5)*13, .45+scatter()*1.3,.02,.09,pickSeed([0x417894,0x528ca3,0x24546f]))
  for(const side of [-1,1]){
   box(x,.54,z+side*6.8,w,1.08,.4,0x364955)
   box(x,1.16,z+side*6.8,w,.16,.44,0xd18a35)
  }
  return
 }
 if(o.type==='cliff'){
  box(x,4.5,z,w,9,d,0x303640)
  for(let j=0;j<w;j+=3){
   const width=Math.min(3,w-j),u=x-w/2+j+width/2
   box(u,9,z,width,1+scatter()*6,13,0x434551)
   for(const side of [-1,1]){
    const h=6+scatter()*5
    box(u,h/2,z+side*6.5,width,h,1.1,pickSeed([0x4a4952,0x363b45,0x52515d]))
   }
  }
  return
 }
 if(o.type==='wreck'){
  box(x,.59,z,w,.8,d,0x70382d)
  box(x-.28,1.21,z,2.76,.56,1.9,0x25313b)
  box(x-.28,1.51,z,2.8,.1,1.94,0x935545)
  for(const side of [-1,1]){
   box(x,1.23,z+side*.96,.16,.61,.06,0x70382d)
   for(const j of [-1,1]){
    box(x+side*1.53,.36,z+j*1.02,.73,.72,.32,0x171c23)
    box(x+side*2.4,.76,z+j*.75,.06,.2,.35,side>0?0xffd483:0xb82d22)
   }
  }
  return
 }
 if(o.type==='house'){
  const wall=pickSeed([0x755047,0x52646a,0x918069,0x535857])
  box(x,h*.5,z,w,h,d,wall)
  box(x,h,z,w+.32,.27,d+.32,0x262c34)
  box(x,h+.45,z,w*.46,.65,d*.55,0x424850)
  for(const side of [-1,1]){
   const front=z+side*(d/2+.04)
   box(x,1.15,front,1.2,2.3,.1,0x332e2a)
   box(x,2.36,front,1.8,.17,.64,0x242b34)
   for(const j of [-1,1]){
    box(x+j*w*.3,1.63,front,1.36,1.45,.13,0x24282e)
    box(x+j*w*.3,1.65,front+side*.08,1.12,1.2,.04,scatter()<.35?0xf8af5e:0x1a222a)
    box(x+j*w*.3,1.65,front+side*.11,.11,1.27,.06,0x443a35)
    box(x+side*(w/2+.04),1.65,z+j*d*.25,.1,1.32,1.35,0x1b2630)
   }
  }
  return
 }
 if(o.type==='fence'){
  box(x,h/2,z,w,h,d,0x47515c)
  for(let i=0;i<w;i+=2){
   box(x-w/2+i,h/2,z,.16,h+.16,d+.12,0x262d39)
  }
  for(let j of [0.3,h-.4])box(x,j,z,w,.22,d+.06,0x252c32)
  return
 }
 if(o.type==='safe'){
  box(x,2,z,w,4,d,0x275353)
  box(x,.24,z,w+.08,.46,d+.08,0x192934)
  box(x,3.75,z,w+.08,.17,d+.08,0x61ffc2)
  return
 }
 if(o.type==='divider'){
  box(x,.16,z,w,.32,d,0x565961)
  box(x,.72,z,w*.82,.96,d*.82,0x95938d)
  for(let i=-2;i<=2;i++)box(x+(w>d?i*.37:0),.91,z+(d>w?i*.37:0),w>d?.36:.74,.35,d>w?.36:.74,i%2?0x25282c:0xff9e22)
  return
 }
 if(o.type==='rock'){
  box(x,h*.35,z,w,h*.7,d,0x5a5c58)
  box(x,h*.83,z,w*.86,h*.34,d*.85,0x747673)
  return
 }
 if(o.type==='platform'){
  box(x,h*.48,z,w-.16,h*.96,d-.16,0x283741)
  box(x,h-.08,z,w,.16,d,0x748289)
  for(const side of [-1,1]){
   box(x,h-.18,z+side*(d/2-.03),w,.17,.06,0xf4aa36)
   box(x+side*(w/2-.03),h-.18,z,.06,.17,d,0xf4aa36)
   for(let i=-1;i<=1;i++){
    box(x+i*.84,h*.46,z+side*(d/2-.04),.23,.48,.06,0x141d29)
    box(x+i*.84,h+.012,z+side*(d/2-.18),.54,.025,.20,0xffb135)
   }
  }
  return
 }
 if(o.type==='pine'){
  box(x,h/2,z,w,h,d,0x503831)
  box(x,.012,z,w*2.6,.025,d*2.6,0x404332)
  const base=Math.max(3,h*.34),step=(h-base)/5
  const shades=x*z>0?[0x123731,0x1b483a,0x29583e,0x326346,0x44714b]:[0x163633,0x20453b,0x275040,0x315c4a,0x386951]
  for(let j=0;j<5;j++){
   const width=h*(.39-.076*j)
   box(x,base+step*(j+.5),z,width,step*1.06,width,shades[j],x+j*.23)
  }
  return
 }
 const face=z>0?-1:1
 tag(x,h*.53,z+face*(d/2+.06),Math.min(w*.78,2.5),face<0?PI:0)
 box(x,h/2,z,w,h,d,0x946339)
 for(let y of [.14,h-.14])box(x,y,z,w+.06,.21,d+.06,0x47382c)
 for(let i of [-1,1])box(x+i*(w/2-.2),h/2,z,.17,h+.02,d+.08,0x403839)
 for(let j=.45;j<h-.18;j+=.34)box(x,j,z,w+.01,.045,d+.01,0x593e2a)
}
const baseCount=terrain.count
upload(terrain);dst=dyn
function rebuild(map){
 for(const tag of crateTags)scene.remove(tag)
 crateTags=[];tagIndex=5;seed=map.layoutId*973
 dst=terrain;terrain.count=baseCount
 pits=map.pits;townDetails(map);buildPits();map.cover.forEach(crate)
 upload(terrain);dst=dyn
 bits=[];lines=[];stains=[];kick=marker=0;aim=pitch=0;keys=0;hold=false
}
const skins={alien:[0xb796ef,0x343150],spitter:[0xa4b241,0x514b22],walker:[0x89aa71,0x434d5e],burst:[0xd2a747,0x913d25],witch:[0xead8ce,0xb52c41],stinker:[0x95cd36,0x485528],stitcher:[0x9bb3be,0x614171],runner:[0xc87154,0x53252b],crawler:[0x688652,0x443446],boss:[0x95847b,0x482c32],friend:[0xc79671,0x256972]}
function hound(m,t){
 const {x,z,a}=m,c=C(a),s=S(a),phase=t*13+m.id
 const bob=.048*Math.abs(S(phase)),bite=m.cd>.59?.095:0
 function part(u,y,v,w,h,d,tint,tilt=0,batch=dyn){
  box(x+c*u-s*v,y,z+s*u+c*v,w,h,d,tint,a,tilt,batch)
 }
 part(0,.014,0,.56,.015,1.32,0x262322)
 part(0,.56+bob,0,.46,.39,1.04,0x59463d)
 part(0,.62+bob,-.35,.51,.48,.4,0x483834,.14)
 part(0,.77+bob,-.64,.42,.4,.41,0x74634d)
 part(0,.7+bob,-.89,.32,.16,.25,0x392c29)
 part(0,.58+bob-bite,-.86,.3,.085,.28,0x881f1c,-bite*3)
 part(0,.63+bob,.69,.095,.105,.48,0x413831,.45+.2*S(phase))
 for(const side of [-1,1]){
  part(side*.143,1+bob,-.56,.107,.205,.13,0x362827,-.28)
  part(side*.124,.815+bob,-.85,.085,.06,.03,0xff3012,0,glow)
  part(side*.11,.61+bob,-.98,.042,.103,.04,0xffedcd)
  part(side*.232,.57+bob,.02,.034,.245,.4,0x892721)
  for(let j=-1;j<=1;j++)part(side*.252,.62+bob,j*.108,.03,.18,.046,0xcab094,.22)
  for(const end of [-1,1]){
   const swing=S(phase+side*.56)*end,lift=Math.max(0,C(phase+side*.56)*end)*.14
   part(side*.166,.29+lift*.5,end*.36+.1*swing,.14,.47,.146,0x3a302b,.55*swing)
   part(side*.166,.081+lift,end*.36+.21*swing-.044,.15,.14,.23,0x252325)
  }
 }
}
function boulder(x,y,z,spin,goal){
 box(x,y,z,1.03,.96,.94,0x514c48,spin,spin*.7)
 box(x,y+.04,z,.86,1.08,.88,0x8e8478,spin+.6,spin*.7+.45)
 box(x,y,z,1.09,.12,1.01,0xff952c,spin,spin*.7,glow)
 for(let i=0;i<24;i++){
  const a=i*PI/12
  box(goal.x+1.2*S(a),goal.y-.77,goal.z+1.2*C(a),.27,.09,.14,0xffb128,-a,0,glow)
 }
}
function model(m,t){
 if(m.type==='hound'){hound(m,t);return}
 const {x,z,a,type}=m,[skin,shirt]=skins[type],crawl=type==='crawler',k=crawl?.78:m.h/1.9,f=type==='burst'?1.48:type==='boss'?1.25:1
 const step=S(t*(type==='runner'?17:9)+m.id)
 function part(u,y,v,w,h,d,c,p=0,B=dyn){
  if(m.fallen){const height=y;y=.36-v;v=height-.9;p-=PI/2}
  const px=x+k*(u*C(a)-v*S(a)),py=y*k+(m.y||0),pz=z+k*(u*S(a)+v*C(a))
  box(px,py,pz,w*k,h*k,d*k,c,a,p,B)
  if(type==='friend'&&B===dyn&&w>.14){
   box(px,py,pz,w*k+.075,h*k+.075,d*k+.075,0x40ffeb,a,p,rim)
   box(px,py,pz,w*k+.16,h*k+.16,d*k+.16,0x22decf,a,p,aura)
  }
 }
 const y=crawl?.45:1.57
 box(x,.012,z,k*f,.018,k*.8,0x332d29,a)
 part(0,y,crawl?-.25:0,.59,.59,.55,skin)
 part(0,y+.27,crawl?-.25:0,.61,.13,.57,type==='witch'?0x251b26:0x353333)
 part(0,y-.13,crawl?-.54:-.29,.29,.095,.06,0x451e22)
 part(.08,y-.19,crawl?-.54:-.29,.1,.13,.065,0x942621)
 part(0,crawl?.24:.98,crawl?.27:0,.66*f,crawl?.41:.68,crawl?.77:.43,shirt)
 if(!crawl)part(-.1,1.08,-.226,.19,.28,.041,type==='friend'?0xffcc59:0x7c2927)
 for(let i of [-1,1]){
 part(i*.15,y+.04,crawl?-.54:-.29,.125,.085,.055,type==='friend'?0x6ceaff:0xff4114,0,glow)
 if(!crawl)part(i*.18,.34,step*i*.15,.28,.68,.32,0x282834,step*i*.4)
 if(m.windup){
  part(i*.42,1.57,-.16,.25,.94,.28,shirt,-.33)
  part(i*.32,1.97,-.24,.27,.24,.26,skin)
 }else{
  part(i*.417*f,y-.42,-.28,.21,.24,.88,shirt,i*.15*step)
  part(i*.417*f,y-.42,-.79,.215,.23,.23,skin)
 }
 if(type==='witch')part(i*.32,1.41,0,.15,1,.57,0x2b1a29)
 if(type==='boss')part(i*.5,1.4,0,.38,.38,.58,0xae3925)
 if(type==='stitcher')part(i*.22,1.6,-.32,.04,.4,.03,0x151519)
 }
 if(type==='friend')part(0,1.18,-.8,.2,.2,1.2,0x202633)
 if(type==='alien'){
  part(0,1.77,0,.8,.4,.69,skin)
  part(0,1.57,-.31,.61,.18,.095,0x15152d)
  part(0,1.57,-.365,.48,.054,.04,0xff65ee,0,glow)
  part(0,1.19,-.7,.4,.32,.74,0x28253d)
  part(0,1.19,-1.08,.24,.18,.09,m.aimTime?0xffd2ff:0xd531ff,0,glow)
  for(let side of [-1,1])part(.48*side,1.33,0,.28,.38,.54,0x6450a4)
 }
 if(type==='spitter'){
  for(let side of [-1,1]){
   part(.37*side,1.36,.08,.36,.4,.46,0x698222)
   part(.34*side,1.44,-.18,.2,.17,.15,0xb5f628,0,glow)
  }
  part(0,1.46,-.34,.36,.26,.21,0x382317)
  part(0,1.46,-.46,.25,.14,.06,m.aimTime?0xeeff83:0x97d62a,0,glow)
  part(0,1.26,-.43,.055,.29,.05,0x9def23,0,glow)
 }
 if(type==='burst')part(0,.97,-.22,.91,.65,.45,skin)
}
const names=['Pistol','MG','Shotgun','Pipe','Molotov','Flare','Turret','Wall','Heal','Chainsaw']
let state,me,myId,aim=0,pitch=0,gun=0,keys=0,hold=false,kick=0,marker=0,locked=false,ac
const ws=new WebSocket('wss://'+location.host)
const icons=[
 'M3 4H37V10H20L17 14H13L10 23H4L8 10H3Z M15 10V12H17L19 10Z',
 'M1 7H10V5H28V7H37V9H42V11H30V13H23L26 21H20L17 13H14L11 20H7L9 13H5L1 16Z M15 2H23V4H15Z',
 'M1 15L11 9H18V7H42V10H31V13H18L15 15L13 13L3 21H1Z M21 11H29V15H21Z',
 'M11 9H30V18H11Z M8 7H10V20H8Z M31 7H33V20H31Z M19 8V3H27V5H21V8Z M28 2H31V5H28Z',
 'M17 23V12L20 8V4H25V8L28 12V23Z M22 3L24 0L27 2L31 0L29 4Z',
 'M8 19L25 7L28 11L11 23Z M26 6L28 1L30 5L36 1L35 6L41 8L34 10L33 15L30 10Z',
 'M12 4H27V7H41V10H27V13H22V15L31 22H26L20 18L14 22H9L17 15V13H12Z M15 1H24V3H15Z',
 'M4 3H19V8H4Z M21 3H37V8H21Z M4 10H11V15H4Z M13 10H28V15H13Z M30 10H37V15H30Z M4 17H19V22H4Z M21 17H37V22H21Z',
 'M6 6H15V2H28V6H37V23H6Z M18 4V6H25V4Z M19 9V12H15V16H19V20H24V16H28V12H24V9Z'
, 'M2 10H6V4H18V10H20V12H23V9L26 11L29 9L32 11L35 9L39 11L42 15L39 19L36 18L33 20L30 18L27 20L24 18H20V21H2Z M9 7V10H15V7Z M22 14V16H38V14Z'
].map(d=>'<svg class="gearIcon" viewBox="0 0 43 25" aria-hidden="true"><path fill-rule="evenodd" d="'+d+'"/></svg>')
function equipment(selected,stock){
 return names.map((name,i)=>'<i class="'+(i===selected?'on':'')+'">'+((i+1)%10)+icons[i]+name+(stock&&i>2&&i<9?' '+stock[i]:'')+'</i>').join('')
}
$('loadout').innerHTML=equipment(0)
function send(data={}){if(ws.readyState===1)ws.send(JSON.stringify({a:aim,b:pitch,g:gun,k:keys,hold,...data}))}
setInterval(()=>{if(myId&&locked)send()},25)
// Filter a short loop of generated noise for steady rainfall and gusts.
function stormSound(){
 const noise=ac.createBufferSource(),buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
 const samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=R()*2-1
 noise.buffer=buf;noise.loop=true
 for(const [hz,level] of [[320,.13],[4300,.018]]){
  const filter=ac.createBiquadFilter(),gain=ac.createGain()
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.8
  gain.gain.value=level
  noise.connect(filter).connect(gain).connect(ac.destination)
  if(hz===320){
   const gust=ac.createOscillator(),depth=ac.createGain()
   gust.frequency.value=.083;depth.gain.value=.075
   gust.connect(depth).connect(gain.gain);gust.start()
  }
 }
 noise.start()
}
function tone(freq,length,noise=false,vol=.1){
 if(!ac)return
 let node,g=ac.createGain()
 if(noise){
 let buf=ac.createBuffer(1,Math.floor(ac.sampleRate*length),ac.sampleRate),data=buf.getChannelData(0),v=0
 for(let i=0;i<data.length;i++)data[i]=v=v*.65+R()-.5
 node=ac.createBufferSource();node.buffer=buf
 }else{node=ac.createOscillator();node.frequency.value=freq;node.frequency.exponentialRampToValueAtTime(36,ac.currentTime+length)}
 node.connect(g);g.connect(ac.destination);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+length);node.start();node.stop(ac.currentTime+length)
}
let bits=[],lines=[],stains=[],lastImpact=-1
let damageTimer,hitAnimation
function indicate(amount,cause,x,z){
 const dir=$('hitDir')
 clearTimeout(damageTimer)
 $('damage').textContent='−'+Math.ceil(amount)+' HP  /  '+String(cause).toUpperCase()
 if(Number.isFinite(x)&&Number.isFinite(z)){
  dir.style.transform='rotate('+(Math.atan2(x-me.x,me.z-z)-aim)+'rad)'
  dir.style.opacity=1
 }else dir.style.opacity=0
 hitAnimation?.cancel()
 hitAnimation=$('hurt').animate([{opacity:.84},{opacity:.53,offset:.42},{opacity:0}],{duration:650})
 damageTimer=setTimeout(()=>{$('damage').textContent='';dir.style.opacity=0},850)
}
function effects([kind,x,y,z,n,u,v,owner,hit]){
 if(kind==='launch'){
  if(me&&Math.hypot(x-me.x,z-me.z)<26){
   tone(n?156:880,n?.27:.19,false,.105)
   if(n)tone(0,.18,true,.1)
  }
  return
 }
 if(kind==='kill'){if(x===myId)killSplash();return}
 if(kind==='snarl'){
  if(me&&Math.hypot(me.x-x,me.z-z)<13){tone(230,.19,false,.15);tone(0,.24,true,.19);tone(130,.34,false,.11)}
  return
 }
 if(kind==='warn'){tone(90,.8,false,.32);tone(0,.48,true,.21);return}
 if(kind==='break'){tone(0,.33,true,.35);tone(135,.18,false,.2)}
 if(kind==='thump'){if(x===myId){tone(145,.32,false,.33);tone(0,.15,true,.24);kick=.13}return}
 if(kind==='impact'){
  if(x===myId)indicate(y,z,n,u)
  if(x===myId&&ac&&ac.currentTime-lastImpact>.085){
   lastImpact=ac.currentTime
   tone(105,.29,false,.52);tone(0,.115,true,.38)
   tone(235,.055,false,.17)
  }
  return
 }
 if(kind==='line'){
 if(owner===myId){kick=.12;if(hit)marker=.14}
 if(owner===myId||R()<.22){tone(165,.12,false,.12);tone(0,.16,true,owner===myId?.26:.035)}
 lines.push({x,y,z,n,u,v,owner,life:.075});return
 }
 const boom=kind==='boom'
 if(boom){tone(110,.65,false,.32);tone(0,.85,true,.37)}
 for(let i=0;i<n;i++){
 const speed=boom?15:6
 bits.push({x,y,z,dx:(R()-.5)*speed,dy:R()*speed*.8,dz:(R()-.5)*speed,life:.25+R()*.75,size:(boom?.32:.13)*(.4+R()),c:kind==='break'?0x966239:boom?pick([0xff5511,0xffb512,0xffed91,0x463d39]):pick([0xca1017,0x7a0711,0x990519]),boom})
 }
}
let lastSync=-Infinity,musicGain,source,loaded=-1,buffer,origin,failed=false
const volume=$('volume'),pulse=$('pulse'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Cosmetic effects are local. The host alone controls movement.
if(reduced.matches)pulse.checked=false
const veilFX=$('beatFX'),stain=$('killFX'),splatter=$('splatter')
const inkFX=stain.getContext('2d')
let beatAnim,stainAnim,lastBeat=-Infinity,lastMark=-Infinity,beatKey=''
function silenceBeat(){
 beatAnim?.cancel();beatAnim=null
 canvas.style.filter=''
}
function clearFX(){
 silenceBeat()
 stainAnim?.cancel();stainAnim=null
}
function showBeat(song){
 if(me.safe||!pulse.checked||reduced.matches||!locked||!me.hp||song.bpm<160||document.hidden){
  silenceBeat();return
 }
 // Use whole beat groups, with a wall-clock guard even after a track switch.
 const period=60/song.bpm*Math.ceil(song.bpm/120)
 const group=Math.floor((song.offset-song.from)/period)
 const key=[song.index,song.from,group].join('/')
 if(key===beatKey)return
 const now=performance.now()
 if(now-lastBeat<500)return
 lastBeat=now;beatKey=key
 canvas.style.filter='grayscale(.7) contrast(1.08)'
 beatAnim?.cancel()
 beatAnim=veilFX.animate([
  {opacity:0,backgroundColor:'#ffffff'},
  {opacity:.18,backgroundColor:'#ffffff',offset:.18},
  {opacity:.22,backgroundColor:'#000000',offset:.58},
  {opacity:0,backgroundColor:'#000000'}
 ],{duration:420,easing:'ease-in-out'})
}
function killSplash(){
 if(!locked||!me.hp||!splatter.checked||document.hidden)return
 const now=performance.now()
 if(now-lastMark<180)return
 lastMark=now
 stainAnim?.cancel()
 const w=stain.width,h=stain.height,g=inkFX
 g.clearRect(0,0,w,h)
 const side=R()<.5?1:-1
 for(let spray=0;spray<2;spray++){
  g.save()
  if(side*(spray?-1:1)<0){g.translate(w,0);g.scale(-1,1)}
  g.translate(w*(.015+R()*.055),h*(.2+R()*.6))
  const size=spray?.61:1
  g.scale(size,size)
  const stainColor=g.createRadialGradient(0,0,8,0,0,200)
  stainColor.addColorStop(0,'#640411b5');stainColor.addColorStop(1,'#64041100')
  g.fillStyle=stainColor;g.fillRect(-200,-200,400,400)
  for(let j=0;j<98;j++){
   const angle=R()*3.4-1.7,d=R()**2*330,x=C(angle)*d,y=S(angle)*d
   const r=(1+R()**3*18)*(1-d/390)
   g.fillStyle=pick(['#74030cc9','#490413ce','#a4131ba3','#4c000ba1'])
   g.beginPath();g.ellipse(x,y,r*(1+d/160),r,angle,0,PI*2);g.fill()
   if(r>9&&j%3===0){
    g.beginPath();g.ellipse(x,y+r,r*.21,r*2.8,0,0,PI*2);g.fill()
   }
  }
  g.restore()
 }
 const shift=reduced.matches?'none':'translateY(1.4%)'
 stainAnim=stain.animate([{opacity:.91,transform:'none'},{opacity:.74,offset:.32},{opacity:0,transform:shift}],{duration:1150,easing:'ease-out'})
}
pulse.onchange=()=>{if(!pulse.checked)silenceBeat()}
splatter.onchange=()=>{if(!splatter.checked)stainAnim?.cancel()}
reduced.addEventListener('change',()=>{pulse.checked=false;clearFX()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearFX()})

function setVolume(){
 if(musicGain)musicGain.gain.setTargetAtTime((volume.value/100)**2,ac.currentTime,.03)
}
volume.oninput=setVolume
function stopMusic(){
 source?.stop();source=null
 clearFX()
}
let prepared=null
// Compress each two-second window to a single intensity code for the host.
function intensityMap(audio){
 const samples=audio.getChannelData(0),rate=audio.sampleRate
 const energy=[];let bass=0,prev=0,lo=0,hi=0
 for(let t=0;t<audio.duration;t+=2){
  const flux=[]
  for(let j=0;j<200;j++){
   const start=Math.round((t+j/100)*rate)
   if(start>=samples.length)break
   const end=Math.min(samples.length,Math.round((t+(j+1)/100)*rate))
   let l=0,h=0
   for(let k=start;k<end;k++){
    const x=samples[k]*32768
    bass+=(x-bass)*850/rate
    l+=Math.abs(bass);h+=Math.abs(x-prev);prev=x
   }
   flux.push(Math.max(0,Math.log((h+500)/(hi+500)))+.5*Math.max(0,Math.log((l+500)/(lo+500))))
   lo=l;hi=h
  }
  function density(threshold){
   let hits=0
   for(let j=1;j<flux.length-1;j++)if(flux[j]>threshold&&flux[j]>=flux[j-1]&&flux[j]>flux[j+1]){hits++;j+=8}
   return hits*100/flux.length
  }
  const strength=flux.reduce((sum,x)=>sum+Math.min(x,1),0)/Math.max(1,flux.length)
  energy.push(flux.length<75&&energy.length?energy.at(-1):density(.4)+.5*density(.8)+strength*10)
 }
 // Calibrate against the recording so dense mixes can still change speed.
 const sorted=[...energy].sort((a,b)=>a-b)
 const lowLevel=sorted[Math.floor(sorted.length*.1)],highLevel=sorted[Math.floor(sorted.length*.9)]
 return energy.map(x=>{
  if(highLevel-lowLevel<1.6)return x<2?0:x<4?1:x<7?2:x<9?3:4
  const intensity=(x-lowLevel)/(highLevel-lowLevel)
  return intensity<.1?0:intensity<.27?1:intensity<.53?2:intensity<.74?3:4
 }).join('')
}
async function decodeTrack(index){
 const response=await fetch('/track/'+index)
 if(!response.ok)throw Error('Track unavailable')
 const audio=await ac.decodeAudioData(await response.arrayBuffer())
 if(response.headers.get('X-Analyze-Tempo')==='1'&&ws.readyState===1){
  const tempo=intensityMap(audio)
  if(tempo.length<=16000)ws.send(JSON.stringify({index,tempo}))
 }
 return audio
}
async function loadTrack(index){
 loaded=index;buffer=null;failed=false
 const ready=prepared?.index===index?prepared.audio:null
 prepared=null
 try{
  const audio=(await ready)||await decodeTrack(index)
  if(loaded===index)buffer=audio
 }catch(e){if(loaded===index)failed=true;console.warn(e)}
}
function clock(seconds){
 const n=Math.max(0,Math.ceil(seconds))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
function syncMusic(s){
 const song=s.song
 if(!song||s.phase==='lost'){stopMusic();return}
 if(song.silent){hud('pace','NO MUSIC · ADD TRACKS TO music/');return}
 const {index,offset,bpm,from}=song
 if(index!==loaded){stopMusic();loadTrack(index)}
 if(song.remaining<7&&song.next!==index&&!prepared){
  prepared={index:song.next,audio:decodeTrack(song.next).catch(()=>null)}
 }
 if(source&&ac.currentTime-origin>song.duration-.1&&offset<.25)origin+=song.duration
 if(buffer&&ac.state==='running'&&offset<buffer.duration&&(!source||offset<.12&&ac.currentTime-origin>1||performance.now()-lastSync>3000&&Math.abs(ac.currentTime-origin-offset)>.25)){
  source?.stop()
  source=ac.createBufferSource();source.buffer=buffer;source.loop=true;source.loopEnd=Math.min(song.duration,buffer.duration);source.connect(musicGain)
  lastSync=performance.now();origin=ac.currentTime-offset;source.start(0,offset)
 }
 showBeat(song)
 hud('pace','♫ '+song.title+' · '+(failed?'AUDIO ERROR':!+volume.value?'MUTED':!buffer?'LOADING':bpm>=160?'BLAST':bpm<=85?'BREAKDOWN':'GROOVE')+'  /  '+s.speed.toFixed(2)+'×'+(s.rush>1&&me.slow<=0?' · MOVE +'+Math.round((s.rush-1)*100)+'%':''))
}
ws.onclose=e=>{stopMusic();document.exitPointerLock();$('menu').hidden=false;$('status').textContent=e.reason||'Disconnected — refresh to reconnect';$('go').disabled=true}
// Keep the authoritative positions intact for aiming and event handling.
let received=0,previousTime=0
function pair(rows,old){
 if(!old)return
 const byId=new Map(old.map(o=>[o.id,o]))
 for(const o of rows){
  const prev=byId.get(o.id)
  if(prev&&Math.hypot(prev.x-o.x,prev.z-o.z)<2){
   o.dx=prev.x-o.x;o.dz=prev.z-o.z
   if(o.y!=null)o.dy=prev.y-o.y
  }
 }
}
function smooth(o,blend){
 if(!blend||o.dx===undefined)return o
 return {...o,x:o.x+o.dx*blend,z:o.z+o.dz*blend,y:o.y==null?0:o.y+o.dy*blend}
}
const hudCache={}
function hud(id,value,html=false){
 if(hudCache[id]===value)return
 hudCache[id]=value
 $(id)[html?'innerHTML':'textContent']=value
}
ws.onmessage=e=>{
 const s=JSON.parse(e.data)
 if(s.cover){rebuild(s);if(myId)return;$('go').disabled=false;$('go').textContent='JOIN SQUAD';$('status').textContent='Server online';return}
 if(s.you){myId=s.you;$('nick').hidden=true;return}
 received=performance.now()
 previousTime=s.time
 if(state&&state.phase===s.phase&&s.time>=state.time){
  previousTime=state.time
  for(const key of ['players','mobs','items'])pair(s[key],state[key])
 }
 state=s;let old=me;me=s.players.find(p=>p.id===myId)
 if(!me)return
 syncMusic(s)
 if(state.phase==='rest'){hold=false;keys=0;gun=0;bits=[];lines=[]}
 if(old&&me.hp<old.hp&&!s.events.some(e=>e[0]==='impact'&&e[1]===myId)&&Math.ceil(old.hp)>Math.ceil(me.hp)){
  indicate(Math.ceil(old.hp)-Math.ceil(me.hp),me.effects.poison?'poison':me.effects.bleed?'bleed':me.effects.choke?'gas':'acid')
 }
 s.events.forEach(effects)
 const lobby=s.phase==='lobby',lost=s.phase==='lost'
 if((lobby||lost)&&locked)document.exitPointerLock()
 $('menu').hidden=locked&&!lobby&&!lost;$('hud').hidden=!$('menu').hidden
 const rest=s.phase==='rest',seconds=Math.max(1,Math.ceil(s.wait))
 $('hud').classList.toggle('resting',rest)
 $('interval').hidden=!rest
 hud('go',lobby?'START LEVEL':lost?'RETRY':'RESUME')
 const status=lost?'Level '+s.level+' · '+me.kills+' kills · '+me.score+' pts':rest?'Next level in '+seconds+'s':s.players.map(p=>p.name).join(' + ')+'   ['+s.players.length+'/4]'
 hud('status',status)
 if(rest){
  hud('cleared','LEVEL '+String(s.level).padStart(2,'0')+'  /  SQUAD SAFE')
  hud('summary',me.levelKills+' kills   ·   +'+me.levelScore+' pts   ·   '+me.score+' total')
  hud('upNext','LEVEL '+(s.level+1)+'   /   '+s.upcoming)
  hud('count',String(seconds))
  hud('secondsUnit',seconds===1?'SECOND':'SECONDS')
  $('count').classList.toggle('final',seconds<=5)
  $('progress').style.width=(s.wait*10)+'%'
 }
 if(s.song){
  const wave=s.grace?'READY':s.song.analyzing?'ANALYZING':s.musicMode?(s.round?'WAVE '+s.round:'WAITING FOR KICK'):'WAVE '+s.round+'/'+s.rounds+' · '+clock(s.roundLeft)
  hud('wave','<b>L'+String(s.level).padStart(2,'0')+'</b> · '+wave+' · '+s.mobs.length+' LIVE · '+s.kills+' K',true)
  hud('lull',s.grace?'FIRST WAVE IN '+Math.ceil(s.grace)+'s':me.safe?'SAFE HOUSE · WAIT FOR SQUAD':s.musicMode&&s.kickAge<2?(s.round===1?'FIRST WAVE':'BLAST   /   WAVE '+s.round):s.breakLeft?'NEXT WAVE IN '+Math.ceil(s.breakLeft)+'s':'')
  if(!$('debug').hidden){
   const mode=s.song.analyzing?'ANALYZING':s.musicMode?'MUSIC':s.song.silent?'TIMER · NO AUDIO':'TIMER'
   const fx={slow:'move −30%',snare:'move −60%',cripple:'move −45%, no jump',stagger:'move −50%',fatigue:'no sprint',choke:'no sprint',poison:'−2 HP/s',bleed:'−1.5 HP/s',curse:'healing −50%',shock:'fire rate −45%',concussion:'reload −50%'}
   const counts={}
   for(const mob of s.mobs)counts[mob.type]=(counts[mob.type]||0)+1
   const rows=Object.entries(counts).sort().map(([type,n])=>type+' '+n)
   const roster=[]
   for(let i=0;i<rows.length;i+=2)roster.push(rows.slice(i,i+2).map(t=>t.padEnd(12)).join(' '))
   hud('debug',[
    '[G]  '+mode,
    'Tempo '+s.song.bpm+'   Speed '+s.speed.toFixed(2)+'×',
    'Spawned '+s.spawned+'/'+s.quota+'   Live '+s.mobs.length,
    ...(roster.length?roster:['No enemies on map']),
    'Last hit   '+(me.lastHit||'—'),
    ...s.history.slice(0,3),
    ...Object.entries(me.effects).map(([k,t])=>k+' '+t.toFixed(1)+'s  '+fx[k])
   ].join('\n'))
  }
  guide(s)
 }
 const statuses=Object.entries(me.effects||{})
 hud('conditions',statuses.map(([key,t])=>key.toUpperCase()+' '+t.toFixed(1)+'s').join('  ·  '))
 const health=Math.ceil(me.hp)
 hud('hpText',health+' HP')
 $('hp').style.setProperty('--health',health+'%')
 $('hp').style.setProperty('--tint',health<=25?'#ff5948':health<=50?'#ffb348':'#72e6b4')
 const wardens=s.phase==='boss'?s.mobs.filter(m=>m.type==='boss'):[]
 const remaining=me.sawEnd-s.wallTime
 const sawText=remaining>0?'RUN '+remaining.toFixed(1)+'s':remaining>-10?'EMPTY · '+(remaining+10).toFixed(1)+'s':'READY'
 const ammo=gun===9?sawText:me.reload>0?'RELOAD':gun<3?me.ammo[gun]+' / ∞':'× '+me.gear[gun]
 hud('ammo',icons[gun]+names[gun].toUpperCase()+'  '+ammo+(gun===1?'<br><small>RMB · GRENADE × '+me.grenades+'</small>':''),true)
 hud('squad',s.players.map(p=>p.name+(p.fallen?' ↓ '+p.fallen.toFixed(1)+'s':'')+' &nbsp; '+Math.ceil(p.hp)+' HP · '+p.kills+' kills · '+p.score+' PTS').join('<br>'),true)
 hud('bar',equipment(gun,me.gear),true)
 hud('loadout',equipment(gun),true)
 const assist=s.players.find(p=>p.id===me.helpId)
 const incoming=wardens.some(m=>m.windup&&Math.hypot(me.x-m.windup.x,me.z-m.windup.z)<2)
  ||s.items.some(o=>o.type==='boulder'&&Math.hypot(me.x-o.goal.x,me.z-o.goal.z)<2)
 const danger=wardens.some(m=>m.jump&&Math.hypot(me.x-m.jump.x,me.z-m.jump.z)<3.6)
 hud('msg',!me.hp?'Down · return in '+Math.ceil(me.down):me.fallen?'KNOCKED DOWN · UP IN '+me.fallen.toFixed(1)+'s':assist?'[E] HELP '+assist.name+' UP':incoming?'SIDESTEP  /  ROCK INCOMING':danger?'DODGE  /  LEAP INCOMING':wardens.length?'WARDENS '+wardens.length+'/'+s.level+' · '+Math.ceil(wardens.reduce((sum,m)=>sum+m.hp,0))+' HP':gun===6&&!me.gear[6]?'Turret limit reached':gun===6||gun===7?'Click to build 3 m ahead · clear ground required':'')
}
$('go').onclick=()=>{
 ac??=new AudioContext();ac.resume()
 if(!musicGain){stormSound();musicGain=ac.createGain();musicGain.connect(ac.destination);setVolume()}
 if(!myId){send({join:$('nick').value});return}
 canvas.requestPointerLock()
 if(['lost','lobby'].includes(state?.phase))send({start:true})
}
document.onpointerlockchange=()=>{locked=document.pointerLockElement===canvas;if(!locked)clearFX();keys=0;hold=false;send()}
document.onmousemove=e=>{if(locked&&Math.abs(e.movementX)<350&&Math.abs(e.movementY)<350){aim+=e.movementX*.002;pitch=T.MathUtils.clamp(pitch-e.movementY*.002,-1.5,1.5)}}
document.oncontextmenu=e=>{if(locked)e.preventDefault()}
document.onmousedown=e=>{
 if(!locked||state?.phase==='rest'||!me?.hp||me.fallen)return
 if(e.button===0){hold=true;send({fire:true})}
 if(e.button===2&&gun===1){e.preventDefault();send({grenade:true})}
}
document.onmouseup=e=>{if(e.button===0){hold=false;send()}}
const codes={KeyW:1,KeyS:2,KeyA:4,KeyD:8,ShiftLeft:16,ShiftRight:16}
onkeydown=e=>{if(!locked||e.repeat)return;
 if(e.code==='KeyG'){$('debug').hidden=!$('debug').hidden;return}
 if(e.code==='KeyF'){stats.checked=!stats.checked;stats.onchange();return}
 if(state?.phase==='rest'&&e.code!=='KeyM'&&e.code!=='KeyV'&&e.code!=='KeyB')return
 if(e.code==='KeyE'){send({assist:true});return}
 if(me?.fallen)return
 if(e.code==='Space'){e.preventDefault();send({jump:true});return}
 if(e.code==='KeyM'){volume.value=+volume.value?0:55;setVolume();return}
 if(e.code==='KeyB'){if(!reduced.matches)pulse.click();return}
 if(e.code==='KeyV'){splatter.click();return}
 keys|=codes[e.code]||0;if(/^[0-9]$/.test(e.key))gun=(+e.key+9)%10;send({r:e.code==='KeyR'})}
onkeyup=e=>{keys&=~codes[e.code];send()}
onwheel=e=>{if(locked){gun=(gun+Math.sign(e.deltaY)+10)%10;send()}}
onblur=()=>{hold=false;keys=0;send()}
const hand=new T.Group();cam.add(hand)
let held=-1,sawNoiseAt=0
function weapon(){
 for(const child of hand.children)child.material.dispose();hand.clear();held=gun
 function add(x,y,z,w,h,d,c){
 const m=new T.Mesh(cube,new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.set(w,h,d);hand.add(m)
 }
 add(.015,-.13,.18,.155,.156,.47,0x374639);add(0,-.09,0,.16,.17,.19,0x322a26)
 if(gun<3){
 let l=[.31,.64,.76][gun]
 add(0,0,-l/2,.132,.14,l,0x242833);add(0,.052,-l/2,.14,.055,l,0x525c68)
 add(0,.093,-l+.035,.024,.04,.023,0xff6d18)
 for(let x of [-.05,.05])add(x,.093,-.06,.025,.04,.035,0x151921)
 add(0,-.07,-.05,.106,.19,.125,0x191821)
 if(gun>0){
 add(0,-.025,-l,.105,.1,.24,0x161923)
 add(0,-.06,-.41,.15,.107,.265,gun===2?0x99532a:0x343a40)
 add(-.13,-.186,-.22,.15,.15,.41,0x45513e);add(-.067,-.111,-.42,.16,.136,.134,0x312827)
 for(let j=0;j<5;j++)add(0,.089,-.15-j*.047,.15,.021,.026,0x202127)
 }
 }else if(gun===9){
  add(0,0,-.13,.22,.19,.38,0xe36517)
  add(0,.08,-.25,.225,.055,.125,0x22282a)
  add(0,.18,-.19,.29,.035,.045,0x252529)
  for(const x of [-.13,.13])add(x,.095,-.19,.034,.19,.045,0x29292b)
  add(-.05,.01,-.68,.05,.15,.77,0xb2b6b0)
  add(-.05,.01,-.68,.062,.055,.64,0x474c51)
  for(let i=0;i<14;i++)for(const side of [-1,1])add(-.05,.01+side*.083,-.35-i*.053,.069,.026,.036,0x232326)
  for(let i=0;i<5;i++)add(-.112,0,-.055-i*.026,.01,.105,.014,0x342e28)
 }else{
 add(0,.01,0,.14,.33,.14,[0x55525a,0x476636,0xcf3123,0x565f67,0x956535,0xe8e5ce][gun-3])
 add(0,.196,0,.075,.075,.075,0xff8424)
 if(gun===8){add(0,.08,.071,.1,.03,.01,0xd52016);add(0,.08,.071,.03,.1,.01,0xd52016)}
 }
}
const flash=new T.PointLight(0xff9944,0,5);cam.add(flash);flash.position.set(.2,0,-.55)
const lights=Array.from({length:2},()=>{let l=new T.PointLight(0xff6933,0,10);scene.add(l);return l})
let last=0,frames=0,sample=0
function frame(ms){
 requestAnimationFrame(frame)
 let t=ms*.001,dt=Math.min(.07,t-last);last=t
 frames++
 if(ms-sample>=1000){
  if(stats.checked)hud('fps',Math.round(1000*frames/(ms-sample))+' FPS  /  '+canvas.width+' × '+canvas.height)
  frames=0;sample=ms
 }
 dyn.count=0;glow.count=lanterns;rim.count=aura.count=0
 for(const [id,label] of labels){
  label.visible=false
  if(!state?.players.some(p=>p.id===id)){
   scene.remove(label);label.material.map.dispose();label.material.dispose();labels.delete(id)
  }
 }
 const play=me&&state.phase!=='lobby'&&state.phase!=='lost'
 const blend=Math.max(0,Math.min(1,1-(performance.now()-received)/50))
 if(play){dt*=state.speed;t=state.time+(previousTime-state.time)*blend}
 const tm=t,angle=play?tm*.045+.28:.17,day=S(angle),light=T.MathUtils.clamp(day*1.9+.24,0,1)
 const sight=22+16*light
 scene.fog.near=3+4*light;scene.fog.far=sight
 scene.fog.color.set(0x101827).lerp(color.set(0x455464),light)
 sky.material.uniforms.top.value.set(0x040916).lerp(color.set(0x182b44),light)
 hemi.intensity=.55+light*.73;hemi.color.set(0x94baff).lerp(color.set(0xffebda),light)
 sun.intensity=.23+light*.92;sun.position.set(.34,Math.abs(day)+.19,-C(angle))
 orb.position.set(25,day*78,-C(angle)*78).multiplyScalar(day<-.1?-1:1);orb.scale.setScalar(day<-.1?5:10)
 orb.material.color.set(day<-.1?0xbadfff:0xd8a46f)
 for(let j=0;j<32;j++)box((j*53+tm*.48)%170-85,18+j%6*2,(j*87)%162-81,8+j%9,1.6,5,0xebdcca)
 lights.forEach(l=>l.intensity=0)
 hand.visible=!!play&&!!me.hp&&!me.fallen
 if(!play){
 cam.position.set(0,1.25,69);cam.rotation.set(.064,-.035,0)
 for(let [i,type] of ['walker','burst','runner','crawler','witch'].entries())model({x:[2.1,4.4,-.3,1.3,6.5][i],z:[65,63,62,65,59][i],a:3.6,type,h:[2,2.4,1.8,.58,2.4][i],id:i},t*.33)
 }else{
 const view=smooth(me,blend)
 cam.position.set(view.x,view.y+(me.hp&&!me.fallen?1.62:.52),view.z);cam.rotation.set(pitch,-aim,me.fallen&&!reduced.matches?.18:0)
 if(held!==gun)weapon()
 hand.position.set(.235,-.236+(keys&15?S(t*13)*.012:0)-Math.min(.3,me.reload>0?me.reload:0),-.42+kick)
 hand.rotation.set(gun===9?.12:kick,gun===9?.37:.15,0)
 if(gun===9&&hand.visible&&me.sawEnd>state.wallTime&&!me.safe){
  hand.position.y+=.007*S(t*118)
  hand.rotation.z=.018*C(t*94)
  if(ac&&ac.currentTime>=sawNoiseAt){
   sawNoiseAt=ac.currentTime+.065
   tone(172+S(t*19)*24,.12,false,.14);tone(0,.11,true,.14)
  }
 }
 flash.intensity=kick*37
 for(const m of state.mobs){
  if(m.windup)boulder(m.x+.5*S(m.a),5.3,m.z-.5*C(m.a),.4,m.windup)
  if(m.jump){
   for(let i=0;i<36;i++){
    const angle=i*PI/18
    box(m.jump.x+3.6*S(angle),.055,m.jump.z+3.6*C(angle),.52,.08,.15,0xff481e,-angle,0,glow)
   }
  }
  const actor=smooth(m,blend)
  if((actor.x-view.x)**2+(actor.z-view.z)**2>sight*sight)continue
  if((actor.x-view.x)*S(aim)-(actor.z-view.z)*C(aim)<-4&&Math.abs(pitch)<.45)continue
  model(actor,t*1.25)
 }
 for(let p of state.players)if(p.id!==myId&&p.hp)teammate(p,view,blend,sight)
 for(let b of state.build){
 const {x,z,w,d,a}=b
 if(b.type==='wall'){
 for(let j=0;j<5;j++)box(x,.16+j*.31,z,w,.29,d,j%2?0x78462e:0x9a6941)
 for(let i of [-1,1])box(x+i*(w-1)*.54,.8,z+i*(d-1)*.54,w===1?1.06:.18,1.6,d===1?1.06:.18,0x333638)
 }else{
 box(x,.46,z,.72,.92,.72,0x444a49);box(x,1.08,z,.98,.45,.93,0x787c63,a)
 box(x+.57*S(a),1.33,z-.57*C(a),.17,.16,1.1,0x151d27,a)
 box(x,1.4,z,.16,.12,.15,0x65ffd2,0,0,glow)
 }
 }
 let li=0
 for(const item of state.items){
 let o=smooth(item,blend)
 if((o.x-view.x)**2+(o.z-view.z)**2>sight*sight)continue
 let {x,y,z,type,r}=o
 if(type==='grenade'){
  box(x,y,z,.23,.24,.23,0x41513f,t*8,t*5)
  box(x,y,z,.25,.082,.25,0xffb62c,t*8,t*5,glow)
  continue
 }
 if(type==='boulder'){boulder(x,y,z,t*6,o.goal);continue}
 if(type==='bolt'||type==='spit'){
  const acid=type==='spit',size=acid?.26:.17
  box(x,y,z,size,size,size,acid?0xd7ff40:0xffacff,t*3,t,glow)
  for(let j=1;j<=4;j++){
   const l=j*.014,k=size*(1-j*.17)
   box(x-o.vx*l,y-o.vy*l,z-o.vz*l,k,k,k,acid?0x8de21d:0xcb26ff,t,0,glow)
  }
 }else if(type==='acid'){
  for(let j=0;j<12;j++){
   const a=j*PI/6
   box(x+S(a)*1.28,y,z+C(a)*1.28,.72,.035,.69,0x8acb18,a,0,glow)
  }
  box(x,y,z,1.94,.045,1.94,0x709b17,.2,0,glow)
  for(let j=0;j<8;j++)box(x+S(j*3),y+.06+.12*S(t*6+j),z+C(j*3),.1,.15,.1,0xc0ff30,0,0,glow)
 }else if(type==='supply'){
 box(x,.29,z,.52,.45,.52,0xece6d1)
 box(x,.53,z,.35,.02,.1,0xc21d14);box(x,.53,z,.1,.02,.35,0xc21d14)
 box(x,.9+S(t*3)*.1,z,.18,.18,.18,0x63ff89,t,0,glow)
 }else if(type==='gas'||type==='fire'){
 for(let j=0;j<(quality.value==="low"?16:32);j++){
 let a=j*39,radius=r*Math.sqrt((j+1)/52)
 box(x+S(a)*radius,(t+j*.71)%1.3,z+C(a)*radius,.19,.26,.19,type==='gas'?0x99c942:pick([0xff7122,0xffc81e]),0,0,glow)
 }
 }else box(x,y,z,.2,.28,.2,type==='flare'?0xff2828:0xffaf42,t,0,glow)
 if(['fire','flare'].includes(type)&&li<lights.length){
 let l=lights[li++];l.position.set(x,y+.9,z);l.intensity=42+R()*12
 for(let j=0;j<18;j++)box(x+R()*.4-.2,y+R()*1.4,z+R()*.4-.2,.05,.09,.05,0xff5522,0,0,glow)
 }
 }
 }
 kick=Math.max(0,kick-dt);marker-=dt;$('cross').textContent=marker>0?'×':'+'
 for(let l of lines){
 l.life-=dt
 let a=new T.Vector3(l.x,l.y,l.z),b=new T.Vector3(l.n,l.u,l.v)
 if(l.owner===myId)a.set(.21,-.2,-.85).applyMatrix4(cam.matrixWorld)
 const mid=a.clone().lerp(b,.5)
 obj.position.copy(mid);obj.lookAt(b);obj.scale.set(.012,.012,a.distanceTo(b));obj.updateMatrix()
 glow.setMatrixAt(glow.count,obj.matrix);glow.setColorAt(glow.count++,color.set(l.owner===-1?0xb756fa:0xffdd83))
 }
 lines=lines.filter(l=>l.life>0)
 const budget=quality.value==='low'?240:800
 if(bits.length>budget)bits=bits.slice(-budget)
 for(let p of bits){
 p.life-=dt;p.x+=p.dx*dt;p.z+=p.dz*dt;p.y+=p.dy*dt;p.dy-=19*dt
 if(p.y<.03){if(!p.boom)stains.push(p);p.life=0;continue}
 let s=p.size*Math.min(1,p.life*4)
 if(s>0)box(p.x,p.y,p.z,s,s,s,p.c,p.life*5,t,p.boom?glow:dyn)
 }
 bits=bits.filter(p=>p.life>0);if(stains.length>budget/2)stains=stains.slice(-budget/2)
 for(let p of stains)box(p.x,.013,p.z,p.size*2,.014,p.size*2,p.c)
 sky.position.copy(cam.position);weather(ms*.001);upload(dyn);upload(glow);upload(rim);upload(aura);renderer.render(scene,cam)
}
requestAnimationFrame(frame)
