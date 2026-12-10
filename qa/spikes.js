const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280,height:800}});
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{ document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
    document.body.classList.add('playing'); __cogsworth.G.phase='playing'; __cogsworth.loadLevel(5); });
  await p.waitForTimeout(400);
  await p.screenshot({path:__dirname+'/shots/spikes-1280.png'});
  await b.close();
})();
