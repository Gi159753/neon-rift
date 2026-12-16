'use strict'
// Hard surfaces, worn paint and woven gloves share a view-dependent lighting pass.
// Texture coordinates follow each moving piece, including individual fingers.
const obsidian=0x161a25,rubber=0x222332,cloth=0x343340,metal=0x535f70,
 nickel=0xbac3ce,ivory=0xb2aea7,orange=0xd17c1e,brass=0xa77441,redCoat=0xb81032
const finish=new T.ShaderMaterial({
 uniforms:{tex:{value:grit},fire:{value:0},pulse:{value:0},side:{value:1},sunDir:{value:V(.5,.6,-.7)}},
 vertexShader:`attribute vec3 color; attribute float lit;
 varying vec3 wp,np,localP,localN,base;varying float light;
 void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;
 np=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 localP=position;localN=normal;base=color;light=lit;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:`uniform sampler2D tex;uniform float fire,pulse,side;uniform vec3 sunDir;
 varying vec3 wp,np,localP,localN,base;varying float light;
 void main(){
 vec3 n=normalize(np),v=normalize(cameraPosition-wp),r=reflect(-v,n),k=normalize(sunDir);
 vec3 a=abs(localN);
 vec2 p=(a.x>a.y&&a.x>a.z?localP.zy:(a.y>a.z?localP.xz:localP.xy));
 vec3 grain=texture2D(tex,p*3.).rgb;
 vec3 pits=texture2D(tex,p*.69).rgb;
 float brush=texture2D(tex,p*vec2(.084,8.)).r;
 float area=texture2D(tex,p*.073).g;
 float cloth=1.-smoothstep(.03,.065,base.b+base.g*.36);
 float weave=(sin(1200.*(p.x+p.y))*sin(1120.*(p.x-p.y)))*.5+.5;
 float wear=smoothstep(.8,.94,pits.b)*smoothstep(.42,.64,area);
 float face=max(0.,dot(n,v));
 float rim=pow(1.-face,3.);
 float nl=dot(n,k);
 float sun=max(0.,nl);
 float scuff=step(.88,brush)*smoothstep(.5,.87,pits.r);
 vec3 albedo=mix(base,vec3(.29,.34,.4),.52*wear+.3*scuff);
 albedo*=.72+grain.r*.22+pits.r*.16+area*.13;
 albedo*=mix(1.,.69+.54*weave,cloth);
 vec3 col=albedo*(vec3(.34,.41,.59)*(.93+.53*n.y)+vec3(1.94,.98,.46)*sun);
 float metalness=(1.-cloth*.85)*(.72+.26*brush);
 float rough=.6+.4*grain.g;
 float spec=pow(max(0.,dot(r,k)),36.);
 float strip=smoothstep(.5,.88,r.y)*.24+smoothstep(.897,.95,r.y)*.42;
 float sunset=exp(-abs(r.y-.13)*15.)*smoothstep(-.9,.26,-r.z);
 col+=metalness*rough*(vec3(.48,.65,1.)*strip+vec3(1.,.44,.17)*(spec*1.5+sunset*.57));
 col+=vec3(.075,.135,.25)*rim+vec3(1.,.39,.13)*rim*(.18+sun);
 col+=vec3(.052,.136,.17)*pow(max(0.,dot(r,normalize(vec3(-1.,.14,.26)))),8.);
 col+=vec3(.009,.013,.026)*(.5+.5*n.y);
 col+=side*(fire*vec3(.12,.43,.56)*max(0.,-n.z)+pulse*vec3(.02,.41,.46)*max(0.,-n.x+.3));
 // Keep the opponent silhouettes and the sight legible.
 col*=1.-side*(.09+.26*smoothstep(.06,.62,max(col.r,max(col.g,col.b))));
 col=mix(col,base*mix(2.1,.84,side),light);
 col=mix(col,vec3(.42,.23,.37),1.-exp(-.000135*dot(wp-cameraPosition,wp-cameraPosition)));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
const foeFinish=finish.clone()
foeFinish.uniforms.tex.value=grit;foeFinish.uniforms.side.value=0
function panel3(g,c,x,outline,depth=.02,r=.003){
 let profile=new T.Shape()
 outline.forEach(([z,y],i)=>i?profile.lineTo(-z,y):profile.moveTo(-z,y));profile.closePath()
 let geo=new T.ExtrudeGeometry(profile,{depth,bevelThickness:r,bevelSize:r,bevelSegments:2,curveSegments:2})
 let o=shape(g,geo,c,x-depth/2,0,0,1,1,1);o.rotation.order="ZYX";o.rotation.y=pi/2;return o
}
function tube(g,c,points,r=.009){
 let line=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 return shape(g,new T.TubeGeometry(line,24,r,8),c,0,0,0,1,1,1)
}
function axle(g,c,x,y,z,diameter,length){
 return drum(g,c,x,y,z,diameter,length,diameter).rotation.x=pi/2
}
function stud(g,x,y,z,size=.017,s=-1){
 drum(g,nickel,x,y,z,size,.004,size).rotation.z=pi/2
 shape(g,new T.CylinderGeometry(.32,.32,1,6),obsidian,x+s*.003,y,z,size,.003,size).rotation.z=pi/2
}
function labelPlate(g,str,x,y,z,w,h,col='#e6edf6'){
 let map=paint(512,128,p=>{
  p.fillStyle=col;p.font='900 104px Arial';p.textAlign='left';p.fillText(str,4,107,499)
 })
 let o=poster(g,map,x,y,z,w,h,-pi/2)
 o.material.alphaTest=.24;o.material.transparent=false;o.material.depthWrite=true
 return o
}
// Arc projector. Separate energy carriage, ceramic shell and replaceable power core.
const carriage=group(gun),core=group(gun),lock=group(gun)
const coreHome=V(-.092,-.084,-.205)
gun.scale.setScalar(.64)
bevel(gun,rubber,0,-.151,.041,.081,.21,.092,.021).rotation.x=-.29
bevel(gun,obsidian,0,-.012,-.203,.142,.123,.68,.022)
bevel(gun,metal,0,.015,-.095,.153,.128,.449,.025)
bevel(gun,obsidian,0,-.031,-.405,.15,.092,.33,.019)
bevel(gun,rubber,0,-.103,-.469,.121,.137,.162,.029)
for(let i=0;i<8;i++)bevel(gun,obsidian,0,-.091,-.582+i*.024,.145,.095,.012,.003)
for(let s of [-1,1]){
 let sideOutline=[[-.044,-.072],[.099,-.072],[.168,-.033],[.161,.045],[.112,.079],[-.068,.079],[-.123,.033],[-.088,-.025]]
 panel3(gun,ivory,s*.075,sideOutline,.023,.005)
 panel3(gun,metal,s*.082,[[-.11,.016],[-.036,-.086],[.123,-.082],[.089,-.103],[-.057,-.101]],.018)
 panel3(gun,obsidian,s*.087,[[.097,-.071],[.145,-.045],[.145,.033],[.099,.063],[.073,.063],[.036,-.017]],.012)
 for(let i=0;i<5;i++)bevel(gun,obsidian,s*.09,.032,.043-i*.023,.006,.062,.011,.002).rotation.x=-.45
 for(let z of [.116,-.065])stud(gun,.095*s,-.023,z,.016,s)
 panel3(gun,orange,s*.074,[[-.595,-.051],[-.547,.038],[-.346,.02],[-.32,-.061],[-.356,-.089],[-.54,-.089]],.021)
 panel3(gun,obsidian,s*.088,[[-.583,-.046],[-.538,.018],[-.377,.018],[-.402,-.048]],.008)
 for(let i=0;i<6;i++)bevel(gun,metal,s*.094,-.016,-.543+.024*i,.009,.05,.011,.002).rotation.x=.44
 stud(gun,s*.091,-.052,-.362,.018,s)
 tube(gun,brass,[[s*.073,-.036,-.58],[s*.086,.058,-.517],[s*.083,.063,-.361],[s*.071,.02,-.295]],.008)
}
labelPlate(gun,'VOLT   /   07',-.093,-.039,-.002,.095,.022,'#202332')
labelPlate(gun,'RIFT  SYSTEMS',-.091,-.065,-.47,.125,.014,'#100e20')
// Inlaid insignia and edge hardware on the rear housing.
for(let j=0;j<3;j++)bevel(gun,j===2?ice:brass,-.096,.012-j*.018,.095,.004,.009,.038,.001).rotation.x=-.28
for(let j=0;j<6;j++)bevel(gun,obsidian,-.044,-.11-j*.021,.053,.007,.01,.066,.002).rotation.x=-.17
bevel(gun,graphite,0,.028,.144,.163,.126,.091,.019)
bevel(gun,metal,0,.023,.189,.146,.107,.023,.009)
bevel(gun,obsidian,0,.022,.2,.125,.085,.015,.006)
for(let s of [-1,1]){
 bevel(gun,brass,s*.061,.09,.091,.028,.062,.113,.006).rotation.z=s*.21
 bevel(gun,0x252837,s*.063,.111,.117,.033,.055,.079,.006).rotation.z=s*.21
 bevel(gun,ice,s*.058,.123,.159,.016,.009,.005,.001)
}

bevel(carriage,obsidian,0,.091,-.192,.091,.046,.583,.009)
for(let j=0;j<10;j++)bevel(carriage,metal,0,.114,.072-.018*j,.094,.014,.011,.002)
for(let s of [-1,1]){
 bevel(carriage,metal,s*.057,.085,-.274,.024,.068,.32,.009)
 bevel(carriage,ice,s*.072,.082,-.27,.006,.014,.226,.002)
 bevel(carriage,ivory,s*.042,.114,-.26,.037,.026,.22,.006)
 for(let j=0;j<8;j++)bevel(carriage,graphite,s*.061,.11,-.32+j*.019,.01,.036,.008,.002).rotation.x=-.4
}
bevel(carriage,orange,0,.1,-.447,.13,.073,.059,.011)
bevel(carriage,obsidian,0,.137,-.447,.035,.05,.041,.006)
bevel(carriage,hot,0,.15,-.423,.014,.017,.005,.002)
for(let [z,d,c,l] of [[-.578,.154,obsidian,.185],[-.586,.168,metal,.061],[-.623,.149,ice,.025],[-.667,.172,obsidian,.058],[-.711,.135,metal,.044],[-.738,.102,ice,.012]])
 axle(carriage,c,0,.021,z,d,l)
for(let i=0;i<10;i++)bevel(carriage,metal,0,.105,-.579+i*.01,.108,.023,.006,.002)
bake(carriage,finish)
bevel(lock,orange,-.104,.01,-.184,.032,.037,.20,.008)
for(let i=0;i<3;i++)bevel(lock,obsidian,-.121,.012,-.218+.027*i,.006,.026,.012,.002).rotation.x=.45
bake(lock,finish)
bevel(gun,obsidian,-.038,-.022,-.205,.109,.127,.198,.014)
bevel(core,graphite,0,0,0,.089,.211,.147,.015)
bevel(core,metal,0,-.096,0,.102,.04,.162,.008)
bevel(core,obsidian,-.044,.005,0,.016,.154,.12,.006)
for(let i=-1;i<=1;i++)bevel(core,ice,-.056,.017,i*.033,.012,.105,.016,.004)
for(let s of [-1,1]){
 bevel(core,brass,0,.033,s*.073,.084,.138,.012,.003)
 bevel(core,ivory,-.048,-.048,s*.055,.011,.055,.018,.003)
}
for(let j=0;j<4;j++)bevel(core,graphite,-.059,.023-.024*j,0,.009,.008,.127,.002)
bevel(core,orange,0,-.114,0,.096,.012,.143,.004)
bake(core,finish);bake(gun,finish)
const cellLight=glow(core,-.073,.01,0,cyan,.34,.3,.38)
const counterCanvas=document.createElement('canvas');counterCanvas.width=256;counterCanvas.height=128
const displayMap=new T.CanvasTexture(counterCanvas)
let shown=''
poster(gun,displayMap,0,.022,.209,.113,.068)
function displayAmmo(){
 let text=reload?'--':boost?'∞':String(ammo).padStart(2,'0')
 if(text===shown)return
 shown=text
 let p=counterCanvas.getContext('2d');p.clearRect(0,0,256,128)
 p.fillStyle=reload?'#ffb029':ammo>6?'#56ffff':'#ff2345'
 p.font='bold 98px monospace';p.fillText(text,57,93)
 for(let i=0;i<14;i++){p.globalAlpha=i*2<ammo&&!reload?1:.18;p.fillRect(19+i*16,108,13,8)}
 p.globalAlpha=1;displayMap.needsUpdate=true
}
const flashRig=group(gun,0,.02,-.779)
glow(flashRig,0,0,0,0xb7ffff,.97,.86)
glow(flashRig,0,0,0,cyan,1.47,.112)
const ionTip=mesh(flashRig,new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xe7ffff}),0,0,-.186)
ionTip.scale.set(.046,.039,.26)
glow(flashRig,0,0,-.31,cyan,.59,.48)
for(let i=0;i<9;i++){
 let a=i*TAU/9,r=.098+rnd()*.188
 let o=mesh(flashRig,new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i%2?ice:lamp}),r*Math.sin(a),r*Math.cos(a),-.11)
 o.scale.set(.009,.009,.1+rnd()*.14);o.lookAt(V(0,0,.05))
}


