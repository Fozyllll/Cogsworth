const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  await p.evaluate(()=>{ document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
    document.body.classList.add('playing'); __cogsworth.G.phase='playing'; __cogsworth.loadLevel(12); });
  // slam
  await p.evaluate(()=>{ const G=__cogsworth.G, P=3.2, ph=G.presses[0].ph; G.elapsed = ((2.70 - ph*P)%P+P)%P; G.phase='paused'; });
  await p.waitForTimeout(120);
  await p.screenshot({path:__dirname+'/shots/slam-1280.png'});
  // warn
  await p.evaluate(()=>{ const G=__cogsworth.G, P=3.2, ph=G.presses[0].ph; G.elapsed = ((2.35 - ph*P)%P+P)%P; });
  await p.waitForTimeout(120);
  await p.screenshot({path:__dirname+'/shots/warn-1280.png'});
  await b.close();
})();
