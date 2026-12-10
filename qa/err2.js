const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[];
  p.on('pageerror', e=>errs.push('PAGE '+e.stack.split('\n').slice(0,3).join(' | ')));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(1000);
  await p.click('#playBtn'); await p.waitForTimeout(2500);
  console.log([...new Set(errs)].join('\n'));
  await b.close();
})();
