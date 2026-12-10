const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280,height:800}});
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  const r = await p.evaluate(async ()=>{
    const C=__cogsworth, G=C.G;
    document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
    document.body.classList.add('playing'); G.phase='playing'; C.loadLevel(12);
    const pr = G.presses[0];
    const P=3.2;
    // park the marble on the press cell while the ram is up
    G.ball.x = pr.x; G.ball.y = pr.y; G.ball.vx=0; G.ball.vy=0;
    G.elapsed = ((2.66 - pr.ph*P)%P+P)%P;
    const d0 = G.deaths|0;
    await new Promise(r=>setTimeout(r,600));
    return {deaths:G.deaths|0, before:d0, phase:G.phase};
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
