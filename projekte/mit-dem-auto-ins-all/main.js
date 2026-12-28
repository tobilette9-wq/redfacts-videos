import * as T from 'three';
import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
import{EffectComposer}from'three/examples/jsm/postprocessing/EffectComposer.js';
import{RenderPass}from'three/examples/jsm/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/examples/jsm/postprocessing/OutputPass.js';
import CAP from'./captions.json';import LAND from'./land.json';
const W=1080,H=1920,DUR=32.8,B=.4,D1=18.4;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=k=>{k=clamp(k);return k*k*(3-2*k)},prog=(t,a,b)=>clamp((t-a)/(b-a)),eo=k=>1-Math.pow(1-clamp(k),3);
const keys=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<=K[i][0]){const[a,x]=K[i-1],[b,y]=K[i];return lerp(x,y,(t-a)/(b-a))}return K[K.length-1][1]};
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
// ---------- Physik: 1 s Reaktion, 8 m/s2
const A=8;
function car(kmh,tau){const v=kmh/3.6;if(tau<=1)return{s:v*tau,v,brake:false};const x=Math.min(tau-1,v/A);return{s:v+v*x-A*x*x/2,v:v-A*x,brake:true}}
function hitTime(kmh,wall){let a=0,b=20;for(let i=0;i<60;i++){const m=(a+b)/2;car(kmh,m).s<wall?a=m:b=m}return b}
const G9=9.81,H1=50/3.6*50/3.6/2/G9,H2=100/3.6*100/3.6/2/G9,H3=200/3.6*200/3.6/2/G9,T1=50/3.6/G9,T2=100/3.6/G9,T3=200/3.6/G9;const fall=t=>({s:G9*t*Math.max(0,t)/2,v:G9*Math.max(0,t),brake:false});const CITY=13,AB=76.5,H50=hitTime(50,CITY),H130=hitTime(130,AB);
window.PHYS={s30:car(30,9).s,s100:car(100,9).s,v50:car(50,H50).v*3.6,v130:car(130,H130).v*3.6,H50,H130};
// ---------- Renderer
const R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});R.setSize(W,H,false);R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const S=new T.Scene();S.fog=new T.Fog(0x3a0206,14,75);
const cam=new T.PerspectiveCamera(36,W/H,.08,4000);
// Himmel: roter Verlauf
const sky=new T.Mesh(new T.SphereGeometry(200,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',uniforms:{k:{value:1},m:{value:0},sp:{value:0}},fragmentShader:'uniform float k;uniform float m;uniform float sp;varying vec3 p;void main(){float h=p.y;vec3 c=m>.5?mix(vec3(.55,.018,.03),vec3(.03,.0006,.002),smoothstep(-.7,.75,p.x)):mix(vec3(.30,.008,.014),vec3(.035,.0008,.002),smoothstep(0.,.55,abs(h)));float nb=pow(max(0.,1.-abs(dot(p,normalize(vec3(.3,.8,.5)))*2.2)),2.)*(.6+.4*sin(p.x*9.+sin(p.z*7.)*2.));c=mix(c,vec3(.004,.0006,.0012)+vec3(.055,.002,.006)*nb,sp);gl_FragColor=vec4(c*k,1.);}'}));sky.renderOrder=-10;sky.scale.setScalar(9);S.add(sky);
// Umgebung für Reflexe
{const e=new T.Scene();const box=(x,y,z,w,h,d,c,i)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);e.add(m)};
e.background=new T.Color(.05,.006,.008);box(0,9,0,14,.2,2.2,'#ffffff',7);box(0,8,7,14,.2,1,'#ffffff',4);box(0,8,-7,14,.2,1,'#ffffff',4);box(0,2.5,11,20,1.2,.2,'#ff2030',4);box(0,2.5,-11,20,1.2,.2,'#ff2030',4);box(12,3,0,.2,2,9,'#ffffff',1.6);box(-12,3,0,.2,2,9,'#ff3040',2);box(0,-2,0,40,.1,40,'#120204',1);
S.environment=new T.PMREMGenerator(R).fromScene(e,.02).texture;S.environmentIntensity=.85}
const key=new T.DirectionalLight(0xffeeee,2.6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});key.shadow.bias=-.0006;key.shadow.normalBias=.02;key.shadow.radius=5;S.add(key,key.target);
S.add(new T.HemisphereLight(0xff8080,0x200004,.5));
// ---------- Straße
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const asp=cv(1024,1024,(g,w,h)=>{g.fillStyle='#1b1618';g.fillRect(0,0,w,h);for(let i=0;i<42000;i++){const v=rnd()*42+10|0;g.fillStyle=`rgba(${v+8},${v},${v+2},.55)`;const r=rnd()*2.2+.5;g.fillRect(rnd()*w,rnd()*h,r,r)}for(let i=0;i<14;i++){g.fillStyle=`rgba(0,0,0,${.05+rnd()*.06})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,60+rnd()*160,30+rnd()*70,0,0,7);g.fill()}});
asp.wrapS=asp.wrapT=T.RepeatWrapping;asp.repeat.set(105,5);
const road=new T.Mesh(new T.PlaneGeometry(420,20),new T.MeshStandardMaterial({map:asp,roughness:.62,metalness:0,envMapIntensity:.35,transparent:true,opacity:.86}));road.rotation.x=-Math.PI/2;road.position.x=55;road.receiveShadow=true;road.renderOrder=0;S.add(road);
const city=new T.Group(),bahn=new T.Group();S.add(city,bahn);
const glow=(c,i)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)});
const flat=(g,x,z,w,d,mat,y=.006)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=2;g.add(m);return m};
const paint=new T.MeshStandardMaterial({color:0xd8d0d0,roughness:.7});
for(const[g,x0,x1,step,len]of[[city,-120,280,4,2],[bahn,-60,170,9,4]]){for(let x=x0;x<x1;x+=step)flat(g,x,0,len,.13,paint);for(const z of[-3.75,3.75])flat(g,(x0+x1)/2,z,x1-x0,.13,paint)}
// Lichttore + Schienen
const GM=[],rails=[],gm=[];function gates(g,x0,x1,step,col){const m=glow('#ff0a1c',2.2);GM.push(m);const dark=new T.MeshStandardMaterial({color:0x120406,roughness:.4,metalness:.6});for(let x=x0;x<x1;x+=step)for(const f of[1,-1]){for(const z of[-6.4,6.4]){const p=new T.Mesh(new T.BoxGeometry(.09,5.6,.09),m);p.position.set(x,2.8*f,z);g.add(p);gm.push(p,...(f>0?[]:[]));const q=new T.Mesh(new T.BoxGeometry(.34,5.8,.2),dark);q.position.set(x+.14,2.9*f,z+Math.sign(z)*.12);if(f>0){g.add(q);gm.push(q)}}const t=new T.Mesh(new T.BoxGeometry(.09,.09,12.9),m);t.position.set(x,5.6*f,0);g.add(t);gm.push(t)}
for(const z of[-6,6])for(const f of[1,-1]){const r=new T.Mesh(new T.BoxGeometry(x1-x0,.05,.05),glow('#ff0a1c',1.4));r.position.set((x0+x1)/2,.55*f,z);rails.push(r);g.add(r)}}
gates(city,-120,280,8,'#ff1626');gates(bahn,-60,168,12,'#ff1626');
// Meter-Markierungen
await Promise.all([['Bebas','node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2',{}],['Inter','node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2',{weight:'700'}]].map(async([n,u,o])=>{const f=await new FontFace(n,`url(${u})`,o).load();document.fonts.add(f)}));
function meter(g,x,txt){flat(g,x,1.8,.09,3.2,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));const t=cv(512,256,(c,w,h)=>{c.font='230px Bebas';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+14)});const m=flat(g,x-.75,4.9,2.2,1.1,new T.MeshBasicMaterial({map:t,transparent:true}));m.rotation.z=-Math.PI/2}
for(const x of[])meter(city,x,x+' M');
// ---------- Autos
const gl=await new GLTFLoader().loadAsync('dl/kiri.glb');
function gray(tex){const i=tex.image;const t=cv(i.width,i.height,(g,w,h)=>{g.drawImage(i,0,0);const d=g.getImageData(0,0,w,h),p=d.data;for(let k=0;k<p.length;k+=4){const r=p[k],a=Math.max(p[k+1],p[k+2]);if(r>a+25){const v=Math.min(255,r*1.12);p[k]=v;p[k+1]=v*.985;p[k+2]=v*.985}}g.putImageData(d,0,0)});t.flipY=tex.flipY;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.channel=tex.channel;return t}
function mk(white){const g=new T.Group(),body=new T.Group();g.add(body);const src=gl.scene.clone(true);src.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(src);const off=new T.Vector3(-bb.max.x,-bb.min.y,-(bb.min.z+bb.max.z)/2);const wheels=[],br=[];const list=[];src.traverse(n=>{if(n.isMesh)list.push(n)});const mats=new Map();
for(const n of list){let m=n.material;if(!mats.has(m)){const c=m.clone();if(/Bodymat/.test(m.name)){if(white){if(m.map)c.map=gray(m.map);else c.color.set(0xe9e6e6)}c.roughness=Math.min(c.roughness,1)*.75;c.envMapIntensity=1.25}if(/Transperent/.test(m.name)){c.depthWrite=false}mats.set(m,c)}
const M=new T.Mesh(n.geometry.clone().applyMatrix4(n.matrixWorld).translate(off.x,off.y,off.z),mats.get(m));M.castShadow=!/Transperent/.test(m.name);M.receiveShadow=true;
if(/Wheel_[FR][LR]/.test(n.name)&&!/Steering/.test(n.name)){M.geometry.computeBoundingBox();const c=M.geometry.boundingBox.getCenter(new T.Vector3());M.geometry.translate(-c.x,-c.y,-c.z);M.position.copy(c);M.userData.r=(M.geometry.boundingBox.max.y-M.geometry.boundingBox.min.y)/2;g.add(M);wheels.push(M)}
else{body.add(M);if(/Brakelights/.test(n.name)){M.material=new T.MeshBasicMaterial({color:0x300000});br.push(M)}if(/Headlights_UCB/.test(n.name))M.material=glow('#fff4e8',2.2)}}
g.userData={body,wheels,br};return g}
function blob(){const t=cv(256,128,(g,w,h)=>{g.filter='blur(12px)';g.fillStyle='rgba(0,0,0,.95)';g.beginPath();g.roundRect(22,24,w-44,h-48,20);g.fill()});const m=new T.Mesh(new T.PlaneGeometry(5,2.5),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(-2.16,.012,0);m.renderOrder=3;return m}
function rig(white,z){const real=mk(white),mir=mk(white);mir.scale.y=-1;mir.traverse(o=>{o.castShadow=false;o.receiveShadow=false});const g=new T.Group();g.add(real,mir,blob());
const bl=new T.PointLight(0xff1010,0,7,1.6);bl.position.set(-4.75,.75,0);g.add(bl);
const fl=cv(256,256,(c,w)=>{const q=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'rgba(255,40,40,1)');q.addColorStop(.25,'rgba(255,10,20,.4)');q.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=q;c.fillRect(0,0,w,w)});
const fls=[-.55,.55].map(q=>{const s=new T.Sprite(new T.SpriteMaterial({map:fl,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(-4.42,.72,q);s.scale.setScalar(.95);g.add(s);return s});
g.position.z=z;S.add(g);return{g,real,mir,bl,fls,set(st,on,k=1){g.visible=on;if(!on){bl.intensity=0;return}g.position.x=st.s;for(const c of[real,mir]){for(const w of c.userData.wheels)w.rotation.z=-st.s/w.userData.r;const dive=(st.brake&&st.v>.05?1:0)*k;c.userData.body.rotation.z=-.018*dive;c.userData.body.position.y=-.012*dive;for(const b of c.userData.br)b.material.color.setRGB(st.brake?3.2:.2,st.brake?.12:0,st.brake?.1:0)}bl.intensity=st.brake?5:0;fls.forEach(s=>s.visible=st.brake)}}}
const red=rig(false,1.8),wht=rig(true,-1.8);
// ---------- Ball
const bt=cv(512,256,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#ffffff':'#ff1020';g.fillRect(i*w/8,0,w/8,h)}});
const balls=[1,-1].map(f=>{const m=new T.Mesh(new T.SphereGeometry(.32,32,24),new T.MeshStandardMaterial({map:bt,roughness:.35,emissiveMap:bt,emissive:0xffffff,emissiveIntensity:.25}));m.castShadow=f>0;S.add(m);return m});
function setBall(tau,on){const z=4.6-3.2*tau,x=CITY+2.6,y=.32+Math.abs(Math.sin((tau+.9)*5.2))*.4*Math.exp(-Math.max(0,tau)*1.1);balls.forEach((b,i)=>{b.visible=on&&z<7.5&&z>-9;b.position.set(x,i?-y:y,z);b.rotation.set(-(7-z)/.32*-1,0,0)})}
// ---------- Glas
function pane(PW=3.3,PH=2.5,NX=17,NY=13,FALL=false){const EMG=glow('#ffffff',1.15);EMG.fog=false;const pts=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){let u=i/NX,v=j/NY;if(i>0&&i<NX)u+=(rnd()-.5)*.8/NX;if(j>0&&j<NY)v+=(rnd()-.5)*.8/NY;pts.push([(u-.5)*PW,v*PH])}
const sh=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;for(const t of rnd()<.5?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]]){const p=t.map(k=>pts[k]),cz=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3;const dd=FALL?Math.hypot(Math.max(0,Math.abs(cz)-.8),Math.max(0,Math.abs(cy-PH/2)-.7)):Math.hypot(Math.max(0,Math.abs(cz)-.8),Math.max(0,cy-1.05));const f=Math.exp(-dd*1.9);sh.push({p:p.map(q=>[q[0]-cz,q[1]-cy]),cz,cy,f,d:Math.hypot(cz,cy-(FALL?PH/2:.6))*.004,vx:(.35+.75*rnd())*f+.06*rnd(),vy:FALL?(cy-PH/2)*(1.4+rnd()*2.2)*f+(rnd()-.5)*1.6:(rnd()*3.6+.6)*f+rnd()*.5,vz:cz*(1.2+rnd()*1.6)*f+(rnd()-.5)*1.4,ax:new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),w:(rnd()*14+3)*(.3+f)})}}
const n=sh.length,TH=.008,pos=new Float32Array(n*8*9),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
const lp=new Float32Array(n*6*3),lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));
const mat=new T.MeshStandardMaterial({color:0xffdcdc,roughness:.04,metalness:.15,transparent:true,opacity:.3,side:T.DoubleSide,envMapIntensity:3.2,depthWrite:false,flatShading:true,emissive:0xff8088,emissiveIntensity:.06});
const m=new T.Mesh(g,mat),l=new T.LineSegments(lg,new T.LineBasicMaterial({color:new T.Color(1.6,1.3,1.3),transparent:true,opacity:.55}));m.frustumCulled=l.frustumCulled=false;m.renderOrder=6;l.renderOrder=7;
const G=new T.Group();const whole=new T.Mesh(new T.BoxGeometry(.03,PH,PW),new T.MeshStandardMaterial({color:0xffe6e6,roughness:.03,metalness:.2,transparent:true,opacity:.16,envMapIntensity:3,depthWrite:false,emissive:0xff6070,emissiveIntensity:.05}));whole.position.y=PH/2;whole.renderOrder=6;
const eg=new T.Group();const em=EMG;for(const[y,z,h,d]of[[PH,0,.03,PW],[.02,0,.04,PW],[PH/2,-PW/2,PH,.03],[PH/2,PW/2,PH,.03]]){const q=new T.Mesh(new T.BoxGeometry(.035,h,d),em);q.position.set(0,y,z);eg.add(q)}
const base=new T.Mesh(new T.BoxGeometry(.12,.05,PW+.1),glow('#ffffff',1.2));base.position.y=.025;
G.add(m,l,whole,eg,base);S.add(G);const Q=new T.Quaternion(),V=new T.Vector3();
return{G,em,set(x,z,dt,v,y=0){G.position.set(x,y,z);const br=dt>0;whole.visible=eg.visible=!br;m.visible=l.visible=br;if(!br)return;let k=0,q=0;
for(const s of sh){const t=Math.max(0,dt-s.d);let X=s.vx*v*t,Z=s.cz+s.vz*t,Y=s.cy+s.vy*t-4.905*t*t,tt=t;if(FALL){Y=s.cy+s.vy*t;X+=4.905*t*t}else if(Y<.02){const vy=s.vy,h=s.cy-.02;const t0=(vy+Math.sqrt(vy*vy+4*4.905*h))/9.81;const r=t-t0,vb=(9.81*t0-vy)*.22;Y=.02+Math.max(0,vb*r-4.905*r*r);const e=(1-Math.exp(-r*3))/3;X=s.vx*v*(t0+e*.6);Z=s.cz+s.vz*(t0+e*.6);tt=t0+e*.5}
Q.setFromAxisAngle(s.ax,s.w*tt);const P=[];for(const o of[TH,-TH])for(const c of s.p){V.set(o,c[1],c[0]).applyQuaternion(Q);P.push([V.x+X,FALL?V.y+Y:Math.max(.006,V.y+Y),V.z+Z])}
for(const i of[0,1,2,5,4,3,0,3,4,0,4,1,1,4,5,1,5,2,2,5,3,2,3,0]){pos[k++]=P[i][0];pos[k++]=P[i][1];pos[k++]=P[i][2]}
for(const i of[0,1,1,2,2,0]){lp[q++]=P[i][0];lp[q++]=P[i][1];lp[q++]=P[i][2]}}
g.setDrawRange(0,k/3);g.attributes.position.needsUpdate=true;g.computeVertexNormals();lg.attributes.position.needsUpdate=true}}}


const pR=pane(),V0=100/3.6;
// ---------- Himmelskörper
const NS=`vec3 hh(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}float ns(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);float a=0.;return mix(mix(mix(dot(hh(i),f),dot(hh(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hh(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hh(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(hh(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hh(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hh(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hh(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p*=2.1;a*=.5;}return s;}`;
const VSH='varying vec3 n,v,o;varying vec2 u;void main(){u=uv;o=normalize(position);n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
const ball=(fs,U)=>{const m=new T.Mesh(new T.SphereGeometry(1,128,80),new T.ShaderMaterial({fog:false,uniforms:U,vertexShader:VSH,fragmentShader:'varying vec3 n,v,o;varying vec2 u;'+fs}));m.visible=false;S.add(m);return m};
const halo=(c1,c2)=>{const t=cv(512,512,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,w*.17,w/2,w/2,w/2);q.addColorStop(0,c1);q.addColorStop(.3,c2);q.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,w)});const m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.renderOrder=-5;S.add(m);return m};
const et=cv(4096,2048,(g,w,h)=>{g.fillStyle='#0c0206';g.fillRect(0,0,w,h);const X=c=>[(c[0]+180)/360*w,(90-c[1])/180*h];g.fillStyle='#7c0a17';g.strokeStyle='#ff5a66';g.lineWidth=3.5;const path=p=>{g.beginPath();p.forEach((c,i)=>i?g.lineTo(...X(c)):g.moveTo(...X(c)));g.closePath()};for(const p of LAND){path(p);g.fill();g.stroke()}
 g.save();g.beginPath();for(const p of LAND){p.forEach((c,i)=>i?g.lineTo(...X(c)):g.moveTo(...X(c)));g.closePath()}g.clip();for(let i=0;i<11000;i++){const la=(rnd()+rnd()-1)*52+22,x=rnd()*w,y=(90-la)/180*h,r=rnd()*1.3+.5;g.fillStyle=`rgba(255,${190+rnd()*60|0},${170+rnd()*60|0},${.35+rnd()*.6})`;g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.restore()});
const crater=(g,x,y,r)=>{g.fillStyle='rgba(40,34,36,.42)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.lineWidth=r*.2;g.strokeStyle='rgba(255,246,246,.5)';g.beginPath();g.arc(x,y,r,2.4,5.6);g.stroke();g.strokeStyle='rgba(0,0,0,.5)';g.beginPath();g.arc(x,y,r*.92,-.6,2.3);g.stroke()};
const mt=cv(2048,1024,(g,w,h)=>{g.fillStyle='#b5abac';g.fillRect(0,0,w,h);g.filter='blur(26px)';for(let i=0;i<34;i++){g.fillStyle=`rgba(62,52,56,${.3+rnd()*.35})`;g.beginPath();g.ellipse(rnd()*w,h*(.2+rnd()*.6),50+rnd()*150,40+rnd()*90,rnd()*3,0,7);g.fill()}g.filter='none';for(let i=0;i<620;i++){const r=3+Math.pow(rnd(),5)*62;crater(g,rnd()*w,h*(.08+.84*rnd()),r)}});
const SUNL=new T.Vector3(-.55,.5,.67).normalize();
const lit='float l=max(0.,dot(n,L));float rim=pow(1.-max(0.,dot(n,v)),4.5);';
const earth=ball('uniform sampler2D m;uniform vec3 L;void main(){'+lit+'vec3 c=texture2D(m,u).rgb*(.4+1.15*l);c+=vec3(1.6,.10,.14)*rim*(.35+l);gl_FragColor=vec4(c,1.);}',{m:{value:et},L:{value:SUNL}}),
moon=ball('uniform sampler2D m;uniform vec3 L;void main(){'+lit+'vec3 c=texture2D(m,u).rgb*(.05+1.35*pow(l,.75));c+=vec3(.5,.02,.03)*rim*.55;gl_FragColor=vec4(c,1.);}',{m:{value:mt},L:{value:SUNL}}),
sun=ball(NS+'uniform float t,rd;void main(){float f=fb(o*3.2+vec3(0.,t*.12,t*.07))+.5*fb(o*9.-vec3(t*.2));float e=max(0.,dot(n,v));float k=clamp(.52+f*1.25,0.,1.);vec3 c=mix(vec3(.75,.02,.012),vec3(2.6,.42,.16),k);c=mix(c,vec3(3.2,1.9,1.25),smoothstep(.72,1.,k)*(1.-rd*.7));c*=.55+.75*pow(e,.45);gl_FragColor=vec4(c,1.);}',{t:{value:0},rd:{value:0}});
const eh=halo('rgba(255,50,66,.75)','rgba(255,16,34,.26)'),sh=halo('rgba(255,150,110,1)','rgba(255,40,36,.42)');
// Sterne
const NST=2600,stp=new Float32Array(NST*3),stc=new Float32Array(NST*3);for(let i=0;i<NST;i++){const v=new T.Vector3(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize().multiplyScalar(1500);stp.set([v.x,v.y,v.z],i*3);const b=.25+Math.pow(rnd(),3)*1.5,q=rnd()<.25?.45:.92;stc.set([b,b*q,b*q],i*3)}
const stg=new T.BufferGeometry();stg.setAttribute('position',new T.BufferAttribute(stp,3));stg.setAttribute('color',new T.BufferAttribute(stc,3));const stars=new T.Points(stg,new T.PointsMaterial({size:3.4,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false}));stars.renderOrder=-8;stars.frustumCulled=false;S.add(stars);
// Warp-Linien
const NW=420,wr=Array.from({length:NW},()=>{const a=rnd()*6.283,d=3.2+rnd()*20;return[rnd()*120,Math.sin(a)*d,Math.cos(a)*d]}),wp=new Float32Array(NW*6),wg=new T.BufferGeometry();wg.setAttribute('position',new T.BufferAttribute(wp,3));const wM=new T.LineBasicMaterial({color:new T.Color(1.6,1.1,1.1),transparent:true,opacity:.7,fog:false});const wind=new T.LineSegments(wg,wM);wind.frustumCulled=false;S.add(wind);
// Stadt unten
const ct=cv(2048,2048,(g,w)=>{g.fillStyle='#0b0205';g.fillRect(0,0,w,w);for(let i=0;i<64;i++)for(let j=0;j<64;j++){const x=i*32,y=j*32;g.fillStyle=`rgba(${70+rnd()*60|0},8,16,1)`;g.fillRect(x+5,y+5,22,22);for(let k=0;k<4;k++)if(rnd()<.55){g.fillStyle=rnd()<.4?'#ffe2de':'#ff2436';g.fillRect(x+6+rnd()*18,y+6+rnd()*18,3,3)}}g.strokeStyle='#ff3a4a';g.lineWidth=5;for(let i=0;i<64;i+=8){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,w);g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke()}});
const town=new T.Mesh(new T.CircleGeometry(420,64),new T.MeshBasicMaterial({map:ct,fog:false,side:T.DoubleSide}));ct.wrapS=ct.wrapT=T.RepeatWrapping;ct.repeat.set(3,3);town.rotation.y=Math.PI/2;S.add(town);
// Wolken
const pt=cv(256,256,(g,w)=>{for(let i=0;i<26;i++){const a=rnd()*6.28,d=rnd()*62,r=26+rnd()*36,x=128+Math.cos(a)*d*1.1,y=128+Math.sin(a)*d*.6;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,232,232,.30)');q.addColorStop(1,'rgba(255,200,205,0)');g.fillStyle=q;g.fillRect(0,0,w,w)}});
const clouds=Array.from({length:70},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map:pt,transparent:true,depthWrite:false,opacity:.5,color:i%3?0xffb0b4:0xffffff,fog:false}));const side=rnd()<.5?-1:1;m.position.set(139+rnd()*24,(rnd()-.25)*15,side*(3.4+rnd()*13));m.scale.set(9+rnd()*9,7+rnd()*5,1);m.renderOrder=8;S.add(m);return m});
// Flugzeug
const plane=new T.Group();{const M=new T.MeshStandardMaterial({color:0xf0e6e6,roughness:.35,metalness:.2}),D=new T.MeshStandardMaterial({color:0xd01424,roughness:.4});const b=new T.Mesh(new T.CapsuleGeometry(.55,7,8,20),M);b.rotation.x=Math.PI/2;plane.add(b);const w=(pts,mat)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false}),mat);m.rotation.x=Math.PI/2;plane.add(m);return m};for(const f of[1,-1]){w([[0,1.2],[f*5.6,-1.5],[f*5.6,-2.1],[0,-.7]],M);w([[0,-3.1],[f*1.9,-4.1],[f*1.9,-4.5],[0,-4]],D);const e=new T.Mesh(new T.CapsuleGeometry(.24,.8,6,12),D);e.rotation.x=Math.PI/2;e.position.set(f*2.1,-.35,.4);plane.add(e);const l=new T.Mesh(new T.SphereGeometry(.12,8,8),glow(f>0?'#ff2030':'#ffffff',4));l.position.set(f*5.6,0,-1.8);plane.add(l)}const f=w([[-3,.2],[-4.4,1.9],[-4.8,1.9],[-4.2,.2]],D);f.rotation.set(0,-Math.PI/2,0);f.position.x=.05;for(let i=0;i<14;i++)for(const q of[1,-1]){const l=new T.Mesh(new T.BoxGeometry(.03,.14,.13),glow('#ffd8d0',2));l.position.set(q*.54,.12,2.7-i*.42);plane.add(l)}}
plane.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.fog=false}});S.add(plane);
// Mondboden
const CRL=Array.from({length:90},()=>[(rnd()-.5)*230+40,(rnd()-.5)*150,1.6+Math.pow(rnd(),3)*13]).filter(c=>Math.abs(c[1]-1.8)>c[2]*1.35+3);
const mg=new T.PlaneGeometry(260,170,300,200);{const p=mg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+40,z=-p.getY(i);let h=(rnd()-.5)*.07+.35*Math.sin(x*.13+z*.09)*Math.min(1,Math.abs(z-1.8)/9);for(const c of CRL){const d=Math.hypot(x-c[0],z-c[1])/c[2];if(d<1)h-=(1-d*d)*c[2]*.2;if(d<1.5)h+=Math.exp(-Math.pow((d-1)*5,2))*c[2]*.09}h-=Math.pow(Math.hypot(x-40,z)/95,2)*5;p.setZ(i,h)}mg.computeVertexNormals()}
const mgr=new T.Mesh(mg,new T.MeshStandardMaterial({color:0x9a8c8e,roughness:1,flatShading:true,fog:false,envMapIntensity:.25}));mgr.rotation.x=-Math.PI/2;mgr.position.set(40,-.06,0);mgr.receiveShadow=true;S.add(mgr);
const rel=(r,p,l,f,z=1.8)=>({p:[r.s+p[0],p[1],z+p[2]],t:[r.s+l[0],l[1],z+l[2]],f});
const hit=(t,t0,a=1)=>t>=t0?a*Math.exp(-(t-t0)*8):0;



const HITS=[0,12.4,13.9,14.55,16.8,18.3,21.2,26.3,29.2];
const PULSE=t=>{t=((t%DUR)+DUR)%DUR;if((t>7.9&&t<12.4)||(t>15.6&&t<16.8))return 0;return Math.exp(-((t/B)%1)*5)*(t<7.9||t>=16.8?1:.7)};
const pose3=(p,l,f)=>({p,t:l,f});
function state(t){const o={shake:.008,flash:0,ui:{},up:0,road:true,wall:-999};t=((t%DUR)+DUR)%DUR;if(t>DUR-.0001)t=DUR-.0001;
const q=(a,b)=>prog(t,a,b),R=(x)=>o.red={s:x,v:V0,brake:false},boom=t0=>.26*Math.exp(-(t-t0)*4)+.012;
if(t<8){o.up=1;o.wall=0;o.town=1;const r=R(t<1.1?V0*keys(t,[[0,.004],[.3,.035],[1.1,.16]]):V0*(t-.5));o.speed=t>1.1;o.shake=t<1.1?boom(0):.02;
 o.tx=t<5.4?-14-Math.pow(t/5.4,2)*150:null;if(t>5.4){o.sp=q(5.9,7.9);o.earth=[r.s-430-q(5.4,8)*170,60,-40,400]}
 if(t<1.1){const k=q(0,1.1);o.cam=pose3([lerp(5.4,8.4,eo(k)),lerp(1.5,2.6,k),lerp(3.4,5.0,k)],[-1+k*4.5,.7,1.8],lerp(68,56,k))}
 else if(t<2.45){const k=q(1.1,2.45);o.cam=rel(r,[lerp(6.8,4.6,k),lerp(3.2,2.0,k),lerp(-2.2,1.6,k)],[-4,.2,0],70)}
 else if(t<3.2){const k=q(2.45,3.2);o.cam=rel(r,[lerp(-1.4,.2,k),.7,2.9],[lerp(-1.3,-1.0,k),.6,0],60)}
 else if(t<4){const k=q(3.2,4);o.cam=rel(r,[lerp(-9.5,-7,k),lerp(3.2,2.2,k),lerp(-1.6,1,k)],[6,.2,0],70)}
 else if(t<5.05){const k=q(4,5.05);o.cam=rel(r,[lerp(7,12,k),lerp(13,19,k),lerp(13,17,k)],[lerp(-1,-3,k),0,-.5],58)}
 else if(t<5.85){const k=q(5.05,5.85);o.cam=rel(r,[lerp(6.6,5.4,k),2.6,1.8],[-4,.4,0],66)}
 else if(t<7.28){const k=q(5.85,7.28);o.nogate=true;o.plane=[r.s-lerp(1,17,k),lerp(4.5,3.0,k),lerp(-5.5,-1.5,k)];o.cam=rel(r,[lerp(6.2,8.6,k),lerp(5.4,6.2,k),lerp(5.2,6,k)],[-5,1.6,-2.4],64)}
 else{const k=q(7.28,8);o.cam=rel(r,[lerp(-8.6,-6.2,k),2.6,.8],[6,.1,0],lerp(70,84,k));o.shake=.03}
 const al=keys(t,[[4,0],[5.05,2],[5.85,8],[6.6,14],[7.28,45],[7.95,100]]);
 o.ui=t<2.45?{big:'1 STD.',sub:'BIS INS WELTALL',hot:t}:t<4?{big:'100',sub:'KM/H'}:{big:Math.round(al)+' KM',sub:'NACH '+(n=>n+(n>1?' MINUTEN':' MINUTE'))(Math.max(1,Math.round(al*.6)))}}
else if(t<12.4){o.road=false;o.sp=1;o.up=0;R(0);const k=q(8,12.4),k2=sm(k);o.still=1;o.shake=0;o.float=[.10*Math.sin(t*.5),-.12+.2*k,.16+.10*k];o.earth=[-34,-124,-74,108];o.er=[-.75,-1.68+k*.07,0];const a=lerp(1.15,.72,k2),d=lerp(7.6,9.6,k2);o.cam=pose3([-2.1+Math.cos(a)*d,lerp(3.0,2.3,k2),1.8+Math.sin(a)*d],[-2.1,.35,1.8],50);
 o.ui=t>10.7?{big:'100 KM',sub:'NACH 1 STUNDE',soft:q(10.7,11.2)}:{}}
else if(t<18.3){o.road=false;o.sp=1;const r=R(0);o.warp=1;o.moon=[250,44,-62,58];o.float=[.03*Math.sin(t*3),0,.02*Math.sin(t*2.3)];o.shake=.012;
 if(t<13.9){const k=q(12.4,13.9);o.cam=rel(r,[lerp(-9.6,-7.4,k),lerp(2.8,2.2,k),lerp(2.4,1.2,k)],[7,1.9,-1.4],lerp(62,54,k))}
 else if(t<14.55)o.cam=rel(r,[lerp(-.4,-.9,q(13.9,14.55)),.5,3.0],[-1.0,.6,0],52);
 else if(t<15.15){o.earth=[-300,-60,-70,95];o.cam=rel(r,[lerp(5,4.2,q(14.55,15.15)),1.5,1.7],[-3,.5,-.1],60)}
 else if(t<15.6)o.cam=rel(r,[lerp(-6.8,-6.2,q(15.15,15.6)),1.5,-.6],[7,1.7,-1.6],56);
 else if(t<16.8){const n=Math.min(2,Math.floor((t-15.6)/B+1e-6)),k=(t-15.6)/B-n;o.earth=[-300,-60,-70,95];o.cam=[rel(r,[4.6-k*.5,1.0,2.6],[-1.2,.7,0],52),rel(r,[-.4,.5,4.0-k*.5],[-1.0,.6,0],50),rel(r,[2.6-k*.4,.8,-.2],[-1.6,.8,0],62)][n];o.ui={big:3-n+'',cnt:true,cs:((t-15.6)/B+1e-6)%1}}
 else{const k=q(16.8,17.85),e=k<.5?2*k*k:1-2*(1-k)*(1-k);o.moon=[lerp(620,118,e),lerp(100,17,e),lerp(-150,-22,e),58];o.warp=4*(1-k)+.6;o.speed=k<1;o.shake=k<1?.03:.012;o.cam=rel(r,[lerp(-8.6,-7.2,k),2.1,1.6],[7,lerp(1.9,1.7,k),-1.2],lerp(76,60,eo(k)));o.ui={big:Math.round(160*e)+'',sub:'TAGE BIS ZUM MOND',hot:k>=1?t-17.85:undefined}}
 if(t<15.6)o.ui=t<13.9?{big:'??',sub:'BIS ZUM MOND',pulse:true}:t<14.55?{big:'1 WOCHE?',hot:t-13.9,w:1}:t<15.15?{big:'1 JAHR?',hot:t-14.55,w:1}:{big:'??',sub:'BIS ZUM MOND',pulse:true}}
else if(t<19.9){o.road=false;o.sp=1;o.mg=true;const r=R(-6+(t-18.3)*13);o.hop=.22*Math.abs(Math.sin((t-18.3)*4.4));o.float=[0,0,.05*Math.cos((t-18.3)*4.4)];o.shake=.018;o.earth=[190,21,-66,25];o.er=[0,3.5,-.1];const k=q(18.3,19.9);
 o.cam=t<19.1?rel(r,[lerp(-8.4,-7.4,k*2),1.9,lerp(4.4,3.2,k*2)],[5,2.0,-2.2],58):rel(r,[lerp(5.6,4.2,k),.9,lerp(3.4,2.6,k)],[-2,.9,-.2],56);if(t>=19.1){o.earth=[-150,27,-88,24];o.er=[0,-.5,.1]}o.ui={big:'160',sub:'TAGE OHNE PAUSE'}}
else if(t<23){o.road=false;o.sp=1;const r=R(0);o.warp=1.4;o.float=[.03*Math.sin(t*3),0,.02*Math.sin(t*2.3)];o.shake=.015;
 if(t<20.6){const k=q(19.9,20.6);o.sun=[420,60,-84,40];o.cam=rel(r,[lerp(-9,-7.6,k),2.2,1.8],[7,1.8,-1.2],58)}
 else if(t<21.2){const k=q(20.6,21.2);o.sun=[-260,48,-60,62];o.cam=rel(r,[lerp(5.2,4.2,k),.9,2.0],[-3,.9,-.1],58)}
 else{const k=q(21.2,22.45),e=k<.5?2*k*k:1-2*(1-k)*(1-k);o.sun=[lerp(900,205,e),lerp(120,36,e),lerp(-170,-34,e),lerp(80,92,e)];o.warp=6*(1-k)+.6;o.speed=k<1;o.shake=k<1?.035:.02;o.cam=rel(r,[lerp(-8.8,-7.2,k),2.0,1.4],[7,1.8,-1],lerp(80,62,eo(k)));o.ui={big:Math.round(171*e)+'',sub:'JAHRE BIS ZUR SONNE',hot:k>=1?t-22.45:undefined,w:1}}
 if(t<21.2)o.ui={big:'??',sub:'BIS ZUR SONNE',pulse:true}}
else if(t<27.6){o.old=true;const x=150-(t-23)*26;if(t<26.3)R(x);const r={s:t<26.3?x:150-3.3*26},k=q(23,24.4),k3=q(24.4,25.9),k4=q(25.9,27.6);o.shake=.02;
 o.cam=t<24.4?rel(r,[lerp(5.4,4.2,k),.9,lerp(2.8,2.2,k)],[-1.6,.8,0],58):t<25.9?rel(r,[lerp(-7.6,-6.4,k3),1.8,lerp(2.2,1.0,k3)],[5,.8,0],60):rel(r,[lerp(2.6,1.6,k4),1.1,lerp(4.4,4.1,k4)],[-2.1,.75,0],66);
 o.ui={big:Math.round(keys(t,[[23.1,2026],[24.3,1855]]))+'',sub:'LOSFAHREN',hot:t>24.3&&t<25.9?t-24.3:undefined,w:1,first:t>26.3?t-26.3:undefined}}
else if(t<31.25){o.road=false;o.sp=1;const r=R(0);o.shake=.02;o.rd=1;o.float=[.04*Math.sin(t*3),0,.03*Math.sin(t*2.3)];
 if(t<29.2){o.warp=2.5;o.sun=[1100,130,-190,9];const k=q(27.6,28.4),k2=q(28.4,29.2);o.cam=t<28.4?rel(r,[lerp(-9,-7.4,k),2.2,-1.2],[7,1.8,-.8],60):rel(r,[lerp(4.8,3.4,k2),1.2,lerp(-2.4,-1.4,k2)],[-2,.7,0],62);o.ui={big:'??',sub:'BIS ZUM NÄCHSTEN STERN',pulse:true}}
 else{const k=q(29.2,30.5),e=k*k*k;o.warp=12*(1-k)+.8;o.speed=k<1;o.shake=k<1?.05:.02;o.sun=[lerp(1300,190,e),lerp(150,34,e),lerp(-220,-30,e),lerp(8,80,e)];o.cam=rel(r,[lerp(-7.4,-7.0,k),1.9,1.0],[7,1.8,-.8],lerp(96,62,k*k));o.ui={big:Math.round(46*(k<.5?2*k*k:1-2*(1-k)*(1-k)))+'',sub:'MILLIONEN JAHRE',hot:k>=1?t-30.5:undefined,w:1}}}
else{o.up=1;o.wall=0;const r=R(-(DUR-t)*V0-.05);o.town=1;o.tx=-60;o.speed=true;o.shake=.024;const k=q(31.25,32.4);o.cam=t<31.65?rel(r,[lerp(.4,-1.2,q(31.25,31.65)),.7,2.9],[-1.2,.6,0],60):t<32.35?rel(r,[lerp(-9,-7,k),2.8,1],[6,.2,0],68):pose3([5.4,1.5,3.4],[-3,.7,1.8],68);if(t<32.38)o.gauge=eo(q(31.6,32.15));o.ui={}}
for(const h of HITS)o.flash=Math.max(o.flash,hit(t,h,[13.9,14.55].includes(h)?.3:h==18.3||h==26.3?.6:.85)*(t-h<.5));o.ab=o.still?0:Math.max(...HITS.map(h=>hit(t,h)),PULSE(t)*.14);return o}
function put(m,a){m.visible=!!a;if(a){m.position.set(a[0],a[1],a[2]);m.scale.setScalar(a[3])}}
function pose(t){const o=state(t),p=PULSE(t),sp=o.sp||0;
{const w=new T.Color('#ff0a1c').lerp(new T.Color('#ffffff'),p*.55).multiplyScalar(1.5+3.2*p);GM.forEach(m=>m.color.copy(w));const U=sky.material.uniforms;U.k.value=1+(1.3-sp*.9)*p;U.m.value=o.up?1:0;U.sp.value=sp;S.fog.color.setRGB(.042*(1-sp)+.004,.0006,.0018).multiplyScalar(1+p);S.environmentIntensity=o.road?.85:o.still?.42:.6}
bahn.visible=false;road.visible=city.visible=o.road;S.fog.near=14;S.fog.far=o.up&&o.town&&t>4&&t<5.05?130:80;
red.set(o.red||{},!!o.red);{const g0=red.g;red.mir.visible=o.road;g0.children[2].visible=o.road||!!o.mg;g0.position.y=o.hop||0;g0.position.z=1.8;const f=o.float||[0,0,0];g0.rotation.set(f[0],f[1],f[2])}
wht.set({},false);setBall(9,false);pR.G.visible=o.wall>-900;if(pR.G.visible)pR.set(o.wall,1.8,o.red?Math.max(0,(o.red.s-o.wall)/V0):0,V0);
put(earth,o.earth);earth.rotation.set(...(o.er||[0,0,.1]));eh.visible=!!o.earth;if(o.earth){eh.position.copy(earth.position);eh.scale.setScalar(o.earth[3]*2.75);eh.visible=o.earth[3]<105}
put(moon,o.moon);moon.rotation.y=.8+t*.02;put(sun,o.sun);sh.visible=!!o.sun;if(o.sun){sun.material.uniforms.t.value=t*2.2;sun.material.uniforms.rd.value=o.rd||0;sh.position.copy(sun.position);sh.scale.setScalar(o.sun[3]*(4.6+.5*p))}
stars.visible=sp>.02;stars.material.opacity=sp;mgr.visible=!!o.mg;
town.visible=o.tx!=null&&!!o.town;if(town.visible)town.position.x=o.tx;
clouds.forEach(c=>c.visible=!!(o.up&&t>4.2&&t<6.6));plane.visible=!!o.plane;if(o.plane){plane.position.set(...o.plane);plane.rotation.set(0,0,-Math.PI/2);plane.scale.setScalar(.9)}
wind.visible=!!o.warp;if(wind.visible){const L=.5+o.warp*2.2,sh2=t*V0*(2+0*o.warp);for(let i=0;i<NW;i++){const x=((wr[i][0]-sh2)%120+120)%120-30;wp.set([x,wr[i][1]+1,wr[i][2]+1.8,x+L,wr[i][1]+1,wr[i][2]+1.8],i*6)}wg.attributes.position.needsUpdate=true}
cam.up.set(o.up?1:0,o.up?0:1,0);
const c=o.cam,n=(a,b)=>(Math.sin(t*a)+Math.sin(t*b*1.7+1))*o.shake;cam.position.set(c.p[0]+n(71,53),Math.max(.25,c.p[1]+n(63,81)),c.p[2]+n(57,91));cam.fov=c.f;cam.updateProjectionMatrix();cam.lookAt(c.t[0]+n(41,67)*.4,c.t[1],c.t[2]);
// Motiv etwas tiefer setzen (oben ist die Zahl)
cam.setViewOffset(W,H,0,0,W,H);
for(const q of gm)q.visible=(!o.nog||q.position.x>17)&&!(o.side&&q.position.z>5&&false);for(const q of rails)q.visible=!(Math.abs(cam.position.z)>5.2&&Math.sign(q.position.z)==Math.sign(cam.position.z));sky.position.copy(cam.position);stars.position.copy(cam.position);const fx=o.red?o.red.s:o.wht?o.wht.s:0;{key.target.position.set(fx-1,0,0);key.position.set(fx-4,14,-5)}if(o.nogate){for(const q of gm)q.visible=false;for(const q of rails)q.visible=false}if(o.mg)key.position.set(fx-9,7,10);else if(!o.road){const q=o.sun?new T.Vector3(...o.sun).normalize():SUNL;key.position.set(fx-2+q.x*15,.8+q.y*15,1.8+q.z*15);if(o.sun)key.color.set(0xffa088);}if(!o.sun)key.color.set(0xffeeee);return o}
const rt=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType});const comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(S,cam));const bloom=new UnrealBloomPass(new T.Vector2(W/2,H/2),.17,.5,1.0);comp.addPass(bloom);comp.addPass(new OutputPass());
// ---------- 2D
const out=document.createElement('canvas');out.width=W;out.height=H;document.body.append(out);const g=out.getContext('2d',{willReadFrequently:false});
const RED='#ff2233';const vig=(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');let q=x.createLinearGradient(0,0,0,720);q.addColorStop(0,'rgba(8,0,1,.82)');q.addColorStop(.6,'rgba(8,0,1,.45)');q.addColorStop(1,'rgba(8,0,1,0)');x.fillStyle=q;x.fillRect(0,0,W,720);q=x.createLinearGradient(0,1250,0,H);q.addColorStop(0,'rgba(8,0,1,0)');q.addColorStop(.5,'rgba(8,0,1,.5)');q.addColorStop(1,'rgba(8,0,1,.85)');x.fillStyle=q;x.fillRect(0,1250,W,670);return c})();
const P=v=>{const p=new T.Vector3(...v).project(cam);return[(p.x+1)/2*W,(1-p.y)/2*H,p.z]};
const text=(s,x,y,size,col,font='Bebas',al='center')=>{g.font=`${font=='Inter'?'700 ':''}${size}px ${font}`;g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=col;g.fillText(s,x,y)};
const pill=(s,x,y,size,bg,fg)=>{g.font=`${size}px Bebas`;const w=g.measureText(s).width+size*.9,h=size*1.35;g.fillStyle=bg;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,h*.24);g.fill();text(s,x,y+size*.36,size,fg)};
const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;const tg=tmp.getContext('2d');
function fx(t,o){const p=PULSE(t),z=1+.045*p+.10*(o.ab>.15?o.ab:0);tg.globalCompositeOperation='copy';tg.drawImage(out,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);const dr=(q,dx)=>{const w=W*q,h=H*q;g.drawImage(tmp,(W-w)/2+dx,(H-h)*.5,w,h)};
 const a=o.ab||0;if(a>.03){const lay=(c,q,dx)=>{const l=document.createElement('canvas');l.width=W;l.height=H;const x=l.getContext('2d');x.drawImage(tmp,0,0);x.globalCompositeOperation='multiply';x.fillStyle=c;x.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';const w=W*q,h=H*q;g.drawImage(l,(W-w)/2+dx,(H-h)/2,w,h);g.globalCompositeOperation='source-over'};lay('#f00',z+.05*a,20*a);lay('#0ff',z,-20*a)}else dr(z,0);
 if(o.speed){g.save();g.translate(W/2,900);const n=Math.floor(t*30);for(let i=0;i<46;i++){const h=Math.sin(i*127.1+n*311.7)*43758.5,u=h-Math.floor(h),h2=Math.sin(i*269.5+n*183.3)*43758.5,v=h2-Math.floor(h2);const an=u*6.283,r0=620+v*420;g.strokeStyle=`rgba(255,${170+v*80|0},${175+v*80|0},${.10+.28*v})`;g.lineWidth=2+v*5;g.beginPath();g.moveTo(Math.cos(an)*r0,Math.sin(an)*r0*1.25);g.lineTo(Math.cos(an)*(r0+260+v*300),Math.sin(an)*(r0+260+v*300)*1.25);g.stroke()}g.restore()}}


function gauge(t,k){const cx=W/2,cy=560,r=250;g.save();g.lineCap='round';g.shadowColor=RED;g.shadowBlur=30;g.lineWidth=34;g.strokeStyle='rgba(255,255,255,.2)';g.beginPath();g.arc(cx,cy,r,Math.PI*1.1,Math.PI*1.9);g.stroke();g.strokeStyle=RED;if(k>.01){g.beginPath();g.arc(cx,cy,r,Math.PI*1.1,Math.PI*(1.1+.8*k));g.stroke()}g.shadowBlur=0;const a=Math.PI*(1.1+.8*k);g.strokeStyle='#fff';g.lineWidth=14;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*r*.78,cy+Math.sin(a)*r*.78);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(cx,cy,24,0,7);g.fill();text('E',cx-r-6,cy+40,110,'#fff');text('F',cx+r+6,cy+40,110,k>.97?RED:'#fff');text('TANK',cx,cy+118,78,'#fff');g.restore()}
function film(t){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='multiply';g.fillStyle='#ffe6cf';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';const n=Math.floor(t*30),rr=i=>{const h=Math.sin(i*127.1+n*311.7)*43758.5;return h-Math.floor(h)};g.fillStyle=`rgba(255,240,220,${.05+.07*rr(1)})`;g.fillRect(0,0,W,H);for(let i=0;i<5;i++){g.fillStyle=`rgba(255,245,230,${.15+.3*rr(i+9)})`;g.fillRect(rr(i+2)*W,0,2+rr(i+30)*3,H)}for(let i=0;i<34;i++){g.fillStyle=rr(i+50)<.5?'rgba(0,0,0,.55)':'rgba(255,250,240,.6)';g.beginPath();g.arc(rr(i+90)*W,rr(i+130)*H,1.5+rr(i+170)*6,0,7);g.fill()}const q=g.createRadialGradient(W/2,H/2,H*.28,W/2,H/2,H*.62);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.9)');g.fillStyle=q;g.fillRect(0,0,W,H)}
function hud(T0,o){const t=T0;const u=o.ui,cx=W/2;const by=520,size=u.big?Math.min(430,900/(u.big.length*.42)):430;g.drawImage(vig,0,0);
 // große Zahl
 if(o.gauge!=null)gauge(t,o.gauge);if(u.big==null){}else{let sc=1;if(u.cnt)sc=1+.45*Math.pow(1-u.cs,6);else if(u.hot!=null)sc=1+(u.big.length>3?.14:.7)*Math.exp(-u.hot*7);else if(u.pulse)sc=1+.05*Math.exp(-((t/B)%1)*5);
 if(u.soft!=null)g.globalAlpha=u.soft;g.save();g.translate(cx,by-size*.34);g.scale(sc,sc);g.shadowColor=u.hot!=null||u.cnt?'rgba(255,20,40,.95)':'rgba(0,0,0,.6)';g.shadowBlur=u.hot!=null||u.cnt?60:30;text(u.big,0,size*.34,size,u.hot!=null&&!u.w?RED:'#fff');g.restore()}
 if(u.sub)text(u.sub,cx,by+80,78,'#fff');g.globalAlpha=1;
 if(u.q&&!u.cnt)text(0?'':'AUS WELCHEM STOCK?',cx,150,!o.hook?84:80,'#fff');
 if(u.cnt){g.lineWidth=14;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.arc(cx,by-size*.34,190,0,7);g.stroke();g.strokeStyle=RED;g.beginPath();g.arc(cx,by-size*.34,190,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u.cs));g.stroke()}
 if(u.title)text('AUTOBAHN',cx,150,100,'#fff');
 if(u.react!=null){const w=560,x=cx-w/2,y=by+108;g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.roundRect(x,y,w,20,10);g.fill();if(u.react>.02){g.fillStyle=RED;g.beginPath();g.roundRect(x,y,w*u.react,20,10);g.fill()}text('SCHRECKSEKUNDE',cx,y+78,52,'#fff')}
 if(u.slow)pill('ZEITLUPE',cx,by+132,58,'#fff','#14060a');if(u.pill)pill(u.pill,cx,by+140,70,'#fff','#14060a');if(u.first!=null){g.globalAlpha=eo(u.first/.15);pill('ERSTES AUTO: 1886',cx,900,104,RED,'#fff');g.globalAlpha=1}if(u.brake)pill('BREMST',cx,by+132,58,RED,'#fff');if(u.stop)pill('STEHT',cx,by+132,58,'#fff','#14060a');
 // Untertitel
 const c=CAP.find(c=>T0>=c.a&&T0<c.b);if(c){const S0=138;g.font=`${S0}px Bebas`;const ws=c.w.map(w=>w[0].toUpperCase()),sp=32,wd=ws.map(w=>g.measureText(w).width);let L=[[]],x=0;ws.forEach((w,i)=>{if(x&&x+wd[i]>920){L.push([]);x=0}L[L.length-1].push(i);x+=wd[i]+sp});const kk=clamp((T0-c.a)/.13),pop=1+(c.w.reduce((a,w)=>a+w[0].length,0)>=11?.10:.38)*Math.pow(1-kk,2)-.0*kk,rot=(CAP.indexOf(c)%2?1:-1)*(.035*(1-kk)+.012);
 g.save();const st=T0>8&&T0<12.399;g.translate(cx,1400);g.rotate(st?0:rot);g.scale(st?.72:pop,st?.72:pop);if(st)g.globalAlpha=.9*prog(T0,c.a,c.a+.35);L.forEach((l,j)=>{let X=-(l.reduce((s,i)=>s+wd[i],0)+sp*(l.length-1))/2;const y=(j-(L.length-1)/2)*142+46;for(const i of l){const on=T0>=c.w[i][1]-.03,act=on&&(i==ws.length-1||T0<c.w[i+1][1]-.03);if(act&&!st){const bw=wd[i]+36;g.fillStyle='#f01428';g.beginPath();g.roundRect(X-18,y-118,bw,136,20);g.fill()}g.lineJoin='round';g.lineWidth=24;g.strokeStyle='rgba(10,0,2,.9)';g.font=`${S0}px Bebas`;g.textAlign='left';if(!act||st)g.strokeText(ws[i],X,y);g.fillStyle=on?'#fff':'#a89a9c';g.fillText(ws[i],X,y);X+=wd[i]+sp}});g.restore()}
 if(o.rew>0){text('ZURÜCK',cx,1010,150,'#fff');g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
 if(o.flash>.01){g.fillStyle=`rgba(255,235,235,${Math.min(.92,o.flash)})`;g.fillRect(0,0,W,H)}}
window.STATE=state;window.frame=(f,sub=1,q=.93)=>{const t=f/30;let o=state(t);if(sub==0){const b=state(Math.min(DUR-1e-4,t+.02)),d=Math.max(o.red&&b.red?Math.abs(o.red.s-b.red.s)/.02:0,o.warp?6:0);sub=d>2.2?4:d>.8?2:1}
for(let i=0;i<sub;i++){const tt=Math.min(DUR-1e-4,t+i/sub/45);const d=state(tt);const same=Math.hypot(o.cam.p[0]-d.cam.p[0],o.cam.p[2]-d.cam.p[2])<2.5&&!!o.road==!!d.road;pose(same?tt:t);comp.render();g.globalAlpha=1/(i+1);g.drawImage(R.domElement,0,0)}g.globalAlpha=1;o=pose(t);cam.updateMatrixWorld();fx(t,o);if(o.old)film(t);hud(t,o);
if([0,16.8,21.2,29.2].some(h=>t-h>=.032&&t-h<.066)){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}return out.toDataURL('image/jpeg',q)};
window.OUT=JSON.stringify(PHYS);
