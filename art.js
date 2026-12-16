'use strict'
const T=THREE, $=s=>document.getElementById(s), V=(...a)=>new T.Vector3(...a),
 scene=new T.Scene(), cam=new T.PerspectiveCamera(72,1,.04,210),
 renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false}),
 hud=$('hud'),ctx=hud.getContext('2d'),pi=Math.PI,TAU=2*pi,
 ink=0x150e2a,cyan=0x29faff,pink=0xff1768,gold=0xffce17,white=0xfff0df,blue=0x473695
let seed=564
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
function group(parent,x=0,y=0,z=0){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function mesh(g,geo,mat,x,y,z){
 let o=new T.Mesh(geo,mat);g.add(o);o.position.set(x,y,z);return o
}
function paint(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
function poster(g,map,x,y,z,w,h,r=0){
 let o=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false}),x,y,z)
 o.rotation.y=r;return o
}

// Sky panorama and cool reverse skyline. Polar fade keeps the zenith continuous.
const vista=new T.TextureLoader().load(skylineSource)
const sky=mesh(scene,new T.SphereGeometry(155,64,40),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{vista:{value:vista}},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D vista;varying vec3 dir;
 void main(){
 vec3 v=normalize(dir);
 float a=mod(atan(v.x,-v.z)+3.28159265,6.2831853)-3.14159265;
 float u=.5+a/3.14159;
 float h=asin(v.y);
 vec3 col=texture2D(vista,vec2(1.-abs(mod(u,2.)-1.),clamp(.349+h*.72,0.,1.))).rgb;
 col=mix(col,col.bgr*vec3(.53,.75,1.)+vec3(.024,.021,.1),smoothstep(1.38,2.32,abs(a)));
 col=mix(col,vec3(.065,.095,.22),smoothstep(.65,1.03,h));
 col=mix(col,vec3(.032,.037,.079),smoothstep(.28,.51,-h));
 vec3 sun=normalize(vec3(.387,.36,-.925));
 float toward=max(0.,dot(v,sun));
 float haze=exp(-abs(h-.067)*4.8);
 col=mix(col,vec3(.48,.55,.68),.13+.44*haze);
 col+=vec3(1.,.57,.26)*(.14*pow(toward,14.)+.095*pow(toward,130.));
 // Roll off the cloud highlights separately from the sun disc.
 col=col*vec3(.89,.90,.94)/(1.+.16*max(col.g-.28,0.));
 col=mix(col,vec3(.97,.845,.655),smoothstep(.99928,.99962,toward));
 gl_FragColor=vec4(col,1.); }`}),0,0,0)
sky.renderOrder=-5
const view=new T.Scene(),eye=new T.PerspectiveCamera(61,1,.01,5),gun=group(view)
scene.fog=new T.FogExp2(0xba839a,.012)
const graphite=0x20243b, steel=0x465470, alloy=0x9ba1ae, amber=0xf48331,lamp=0xffecc1, ice=0x68f7ff, hot=0xff2058
const grit=paint(512,512,(c,w,h)=>{
 let data=c.createImageData(w,h)
 for(let i=0;i<w*h*4;i+=4){
  data.data[i]=rnd()*255;data.data[i+1]=rnd()*255;data.data[i+2]=rnd()*255;data.data[i+3]=255
 }
 c.putImageData(data,0,0)
})
grit.colorSpace=T.NoColorSpace;grit.wrapS=grit.wrapT=T.RepeatWrapping
const hull=new T.ShaderMaterial({uniforms:{noiseTex:{value:grit},sun:{value:V(.42,.32,-.84).normalize()}},
 vertexShader:`attribute vec3 color;attribute float lit;varying vec3 N,P,C;varying float L;
 void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);
 C=color;L=lit;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 fragmentShader:`uniform sampler2D noiseTex;uniform vec3 sun;varying vec3 N,P,C;varying float L;
 void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 vec2 st=vec2(P.x+P.z*.81,P.y+P.z*.52-P.x*.48);
 float dust=texture2D(noiseTex,st*.135).r*.35+texture2D(noiseTex,st*.019).g*.5+texture2D(noiseTex,st*.005).b*.15;
 float f=max(0.,dot(n,sun)),edge=pow(1.-max(0.,dot(n,v)),3.);
 vec3 light=vec3(.41,.49,.84)*(.75+.44*n.y)+vec3(1.55,.69,.38)*f;
 vec3 halfV=normalize(v+sun);
 vec3 col=C*light*(.54+dust*.78)+vec3(1.,.48,.24)*pow(max(0.,dot(n,halfV)),28.)*.42;
 col+=vec3(.078,.128,.26)*pow(max(0.,dot(n,normalize(v+vec3(-1.,.4,.55)))),16.);
 col+=edge*(vec3(.055,.08,.16)+vec3(.74,.22,.07)*f);
 col*=mix(.5,1.,smoothstep(0.,.8,P.y));
 float scratch=texture2D(noiseTex,st*vec2(.04,.75)).r;
 col+=smoothstep(.84,.99,scratch)*smoothstep(.63,.84,dust)*.28;
 col=mix(col,C*.91,L);
 float d=length(cameraPosition-P);
 vec3 mist=mix(vec3(.22,.28,.43),vec3(.58,.35,.26),pow(max(0.,dot(-v,sun)),7.));
 col=mix(col,mist,1.-exp(-.00055*d*d));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,16),ball=new T.SphereGeometry(.5,16,10)
function shape(g,geo,c,x,y,z,w,h,d){
 const o=new T.Object3D();g.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.userData={geo,c};return o
}
function box(g,c,...args){return shape(g,cube,c,...args)}
function drum(g,c,...args){return shape(g,cylinder,c,...args)}
function oval(g,c,...args){return shape(g,ball,c,...args)}
function bevel(g,c,x,y,z,w,h,d,r=Math.min(w,h,d)*.16){
 let b=w/2-r,t=h/2-r,s=new T.Shape()
 s.moveTo(-b+r,-t);s.lineTo(b-r,-t);s.lineTo(b,-t+r);s.lineTo(b,t-r);s.lineTo(b-r,t);s.lineTo(-b+r,t);s.lineTo(-b,t-r);s.lineTo(-b,-t+r);s.closePath()
 let geo=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelSegments:2,bevelThickness:r,bevelSize:r,curveSegments:1})
 geo.center()
 return shape(g,geo,c,x,y,z,1,1,1)
}
function strut(g,c,a,b,r){
 let v=b.clone().sub(a),m=a.clone().lerp(b,.5)
 let o=drum(g,c,m.x,m.y,m.z,r,v.length(),r)
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
// Pack rigid parts into a single buffer, keeping custom normals for chamfers.
function bake(g,material=hull){
 let pos=[],norm=[],color=[],lit=[],v=V()
 for(let o of [...g.children]){
  let {geo,c}=o.userData;if(!geo)continue
  o.updateMatrix()
  let mat=o.matrix,n=new T.Matrix3().getNormalMatrix(mat),col=new T.Color(c),a=geo.attributes
  let glow=[ice,lamp,hot,cyan].includes(c)?1:0
  for(let i=0;i<(geo.index||a.position).count;i++){
   let j=geo.index?geo.index.getX(i):i
   v.fromBufferAttribute(a.position,j).applyMatrix4(mat).toArray(pos,pos.length)
   v.fromBufferAttribute(a.normal,j).applyMatrix3(n).normalize().toArray(norm,norm.length)
   color.push(col.r,col.g,col.b);lit.push(glow)
  }
  g.remove(o)
 }
 let geo=new T.BufferGeometry()
 for(let [key,data,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['lit',lit,1]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.add(new T.Mesh(geo,material));return g
}
const halo=paint(128,128,c=>{
 let f=c.createRadialGradient(64,64,0,64,64,64)
 for(let [t,k] of [[0,1],[.07,.64],[.26,.21],[.65,.04],[1,0]])f.addColorStop(t,'rgba(255,255,255,'+k+')')
 c.fillStyle=f;c.fillRect(0,0,128,128)
})
function glow(g,x,y,z,col,w,h,opacity=.7){
 let o=new T.Sprite(new T.SpriteMaterial({map:halo,color:col,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
 o.position.set(x,y,z);g.add(o);o.scale.set(w,h,1);return o
}
const walls=[],limit=30,deck=group(scene)
function obstacle(x,z,w,h,d){
 walls.push(new T.Box3(V(x-w/2,0,z-d/2),V(x+w/2,h,z+d/2)))
}
function placard(str,sub,color){
 return paint(1024,384,(p,w,h)=>{
  p.fillStyle='#101629';p.fillRect(0,0,w,h);p.fillStyle=color
  p.fillRect(32,30,8,320);p.fillRect(63,302,915,3)
  p.font='italic 1000 240px Arial';p.fillText(str,62,267,880)
  p.font='bold 34px monospace';p.fillText(sub,66,350)
  for(let i=0;i<18;i++)p.fillRect(755+i*13,322,3+rnd()*6,29)
  for(let i=0;i<h;i+=4){p.fillStyle='#07091940';p.fillRect(0,i,w,1)}
 })
}
const posters=[placard('N / 07','NORTH   •   SKYPORT    /    2089','#ff8656'),placard('EAST','FREIGHT    +    TRANSIT','#6efbff'),placard('03','SOUTH    /    REACTOR','#ff5583'),placard('WEST','TERMINAL   •    NIGHT LINE','#fff0df')]
function block(x,z,w,h,d,k){
 obstacle(x,z,w,h,d)
 let col=[0x495369,0x864638,0x28415c,0x60627a][k%4],light=[ice,hot,lamp,ice][k%4]
 bevel(deck,col,x,h/2,z,w,h,d,.12)
 box(deck,graphite,x,.14,z,w+.06,.28,d+.06)
 box(deck,graphite,x,h-.17,z,w+.09,.24,d+.09)
 box(deck,steel,x,h-.03,z,w+.17,.06,d+.17)
 for(let s of [-1,1]){
  for(let t of [-1,1]){
   box(deck,graphite,x+s*(w/2-.21),h/2,z+t*d/2,.29,h,.17)
   box(deck,alloy,x+s*(w/2-.21),.46,z+t*(d/2+.09),.22,.13,.04)
   box(deck,light,x+s*(w/2-.21),h-.57,z+t*(d/2+.09),.065,.47,.03)
  }
  let side=x+s*(w/2+.035)
  box(deck,graphite,side,h*.52,z,.13,h*.63,d*.73)
  for(let j=0;j<h*4;j++)box(deck,steel,side+s*.082,h*.28+j*.14,z,.08,.055,d*.68).rotation.z=.23
  box(deck,light,side+s*.11,h-.26,z,.06,.042,d*.88)
  if(h>2.4){
   poster(scene,posters[k%4],x,h*.54,z+s*(d/2+.04),w*.6,Math.min(h*.56,w*.225),s<0?pi:0)
   for(let j=-2;j<=2;j++)box(deck,graphite,x+j*w*.131,.45,z+s*(d/2+.07),w*.117,.23,.09)
  }else{
   for(let j=-3;j<=3;j++)box(deck,graphite,x+j*w*.097,h*.48,z+s*(d/2+.01),.09,h*.5,.075).rotation.z=-.35
  }
 }
}
for(let s of [-1,1]){
 block(10*s,1*s,3.4,1.25,5,0)
 block(17*s,0,5,2.55,14,2)
 block(21*s,0,3,3.65,10,1)
 for(let t of [-1,1]){
  block(11*s,10*t,6,t===s?4:3.1,5,s===t?0:1)
  block(6*s,15*t,3.25,1.18,2.4,2)
  block(19*s,14*t,4.6,1.45,5,1)
  block(22*s,22*t,7,5.6,6,3)
  block(8*s,24*t,7,2.25,3,1)
 }
}
for(let i=0;i<4;i++){
 let g=group(scene);g.rotation.y=i*pi/2
 box(g,graphite,0,.22,-30.45,61,.44,.55)
 for(let x=-30;x<=30;x+=2.5){
  box(g,steel,x,.69,-30.35,.09,1.32,.1)
  if(x%5===0)box(g,lamp,x,1.34,-30.35,.18,.07,.13)
 }
 for(let y of [.62,1,1.32])box(g,graphite,0,y,-30.36,61,.045,.055)
 // A pair of floodlight gantries around each edge
 for(let x of [-19,14]){
  let h=x<0?10:6
  for(let s of [-1,1])strut(g,graphite,V(x+s*.64,0,-31),V(x+s*.25,h,-31),.14)
  for(let j=0;j<h;j++)box(g,steel,x,j,-31,1-j*.049,.059,.065)
  box(g,graphite,x,h,-31,3.25,.74,.4)
  for(let j=-3;j<=3;j++)box(g,lamp,x+j*.42,h,-30.76,.36,.47,.06)
  glow(g,x,h,-30.68,0xffac69,9,4)
  glow(g,x,h,-30.6,0xffca92,17,.27,.43)
 }
 bake(g)
}
// Suspended rail viaducts layered in front of the distant skyline
for(let i=0;i<2;i++){
 let g=group(scene);g.rotation.y=i?1.94:-1.04
 box(g,graphite,0,5,-50,150,1.1,4)
 for(let y of [4.52,5.37,6])box(g,steel,0,y,-47.92,150,.15,.3)
 for(let j=-70;j<=70;j+=10){
  box(g,graphite,j,-5,-50,1.6,20,2)
  box(g,ice,j,4.89,-47.97,7,.065,.1)
  for(let s of [-1,1])strut(g,steel,V(j,1,-49),V(j+s*3.8,4.6,-49),.48)
 }
 bake(g)
}
bake(deck)

// Painted runway markings, contact shadows and directional shadows share a static atlas.
const ground=paint(2048,2048,(c,w)=>{
 c.fillStyle='#444963';c.fillRect(0,0,w,w)
 c.translate(1024,1024);c.scale(32,32)
 for(let i=-32;i<32;i+=4)for(let j=-32;j<32;j+=4){
  c.fillStyle='rgba(20,22,47,'+(rnd()*.17+.06)+')';c.fillRect(i,j,4,4)
  c.fillStyle='#202038';c.fillRect(i,j,4,.029);c.fillRect(i,j,.03,4)
  c.fillStyle='#757688';c.fillRect(i,j+.035,4,.016)
  for(let x of [.09,3.91])for(let y of [.09,3.91]){c.fillStyle='#24233b';c.fillRect(i+x,j+y,.05,.05)}
 }
 for(let k=0;k<4;k++){
  c.fillStyle='#b48b62';c.fillRect(-30,-28,60,.12)
  for(let x=-28;x<28;x+=.65)c.fillRect(x,-28.4,.29,.27)
  c.fillStyle='#afacac';c.fillRect(-3.5,5.5,.08,19);c.fillRect(3.5,5.5,.08,19)
  for(let i=6;i<25;i+=1.5)c.fillRect(0,i,.08,.65)
  c.fillStyle='#1c2337';c.fillRect(-4,5,.37,21)
  c.fillStyle='#515670';for(let i=5;i<26;i+=.105)c.fillRect(-4,i,.37,.045)
  c.fillStyle='#efe8c6';c.font='bold 1.12px Arial';c.fillText('0'+(k+1),-3.2,10)
  c.fillRect(-3.12,10.17,1.2,.09)
  for(let i=-7;i<=7;i++)c.fillRect(i*.3,5.38,.14,.33)
  c.rotate(pi/2)
 }
 for(let i=0;i<42000;i++){
  c.fillStyle=i%2?'#1415344a':'#b0aeb63b';c.fillRect(rnd()*64-32,rnd()*64-32,rnd()*.121,.023)
 }
 for(let {min:a,max:b} of walls){
  c.shadowColor='#090d24';c.shadowBlur=32;c.fillStyle='#0d1227';c.fillRect(a.x,a.z,b.x-a.x,b.z-a.z);c.shadowBlur=0
  let u=b.y*1.15,v=b.y*2.35
  c.fillStyle='#080e2d96';c.beginPath()
  for(let [x,y] of [[a.x,a.z],[b.x,a.z],[b.x,b.z],[b.x-u,b.z+v],[a.x-u,b.z+v],[a.x-u,a.z+v]])c.lineTo(x,y)
  c.fill()
 }
})
const reflection=new T.WebGLRenderTarget(800,450,{minFilter:T.LinearFilter}),mirror=new T.PerspectiveCamera()
const wet=new T.ShaderMaterial({
 uniforms:{atlas:{value:ground},reflection:{value:reflection.texture},noiseTex:{value:grit},clock:{value:0},zone:{value:new T.Color(cyan)}},
 vertexShader:`varying vec3 wp;varying vec4 clip;void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position=clip;}`,
 fragmentShader:`varying vec3 wp;varying vec4 clip;uniform sampler2D noiseTex,reflection,atlas;uniform float clock;uniform vec3 zone;
 void main(){
 vec2 p=wp.xz;
 vec3 v=normalize(cameraPosition-wp);
 vec3 noise=texture2D(noiseTex,p*.012).rgb;
 vec3 fine=texture2D(noiseTex,p*.16).rgb;
 float field=noise.r*.32+texture2D(noiseTex,p*.0018).b*.42+texture2D(noiseTex,p*.0045).r*.26;
 float puddle=smoothstep(.34,.58,field);
 // Expanding rain rings disturb the reflected skyline.
 vec2 tile=p*1.62;
 vec3 seed=texture2D(noiseTex,(mod(floor(tile),512.)+.5)/512.).rgb;
 vec2 delta=fract(tile)-.5-(seed.xy-.5)*.37;
 float life=fract(clock*1.83+seed.z);
 float radius=length(delta);
 float edge=radius-life*.297;
 float ripple=exp(-abs(edge)*68.)*(1.-life);
 float fade=1.-smoothstep(6.,18.,length(wp-cameraPosition));
 vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
 uv+=(fine.gb-.5)*vec2(.021,.065)*(.99-puddle*.72)+(noise.gb-.5)*.014;
 uv+=delta*ripple*.21*fade;
 vec3 refl=texture2D(reflection,uv).rgb;
 vec3 tint=texture2D(atlas,p/64.+.5).rgb;
 float sheen=.065+.30*puddle+.13*pow(1.-v.y,4.);
 float rough=.58+fine.r*.6+noise.g*.34;
 vec3 col=tint*rough*.65+refl*sheen*rough;
 vec3 ray=reflect(-v,vec3(0.,1.,0.));
 float spec=max(0.,dot(ray,normalize(vec3(.39,.23,-.92))));
 col+=vec3(1.,.37,.14)*pow(spec,115.)*rough*(.052+puddle*.26);
 col+=vec3(.21,.29,.37)*ripple*fade;
 col=mix(col,vec3(.31,.29,.38),1.-exp(-.00045*dot(wp-cameraPosition,wp-cameraPosition)));
 float r=length(p);
 col+=zone*.21*exp(-abs(r-4.92)*2.6)*rough;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
const floor=mesh(scene,new T.PlaneGeometry(61,61),wet,0,0,0);floor.rotation.x=-pi/2
let ring=mesh(scene,new T.RingGeometry(4.85,5,128),new T.MeshBasicMaterial({color:cyan,side:T.DoubleSide}),0,.035,0)
ring.rotation.x=-pi/2
let curtain=mesh(scene,new T.CylinderGeometry(5,5,.44,96,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false}),0,.24,0)
const emblem=paint(1024,1024,(c,w)=>{
 c.translate(512,512);c.strokeStyle='#f9eae1';c.lineWidth=3
 for(let r of [442,468,300]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
 c.fillStyle='#fff1d8'
 for(let i=0;i<120;i++){c.fillRect(-2,444,4,i%5?9:24);c.rotate(TAU/120)}
 c.textAlign='center';c.font='italic 900 380px Arial';c.fillText('A',-18,110)
 c.font='bold 32px monospace';c.fillText('C O N T R O L',0,180)
})
let logo=poster(scene,emblem,0,.021,0,10,10);logo.rotation.x=-pi/2;logo.material.opacity=.68
function mirrorPass(){
 mirror.copy(cam);mirror.position.y*=-1;mirror.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ')
 wet.uniforms.clock.value=time;wet.uniforms.zone.value.copy(ring.material.color)
 floor.visible=false;sky.position.copy(mirror.position)
 renderer.setRenderTarget(reflection);renderer.clear();renderer.render(scene,mirror)
 renderer.setRenderTarget(null);sky.position.copy(cam.position);floor.visible=true
}


const shade=mesh(scene,new T.PlaneGeometry(3,2),new T.MeshBasicMaterial({map:halo,color:0x050420,transparent:true,opacity:.96,depthWrite:false}),0,.055,0)
shade.rotation.x=-pi/2
const blast=mesh(scene,new T.TorusGeometry(1,.028,6,48),new T.MeshBasicMaterial({color:cyan}),0,.45,0)
blast.rotation.x=pi/2

renderer.autoClear=false
let W,H,U
function resize(){
 W=innerWidth;H=innerHeight;U=Math.min(W/1280,H/720)
 let d=Math.min(devicePixelRatio,1.5)
 hud.width=W*d;hud.height=H*d;ctx.setTransform(d,0,0,d,0,0)
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,1900/W));renderer.setSize(W,H,false)
 eye.aspect=cam.aspect=W/H;cam.updateProjectionMatrix();eye.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
