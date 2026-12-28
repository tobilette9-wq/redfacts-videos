import * as T from 'three';
import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
import{EffectComposer}from'three/examples/jsm/postprocessing/EffectComposer.js';
import{RenderPass}from'three/examples/jsm/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/examples/jsm/postprocessing/OutputPass.js';
import CAP from'./captions.json';
const W=1080,H=1920,DUR=33.6,B=.4,D1=18.4;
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
const cam=new T.PerspectiveCamera(36,W/H,.05,300);
// Himmel: roter Verlauf
const sky=new T.Mesh(new T.SphereGeometry(200,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',uniforms:{k:{value:1},m:{value:0}},fragmentShader:'uniform float k;uniform float m;varying vec3 p;void main(){float h=p.y;vec3 c=m>.5?mix(vec3(.16,.004,.008),vec3(.42,.012,.02),smoothstep(-.2,.9,p.x)):mix(vec3(.30,.008,.014),vec3(.035,.0008,.002),smoothstep(0.,.55,abs(h)));gl_FragColor=vec4(c*k,1.);}'}));S.add(sky);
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
for(const[g,x0,x1,step,len]of[[city,-150,260,4,2],[bahn,-60,170,9,4]]){for(let x=x0;x<x1;x+=step)flat(g,x,0,len,.13,paint);for(const z of[-3.75,3.75])flat(g,(x0+x1)/2,z,x1-x0,.13,paint)}
// Lichttore + Schienen
const GM=[],rails=[],gm=[];function gates(g,x0,x1,step,col){const m=glow('#ff0a1c',2.2);GM.push(m);const dark=new T.MeshStandardMaterial({color:0x120406,roughness:.4,metalness:.6});for(let x=x0;x<x1;x+=step)for(const f of[1,-1]){for(const z of[-6.4,6.4]){const p=new T.Mesh(new T.BoxGeometry(.09,5.6,.09),m);p.position.set(x,2.8*f,z);g.add(p);gm.push(p,...(f>0?[]:[]));const q=new T.Mesh(new T.BoxGeometry(.34,5.8,.2),dark);q.position.set(x+.14,2.9*f,z+Math.sign(z)*.12);if(f>0){g.add(q);gm.push(q)}}const t=new T.Mesh(new T.BoxGeometry(.09,.09,12.9),m);t.position.set(x,5.6*f,0);g.add(t);gm.push(t)}
for(const z of[-6,6])for(const f of[1,-1]){const r=new T.Mesh(new T.BoxGeometry(x1-x0,.05,.05),glow('#ff0a1c',1.4));r.position.set((x0+x1)/2,.55*f,z);rails.push(r);g.add(r)}}
gates(city,-152,262,8,'#ff1626');gates(bahn,-60,168,12,'#ff1626');
// Meter-Markierungen
await Promise.all([['Bebas','node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2',{}],['Inter','node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2',{weight:'700'}]].map(async([n,u,o])=>{const f=await new FontFace(n,`url(${u})`,o).load();document.fonts.add(f)}));
function meter(g,x,txt){flat(g,x,1.8,.09,3.2,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));const t=cv(512,256,(c,w,h)=>{c.font='230px Bebas';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+14)});const m=flat(g,x-.75,4.9,2.2,1.1,new T.MeshBasicMaterial({map:t,transparent:true}));m.rotation.z=-Math.PI/2}
for(const x of[0,5,10,15,20,25])meter(city,x,x+' M');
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


