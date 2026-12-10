const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  for(const [w,h,tag] of [[1366,768,'1366'],[1920,1080,'1920'],[390,844,'portrait']]){
    const p = await b.newPage({viewport:{width:w,height:h}});
    await p.goto('file://'+__dirname+'/../index.html');
    await p.waitForTimeout(1500);
    await p.screenshot({path:__dirname+'/shots/home-'+tag+'.png'});
    await p.close();
  }
  await b.close();
})();
