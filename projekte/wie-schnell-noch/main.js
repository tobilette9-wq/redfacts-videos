import * as T from 'three';
import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
import{EffectComposer}from'three/examples/jsm/postprocessing/EffectComposer.js';
import{RenderPass}from'three/examples/jsm/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/examples/jsm/postprocessing/OutputPass.js';
import CAP from'./captions.json';
const W=1080,H=1920,DUR=25.6,B=.4,D1=16;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=k=>{k=clamp(k);return k*k*(3-2*k)},prog=(t,a,b)=>clamp((t-a)/(b-a)),eo=k=>1-Math.pow(1-clamp(k),3);
const keys=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<=K[i][0]){const[a,x]=K[i-1],[b,y]=K[i];return lerp(x,y,(t-a)/(b-a))}return K[K.length-1][1]};
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
// ---------- Physik: 1 s Reaktion, 8 m/s2
const A=8;
function car(kmh,tau){const v=kmh/3.6;if(tau<=1)return{s:v*tau,v,brake:false};const x=Math.min(tau-1,v/A);return{s:v+v*x-A*x*x/2,v:v-A*x,brake:true}}
function hitTime(kmh,wall){let a=0,b=20;for(let i=0;i<60;i++){const m=(a+b)/2;car(kmh,m).s<wall?a=m:b=m}return b}
const CITY=13,AB=76.5,H50=hitTime(50,CITY),H130=hitTime(130,AB);
window.PHYS={s30:car(30,9).s,s100:car(100,9).s,v50:car(50,H50).v*3.6,v130:car(130,H130).v*3.6,H50,H130};
// ---------- Renderer
const R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});R.setSize(W,H,false);R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const S=new T.Scene();S.fog=new T.Fog(0x3a0206,14,75);
const cam=new T.PerspectiveCamera(36,W/H,.05,300);
// Himmel: roter Verlauf
const sky=new T.Mesh(new T.SphereGeometry(200,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',uniforms:{k:{value:1}},fragmentShader:'uniform float k;varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.30,.008,.014),vec3(.035,.0008,.002),smoothstep(0.,.55,abs(h)));gl_FragColor=vec4(c*k,1.);}'}));S.add(sky);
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
const road=new T.Mesh(new T.PlaneGeometry(420,20),new T.MeshStandardMaterial({map:asp,roughness:.62,metalness:0,envMapIntensity:.35,transparent:true,opacity:.86}));road.rotation.x=-Math.PI/2;road.position.x=-10;road.receiveShadow=true;road.renderOrder=0;S.add(road);
const city=new T.Group(),bahn=new T.Group();S.add(city,bahn);
const glow=(c,i)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)});
const flat=(g,x,z,w,d,mat,y=.006)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=2;g.add(m);return m};
const paint=new T.MeshStandardMaterial({color:0xd8d0d0,roughness:.7});
for(const[g,x0,x1,step,len]of[[city,-196,80,4,2],[bahn,-60,170,9,4]]){for(let x=x0;x<x1;x+=step)flat(g,x,0,len,.13,paint);for(const z of[-3.75,3.75])flat(g,(x0+x1)/2,z,x1-x0,.13,paint)}
// Lichttore + Schienen
const GM=[],rails=[],gm=[];function gates(g,x0,x1,step,col){const m=glow('#ff0a1c',2.2);GM.push(m);const dark=new T.MeshStandardMaterial({color:0x120406,roughness:.4,metalness:.6});for(let x=x0;x<x1;x+=step)for(const f of[1,-1]){for(const z of[-6.4,6.4]){const p=new T.Mesh(new T.BoxGeometry(.09,5.6,.09),m);p.position.set(x,2.8*f,z);g.add(p);gm.push(p,...(f>0?[]:[]));const q=new T.Mesh(new T.BoxGeometry(.34,5.8,.2),dark);q.position.set(x+.14,2.9*f,z+Math.sign(z)*.12);if(f>0){g.add(q);gm.push(q)}}const t=new T.Mesh(new T.BoxGeometry(.09,.09,12.9),m);t.position.set(x,5.6*f,0);g.add(t);gm.push(t)}
for(const z of[-6,6])for(const f of[1,-1]){const r=new T.Mesh(new T.BoxGeometry(x1-x0,.05,.05),glow('#ff0a1c',1.4));r.position.set((x0+x1)/2,.55*f,z);rails.push(r);g.add(r)}}
gates(city,-188,78,8,'#ff1626');gates(bahn,-60,168,12,'#ff1626');
// Meter-Markierungen
await Promise.all([['Bebas','node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2',{}],['Inter','node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2',{weight:'700'}]].map(async([n,u,o])=>{const f=await new FontFace(n,`url(${u})`,o).load();document.fonts.add(f)}));
function meter(g,x,txt){flat(g,x,1.8,.09,3.2,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));const t=cv(512,256,(c,w,h)=>{c.font='230px Bebas';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+14)});const m=flat(g,x-.75,4.9,2.2,1.1,new T.MeshBasicMaterial({map:t,transparent:true}));m.rotation.z=-Math.PI/2}
for(const x of[0,5,10])meter(city,x,x+' M');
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
const PW=3.3,PH=2.5,NX=17,NY=13;
function pane(){const pts=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){let u=i/NX,v=j/NY;if(i>0&&i<NX)u+=(rnd()-.5)*.8/NX;if(j>0&&j<NY)v+=(rnd()-.5)*.8/NY;pts.push([(u-.5)*PW,v*PH])}
const sh=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;for(const t of rnd()<.5?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]]){const p=t.map(k=>pts[k]),cz=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3;const dd=Math.hypot(Math.max(0,Math.abs(cz)-.8),Math.max(0,cy-1.05));const f=Math.exp(-dd*1.9);sh.push({p:p.map(q=>[q[0]-cz,q[1]-cy]),cz,cy,f,d:Math.hypot(cz,cy-.6)*.006,vx:(.35+.75*rnd())*f+.06*rnd(),vy:(rnd()*3.6+.6)*f+rnd()*.5,vz:cz*(1.2+rnd()*1.6)*f+(rnd()-.5)*1.4,ax:new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),w:(rnd()*14+3)*(.3+f)})}}
const n=sh.length,TH=.008,pos=new Float32Array(n*8*9),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
const lp=new Float32Array(n*6*3),lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));
const mat=new T.MeshStandardMaterial({color:0xffdcdc,roughness:.04,metalness:.15,transparent:true,opacity:.3,side:T.DoubleSide,envMapIntensity:3.2,depthWrite:false,flatShading:true,emissive:0xff8088,emissiveIntensity:.06});
const m=new T.Mesh(g,mat),l=new T.LineSegments(lg,new T.LineBasicMaterial({color:new T.Color(1.6,1.3,1.3),transparent:true,opacity:.55}));m.frustumCulled=l.frustumCulled=false;m.renderOrder=6;l.renderOrder=7;
const G=new T.Group();const whole=new T.Mesh(new T.BoxGeometry(.03,PH,PW),new T.MeshStandardMaterial({color:0xffe6e6,roughness:.03,metalness:.2,transparent:true,opacity:.16,envMapIntensity:3,depthWrite:false,emissive:0xff6070,emissiveIntensity:.05}));whole.position.y=PH/2;whole.renderOrder=6;
const eg=new T.Group();const em=glow('#ffffff',1.15);em.fog=false;for(const[y,z,h,d]of[[PH,0,.03,PW],[.02,0,.04,PW],[PH/2,-PW/2,PH,.03],[PH/2,PW/2,PH,.03]]){const q=new T.Mesh(new T.BoxGeometry(.035,h,d),em);q.position.set(0,y,z);eg.add(q)}
const base=new T.Mesh(new T.BoxGeometry(.12,.05,PW+.1),glow('#ffffff',1.2));base.position.y=.025;
G.add(m,l,whole,eg,base);S.add(G);const Q=new T.Quaternion(),V=new T.Vector3();
return{G,set(x,z,dt,v){G.position.set(x,0,z);const br=dt>0;whole.visible=eg.visible=!br;m.visible=l.visible=br;if(!br)return;let k=0,q=0;
for(const s of sh){const t=Math.max(0,dt-s.d);let X=s.vx*v*t,Z=s.cz+s.vz*t,Y=s.cy+s.vy*t-4.905*t*t,tt=t;if(Y<.02){const vy=s.vy,h=s.cy-.02;const t0=(vy+Math.sqrt(vy*vy+4*4.905*h))/9.81;const r=t-t0,vb=(9.81*t0-vy)*.22;Y=.02+Math.max(0,vb*r-4.905*r*r);const e=(1-Math.exp(-r*3))/3;X=s.vx*v*(t0+e*.6);Z=s.cz+s.vz*(t0+e*.6);tt=t0+e*.5}
Q.setFromAxisAngle(s.ax,s.w*tt);const P=[];for(const o of[TH,-TH])for(const c of s.p){V.set(o,c[1],c[0]).applyQuaternion(Q);P.push([V.x+X,Math.max(.006,V.y+Y),V.z+Z])}
for(const i of[0,1,2,5,4,3,0,3,4,0,4,1,1,4,5,1,5,2,2,5,3,2,3,0]){pos[k++]=P[i][0];pos[k++]=P[i][1];pos[k++]=P[i][2]}
for(const i of[0,1,1,2,2,0]){lp[q++]=P[i][0];lp[q++]=P[i][1];lp[q++]=P[i][2]}}
g.setDrawRange(0,k/3);g.attributes.position.needsUpdate=true;g.computeVertexNormals();lg.attributes.position.needsUpdate=true}}}
const pR=pane(),pW=pane();
// Lineal
const rul=new T.Mesh(new T.PlaneGeometry(1,.55),glow('#ff2434',2.2));rul.rotation.x=-Math.PI/2;rul.renderOrder=4;rul.position.set(0,.02,3.15);S.add(rul);
// ---------- Regie
const look=(px,py,pz,tx,ty,tz,f=36)=>({p:[px,py,pz],t:[tx,ty,tz],f});
const orb=(cx,cy,cz,r,a,h,f)=>look(cx+Math.cos(a)*r,h,cz+Math.sin(a)*r,cx,cy,cz,f);
const mix=(a,b,k)=>({p:a.p.map((x,i)=>lerp(x,b.p[i],k)),t:a.t.map((x,i)=>lerp(x,b.t[i],k)),f:lerp(a.f,b.f,k)});

