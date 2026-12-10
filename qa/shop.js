const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8811/index.html');
  await p.waitForTimeout(1500);
  // grant brass by clearing level 1 quickly
  await p.evaluate(()=>{ const C=__cogsworth; C.Save.data.brass=120; C.Save.flush(); C.openHome(); });
  await p.waitForTimeout(300);
  await p.click('[data-buy="steel"]');
  await p.waitForTimeout(400);
  const st = await p.evaluate(()=>({brass:__cogsworth.Save.data.brass, owned:__cogsworth.Save.data.owned, skin:__cogsworth.Save.data.skin}));
  await p.screenshot({path:__dirname+'/shots/shop-1280.png'});
  await p.reload(); await p.waitForTimeout(1500);
  const st2 = await p.evaluate(()=>({brass:__cogsworth.Save.data.brass, owned:__cogsworth.Save.data.owned, skin:__cogsworth.Save.data.skin}));
  console.log(JSON.stringify({st, st2, errs}));
  await b.close();
})();
