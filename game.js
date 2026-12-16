'use strict'
let beat=0,nextBeat=0
let hazard=0,special=0,explosion=0
let aimHeld=false,aimPhase=0,ads=0
let mode='menu',keys={},firing=false,sound=true,audio,locked=false,drag=false
const roundSeconds=180,killBonus=2,bonusLimit=30
const info='独占 A 区每秒 +1%，双方在场时暂停占领。站在区内击倒对手 +2%，每队累计最多 +30%。先到 100% 或 3 分钟结束时领先者获胜。平分进入加时，先得分者胜。'
const onPoint=p=>flat(p)<5
function scoreState(){return {score:0,bonus:0,partial:0,kills:0}}
function awardKnockout(side,eligible){
 side.kills++
 if(!eligible||side.bonus>=bonusLimit||player.score>=100||team.score>=100)return 0
 side.bonus+=killBonus
 side.score=Math.min(100,side.score+killBonus)
 return killBonus
}
function updatePoint(dt){
 const a=!dead&&onPoint(player.p)
 const b=enemies.some(e=>!e.respawn&&onPoint(e.p))
 stat=a&&b?2:a?1:b?-1:0
 if((stat===1||stat===-1)&&player.score<100&&team.score<100){
  const owner=a?player:team
  owner.partial+=dt
  if(owner.partial>=1-1e-8){
   owner.partial=Math.max(0,owner.partial-1)
   owner.score=Math.min(100,owner.score+1)
  }
 }
 if(time<roundSeconds-1e-8&&player.score<100&&team.score<100)return
 if(player.score===team.score)return
 const win=player.score>team.score
 beep(win?330:220,win?1320:44,.9,.12)
 screen(win?'win':'lose')
}
function clockText(seconds){
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
function matchClock(){
 const left=Math.max(0,Math.ceil(roundSeconds-time-1e-8))
 return left?clockText(left):'加时'
}
function beep(f,end,len=.1,vol=.045,type='triangle'){
 if(!sound||!audio)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g);g.connect(audio.destination);o.start();o.stop(t+len)
}
function music(){
 if(time<nextBeat)return
 nextBeat=time+.15
 let n=beat++%32
 if(n%4===0)beep(123,34,.23,.085,'sine')
 if(n%8===4){beep(226,87,.12,.024,'triangle');beep(4200,390,.055,.009,'sawtooth')}
 if(n%2===0)beep(5800,3500,.035,.004,'square')
 let root=[110,130.81,87.31,98][Math.floor(n/8)]
 if([0,3,6].includes(n%8))beep(root,root*.99,.29,.038)
 if(n%4===2){let f=root*[3,4,6,4,3,4,2,3][Math.floor(n/4)];beep(f,f,.27,.013,'sine')}
}
let rainfall
function rainSound(context){
 const length=context.sampleRate*4,buf=context.createBuffer(1,length,context.sampleRate)
 let data=buf.getChannelData(0),low=0
 for(let i=0;i<length;i++){
  const white=Math.random()*2-1
  low=low*.978+white*.022
  data[i]=white*.29+low*2.3
 }
 for(let i=0;i<340;i++){
  let at=Math.floor(Math.random()*(length-1600)),hz=700+Math.random()*2800
  for(let j=0;j<1600;j++)data[at+j]+=.35*Math.sin(TAU*j*hz/context.sampleRate)*Math.exp(-j/220)
 }
 let src=context.createBufferSource(),gain=context.createGain()
 src.loop=true;src.buffer=buf;gain.gain.value=0;src.connect(gain);gain.connect(context.destination);src.start()
 return gain
}
function initSound(){
 if(!audio){audio=new AudioContext();rainfall=rainSound(audio)}
 audio.resume()
 rainfall.gain.setTargetAtTime(sound&&mode==='play'?.041:0,audio.currentTime,.1)
}
$('sound').onclick=()=>{
 sound=!sound;$('waves').setAttribute('d',sound?'M15 8Q19 12 15 16M18 5Q25 12 18 19':'M15 9L21 15M21 9L15 15')
 initSound();beep(600,940)
}
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),flat=v=>Math.hypot(v.x,v.z)
let player,enemies,team,time,yaw,pitch,reload,ammo,dash,heal,ult,boost,damage,kick,hit,crit,cd,notice,noticeTime,laserTime,dead,jumps,walk,heat,prev,stat
const bullets=[],pops=[],ray=new T.Ray(),tmp=V(),lineGeo=new T.BufferGeometry().setFromPoints([V(),V()])
let trace=new T.Line(lineGeo,new T.LineBasicMaterial({color:cyan}));scene.add(trace)
function person(z,hp){return {p:V(0,0,z),v:V(),hp,score:0,kills:0}}
function note(t,d=1.35){notice=t;noticeTime=d}
const roster=[['赤兔',226,0,-13],['流火',168,-6,-6],['夜鸦',168,6,-6]]
const debrisAt=V()
function deploy(i){
 const [name,maxHP,x,z]=roster[i],r=person(z,maxHP)
 r.p.x=x
 return Object.assign(r,{name,maxHP,i,rig:squadRigs[i],respawn:0,stun:0,burst:0,shotTimer:1.68+i*.6,aimAt:null,stride:i*2,reaction:0,enemyKicks:[0,0]})
}
// The camera and the hit ray use the same animated offset. Mouse input stays independent.
let climb,drift,liftSpeed,sideSpeed,chain
function resetClimb(){climb=drift=liftSpeed=sideSpeed=chain=0}
function recoilShot(){
 chain=Math.min(chain+1,9)
 const strength=(1-.43*ads)*(boost?.72:1)
 liftSpeed+=strength*(.47+.035*chain)
 sideSpeed+=strength*(.20*Math.sin(chain*1.85)+.09*(Math.random()-.5))
}
function recoverAim(dt){
 const release=shotAge>.155
 if(release)chain=0
 liftSpeed*=Math.exp(-dt*29);sideSpeed*=Math.exp(-dt*24)
 climb=Math.min(.132,climb*Math.exp(-dt*(release?10:2.4))+liftSpeed*dt)
 drift=drift*Math.exp(-dt*(release?12:4))+sideSpeed*dt
}
function reset(){
 resetActions()
 aimHeld=false;ads=aimPhase=0
 beat=nextBeat=hazard=explosion=0;special=6;warning.visible=false
 player=Object.assign(person(14,250),scoreState());team=scoreState();enemies=squadRigs.map((_,i)=>deploy(i))
 time=yaw=pitch=reload=dash=heal=boost=damage=kick=hit=cd=laserTime=dead=jumps=walk=heat=0
 ult=30;ammo=28;stat=0
 for(let b of bullets)removeOrb(b.obj)
 bullets.length=pops.length=0
 note('独占 A 区每秒 +1%   ·   区内击倒 +2%',3)
}
function screen(next){
 mode=next;keys={};aimHeld=firing=drag=false;ads=aimPhase=0
 $('menu').hidden=mode!=='menu';$('sound').hidden=mode==='play'
 $('dialog').hidden=['menu','play'].includes(mode)
 if(mode==='play'){
  document.activeElement.blur()
  prev=performance.now()
  initSound()
  try{$('world').requestPointerLock()?.catch(()=>note('按住鼠标拖动视角，方向键也可瞄准',3))}catch{}
  beep(330,880,.28);return
 }
 if(rainfall)rainfall.gain.setTargetAtTime(0,audio.currentTime,.07)
 if(document.pointerLockElement)document.exitPointerLock()
 $('heading').textContent={help:'操作指南',pause:'对决暂停',win:'胜利！',lose:'惜败！'}[mode]||''
 $('resume').textContent=mode==='pause'?'继续对决':mode==='help'?'开始对决':'再战一局'
 const desc=$('desc')
 if(mode==='win'||mode==='lose'){
  const reason=time>roundSeconds+.001?'加时决胜':Math.max(player.score,team.score)>=100?'进度达标':'时间到'
  desc.textContent=reason+'　'+player.score+'% 对 '+team.score+'%　｜　击倒 '+player.kills+' 次　｜　'+clockText(Math.round(time))
 }else{
  desc.textContent=mode==='pause'?info+'　击倒奖励已获 '+player.bonus+'% / '+bonusLimit+'%':info
 }
}
function begin(){reset();screen('play')}
$('play').onclick=begin;$('help').onclick=()=>screen('help')
$('resume').onclick=()=>mode==='pause'?screen('play'):begin()
$('back').onclick=()=>screen('menu')
document.addEventListener('pointerlockchange',()=>{
 let was=locked;locked=!!document.pointerLockElement
 if(was&&!locked&&mode==='play')screen('pause')
})
addEventListener('blur',()=>{if(mode==='play')screen('pause')})
addEventListener('mousemove',e=>{
 if(mode!=='play'||(!locked&&!drag)||dead)return
 swayX=clamp(swayX-e.movementX*.00023,-.026,.026);swayY=clamp(swayY+e.movementY*.00023,-.018,.018)
 const sensitivity=.00022*$('sense').value*(1-.48*ads)
 yaw-=e.movementX*sensitivity
 pitch=clamp(pitch-e.movementY*sensitivity,-1.34,1.34)
})
$('world').onmousedown=e=>{
 if(mode!=='play'||dead)return
 if(e.button===0)firing=true
 if(e.button===2){aimHeld=true;soundLayer(.08,.07,1850)}
 drag=firing||aimHeld
}
addEventListener('mouseup',e=>{
 if(e.button===0)firing=false
 if(e.button===2)aimHeld=false
 drag=firing||aimHeld
})
oncontextmenu=e=>e.preventDefault()
addEventListener('keyup',e=>keys[e.code]=false)
function direction(){
 let x=(keys.KeyD?1:0)-(keys.KeyA?1:0),z=(keys.KeyS?1:0)-(keys.KeyW?1:0)
 return V(x,0,z).normalize().applyAxisAngle(V(0,1,0),yaw)
}
function startPulse(){
 cast=castLength;beep(154,870,.28,.055);soundLayer(.22,.11,956)
}
function releasePulse(){
 soundLayer(.36,.31,380,'lowpass')
  heal=9;player.hp=Math.min(250,player.hp+90);blast.position.copy(player.p);blast.position.y+=.55
  beep(285,1140,.5)
  for(const enemy of enemies)if(!enemy.respawn&&player.p.distanceTo(enemy.p)<7&&!blocked(player.p.clone().add(V(0,1,0)),enemy.p.clone().sub(player.p).normalize(),enemy.p.distanceTo(player.p))){
   enemy.v.copy(enemy.p).sub(player.p).normalize().multiplyScalar(24);enemy.v.y=6;enemy.stun=.65
   hurtEnemy(enemy,45,false)
  }
 }
