const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800}, deviceScaleFactor:1 });
  const errs=[];
  p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  p.on('pageerror', e=>errs.push('PAGEERROR: '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(700);
  await p.screenshot({path:__dirname+'/shots/shot-title.png'});
  await p.click('#playBtn');
  await p.waitForTimeout(900);
  await p.screenshot({path:__dirname+'/shots/shot-play.png'});
  // move mouse to push ball right
  await p.mouse.move(1100,400);
  await p.waitForTimeout(700);
  await p.mouse.move(1150,300);
  await p.waitForTimeout(900);
  await p.screenshot({path:__dirname+'/shots/shot-move.png'});
  const st = await p.evaluate(()=>({phase:__cogsworth.G.phase, x:__cogsworth.G.ball.x, y:__cogsworth.G.ball.y, t:__cogsworth.G.time}));
  console.log(JSON.stringify(st));
  console.log('ERRORS:', errs.join(' | ')||'none');
  await b.close();
})();
