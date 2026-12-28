import * as T from 'three';
import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
import{EffectComposer}from'three/examples/jsm/postprocessing/EffectComposer.js';
import{RenderPass}from'three/examples/jsm/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/examples/jsm/postprocessing/OutputPass.js';
import CAP from'./captions.json';
const W=1080,H=1920,DUR=33.2,B=.4,D1=18.4;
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
const sun=new T.DirectionalLight(0xffeeee,2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sun.shadow.radius=5;S.add(sun,sun.target);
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
for(const x of[0,50,100])meter(city,x,x+' M');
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

const pR=pane(),V0=100/3.6,WL=V0*5,ST=car(100,99).s;window.PHYS.WL=WL;window.PHYS.ST=ST;
const queue=[[WL+10.6,1.8,true],[WL+8.6,-1.8,false],[WL+17.4,1.8,false],[WL+15.6,-1.8,true]].map(([x,z,w])=>{const q=rig(w,z);q.g.remove(q.bl);q.x=x;return q});
const rul=new T.Mesh(new T.PlaneGeometry(1,.7),glow('#ff2434',2.2));rul.rotation.x=-Math.PI/2;rul.renderOrder=4;rul.position.set(0,.02,3.2);S.add(rul);
const rel=(r,p,l,f,z=1.8)=>({p:[r.s+p[0],p[1],z+p[2]],t:[r.s+l[0],l[1],z+l[2]],f});
const hit=(t,t0,a=1)=>t>=t0?a*Math.exp(-(t-t0)*8):0;


const HITS=[0,12.8,15.25,16.15,18.4,20.2,28.0];
const PULSE=t=>{t=((t%DUR)+DUR)%DUR;if((t>5.2&&t<12.8)||(t>17.2&&t<18.4))return 0;return Math.exp(-((t/B)%1)*5)*(t<5.2||t>=18.4?1:.7)};
const EPS=.35;
function state(t){const o={shake:.008,flash:0,ui:{},lid:0};t=((t%DUR)+DUR)%DUR;if(t>DUR-.0001)t=DUR-.0001;
const q=(a,b)=>prog(t,a,b),R=(x,brake=false,v=V0)=>o.red={s:x,v,brake},boom=t0=>.26*Math.exp(-(t-t0)*4)+.012;
const wl=(p,l,f)=>({p:[WL+p[0],p[1],1.8+p[2]],t:[WL+l[0],l[1],1.8+l[2]],f});
if(t<1.4){const r=R(WL+V0*keys(t,[[0,.004],[.3,.035],[1.4,.15]]));const k=q(0,1.4);o.shake=boom(0);o.cam=t<.8?wl([lerp(4.6,6.4,eo(k*1.7)),lerp(.7,1.1,k),lerp(1.6,2.4,k)],[-1+k*2,.9,0],lerp(66,56,k)):wl([lerp(1.6,3.4,k),1.0,lerp(6.4,5.8,k)],[lerp(0,2,k),.9,0],60)}
else if(t<5.4){const r=R(-(5.4-t)*V0);o.speed=true;o.shake=.022;
 if(t<2.35){const k=q(1.4,2.35);o.cam=rel(r,[lerp(4.8,2.8,k),.5,lerp(2.2,1.3,k)],[-1.6,.75,0],62)}
 else if(t<3.38){const k=q(2.35,3.38);o.cam=rel(r,[lerp(-7.4,-6.2,k),1.7,.4],[6,.9,-.6],66);o.ph={x:W/2,y:lerp(1700,1020,eo(q(2.35,2.6))),s:.66,msg:1,buzz:(t<2.8||(t>2.95&&t<3.3))?1:0}}
 else if(t<4.0){const k=q(3.38,4);o.cam=rel(r,[lerp(-1.6,.6,k),.5,2.6],[lerp(-1.5,-.8,k),.55,0],62)}
 else if(t<4.65){const k=q(4,4.65);o.cam=rel(r,[lerp(.6,-1.2,k),1.5,lerp(3.4,2.6,k)],[-2.2,.9,0],52)}
 else{const k=q(4.65,5.4);o.cam=rel(r,[lerp(-6.6,-4.9,k),1.9,0],[8,.9,-.3],70);o.lid=t<5.0?.45*Math.sin(Math.PI*q(4.7,5.0)):Math.pow(q(5.12,5.36),2)}
 o.ui={big:'100',sub:'KM/H'}}
else if(t<12.8){o.black=true;R(clamp((t-7.8)*V0,0,WL));o.clk=clamp(t-7.8,0,5);o.shake=0;o.cam=rel(o.red,[-6,1.7,0],[6,.9,0],60);
 o.dark=true;o.ph={x:W/2,y:930,s:.80,msg:1,dim:q(6.2,7.6),type:clamp((t-7.8)/4.55),sent:t>12.45}}
else if(t<18.4){R(WL-EPS,false,V0);o.still=1;o.lid=1-eo(q(12.8,13.05));
 if(t<13.6){const k=eo(q(12.8,13.6));o.cam=wl([lerp(-9.5,-7.2,k),lerp(2.6,2.1,k),-1.7],[5,.8,.1],62);o.shake=.12*Math.exp(-(t-12.8)*6);o.ui={}}
 else if(t<15.25){const k=sm(q(13.6,15.25)),a=lerp(1.25,.35,k);o.cam=wl([Math.cos(a)*6.4-.8,lerp(.7,1.5,k),Math.sin(a)*6.4],[-1.1,.8,0],54)}
 else if(t<16.15)o.cam=wl([lerp(-1.0,-1.3,q(15.25,16.15)),.55,3.0],[-1.0,.6,0],52);
 else if(t<16.75)o.cam=wl([lerp(4.6,3.9,q(16.15,16.75)),2.9,-2.4],[-1.8,.6,0],54);
 else if(t<17.2)o.cam=wl([lerp(2.7,2.3,q(16.75,17.2)),.6,.5],[-1.6,.8,0],58);
 else{const n=Math.min(2,Math.floor((t-17.2)/B+1e-6)),k=(t-17.2)/B-n;o.cam=[wl([4.6-k*.5,1.0,2.6],[-1.2,.8,0],52),wl([-.4,.5,4.0-k*.5],[-1.0,.6,0],50),wl([2.5-k*.4,.7,-.2],[-1.6,.8,0],62)][n];o.ui={big:3-n+'',cnt:true,cs:((t-17.2)/B+1e-6)%1}}
 if(t>=13.6&&t<17.2)o.ui=t<15.25?{big:'?? M',sub:'IN 5 SEKUNDEN',pulse:true}:t<16.15?{big:'50 M?',hot:t-15.25,w:1}:t<16.75?{big:'100 M?',hot:t-16.15,w:1}:{big:'?? M',sub:'IN 5 SEKUNDEN',pulse:true}}
else if(t<20.2){const k=q(18.4,19.55),e=k<.5?2*k*k:1-2*(1-k)*(1-k);const x=WL*lerp(.0,1,e);const r=R(x-(k>=1?EPS:0)*0-.0001);o.speed=k<1&&k>.05;o.shake=k<1?.02:.16*Math.exp(-(t-19.55)*5)+.008;const z=eo(q(19.5,20.1));o.cam=rel(r,[lerp(-9,-10.5,z),lerp(3.6,5.6,z),lerp(1.8,2.6,z)],[lerp(4,1,z),0,.4],64);o.rul=x;o.ui={big:Math.round(139*e)+' M',sub:'BLIND GEFAHREN',hot:k>=1?t-19.55:undefined}}
else if(t<22.05){R(WL-EPS);o.cam=rel(o.red,[4,1,2],[0,.8,0],50);o.shake=0;o.pitch=q(20.2,22.05);o.noren=true;o.ui={big:'139 M',sub:'BLIND GEFAHREN'}}
else if(t<23.2){const r=R(-60+(t-22.05)*V0);o.speed=true;o.shake=.03;const k=q(22.05,23.2);o.cam=k<.5?rel(r,[lerp(4.4,3.2,k*2),.7,1.5],[-1.6,.8,0],62):rel(r,[-6.8,1.8,-.4],[6,.9,0],68);o.lid=[22.05,22.45,22.85].reduce((a,h)=>Math.max(a,t>=h?1-eo((t-h)/.3):0),0)*.97;o.ui={big:'100',sub:'KM/H'}}
else if(t<24.9){R(WL-60);const k=q(23.2,24.9);o.cam=wl([lerp(-9,1.2,eo(k)),lerp(1.1,1.5,k),lerp(-3,-1.8,k)],[10,.9,-1.8],lerp(60,46,k));o.shake=.012;o.ui={big:'STAU',sub:'NACH 139 M',hot:t-23.2}}
else if(t<27.15){const tau=keys(t,[[24.9,.1],[25.9,1.0],[26.65,4.5]]),st=car(100,tau);o.wht=st;const w=st;o.speed=t<26.3;o.shake=t<26.6?.018:.005;o.far=t>25.9?130:0;
 if(t<25.9){const k=q(24.9,25.9);o.cam=rel(w,[lerp(4.6,3.2,k),.7,lerp(1.9,2.6,k)],[-1.6,.8,0],60)}else if(t<26.5)o.cam=rel(w,[-7.4,1.0,1.3],[1,.7,-.1],60);else{const k=q(26.5,27.15);o.cam=rel(w,[lerp(-8.5,-9.3,k),2.6,2.4],[7,.5,-.4],52)}
 o.ui={big:Math.round(st.v*3.6)+'',sub:'KM/H',brake:st.brake&&st.v>.05,stop:st.brake&&st.v<=.05,room:t>26.62?t-26.62:undefined}}
else if(t<29.55){const r=R(t<28?WL-(28-t)*V0:WL+V0*keys(t,[[28,.004],[28.12,.03],[29.55,.19]]));o.speed=t<28;o.shake=t<28?.028:boom(28);const k=q(28,29.55);
 o.cam=t<27.6?rel(r,[lerp(-7.6,-6.2,q(27.15,27.6)),1.8,.3],[6,.8,-.3],68):t<28?wl([4.4,.8,1.7],[-3,.8,0],64):t<28.7?wl([lerp(4.2,5.4,k*2),lerp(1.3,1.8,k),lerp(2.8,3.4,k)],[lerp(-.5,1,k),.9,0],62):wl([lerp(.4,3.0,k),1.0,lerp(7,6,k)],[lerp(.2,2.6,k),.8,0],56);
 o.ui={big:'100',sub:'NICHT GEBREMST',hot:t>=28?t-28:undefined}}
else if(t<31.15){o.black=true;R(0);o.cam=rel(o.red,[-6,1.7,0],[6,.9,0],60);o.shake=0;const k=q(29.55,31.15);o.ph={x:W/2+(t<29.8?Math.sin(t*190)*14*(1-q(29.55,29.8)):0),y:880,s:lerp(.96,1.04,k),rot:lerp(-.05,-.02,k),msg:1,dim:1,type:1,sent:true,crack:true,more:t>30.2?(t>30.7?2:1):0};o.end=true}
else{const r=R(WL-(DUR-t)*V0);o.speed=true;o.shake=.024;const k=q(31.15,32.5);
 o.cam=t<31.85?rel(r,[lerp(-.6,-3.6,q(31.15,31.85)),.6,2.6],[lerp(-1.2,-3,q(31.15,31.85)),.6,0],62):t<32.5?rel(r,[-7,1.8,.3],[6,.9,-.4],66):wl([4.6,.7,1.6],[-3,.9,0],66);
 if(t<32.3)o.ph={x:W/2+eo(q(31.95,32.25))*1500,y:1020,s:.66,rot:eo(q(31.95,32.25))*1.1,msg:1,type:0,hide:t<31.85};if(o.ph&&o.ph.hide)o.ph=null;o.ui={big:'100',sub:'KM/H'}}
for(const h of HITS)o.flash=Math.max(o.flash,hit(t,h,[15.25,16.15].includes(h)?.3:h==20.2?.5:.85)*(t-h<.5));o.ab=o.black?0:Math.max(...HITS.map(h=>hit(t,h)),PULSE(t)*.14);return o}
function pose(t){const o=state(t),p=PULSE(t);
{const w=new T.Color('#ff0a1c').lerp(new T.Color('#ffffff'),p*.55).multiplyScalar(1.5+3.2*p);GM.forEach(m=>m.color.copy(w));sky.material.uniforms.k.value=1+1.3*p;S.fog.color.setRGB(.042,.0006,.0018).multiplyScalar(1+p)}
bahn.visible=false;S.fog.near=14;S.fog.far=o.far||75;
for(const[q,st]of[[red,o.red],[wht,o.wht]]){q.set(st||{},!!st);q.g.position.z=1.8}
for(const q of queue)q.set({s:q.x,v:0,brake:true},Math.abs(o.cam.p[0]-q.x)<130);
setBall(9,false);{const n=o.red?o.red.s:o.wht.s;pR.set(WL,1.8,o.red?Math.max(0,(n-WL)/V0):0,V0)}
rul.visible=o.rul>.1;if(rul.visible){rul.scale.x=o.rul;rul.position.x=o.rul/2}
const c=o.cam,n=(a,b)=>(Math.sin(t*a)+Math.sin(t*b*1.7+1))*o.shake;cam.position.set(c.p[0]+n(71,53),Math.max(.25,c.p[1]+n(63,81)),c.p[2]+n(57,91));cam.fov=c.f;cam.updateProjectionMatrix();cam.lookAt(c.t[0]+n(41,67)*.4,c.t[1],c.t[2]);
// Motiv etwas tiefer setzen (oben ist die Zahl)
cam.setViewOffset(W,H,0,0,W,H);
for(const q of gm)q.visible=(!o.nog||q.position.x>17)&&!(o.side&&q.position.z>5&&false);for(const q of rails)q.visible=!(Math.abs(cam.position.z)>5.2&&Math.sign(q.position.z)==Math.sign(cam.position.z));sky.position.copy(cam.position);const fx=o.red?o.red.s:o.wht?o.wht.s:0;{sun.target.position.set(fx-1,0,0);sun.position.set(fx-4,14,-5)}return o}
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

function lids(k){if(k<=.003)return;const y=H*.5*k*1.18,c=260*(1-k)+40;g.fillStyle='#000';for(const f of[0,1]){g.save();if(f){g.translate(0,H);g.scale(1,-1)}g.shadowColor='#000';g.shadowBlur=70;g.beginPath();g.moveTo(-90,-90);g.lineTo(W+90,-90);g.lineTo(W+90,y-c*.6);g.quadraticCurveTo(W/2,y+c,-90,y-c*.6);g.closePath();g.fill();g.restore()}}
const CR=(()=>{const a=[];const cx=150,cy=-260;for(let i=0;i<15;i++){let an=i/15*6.283+rnd()*.3,x=cx,y=cy;const L=[[x,y]];for(let j=0;j<7;j++){const d=60+rnd()*110;an+=(rnd()-.5)*.55;x+=Math.cos(an)*d;y+=Math.sin(an)*d;L.push([x,y])}a.push(L)}return a})();
function phone(t,p){const d=p.dim==null?1:p.dim;if(d<=0)return;const PWD=600,PHD=1080;g.save();g.globalAlpha=d;const bz=p.buzz?Math.sin(t*170)*13:0;g.translate(p.x+bz,p.y);g.rotate((p.rot||0)+(p.buzz?Math.sin(t*140)*.022:0));g.scale(p.s,p.s);
 g.shadowColor='rgba(255,215,215,.55)';g.shadowBlur=p.dim!=null?120:70;g.fillStyle='#0a0406';g.beginPath();g.roundRect(-PWD/2,-PHD/2,PWD,PHD,78);g.fill();g.shadowBlur=0;g.lineWidth=7;g.strokeStyle='#d9cfd0';g.stroke();
 g.save();g.beginPath();g.roundRect(-PWD/2+16,-PHD/2+16,PWD-32,PHD-32,64);g.clip();let q=g.createLinearGradient(0,-PHD/2,0,PHD/2);q.addColorStop(0,'#2a0a10');q.addColorStop(1,'#14060a');g.fillStyle=q;g.fillRect(-PWD/2,-PHD/2,PWD,PHD);
 g.fillStyle='#3a1018';g.fillRect(-PWD/2,-PHD/2,PWD,190);g.fillStyle='#000';g.beginPath();g.roundRect(-85,-PHD/2+34,170,34,17);g.fill();g.fillStyle=RED;g.beginPath();g.arc(-205,-PHD/2+130,38,0,7);g.fill();text('L',-205,-PHD/2+150,54,'#fff');text('LISA',-150,-PHD/2+152,66,'#fff','Bebas','left');
 const bub=(s,y,me,a=1)=>{g.font='700 44px Inter';const w=g.measureText(s).width+64;const x=me?PWD/2-46-w:-PWD/2+46;g.globalAlpha=d*a;g.fillStyle=me?RED:'#ffffff';g.beginPath();g.roundRect(x,y,w,92,34);g.fill();text(s,x+32,y+62,44,me?'#fff':'#14060a','Inter','left')};
 bub('Wo bist du?',-300,false);
 const M='Bin gleich da';if(p.sent){bub(M,-170,true);text(p.crack?'Zugestellt':'Gesendet',PWD/2-56,-44,28,'rgba(255,255,255,.7)','Inter','right')}
 if(p.more>=1)bub('Hallo?',0,false);if(p.more>=2)bub('Alles okay??',120,false);
 g.fillStyle='#fff';g.beginPath();g.roundRect(-PWD/2+40,250,PWD-80,100,46);g.fill();const n=p.sent?0:Math.floor((p.type||0)*M.length+1e-6),ty=M.slice(0,n);text(ty,-PWD/2+76,316,44,'#14060a','Inter','left');g.font='700 44px Inter';if((t*2.5)%1<.6){g.fillStyle=RED;g.fillRect(-PWD/2+80+g.measureText(ty).width,276,5,50)}
 for(let j=0;j<2;j++)for(let i=0;i<9;i++){const on=!p.sent&&n>0&&(n*7)%18==j*9+i;g.fillStyle=on?'#fff':'rgba(255,255,255,.16)';g.beginPath();g.roundRect(-PWD/2+38+i*59,385+j*76,50,64,12);g.fill()}
 if(p.crack){g.globalAlpha=d;g.lineJoin='round';for(const L of CR){g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3.2;g.beginPath();L.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.stroke()}g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2.4;for(let j=1;j<6;j++){g.beginPath();CR.forEach((L,i)=>i?g.lineTo(...L[j]):g.moveTo(...L[j]));g.closePath();g.stroke()}}
 g.restore();g.restore();g.globalAlpha=1}
function dark(t,o){g.fillStyle='#000';g.fillRect(0,0,W,H);if(o.end){const q=g.createRadialGradient(W/2,900,100,W/2,900,1150);q.addColorStop(0,'#7a0a16');q.addColorStop(1,'#080001');g.fillStyle=q;g.fillRect(0,0,W,H);return}
 // Bremslichter im Augenwinkel, wachsen mit 1/Abstand
 const c=o.clk;if(c>1.6){const D=Math.max(5.5,(5-c)*V0+6),k=clamp((c-1.6)/2.2),r=Math.min(760,3000/D),dx=Math.min(430,2300/D+30);g.globalCompositeOperation='lighter';for(const f of[-1,1]){const x=W/2+f*dx,y=300;const q=g.createRadialGradient(x,y,0,x,y,r+70);q.addColorStop(0,`rgba(255,70,70,${.95*k})`);q.addColorStop(.18,`rgba(255,12,26,${.7*k})`);q.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}g.globalCompositeOperation='source-over'}}
function pitch(t,o){const p=PULSE(t),tt=t-20.2;let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#1c0004');q.addColorStop(1,p>.3?'#7a0a16':'#5c0712');g.fillStyle=q;g.fillRect(0,0,W,H);const z=1.08-.08*eo(tt*2)+.018*p;g.save();g.translate(W/2,950);g.scale(z,z);g.translate(-W/2,-950);
 const m=5.35,y1=1270,h=105*m,w=68*m,x0=165,y0=y1-h;for(let i=0;i<10;i++){g.fillStyle=i%2?'#1d0509':'#2b080e';g.fillRect(x0,y0+i*h/10,w,h/10+1)}g.strokeStyle='#fff';g.lineWidth=5;g.shadowColor='rgba(255,80,90,.9)';g.shadowBlur=16;g.strokeRect(x0,y0,w,h);g.beginPath();g.moveTo(x0,y0+h/2);g.lineTo(x0+w,y0+h/2);g.stroke();g.beginPath();g.arc(x0+w/2,y0+h/2,9.15*m,0,7);g.stroke();for(const f of[0,1]){const Y=(d)=>f?y1-d:y0+d;for(const[a,b]of[[40.3,16.5],[18.3,5.5]]){g.beginPath();g.moveTo(x0+w/2-a*m/2,Y(0));g.lineTo(x0+w/2-a*m/2,Y(b*m));g.lineTo(x0+w/2+a*m/2,Y(b*m));g.lineTo(x0+w/2+a*m/2,Y(0));g.stroke()}}g.shadowBlur=0;
 pill('105 M',x0+w/2,y0+h/2,92,'#fff','#14060a');
 const e=eo(prog(tt,.12,.95)),bh=139*m*e,bx=690;g.fillStyle=RED;g.shadowColor=RED;g.shadowBlur=40;g.fillRect(bx,y1-bh,92,bh);g.shadowBlur=0;g.save();g.translate(bx+46,y1-bh+46);g.fillStyle='#fff';g.beginPath();g.roundRect(-20,-46,40,92,13);g.fill();g.fillStyle='#14060a';g.fillRect(-14,-18,28,16);g.fillRect(-14,20,28,12);g.restore();
 g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=4;g.setLineDash([14,12]);g.beginPath();g.moveTo(x0+w,y0);g.lineTo(960,y0);g.stroke();g.setLineDash([]);if(e>.9){const k=eo(prog(tt,.85,1.1));g.globalAlpha=k;pill('+34 M',880,y0-92,84,RED,'#fff');g.globalAlpha=1}
 g.restore()}
function hud(T0,o){const t=T0;const u=o.ui,cx=W/2;const by=o.pitch!=null?330:520,size=o.pitch!=null?250:u.big&&u.big.length>4?330:u.big&&u.big.length>3?380:430;if(!o.black)g.drawImage(vig,0,0);
 // große Zahl
 if(o.lid)lids(o.lid);if(o.ph)phone(t,o.ph);if(o.dark&&t>7.8){g.globalAlpha=prog(t,7.8,8);text(o.clk.toFixed(1).replace('.',',')+' S',cx,330,250,'#fff');g.globalAlpha=1}if(u.big==null){}else{let sc=1;if(u.cnt)sc=1+.45*Math.pow(1-u.cs,6);else if(u.hot!=null)sc=1+.7*Math.exp(-u.hot*7);else if(u.pulse)sc=1+.05*Math.exp(-((t/B)%1)*5);
 if(u.soft!=null)g.globalAlpha=u.soft;g.save();g.translate(cx,by-size*.34);g.scale(sc,sc);g.shadowColor=u.hot!=null||u.cnt?'rgba(255,20,40,.95)':'rgba(0,0,0,.6)';g.shadowBlur=u.hot!=null||u.cnt?60:30;text(u.big,0,size*.34,size,u.hot!=null&&!u.w?RED:'#fff');g.restore()}
 if(u.sub)text(u.sub,cx,by+74,68,'#fff');
 if(u.q&&!u.cnt)text(0?'':'AUS WELCHEM STOCK?',cx,150,!o.hook?84:80,'#fff');
 if(u.cnt){g.lineWidth=14;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.arc(cx,by-size*.34,190,0,7);g.stroke();g.strokeStyle=RED;g.beginPath();g.arc(cx,by-size*.34,190,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u.cs));g.stroke()}
 if(u.title)text('AUTOBAHN',cx,150,100,'#fff');
 if(u.react!=null){const w=560,x=cx-w/2,y=by+108;g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.roundRect(x,y,w,20,10);g.fill();if(u.react>.02){g.fillStyle=RED;g.beginPath();g.roundRect(x,y,w*u.react,20,10);g.fill()}text('SCHRECKSEKUNDE',cx,y+78,52,'#fff')}
 if(u.slow)pill('ZEITLUPE',cx,by+132,58,'#fff','#14060a');if(u.pill)pill(u.pill,cx,by+140,70,'#fff','#14060a');if(u.room!=null)pill('NOCH '+Math.round(WL-ST)+' M PLATZ',cx,by+(700),84,'#fff','#14060a');if(u.brake)pill('BREMST',cx,by+132,58,RED,'#fff');if(u.stop)pill('STEHT',cx,by+132,58,'#fff','#14060a');
 if(o.wht)text('Gerechnet: 1 s Reaktion, 8 m/s² Bremsung, trockene Straße',cx,1640,30,'rgba(255,255,255,.72)','Inter');
 // Untertitel
 const c=CAP.find(c=>T0>=c.a&&T0<c.b);if(c){const S0=138;g.font=`${S0}px Bebas`;const ws=c.w.map(w=>w[0].toUpperCase()),sp=32,wd=ws.map(w=>g.measureText(w).width);let L=[[]],x=0;ws.forEach((w,i)=>{if(x&&x+wd[i]>920){L.push([]);x=0}L[L.length-1].push(i);x+=wd[i]+sp});const kk=clamp((T0-c.a)/.13),pop=1+(c.w.reduce((a,w)=>a+w[0].length,0)>=13?.10:.38)*Math.pow(1-kk,2)-.0*kk,rot=(CAP.indexOf(c)%2?1:-1)*(.035*(1-kk)+.012);
 g.save();const st=T0>5.41&&T0<12.79;g.translate(cx,st||o.end?1560:1400);g.rotate(st?0:rot);g.scale(st?.72:pop,st?.72:pop);if(st)g.globalAlpha=.9*prog(T0,c.a,c.a+.35);L.forEach((l,j)=>{let X=-(l.reduce((s,i)=>s+wd[i],0)+sp*(l.length-1))/2;const y=(j-(L.length-1)/2)*142+46;for(const i of l){const on=T0>=c.w[i][1]-.03,act=on&&(i==ws.length-1||T0<c.w[i+1][1]-.03);if(act&&!st){const bw=wd[i]+36;g.fillStyle='#f01428';g.beginPath();g.roundRect(X-18,y-118,bw,136,20);g.fill()}g.lineJoin='round';g.lineWidth=24;g.strokeStyle='rgba(10,0,2,.9)';g.font=`${S0}px Bebas`;g.textAlign='left';if(!act||st)g.strokeText(ws[i],X,y);g.fillStyle=on?'#fff':'#a89a9c';g.fillText(ws[i],X,y);X+=wd[i]+sp}});g.restore()}
 if(o.rew>0){text('ZURÜCK',cx,1010,150,'#fff');g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
 if(o.flash>.01){g.fillStyle=`rgba(255,235,235,${Math.min(.92,o.flash)})`;g.fillRect(0,0,W,H)}}
window.STATE=state;window.frame=(f,sub=1,q=.93)=>{const t=f/30;let o=state(t);if(o.black||o.noren){g.globalAlpha=1;if(o.black)dark(t,o);else{pitch(t,o)}hud(t,o)}else{if(sub==0){const a=o,b=state(Math.min(DUR-1e-4,t+.02)),d=Math.max(a.red&&b.red?Math.abs(a.red.s-b.red.s):0,a.wht&&b.wht?Math.abs(a.wht.s-b.wht.s):0)/.02;sub=d>2.2?5:d>.8?2:1}
for(let i=0;i<sub;i++){const tt=Math.min(DUR-1e-4,t+i/sub/45);const d=state(tt);const same=!d.black&&!d.noren&&Math.hypot(o.cam.p[0]-d.cam.p[0],o.cam.p[2]-d.cam.p[2])<3.2;pose(same?tt:t);comp.render();g.globalAlpha=1/(i+1);g.drawImage(R.domElement,0,0)}g.globalAlpha=1;o=pose(t);cam.updateMatrixWorld();fx(t,o);hud(t,o)}
if([18.4,0,28].some(h=>t-h>=.032&&t-h<.066)){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}return out.toDataURL('image/jpeg',q)};
window.OUT=JSON.stringify(PHYS);
