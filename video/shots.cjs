const {chromium}=require('playwright');(async()=>{const cut=process.argv[2]||'long',out=process.argv[3];const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
await p.goto('file://'+__dirname+'/film.html?cut='+cut);await p.evaluate(()=>window.ready);
const T=await p.evaluate(()=>TIMING);let n=0;const only=process.argv[4]?.split(',');
for(const s of T){if(only&&!only.includes(s.id))continue;const q=[...s.lines.flatMap(l=>[l.start+l.dur*.45,l.start+l.dur*.98])];if(s.id=='cta')q.push(s.dur-.5);for(const t of q){await p.evaluate(t=>render(t),s.at+t);await p.screenshot({path:`${out}/${String(n++).padStart(3,'0')}.jpg`,type:'jpeg',quality:80})}}
console.log(n);await b.close()})()
