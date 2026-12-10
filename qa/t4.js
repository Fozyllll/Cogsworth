const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const ctxb = await b.newContext({ viewport:{width:1280,height:800} });
  const p = await ctxb.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(400);

  // static board check
  await p.evaluate(()=>{document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));__cogsworth.G.phase='playing';__cogsworth.loadLevel(0);});
  await p.mouse.move(1260, 420); await p.waitForTimeout(600);
  await p.screenshot({path:__dirname+'/shots/board-a.png'});
  await p.mouse.move(20, 420); await p.waitForTimeout(600);
  await p.screenshot({path:__dirname+'/shots/board-b.png'});
  await p.mouse.move(640, 100); await p.waitForTimeout(600);
  await p.screenshot({path:__dirname+'/shots/board-c.png'});

  // gate passage when open
  await p.evaluate(()=>{document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));__cogsworth.G.phase='playing';__cogsworth.loadLevel(4);});
  const gate = await p.evaluate(()=>{const g=__cogsworth.G.gates.find(g=>g.c===9&&g.r===5);return {x:g.x,y:g.y,c:g.c,r:g.r};});
  const pass = await p.evaluate(async (gate)=>{
    const G=__cogsworth.G;
    // wait until this gate is fully open
    const t0=performance.now();
    while(performance.now()-t0 < 6000){
      const shut = G.dynWalls.some(w=>w.x===gate.x && w.y===gate.y);
      if(!shut) break;
      await new Promise(r=>setTimeout(r,16));
    }
    G.ball.x = gate.x - 22; G.ball.y = gate.y; G.ball.vx=0; G.ball.vy=0;
    G.tilt.x=1; G.tilt.y=0;
    for(let i=0;i<70;i++){
      await new Promise(r=>setTimeout(r,16));
      if(G.phase!=='playing') break;
      if(G.ball.x > gate.x + 40) return {passed:true, x:G.ball.x.toFixed(1)};
    }
    return {passed:false, x:G.ball.x.toFixed(1)};
  }, gate);
  console.log('gate open passage ->', JSON.stringify(pass));

  // clear flow
  await p.evaluate(()=>{document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));__cogsworth.G.phase='playing';__cogsworth.loadLevel(0);});
  await p.evaluate(async ()=>{
    const G=__cogsworth.G;
    for(const c of G.cogs){ G.ball.x=c.x; G.ball.y=c.y; await new Promise(r=>setTimeout(r,80)); }
  });
  await p.waitForTimeout(200);
  let st = await p.evaluate(()=>({col:__cogsworth.G.collected, open:__cogsworth.G.exit.open}));
  console.log('cogs ->', JSON.stringify(st));
  await p.evaluate(()=>{ const G=__cogsworth.G; G.ball.x=G.exit.x; G.ball.y=G.exit.y; });
  await p.waitForTimeout(900);
  st = await p.evaluate(()=>({phase:__cogsworth.G.phase, stars:__cogsworth.Save.data.stars, brass:__cogsworth.Save.data.brass}));
  console.log('clear ->', JSON.stringify(st));
  await p.screenshot({path:__dirname+'/shots/t-clear.png'});

  // persistence
  await p.reload(); await p.waitForTimeout(500);
  st = await p.evaluate(()=>({stars:__cogsworth.Save.data.stars, brass:__cogsworth.Save.data.brass, unlocked2:__cogsworth.Save.unlocked(1)}));
  console.log('persist ->', JSON.stringify(st));
  console.log('errs', JSON.stringify(errs));
  await b.close();
})();