const warning=group(scene),warningMat=new T.MeshBasicMaterial({color:0xff1642,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false})
mesh(warning,new T.CircleGeometry(3.45,48),warningMat,0,0,0).rotation.x=-pi/2
mesh(warning,new T.RingGeometry(3.35,3.51,48),new T.MeshBasicMaterial({color:0xff1551,side:T.DoubleSide}),0,.01,0).rotation.x=-pi/2
let wave=mesh(warning,new T.RingGeometry(.92,1,48),new T.MeshBasicMaterial({color:0xffdb24,side:T.DoubleSide}),0,.025,0)
wave.rotation.x=-pi/2
const sparks=[]
for(let i=0;i<24;i++){
 let o=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:[cyan,gold,pink,white][i%4]}))
 scene.add(o);o.visible=false;sparks.push(o)
}

// Rooftop mechanical plant, antenna gantries and transit traffic
const plant=group(scene)
function cable(a,b,sag){
 let path=new T.QuadraticBezierCurve3(a,a.clone().lerp(b,.5).add(V(0,-sag*2,0)),b)
 let geom=new T.TubeGeometry(path,32,.028,4,false)
 shape(plant,geom,graphite,0,0,0,1,1,1)
}
for(let [x,z,h] of [[-33,-15,21],[-34,18,14],[34,2,18],[13,34,13]]){
 for(let s of [-1,1]){
  strut(plant,graphite,V(x+s*1.3,-3,z),V(x+s*.22,h,z),.24)
  strut(plant,steel,V(x,-2,z+s*.9),V(x,h,z+s*.21),.19)
 }
 for(let i=0;i<h;i+=1.45){
  let r=1.28-i/h
  box(plant,graphite,x,i,z,r*2,.13,.23)
  strut(plant,steel,V(x-r,i,z),V(x+r-.08,i+1.45,z),.104)
  if(i>h-6){
   box(plant,alloy,x+1.1,i,z,.28,1,.36)
   box(plant,steel,x+.56,i,z,1.18,.079,.07)
  }
 }
 drum(plant,graphite,x,h+.6,z,.13,4,.13)
 drum(plant,hot,x,h+2.68,z,.2,.22,.2)
 glow(scene,x,h+2.78,z,hot,2,2)
}
for(let j=0;j<3;j++){
 cable(V(-33,19+j*.5,-15),V(-19,10+j*.07,-31),3+j*.69)
 cable(V(-33,19+j*.5,-15),V(-34,12+j*.4,18),3+j*.6)
 cable(V(34,14+j*.6,2),V(19,10+j*.05,31),3+j*.73)
}
for(let [x,z] of [[-22,-22],[22,22]]){
 for(let q of [-1,1]){
  drum(plant,graphite,x+q*1.6,6.45,z,2.7,1.8,2.7)
  for(let j=0;j<5;j++)drum(plant,steel,x+q*1.6,5.8+j*.35,z,2.78,.085,2.78)
  drum(plant,hot,x+q*1.6,7.17,z,2.79,.052,2.79)
 }
}
for(let [x,z] of [[-11,-10],[11,10]]){
 let g=group(scene,x,4,z)
 drum(g,graphite,0,.35,0,1,.72,1)
 let dish=group(g,0,1.14,0)
 dish.rotation.z=.81;dish.rotation.y=-.83
 shape(dish,new T.CylinderGeometry(1.53,.52,.51,32),steel,0,0,0,1,1,1)
 drum(dish,graphite,0,.274,0,3.11,.078,3.11)
 drum(dish,alloy,0,.329,0,3,.04,3)
 for(let a of [0,2.094,4.189])strut(dish,graphite,V(1.4*Math.cos(a),.34,1.4*Math.sin(a)),V(0,1.58,0),.043)
 drum(dish,graphite,0,1.59,0,.31,.29,.31)
 drum(dish,hot,0,1.76,0,.2,.067,.2)
 bake(dish);bake(g)
 obstacle(x,z,2.9,5.84,2.9)
}
// Large, backlit signage faces the flight deck
const towerSign=paint(512,1024,(p,w,h)=>{
 p.fillStyle='#11122a';p.fillRect(0,0,w,h)
 p.fillStyle='#ff2c50';p.fillRect(24,24,464,976)
 p.fillStyle='#210f23';p.fillRect(40,40,432,944)
 p.textAlign='center';p.fillStyle='#ff4165';p.font='900 341px "PingFang SC",sans-serif'
 p.fillText('霓',256,400);p.fillText('虹',256,762)
 p.font='900 italic 54px Arial';p.fillStyle='#ffceaf';p.fillText('N E O N',256,923)
 for(let i=0;i<h;i+=5){p.fillStyle='#100b2036';p.fillRect(0,i,w,2)}
})
for(let i=0;i<2;i++){
 let g=group(scene);g.rotation.y=i?pi+.23:-.98
 box(g,graphite,-6,1,-39,10,23,8)
 for(let j=-3;j<12;j++)box(g,steel,-6,j,-39,10.6,.16,8.45)
 for(let x of [-9,-3])box(g,steel,x,10,-36,.28,13,.32)
 box(g,graphite,-6,10.75,-35,6.8,13.55,.47)
 poster(g,towerSign,-6,10.75,-34.74,6.5,13)
 glow(g,-6,10.75,-34.37,hot,12,21,.33)
 for(let x of [-9,-3])drum(g,hot,x,17.65,-35,.21,.23,.21)
 bake(g)
}
bake(plant)
const express=group(scene)
for(let i=-2;i<=2;i++){
 let x=i*8.05
 bevel(express,steel,x,0,0,7.96,1.94,2.37,.28)
 for(let j=-4;j<=4;j++)box(express,j%3?lamp:ice,x+j*.8,.16,1.19,.68,.54,.024)
 box(express,hot,x,-.39,1.19,7.25,.09,.033)
}
bake(express)
const motes=new T.BufferGeometry(),seeds=[]
for(let i=0;i<740;i++)seeds.push((rnd()-.5)*66,rnd()*16,(rnd()-.5)*66)
motes.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
const specks=new T.Points(motes,new T.PointsMaterial({color:0xffd2ae,size:.098,transparent:true,opacity:.87,map:halo,blending:T.AdditiveBlending,depthWrite:false}))
scene.add(specks)
function transit(){
 let track=(time*8+42)%154-77
 express.rotation.y=-1.04
 express.position.set(track,6.61,-50).applyAxisAngle(V(0,1,0),-1.04)
 specks.position.set(Math.sin(time*.41)*4,Math.sin(time*.6)*.65,Math.cos(time*.5)*3)
}