const EPS=.0052;
const Kw30=[[5.95,-2.1],[7.95,0],[10.2,1],[11.75,2.06],[40,2.06]],Kr50=[[13.3,-2.75],[16.2,0],[17.85,H50-EPS],[D1,H50-EPS],[D1+.12,H50+.01],[22.7,H50+.42]];
const PULSE=t=>{t=((t%DUR)+DUR)%DUR;if((t>5.2&&t<6.8)||(t>14.8&&t<16))return 0;const p=(t/B)%1;return Math.exp(-p*5)*(t<5.2||t>=16?1:.6)};
const MAP=[[18.38,5.96],[21.0,7.95],[23.15,10.2],[24.75,11.75],[27.4,13.399],[27.401,13.401],[30.45,16.2],[32.6,17.85],[34.2,19.2],[37.7,22.699],[37.801,22.701],[39.9,24.6],[41.85,26.55],[42.85,27.349],[42.851,27.351],[43.7,28.2],[46.9,30.3],[47.4,30.75],[47.75,31.25],[48.7,32.3],[49.2,32.325],[50.625,33.75],[53.6,36.49]];
const old=t=>t<18.38||t>53.6?t:keys(t,MAP);
const FRZ=14.06,RW=18.0;
const DRIVE=[[-3,-13],[0,-8.06],[10.75,0],[11.15,.36],[11.6,.60],[12.3,.755],[13.2,.868],[FRZ,H50-EPS],[RW,H50-EPS],[18.38,-1.2]];
// Kamera relativ zur Autonase (eine durchgehende Fahrt)
const CK=[[-3,[6.2,.75,1.9],[-1.6,.75,0],38],[0,[5.6,.7,2.3],[-1.5,.75,0],38],[1.7,[4.4,.8,3.2],[-1.5,.75,0],42],[3.0,[-4.5,1.7,3.7],[-.5,.7,-.3],48],[4.0,[-9.2,2.0,.6],[5,1.0,-.6],44],[5.9,[-8.6,1.6,-.8],[5,1.0,-.4],42],[7.3,[-4.6,.5,3.2],[-1.6,.65,0],46],[8.5,[-.2,.6,3.9],[-1.7,.7,0],50],[9.7,[-7.6,2.4,1.9],[2,.8,-.4],48],[10.7,[-9.6,2.9,-.6],[3,.7,-.2],46],[11.25,[-9.2,2.6,.2],[2,.7,-.1],46],[12.6,[-5.2,1.3,7.2],[-.7,.8,0],45],[13.6,[-1.1,.9,8.7],[-1.05,.8,0],44],[14.3,[-1.0,.9,8.5],[-1.05,.8,0],44]];
function ckey(t){let i=0;while(i<CK.length-2&&t>CK[i+1][0])i++;const g=(f)=>{const a=CK[Math.max(0,i-1)],b=CK[i],c=CK[i+1],d=CK[Math.min(CK.length-1,i+2)],h=c[0]-b[0],k=clamp((t-b[0])/h);const mb=(f(c)-f(a))/Math.max(.01,c[0]-a[0])*h,mc=(f(d)-f(b))/Math.max(.01,d[0]-b[0])*h,k2=k*k,k3=k2*k;return(2*k3-3*k2+1)*f(b)+(k3-2*k2+k)*mb+(3*k2-2*k3)*f(c)+(k3-k2)*mc};return{p:[0,1,2].map(j=>g(q=>q[1][j])),t:[0,1,2].map(j=>g(q=>q[2][j])),f:g(q=>q[3])}}

