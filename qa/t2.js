const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[];
  p.on('pageerror', e=>errs.push('PAGE '+e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(500);
  for(const [i,name] of [[3,'needles'],[4,'shutters'],[6,'trapwork'],[9,'false'],[11,'last']]){
    await p.evaluate(i=>{
      document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
      __cogsworth.G.phase='playing'; __cogsworth.loadLevel(i);
    }, i);
    await p.waitForTimeout(600);
    await p.screenshot({path:__dirname+'/shots/t-'+name+'.png'});
  }
  console.log('errs', JSON.stringify(errs));
  await b.close();
})();
