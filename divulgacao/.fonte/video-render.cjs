const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
await p.goto('file:///home/user/granaseria01/divulgacao/.fonte/video.html');await p.waitForTimeout(1000);
const FPS=30,N=36*FPS;
for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);await p.screenshot({path:`vid/frames/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});if(i%120===0)console.log('quadro',i,'de',N);}
await b.close();console.log('FIM');})();
