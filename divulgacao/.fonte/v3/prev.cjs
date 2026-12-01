const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960}});
const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/'+(process.env.VID||'video.html'));await p.waitForTimeout(800);
const ts=process.argv.slice(2).map(Number);
for(const t of ts){await p.evaluate(t=>render(t),t);await p.screenshot({path:`/tmp/claude-0/fr/p${t}.png`});}
console.log(er);await b.close();
const {execSync}=require('child_process');
execSync(`python3 -c "
from PIL import Image
ts=${JSON.stringify(ts)}
ims=[Image.open(f'/tmp/claude-0/fr/p{t}.png').resize((270,480)) for t in ts]
cols=min(5,len(ims));rows=(len(ims)+cols-1)//cols
c=Image.new('RGB',(270*cols,480*rows))
for i,im in enumerate(ims): c.paste(im,((i%cols)*270,(i//cols)*480))
c.save('/tmp/claude-0/fr/sheet3.png')"`);})();
