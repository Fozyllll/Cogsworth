const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const errs=[];
  const p = await b.newPage({viewport:{width:1280,height:800}});
  p.on('pageerror', e=>errs.push('PAGE '+e.message));
  p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  await p.click('#playBtn'); await p.waitForTimeout(700);
  // force clear of level 1
  await p.evaluate(()=>{ __cogsworth.G.collected = 3; __cogsworth.G.time = 19.4;
    for(const c of __cogsworth.G.cogs) c.taken = true;
    __cogsworth.G.phase='playing';
    window.__x=1;
  });
  await p.evaluate(()=>{ const G=__cogsworth.G; G.overT=1; });
  // call the real completion path if exposed via exit collision: emulate
  await p.evaluate(()=>{ __cogsworth.G.phase='playing'; });
  await p.evaluate(()=>{ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); });
  await p.waitForTimeout(500);
  await p.screenshot({path:__dirname+'/shots/pause-1280.png'});
  await p.evaluate(()=>{ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); });
  await p.waitForTimeout(300);
  // jump to clear overlay through internal function
  await p.evaluate(()=>{ if(window.__cogsworth.G) { __cogsworth.G.phase='playing'; } });
  await p.screenshot({path:__dirname+'/shots/park-1280.png'});
  console.log(JSON.stringify({errs}));
  await b.close();
})();
