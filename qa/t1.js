const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[];
  p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(700);
  await p.screenshot({path:__dirname+'/shots/t-title.png'});
  await p.click('#playBtn'); await p.waitForTimeout(700);
  await p.screenshot({path:__dirname+'/shots/t-play.png'});
  const st = await p.evaluate(()=>({phase:__cogsworth.G.phase, lvl:__cogsworth.G.level, gates:__cogsworth.G.gates.length, traps:__cogsworth.G.traps.length, spikes:__cogsworth.G.spikes.length}));
  console.log('state', JSON.stringify(st));
  console.log('errs', JSON.stringify(errs));
  await b.close();
})();
