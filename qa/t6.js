const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(400);
  await p.evaluate(()=>{ __cogsworth.Save.data.brass = 200; __cogsworth.Save.flush(); __cogsworth.openHome(); });
  await p.waitForTimeout(250);
  await p.screenshot({path:__dirname+'/shots/t-shop.png'});
  await p.click('[data-buy="steel"]'); await p.waitForTimeout(300);
  const st = await p.evaluate(()=>({brass:__cogsworth.Save.data.brass, skin:__cogsworth.Save.data.skin, owned:__cogsworth.Save.data.owned}));
  console.log('after buy', JSON.stringify(st));
  await p.click('.node[data-i="0"]'); await p.waitForTimeout(500);
  await p.screenshot({path:__dirname+'/shots/t-steelball.png'});
  console.log('errs', JSON.stringify(errs));
  await b.close();
})();
