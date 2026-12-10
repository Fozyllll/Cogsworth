const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror', e=>errs.push('PAGE '+e.message));
  p.on('console', m=>{ if(m.type()==='error') errs.push('CON '+m.text()); });
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(400);
  for(let i=0;i<12;i++){
    await p.evaluate(i=>{document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));__cogsworth.G.phase='playing';__cogsworth.loadLevel(i);}, i);
    await p.waitForTimeout(250);
  }
  // stress: quick death on a hazard level then continue rendering
  await p.evaluate(()=>{const G=__cogsworth.G;G.ball.x=G.spikes[0].x;G.ball.y=G.spikes[0].y;});
  await p.waitForTimeout(1200);
  const st = await p.evaluate(()=>({phase:__cogsworth.G.phase, t:__cogsworth.G.time.toFixed(1)}));
  console.log('post-death', JSON.stringify(st));
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
