const fs=require('fs'),path=require('path')
const folder=path.join(__dirname,'music')
// Read timing from a single Ogg audio stream. Playback stays in Web Audio.
function oggDuration(file){
 const b=fs.readFileSync(file)
 let serial,rate,skip=0,last=-1,ended=false
 for(let i=0;i<b.length;){
  if(i+27>b.length||b.toString('ascii',i,i+4)!=='OggS'||b[i+4]!==0)throw Error('Invalid Ogg page')
  const n=b[i+26],start=i+27+n
  let end=start
  if(start>b.length)throw Error('Incomplete Ogg page')
  for(let j=i+27;j<start;j++)end+=b[j]
  if(end>b.length)throw Error('Truncated Ogg audio')
  const id=b.readUInt32LE(i+14)
  if(b[i+5]&2){
   const vorbis=end-start>=30&&b[start]===1&&b.toString('ascii',start+1,start+7)==='vorbis'
   const opus=end-start>=19&&b.toString('ascii',start,start+8)==='OpusHead'
   if(vorbis||opus){
    if(serial!==undefined)throw Error('Multiple Ogg streams')
    serial=id;rate=opus?48000:b.readUInt32LE(start+12)
    if(opus)skip=b.readUInt16LE(start+10)
   }
  }
  if(id===serial){
   const position=Number(b.readBigInt64LE(i+6))
   if(position>=0)last=position
   if(b[i+5]&4)ended=true
  }
  i=end
 }
 if(!rate||!ended||!Number.isSafeInteger(last)||last<=skip)throw Error('Expected complete Vorbis or Opus audio')
 return (last-skip)/rate
}