const V5=50/3.6,IMP=.2,RUN=1.4,RD=[13.6,32.4],BR=V5*V5/2/A,TOT=V5+BR;Object.assign(window.PHYS,{V5,BR,TOT});
const strip=(c,z)=>{const m=new T.Mesh(new T.PlaneGeometry(1,.8),glow(c,2));m.rotation.x=-Math.PI/2;m.renderOrder=4;m.position.set(0,.02,z);S.add(m);return m};const r1=strip('#ff2434',3.25),r2=strip('#ffffff',3.25);
// Linienbusse, je 12 m
const buses=[0,12.6].map(x0=>{const g=new T.Group();const M=new T.MeshStandardMaterial({color:0xa89c9e,roughness:.5,metalness:.1}),D=new T.MeshStandardMaterial({color:0x120608,roughness:.15,metalness:.5}),C=new T.MeshStandardMaterial({color:0xc8101f,roughness:.4});const bx=(w,h,d,x,y,z,m)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=true;g.add(q)};bx(12,2.55,2.5,6,1.68,0,M);bx(12.02,.5,2.52,6,.62,0,C);bx(11.2,.95,2.54,6,2.05,0,D);bx(.05,1.3,2.2,12,1.95,0,D);for(let i=0;i<7;i++)bx(.09,.97,2.56,1.2+i*1.6,2.05,0,M);for(const x of[2.6,9.4])for(const z of[-1.12,1.12]){const w=new T.Mesh(new T.CylinderGeometry(.5,.5,.32,28),D);w.rotation.x=Math.PI/2;w.position.set(x,.5,z);g.add(w)}for(const x of[3.4,8.4])bx(1.8,.22,1.4,x,3.05,0,D);g.position.set(x0,0,-2.0);S.add(g);return g});
const rel=(r,p,l,f,z=1.8)=>({p:[r.s+p[0],p[1],z+p[2]],t:[r.s+l[0],l[1],z+l[2]],f});
const hit=(t,t0,a=1)=>t>=t0?a*Math.exp(-(t-t0)*8):0;



