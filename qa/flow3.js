const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const errs=[];
  const p = await b.newPage({viewport:{width:1280,height:800}});
  p.on('pageerror', e=>errs.push('PAGE '+e.message));
  p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  await p.click('#playBtn'); await p.waitForTimeout(600);
  await p.evaluate(()=>{ const G=__cogsworth.G; G.time=18.2; G.collected=__cogsworth.G.cogs.length;
    __cogsworth.G.cogs.forEach(c=>c.taken=true); __cogsworth.completeLevel(); });
  await p.waitForTimeout(800);
  await p.screenshot({path:__dirname+'/shots/clear-1280.png'});
  await p.click('#nextBtn'); await p.waitForTimeout(900);
  await p.screenshot({path:__dirname+'/shots/lvl2-1280.png'});
  const st = await p.evaluate(()=>({lv:__cogsworth.G.level, phase:__cogsworth.G.phase,
     stars:__cogsworth.Save.data.stars.slice(0,3), brass:__cogsworth.Save.data.brass}));
  // end game
  await p.evaluate(()=>{ __cogsworth.endGame(); });
  await p.waitForTimeout(700);
  await p.screenshot({path:__dirname+'/shots/end-1280.png'});
  console.log(JSON.stringify({st,errs}));
  await b.close();
})();