function refill(){if(!reload&&!boost&&ammo<28){
 if(cast){queuedReload=true;return}
 reload=reloadLength;beep(380,125,.24)}}
addEventListener('keydown',e=>{
 if(mode!=='play'||e.repeat)return
 let k=e.code;keys[k]=true
 if(k==='KeyP'||k==='Escape'){screen('pause');return}
 if(dead)return
 if(k==='Space')e.preventDefault()
 if(k==='Space'&&jumps<2){jumps++;player.v.y=9.7;beep(160,430,.22)}
 if(k==='KeyR')refill()
 if(k==='ShiftLeft'||k==='ShiftRight'){
  if(dash<=0){
   let d=direction();if(!d.lengthSq())d.set(-Math.sin(yaw),0,-Math.cos(yaw))
   player.v.x=d.x*38;player.v.z=d.z*38;dash=3.6;beep(700,55,.34)
  }
 }
 if(k==='KeyE'&&heal<=0&&!cast){
  if(reload)queuedCast=true
  else startPulse()
 }
 if(k==='KeyQ'&&ult>=100){
  ult=reload=0;queuedReload=false;if(queuedCast){queuedCast=false;startPulse()}boost=6;ammo=28;beep(120,1440,.8,.1,'sawtooth');note('超载启动 · 无限弹药')
 }
})
function blocked(o,d,max){
 ray.set(o,d)
 for(let wall of walls)if(ray.intersectBox(wall,tmp)&&o.distanceTo(tmp)<max)return true
 return false
}
function hurtEnemy(enemy,n,head){
 enemy.reaction=.24;enemy.hp-=n;hit=.15;crit=head
 ult=Math.min(100,ult+n*.116)
 let combo=pops.find(p=>p.target===enemy&&p.t>0)
 if(!combo){combo={sum:0,target:enemy};pops.push(combo)}
 combo.sum+=n;combo.p=enemy.p.clone().add(V(0,2.5,0));combo.t=.6
 combo.text=head?'暴击! '+combo.sum:combo.sum;combo.color=head?'#ffe022':'white'
 beep(head?1400:820,head?750:455,.12,.06,'square')
 if(enemy.hp<=0){
  explosion=.52;debrisAt.copy(enemy.p);if(enemy.i===0)hazard=0;enemy.respawn=4.8
  const bonus=awardKnockout(player,!dead&&onPoint(player.p))
  const reward=bonus?'   +'+bonus+'%'+(player.bonus===bonusLimit?'  ·  奖励已满':''):onPoint(player.p)?'':'   进入 A 区争夺进度'
  note('击倒  ×  '+enemy.name+reward,1.5);beep(1046,260,.48,.1)
  pops.push({p:enemy.p.clone().add(V(0,1.4,0)),t:.75,text:'K.O.!',color:'#ffe100',large:true})
 }
}
function shoot(){
 fireImpulse();recoilShot();if(!boost)--ammo
 cd=boost?.063:.118;kick=1;laserTime=.06
 beep(250,39,.16,.095,'sawtooth');beep(1180,160,.08,.05)
 let o=cam.position,d=cam.getWorldDirection(V()),end=o.clone().addScaledVector(d,80)
 ray.set(o,d);let dist=80
 for(let wall of walls)if(ray.intersectBox(wall,tmp)&&tmp.distanceTo(o)<dist)dist=tmp.distanceTo(o)
 let nearest=null,head=false
 for(const enemy of enemies){
  if(enemy.respawn)continue
  let p=enemy.p
  for(let [y,r] of [[2,.49],[1.42,.78],[.7,.56]]){
   let pt=ray.intersectSphere(new T.Sphere(p.clone().add(V(0,y,0)),r),V())
   if(pt&&pt.distanceTo(o)<dist){dist=pt.distanceTo(o);nearest=enemy;head=y===2;break}
  }
 }
 if(nearest)hurtEnemy(nearest,head?44:22,head)
 end.copy(o).addScaledVector(d,dist)
 let start=V(.22*(1-ads),-.16,-.82).applyQuaternion(cam.quaternion).add(o)
 let a=lineGeo.attributes.position;a.setXYZ(0,...start.toArray());a.setXYZ(1,...end.toArray());a.needsUpdate=true;trace.frustumCulled=false
 if(!ammo)refill()
}
function move(who,drive,dt){
 let {p,v}=who,old=p.y
 v.y-=23*dt;p.y+=v.y*dt
 let floorY=0
 for(let k of ['x','z']){
  let change=(drive[k]+v[k])*dt
  p[k]=clamp(p[k]+change,-limit+.5,limit-.5);v[k]*=Math.exp(-dt*6)
  for(let {min,max} of walls){
   if(p.x<=min.x-.48||p.x>=max.x+.48||p.z<=min.z-.48||p.z>=max.z+.48)continue
   if(old>=max.y-.001){floorY=Math.max(floorY,max.y);continue}
   if(change)p[k]=change>0?min[k]-.48:max[k]+.48
   v[k]=0
  }
 }
 if(p.y<=floorY){p.y=floorY;v.y=0;if(who===player)jumps=0}
}
const orbGeo=new T.IcosahedronGeometry(.124,2),orbMat=new T.MeshBasicMaterial({color:0xfff2bb}),
 glowGeo=new T.IcosahedronGeometry(.208,2),glowMat=new T.MeshBasicMaterial({color:0xff003d,transparent:true,opacity:.42})