const HITS=[IMP,2.72,15.0,16.8,20.0,22.08,24.8,27.9];
const PULSE=t=>{t=((t%DUR)+DUR)%DUR;if((t>7.7&&t<16.8)||t>31)return 0;return Math.exp(-((t/B)%1)*5)};
const LENS=(p=0)=>({p:[p,.82,1.95],t:[-20,.72,1.8],f:58});
function state(t){const o={shake:.008,flash:0,ui:{},bw:0};t=((t%DUR)+DUR)%DUR;if(t>DUR-.0001)t=DUR-.0001;
const q=(a,b)=>prog(t,a,b),R=(x,br=false,v=V5)=>o.red={s:x,v,brake:br},boom=t0=>.3*Math.exp(-(t-t0)*4)+.01;
const run=t0=>{const e=t-t0;R(-(RUN-e)*V5);o.cam=LENS();o.run=e;o.speed=true;o.shake=.012+.03*e;o.hot=1};
if(t<1.0){if(t<IMP){R(-(IMP-t)*V5);o.hot=1;o.run=RUN-(IMP-t);o.speed=true}else{R(-.62-.25*eo((t-IMP)*2));o.crack=t-IMP}o.cam=LENS();o.shake=t<IMP?.05:boom(IMP);o.late=t}
else if(t<2.72){o.crack=t-IMP;R(-.87);o.cam=LENS();o.cam.f=lerp(58,50,q(1,2.72));o.shake=.02*(t<1.3?1:.4);o.pt=1;o.lost=t-1}
else if(t<4.88){const k=q(2.72,4.88);R(-1-k*46);o.cam=k<.5?LENS():rel(o.red,[-7.2,1.7,.4],[6,.8,-.3],64);o.rw=1;o.speed=true;o.shake=.02;o.like=t-2.72}
else if(t<7.8){const r=R(-60+(t-4.88)*6);o.speed=t<5.5;o.shake=.015;o.bw=q(5.5,5.62);
 if(t<5.52)o.cam=rel(r,[lerp(5,3.4,q(4.88,5.52)),.55,1.6],[-1.6,.75,0],62);else if(t<6.2)o.cam=rel(r,[lerp(-1.2,-.4,q(5.52,6.2)),.55,2.7],[-1.2,.6,0],58);else if(t<7.0)o.cam=rel(r,[lerp(3.4,2.5,q(6.2,7)),.8,-.3],[-2,.85,0],56);else o.cam=rel(r,[-6.4,1.6,.2],[6,.8,0],62);
 o.ui=t<5.52?{big:'NOCH MAL!',hot:t-4.88,w:1}:t<6.2?{big:'ROT?',hot:t-5.52,rot:1}:{big:'TIPP!',sub:'AUFS DISPLAY = PAUSE',hot:t-6.2,w:1};if(t>=6.2)o.tap=t-6.2}
else if(t<13.6){o.bw=1;o.dark=1;o.still=1;R(keys(t,[[7.8,-74],[10.4,-60],[11.6,-19.45-2*V5],[13.6,-19.45]]));o.cam=LENS();o.shake=.002;if(t>11&&t<11.75)o.fake=t-11}
else if(t<15.0){run(13.6)}
else if(t<16.8){o.crack=t-15;o.bw=.0;R(-.62-.25*eo((t-15)*2));o.cam=LENS();o.shake=boom(15);if(t<15.5)o.ui={big:'ERWISCHT!',hot:t-15,w:1};else o.table=t-15.5}
else if(t<20.0){const r=R((t-16.8)*V5-60);o.speed=true;o.shake=.02;
 if(t<17.5)o.cam=rel(r,[lerp(4.8,3,q(16.8,17.5)),.55,1.7],[-1.6,.75,0],62);else if(t<18.35)o.cam=rel(r,[-7,1.8,.4],[6,.8,-.4],66);else if(t<19.2)o.cam=rel(r,[lerp(-1.8,.3,q(18.35,19.2)),.5,2.7],[-1.2,.55,0],60);else o.cam=rel(r,[lerp(3.6,2.6,q(19.2,20)),1.2,-1.1],[-2,.8,0],58);
 o.ui=t<17.95?{big:'GEWARNT',sub:'WARST DU HIER',w:1}:{big:(t<18.4?0:q(18.4,19.85)).toFixed(1).replace('.',',')+' S',sub:'SCHRECKSEKUNDE',hot:t>19.85?t-19.85:undefined}}
else if(t<24.8){const tau=t<22.08?keys(t,[[20.0,.0],[21.2,1.0],[22.08,1.0]]):keys(t,[[22.08,1.0],[23.8,1+V5/A]]);const st=car(50,tau);o.red=t<22.08?{s:st.s,v:V5,brake:false}:{...st,brake:true};const r=o.red;o.r1=Math.min(V5,r.s);o.r2=Math.max(0,r.s-V5);o.speed=t<21.2;o.shake=t>22.08&&t<23.7?.022:.01;const k=t<22.08?eo(q(21.0,21.8)):0;
 o.cam=t<22.08?rel(r,[lerp(-8.4,-10,k),lerp(3.2,5.4,k),lerp(2.2,3,k)],[lerp(4,-1,k),0,.5],62):t<22.9?rel(r,[-7.2,1.1,1.1],[1,.7,0],58):rel(r,[lerp(-10,-12.5,q(22.9,24.2)),lerp(4.4,6.4,q(22.9,24.2)),2.8],[0,0,.6],60);
 o.ui=t<22.08?{big:Math.round(r.s)+' M',sub:'OHNE ZU BREMSEN',hot:tau>=1?t-21.2:undefined}:{big:Math.round(r.s)+' M',sub:r.v<.05?'STEHT':'BREMST',hot:r.v<.05?t-23.8:undefined}}
else if(t<27.9){o.red={s:TOT,v:0,brake:true};o.r1=V5;o.r2=BR;o.bus=t-26.1;const k=eo(q(24.8,25.7));o.top=1;o.cam={p:[lerp(16,12.9,k),lerp(6,11,k),lerp(26,41,k)],t:[lerp(16,12.9,k),2.6,0],f:61};o.shake=.004+.15*Math.exp(-(t-24.8)*6);o.lab=t-24.8;o.ui={big:'26 M',hot:t-24.8,sm:1}}
else if(t<29.7){const r=R((t-27.9)*V5-70);o.speed=true;o.shake=.02;const k=q(27.9,29.7);o.cam=k<.5?rel(r,[lerp(5,3.2,k*2),.6,1.8],[-1.6,.75,0],62):rel(r,[lerp(-7.4,-6,k),1.8,-.5],[6,.8,0],66);o.ui={big:'50',sub:'KM/H IN DER STADT',hot:t-27.9,w:1}}
else if(t<32.4){o.bw=q(29.9,31.0);o.dark=q(30.6,31.4);R(keys(t,[[29.7,-60],[30.4,-19.45-2*V5],[32.4,-19.45]]));o.cam=LENS();o.shake=.003;o.ui=t<31.1?{big:'BEREIT?',hot:t-29.7,w:1}:{}}
else run(32.4);
for(const h of HITS)o.flash=Math.max(o.flash,hit(t,h,h==IMP||h==15?.95:h==2.72||h==22.08?.35:.75)*(t-h<.5));if(o.fake!=null)o.flash=Math.max(0,1-o.fake*5)*.95;o.ab=o.still?0:Math.max(...HITS.map(h=>hit(t,h)),PULSE(t)*.14,o.run!=null?.05+.12*o.run/RUN:0);return o}
function pose(t){const o=state(t),p=o.run!=null?Math.exp(-((o.run/.2)%1)*3):PULSE(t),D=lerp(1,.36,o.dark||0);
{const w=new T.Color('#ff0a1c').lerp(new T.Color('#ffffff'),o.bw>0?Math.max(p*.55,o.bw*.5):p*.55).multiplyScalar((1.5+3.2*p)*D);GM.forEach(m=>m.color.copy(w));sky.material.uniforms.k.value=(1+1.3*p)*D*(o.run!=null?1.9:1);S.fog.color.setRGB(.042,.0006,.0018).multiplyScalar((1+p)*D);S.environmentIntensity=.85*lerp(1,.35,o.dark||0);key.intensity=2.6*lerp(1,.3,o.dark||0)}
bahn.visible=false;S.fog.near=o.top?100:14;S.fog.far=o.top?400:o.still?110:78;
red.set(o.red||{},!!o.red);red.g.position.z=1.8;wht.set({},false);setBall(9,false);
r1.visible=o.r1>.05;if(r1.visible){r1.scale.x=o.r1;r1.position.x=o.r1/2}r2.visible=o.r2>.05;if(r2.visible){r2.scale.x=o.r2;r2.position.x=V5+o.r2/2}
buses.forEach((b,i)=>{const e=o.bus==null?-1:o.bus-i*.35;b.visible=e>0;if(e>0)b.position.y=9*Math.pow(1-clamp(e/.28),2)});
cam.up.set(0,1,0);
const c=o.cam,n=(a,b)=>(Math.sin(t*a)+Math.sin(t*b*1.7+1))*o.shake;cam.position.set(c.p[0]+n(71,53),Math.max(.25,c.p[1]+n(63,81)),c.p[2]+n(57,91));cam.fov=c.f;cam.updateProjectionMatrix();cam.lookAt(c.t[0]+n(41,67)*.4,c.t[1],c.t[2]);
// Motiv etwas tiefer setzen (oben ist die Zahl)
cam.setViewOffset(W,H,0,0,W,H);
for(const q of gm)q.visible=(!o.nog||q.position.x>17)&&!(o.side&&q.position.z>5&&false);for(const q of rails)q.visible=!(Math.abs(cam.position.z)>5.2&&Math.sign(q.position.z)==Math.sign(cam.position.z));sky.position.copy(cam.position);const fx=o.red?o.red.s:o.wht?o.wht.s:0;{key.target.position.set(fx-1,0,0);key.position.set(fx-4,14,-5)}if(o.top){for(const q of gm)q.visible=false;key.position.set(6,24,8);key.target.position.set(12,0,0)}Object.assign(key.shadow.camera,o.top?{left:-20,right:20,top:20,bottom:-20}:{left:-9,right:9,top:9,bottom:-9});key.shadow.camera.updateProjectionMatrix();return o}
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