// Palm space: +Y along the fingers, +Z out of the back of the glove.
function glove(parent,sign){
 const palm=group(parent),digits=[]
 oval(palm,rubber,0,0,0,.167,.187,.089)
 bevel(palm,cloth,0,.009,.012,.149,.145,.067,.022)
 oval(palm,obsidian,sign*.043,-.03,-.023,.088,.113,.078)
 bevel(palm,obsidian,0,.01,.047,.136,.089,.021,.009)
 for(let i=-1;i<=1;i++)bevel(palm,metal,i*.038,.019,.061,.029,.056,.013,.004).rotation.z=-.13*i
 const wrist=group(palm,0,-.084,0)
 for(let i=0;i<4;i++){
  let size=[.8,.96,1.036,.961][i],x=(i-1.5)*.038*sign
  let first=group(palm,x,.066-Math.abs(i-2)*.006,.002)
  let joint=first,parts=[]
  for(let j=0;j<3;j++){
   let len=[.066,.047,.039][j]*size,rad=.037-j*.002
   if(j===0)rad+=.003
   oval(joint,rubber,0,0,0,rad*1.08,rad,rad*1.05)
   drum(joint,cloth,0,len*.5,0,rad,len*.94,rad*.99)
   oval(joint,obsidian,0,len,0,rad,rad,rad)
   bevel(joint,j===0?metal:rubber,0,len*.51,rad*.45,rad*.8,len*.78,.014,.004)
   if(j===0)bevel(joint,sign===1?orange:brass,0,len*.23,rad*.632,rad*.69,.009,.005,.001)
   if(j===2)oval(joint,rubber,0,len*.91,-.004,rad,len,rad)
   bake(joint,finish);parts.push(joint)
   if(j<2)joint=group(joint,0,len,0)
  }
  digits.push(parts)
 }
 let thumb=group(palm,sign*.055,-.038,-.017),tip=group(thumb,0,.073,0)
 oval(thumb,cloth,0,.037,0,.065,.124,.07)
 bevel(thumb,obsidian,0,.042,.028,.044,.074,.027,.009)
 oval(tip,rubber,0,.023,0,.052,.107,.055)
 bevel(tip,metal,0,.028,.019,.037,.052,.016,.005)
 bevel(tip,orange,0,.028,.029,.026,.008,.006,.002)
 bake(thumb,finish);bake(tip,finish)
 if(sign===1){
  axle(palm,obsidian,0,-.008,.073,.096,.015);axle(palm,brass,0,-.008,.082,.082,.008)
  axle(palm,ice,0,-.008,.087,.065,.007);axle(palm,ink,0,-.008,.091,.052,.006)
  bevel(palm,ice,0,-.009,.096,.012,.033,.005,.002).rotation.z=-.54
 }
 bake(palm,finish)
 function curl(amount,spread=0){
  digits.forEach(([a,b,c],i)=>{
   a.rotation.set(-.13-amount*(.75+.075*(3-i)),0,-sign*(i-1.5)*(.035+spread*.174))
   b.rotation.x=-.09-amount*1.11;c.rotation.x=-.12-amount*.78
  })
  thumb.rotation.set(-.35-amount*.65,sign*.29,-sign*(.86+spread*.29-amount*.5))
  tip.rotation.set(-.21-amount*.62,0,sign*(.2+amount*.36))
 }
 return {palm,wrist,curl}
}
const left=glove(view,1),right=glove(gun,-1)
right.palm.position.set(.047,-.159,.041)
right.palm.rotation.set(0,1.57,-1.53,'YXZ');right.curl(.84)
const armRig=[]
for(let s of [-1,1]){
 let fore=group(view);armRig.push(fore)
 // The sleeve runs from wrist to elbow, with a ribbed flex section at the cuff.
 shape(fore,new T.CylinderGeometry(.118,.051,1,24),cloth,0,.5,0,1,1,1)
 for(let j=0;j<6;j++)drum(fore,j%2?rubber:obsidian,0,.018+j*.023,0,.119+j*.002,.028,.119+j*.002)
 drum(fore,obsidian,0,.20,0,.153,.163,.153)
 for(let i=0;i<12;i++){
  let t=TAU*i/12
  bevel(fore,i%3===0?metal:graphite,.075*Math.sin(t),.204,.075*Math.cos(t),.034,.119,.009,.004).rotation.y=t
 }
 for(let [y,c] of [[.144,brass],[.277,ice],[.3,obsidian],[.328,brass]])drum(fore,c,0,y,0,.165,.022,.165)
 // Continuous ruched textile with an asymmetric seam and woven stripe.
 let fabric=new T.CylinderGeometry(1,1,1,48,72,true),pos=fabric.attributes.position
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),z=pos.getZ(i),a=Math.atan2(x,z),t=pos.getY(i)+.5
  let phase=t*43+1.83*Math.sin(a*2+t*8)+.65*Math.sin(a*3-t*5)
  let roll=.006*Math.sin(phase)-.0026*Math.cos(2*phase)+.0034*Math.cos(a*5+t*4)
  let r=.079+.041*Math.sqrt(t)+roll*(.39+.61*Math.sin(pi*t))
  pos.setXYZ(i,x*r,.312+.702*t,z*r)
 }
 fabric.computeVertexNormals()
 shape(fore,fabric,0xb45b16,0,0,0,1,1,1)
 for(let j=0;j<2;j++)drum(fore,j?brass:obsidian,0,.365+j*.034,0,.218,.03,.218)
 for(let i=0;i<4;i++)bevel(fore,graphite,0,.176+i*.029,.089,.061,.015,.014,.003)
 bake(fore,finish)
}
function connectArm(arm,hand,elbow){
 let base=hand.wrist.getWorldPosition(V()),toward=elbow.sub(base)
 arm.position.copy(base);arm.scale.y=toward.length()
 arm.quaternion.setFromUnitVectors(V(0,1,0),toward.normalize())
}
const aura=group(view),rings=[]
for(let j=0;j<4;j++){
 let o=mesh(aura,new T.RingGeometry(.969,1,80,1,j,j?4.6:TAU),new T.MeshBasicMaterial({color:j%2?ice:0x50aaff,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),0,0,-j*.04)
 rings.push(o)
}
const chargeLight=glow(aura,0,0,0,cyan,.65,.65)
const runes=group(aura)
for(let i=0;i<48;i++){
 let a=i*TAU/48;box(runes,i%4?ice:lamp,Math.sin(a),Math.cos(a),0,.016,i%4?.049:.17,.009).rotation.z=-a
}
bake(runes,finish)
const palmLight=glow(left.palm,0,-.01,.11,ice,.36,.32)


// Red Hare: narrow ceramic mask, carbon under-suit, swept armor fins and split coat.
const bot=group(scene),torso=group(bot,0,1,0),headRig=group(torso,0,.88,.035)
const legs=[],knees=[],boots=[],arms=[],tails=[],enemyFlash=[]
const bakeFoe=g=>bake(g,foeFinish)
oval(torso,rubber,0,.262,0,.566,.916,.394)
oval(torso,obsidian,0,.022,0,.553,.352,.405)
for(let i=0;i<6;i++){
 let d=.437+.024*i
 oval(torso,i%2?obsidian:graphite,0,.075+.067*i,.055,d,.16,.35)
}
bevel(torso,obsidian,0,.04,0,.564,.113,.454,.029)
bevel(torso,brass,0,.044,.223,.162,.094,.038,.012)
oval(torso,obsidian,0,.514,-.03,.779,.538,.493)
bevel(torso,metal,0,.5,-.219,.449,.643,.215,.061)
drum(torso,graphite,0,.772,0,.24,.3,.239)
for(let j=0;j<3;j++)oval(torso,redCoat,0,.739+j*.048,-.016,.56-j*.055,.137,.495-j*.043).rotation.z=.21-j*.15
oval(headRig,obsidian,0,.119,-.025,.386,.492,.408)
oval(headRig,graphite,0,.184,-.056,.453,.375,.481)
oval(headRig,redCoat,0,.215,-.053,.447,.334,.477)
bevel(headRig,obsidian,0,.209,.103,.343,.122,.254,.041).rotation.x=.22
bevel(headRig,metal,0,.25,.074,.133,.157,.261,.038).rotation.x=.38
bevel(headRig,obsidian,0,.094,.086,.354,.299,.287,.064)
bevel(headRig,metal,0,-.004,.171,.178,.185,.127,.039).rotation.x=-.31
bevel(headRig,rubber,0,-.022,.219,.091,.114,.064,.019).rotation.x=-.35
for(let i=0;i<3;i++)bevel(headRig,obsidian,0,-.05+i*.027,.257,.077,.011,.014,.003)
glow(headRig,0,.13,.283,hot,.89,.202,.91)
for(let s of [-1,1]){
 let cheek=group(headRig,.127*s,.077,.163);cheek.rotation.y=s*.54
 bevel(cheek,metal,0,-.041,.034,.097,.183,.056,.018).rotation.z=-s*.45
 bevel(cheek,obsidian,0,.155,-.041,.146,.088,.158,.021).rotation.z=.28*s
 bakeFoe(cheek)
 bevel(headRig,hot,s*.086,.134,.229,.175,.024,.023,.005).rotation.z=s*.27
 bevel(headRig,lamp,s*.063,.129,.243,.066,.011,.009,.002).rotation.z=s*.27
 panel3(headRig,redCoat,s*.114,[[-.329,.636],[-.237,.537],[.072,.186],[-.104,.179]],.048,.006).rotation.z=-.31*s
 panel3(headRig,metal,s*.146,[[-.296,.573],[-.091,.22],[-.146,.203]],.022,.004).rotation.z=-.31*s
 drum(headRig,brass,s*.195,.107,-.019,.11,.037,.11).rotation.z=pi/2
 let plate=group(torso,.174*s,.518,.162)
 plate.rotation.set(-.14,s*.29,s*.29)
 bevel(plate,redCoat,0,0,0,.374,.26,.151,.053)
 bevel(plate,metal,0,-.102,.004,.305,.113,.131,.028)
 bevel(plate,brass,.052*s,.065,.068,.191,.051,.038,.012)
 for(let i=0;i<3;i++)bevel(plate,obsidian,.072*s-i*.034*s,-.015,.081,.015,.059,.012,.003).rotation.z=.31*s
 bakeFoe(plate)
 panel3(torso,graphite,s*.312,[[-.47,.978],[-.347,.464],[-.1,.311],[-.216,.683]],.139,.015).rotation.z=-s*.17
 panel3(torso,redCoat,s*.375,[[-.437,.935],[-.386,.681],[-.224,.652]],.043,.005).rotation.z=-s*.17
 let rib=group(torso,.222*s,.287,.126)
 rib.rotation.set(.09,s*.46,s*.43)
 for(let j=-1;j<=1;j++)bevel(rib,j===0?redCoat:graphite,0,j*.084,0,.188,.087,.103,.023)
 bakeFoe(rib)
 bevel(torso,rubber,.237*s,.035,.17,.119,.154,.14,.025)
 bevel(torso,metal,.237*s,.06,.226,.125,.053,.035,.01)
 let a=group(torso,.429*s,.566,0);arms.push(a)
 oval(a,graphite,0,-.019,0,.266,.305,.305)
 strut(a,rubber,V(),V(.116*s,-.433,-.055),.191)
 bevel(a,metal,.066*s,-.207,-.023,.226,.211,.251,.05).rotation.z=s*.28
 let shoulder=group(a,.055*s,.027,-.035);shoulder.rotation.z=s*.32
 bevel(shoulder,redCoat,0,.026,0,.369,.237,.435,.063)
 for(let j=0;j<3;j++)bevel(shoulder,graphite,.109*s,-.042-j*.042,.058,.191,.038,.376,.012).rotation.z=-s*.11
 bevel(shoulder,metal,0,.089,.09,.296,.086,.269,.024)
 bevel(shoulder,obsidian,.153*s,-.032,.037,.084,.15,.389,.023)
 bevel(shoulder,hot,0,.026,.214,.237,.016,.014,.004)
 bakeFoe(shoulder)
 oval(a,obsidian,.114*s,-.408,-.018,.244,.237,.257)
 let bracer=group(a,.114*s,-.406,0)
 bracer.rotation.x=-.45
 bevel(bracer,obsidian,0,0,.264,.25,.243,.527,.056)
 for(let z of [.19,.37,.404])axle(bracer,metal,0,0,z,.282,.032)
 for(let k of [-1,1])strut(bracer,brass,V(.118*k,-.071,.113),V(.118*k,-.071,.442),.036)
 bevel(bracer,redCoat,0,.076,.24,.282,.176,.413,.039)
 for(let j=0;j<5;j++)bevel(bracer,graphite,0,.153,.14+j*.049,.248,.041,.022,.007)
 for(let [z,r,c] of [[.472,.254,obsidian],[.521,.208,brass],[.558,.197,graphite],[.591,.153,hot],[.617,.097,lamp]])axle(bracer,c,0,0,z,r,.051)
 enemyFlash.push(glow(bracer,0,0,.665,hot,.58,.52))
 bakeFoe(bracer);bakeFoe(a)
 let hip=group(bot,s*.147,.946,0),knee=group(hip,0,-.468,0),boot=group(knee,0,-.466,0)
 legs.push(hip);knees.push(knee);boots.push(boot)
 oval(hip,cloth,0,-.189,-.014,.253,.576,.297)
 bevel(hip,graphite,s*.061,-.241,0,.169,.309,.294,.044)
 bevel(hip,redCoat,s*.104,-.179,.018,.094,.28,.279,.027).rotation.x=.23
 for(let i=0;i<2;i++)drum(hip,rubber,0,-.298-i*.04,0,.246,.029,.299)
 oval(knee,obsidian,0,0,0,.225,.241,.247)
 bevel(knee,metal,0,-.025,.096,.19,.195,.116,.039).rotation.x=.24
 bevel(knee,hot,0,-.039,.154,.109,.014,.008,.003)
 shape(knee,new T.CylinderGeometry(.103,.063,.418,16),rubber,0,-.249,0,1,1,1)
 bevel(knee,redCoat,0,-.243,.045,.158,.324,.151,.041).rotation.x=.095
 bevel(knee,brass,0,-.21,.128,.044,.149,.014,.004)
 bevel(boot,graphite,0,.008,.06,.182,.145,.356,.031)
 bevel(boot,obsidian,0,-.048,.067,.193,.063,.369,.015)
 bevel(boot,metal,0,.003,.194,.189,.084,.131,.024)
 bakeFoe(boot);bakeFoe(knee);bakeFoe(hip)
 let tail=group(torso,s*.232,.08,-.135);tails.push(tail)
 panel3(tail,redCoat,0,[[.093,0],[-.143,.017],[-.335,-.765],[-.087,-.54]],.019,.006)
 panel3(tail,brass,s*.014,[[.081,-.036],[-.124,-.59],[-.146,-.608]],.009,.002)
 bakeFoe(tail)
}
bevel(torso,obsidian,0,.454,.251,.148,.196,.072,.027).rotation.z=.76
bevel(torso,hot,0,.454,.292,.084,.103,.018,.005).rotation.z=.76
glow(torso,0,.454,.32,hot,.48,.48)
bakeFoe(headRig);bakeFoe(torso)
// Segmented cloth bends at the neck, its tip lags the stride.
const clothLinks=[]
let parentLink=group(torso,-.137,.793,-.21)
for(let i=0;i<14;i++){
 let link=group(parentLink,i?-.115:0,0,0),w=.17-i*.007
 bevel(link,i%5===3?0xae0d2b:redCoat,-.058,0,0,.134,w,.024,.007)
 box(link,brass,-.058,-w*.37,.014,.122,.008,.004)
 bakeFoe(link);clothLinks.push(link);parentLink=link
}
// Share the mesh buffers across the squad but keep joint poses independent.
const leadRig={bot,shade,torso,headRig,legs,knees,boots,arms,tails,clothLinks,enemyFlash}
function copyRig(armour){
 const copy=bot.clone(),shadow=shade.clone(),nodes=new Map([[shade,shadow]])
 const paint=foeFinish.clone()
 paint.uniforms.tex.value=grit
 paint.fragmentShader=foeFinish.fragmentShader.replace('vec3 albedo=mix(base,',
  'vec3 pigment=(light<.5 && base.r>.15 && base.g<.04 && base.b<.09)?vec3('+armour+'):base;vec3 albedo=mix(pigment,')
 function bind(a,b){
  nodes.set(a,b)
  if(b.material===foeFinish)b.material=paint
  a.children.forEach((child,i)=>bind(child,b.children[i]))
 }
 bind(bot,copy);scene.add(copy,shadow)
 return Object.fromEntries(Object.entries(leadRig).map(([key,value])=>[key,Array.isArray(value)?value.map(e=>nodes.get(e)):nodes.get(value)]))
}
const squadRigs=[leadRig,copyRig('.92,.24,.025'),copyRig('.31,.043,.74')]
function poseFoe(enemy,dt,before){
 const {bot,shade,torso,headRig,legs,knees,boots,arms,tails,clothLinks,enemyFlash}=enemy.rig
 const {stun,enemyKicks}=enemy
 let {stride,reaction}=enemy
 let v=enemy.p.clone().sub(before).multiplyScalar(1/dt).applyAxisAngle(V(0,1,0),-bot.rotation.y)
 let speed=Math.min(1,flat(v)/4.7),side=clamp(v.x/5,-1,1),forward=clamp(v.z/5,-1,1)
 stride+=dt*10.4*speed
 reaction=Math.max(0,reaction-dt)
 clothLinks.forEach((link,i)=>{
  link.rotation.set(.17*Math.sin(time*5-i*.52),i?.053*Math.sin(time*3-i*.61):-.49-.34*side,
   i?.115*Math.cos(time*6-i*.53):.1-.27*speed+.14*side)
 })
 let recoil=Math.sin(reaction/.24*pi),lean=stun?-.36:.14*forward
 let hips=.895+.031*Math.cos(2*stride)*speed-.14*Math.min(1,stun*4)
 torso.position.set(.026*Math.sin(stride),hips,0)
 torso.rotation.set(lean-.19*recoil,.107*Math.sin(stride)*speed,-.21*side+.086*recoil)
 headRig.rotation.set(-lean-.11,-torso.rotation.y,.115*side)
 for(let i=0;i<2;i++){
  let phase=stride+i*pi,s=i?1:-1,step=Math.cos(phase)*speed
  let lift=Math.max(0,Math.sin(phase))*.213*speed
  let z=step*forward*.335+s*.135,x=step*side*.163+s*.142,y=hips-.078-lift
  let bend=2*Math.acos(clamp(Math.hypot(x,y,z)/.934,.05,1))
  legs[i].position.y=hips
  legs[i].rotation.set(-Math.atan2(z,y)-bend/2,0,Math.atan2(x,y),'ZXY')
  knees[i].rotation.x=bend
  boots[i].rotation.set(-bend-legs[i].rotation.x+.34*lift,s*.13,-legs[i].rotation.z)
  enemyKicks[i]=Math.max(0,enemyKicks[i]-dt*6)
  let k=enemyKicks[i]
  arms[i].rotation.set(-lean-.36*k+.055*step-.26*stun,-s*.087,s*(.112+.049*step+.27*stun))
  enemyFlash[i].scale.setScalar(.48+1.1*k)
  tails[i].rotation.set(.29+.23*Math.sin(phase+.51)+speed*.24,.22*s,.29*s-.24*side)
 }
 enemy.stride=stride;enemy.reaction=reaction
 shade.position.set(enemy.p.x,.035,enemy.p.z)
}


// Timed first-person actions. The wrist target follows the moving cell until release.
const reloadLength=1.53,castLength=.81
let gait=0,cast=0,queuedCast=false,queuedReload=false,shotAge=1,impulse=0,velocity=0,swayX=0,swayY=0,impact=0,bank=0
function smooth(a,b,t){let x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
function windowAt(t,a,b,c,d){return smooth(a,b,t)*(1-smooth(c,d,t))}
function resetActions(){
 gait=cast=impulse=velocity=swayX=swayY=impact=bank=0
 queuedCast=queuedReload=false;shotAge=1;resetClimb()
}
function fireImpulse(){
 shotAge=0;velocity+=69;bank=(Math.random()-.5)*.059
 soundLayer(.135,.147,430,'lowpass')
 beep(165,31,.23,.17,'sine')
}
function soundLayer(len,level,hz,type='bandpass'){
 if(!sound||!audio)return
 let buf=audio.createBuffer(1,Math.floor(len*audio.sampleRate),audio.sampleRate),a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**3
 let src=audio.createBufferSource(),gain=audio.createGain(),filter=audio.createBiquadFilter()
 gain.gain.value=level;filter.type=type;filter.frequency.value=hz
 src.buffer=buf;src.connect(filter);filter.connect(gain);gain.connect(audio.destination);src.start()
}
function advanceActions(dt){
 gait+=(direction().length()-gait)*(1-Math.exp(-dt*14))
 shotAge+=dt
 velocity+=(-1390*impulse-56*velocity)*dt;impulse+=velocity*dt
 swayX*=Math.exp(-dt*11);swayY*=Math.exp(-dt*11)
 impact+=(clamp(player.v.y*.002,-.025,.022)-impact)*(1-Math.exp(-dt*13))
 if(cast){
  let old=cast;cast=Math.max(0,cast-dt)
  if(old>castLength-.29&&cast<=castLength-.29&&!dead)releasePulse()
  if(!cast&&queuedReload){queuedReload=false;refill()}
 }
 if(reload){
  let old=reload;reload=Math.max(0,reload-dt)
  for(let [at,f,dur,level] of [[.16,1200,.078,.19],[.32,450,.18,.15],[.57,880,.069,.108],[.725,330,.13,.36],[.821,1980,.095,.24]]){
   let mark=reloadLength*(1-at)
   if(old>mark&&reload<=mark){soundLayer(dur,level,f*2);beep(f,f*.38,dur,.049)}
  }
  if(!reload){
   ammo=28;beep(475,905)
   if(queuedCast){queuedCast=false;startPulse()}
  }
 }
}
function poseView(){
 let t=reload?1-reload/reloadLength:0,up=windowAt(t,0,.24,.79,1),pull=windowAt(t,.238,.433,.502,.722)
 let seat=windowAt(t,.693,.729,.732,.798),latch=windowAt(t,.725,.796,.806,.863)
 let handOn=windowAt(t,.033,.214,.802,.983)
 let ct=cast?castLength-cast:0,reach=windowAt(ct,0,.23,.494,.805),push=windowAt(ct,.204,.322,.346,.593)
 let running=gait,breath=Math.sin(time*2.06)*.0028
 let retreat=windowAt(dash,3.24,3.41,3.54,3.61)
 let recoil=impulse,shake=bank*recoil,cycle=windowAt(shotAge,0,.021,.028,.103)
 gun.position.set(.239+running*.008*Math.sin(walk*.5)+swayX+.065*up+.067*reach,
  -.168+running*.007*Math.cos(walk)+breath-impact+swayY+.045*up+.014*seat-.072*reach-.055*retreat,
  -.566+.045*recoil-.041*up+.021*reach)
 gun.rotation.set(.036+recoil*.094+.085*up+.034*seat-.082*pull-.18*retreat,
  .235+shake+.358*up-.14*reach,-.084+shake-.48*up+.065*seat-.25*reach+.08*Math.sin(walk*.5)*running,'YXZ')
 carriage.position.z=.063*cycle+.084*latch
 lock.position.y=.028*windowAt(t,.155,.2,.717,.753)
 let away=windowAt(t,.213,.311,.641,.728)
 core.position.copy(coreHome)
 let path=windowAt(t,.232,.392,.548,.693)
 core.position.x-=.138*away+.24*path
 core.position.y-=.073*away+.724*pull*pull
 core.position.z+=.136*pull;core.rotation.set(.27*pull,.18*pull,-.17*away-.19*path)
 cellLight.material.opacity=t>.24&&t<.48?.03:.24+path*.32
 flashRig.visible=shotAge<.057;flashRig.rotation.z=bank*200+shotAge*7
 flashRig.scale.setScalar(.45+.58*(1-smooth(.018,.06,shotAge)))
 finish.uniforms.fire.value=Math.exp(-shotAge*36)
 finish.uniforms.pulse.value=reach*.28+push*.64
 finish.uniforms.sunDir.value.set(.48,.47,-.81).applyQuaternion(cam.quaternion.clone().invert())
 trace.visible=laserTime>0
 raiseOptic(recoil)
 gun.updateMatrixWorld(true)
 let local=V(-.131,-.118,-.479).lerp(core.position.clone().add(V(-.087,-.045,.024)),handOn)
 local.x-=.075*Math.sin(handOn*pi)
 local.y-=.058*Math.sin(handOn*pi)
 let target=local.applyMatrix4(gun.matrixWorld)
 let spell=V(-.235+.037*push,-.084+.043*push,-.389-.222*push)
 target.lerp(spell,reach);target.x-=Math.sin(pi*reach)*.097
 left.palm.position.copy(target);left.palm.scale.setScalar(.67)
 left.palm.quaternion.copy(gun.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(.13,-.9-.28*handOn,-.59+.46*handOn,'YXZ')))
 left.palm.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-.175-.255*push,-.32,.16-.29*push,'YXZ')),reach)
 left.curl((.94-.68*Math.sin(pi*handOn))*(1-reach)+reach*(.39-.4*push),reach)
 connectArm(armRig[0],left,V(-.46-.08*reach,-.48,-.176))
 connectArm(armRig[1],right,V(.56,-.446,-.095))
 aura.visible=cast>0&&ct>.06&&ct<.62
 aura.position.copy(target).add(V(.021,.035,-.108))
 let radius=.026+.09*reach+.09*push
 runes.rotation.z=time*2;runes.scale.setScalar(radius*.92)
 for(let j=0;j<rings.length;j++){
  let o=rings[j];o.rotation.z=time*(j%2?3:-4)+j
  o.scale.setScalar(radius*(.74+.175*j)+smooth(.29,.62,ct)*j*.18)
  o.material.opacity=reach*(1-smooth(.33,.61,ct))
 }
 chargeLight.material.opacity=.22*reach+.83*push;palmLight.material.opacity=.069+.74*reach
 blast.visible=heal>8.52;blast.scale.setScalar(.1+(9-heal)*15)
}