function analyze(file){
 if(path.extname(file).toLowerCase()==='.ogg'){
  let duration
  try{duration=oggDuration(file)}catch(e){console.warn('Trying FFmpeg for',path.basename(file),e.message)}
  if(duration){
   if(duration<4)throw Error('Track too short')
   return withCues(file,duration,[[0,120]],true)
  }
 }
 const compressed=path.extname(file).toLowerCase()!=='.wav'
 let b
 if(compressed){
  // Decode locally for timing only. The LAN streams the original file.
  const result=require('child_process').spawnSync('ffmpeg',['-nostdin','-loglevel','error','-protocol_whitelist','file,pipe','-i',file,'-vn','-ac','1','-ar','22050','-c:a','pcm_s16le','-f','wav','pipe:1'],{maxBuffer:256*1024*1024})
  if(result.error?.code==='ENOENT')throw Error('Install FFmpeg on the host or use PCM WAV')
  if(result.error||result.status!==0)throw Error('FFmpeg could not decode this track')
  b=result.stdout
 }else b=fs.readFileSync(file)
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE')throw Error('Expected WAV')
 let fmt,data
 for(let i=12;i+8<=b.length;){
  const n=b.readUInt32LE(i+4),tag=b.toString('ascii',i,i+4)
  if(tag==='fmt ')fmt=i+8
  if(tag==='data'){data=b.subarray(i+8,i+8+n);break}
  i+=8+n+(n%2)
 }
 if(!fmt||!data||b.readUInt16LE(fmt)!==1||b.readUInt16LE(fmt+14)!==16)throw Error('Use 16-bit PCM WAV')
 const channels=b.readUInt16LE(fmt+2),rate=b.readUInt32LE(fmt+4)
 if(![1,2].includes(channels)||rate<8000||rate>192000)throw Error('Unsupported format')
 const stride=channels*2,duration=data.length/stride/rate
 if(duration<4)throw Error('Track too short')
 // Estimate rhythmic intensity from attacks in bass and treble, in 10 ms frames.
 const flux=[]
 let bass=0,prev=0,lo=0,hi=0
 for(let i=0;i+stride<=data.length;){
  let l=0,h=0
  const end=Math.min(data.length-stride+1,i+stride*Math.round(rate/100))
  for(;i<end;i+=stride){
   const x=data.readInt16LE(i)
   bass+=(x-bass)*850/rate
   l+=Math.abs(bass);h+=Math.abs(x-prev);prev=x
  }
  flux.push(Math.max(0,Math.log((h+500)/(hi+500)))+.5*Math.max(0,Math.log((l+500)/(lo+500))))
  lo=l;hi=h
 }
 const cues=[]
 for(let t=0;t<duration;t+=4){
  const a=flux.slice(t*100,t*100+400)
  if(a.length<200)break
  // Dense subdivisions indicate blast beats. Count stronger accents
  // separately so sustained guitar noise won't mask a breakdown.
  function attacks(threshold){
   let hits=0
   for(let j=1;j<a.length-1;j++)if(a[j]>threshold&&a[j]>=a[j-1]&&a[j]>a[j+1]){hits++;j+=8}
   return hits*100/a.length
  }
  cues.push([t,attacks(.4)>=6?180:attacks(.8)<1.7?65:120])
 }
 return withCues(file,duration,cues)
}
function withCues(file,duration,cues,browserTiming=true){
 const map=file.slice(0,-path.extname(file).length)+'.json'
 if(fs.existsSync(map)){
  const custom=JSON.parse(fs.readFileSync(map,'utf8'))
  if(custom[0]?.[0]!==0||!custom.every(([t,bpm],i)=>Number.isFinite(t)&&t<duration&&(!i||t>custom[i-1][0])&&Number.isFinite(bpm)&&bpm>=30&&bpm<=360))throw Error('Bad timing map')
  return {file,duration,cues:custom}
 }
 return {file,duration,cues,browserTiming}
}
const tracks=[]
const types={'.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.flac':'audio/flac','.m4a':'audio/mp4'}
function scan(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name)
  if(entry.isDirectory()){scan(file);continue}
  const mime=types[path.extname(file).toLowerCase()]
  if(!entry.isFile()||!mime)continue
  try{tracks.push({...analyze(file),mime})}catch(e){console.warn(entry.name,e.message)}
 }
}
fs.mkdirSync(folder,{recursive:true})
scan(folder)
tracks.sort((a,b)=>a.file.localeCompare(b.file,'en',{numeric:true}))
if(!tracks.length){
 tracks.push({file:path.join(__dirname,'public/ash.ogg'),duration:60,cues:[[0,120],[8,240],[16,60],[24,240],[32,120],[40,60],[48,240],[56,120]]})
 tracks.push({file:path.join(__dirname,'public/song0.ogg'),duration:48,cues:[[0,240],[8,60],[16,120],[24,240],[32,60],[40,240]]})
 tracks.push({file:path.join(__dirname,'public/song1.ogg'),duration:48,cues:[[0,120],[8,240],[16,120],[24,240],[32,120],[40,240]]})
 tracks.push({file:path.join(__dirname,'public/metal0.ogg'),duration:48,cues:[[0,120],[8,180],[24,65],[32,180]]})
 tracks.push({file:path.join(__dirname,'public/metal1.ogg'),duration:48,cues:[[0,65],[8,240],[24,120],[32,240]]})
}
for(let i=tracks.length-1;i>=0;i--)if(!fs.existsSync(tracks[i].file))tracks.splice(i,1)
if(!tracks.length)tracks.push({silent:true,title:'No audio',duration:60,cues:[[0,120]]})
const titles={'ash.ogg':'Ashfall','song0.ogg':'Iron Teeth','song1.ogg':'Black Pine','metal0.ogg':'Foundry','metal1.ogg':'Winter Siege'}
for(const track of tracks)if(!track.silent)track.title=track.mime?path.parse(track.file).name.slice(0,20):titles[path.basename(track.file)]
console.log('Level playlist. Tracks loaded:',tracks.length)
tracks.forEach((t,i)=>console.log(i+1,t.silent?t.title:path.basename(t.file)))
// Keep file indices stable for HTTP and shuffle only the level order.
let deck=[],previous=-1
function reset(){
 deck=[]
}
function indexAt(level){
 while(deck.length<level){
  const bag=tracks.map((_,i)=>i)
  for(let i=bag.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[bag[i],bag[j]]=[bag[j],bag[i]]
  }
  if(bag.length>1&&bag[0]===(deck.at(-1)??previous)){
   const j=1+Math.floor(Math.random()*(bag.length-1))
   ;[bag[0],bag[j]]=[bag[j],bag[0]]
  }
  deck.push(...bag)
 }
 return deck[level-1]
}
function position(level,seconds){
 const index=indexAt(level),track=tracks[index]
 previous=index
 const offset=seconds%track.duration
 const [from,bpm]=track.cues.findLast(([t])=>offset>=t)
 return {index,loop:Math.floor(seconds/track.duration),silent:track.silent,offset,from,bpm,title:track.title,next:indexAt(level+1),
  duration:track.duration,remaining:track.duration-offset}
}
module.exports={tracks,position,indexAt,reset}