// Displaysprung
const CX=560,CY2=930,NR=17,CRK=Array.from({length:NR},(_,i)=>{const a0=(i+(rnd()-.5)*.6)/NR*6.283;let a=a0,d=0;const L=[[CX,CY2]];for(let j=0;j<11;j++){d+=36+j*24+rnd()*60;a+=(rnd()-.5)*.13;L.push([CX+Math.cos(a)*d,CY2+Math.sin(a)*d])}return L}),CD=CRK.map((_,i)=>[(rnd()-.5)*44,(rnd()-.5)*44]);
function crack(e){const k=eo(e/.07),n=Math.max(2,Math.round(11*k));tg.globalCompositeOperation='copy';tg.drawImage(out,0,0);
 for(let i=0;i<NR;i++){const A0=CRK[i],B0=CRK[(i+1)%NR];g.save();g.beginPath();A0.forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));for(let j=B0.length-1;j>0;j--)g.lineTo(...B0[j]);g.closePath();g.clip();g.drawImage(tmp,CD[i][0]*k,CD[i][1]*k);g.fillStyle=i%3?`rgba(0,0,0,${.05+.12*(i%2)})`:'rgba(255,235,235,.10)';g.fillRect(0,0,W,H);g.restore()}
 g.save();g.lineJoin='round';for(const[c,w,dx]of[['rgba(0,0,0,.7)',9,4],['rgba(255,255,255,.95)',4,0]]){g.strokeStyle=c;for(const L of CRK){g.lineWidth=w;g.beginPath();for(let j=0;j<=Math.min(n,11);j++)j?g.lineTo(L[j][0]+dx,L[j][1]+dx):g.moveTo(L[0][0]+dx,L[0][1]+dx);g.stroke()}g.lineWidth=w*.7;for(let j=1;j<=Math.min(n,8);j+=1){g.beginPath();CRK.forEach((L,i)=>{const M=CRK[(i+1)%NR];if((i*7+j*5)%4){g.moveTo(L[j][0]+dx,L[j][1]+dx);g.lineTo(M[Math.min(11,j+((i+j)%3==0?1:0))][0]+dx,M[Math.min(11,j+((i+j)%3==0?1:0))][1]+dx)}});g.stroke()}}
 const q=g.createRadialGradient(CX,CY2,0,CX,CY2,190);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.35,'rgba(255,240,240,.35)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,W,H);g.restore()}
