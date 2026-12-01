const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [ini,fim]=process.argv.slice(2).map(Number);
(async()=>{const b=await chromium.launch();
for(const [hash,dir] of [['','q4'],['#limpo','q4l']]){
const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/video4.html'+hash);await p.waitForTimeout(1200);
for(let i=ini;i<fim;i++){await p.evaluate(t=>render(t),i/60);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});}
await p.close();}
await b.close();console.log('FIM',ini,fim);})();
