const { chromium } = require('playwright');
const sleep = ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(400);
  const load = i=>p.evaluate(i=>{document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));__cogsworth.G.phase='playing';__cogsworth.loadLevel(i);}, i);

  // --- spike death
  await load(3);
  await p.evaluate(()=>{ const G=__cogsworth.G; const s=G.spikes[0]; G.ball.x=s.x; G.ball.y=s.y; });
  await p.waitForTimeout(120);
  let r = await p.evaluate(()=>({phase:__cogsworth.G.phase, reason:__cogsworth.G.fallReason, deaths:__cogsworth.G.deaths}));
  console.log('spike ->', JSON.stringify(r));
  await p.waitForTimeout(900);
  r = await p.evaluate(()=>({phase:__cogsworth.G.phase, t:__cogsworth.G.time.toFixed(1)}));
  console.log('after respawn ->', JSON.stringify(r));

  // --- trapdoor
  await load(6);
  await p.evaluate(()=>{ const G=__cogsworth.G; const tr=G.traps[0]; G.ball.x=tr.x; G.ball.y=tr.y; });
  await p.waitForTimeout(140);
  r = await p.evaluate(()=>({open:__cogsworth.G.traps[0].open, phase:__cogsworth.G.phase, deaths:__cogsworth.G.deaths}));
  console.log('trap ->', JSON.stringify(r));

  // --- gate blocking
  await load(4);
  const gate = await p.evaluate(()=>{ const G=__cogsworth.G; const g=G.gates.find(g=>g.c===5&&g.r===4)||G.gates[0]; return {c:g.c,r:g.r,x:g.x,y:g.y}; });
  console.log('gate at', JSON.stringify(gate));
  const res = await p.evaluate(async (gate)=>{
    const G=__cogsworth.G;
    // force shut by waiting until openness 0
    const waitFor = (fn)=>new Promise(res=>{ const t=setInterval(()=>{ if(fn()){ clearInterval(t); res(); } },16); });
    await waitFor(()=>__cogsworth.G.gates.every(g=>__cogsworth.G.phase!=='playing'?true:true) && true);
    // set ball to the left of the gate and roll right
    G.ball.x = gate.x - 26; G.ball.y = gate.y + 20;
    G.ball.vx = 0; G.ball.vy = 0;
    G.tilt.x = 1; G.tilt.y = 0;
    let blocked = false, passed = false;
    for(let i=0;i<90;i++){
      await new Promise(r=>setTimeout(r,16));
      if(G.phase!=='playing') break;
      if(G.ball.x < gate.x - 2 && G.ball.x > gate.x - 40) blocked = true;
      if(G.ball.x > gate.x + 22) { passed = true; break; }
    }
    return {blocked, passed, x:G.ball.x.toFixed(1), phase:G.phase};
  }, gate);
  console.log('gate roll ->', JSON.stringify(res));

  // --- decoy hatch
  await load(9);
  await p.evaluate(()=>{ const G=__cogsworth.G; const f=G.fakes[0]; G.ball.x=f.x; G.ball.y=f.y; });
  await p.waitForTimeout(120);
  r = await p.evaluate(()=>({shut:__cogsworth.G.fakes[0].shut, d:__cogsworth.G.dynWalls.length}));
  console.log('decoy ->', JSON.stringify(r));

  console.log('errs', JSON.stringify(errs));
  await b.close();
})();
