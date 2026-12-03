const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
await p.goto('file:///home/user/granaseria01/divulgacao/.fonte/video2.html');await p.waitForTimeout(1000);
const FPS=30,N=Math.round(32.5*FPS);
for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);await p.screenshot({path:`vid/frames2/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});if(i%150===0)console.log('quadro',i,'de',N);}
await b.close();console.log('FIM');})();
