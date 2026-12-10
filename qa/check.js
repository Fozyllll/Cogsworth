const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[];
  p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(600);
  await p.screenshot({path:__dirname+'/shots/f-title.png'});
  await p.click('#playBtn'); await p.waitForTimeout(900);
  await p.screenshot({path:__dirname+'/shots/f-play.png'});
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