const big=(s,x,y,sz,c)=>{g.save();g.font=`${sz}px Bebas`;g.textAlign='center';g.lineJoin='round';g.lineWidth=sz*.085;g.strokeStyle='rgba(10,0,2,.92)';g.shadowColor='rgba(255,10,30,.9)';g.shadowBlur=50;g.strokeText(s,x,y);g.shadowBlur=0;g.fillStyle=c;g.fillText(s,x,y);g.restore()};
const heart=(x,y,s,f)=>{g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(0,88);g.bezierCurveTo(-150,-10,-105,-112,-45,-100);g.bezierCurveTo(-18,-95,-5,-74,0,-58);g.bezierCurveTo(5,-74,18,-95,45,-100);g.bezierCurveTo(105,-112,150,-10,0,88);g.closePath();g.shadowColor=RED;g.shadowBlur=60;if(f){g.fillStyle=RED;g.fill()}g.shadowBlur=0;g.lineWidth=11;g.lineJoin='round';g.strokeStyle='#fff';g.stroke();g.restore()};
function like(e){const inn=1-Math.pow(1-clamp(e/.18),3),f=e>1.62,h=f?1+.5*Math.exp(-(e-1.62)*7):1,fo=e>.92,b=fo?1+.22*Math.exp(-(e-.92)*7):1;const x=W/2;
 heart(x,560,1.9*inn*h,f);if(f)for(let i=0;i<9;i++){const k=clamp((e-1.62)/.5),a=i/9*6.283;g.globalAlpha=1-k;heart(x+Math.cos(a)*(170+230*k),560+Math.sin(a)*(170+230*k),.34,true);g.globalAlpha=1}
 g.save();g.translate(x,960);g.scale(inn*b,inn*b);g.shadowColor=RED;g.shadowBlur=fo?20:70;g.fillStyle=fo?'#fff':RED;g.beginPath();g.roundRect(-300,-88,600,176,88);g.fill();g.shadowBlur=0;text(fo?'GEFOLGT':'+ FOLGEN',fo?-36:0,44,128,fo?'#14060a':'#fff');if(fo){g.strokeStyle=RED;g.lineWidth=18;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(168,2);g.lineTo(194,30);g.lineTo(242,-32);g.stroke()}g.restore()}
const RATE=e=>e<.1?'GERATEN?':e<.3?'BLITZSCHNELL':e<.5?'STARK':e<.8?'GEHT SO':'ZU LANGSAM';
function hudrun(o){const e=o.run,s=(Math.floor(e*30+1e-6)/30);g.save();g.lineWidth=40;g.strokeStyle='#fff';g.globalAlpha=.35+.65*Math.exp(-((e/.2)%1)*3);g.strokeRect(20,20,W-40,H-40);g.globalAlpha=1;g.restore();
 text('DEINE REAKTION',W/2,170,84,'#fff');big(s.toFixed(2).replace('.',',')+' S',W/2,500,370,'#fff');pill(RATE(s),W/2,590,92,'#fff',RED);
 text('SO WEIT BIST DU GEFAHREN',W/2,1385,74,'#fff');big((s*V5).toFixed(1).replace('.',',')+' M',W/2,1625,270,'#fff')}
