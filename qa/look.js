const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const errs=[];
  const mk = async (w,h,opts={})=>{
    const p = await b.newPage(Object.assign({viewport:{width:w,height:h}},opts));
    p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
    p.on('pageerror', e=>errs.push('PAGE '+e.message));
    await p.goto('file://'+__dirname+'/../index.html');
    await p.waitForTimeout(1200);
    return p;
  };
  const d = await mk(1280,800);
  await d.screenshot({path:__dirname+'/shots/home-1280.png'});
  await d.click('#playBtn'); await d.waitForTimeout(900);
  await d.screenshot({path:__dirname+'/shots/play-1280.png'});
  const st = await d.evaluate(()=>{ __cogsworth.G.phase='playing'; __cogsworth.loadLevel(12); document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on')); document.body.classList.add('playing'); return {presses:__cogsworth.G.presses.length, lv:__cogsworth.LEVELS.length}; });
  await d.waitForTimeout(700);
  await d.screenshot({path:__dirname+'/shots/press-1280.png'});
  const m = await mk(844,390,{isMobile:true,hasTouch:true});
  await m.screenshot({path:__dirname+'/shots/home-844.png'});
  await m.click('#playBtn'); await m.waitForTimeout(800);
  await m.screenshot({path:__dirname+'/shots/play-844.png'});
  console.log(JSON.stringify({st, errs}));
  await b.close();
})();