const rel=(r,p,l,f,z=1.8)=>({p:[r.s+p[0],p[1],z+p[2]],t:[r.s+l[0],l[1],z+l[2]],f});
const hit=(t,t0,a=1)=>t>=t0?a*Math.exp(-(t-t0)*8):0;
const HITS=[0,5.2,6.8,11.75,16,23.2];
function state(t){const o={city:true,wall:CITY,shake:.006,flash:0,ui:{}};t=((t%DUR)+DUR)%DUR;if(t>25.5999)t=25.5999;
const R=tau=>{o.tb=tau;return o.red=car(50,tau)};
if(t<1.2){R(keys(t,[[0,H50+.012],[.25,H50+.10],[1.2,H50+.36]]));const k=prog(t,0,1.2);
 o.cam=look(CITY+lerp(4.6,8.4,eo(k)),lerp(.45,.9,k),lerp(2.6,3.9,k),CITY-1+k*4.2,.85,1.7,lerp(66,54,k));o.shake=.2*Math.exp(-t*4)+.01;o.ui={big:'??',sub:'KM/H',hot:t};o.wide=1}
else if(t<9.6){const r=R(keys(t,[[1.2,-3.05],[4.4,.12],[5.2,.70],[5.7,.80],[6.8,H50-EPS],[9.3,H50-EPS],[9.6,-.9]]));o.side=true;o.hook=true;o.speed=t<5.2;o.shake=t<5.2?.028:.004;
 const q=a=>prog(t,a,a+.8);
 if(t<2)o.cam=rel(r,[lerp(5.2,2.9,q(1.2)),.42,lerp(2.4,1.2,q(1.2))],[-1.6,.75,0],64);
 else if(t<2.8)o.cam=rel(r,[lerp(-1.6,1.1,q(2)),.4,2.7],[lerp(-1.5,-.7,q(2)),.5,0],58);
 else if(t<3.6)o.cam=rel(r,[lerp(-9,-6.6,q(2.8)),lerp(2.2,.95,q(2.8)),lerp(-1.4,.5,q(2.8))],[5,.8,-.2],68);
 else if(t<4.4)o.cam=look(CITY+9-q(3.6)*1.2,.45,5.5,CITY,.75,4.5,50);
 else if(t<5.2)o.cam=rel(r,[lerp(-6.6,-8,q(4.4)),lerp(1.1,2.4,q(4.4)),lerp(1.4,-.8,q(4.4))],[3,.5,0],66);
 else if(t<6.8){const k=eo(prog(t,5.2,6.8));o.cam=orb(CITY-1.05,.8,1.8,lerp(10.5,8,k),lerp(2.3,1.55,k),lerp(1.9,.85,k),46)}
 else if(t<8.1){const k=sm(prog(t,6.8,8.1));o.cam=orb(CITY-lerp(1.05,1.6,k),.8,1.8,lerp(8,6,k),lerp(1.55,.2,k),lerp(.85,1.3,k),lerp(46,52,k))}
 else if(t<8.55)o.cam=orb(CITY-.4,.6,1.8,lerp(3.9,3.6,prog(t,8.1,8.55)),1.75,.55,50);
 else if(t<9.18)o.cam=orb(CITY-1.8,.7,1.8,lerp(6.4,5.6,prog(t,8.55,9.18)),-.45,2.2,50);
 else o.cam=orb(CITY-1.2,.75,1.8,lerp(5.2,4.6,prog(t,9.18,9.3)),.02,.75,56);
 o.rew=prog(t,9.3,9.36);
 o.ui=t<5.2?{big:'50',sub:'KM/H'}:t<6.8?{big:'??',sub:'KM/H',slow:true}:t>=8.1&&t<8.55?{big:'10?',sub:'KM/H',hot:t-8.1,w:1}:t>=8.55&&t<9.18?{big:'30?',sub:'KM/H',hot:t-8.55,w:1}:{big:'??',sub:'KM/H',q:true,pulse:true}}
else if(t<14.05){const tau=keys(t,[[9.6,-1.5],[10.8,0],[11.2,1],[11.9,2.06]]);const w=o.wht=car(30,tau);o.tb=tau;
 if(t<10.4)o.cam=rel(w,[lerp(4.8,3,prog(t,9.6,10.4)),.5,-2.1],[-1.5,.75,0],62,-1.8);
 else if(t<11.2)o.cam=rel(w,[lerp(-8,-6.6,prog(t,10.4,11.2)),lerp(2.4,1.8,prog(t,10.4,11.2)),1.2],[3,.7,.9],60,-1.8);
 else if(t<11.75){o.cam=rel(w,[-6.6,.6,1.3],[-3,1.0,0],50,-1.8);o.shake=.03}
 else{const k=eo(prog(t,11.75,12.9));o.cam=orb(CITY-.75,.6,-1.8,lerp(7.6,5.4,k)-prog(t,12.9,14.05)*.7,lerp(-1.05,-1.45,k),lerp(.6,.95,k),44);o.gap=t>12.2?[prog(t,12.2,12.35),w.s,CITY,'33 CM',-1.8]:null}
 o.ui={big:Math.round(w.v*3.6)+'',sub:'KM/H',brake:t>=11.2&&w.v>.1,stop:w.v<.05}}
else if(t<17.2){o.wht=car(30,9);const r=R(keys(t,[[14.05,-.55],[14.75,H50-EPS],[16,H50-EPS],[16.1,H50+.02],[17.2,H50+.36]]));
 if(t<14.8){o.cam=rel(r,[lerp(-8.2,-6.4,prog(t,14.05,14.8)),1.6,-.9],[4,.6,-.4],66);o.shake=.025;o.speed=t<14.75}
 else if(t<16){const n=Math.floor((t-14.8)/B+1e-6),k=((t-14.8)/B)-n;o.cam=[orb(CITY-1.6,.75,1.2,6.4-k*.5,.5,1.2,50),orb(CITY-.8,.7,1.6,5.2-k*.5,1.5,.7,50),orb(CITY-1.5,.75,1.75,4.9-k*.8,.03,.7,56)][Math.min(2,n)]}
 else if(t<16.6){const k=prog(t,16,17.2);o.cam=look(CITY+lerp(6,9,k),lerp(.6,1.2,k),lerp(3.4,4.4,k),CITY-1+k*4.5,.8,1.6,52)}
 else{const k=prog(t,16.6,17.2);o.cam=look(CITY+lerp(.5,3.2,k),lerp(1.1,.8,k),lerp(7.2,6.4,k),CITY+lerp(-.6,1.6,k),.85,1.8,56)}
 if(t>=16)o.shake=.2*Math.exp(-(t-16)*4)+.01;
 const n=Math.floor((t-14.8)/B+1e-6);o.ui=t<14.8?{big:'50',sub:'KM/H'}:t<16?{big:3-n+'',cnt:true,cs:((t-14.8)/B+1e-6)%1,sub:''}:{big:'50',sub:'KM/H',hot:t-16}}
else if(t<21.5){o.wht=car(30,9);
 if(t<18.6){const r=R(lerp(-.05,.5,prog(t,17.2,18.6)));const k=prog(t,17.2,18.6);o.cam=rel(r,[-7.6+k*1.1,.8,1.2-k*.7],[-3,.75,0],lerp(44,40,k));o.lamp=true;o.lt=17.3;o.shake=.012;o.ui={big:'0 %',sub:'GEBREMST'}}
 else{const r=R(keys(t,[[18.6,-.12],[18.8,0],[20.75,1],[21.5,1.25]]));o.rul=clamp(r.s,0,13.889);o.nog=true;const k=sm(prog(t,18.6,21.2));o.cam=look(lerp(-8,-3,k),lerp(10,8.5,k),lerp(6.5,7.4,k),lerp(6,10.6,k),lerp(1.6,1.8,k),1.6,lerp(52,46,k));o.ui={big:o.rul.toFixed(1).replace('.',',')+' M',sub:r.brake?'ERST JETZT BREMST ER':'REAKTIONSWEG',note:true}}}
else{o.wht=car(30,9);
 if(t<22.75){const r=R(lerp(-1.1,.55,prog(t,21.5,22.75)));o.speed=true;o.shake=.028;const k=prog(t,21.5,22.75);o.cam=k<.5?rel(r,[lerp(4.2,2.9,k*2),.45,-1.6],[-1.6,.7,0],62):rel(r,[-7.2,lerp(2.2,1.3,k*2-1),1],[4,.6,-.7],68);o.ui={big:'+20',sub:'KM/H'}}
 else if(t<24.08){R(keys(t,[[22.75,.80],[23.2,H50+.012],[23.35,H50+.10],[24.08,H50+.40]]));const k=prog(t,22.75,24.08);o.cam=look(CITY+lerp(4.4,7.6,k),lerp(.7,1.0,k),lerp(-5.4,-4.6,k),CITY+lerp(-1.2,1.6,k),.8,-.5,60);o.shake=t>23.2?.2*Math.exp(-(t-23.2)*4)+.01:.02;o.ui=t<23.2?{big:'30',sub:'STEHT'}:{big:'50',sub:'KRACHT REIN',hot:t-23.2}}
 else{const r=R(lerp(H50-1.52,H50,prog(t,24.08,25.6)));o.speed=true;o.shake=.03;o.hook=true;o.wht=null;const k=prog(t,24.08,25.6);o.cam=k<.5?rel(r,[-6.6,1.1,.6],[5,.8,0],70):look(CITY+4.6,.45,2.6,CITY-1,.85,1.7,66);o.ui={big:'50',sub:'KM/H'}}}
for(const h of HITS)o.flash=Math.max(o.flash,hit(t,h,h==5.2||h==11.75?.35:.8)*(t-h<.5));o.ab=Math.max(...HITS.map(h=>hit(t,h)),PULSE(t)*.12);
return o}
function pose(t){const o=state(t);{const p=PULSE(t),w=new T.Color('#ff0a1c').lerp(new T.Color('#ffffff'),p*.55).multiplyScalar(1.5+3.2*p);GM.forEach(m=>m.color.copy(w));sky.material.uniforms.k.value=1+1.5*p}city.visible=o.city;bahn.visible=!o.city;S.fog.far=o.hook?105:o.city?70:95;red.set(o.red||{},!!o.red);wht.set(o.wht||{},!!o.wht);setBall(o.tb??9,o.city&&o.tb!=null);
const dt=o.red&&o.red.s>=o.wall?(()=>{const k=o.city?50:130,h=o.city?H50:H130;let a=0,b=9;for(let i=0;i<40;i++){const m=(a+b)/2;car(k,m).s<o.red.s?a=m:b=m}return a-h})():0;
pR.set(o.wall,1.8,dt,o.city?13.889:25.6);pW.set(o.wall,-1.8,0,0);
rul.visible=o.rul>0.02;if(rul.visible){rul.scale.x=o.rul;rul.position.x=o.rul/2}
const c=o.cam,n=(a,b)=>(Math.sin(t*a)+Math.sin(t*b*1.7+1))*o.shake;cam.position.set(c.p[0]+n(71,53),Math.max(.25,c.p[1]+n(63,81)),c.p[2]+n(57,91));cam.fov=c.f;cam.updateProjectionMatrix();cam.lookAt(c.t[0]+n(41,67)*.4,c.t[1],c.t[2]);
// Motiv etwas tiefer setzen (oben ist die Zahl)
cam.setViewOffset(W,H,0,0,W,H);
for(const q of gm)q.visible=(!o.nog||q.position.x>17)&&!(o.side&&q.position.z>5&&q.position.x>0&&q.position.x<16);for(const q of rails)q.visible=!(Math.abs(cam.position.z)>5.2&&Math.sign(q.position.z)==Math.sign(cam.position.z));sky.position.copy(cam.position);const fx=o.red?o.red.s:o.wht.s;sun.target.position.set(fx-1,0,0);sun.position.set(fx-4,14,-5);return o}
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
function hud(T0,o){const t=T0;const u=o.ui,cx=W/2;g.drawImage(vig,0,0);
 // große Zahl
 let sc=1;if(u.cnt)sc=1+.45*Math.pow(1-u.cs,6);else if(u.hot!=null)sc=1+.7*Math.exp(-u.hot*7);else if(u.pulse)sc=1+.05*Math.exp(-((t/B)%1)*5);
 const size=u.big.length>4?300:430,by=520;g.save();g.translate(cx,by-size*.34);g.scale(sc,sc);g.shadowColor=u.hot!=null||u.cnt?'rgba(255,20,40,.95)':'rgba(0,0,0,.6)';g.shadowBlur=u.hot!=null||u.cnt?60:30;text(u.big,0,size*.34,size,u.hot!=null&&!u.w?RED:'#fff');g.restore();
 if(u.sub)text(u.sub,cx,by+74,68,'#fff');
 if(u.q&&!u.cnt)text(0?'':'WIE SCHNELL IST ER NOCH?',cx,150,!o.hook?84:80,'#fff');
 if(u.cnt){g.lineWidth=14;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.arc(cx,by-size*.34,190,0,7);g.stroke();g.strokeStyle=RED;g.beginPath();g.arc(cx,by-size*.34,190,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u.cs));g.stroke()}
 if(u.title)text('AUTOBAHN',cx,150,100,'#fff');
 if(u.react!=null){const w=560,x=cx-w/2,y=by+108;g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.roundRect(x,y,w,20,10);g.fill();if(u.react>.02){g.fillStyle=RED;g.beginPath();g.roundRect(x,y,w*u.react,20,10);g.fill()}text('SCHRECKSEKUNDE',cx,y+78,52,'#fff')}
 if(u.slow)pill('ZEITLUPE',cx,by+132,58,'#fff','#14060a');if(u.brake)pill('BREMST',cx,by+132,58,RED,'#fff');if(u.stop)pill('STEHT',cx,by+132,58,'#fff','#14060a');
 if(o.gap){const[k,a,b,s,z]=o.gap,q=P([a,.42,z+(o.cam.p[2]<z?-1:1)*.95]),r=P([b,.42,z+(o.cam.p[2]<z?-1:1)*.95]);g.globalAlpha=k;g.strokeStyle='#fff';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(r[0],r[1]);for(const e of[q,r]){g.moveTo(e[0],e[1]-26);g.lineTo(e[0],e[1]+26)}g.stroke();const mx=(q[0]+r[0])/2,my=(q[1]+r[1])/2;g.lineWidth=4;g.beginPath();g.moveTo(mx,my);g.lineTo(mx,my-130);g.stroke();pill(s,clamp(mx,200,880),my-180,92,'#fff','#14060a');g.globalAlpha=1}
 if(o.lamp){const k=eo(prog(t,o.lt,o.lt+.15)),q=P([o.red.s-4.3,.78,1.8+.62]);g.globalAlpha=k;g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.arc(q[0],q[1],lerp(130,76,k),0,7);g.stroke();g.beginPath();g.moveTo(q[0],q[1]+76);g.lineTo(q[0],q[1]+130);g.stroke();pill('BREMSLICHT: AUS',clamp(q[0],330,750),q[1]+170,68,'#fff','#14060a');g.globalAlpha=1}
 if(o.rul){const q=P([CITY,2.5,1.8]);g.globalAlpha=eo(prog(t,18.8,19));pill('GLAS: 13 M',clamp(q[0],230,820),Math.max(690,q[1]-50),58,'#fff','#14060a');g.globalAlpha=1}
 if(u.note)text('Rechnung: 1 s Reaktion, 8 m/s² Bremsung, trockene Straße',cx,1640,30,'rgba(255,255,255,.72)','Inter');
 // Untertitel
 const c=CAP.find(c=>T0>=c.a&&T0<c.b);if(c){const S0=138;g.font=`${S0}px Bebas`;const ws=c.w.map(w=>w[0].toUpperCase()),sp=32,wd=ws.map(w=>g.measureText(w).width);let L=[[]],x=0;ws.forEach((w,i)=>{if(x&&x+wd[i]>920){L.push([]);x=0}L[L.length-1].push(i);x+=wd[i]+sp});const kk=clamp((T0-c.a)/.13),pop=1+.38*Math.pow(1-kk,2)-.0*kk,rot=(CAP.indexOf(c)%2?1:-1)*(.035*(1-kk)+.012);
 g.save();g.translate(cx,1400);g.rotate(rot);g.scale(pop,pop);L.forEach((l,j)=>{let X=-(l.reduce((s,i)=>s+wd[i],0)+sp*(l.length-1))/2;const y=(j-(L.length-1)/2)*142+46;for(const i of l){const on=T0>=c.w[i][1]-.03,act=on&&(i==ws.length-1||T0<c.w[i+1][1]-.03);if(act){const bw=wd[i]+36;g.fillStyle='#f01428';g.beginPath();g.roundRect(X-18,y-118,bw,136,20);g.fill()}g.lineJoin='round';g.lineWidth=24;g.strokeStyle='rgba(10,0,2,.9)';g.font=`${S0}px Bebas`;g.textAlign='left';if(!act)g.strokeText(ws[i],X,y);g.fillStyle=on?'#fff':'#a89a9c';g.fillText(ws[i],X,y);X+=wd[i]+sp}});g.restore()}
 if(o.rew>0){text('ZURÜCK',cx,1010,150,'#fff');g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
 if(o.flash>.01){g.fillStyle=`rgba(255,235,235,${Math.min(.92,o.flash)})`;g.fillRect(0,0,W,H)}}
window.STATE=state;window.frame=(f,sub=1,q=.93)=>{const t=f/30;let o;if(sub==0){const a=state(t),b=state(Math.min(DUR-1e-4,t+.02)),d=Math.max(a.red&&b.red?Math.abs(a.red.s-b.red.s):0,a.wht&&b.wht?Math.abs(a.wht.s-b.wht.s):0)/.02;sub=d>2.2?5:d>.8?2:1}for(let i=0;i<sub;i++){const tt=Math.min(DUR-1e-4,t+i/sub/45);const c=state(t),d=state(tt);const same=Math.hypot(c.cam.p[0]-d.cam.p[0],c.cam.p[2]-d.cam.p[2])<2.5;pose(same?tt:t);comp.render();g.globalAlpha=1/(i+1);g.drawImage(R.domElement,0,0)}g.globalAlpha=1;o=pose(t);cam.updateMatrixWorld();fx(t,o);hud(t,o);if([16,23.2,0].some(h=>t-h>=.032&&t-h<.066)){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'};return out.toDataURL('image/jpeg',q)};
window.OUT=JSON.stringify(PHYS);