// Retractable optic, aligned with the projection axis of the view camera.
const opticPivot=group(gun,0,.113,.027),optic=group(opticPivot)
function bezel(g,c,w,h,cut,thickness,z,depth){
 function path(p,x,y,r){
  p.moveTo(-x+r,-y);p.lineTo(x-r,-y);p.lineTo(x,-y+r);p.lineTo(x,y-r)
  p.lineTo(x-r,y);p.lineTo(-x+r,y);p.lineTo(-x,y-r);p.lineTo(-x,-y+r);p.closePath()
 }
 let s=new T.Shape(),hole=new T.Path()
 path(s,w,h,cut);path(hole,w-thickness,h-thickness,cut*.84);s.holes.push(hole)
 shape(g,new T.ExtrudeGeometry(s,{depth,bevelSize:.003,bevelThickness:.003,bevelSegments:2}),c,0,0,z,1,1,1)
}
bezel(optic,obsidian,.193,.154,.054,.026,-.043,.065)
bezel(optic,metal,.187,.148,.051,.012,.022,.009)
bezel(optic,graphite,.177,.138,.044,.009,.028,.006)
for(let s of [-1,1]){
 bevel(optic,brass,s*.191,-.037,0,.023,.108,.065,.006)
 bevel(optic,ice,s*.182,0,.04,.007,.041,.009,.002)
 for(let k of [-1,1]){
  axle(optic,obsidian,s*.177,.092*k,.034,.018,.01)
  axle(optic,nickel,s*.177,.092*k,.041,.008,.005)
 }
}
bevel(optic,graphite,0,-.157,0,.206,.034,.11,.008)
bevel(optic,ice,0,-.144,.042,.057,.004,.007,.001)
bake(optic,finish)
const glass=paint(384,320,(p,w,h)=>{
 let f=p.createRadialGradient(w/2,h/2,28,w/2,h/2,194)
 f.addColorStop(0,'#49dbff00');f.addColorStop(.68,'#4edaf613');f.addColorStop(1,'#22d9ff70')
 p.fillStyle=f;p.fillRect(0,0,w,h)
})
poster(optic,glass,0,0,0,.345,.273)
function raiseOptic(recoil){
 opticPivot.visible=ads>.018
 let lift=smooth(.015,.83,ads)
 opticPivot.scale.y=Math.max(lift,.01)
 optic.position.y=.154
 gun.position.lerp(V(0,-.267*.64+.002*recoil,-.466+.008*recoil),ads)
 gun.rotation.set(gun.rotation.x*(1-ads)+.009*recoil*ads,gun.rotation.y*(1-ads),gun.rotation.z*(1-ads),'YXZ')
 flashRig.scale.multiplyScalar(1-.62*ads)
 finish.uniforms.fire.value*=1-.81*ads
}