function table(e){const R3=[['0,3 S','4 M'],['0,5 S','7 M'],['1,0 S','14 M']];g.fillStyle='rgba(10,0,2,.55)';g.fillRect(0,0,W,H);big('DEINE ZAHL?',W/2,420,230,'#fff');R3.forEach((r,i)=>{const k=eo((e-.12-i*.13)/.16);if(k<=0)return;g.save();g.translate((1-k)*-700,0);const y=590+i*200;g.fillStyle=i==2?RED:'rgba(255,255,255,.95)';g.beginPath();g.roundRect(120,y-80,840,164,34);g.fill();const c=i==2?'#fff':'#14060a';text(r[0],180,y+46,130,c,'Bebas','left');text('= '+r[1],900,y+46,130,c,'Bebas','right');g.restore()})}
function hud(T0,o){const t=T0;const u=o.ui,cx=W/2;const by=520,size=u.big?Math.min(430,900/(u.big.length*.42)):430;if(o.run==null||o.late!=null)g.drawImage(vig,0,0);if(o.crack!=null)crack(o.crack);if(o.lost!=null){}if(o.like!=null)like(o.like);if(o.run!=null&&o.late==null)hudrun(o);if(o.table!=null)table(o.table);if(o.fake!=null){const k=o.fake;big('NOCH',W/2,640,430,'#fff');big('NICHT!',W/2,1010,430,'#fff')}if(o.tap!=null){for(let i=0;i<3;i++){const k=((o.tap/.8+i/3)%1);g.strokeStyle=`rgba(255,255,255,${(1-k)*.9})`;g.lineWidth=16*(1-k)+3;g.beginPath();g.arc(W/2,960,50+k*250,0,7);g.stroke()}g.fillStyle='#fff';g.beginPath();g.arc(W/2,960,46+10*Math.sin(o.tap*16),0,7);g.fill()}if(o.lab!=null){for(const[x,s,c,f,t0]of[[V5/2,'14 M SCHRECK',RED,'#fff',.05],[V5+BR/2,'12 M BREMSEN','#fff','#14060a',.3]]){const k=eo((o.lab-t0)/.15);if(k>0){const p=P([x,0,5.4]);g.globalAlpha=k;pill(s,p[0],p[1]+50,66,c,f);g.globalAlpha=1}}}if(o.late!=null){const e=t,sc=t<IMP?1:1+.12*Math.exp(-(t-IMP)*9);g.save();g.translate(W/2,900);g.scale(sc,sc);big('ZU',0,-370,560,'#fff');big('SPÄT!',0,780,540,'#fff');g.restore()}
 // große Zahl
 if(u.big==null){}else{let sc=1;if(u.cnt)sc=1+.45*Math.pow(1-u.cs,6);else if(u.hot!=null)sc=1+(u.big.length>3?.14:.7)*Math.exp(-u.hot*7);else if(u.pulse)sc=1+.05*Math.exp(-((t/B)%1)*5);
 if(u.soft!=null)g.globalAlpha=u.soft;g.save();g.translate(cx,by-size*.34);g.scale(sc,sc);g.shadowColor=u.hot!=null||u.cnt?'rgba(255,20,40,.95)':'rgba(0,0,0,.6)';g.shadowBlur=u.hot!=null||u.cnt?60:30;text(u.big,0,size*.34,size,u.hot!=null&&!u.w?RED:'#fff');g.restore()}
 if(u.sub)text(u.sub,cx,by+80,78,'#fff');g.globalAlpha=1;
 if(u.q&&!u.cnt)text(0?'':'AUS WELCHEM STOCK?',cx,150,!o.hook?84:80,'#fff');
 if(u.cnt){g.lineWidth=14;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.arc(cx,by-size*.34,190,0,7);g.stroke();g.strokeStyle=RED;g.beginPath();g.arc(cx,by-size*.34,190,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u.cs));g.stroke()}
 if(u.title)text('AUTOBAHN',cx,150,100,'#fff');
 if(u.react!=null){const w=560,x=cx-w/2,y=by+108;g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.roundRect(x,y,w,20,10);g.fill();if(u.react>.02){g.fillStyle=RED;g.beginPath();g.roundRect(x,y,w*u.react,20,10);g.fill()}text('SCHRECKSEKUNDE',cx,y+78,52,'#fff')}
 if(u.slow)pill('ZEITLUPE',cx,by+132,58,'#fff','#14060a');if(u.pill)pill(u.pill,cx,by+140,70,'#fff','#14060a');if(u.first!=null){g.globalAlpha=eo(u.first/.15);pill('ERSTES AUTO: 1886',cx,900,104,RED,'#fff');g.globalAlpha=1}if(u.brake)pill('BREMST',cx,by+132,58,RED,'#fff');if(u.stop)pill('STEHT',cx,by+132,58,'#fff','#14060a');
 // Untertitel
 const c=CAP.find(c=>T0>=c.a&&T0<c.b);if(c&&o.late==null&&o.run==null){const S0=138;g.font=`${S0}px Bebas`;const ws=c.w.map(w=>w[0].toUpperCase()),sp=32,wd=ws.map(w=>g.measureText(w).width);let L=[[]],x=0;ws.forEach((w,i)=>{if(x&&x+wd[i]>920){L.push([]);x=0}L[L.length-1].push(i);x+=wd[i]+sp});const kk=clamp((T0-c.a)/.13),pop=1+(c.w.reduce((a,w)=>a+w[0].length,0)>=11?.10:.38)*Math.pow(1-kk,2)-.0*kk,rot=(CAP.indexOf(c)%2?1:-1)*(.035*(1-kk)+.012);
 g.save();const st=T0>7.8&&T0<13.59;g.translate(cx,1400);g.rotate(st?0:rot);g.scale(st?.72:pop,st?.72:pop);if(st)g.globalAlpha=.9*prog(T0,c.a,c.a+.35);L.forEach((l,j)=>{let X=-(l.reduce((s,i)=>s+wd[i],0)+sp*(l.length-1))/2;const y=(j-(L.length-1)/2)*142+46;for(const i of l){const on=T0>=c.w[i][1]-.03,act=on&&(i==ws.length-1||T0<c.w[i+1][1]-.03);if(act&&!st){const bw=wd[i]+36;g.fillStyle='#f01428';g.beginPath();g.roundRect(X-18,y-118,bw,136,20);g.fill()}g.lineJoin='round';g.lineWidth=24;g.strokeStyle='rgba(10,0,2,.9)';g.font=`${S0}px Bebas`;g.textAlign='left';if(!act||st)g.strokeText(ws[i],X,y);g.fillStyle=on?'#fff':'#a89a9c';g.fillText(ws[i],X,y);X+=wd[i]+sp}});g.restore()}
 if(o.rew>0){text('ZURÜCK',cx,1010,150,'#fff');g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
 if(o.flash>.01){g.fillStyle=`rgba(255,235,235,${Math.min(.92,o.flash)})`;g.fillRect(0,0,W,H)}}
