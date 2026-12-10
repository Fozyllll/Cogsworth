const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:844,height:390}, isMobile:true, hasTouch:true });
  const errs=[]; p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(500);
  await p.screenshot({path:__dirname+'/shots/m-title.png'});
  await p.click('.node[data-i="0"]'); await p.waitForTimeout(500);
  await p.screenshot({path:__dirname+'/shots/m-play.png'});
  await p.click('#pauseBtn'); await p.waitForTimeout(300);
  await p.screenshot({path:__dirname+'/shots/m-menu.png'});
  await p.click('#menuBtn'); await p.waitForTimeout(300);
  const home = await p.evaluate(()=>document.getElementById('ovHome').classList.contains('on'));
  console.log('back to home ->', home);
  console.log('errs', JSON.stringify(errs));
  await b.close();
})();
