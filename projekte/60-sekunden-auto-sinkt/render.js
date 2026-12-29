const{chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [,,dir,sub,...a]=process.argv; // frames list or mod:k/n
(async()=>{fs.mkdirSync(dir,{recursive:true});const s=http.createServer((q,r)=>{const f=path.join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream');r.end(d)})}).listen(0);
const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.stack);process.exit(1)});p.on('console',m=>{if(!/GL Driver|GPU stall/.test(m.text()))console.log(m.text())});
await p.goto(`http://localhost:${s.address().port}/index.html`);await p.waitForFunction('window.OUT',null,{timeout:120000});
let F=a.map(Number);if(a[0].startsWith('mod')){const[k,n]=a[0].slice(4).split('/').map(Number);F=[];for(let f=k;f<1368;f+=n)F.push(f)}else console.log(await p.evaluate('OUT'));
const T0=Date.now();for(const f of F){const fn=`${dir}/${String(f).padStart(5,'0')}.jpg`;if(fs.existsSync(fn)&&a[0].startsWith('mod'))continue;const d=await p.evaluate(([f,s])=>frame(f,s,.95),[f,+sub]);fs.writeFileSync(fn,Buffer.from(d.split(',')[1],'base64'))}
console.log('ms/frame',(Date.now()-T0)/F.length);await b.close();s.close()})()
