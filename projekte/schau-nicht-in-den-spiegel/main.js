import * as T from 'three';
import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
import{EffectComposer}from'three/examples/jsm/postprocessing/EffectComposer.js';
import{RenderPass}from'three/examples/jsm/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/examples/jsm/postprocessing/OutputPass.js';
import CAP from'./captions.json';
const W=1080,H=1920,DUR=44.0,B=.4,D1=18.4;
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
// ---------- Landstrasse im Wald
const mod=(a,n)=>((a%n)+n)%n;
const hw=new T.Group();S.add(hw);for(let x=-150;x<262;x+=9)flat(hw,x,0,4,.14,paint);for(const z of[-3.6,3.6])flat(hw,55,z,420,.16,paint);
const dk=std(0x140a0d,.6,.3),rfl=glow('#ff1428',2.2);GM.length=0;
for(let x=-150;x<262;x+=12)for(const z of[-4.6,4.6]){add(hw,new T.BoxGeometry(.10,1,.10),std(0xb8b0b2,.7),[x,.5,z]).castShadow=false;add(hw,new T.BoxGeometry(.12,.14,.12),rfl,[x,.82,z]).castShadow=false}
{const q=new T.InstancedMesh(new T.ConeGeometry(1.7,7.5,7),std(0x12080b,1,0,true),520),st=new T.InstancedMesh(new T.CylinderGeometry(.16,.22,3,7),std(0x1a0c0e,1),520),M=new T.Matrix4(),Z=new T.Quaternion();for(let i=0;i<520;i++){const s=.8+rnd()*1.1,x=-150+rnd()*412,z=(i%2?1:-1)*(7.5+rnd()*rnd()*20);M.compose(new T.Vector3(x,4.6*s,z),Z,new T.Vector3(s,s,s));q.setMatrixAt(i,M);M.compose(new T.Vector3(x,1,z),Z,new T.Vector3(s,1,s));st.setMatrixAt(i,M)}hw.add(q,st)}
wht.g.rotation.y=0;
// ---------- Die Gestalt
const fT=cv(512,512,(g,w,h)=>{const q=g.createRadialGradient(256,250,40,256,256,270);q.addColorStop(0,'#e9dfdc');q.addColorStop(.6,'#b8a8a6');q.addColorStop(1,'#1a0c0e');g.fillStyle=q;g.fillRect(0,0,w,h);g.filter='blur(7px)';g.fillStyle='#050102';for(const x of[166,346]){g.beginPath();g.ellipse(x,205,58,72,x<256?.18:-.18,0,7);g.fill()}g.filter='blur(3px)';g.beginPath();g.moveTo(120,335);g.quadraticCurveTo(256,470,392,335);g.quadraticCurveTo(256,400,120,335);g.fill();g.filter='blur(4px)';g.strokeStyle='rgba(40,8,12,.6)';g.lineWidth=5;for(const x of[166,346]){g.beginPath();g.moveTo(x,270);g.lineTo(x+(x<256?-8:8),380);g.stroke()}g.filter='none';g.strokeStyle='rgba(225,210,205,.55)';g.lineWidth=3;for(let x=150;x<380;x+=17){const y=352+38*(1-Math.pow((x-256)/136,2));g.beginPath();g.moveTo(x,y-14);g.lineTo(x,y+18);g.stroke()}});
const rimU={r:{value:.5},c:{value:new T.Color('#ff3040')}};
const cloak=new T.ShaderMaterial({uniforms:rimU,side:T.DoubleSide,vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float r;uniform vec3 c;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(vec3(.004,.001,.002)+c*f*r,1.);}'});
const faceM=new T.MeshStandardMaterial({map:fT,roughness:.8,emissiveMap:fT,emissive:0xffc8c0,emissiveIntensity:.12}),eyeM=new T.MeshBasicMaterial({color:0});
const LK=(()=>{const g=new T.Group(),h=grp(g);add(h,new T.SphereGeometry(.185,30,22),cloak,[-.035,.02,0],[0,0,.12],[1,1.28,.98]);add(h,new T.TorusGeometry(.142,.034,12,36),cloak,[.10,.005,0],[0,Math.PI/2,0],[1,1.27,1]);
const f=add(h,new T.SphereGeometry(.150,40,30,Math.PI-1.0,2.0,.55,2.05),faceM,[.052,0,0],[0,0,0],[1,1.12,.9]);f.castShadow=false;
for(const z of[-.048,.048])add(h,new T.SphereGeometry(.0115,12,10),eyeM,[.188,.028,z]).castShadow=false;
add(g,new T.CapsuleGeometry(.17,.30,8,22),cloak,[-.06,-.36,0],[Math.PI/2,0,0],[1,1,1.05]);add(g,new T.CylinderGeometry(.20,.27,.36,24),cloak,[-.06,-.54,0]);
const sk0=std(0xb8a8a4,.8),hs=[-1,1].map(s=>{const q=grp(g,[.26,-.30,s*.27]);add(q,new T.SphereGeometry(.045,14,10),sk0,[0,0,0],[0,0,0],[.8,1,1]);for(let i=0;i<4;i++){const z=(i-1.5)*.026;add(q,new T.CapsuleGeometry(.0095,.075,4,8),sk0,[.035,.045-.004*Math.abs(i-1.5),z],[0,0,-.9]);add(q,new T.CapsuleGeometry(.008,.05,4,8),sk0,[.082,.05-.004*i%2,z],[0,0,-2.4])}add(q,new T.CylinderGeometry(.036,.06,.42,12),cloak,[-.18,-.09,0],[0,0,-1.1]);return q});S.add(g);return{g,h,hs}})();
// ---------- Der Fahrer von hinten
const MAN=(()=>{const g=new T.Group(),cl=std(0x2a2226,.8),sk1=std(0xc09888,.7),jn=std(0x1a1c28,.8),J={};const b=grp(g,[0,.92,0]);add(b,new T.CapsuleGeometry(.17,.36,8,20),cl,[0,.30,0],[0,0,0],[.8,1,1.2]);add(b,new T.SphereGeometry(.115,24,18),sk1,[.03,.74,0],[0,0,0],[1,1.2,.9]);add(b,new T.SphereGeometry(.122,24,18),std(0x120a08,.9),[-.022,.79,0],[0,0,0],[1.02,1.05,.95]);const wh=std(0xf4ecec,.4),bk=std(0x100404,.6);for(const s of[-1,1]){add(b,new T.SphereGeometry(.023,16,12),wh,[.122,.765,s*.040]);add(b,new T.SphereGeometry(.0105,12,8),bk,[.142,.765,s*.040]);add(b,new T.BoxGeometry(.012,.010,.045),bk,[.137,.805,s*.042],[s*-.25,0,0])}add(b,new T.ConeGeometry(.017,.05,10),sk1,[.148,.735,0]);const mo=add(b,new T.SphereGeometry(.030,16,12),bk,[.123,.680,0],[0,0,0],[.6,1,1]);J.mo=mo;for(const s of[-1,1]){const a=grp(b,[0,.50,s*.24]);add(a,new T.CapsuleGeometry(.055,.24,6,12),cl,[0,-.15,0]);const e=grp(a,[0,-.31,0]);add(e,new T.CapsuleGeometry(.045,.22,6,12),cl,[0,-.13,0]);const hd=grp(e,[0,-.32,0]);add(hd,new T.SphereGeometry(.042,12,10),sk1,[0,0,0],[0,0,0],[.55,1,1]);for(let i=0;i<4;i++)add(hd,new T.CapsuleGeometry(.010,.06,4,8),sk1,[0,-.065,(i-1.5)*.023],[(i-1.5)*-.12,0,0]);add(hd,new T.CapsuleGeometry(.010,.04,4,8),sk1,[0,-.02,-s*.05],[s*.8,0,0]);const l=grp(b,[0,.02,s*.10]);add(l,new T.CapsuleGeometry(.078,.30,6,12),jn,[0,-.21,0]);const k=grp(l,[0,-.44,0]);add(k,new T.CapsuleGeometry(.06,.30,6,12),jn,[0,-.20,0]);add(k,new T.BoxGeometry(.26,.08,.10),dk,[.05,-.43,0]);J[s]={a,e,l,k}}S.add(g);
return{g,b,run(p){for(const s of[-1,1]){const w=Math.sin(p)*s,j=J[s];j.l.rotation.z=.9*w;j.k.rotation.z=-.7-.7*Math.sin(p*1+s*1.5+1);j.a.rotation.z=-.9*w;j.e.rotation.z=1.4}b.rotation.z=-.22;b.position.y=.92+.05*Math.abs(Math.cos(p))},bang(k){J.mo.scale.y=.5+1.3*k;b.position.y=.92;for(const s of[-1,1]){const j=J[s];j.l.rotation.z=0;j.k.rotation.z=0;j.a.rotation.z=2.1+(s>0?.25*k:0);j.e.rotation.z=.5}b.rotation.z=-.10;b.position.y=.92}}})();
const GLS=new Set();red.real.traverse(m=>{if(m.isMesh&&m.material&&(m.material.transparent||/Transp/.test(m.material.name)))GLS.add(m.material)});GLS.forEach(m=>m.userData.r0=[m.roughness,m.metalness]);
// ---------- Licht
const flT=cv(512,512,(c,w)=>{const q=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.10,'rgba(255,250,244,.85)');q.addColorStop(.32,'rgba(255,205,190,.22)');q.addColorStop(1,'rgba(255,120,120,0)');c.fillStyle=q;c.fillRect(0,0,w,w)});
const spr=(o=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map:flT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:o}));s.renderOrder=12;S.add(s);return s};
const HL=[-.55,.55].map(()=>spr()),OWN=[-.55,.55].map(()=>spr(.6));
const beamM=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,uniforms:{a:{value:.3}},vertexShader:'varying float k;varying vec3 n;varying vec3 v;void main(){k=clamp(position.x/16.,0.,1.);vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float a;varying float k;varying vec3 n;varying vec3 v;void main(){float d=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.93,.88)*a*pow(1.-k,2.2)*pow(d,2.4),1.);}'});
const beams=[-.55,.55].map(()=>{const q=new T.CylinderGeometry(1.5,.07,16,32,1,true);q.rotateZ(-Math.PI/2);q.translate(8,0,0);const m=new T.Mesh(q,beamM);m.renderOrder=11;S.add(m);return m});
const fwd=new T.SpotLight(0xfff0e4,0,70,.55,.7,1.1),rear=new T.SpotLight(0xfff4ea,0,60,.5,.6,1.1),cab=new T.PointLight(0xff3040,0,3,1.2),hb=new T.PointLight(0xfff0e6,0,9,1.2),frt=new T.PointLight(0xffd8d0,0,3,1.3);S.add(fwd,fwd.target,rear,rear.target,cab,hb,frt);
// Reifenqualm
const smT=cv(256,256,(c,w)=>{const q=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'rgba(255,225,225,.5)');q.addColorStop(.5,'rgba(230,180,185,.2)');q.addColorStop(1,'rgba(200,120,130,0)');c.fillStyle=q;c.fillRect(0,0,w,w)});
const SMK=Array.from({length:34},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:smT,transparent:true,depthWrite:false}));s.renderOrder=10;S.add(s);s.userData=[rnd(),rnd(),rnd(),rnd()];return s});
window.PHYS={};
// ---------- Ablauf
const HITS=[1.2,2.0,5.6,8.8,9.6,10.8,11.6,12.4,13.2,14.4,17.6,26.4,29.2,33.2,37.6,39.4],NEG=[1.2,8.8,17.6,26.4];
const hit=(t,t0,a=1)=>t>=t0?a*Math.exp(-(t-t0)*8):0;
const PULSE=t=>{t=((t%DUR)+DUR)%DUR;if(t<2||(t>17.4&&t<27.5)||t>41.2)return 0;return Math.exp(-((t/B)%1)*5)};
const BL=[[8.8,.34],[9.2,.4],[11.6,.3],[12.0,.3],[12.4,.4],[13.2,.34],[13.6,.5],[29.2,.5],[29.8,.5],[30.4,1.1]];
const HIB=t=>{for(const[a,d]of BL)if(t>=a&&t<a+d)return 1;return 0};
function state(t){const o={shake:.008,flash:0,ui:{},k:0,pz:1.8,yaw:0,fig:0,eye:0,gap:9,v:27,hi:0,own:1,cabI:.5};t=((t%DUR)+DUR)%DUR;if(t>DUR-1e-4)t=DUR-1e-4;const q=(a,b)=>prog(t,a,b),boom=(t0,a=.3)=>a*Math.exp(-(t-t0)*4)+.01;
o.P=20+o.v*mod(t,4);const V0=(v,t0,x=20)=>{o.v=v;o.P=x+v*(t-t0)};
const pov=(f=70)=>{o.cam={c:1,p:[-2.12,1.08,-.10],t:[-1.2,.93,-.06],f}};
const rel=(p,l,f)=>{o.cam={p:[o.P+p[0],p[1],o.pz+p[2]],t:[o.P+l[0],l[1],o.pz+l[2]],f}};
const mir=(y,w,h,z=1,p=[-1.55,1.17,.02],l=[-4.3,.98,.02],f=88)=>{o.mir={y,w,h,z,p,l,f}};
o.hi=HIB(t);
if(t<2||t>=41.2){const e=t<2?t:t-DUR;o.k=1;o.v=27;o.P=140+27*e;pov(70);o.gap=t<2?lerp(24,13,q(0,2)):60;o.hideW=t>=41.2&&t<42.6;if(e<0&&t>42.6)o.gap=lerp(46,24,q(42.6,44));const g=sm(prog(e,-1.6,1.2));mir(lerp(560,900,g),lerp(900,1060,g),lerp(330,640,g),lerp(1.0,1.45,g));o.fig=e<.55?0:.30*sm(prog(e,.55,1.05));if(e>=1.2){o.fig=lerp(.45,1,eo((e-1.2)/.12));o.eye=1;o.lunge=.35*eo((e-1.2)/.5)}if(e>=0)o.hook=e;o.shake=e<1.2?.006:boom(1.2,.12);o.still=e<0;o.cabI=.9}
else if(t<3.6){o.k=2;V0(27,2);o.gap=26;const e=q(2,3.6);rel([lerp(7.5,6.2,e),lerp(1.5,1.1,e),lerp(-3.6,-3.0,e)],[-4,.9,.6],50);o.speed=true;o.ui={big:'NACHTS.',hot:t-2,w:1};if(t>2.8)o.ui={big:'ALLEIN?',hot:t-2.8,w:1};o.shake=.015}
else if(t<5.6){o.k=3;V0(30,3.6);const e=q(3.6,5.6);o.gap=lerp(5.5,2.6,sm(e));rel([lerp(-1.2,-2.4,e),.8,lerp(-3.9,-3.3,e)],[-7,.7,.2],60);o.speed=true;o.ui={big:'WER IST DAS?',hot:t-3.6,w:1};o.shake=.02}
else if(t<8.8){o.k=4;V0(30,5.6);o.gap=9;pov(72);o.like=t-5.6;mir(236,760,290,1.0);o.fig=.80*sm(prog(t,6.9,7.45))*(1-sm(prog(t,8.25,8.5)));o.eye=.0;o.shake=.010}
else if(t<9.6){o.k=5;V0(32,8.8);o.gap=7;pov(70);mir(900,1060,640,1.35);o.fig=t<8.95?.72:.72*(1-eo((t-8.95)/.22));o.shake=boom(8.8,.08);o.nocap=0;o.topt=['FERNLICHT!',t-8.8]}
else if(t<10.8){o.k=6;const e=q(9.6,10.8);V0(44,9.6);o.gap=lerp(9,20,eo(e));rel([-6.6,.55,-1.4],[4,1.0,.1],66);o.speed=true;o.mb=1;o.shake=.03;o.spd=lerp(100,160,sm(e))}
else if(t<11.6){o.k=7;V0(46,10.8);o.gap=lerp(16,5,sm(q(10.8,11.6)));o.cam={p:[o.P-4.3-o.gap+3.6,.45,o.pz-1.1],t:[o.P-4.3-o.gap-1.5,.72,o.pz+.1],f:64};o.speed=true;o.shake=.035;o.ui={big:'ER AUCH!',hot:t-10.8,w:1}}
else if(t<12.8){o.k=8;V0(46,11.6);o.gap=5;pov(70);mir(900,1060,640,1.35);const u=[11.6,12.0,12.4].filter(a=>t>=a).pop();o.fig=.66*(1-eo((t-u-.06)/.2));if(t>12.25&&t<12.4)o.fig=.5*eo((t-12.25)/.14);o.shake=boom(u,.09);o.topt=['WIEDER!',t-u]}
else if(t<14.4){o.k=9;V0(46,12.8,10);const e=q(12.8,14.3);o.gap=lerp(4,.45,sm(e));const a=lerp(-3.8,-3.0,e);rel([lerp(-3.0,-4.6,e),lerp(1.1,.8,e),a],[-4.5,.65,0],64);o.speed=true;o.mb=1;o.shake=.04;o.dst=o.gap}
else if(t<15.6){o.k=10;const e=t-14.4,s=46*.35*(1-Math.exp(-e*3.2));o.P=40+s*1.4;o.v=0;o.gap=3.2;o.brk=1;o.smk=e;rel([lerp(4.6,3.6,q(14.4,15.6)),.55,lerp(-2.6,-2.1,q(14.4,15.6))],[-2.2,.75,0],60);o.shake=.06*Math.exp(-e*2.5)+.004;o.ui={big:'STOPP!',hot:t-14.4,w:1};o.speed=e<.4}
else if(t<17.6){o.P=70;o.v=0;o.gap=5.5;o.brk=1;const e=t-15.6;if(t<16.6){o.k=11;o.man={x:o.P-9.6+.9*eo(e/.9),z:o.pz-1.35,m:'st'};o.cam={p:[o.P-3.2,.9,o.pz-2.3],t:[o.P-10,.95,o.pz-.7],f:50};o.ui={big:'ER STEIGT AUS',hot:t-15.6,w:1};o.shake=.006}else{o.k=12;const r=q(16.6,17.6);o.man={x:lerp(o.P-8.7,o.P-2.4,r),z:o.pz-lerp(1.45,1.5,r),m:'run',p:(t-16.6)*17};o.cam={p:[o.P-1.2,1.0,o.pz-1.75],t:[o.P-8,1.05,o.pz-1.35],f:lerp(56,66,r)};o.shake=.02+.03*r;o.mb=1}}
else if(t<22.4){o.P=70;o.v=0;o.gap=5.5;o.still=1;o.own=.5;
 if(t<20.2){o.k=13;const e=q(17.6,20.2);o.man={x:o.P-1.98,z:o.pz-1.32,m:'bang',b:1};o.cam={c:1,p:[lerp(-1.80,-1.84,e),1.10,lerp(.30,.14,e)],t:[-1.98,1.10,-1.2],f:lerp(60,50,e)};o.shake=boom(17.6,.09);if(t>17.9)o.shake=.002;o.hand=1;o.cabI=.35}
 else{o.k=14;const e=sm(q(20.2,22.4));o.man={x:o.P-1.98,z:o.pz-1.32,m:'bang',b:1};pov(70);mir(lerp(420,900,e),lerp(700,1060,e),lerp(260,640,e),lerp(1,1.45,e));o.shake=.002;o.cabI=.35}}
else if(t<26.4){o.P=70;o.v=0;o.gap=5.5;o.still=1;o.k=15;const e=q(22.4,26.4);pov(70);const g=sm(q(22.4,24.2));mir(lerp(900,960,g),lerp(1060,1080,g),lerp(640,1920,g),lerp(1.45,1.0,g),[-1.6,1.17,.02],[-4.3,lerp(.98,1.0,g),.02],lerp(88,lerp(66,46,q(24.2,26.4)),g));o.full=g>.999;o.fig=.86*sm(q(23.0,25.4));o.eye=sm(q(24.9,25.3));o.tilt=.35*sm(q(25.4,26.1));o.shake=.001;o.cabI=.30;o.slow=1}
else if(t<27.6){o.P=70;o.v=0;o.gap=5.5;o.k=16;const e=t-26.4;o.cam={c:1,p:[-1.75,1.16,0],t:[-4.3,1.08,.0],f:62};o.fig=1;o.eye=1;o.lunge=.70*eo(e/.30)+.10*e;o.shake=.05*Math.exp(-e*2)+.012;o.hi=1;o.cabI=1.2;o.nocap=1;o.raus=e;o.face=1}
else if(t<31.6){o.k=17;V0(24,27.6);o.xr=1;o.gap=2.6;const e=q(27.6,31.6);rel([lerp(1.2,.2,e),lerp(1.7,1.4,e),lerp(-4.0,-3.7,e)],[-4.3,.72,.3],58);o.fig=.82*sm(q(27.8,28.7));if(t>29.25)o.fig=.82*(1-eo((t-29.25)/.25));if(t>29.6)o.fig=Math.max(o.fig,.6*sm(prog(t,29.6,29.8))*(1-eo((t-29.85)/.2)));if(t>30.4)o.fig=0;o.eye=.8;o.topt=t<29.2?['ES KOMMT HOCH',t-27.6]:t<30.3?['FERNLICHT!',t-29.2]:['ES DUCKT SICH',t-30.3];o.shake=.008}
else if(t<34.8){o.k=t<33.2?18:19;const e=q(31.6,34.8);V0(24,31.6);o.gap=2.6;if(t<33.2){o.cam={p:[o.P-3.3,.6,o.pz-2.7],t:[o.P-7.4,.8,o.pz-.2],f:58};o.njagd=t-31.6}else{o.cam={p:[o.P-3.6,.5,o.pz-1.9],t:[o.P-8,.95,o.pz],f:lerp(60,54,e)};o.ui={big:'GERETTET!',hot:t-33.2,w:1};o.hi=1}o.shake=.012;o.speed=true}
else if(t<37.4){o.k=20;const a=lerp(2.5,1.9,q(34.8,37.4));o.P=70;o.v=0;o.hideW=1;o.own=.3;o.cam={p:[70-2.1+Math.cos(a)*6.6,2.3,o.pz-Math.sin(a)*6.6],t:[67.9,.65,o.pz],f:50};o.ui=t<36.2?{big:'NUR LEGENDE',hot:t-34.8,w:1}:{big:'ABER ACHTUNG',hot:t-36.2,w:1}}
else if(t<41.2){o.k=21;o.P=70;o.v=0;o.hideW=1;o.own=.3;const e=q(37.4,41.2);o.cam={p:[67.3,lerp(11.6,10.8,e),o.pz],t:[67.31,0,o.pz],f:48,top:1};o.lock=t;o.ui=t<39.4?{big:'1 KLICK',hot:t-37.4,w:1}:{big:'UMSTELLEN!',hot:t-39.4,w:1}}
if(o.k!=1&&!o.still&&o.k!=16)for(const h of HITS)o.flash=Math.max(o.flash,hit(t,h,.42)*(t-h<.5));for(const h of[1.2,17.6,26.4])if(t>=h&&t<h+.5)o.flash=Math.max(o.flash,hit(t,h,.6)*1.0);
o.ab=(o.still&&t>18)||t>41.2||t<1.2?0:Math.max(...HITS.map(h=>hit(t,h)),PULSE(t)*.14);return o}
function pose(t,M){const o=state(t),p=PULSE(t),P0=o.P,pz=o.pz;rfl.color.set('#ff1428').multiplyScalar(1.4+2*p);sky.material.uniforms.k.value=(o.still?.75:1)*(1+.9*p);S.fog.color.setRGB(.060,.005,.010).multiplyScalar((o.still?.8:1)*(1+.7*p));S.fog.near=10;S.fog.far=o.cam.top?300:95;S.environmentIntensity=M||o.k==16?.03:o.cam.c?.12:o.k>=20?.7:.38;key.intensity=o.k>=20?2:.6;key.color.set(0xffc8d0);
red.set({s:P0,v:20,brake:!!o.brk},!o.xr);red.g.position.z=pz;red.bl.intensity=o.brk?6:1.2;red.fls.forEach(s=>{s.visible=!o.cam.c&&!M;s.scale.setScalar(o.brk?.95:.45)});if(M)red.mir.visible=false;else red.mir.visible=true;
const G=P0-4.3-o.gap,w=!o.hideW;wht.set({s:G,v:20,brake:false},w);wht.g.position.z=pz;wht.fls.forEach(s=>s.visible=false);
ghost.visible=!!o.xr;if(o.xr){xu.crush.value=0;xu.gain.value=1.1;ghost.position.set(P0,0,pz)}
// Gestalt
LK.g.visible=o.fig>.01;const L=o.lunge||0;if(LK.g.visible){const f=o.fig;LK.g.position.set(P0-3.12+.95*L+(o.xr?-.02:0),lerp(.42,1.12,f)+(o.face?-.02:0),pz+.04);LK.g.rotation.set(0,0,-(o.xr?1.45:.10)*(1-Math.min(1,f*1.15)));if(o.xr)LK.g.position.y=lerp(.58,1.12,f);LK.h.rotation.set(o.tilt||0,0,-.12+.1*f);LK.hs.forEach((h,i)=>{h.visible=f>.5&&!o.xr;h.position.set(.26+.12*L,-.30+.10*L+.02*Math.sin(t*9+i*2)*L,(i?1:-1)*(.27-.03*L))})}
const ey=o.eye||0;eyeM.color.setRGB(6*ey,.5*ey,.4*ey);faceM.emissiveIntensity=.05+.10*f0(o)+(o.xr?.5:0);rimU.r.value=o.xr?1.6:o.hi?.9:.28;rimU.c.value.set(o.hi?'#ffe8e0':'#ff3040');
// Fahrer hinten
MAN.g.visible=!!o.man;if(o.man){MAN.g.position.set(o.man.x,o.man.b?-.52:0,o.man.z);MAN.g.rotation.y=o.man.b?-Math.PI/2:0;if(o.man.m=='run')MAN.run(o.man.p);else if(o.man.b)MAN.bang(.5+.5*Math.sin(t*(o.k==13?13:9)));else MAN.run(.3)}
// Licht
const hi=o.hi,inC=M||o.cam.c;R.toneMappingExposure=inC?(hi||o.k==16?1.15:o.k==1?3.6:o.k==15?2.9:2.1):1.15;GLS.forEach(m=>{m.roughness=inC?1:m.userData.r0[0];m.metalness=inC?0:m.userData.r0[1]});HL.forEach((s,i)=>{s.visible=w;s.position.set(G+.06,.66,pz+(i?.55:-.55));s.scale.setScalar(hi?(M?5.5:4.2):(M?1.7:1.3));s.material.opacity=hi?1:.8});OWN.forEach((s,i)=>{s.visible=!o.cam.c&&!M&&o.own>.4&&!o.xr;s.position.set(P0+.04,.66,pz+(i?.55:-.55));s.scale.setScalar(.8)});
beams.forEach((b,i)=>{b.visible=w&&!M;b.position.set(G,.66,pz+(i?.55:-.55));b.scale.set(o.xr?.62:1,hi?1:.7,hi?1:.7)});beamM.uniforms.a.value=(hi?.34:.05)*(o.cam.c?.3:1);
fwd.intensity=(o.cam.c?620:90)*o.own;fwd.position.set(P0+.1,.9,pz);fwd.target.position.set(P0+18,-.3,pz);rear.intensity=w?(hi?(inC?420:200):(inC?110:45)):0;rear.position.set(G+.1,.85,pz);rear.target.position.set(G+14,hi?1.0:0,pz);
if(M||o.k==16)cab.position.set(P0-2.5,1.27,pz+.35);else cab.position.set(P0-1.45,.85,pz-.2);cab.intensity=o.cabI*(M?1.5:1.6);cab.visible=true;hb.position.set(P0-4.6,1.35,pz);hb.intensity=w?(hi?26:2.2):0;if(o.k==13)frt.position.set(P0-1.75,1.25,pz-.55);else frt.position.set(P0-2.0,1.0,pz-.12);frt.intensity=o.k==13?4:o.face?.9:M&&LK.g.visible?(o.k==4?2.4:.95)+(hi?.3:0)+.5*(o.eye||0):0;
SMK.forEach((s,i)=>{s.visible=o.smk>0;if(!s.visible)return;const[a,b,c,d]=s.userData,e=Math.max(0,o.smk-a*.5);s.position.set(P0-(i%2?.9:3.4)-e*2.5*b-.3,.25+e*.9*c,pz+(i%4<2?-.75:.75)+(d-.5)*e*2);s.scale.setScalar(.5+e*2.6);s.material.opacity=.5*clamp(e*8)*clamp(1.2-e)});
// Kamera
cam.up.set(0,1,0);if(o.cam.top)cam.up.set(1,0,0);let c=o.cam;if(M)c={c:1,...o.mir};const wp=c.c?v=>[P0+v[0],v[1],pz+v[2]]:v=>v,A0=wp(c.p),B0=wp(c.t||c.l),n=(a,b)=>(Math.sin(t*a)+Math.sin(t*b*1.7+1))*o.shake*(c.c?.25:1);cam.position.set(A0[0]+n(71,53),Math.max(.2,A0[1]+n(63,81)),A0[2]+n(57,91));cam.fov=c.f;cam.near=.05;cam.updateProjectionMatrix();cam.lookAt(B0[0],B0[1]+n(41,67)*.6,B0[2]);
sky.position.copy(cam.position);key.target.position.set(P0-2,0,0);key.position.set(P0-6,14,-5);return o}
const f0=o=>(o.hi?1:0)+(o.eye||0)*2;
const mc=document.createElement('canvas');mc.width=1080;mc.height=1920;const mg=mc.getContext('2d');
function mirror(o,t){const m=o.mir,x=W/2,s=m.w/1080*m.z,sw=m.w/s,sh=m.h/s,r=Math.min(m.h*.24,90)*(o.full?0:1);g.save();if(!o.full){g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=60;g.fillStyle='#0b0507';g.beginPath();g.roundRect(x-m.w/2-22,m.y-m.h/2-22,m.w+44,m.h+44,r+20);g.fill();g.shadowBlur=0;g.strokeStyle='rgba(255,90,100,.55)';g.lineWidth=5;g.stroke();if(m.y-m.h/2>60){g.fillStyle='#0b0507';g.fillRect(x-26,0,52,m.y-m.h/2-18)}}g.beginPath();g.roundRect(x-m.w/2,m.y-m.h/2,m.w,m.h,r);g.clip();g.drawImage(mc,540-sw/2,(m.cy||930)-sh/2,sw,sh,x-m.w/2,m.y-m.h/2,m.w,m.h);if(!o.full){const q=g.createLinearGradient(0,m.y-m.h/2,m.w,m.y+m.h/2);q.addColorStop(.1,'rgba(255,255,255,0)');q.addColorStop(.3,'rgba(255,220,220,.07)');q.addColorStop(.42,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}g.restore()}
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

function hud(T0,o){const t=T0;const u=o.ui,cx=W/2;const by=600,size=u.big?Math.min(430,900/(u.big.length*.42)):430;if(o.run==null||o.late!=null)g.drawImage(vig,0,0);if(o.crack!=null)crack(o.crack);if(o.lost!=null){}if(o.like!=null)like(o.like);if(o.hook!=null){const e=o.hook,a=1-clamp((e-1.2)/.05)*1,z=1+.04*Math.exp(-(e%.4)*9);g.save();g.translate(W/2,400);g.scale(z,z);big('SCHAU NICHT',0,-40,250,'#fff');g.restore();g.save();g.translate(W/2,1520);g.scale(z,z);big('IN DEN SPIEGEL!',0,40,190,'#fff');g.restore()}
if(o.topt){const[s,e]=o.topt,z=1+.3*Math.exp(-e*9);g.save();g.translate(W/2,430);g.scale(z,z);big(s,0,0,Math.min(300,900/(s.length*.42)),'#fff');g.restore()}
if(o.spd!=null){g.save();g.translate(W/2,560);const z=1+.05*PULSE(t);g.scale(z,z);big(Math.round(o.spd)+'',0,0,460,o.spd>150?RED:'#fff');g.restore();pill('KM/H',W/2,650,96,'#fff','#14060a')}
if(o.dst!=null){const z=1+.06*PULSE(t);g.save();g.translate(W/2,560);g.scale(z,z);big(o.dst.toFixed(1).replace('.',',')+' M',0,0,400,'#fff');g.restore();pill('ABSTAND',W/2,650,96,RED,'#fff')}
if(o.raus!=null){const e=o.raus,j=18*Math.exp(-e*3);g.save();g.translate(W/2+Math.sin(e*90)*j,1560+Math.cos(e*77)*j);big('RAUS!!!',0,60,400,'#fff');g.restore()}
if(o.njagd!=null){const e=o.njagd;big('GEJAGT',W/2,600,360,'#fff');const k=eo((e-.75)/.15);if(k>0){g.lineCap='round';for(const[w,c]of[[64,'rgba(10,0,2,.9)'],[38,RED]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(110,560);g.lineTo(110+860*k,560-160*k);g.stroke()}}}
if(o.lock!=null){const e=t-37.4,two=t>=39.4,D=[[-1.75,-.95,0],[-1.75,.95,1],[-2.95,-.95,2],[-2.95,.95,3]];for(const[x,z,i]of D){const p=P([o.P+x,.8,o.pz+z]),op=two?(i==0):e>.5,k=two?1+.4*Math.exp(-(t-39.4)*8):1+.5*Math.exp(-Math.max(0,e-.5)*8)*(e>.5),X=p[0]+(z<0?-120:120),Y=p[1];g.save();g.translate(X,Y);g.scale(k,k);const col=op?(two?'#1fd36a':RED):'#fff',ink=op?'#fff':'#14060a';g.fillStyle=col;g.beginPath();g.arc(0,0,88,0,7);g.fill();g.fillStyle=ink;g.beginPath();g.roundRect(-34,-6,68,54,10);g.fill();g.strokeStyle=ink;g.lineWidth=13;g.beginPath();if(op){g.arc(24,-18,24,Math.PI,0);g.moveTo(0,-18);g.lineTo(0,-4)}else{g.arc(0,-14,24,Math.PI,0);g.moveTo(-24,-14);g.lineTo(-24,0);g.moveTo(24,-14);g.lineTo(24,0)}g.stroke();g.restore()}if(e>.5)pill(two?'NUR FAHRERTÜR':'ALLE TÜREN OFFEN',W/2,1660,104,two?'#fff':RED,two?'#14060a':'#fff')}
if(o.fake!=null){const k=o.fake;big('NOCH',W/2,640,430,'#fff');big('NICHT!',W/2,1010,430,'#fff')}if(o.tap!=null){for(let i=0;i<3;i++){const k=((o.tap/.8+i/3)%1);g.strokeStyle=`rgba(255,255,255,${(1-k)*.9})`;g.lineWidth=16*(1-k)+3;g.beginPath();g.arc(W/2,960,50+k*250,0,7);g.stroke()}g.fillStyle='#fff';g.beginPath();g.arc(W/2,960,46+10*Math.sin(o.tap*16),0,7);g.fill()}if(o.lab!=null){for(const[x,s,c,f,t0]of[[V5/2,'14 M SCHRECK',RED,'#fff',.05],[V5+BR/2,'12 M BREMSEN','#fff','#14060a',.3]]){const k=eo((o.lab-t0)/.15);if(k>0){const p=P([x,0,5.4]);g.globalAlpha=k;pill(s,p[0],p[1]+50,66,c,f);g.globalAlpha=1}}}if(o.late!=null){const e=t,sc=t<IMP?1:1+.12*Math.exp(-(t-IMP)*9);g.save();g.translate(W/2,900);g.scale(sc,sc);big('ZU',0,-370,560,'#fff');big('SPÄT!',0,780,540,'#fff');g.restore()}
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
 const c=CAP.find(c=>T0>=c.a&&T0<c.b);if(c&&o.hook==null&&!o.nocap){const S0=138;g.font=`${S0}px Bebas`;const ws=c.w.map(w=>w[0].toUpperCase()),sp=32,wd=ws.map(w=>g.measureText(w).width);let L=[[]],x=0;ws.forEach((w,i)=>{if(x&&x+wd[i]>920){L.push([]);x=0}L[L.length-1].push(i);x+=wd[i]+sp});const kk=clamp((T0-c.a)/.13),pop=1+(c.w.reduce((a,w)=>a+w[0].length,0)>=11?.10:.38)*Math.pow(1-kk,2)-.0*kk,rot=(CAP.indexOf(c)%2?1:-1)*(.035*(1-kk)+.012);
 g.save();const st=T0>17.7&&T0<26.3||T0>41.3;g.translate(cx,1400);g.rotate(st?0:rot);g.scale(st?.72:pop,st?.72:pop);if(st)g.globalAlpha=.9*prog(T0,c.a,c.a+.35);L.forEach((l,j)=>{let X=-(l.reduce((s,i)=>s+wd[i],0)+sp*(l.length-1))/2;const y=(j-(L.length-1)/2)*142+46;for(const i of l){const on=T0>=c.w[i][1]-.03,act=on&&(i==ws.length-1||T0<c.w[i+1][1]-.03);if(act&&!st){const bw=wd[i]+36;g.fillStyle='#f01428';g.beginPath();g.roundRect(X-18,y-118,bw,136,20);g.fill()}g.lineJoin='round';g.lineWidth=24;g.strokeStyle='rgba(10,0,2,.9)';g.font=`${S0}px Bebas`;g.textAlign='left';if(!act||st)g.strokeText(ws[i],X,y);g.fillStyle=on?'#fff':'#a89a9c';g.fillText(ws[i],X,y);X+=wd[i]+sp}});g.restore()}
 if(o.rew>0){text('ZURÜCK',cx,1010,150,'#fff');g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
 if(o.flash>.01){g.fillStyle=`rgba(255,235,235,${Math.min(.92,o.flash)})`;g.fillRect(0,0,W,H)}}
window.STATE=state;window.frame=(f,sub=1,q=.93)=>{const t=f/30;let o=state(t);if(sub==0)sub=o.mb?5:1;
for(let i=0;i<sub;i++){const tt=Math.min(DUR-1e-4,t+i/sub/90);pose(state(tt).k==o.k?tt:t);cam.updateMatrixWorld();comp.render();g.globalAlpha=1/(i+1);g.drawImage(R.domElement,0,0)}g.globalAlpha=1;if(o.mir){pose(t,true);comp.render();mg.setTransform(-1,0,0,1,W,0);mg.drawImage(R.domElement,0,0);mg.setTransform(1,0,0,1,0,0)}o=pose(t);cam.updateMatrixWorld();if(o.mir)mirror(o,t);fx(t,o);
if(o.rw){g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<9;i++)g.fillRect(0,((i*271+t*5200)%H),W,6+i%3*7)}
hud(t,o);if(NEG.some(h=>t-h>=.032&&t-h<.066)){g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}return out.toDataURL('image/jpeg',q)};
window.OUT=JSON.stringify(PHYS);
