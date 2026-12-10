const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.click('#playBtn'); await p.waitForTimeout(400);
  for(let i=0;i<8;i++){
    await p.evaluate(n=>{ __cogsworth.loadLevel(n); __cogsworth.buildBoard(); }, i);
    await p.waitForTimeout(250);
    await p.screenshot({path:`lvl${i+1}.png`});
  }
  console.log('errs', errs.join('|')||'none');
  await b.close();
})();