function rival(enemy,dt){
 const {bot,enemyFlash}=enemy.rig
 const {i,enemyKicks}=enemy
 const flank=i===1?-1:1
 let p=enemy.p,to=player.p.clone().sub(p),dist=flat(to),theta=time*1.12
 let dest=V(3.4*Math.sin(theta),0,3.1*Math.cos(theta*.82))
 if(dist<5&&dist>=3)dest.set(p.x+to.z*.7-to.x*.3,0,p.z-to.x*.7-to.z*.3)
 if(i){
  dest.set(flank*(5.65+1.47*Math.cos(theta+i)),0,2.6*Math.sin(theta*.78+i*2))
  if(enemies[0].respawn)dest.x=flank*2.95
 }else if(flat(p)>4.35&&dist>2.3)dest.set(0,0,0)
 if(dist<3)dest.copy(p).addScaledVector(to,-1.4)
 if(dist<.01)dest.set(p.x+2,0,p.z)
 let drive=dest.sub(p);drive.y=0;drive.clampLength(0,1).multiplyScalar(i?4.1:5)
 for(const other of enemies){
  if(other===enemy||other.respawn)continue
  let separation=p.clone().sub(other.p);separation.y=0
  let gap=separation.length()
  if(gap<2.5)drive.addScaledVector(separation.normalize(),(2.5-gap)*3)
 }
 if(enemy.stun)drive.setScalar(0)
 let before=p.clone()
 move(enemy,drive,dt)
 if(!enemy.stun&&flat(p)>5&&p.y===0&&drive.lengthSq()>6&&p.distanceTo(before)<dt*.65)enemy.v.y=13.4
 bot.position.copy(p);bot.rotation.y=Math.atan2(to.x,to.z)
 poseFoe(enemy,dt,before)
 if(dead||enemy.stun)return
 enemy.shotTimer-=dt
 let origin=p.clone().add(V(0,1.44,0)),target=player.p.clone().add(V(0,1.2,0)),dir=target.sub(origin)
 if(enemy.shotTimer<.52&&!enemy.burst)enemy.aimAt=player.p.clone().add(V(0,1.2,0))
 if(enemy.shotTimer<=0){
  if(blocked(origin,dir.clone().normalize(),dir.length())){enemy.shotTimer=.32;return}
  if(!enemy.burst)enemy.burst=i?2:3
  let hand=enemy.burst%2;enemyKicks[hand]=1;enemyFlash[hand].getWorldPosition(origin)
  let d=(enemy.aimAt||player.p).clone().sub(origin);d.x+=Math.sin(time*16)*.47;d.z+=Math.cos(time*14)*.47
  let obj=new T.Mesh(orbGeo,orbMat);obj.add(new T.Mesh(glowGeo,glowMat));glow(obj,0,0,0,hot,1.7,1.7);scene.add(obj);obj.position.copy(origin)
  bullets.push({obj,source:enemy,v:d.normalize().multiplyScalar(18),age:0})
  beep(125,50,.13,.035,'square');enemy.burst--;enemy.shotTimer=enemy.burst?.19:1.85+i*.18
 }
}
function takeDamage(n,eligible){
 player.hp=Math.max(0,player.hp-n);damage=.39;heat=2.9;beep(95,28,.22,.18,'sawtooth')
 if(!player.hp){
  resetActions();reload=0;dead=3;awardKnockout(team,eligible);boost=0;aimHeld=firing=drag=false;ads=aimPhase=0;noticeTime=hazard=0
 }
}
function danger(dt){
 const enemy=enemies[0]
 if(!enemy.respawn&&!dead){
  special-=dt
  if(special<=0&&player.p.y<.3&&player.p.distanceTo(enemy.p)<14){
   hazard=1.38;special=8.5;warning.position.copy(player.p);warning.position.y=.19
   beep(260,680,.6,.064,'square')
  }
  if(hazard){
   hazard=Math.max(0,hazard-dt)
   let r=3.4*(1-hazard/1.38);wave.scale.setScalar(r)
   warningMat.opacity=.33+.16*Math.sin(time*27)
   if(!hazard){
    beep(160,24,.39,.15,'sawtooth')
    if(player.p.distanceTo(warning.position)<3.5&&player.p.y<1.6&&dash<3.38)takeDamage(48,onPoint(enemy.p))
   }
  }
 }
 warning.visible=hazard>0
}
function removeOrb(obj){scene.remove(obj);for(let child of obj.children)if(child.isSprite)child.material.dispose()}
function projectiles(dt){
 for(let i=bullets.length-1;i>=0;i--){
  let b=bullets[i],p=b.obj.position;b.age+=dt;p.addScaledVector(b.v,dt)
  let a=player.p,d=p.y-a.y
  let yes=!dead&&Math.hypot(p.x-a.x,p.z-a.z)<.72&&d>-.12&&d<2
  if(yes||b.age>3||p.y<0||walls.some(w=>w.containsPoint(p))){
   removeOrb(b.obj);bullets.splice(i,1)
   if(yes&&dash<3.38){
    takeDamage(11,!b.source.respawn&&onPoint(b.source.p))
   }
  }
 }
}
function update(dt){
 time+=dt;music()
 const tick=t=>Math.max(0,t-dt)
 cd=tick(cd);dash=tick(dash);heal=tick(heal);boost=tick(boost);damage=tick(damage);kick=tick(kick* Math.exp(-dt*19))
 noticeTime=tick(noticeTime);laserTime=tick(laserTime);hit=tick(hit);heat=tick(heat)
 advanceActions(dt);recoverAim(dt)
 const zoom=aimHeld&&!dead&&!reload&&!cast&&dash<3.33
 aimPhase=clamp(aimPhase+dt*(zoom?5.9:-8.4),0,1)
 ads=smooth(0,1,aimPhase)
 if(dead){
  dead=tick(dead)
  if(!dead){player.p.set(0,0,14);player.v.setScalar(0);player.hp=250;ammo=28;heal=dash=yaw=pitch=0}
 }else{
  if(!heat)player.hp=Math.min(250,player.hp+14*dt)
  ult=Math.min(100,ult+dt*2.4)
  yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2*(1-.48*ads)
  pitch=clamp(pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.55*(1-.48*ads),-1.34,1.34)
  let drive=direction().multiplyScalar(boost?9:7.7);walk+=drive.length()*dt*1.45
  move(player,drive,dt)
 }
 cam.position.copy(player.p);cam.position.y+=dead?.52:1.68+.032*Math.sin(walk)*(1-.84*ads)
 cam.rotation.set(clamp(pitch+climb,-1.4,1.4),yaw+drift,0,'YXZ');sky.position.copy(cam.position)
 const wide=66+Math.max(0,dash-3.28)*38+(boost?6+7*Math.exp(-12*(6-boost)):0)
 cam.fov=wide+(36-wide)*ads;cam.updateProjectionMatrix()
 for(const enemy of enemies){
  if(enemy.respawn){
   enemy.respawn=tick(enemy.respawn)
   if(enemy.respawn)continue
   Object.assign(enemy,deploy(enemy.i))
  }
  enemy.stun=tick(enemy.stun)
  rival(enemy,dt)
 }
 if(!dead&&(firing||keys.KeyF)&&!cd&&!reload&&!cast)shoot()
 for(const e of enemies)e.rig.bot.visible=e.rig.shade.visible=!e.respawn
 projectiles(dt);danger(dt);explosion=tick(explosion)
 updatePoint(dt)
 ring.material.color.setHex([pink,white,cyan,gold][stat+1]);curtain.material.color.copy(ring.material.color)
 curtain.material.opacity=.18+.06*Math.sin(time*5)
 for(let t of pops)t.t-=dt
 while(pops.length&&pops[0].t<0)pops.shift()

}
function render(){
 poseView()
 for(let i=0;i<sparks.length;i++){
  let o=sparks[i];o.visible=explosion>0
  if(!o.visible)continue
  let t=.52-explosion,a=i*2.4,r=t*(3+i%5)
  o.position.copy(debrisAt).add(V(r*Math.sin(a),1.32+t*(i%9)-t*t*11,r*Math.cos(a)))
  o.scale.set(.19*explosion,.54*explosion,.15*explosion);o.rotation.z=a+t*7
 }
 transit();displayAmmo();weather.visible=false;mirrorPass();updateWeather(time);renderer.clear();renderer.render(scene,cam);renderer.clearDepth()
 if(!dead)renderer.render(view,eye)
 drawHUD()
}
function loop(now){
 requestAnimationFrame(loop)
 if(mode!=='play')return
 let dt=Math.max(0,Math.min(.1,(now-prev)/1000));prev=now
 while(dt>0&&mode==='play'){let step=Math.min(dt,1/90);update(step);dt-=step}
 render()
}
requestAnimationFrame(loop)
const portrait=new Image();portrait.src='cover.png'
const black='#110c24',aqua='#2dfaff',red='#ff245f',yellow='#ffdf12'
function drawHUD(){
 let c=ctx,w=W/U,h=H/U,X=w/2,Y=h/2
 c.clearRect(0,0,W,H);c.save();c.scale(U,U)
 function panel(x,y,width,height,col,skew=0){
  c.fillStyle=col;c.beginPath();c.moveTo(x+skew,y);c.lineTo(x+width+skew,y);c.lineTo(x+width,y+height);c.lineTo(x,y+height);c.fill()
 }
 function label(str,x,y,size,col='white',stroke=0,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.font='italic 900 '+size+'px Arial,"PingFang SC",sans-serif'
  c.lineJoin='round';c.lineWidth=stroke;c.strokeStyle=black
  if(stroke)c.strokeText(str,x,y)
  c.fillStyle=col;c.fillText(str,x,y)
 }
 function locate(v){
  let pt=v.clone().project(cam);return [X+pt.x*X,Y-pt.y*Y,pt.z<1&&pt.z>0&&Math.abs(pt.x)<1&&Math.abs(pt.y)<1]
 }
 let vignette=c.createRadialGradient(X,Y,Y*.59,X,Y,X*1.24)
 vignette.addColorStop(0,'#09061c00');vignette.addColorStop(.72,'#120e291e');vignette.addColorStop(1,'#0f092b93')
 c.fillStyle=vignette;c.fillRect(0,0,w,h)
 if(damage||boost||heal>8.6){
  let grad=c.createRadialGradient(X,Y,Y*.42,X,Y,X*1.1);grad.addColorStop(0,'transparent');grad.addColorStop(1,damage?'#ff0033':aqua)
  c.globalAlpha=damage?damage*2.4:.44;c.fillStyle=grad;c.fillRect(0,0,w,h);c.globalAlpha=1
 }
 if(boost)overdriveLines(c,X,Y)
 else if(dash>3.27)dashLines(c,X,Y)
 const bars=[]
 for(const enemy of enemies){
  if(enemy.respawn)continue
  let t=enemy.p.clone().add(V(0,2.97,0)),[x,y,visible]=locate(t),delta=t.clone().sub(cam.position)
  if(!visible&&ads>.5){
   const center=locate(enemy.p.clone().add(V(0,1.33,0)))
   if(center[2]){x=center[0];y=109;visible=true}
  }
  if(visible&&!blocked(cam.position,delta.clone().normalize(),delta.length())){
   let size=clamp(1450/delta.length(),86,150)
   for(let i=0;i<bars.length;i++){
    if(bars.some(b=>Math.abs(x-b.x)<(size+b.size)*.5+7&&Math.abs(y-b.y)<38))y+=40
   }
   bars.push({x,y,size})
   panel(x-size/2-3,y-3,size+6,14,black,3);panel(x-size/2,y,size*enemy.hp/enemy.maxHP,8,red,2)
   label((enemy.shotTimer<.52||enemy.burst?'!  ':'')+enemy.name,x,y-16,16,enemy.shotTimer<.52?yellow:'white',4)
  }else if(!visible){
   let rel=delta.applyAxisAngle(V(0,1,0),-yaw),angle=Math.atan2(rel.x,-rel.z)
   c.save();c.translate(X,Y);c.rotate(angle);label('▲',0,-129,27,red,4);c.restore()
  }
 }
 for(let p of pops){
  let [x,y,v]=locate(p.p);if(!v)continue
  c.save();c.translate(x+(p.large?0:108),y-90*(.65-p.t));c.rotate(-.14);c.globalAlpha=clamp(p.t*4,0,1)
  if(p.large){
   for(let j=0;j<2;j++){
    c.fillStyle=j?red:black;c.beginPath()
    for(let i=0;i<32;i++){
     let r=(i%2?.58:1)*(1-.15*j),a=i*pi/16
     c.lineTo(r*174*Math.sin(a),r*96*Math.cos(a))
    }
    c.fill()
   }
  }
  label(p.text,0,0,p.large?64:23,p.color,p.large?10:4);c.restore()
 }
 if(!dead&&!reload&&!cast){
  c.save();c.translate(X,Y)
  if(ads>.01)opticHUD(c,smooth(.53,1,ads))
  for(let i=0;i<4;i++){
   c.rotate(pi/2)
   c.globalAlpha=1-ads;panel(-2,5+kick*3,4,11,black);panel(-1,6+kick*3,2,9,'white')
   c.globalAlpha=1
   if(hit){c.save();c.rotate(pi/4);panel(-2,10,4,12,crit?yellow:red);c.restore()}
  }
  if(ads<.78)panel(-1.5,-1.5,3,3,aqua);c.restore()
 }
 for(let i=0;i<2;i++){
  let x=X+(i?21:-164),s=i?team:player,col=i?red:aqua
  panel(x,27,143,40,black,8);panel(x,59,143*s.score/100,6,col,1)
  label(Math.floor(s.score)+'%',x+(i?43:104),44,23,col)
  label(i?'敌队':'玩家',x+(i?108:41),44,14)
 }
 c.save();c.translate(X,47);c.rotate(pi/4);panel(-24,-24,48,48,black);panel(-20,-20,40,40,[red,'white',aqua,yellow][stat+1]);c.restore()
 label('A',X,49,26,black)
 if(!dead&&flat(player.p)>5.5){
  let heading=Math.atan2(player.p.x,player.p.z)-yaw
  c.save();c.translate(X,47);c.rotate(-heading);label('▲',0,-36,13,yellow,3);c.restore()
 }
 label(['敌方占领','争夺据点','正在占领','争夺中'][stat+1],X-34,89,16,'white',4)
 label(matchClock(),X+36,89,18,time>=roundSeconds-30?yellow:'white',4)
 if(noticeTime)label(notice,X,121,17,yellow,4)
 if(hazard&&player.p.distanceTo(warning.position)<3.5){
  panel(X-110,Y+91,212,32,red,9);label('⚠  离开红圈或跳跃！',X,Y+107,17,'white',2)
 }
 if(reload){
  panel(X-41,Y+34,82,4,black);panel(X-40,Y+35,80*(1-reload/reloadLength),2,aqua)
 }
 if(dead)label('重返屋顶  '+Math.ceil(dead),X,Y,46,yellow,8)
 // Hero status and portrait
 panel(38,h-94,310,60,black,12)
 panel(32,h-115,88,87,yellow,15)
 c.save();c.translate(37,h-111);c.transform(1,0,-.17,1,14,0);c.beginPath();c.rect(0,0,80,79);c.clip()
 if(portrait.naturalWidth)c.drawImage(portrait,904,92,465,460,0,0,80,79)
 c.restore()
 label(Math.ceil(player.hp),137,h-72,34,'white',0,'left');label('/ 250',228,h-70,17,'#b8b4cf')
 label('闪频',312,h-72,16,yellow)
 for(let i=0;i<10;i++){
  let x=132+i*20;panel(x,h-51,18,11,'#4d4561',3)
  panel(x,h-51,18*clamp(player.hp/25-i,0,1),11,player.hp<75?red:aqua,3)
 }
 if(ammo<=7&&!boost&&!reload&&!cast)label('R   换弹',X,Y+62+ads*36,16,yellow,4)
 c.translate(ads*216,0)
 for(let [i,key,title,t,glyph] of [[0,'SHIFT','闪现',dash,'»'],[1,'E','脉冲',heal||cast,'+']]){
  let x=X+78+i*81
  panel(x,h-104,74,70,black,12);panel(x+5,h-100,65,44,t?'#504867':'#eafaff',7)
  label(t?t.toFixed(1):glyph,x+41,h-80,t?24:42,t?'white':black)
  label(key+' '+title,x+37,h-45,11)
 }

 if(boost)label('∞',X+274,h-70,44,yellow,4)
 c.beginPath();c.arc(X,h-74,42,0,TAU);c.fillStyle=black;c.fill()
 c.lineWidth=6;c.strokeStyle='#453b60';c.stroke();c.beginPath();c.arc(X,h-74,42,-pi/2,-pi/2+TAU*(boost?boost/6:ult/100))
 c.strokeStyle=boost||ult>=100?yellow:aqua;c.stroke()
 label(boost?boost.toFixed(1):ult===100?'超载':Math.floor(ult)+'%',X,h-78,21,ult>=100?yellow:'white')
 panel(X-16,h-52,32,21,yellow,4);label('Q',X,h-41,16,black)
 c.restore()
}

