import * as T from 'three';
import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
import{EffectComposer}from'three/examples/jsm/postprocessing/EffectComposer.js';
import{RenderPass}from'three/examples/jsm/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/examples/jsm/postprocessing/OutputPass.js';
import CAP from'./captions.json';
const W=1080,H=1920,DUR=42.0,B=.4,D1=18.4;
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





const V=130/3.6,VC=2*V,LT=2*Math.sqrt(3.8/7.8);window.PHYS={close:VC,d4:VC*4,swerve_s:LT,swerve_m:VC*LT};
const std=(c,r=.5,m=0,f=false)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,flatShading:f});
const add=(g,geo,mat,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>{const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);m.scale.set(...s);m.castShadow=true;g.add(m);return m};
const grp=(g,p=[0,0,0])=>{const q=new T.Group();q.position.set(...p);g.add(q);return q};
// ---------- Röntgen-Auto
const xu={crush:{value:0},gain:{value:1}};
const xv='uniform float crush;varying vec3 n;varying vec3 v;void main(){vec3 p=position;float w=smoothstep(-1.25,0.,p.x);p.x-=crush*w;p.y+=crush*w*(.22*sin(p.x*23.+p.z*9.)+.12);p.z+=crush*w*.14*sin(p.y*31.+p.x*17.);vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}';
const xm=(c,a,b)=>new T.ShaderMaterial({uniforms:{...xu,c:{value:new T.Color(c)}},vertexShader:xv,fragmentShader:`uniform vec3 c;uniform float gain;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(c*(${a}+${b}*f)*gain,1.);}`,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
const xw=xm('#ff2036','.03','.5');xw.uniforms.crush={value:0};const lm=new T.ShaderMaterial({uniforms:xu,vertexShader:xv.replace('n=normalMatrix*normal;','n=vec3(0.);'),fragmentShader:'uniform float gain;void main(){gl_FragColor=vec4(vec3(1.,.42,.46)*.62*gain,1.);}',transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
const lw=lm.clone();lw.uniforms.crush={value:0};lw.uniforms.gain=xu.gain;xw.uniforms.gain=xu.gain;const ghost=(()=>{const c=mk(false),L=[];const mb=xm('#ff2036','.035','.62'),mi=xm('#ff5060','.012','.16'),mg=xm('#ffd0d4','.03','.5');c.traverse(o=>{if(o.isMesh)L.push(o)});for(const o of L){const nm=o.material.name||'';if(/BOTTOM|Badge|Number/.test(nm)){o.visible=false;continue}const inn=/Interior/.test(nm),wh=/Tire/.test(nm);o.material=wh?xw:inn?mi:/Transp/.test(nm)?mg:mb;o.castShadow=o.receiveShadow=false;o.renderOrder=8;if(!/Transp/.test(nm)){const e=new T.LineSegments(new T.EdgesGeometry(o.geometry,inn?50:28),wh?lw:lm);e.renderOrder=9;if(inn)e.visible=false;o.add(e)}}const g=new T.Group();g.add(c);S.add(g);return g})();

bahn.visible=city.visible=false;setBall(9,false);road.material.opacity=.80;road.material.roughness=.42;road.material.envMapIntensity=.7;
sky.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{k:{value:1}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying vec3 p;void main(){float h=abs(p.y);vec3 a=mix(vec3(.16,.010,.018),vec3(.010,.006,.014),smoothstep(-.02,.38,h));gl_FragColor=vec4(a*k,1.);}'});
// ---------- Autobahn
const hw=new T.Group();S.add(hw);for(let x=-150;x<262;x+=18)flat(hw,x,0,6,.16,paint);for(const z of[-3.75,3.75])flat(hw,55,z,420,.2,paint);
const steel=std(0x9a8f92,.35,.8),dk=std(0x140a0d,.6,.3);
for(const z of[-4.75,6.5]){for(const f of[1,-1]){const s=z<0?1:-1;add(hw,new T.BoxGeometry(420,.30,.05),steel,[55,.62*f,z]).castShadow=false;add(hw,new T.BoxGeometry(420,.05,.09),steel,[55,.62*f,z+.03*s]).castShadow=false}for(let x=-150;x<262;x+=4)add(hw,new T.BoxGeometry(.1,.75,.08),dk,[x,.36,z+(z<0?-.08:.08)]).castShadow=false}
const rg=glow('#ff1428',2.4);GM.length=0;GM.push(rg);for(let x=-146;x<262;x+=24)for(const f of[1,-1]){add(hw,new T.BoxGeometry(.12,7.2,.12),dk,[x,3.6*f,-5.6]).castShadow=false;add(hw,new T.BoxGeometry(.12,.10,4.4),dk,[x,7.2*f,-3.6]).castShadow=false;add(hw,new T.BoxGeometry(.34,.07,2.6),rg,[x,7.1*f,-2.4]).castShadow=false}
for(let x=-150;x<262;x+=8)for(const z of[-4.7,6.44]){const m=add(hw,new T.BoxGeometry(.03,.09,.05),rg,[x,.86,z]);m.castShadow=false}
{const q=new T.InstancedMesh(new T.ConeGeometry(1.6,7,6),std(0x0a0508,1,0,true),260),M=new T.Matrix4();for(let i=0;i<260;i++){const s=.7+rnd()*1.1;M.compose(new T.Vector3(-150+rnd()*412,3.2*s,(i%2?1:-1)*(12+rnd()*18)+(i%2?0:-9)),new T.Quaternion(),new T.Vector3(s,s,s));q.setMatrixAt(i,M)}hw.add(q)}
// Schild
const sgT=cv(1024,512,(g,w,h)=>{g.fillStyle='#0b3fa8';g.beginPath();g.roundRect(0,0,w,h,40);g.fill();g.strokeStyle='#fff';g.lineWidth=16;g.beginPath();g.roundRect(18,18,w-36,h-36,30);g.stroke();g.fillStyle='#fff';g.font='230px Bebas';g.textAlign='center';g.fillText('AUSFAHRT',w/2-30,240);g.font='170px Bebas';g.fillText('300 M',w/2-200,430);g.lineWidth=34;g.beginPath();g.moveTo(640,440);g.lineTo(820,300);g.moveTo(700,290);g.lineTo(832,290);g.lineTo(832,420);g.stroke()});
const sign=new T.Group();{const m=new T.Mesh(new T.PlaneGeometry(6,3),new T.MeshBasicMaterial({map:sgT,transparent:true}));m.rotation.y=-Math.PI/2;m.position.set(-.1,5.4,2.4);sign.add(m);add(sign,new T.BoxGeometry(.1,3.1,6.1),dk,[.02,5.4,2.4]);add(sign,new T.BoxGeometry(.25,7.2,.25),dk,[.1,3.6,7.2]);add(sign,new T.BoxGeometry(.2,.2,9),dk,[.1,7,2.8]);S.add(sign)}
// Lkw
const truck=(()=>{const g=new T.Group(),W0=std(0xb8aeb0,.5,.1),K=std(0x120a0c,.6);add(g,new T.BoxGeometry(11,2.8,2.5),W0,[-8.4,2.5,0]);add(g,new T.BoxGeometry(2.2,2.7,2.4),std(0x9c0f1c,.4,.2),[-1.3,1.9,0]);add(g,new T.BoxGeometry(.06,.9,2.1),K,[-.18,2.45,0]);add(g,new T.BoxGeometry(13.4,.3,2.2),K,[-7,.85,0]);for(const x of[-1.4,-4,-11,-12.3])for(const z of[-1.05,1.05]){const w=add(g,new T.CylinderGeometry(.5,.5,.32,22),K,[x,.5,z],[Math.PI/2,0,0])}for(const z of[-1,1]){add(g,new T.BoxGeometry(.05,.14,.3),glow('#ff1020',4),[-13.93,1,z]);add(g,new T.BoxGeometry(.05,.14,.3),glow('#fff2e0',5),[-.17,.95,z*.9])}S.add(g);return g})();
wht.g.rotation.y=Math.PI;
const ghost2=ghost.clone();ghost2.rotation.y=Math.PI;S.add(ghost2);
// Fahrbahnpfeile nach rechts
const chT=cv(256,256,(g,w)=>{g.lineWidth=50;g.strokeStyle='#fff';g.lineJoin='miter';g.beginPath();g.moveTo(50,30);g.lineTo(190,128);g.lineTo(50,226);g.stroke()});
const chev=Array.from({length:12},(_,i)=>{const m=new T.Mesh(new T.PlaneGeometry(2.3,2.3),new T.MeshBasicMaterial({map:chT,transparent:true,depthWrite:false,color:new T.Color(2.4,2.4,2.4)}));m.rotation.x=-Math.PI/2;m.renderOrder=5;S.add(m);return m});
const strip=(c,o)=>{const m=new T.Mesh(new T.PlaneGeometry(1,3.4),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(1.6),transparent:true,opacity:o,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=4;m.position.y=.012;S.add(m);return m},sL=strip('#ff1428',.42),sR=strip('#ffffff',.30);
const oL=new T.PointLight(0xfff4e6,0,40,1.3),pL=new T.PointLight(0xfff0e0,0,26,1.4),wL=new T.PointLight(0xff8a10,0,12,1.5);S.add(oL,pL,wL);
// ---------- Regen
const NRN=1500,RP=new Float32Array(NRN*6),RB=Array.from({length:NRN},()=>[rnd(),rnd(),rnd(),.7+rnd()*.6]),rge=new T.BufferGeometry();rge.setAttribute('position',new T.BufferAttribute(RP,3));const rain=new T.LineSegments(rge,new T.LineBasicMaterial({color:new T.Color(.75,.62,.66),transparent:true,opacity:.42,depthWrite:false,fog:false}));rain.frustumCulled=false;rain.renderOrder=9;S.add(rain);
const ND=1100,dm=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:0xffffff,roughness:.05,metalness:.2,emissive:0xffb0b8,emissiveIntensity:.3,envMapIntensity:2.5}),ND);dm.frustumCulled=false;S.add(dm);
const NS=420,sm0=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:new T.Color(5,1.7,.5)}),NS);sm0.frustumCulled=false;S.add(sm0);const SD=Array.from({length:NS},()=>{const a=rnd()*6.283,u=rnd();return{a,v:3+rnd()*15,y:1+rnd()*9,z:(rnd()-.5)*1.5,s:.012+rnd()*.03,l:.5+rnd()}});
const M4=new T.Matrix4(),V3=new T.Vector3(),Q4=new T.Quaternion(),S3=new T.Vector3(),X1=new T.Vector3(1,0,0),D3=new T.Vector3();

