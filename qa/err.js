const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[];
  p.on('console', m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  p.on('pageerror', e=>errs.push('PAGE '+e.stack));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(1500);
  console.log(errs.join('\n---\n') || 'no errors');
  console.log(await p.evaluate(()=>({boot:document.getElementById('boot').className, phase:window.__cogsworth&&__cogsworth.G.phase, nodes:document.querySelectorAll('.node').length})));
  await b.close();
})();
