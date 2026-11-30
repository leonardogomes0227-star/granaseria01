const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [ini,fim]=process.argv.slice(2).map(Number);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/video.html');await p.waitForTimeout(1200);
const FPS=60;
for(let i=ini;i<fim;i++){await p.evaluate(t=>render(t),i/FPS);await p.screenshot({path:`q/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});}
await b.close();console.log('FIM',ini,fim);})();