// Each ray follows a continuous outward trajectory, with a separate ink edge and highlight.
const streaks=Array.from({length:264},(_,i)=>{
 const angle=TAU*(i+rnd()*.95)/264
 return {dx:Math.cos(angle),dy:Math.sin(angle),phase:rnd(),speed:1.24+rnd()*2.6,
  length:.25+rnd()*.32,width:.9+rnd()*3.5,layer:i%6}
})
function dashLines(c,X,Y){
 c.save();c.translate(X,Y)
 c.globalAlpha=clamp((dash-3.27)*6,0,1)
 for(let i=0;i<180;i+=2){
  let {dx,dy,phase}=streaks[i],r=.58+.44*((phase+time*3)%1)
  c.fillStyle=i%4?'#ffffffc0':'#17ffffcf'
  c.beginPath();c.moveTo(dx*X*r,dy*Y*r)
  c.lineTo(dx*X*1.5-dy*4,dy*Y*1.5+dx*4);c.lineTo(dx*X*1.5+dy*4,dy*Y*1.5-dx*4);c.fill()
 }
 c.restore()
}
function overdriveLines(c,X,Y){
 const age=6-boost,burst=Math.exp(-age*5),intensity=(1-.31*ads)*Math.min(1,boost*3.5)
 c.save();c.translate(X,Y)
 c.save();c.scale(X,Y)
 let grad=c.createRadialGradient(0,0,.45,0,0,1.39)
 grad.addColorStop(0,'#07113800');grad.addColorStop(.54,'#12094334');grad.addColorStop(.82,'#1d1267b3');grad.addColorStop(1,'#0edff8df')
 c.globalAlpha=intensity;c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
 const paintRay=(x,y,tx,ty,thick,color,offset=0)=>{
  c.fillStyle=color;c.beginPath();c.moveTo(x,y)
  c.lineTo(tx-dy*(offset+thick),ty+dx*(offset+thick))
  c.lineTo(tx-dy*(offset-thick),ty+dx*(offset-thick));c.closePath();c.fill()
 }
 let dx,dy
 for(let r of streaks){
  dx=r.dx;dy=r.dy
  let border=1/Math.max(Math.abs(dx),Math.abs(dy))
  let phase=(r.phase+(age+.28*(1-burst))*r.speed)%1
  let bold=r.layer===0,thin=r.layer>2
  let distance=(r.length+(bold?.12:0)+burst*.15)*(1-.29*ads)
  let tip=Math.max(.28,border-distance+phase*distance*1.08)
  let end=tip+distance*(thin?.56:1.32)
  let w=r.width*(bold?3.45:thin?.48:1.4)*(1+burst*.6)
  let x=dx*X*tip,y=dy*Y*tip,tx=dx*X*end,ty=dy*Y*end
  c.globalAlpha=intensity*(.42+.54*Math.sin(Math.PI*Math.sqrt(phase)))*Math.min(1,phase*11)
  if(!thin)paintRay(x,y,tx,ty,w*1.44,'#110833',w*.42)
  paintRay(x,y,tx,ty,w,bold?'#29ffff':r.layer===1?'#ff2475':r.layer===4?'#42f9ff':'#ffffff')
  if(bold)paintRay(x+(tx-x)*.13,y+(ty-y)*.13,tx,ty,w*.39,'#f5ffff',-w*.28)
 }
 c.restore()
}
function opticHUD(c,a){
 c.save();c.globalAlpha=a;c.lineCap='round'
 for(let pass=0;pass<2;pass++){
  c.strokeStyle=pass?'#ff3549':'#170922cc';c.lineWidth=pass?2:4
  for(let i=0;i<4;i++){
   c.beginPath();c.arc(0,0,22,i*pi/2+.32,(i+1)*pi/2-.32);c.stroke()
  }
 }
 c.fillStyle='#290d22';c.beginPath();c.arc(0,0,3.25,0,TAU);c.fill()
 c.fillStyle='#ff334c';c.beginPath();c.arc(0,0,2.23,0,TAU);c.fill()
 c.fillStyle='#fff';c.fillRect(-.78,-.78,1.56,1.56)
 c.fillStyle='#d3ffff';c.shadowColor='#03111e';c.shadowBlur=3
 for(let s of [-1,1]){
  c.fillRect(s*45-12,-.75,24,1.5)
  for(let j=0;j<3;j++)c.fillRect(s*(63+9*j),-2,1.3,j===2?8:4)
 }
 for(let i=0;i<3;i++)c.fillRect(-5+i,37+i*11,10-i*2,1.35)
 c.restore()
}