// Sun shower: the streaks move in world space; the local rain volume follows the player.
const weather=group(scene)
const rainGeom=new T.BufferGeometry(),rainSeed=[],rainEnds=[]
for(let i=0;i<12600;i++){
 let x=rnd()*44,y=rnd()*16,z=rnd()*44,speed=rnd()
 rainSeed.push(x,y,z,x,y,z);rainEnds.push(0,speed,1,speed)
}
rainGeom.setAttribute('position',new T.Float32BufferAttribute(rainSeed,3))
rainGeom.setAttribute('endSpeed',new T.Float32BufferAttribute(rainEnds,2))
const rainShader=new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{seconds:{value:0},zoom:{value:0}},
 vertexShader:`attribute vec2 endSpeed;
 uniform float seconds,zoom;varying float alpha;varying vec3 tint;
 void main(){
 float speed=12.+endSpeed.y*6.;
 vec3 p=position;
 p.y=mod(p.y-speed*seconds,16.);
 p.xz=mod(p.xz+vec2(-.145,.046)*speed*seconds-cameraPosition.xz+22.,44.)-22.+cameraPosition.xz;
 p+=vec3(.145,1.,-.046)*endSpeed.x*(.24+.38*endSpeed.y);
 float d=length(p-cameraPosition);
 alpha=(.12+.38*endSpeed.y)*smoothstep(.9,3.7,d)*(1.-smoothstep(9.,22.,d))*(1.-.62*endSpeed.x)*(1.-zoom*.46);
 tint=mix(vec3(.74,.89,1.),vec3(1.,.93,.76),endSpeed.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying float alpha; varying vec3 tint;
 void main(){gl_FragColor=vec4(tint,alpha);}`
})
const rain=new T.LineSegments(rainGeom,rainShader)
rain.frustumCulled=false;rain.renderOrder=6;weather.add(rain)
const vaporTexture=paint(512,128,(p,w,h)=>{
 for(let i=0;i<105;i++){
  let x=42+rnd()*428,y=43+rnd()*42,r=17+rnd()*25
  let f=p.createRadialGradient(x,y,0,x,y,r)
  f.addColorStop(0,'#f2f6ff4d');f.addColorStop(1,'#aec6f600')
  p.fillStyle=f;p.fillRect(x-r,y-r,r*2,r*2)
 }
})
const wisps=[]
for(let i=0;i<23;i++){
 let a=TAU*i/23,r=i%2?19:28
 let m=new T.SpriteMaterial({map:vaporTexture,color:0xadb9d3,opacity:.36,depthWrite:false,transparent:true,fog:false})
 let o=new T.Sprite(m)
 o.scale.set(18+rnd()*11,3+rnd()*4,1);weather.add(o)
 wisps.push({o,x:Math.sin(a)*r,z:Math.cos(a)*r,y:.5+rnd()*2})
}
function updateWeather(t){
 weather.visible=true;rainShader.uniforms.seconds.value=t;rainShader.uniforms.zoom.value=ads
 wisps.forEach(({o,x,y,z},i)=>{
  o.position.set(x+4*Math.sin(i+t*.24),y+.27*Math.cos(t*.6+i),z)
  o.material.opacity=.36*smooth(2,15,o.position.distanceTo(cam.position))
 })
}