window.STATE=state;window.frame=(f,sub=1,q=.93)=>{const t=f/30;let o=state(t);if(sub==0){const b=state(Math.min(DUR-1e-4,t+.02)),d=o.red&&b.red?Math.abs(o.red.s-b.red.s)/.02:0;sub=d>8?4:d>.8?2:1}
for(let i=0;i<sub;i++){const tt=Math.min(DUR-1e-4,t+i/sub/45);const d=state(tt);const same=Math.hypot(o.cam.p[0]-d.cam.p[0],o.cam.p[2]-d.cam.p[2])<2.5&&(o.run==null)==(d.run==null)&&(o.crack==null)==(d.crack==null);pose(same?tt:t);comp.render();g.globalAlpha=1/(i+1);g.drawImage(R.domElement,0,0)}g.globalAlpha=1;o=pose(t);cam.updateMatrixWorld();fx(t,o);
if(o.bw>0){g.globalCompositeOperation='saturation';g.globalAlpha=o.bw;g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
if(o.run!=null){g.globalCompositeOperation='screen';g.fillStyle=`rgba(255,0,20,${.30+.35*Math.exp(-o.run*9)})`;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
if(o.rw){g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
if(o.red&&(o.dark||o.run!=null)&&-o.red.s>1.5){const d=-o.red.s,r=Math.min(420,1500/d+26);g.globalCompositeOperation='lighter';for(const z of[-.55,.55]){const p=P([o.red.s,.62,1.8+z]),a=o.run!=null?.55*clamp((d-3)/8):.95*(o.dark||0);const q=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.14,`rgba(255,244,240,${a*.6})`);q.addColorStop(1,'rgba(255,235,235,0)');g.fillStyle=q;g.fillRect(p[0]-r,p[1]-r,2*r,2*r)}g.globalCompositeOperation='source-over'}
hud(t,o);if([IMP,15,20,24.8].some(h=>t-h>=.032&&t-h<.066)){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}return out.toDataURL('image/jpeg',q)};
window.OUT=JSON.stringify(PHYS);