const HITS=[2.0,6.0,7.6,10.8,12.8,15.4,17.2,19.6,21.6,30.8,32.4,33.6,35.9],NEG=[2.0,12.8,17.2,21.6];
const hit=(t,t0,a=1)=>t>=t0?a*Math.exp(-(t-t0)*8):0;
const PULSE=t=>{t=((t%DUR)+DUR)%DUR;if((t>2&&t<4.4)||(t>12.8&&t<14.8&&0)||(t>21.6&&t<30.8)||t>37.4)return 0;return Math.exp(-((t/B)%1)*5)};
const ST=t=>keys(t,[[0,0],[2,2],[4.4,2.02],[6,-1.6],[12.8,5.2],[14.8,5.5],[15.4,4.0],[17.2,5.8],[19.5,6.1],[21.6,8.2],[29.6,8.26],[30.6,6.4],[30.8,6.4],[DUR,17.6]]);
const LOSS=[12.8,17.2];
const LZ=-1.9,XC=100;
function state(t){const o={shake:.01,flash:0,ui:{},bw:0,k:0,pz:LZ,yaw:0,crush:0};t=((t%DUR)+DUR)%DUR;if(t>DUR-.0001)t=DUR-.0001;const q=(a,b)=>prog(t,a,b),boom=(t0,a=.3)=>a*Math.exp(-(t-t0)*4)+.01;
const run=(Tc,c=XC)=>{const r=Tc-t;o.P=c-V*r;o.G=c+V*r;o.d=VC*r};const at=(d,c=XC)=>{o.P=c-d/2;o.G=c+d/2;o.d=d};
const pov=(f=58,l=0)=>{o.cam={p:[o.P-1.12,1.13,o.pz+.04],t:[o.P+20,.85,o.pz+l],f};o.wet=1};
const rel=(p,l,f)=>{o.cam={p:[o.P+p[0],p[1],o.pz+p[2]],t:[o.P+l[0],l[1],o.pz+l[2]],f}};
const orb=(a,d,h,ty,f,cx=XC)=>{o.cam={p:[cx+Math.cos(a)*d,h,LZ+Math.sin(a)*d],t:[cx,ty,LZ],f}};
o.life=3-(t>=LOSS[0])-(t>=LOSS[1]);o.hearts=t>=6||t<0;
if(t<2){o.k=1;run(2.03);pov(lerp(54,64,q(0,2)));o.speed=true;o.shake=.012+.02*q(0,2);o.hook=t;o.mb=1;o.glare=1}
else if(t<4.4){o.k=2;at(2.2-.1*q(2,4.4));o.frz=1;const a=lerp(1.95,1.05,sm(q(2,4.4)));orb(a,lerp(5.9,7.0,q(2,4.4)),lerp(.9,2.0,q(2,4.4)),.75,66);o.shake=boom(2,.10)*.9;o.glare=.35;o.ui=t<3.6?{big:'DU: 130',hot:t-2.4,w:1}:{big:'ER: 130',hot:t-3.6,w:1};if(t<2.4)o.ui={big:'STOPP!',hot:t-2,w:1}}
else if(t<6){o.k=3;at(2.2+286.7*sm(q(4.4,5.5)));pov(62);o.rw=t<5.5;o.speed=o.rw;o.glare=1;o.shake=.015;o.ui={big:'4 SEKUNDEN',hot:t-4.4,w:1}}
else if(t<7.6){o.k=4;o.P=40+V*(t-6)*.9;o.G=o.P+200;const e=q(6,7.6);rel([lerp(5.6,4.0,e),.55,lerp(2.6,1.9,e)],[-1.8,.7,0],56);o.speed=true;o.shake=.02;o.three=t-6}
else if(t<10.8){o.k=5;o.P=-10+V*(t-7.6);o.G=o.P+240;rel([-7.6,2.0,.9],[6,.8,.2],62);o.speed=true;o.shake=.015;o.like=t-7.6;o.glare=.6}
else if(t<12.8){run(12.8);o.speed=true;o.mb=1;o.glare=1;if(t<11.6){o.k=6;rel([-7.2,1.8,1.0],[8,.8,0],58);o.ui={big:'VERSUCH 1',hot:t-10.8,w:1};o.shake=.02}else{o.k=7;pov(lerp(56,66,q(11.6,12.8)));o.shake=.03;o.brk=1;o.ui={big:'BREMSEN!',hot:t-11.6,w:1}}}
else if(t<14.8){o.k=8;const e=t-12.8;o.x2=1;o.crush=.62*eo(e/1.1);at(0);o.cr=e;const a=lerp(1.75,1.35,q(12.8,14.8));orb(a,lerp(5.4,6.2,q(12.8,14.8)),1.35,.85,62);o.shake=boom(12.8,.3);o.spark=[e,XC,LZ];o.wrong=t-13.0}
else if(t<15.4){o.k=9;at(2.2+142*sm(q(14.8,15.35)));pov(60);o.rw=1;o.speed=true;o.glare=1;o.ui={big:'ZURÜCK!',hot:t-14.8,w:1}}
else if(t<17.2){run(17.2);o.speed=true;o.glare=1;o.mb=1;const s=sm(q(16.35,17.15));o.pz=LZ-1.95*s;o.yaw=.13*Math.sin(Math.PI*q(16.35,17.2));if(t<16.2){o.k=10;rel([lerp(3.8,3.0,q(15.4,16.2)),.6,2.1],[-2.2,.7,0],58);o.ui={big:'VERSUCH 2',hot:t-15.4,w:1}}else{o.k=11;o.cam={p:[o.P-7.4,2.2,LZ+1.4],t:[o.P+8,.7,LZ-.5],f:62};o.shake=.025;o.ui={big:'LINKS!',hot:t-16.2,w:1};if(t>16.95)o.spark=[(t-16.95)*.6,o.P-1,-4.6]}}
else if(t<19.5){o.k=12;const e=t-17.2;o.x2=1;o.off=1;o.crush=.55*eo(e/1.1);at(-.5);o.pz=-3.55;o.yaw=.28*eo(e/1.5);const a=lerp(1.15,.80,q(17.2,19.5));orb(a,lerp(5.8,6.6,q(17.2,19.5)),2.1,.7,60);o.shake=boom(17.2,.3);o.spark=[e,XC-.6,-4.3];o.wrong=t-17.4;o.wt='LEITPLANKE!'}
else if(t<21.6){run(21.63);o.speed=true;o.glare=1;o.mb=t>20.5;if(t<20.6){o.k=13;rel([lerp(3.4,2.7,q(19.5,20.6)),.62,lerp(-.5,.5,q(19.5,20.6))],[-1.5,.78,0],52);o.shake=.03;o.last=t-19.6;o.glare=0;o.mb=0}else{o.k=14;pov(lerp(56,68,q(20.6,21.6)));o.shake=.035}}
else if(t<29.6){at(2.2-.5*q(21.6,29.6));o.frz=1;o.still=1;o.glare=.3;o.shake=.002+.08*Math.exp(-(t-21.6)*5);
 if(t<23.8){o.k=15;const s=q(21.6,23.8);orb(lerp(2.35,1.25,sm(s)),lerp(4.6,5.6,s),lerp(.7,1.5,s),.75,60)}
 else if(t<25.1){o.k=16;const s=q(23.8,25.1);o.cam={p:[lerp(97.6,98.4,s),lerp(1.5,1.2,s),lerp(.9,.2,s)],t:[103,.8,-2.1],f:52}}
 else if(t<26.7){o.k=17;const s=eo(q(25.1,26.2));o.cam={p:[lerp(97,99.5,s),lerp(8,17,s),.4],t:[lerp(100.5,101,s),0,.4],f:50,top:1};o.sL=q(25.4,25.9);o.tag=[['GANZ LINKS',[104,0,-1.9],t-25.6]]}
 else{o.k=18;const s=sm(q(26.7,29.6));o.cam={p:[lerp(108.6,107.6,s),lerp(2.6,3.1,s),lerp(-.9,-.3,s)],t:[92,.4,lerp(-1.2,-.4,s)],f:58};o.sL=q(27.9,28.4);o.tag=[['SEINE RECHTE SPUR?',[101,2.6,-1.6],t-28.0]]}}
else if(t<30.8){o.k=19;at(1.7+110.3*sm(q(29.6,30.5)));o.rw=t<30.5;o.speed=o.rw;o.glare=1;o.chev=q(29.9,30.6);o.sR=o.chev;o.cam={p:[o.P-8,3.4,.2],t:[o.P+9,.4,.4],f:60};o.ui={big:'NACH RECHTS',hot:t-29.6,w:1};o.shake=.01}
else if(t<32.4){run(32.35);o.k=20;o.chev=1;o.sR=1;const s=sm(q(30.9,32.15));o.pz=lerp(LZ,1.95,s);o.yaw=-.12*Math.sin(Math.PI*q(30.9,32.15));o.speed=true;o.glare=1;o.mb=1;o.cam={p:[o.P-7.2,lerp(3.0,1.7,s),lerp(.2,1.3,s)],t:[o.P+9,.6,lerp(.4,.6,s)],f:62};o.shake=.02+.10*q(32,32.35);o.ui={big:'JETZT!',hot:t-30.8,w:1}}
else if(t<33.6){o.k=21;o.P=XC+V*(t-32.35);o.G=XC-V*(t-32.35);o.pz=1.95;o.d=-1;const e=q(32.4,33.6);o.cam={p:[o.P+lerp(5.2,4.2,e),.75,o.pz-lerp(1.2,2.2,e)],t:[o.P-3,.75,o.pz-.5],f:58};o.speed=true;o.shake=boom(32.4,.12);o.ui={big:'ÜBERLEBT!',hot:t-32.4,w:1};o.brk=1}
else if(t<37.4){const e=t-33.6;o.P=20+24*e-1.6*e*e;o.G=-400;o.pz=1.95;o.brk=1;o.blink=1;o.shake=.01;o.speed=t<35.9;
 if(t<34.5){o.k=22;rel([-6.2,1.0,-1.3],[-1,.75,0],54);o.ui={big:'WARNBLINKER',hot:t-33.6,w:1}}else if(t<35.9){o.k=23;o.signx=o.P+lerp(26,13,q(34.5,35.9));rel([-7,1.7,-.7],[12,3.0,.3],58);o.ui={big:'RUNTER HIER',hot:t-34.5,w:1}}else{o.k=24;rel([lerp(4.6,4.0,q(35.9,37.4)),1.0,-2.6],[-1.6,.7,0],56);o.big110=t-35.9}}
else if(t<39.4){o.k=25;const e=t-37.4;o.P=30+20*e;o.G=o.P+400;o.pz=LZ;o.shake=.004;rel([lerp(-8.6,-7.8,q(37.4,39.4)),2.2,1.2],[6,1.0,.4],56);o.calm=1;if(t>37.7)o.ui={big:'GESCHAFFT',w:1,soft:eo(q(37.7,38.0))}}
else{o.k=26;const e=t-DUR;o.P=XC-V*(2.03-e);o.G=XC+V*(2.03-e);o.d=VC*(2.03-e);pov(lerp(48,54,q(39.4,42)));o.shake=lerp(.002,.012,q(40.6,42));o.calm=t<40.4;o.glare=q(39.9,41.6);o.speed=t>41;o.mb=1;if(t<40.2)o.ui={big:'MOMENT...',w:1,hot:t-39.4}}
for(const h of HITS)o.flash=Math.max(o.flash,hit(t,h,h==2||h==12.8||h==17.2||h==21.6?.95:.42)*(t-h<.5));o.ab=o.still?0:Math.max(...HITS.map(h=>hit(t,h)),PULSE(t)*.14);return o}
const mod=(a,n)=>((a%n)+n)%n;
function pose(t){const o=state(t),p=PULSE(t),st=ST(t),cl=o.frz?1:0;
rg.color.set('#ff1428').lerp(new T.Color('#ffffff'),p*.35).multiplyScalar((o.still?1.2:1.7)+2.2*p);sky.material.uniforms.k.value=(o.still?.8:1)*(1+.9*p);S.fog.color.setRGB(.070,.006,.011).multiplyScalar((o.still?.8:1)*(1+.7*p));S.fog.near=20;S.fog.far=o.cam.top?300:170;S.environmentIntensity=.55;key.intensity=.9;key.color.set(0xffc8d0);
const G=!o.x2,gz=LZ;red.set({s:o.P,v:20,brake:!!o.brk},G);red.g.position.z=o.pz;red.g.rotation.y=o.yaw;red.bl.intensity=o.brk?7:1.6;red.fls.forEach(s=>s.visible=o.k!=1&&o.k!=3&&o.k!=7&&o.k!=9&&o.k!=14&&o.k!=26);if(!o.brk)red.fls.forEach(s=>s.scale.setScalar(.45));else red.fls.forEach(s=>s.scale.setScalar(.95));
wht.set({s:o.G,v:20,brake:false},G&&o.G>-300);wht.g.position.z=gz;wht.g.rotation.y=Math.PI;
ghost.visible=ghost2.visible=!!o.x2;if(o.x2){xu.crush.value=o.crush;xu.gain.value=1.25;ghost.position.set(XC+o.crush-(o.off?.6:0),0,o.pz);ghost.rotation.y=o.yaw;ghost2.position.set(XC-o.crush+(o.off?.1:0),0,gz);ghost2.rotation.y=Math.PI+(o.off?.12*o.crush:0)}
truck.visible=!o.x2&&o.k!=2&&!o.still&&o.k<20&&o.k!=19;truck.position.set(o.P-(o.k==1?20:13),0,1.95);if([4,10,13].includes(o.k))truck.position.x=o.P-9;
sign.visible=o.signx!=null;if(sign.visible)sign.position.x=o.signx;
chev.forEach((m,i)=>{m.visible=o.chev>0;if(m.visible){const a=clamp(o.chev*14-i),k=i/11;m.position.set(XC-52+i*4.6,.03,lerp(-1.6,1.95,sm(k*1.35)));m.rotation.z=-lerp(.55,.0,clamp(k*1.6));m.material.opacity=a*(.45+.55*Math.pow(.5+.5*Math.sin(t*14-i*.9),2))}});
sL.visible=o.sL>0;if(sL.visible){sL.scale.x=60*eo(o.sL);sL.position.x=104-30*eo(o.sL)*0;sL.position.z=LZ}sR.visible=o.sR>0;if(sR.visible){sR.scale.x=150;sR.position.x=XC+20;sR.position.z=1.9;sR.material.opacity=.07*o.sR}
oL.visible=pL.visible=true;oL.intensity=G&&o.G>-300&&o.d>0?70*(o.frz?.35:1):0;oL.position.set(o.G-4.5,1.3,gz);pL.intensity=G?34*(o.frz?.4:1):10;pL.position.set(G?o.P+5:XC,1.2,G?o.pz:LZ);const bk=o.blink&&(t/.4%1)<.5;wL.intensity=bk?22:0;wL.position.set(o.P-4.6,1,o.pz);o.bk=bk;
cam.up.set(0,1,0);if(o.cam.top)cam.up.set(1,0,0);
const c=o.cam,n=(a,b)=>(Math.sin(t*a)+Math.sin(t*b*1.7+1))*o.shake;cam.position.set(c.p[0]+n(71,53),Math.max(.25,c.p[1]+n(63,81)),c.p[2]+n(57,91));cam.fov=c.f;cam.clearViewOffset();cam.updateProjectionMatrix();cam.lookAt(c.t[0]+n(41,67)*.4,c.t[1],c.t[2]);
// Regen: haengt in der Luft, wenn die Zeit steht
rain.visible=!o.frz;if(rain.visible){const a=st,vx=o.speed?-V*.022:0;for(let i=0;i<NRN;i++){const[b0,b1,b2,s]=RB[i],x=cam.position.x-4+mod(b0*34-cam.position.x+4,34),y=mod(b1*9-a*9.5*s,9)-.1+(o.cam.top?0:0),z=cam.position.z-9+mod(b2*18-cam.position.z+9,18);RP.set([x,y,z,x+vx*s*.6,y+.26*s,z],i*6)}rge.attributes.position.needsUpdate=true}
dm.visible=!!o.frz;if(dm.visible){for(let i=0;i<ND;i++){const[b0,b1,b2,s]=RB[i],x=93+b0*15,y=mod(b1*4.2-st*9.5*s,4.2),z=-7+b2*11,r=.008+.012*(s-.7);const nr=Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z)<.7;M4.compose(V3.set(x,y,z),Q4.identity(),S3.set(nr?0:r,nr?0:r*1.9,nr?0:r));dm.setMatrixAt(i,M4)}dm.instanceMatrix.needsUpdate=true}
sm0.visible=!!o.spark;if(o.spark){const[e0,X,Z]=o.spark,e=e0<.12?e0*1.6:.19+(e0-.12)*.13;for(let i=0;i<NS;i++){const d=SD[i],vx=Math.cos(d.a)*d.v,vz=Math.sin(d.a)*d.v,vy=d.y-9.8*e,y=.65+d.y*e-4.9*e*e;D3.set(vx,vy,vz);const L=D3.length();D3.normalize();Q4.setFromUnitVectors(X1,D3);const k=y<0?0:clamp(1.5-e0/2.6);M4.compose(V3.set(X+vx*e,y,Z+d.z+vz*e),Q4,S3.set(L*.022*d.l*k+.01*k,d.s*.45*k,d.s*.45*k));sm0.setMatrixAt(i,M4)}sm0.instanceMatrix.needsUpdate=true}
sky.position.copy(cam.position);const kx=o.x2?XC:o.k==2||o.still?XC:o.P-1.5;key.target.position.set(kx,0,0);key.position.set(kx-4,14,-5);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8});key.shadow.camera.updateProjectionMatrix();return o}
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
function like(e){const inn=1-Math.pow(1-clamp(e/.18),3),f=e>1.32,h=f?1+.5*Math.exp(-(e-1.32)*7):1,fo=e>.78,b=fo?1+.22*Math.exp(-(e-.78)*7):1;const x=W/2;
 heart(x,560,1.9*inn*h,f);if(f)for(let i=0;i<9;i++){const k=clamp((e-1.32)/.5),a=i/9*6.283;g.globalAlpha=1-k;heart(x+Math.cos(a)*(170+230*k),560+Math.sin(a)*(170+230*k),.34,true);g.globalAlpha=1}
 g.save();g.translate(x,960);g.scale(inn*b,inn*b);g.shadowColor=RED;g.shadowBlur=fo?20:70;g.fillStyle=fo?'#fff':RED;g.beginPath();g.roundRect(-300,-88,600,176,88);g.fill();g.shadowBlur=0;text(fo?'GEFOLGT':'+ FOLGEN',fo?-36:0,44,128,fo?'#14060a':'#fff');if(fo){g.strokeStyle=RED;g.lineWidth=18;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(168,2);g.lineTo(194,30);g.lineTo(242,-32);g.stroke()}g.restore()}


