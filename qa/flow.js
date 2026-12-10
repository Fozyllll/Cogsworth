const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.click('#playBtn'); await p.waitForTimeout(300);

  // collect each cog by teleporting the ball onto it
  for(let n=0;n<3;n++){
    await p.evaluate(()=>{
      const G=__cogsworth.G;
      const c=G.cogs.find(c=>!c.got);
      if(c){ G.ball.x=c.x; G.ball.y=c.y; G.ball.vx=0; G.ball.vy=0; }
    });
    await p.waitForTimeout(150);
  }
  const s1 = await p.evaluate(()=>({c:__cogsworth.G.collected, open:__cogsworth.G.exit.open}));
  console.log('after cogs', JSON.stringify(s1));
  await p.screenshot({path:__dirname+'/shots/shot-open.png'});
  await p.evaluate(()=>{ const G=__cogsworth.G; G.ball.x=G.exit.x; G.ball.y=G.exit.y; });
  await p.waitForTimeout(900);
  const s2 = await p.evaluate(()=>({phase:__cogsworth.G.phase, stars:__cogsworth.G.stars}));
  console.log('after exit', JSON.stringify(s2));
  await p.screenshot({path:__dirname+'/shots/shot-clear.png'});
  await p.click('#nextBtn'); await p.waitForTimeout(500);
  console.log('level now', await p.evaluate(()=>__cogsworth.G.level));

  // hole test on level 3
  await p.evaluate(()=>__cogsworth.loadLevel(2));
  await p.waitForTimeout(200);
  await p.evaluate(()=>{ const G=__cogsworth.G; G.ball.x=G.holes[0].x; G.ball.y=G.holes[0].y; });
  await p.waitForTimeout(120);
  console.log('falling phase', await p.evaluate(()=>__cogsworth.G.phase));
  await p.waitForTimeout(700);
  console.log('after respawn', await p.evaluate(()=>__cogsworth.G.phase));

  // mobile landscape
  const m = await b.newPage({ viewport:{width:844,height:390}, isMobile:true, hasTouch:true, deviceScaleFactor:2 });
  await m.goto('file://'+__dirname+'/../index.html');
  await m.waitForTimeout(400);
  await m.screenshot({path:__dirname+'/shots/shot-mobile.png'});
  console.log('ERRORS', errs.join('|')||'none');
  await b.close();
})();