const cross=(x,y,s,e)=>{const a=eo(e/.10),b=eo((e-.08)/.10);g.save();g.translate(x,y);g.lineCap='round';for(const[w,c]of[[86,'rgba(10,0,2,.9)'],[54,RED]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();if(a>0){g.moveTo(-s,-s);g.lineTo(-s+2*s*a,-s+2*s*a)}if(b>0){g.moveTo(s,-s);g.lineTo(s-2*s*b,-s+2*s*b)}g.stroke()}g.restore()};

function hearts(o,t,Y=165,sc=.72,gap=190){for(let i=0;i<3;i++){const x=W/2+(i-1)*gap,alive=i<o.life,li=2-i,T0=LOSS[li],e=T0!=null?t-T0:-1;let s=sc*(1+(alive?.10*PULSE(t):0));if(alive&&o.life==1)s*=1+.16*Math.exp(-((t*1.7)%1)*5);if(!alive&&e>=0&&e<.9){const k=e/.9;for(const d of[-1,1]){g.save();g.globalAlpha=1-k;g.translate(x+d*(20+90*k),Y+260*k*k);g.rotate(d*.7*k);g.beginPath();g.rect(d<0?-160:0,-170,160,340);g.clip();heart(0,0,sc*(1+.5*Math.exp(-e*8)),true);g.restore()}}if(alive)heart(x,Y,s,true);else{g.save();g.globalAlpha=.35;heart(x,Y,sc*.9,false);g.restore()}}}
function glareD(o,t){if(!o.glare||o.x2||o.G<-300)return;const d=Math.hypot(o.G-cam.position.x);if(o.G<cam.position.x)return;g.save();g.globalCompositeOperation='lighter';for(const z of[-.55,.55]){const p=P([o.G-.05,.64,LZ+z]);if(p[2]>1)continue;const r=Math.min(620,2600/Math.max(1.5,d)+34)*(o.frz?.55:1),a=Math.min(1,o.glare*(o.frz?.9:1));let q=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.12,`rgba(255,246,238,${a*.7})`);q.addColorStop(.4,`rgba(255,200,190,${a*.18})`);q.addColorStop(1,'rgba(255,150,150,0)');g.fillStyle=q;g.fillRect(p[0]-r,p[1]-r,2*r,2*r);const L=r*2.6;q=g.createLinearGradient(p[0]-L,0,p[0]+L,0);q.addColorStop(0,'rgba(255,60,70,0)');q.addColorStop(.5,`rgba(255,225,225,${a*.55})`);q.addColorStop(1,'rgba(255,60,70,0)');g.fillStyle=q;const h=3+r*.02;g.fillRect(p[0]-L,p[1]-h/2,2*L,h)}g.restore()}
function blinkD(o){if(!o.bk)return;g.save();g.globalCompositeOperation='lighter';for(const x of[-4.25,-.15])for(const z of[-.72,.72]){const p=P([o.P+x,.68,o.pz+z]);if(p[2]>1)continue;const d=cam.position.distanceTo(new T.Vector3(o.P+x,.68,o.pz+z)),r=900/Math.max(2,d);const q=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);q.addColorStop(0,'rgba(255,210,120,.95)');q.addColorStop(.2,'rgba(255,140,20,.6)');q.addColorStop(1,'rgba(255,90,0,0)');g.fillStyle=q;g.fillRect(p[0]-r,p[1]-r,2*r,2*r)}g.restore()}
const WD=Array.from({length:46},()=>[rnd(),rnd(),8+rnd()*rnd()*34,rnd()]);
function lens(o,t){if(!o.wet)return;const st=ST(t);g.save();for(const[a,b,r,s]of WD){const x=a*W+Math.sin(b*40)*8,y=mod(b*H-st*(20+90*s)+0,H),q=g.createRadialGradient(x-r*.3,y-r*.35,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.38)');q.addColorStop(.5,'rgba(255,190,190,.10)');q.addColorStop(.85,'rgba(20,0,4,.20)');q.addColorStop(1,'rgba(255,220,220,.22)');g.fillStyle=q;g.beginPath();g.ellipse(x,y,r*.85,r,0,0,7);g.fill()}g.restore()}
function hud(T0,o){const t=T0;const u=o.ui,cx=W/2;const by=600,size=u.big?Math.min(430,900/(u.big.length*.42)):430;if(o.run==null||o.late!=null)g.drawImage(vig,0,0);if(o.crack!=null)crack(o.crack);if(o.lost!=null){}if(o.like!=null)like(o.like);glareD(o,t);blinkD(o);lens(o,t);
if(o.hook!=null){const e=o.hook,z=1+.05*Math.exp(-((e/.4)%1)*4);g.save();g.translate(W/2,400);g.scale(z,z);big('GEISTER',0,60,362,'#fff');g.restore();g.save();g.translate(W/2,1550);g.scale(z,z);big('FAHRER!',0,60,362,'#fff');g.restore()}
if(o.d>0&&(o.hook!=null||[6,7,9,10,11,14,19,20].includes(o.k)||o.k==3)){pill(Math.max(0,Math.round(o.d))+' M',W/2,o.hook!=null?1755:1650,120,o.d<60?RED:'#fff',o.d<60?'#fff':'#14060a')}
if(o.three!=null){const e=o.three;big('3 LEBEN',W/2,560,330,'#fff');for(let i=0;i<3;i++){const k=(e-.10-i*.3)/.16;if(k>0)heart(W/2+(i-1)*300,790,1.15*eo(k)*(1+.35*Math.exp(-Math.max(0,k-1)*2)),true)}}
if(o.wrong!=null&&o.wrong>0){const e=o.wrong,z=1+.28*Math.exp(-e*9);g.save();g.globalAlpha=1-clamp((e-.55)/.2);if(e<.75)cross(W/2,960,230,e);g.restore();g.save();g.translate(W/2,560);g.scale(z,z);big(o.wt&&e>.9?o.wt:'FALSCH!',0,0,o.wt&&e>.9?230:310,'#fff');g.restore()}
if(o.last!=null&&o.last>0){const z=1+.4*Math.exp(-o.last*8);g.save();g.translate(W/2,520);g.scale(z,z);big('LETZTES',0,60,310,'#fff');big('LEBEN!',0,345,310,'#fff');g.restore()}
if(o.big110!=null){const z=1+.4*Math.exp(-o.big110*8);g.save();g.translate(W/2,660);g.scale(z,z);big('110',0,0,480,'#fff');g.restore();pill('POLIZEI ANRUFEN',W/2,770,96,'#fff','#14060a')}
if(o.tag)for(const[s,q0,e]of o.tag)if(e>0){const p=P(q0),k=eo(e/.2);g.save();g.globalAlpha=k;g.translate(clamp(p[0],W/2-120,W/2+120),p[1]);g.scale(k,k);pill(s,0,0,100,RED,'#fff');g.restore()}
if(o.hearts&&o.three==null&&!o.calm&&o.k!=26)hearts(o,t);if(o.fake!=null){const k=o.fake;big('NOCH',W/2,640,430,'#fff');big('NICHT!',W/2,1010,430,'#fff')}if(o.tap!=null){for(let i=0;i<3;i++){const k=((o.tap/.8+i/3)%1);g.strokeStyle=`rgba(255,255,255,${(1-k)*.9})`;g.lineWidth=16*(1-k)+3;g.beginPath();g.arc(W/2,960,50+k*250,0,7);g.stroke()}g.fillStyle='#fff';g.beginPath();g.arc(W/2,960,46+10*Math.sin(o.tap*16),0,7);g.fill()}if(o.lab!=null){for(const[x,s,c,f,t0]of[[V5/2,'14 M SCHRECK',RED,'#fff',.05],[V5+BR/2,'12 M BREMSEN','#fff','#14060a',.3]]){const k=eo((o.lab-t0)/.15);if(k>0){const p=P([x,0,5.4]);g.globalAlpha=k;pill(s,p[0],p[1]+50,66,c,f);g.globalAlpha=1}}}if(o.late!=null){const e=t,sc=t<IMP?1:1+.12*Math.exp(-(t-IMP)*9);g.save();g.translate(W/2,900);g.scale(sc,sc);big('ZU',0,-370,560,'#fff');big('SPÄT!',0,780,540,'#fff');g.restore()}
 // große Zahl
 if(u.big==null){}else{let sc=1;if(u.cnt)sc=1+.45*Math.pow(1-u.cs,6);else if(u.hot!=null)sc=1+(u.big.length>3?.14:.7)*Math.exp(-u.hot*7);else if(u.pulse)sc=1+.05*Math.exp(-((t/B)%1)*5);
 if(u.soft!=null)g.globalAlpha=u.soft;g.save();g.translate(cx,by-size*.34);g.scale(sc,sc);g.shadowColor=u.hot!=null||u.cnt?'rgba(255,20,40,.95)':'rgba(0,0,0,.6)';g.shadowBlur=u.hot!=null||u.cnt?60:30;text(u.big,0,size*.34,size,u.hot!=null&&!u.w?RED:'#fff');g.restore()}
 if(u.sub){g.font='92px Bebas';pill(u.sub,cx,by+112,92,'#fff','#14060a')};g.globalAlpha=1;
 if(u.q&&!u.cnt)text(0?'':'AUS WELCHEM STOCK?',cx,150,!o.hook?84:80,'#fff');
 if(u.cnt){g.lineWidth=14;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.arc(cx,by-size*.34,190,0,7);g.stroke();g.strokeStyle=RED;g.beginPath();g.arc(cx,by-size*.34,190,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u.cs));g.stroke()}
 if(u.title)text('AUTOBAHN',cx,150,100,'#fff');
 if(u.react!=null){const w=560,x=cx-w/2,y=by+108;g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.roundRect(x,y,w,20,10);g.fill();if(u.react>.02){g.fillStyle=RED;g.beginPath();g.roundRect(x,y,w*u.react,20,10);g.fill()}text('SCHRECKSEKUNDE',cx,y+78,52,'#fff')}
 if(u.slow)pill('ZEITLUPE',cx,by+132,58,'#fff','#14060a');if(u.pill)pill(u.pill,cx,by+140,70,'#fff','#14060a');if(u.first!=null){g.globalAlpha=eo(u.first/.15);pill('ERSTES AUTO: 1886',cx,900,104,RED,'#fff');g.globalAlpha=1}if(u.brake)pill('BREMST',cx,by+132,58,RED,'#fff');if(u.stop)pill('STEHT',cx,by+132,58,'#fff','#14060a');
 // Untertitel
 const c=CAP.find(c=>T0>=c.a&&T0<c.b);if(c&&o.hook==null&&o.big110==null&&!(o.wrong!=null&&o.wrong<.5)&&!(o.last!=null)&&!(o.three!=null&&0)){const S0=138;g.font=`${S0}px Bebas`;const ws=c.w.map(w=>w[0].toUpperCase()),sp=32,wd=ws.map(w=>g.measureText(w).width);let L=[[]],x=0;ws.forEach((w,i)=>{if(x&&x+wd[i]>920){L.push([]);x=0}L[L.length-1].push(i);x+=wd[i]+sp});const kk=clamp((T0-c.a)/.13),pop=1+(c.w.reduce((a,w)=>a+w[0].length,0)>=11?.10:.38)*Math.pow(1-kk,2)-.0*kk,rot=(CAP.indexOf(c)%2?1:-1)*(.035*(1-kk)+.012);
 g.save();const st=T0>21.7&&T0<29.5||T0>37.5&&T0<41.99;g.translate(cx,1400);g.rotate(st?0:rot);g.scale(st?.72:pop,st?.72:pop);if(st)g.globalAlpha=.9*prog(T0,c.a,c.a+.35);L.forEach((l,j)=>{let X=-(l.reduce((s,i)=>s+wd[i],0)+sp*(l.length-1))/2;const y=(j-(L.length-1)/2)*142+46;for(const i of l){const on=T0>=c.w[i][1]-.03,act=on&&(i==ws.length-1||T0<c.w[i+1][1]-.03);if(act&&!st){const bw=wd[i]+36;g.fillStyle='#f01428';g.beginPath();g.roundRect(X-18,y-118,bw,136,20);g.fill()}g.lineJoin='round';g.lineWidth=24;g.strokeStyle='rgba(10,0,2,.9)';g.font=`${S0}px Bebas`;g.textAlign='left';if(!act||st)g.strokeText(ws[i],X,y);g.fillStyle=on?'#fff':'#a89a9c';g.fillText(ws[i],X,y);X+=wd[i]+sp}});g.restore()}
 if(o.rew>0){text('ZURÜCK',cx,1010,150,'#fff');g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
 if(o.flash>.01){g.fillStyle=`rgba(255,235,235,${Math.min(.92,o.flash)})`;g.fillRect(0,0,W,H)}}
window.STATE=state;window.frame=(f,sub=1,q=.93)=>{const t=f/30;let o=state(t);if(sub==0)sub=o.mb?5:1;
for(let i=0;i<sub;i++){const tt=Math.min(DUR-1e-4,t+i/sub/90);pose(state(tt).k==o.k?tt:t);comp.render();g.globalAlpha=1/(i+1);g.drawImage(R.domElement,0,0)}g.globalAlpha=1;o=pose(t);cam.updateMatrixWorld();fx(t,o);
if(o.rw){g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
hud(t,o);if(NEG.some(h=>t-h>=.032&&t-h<.066)){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}return out.toDataURL('image/jpeg',q)};
window.OUT=JSON.stringify(PHYS);
