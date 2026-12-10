const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  const scale=Math.min(1280/960,800/620), offX=(1280-960*scale)/2, offY=(800-620*scale)/2;
  const toScreen=(x,y)=>({x:offX+x*scale, y:offY+y*scale});
  await p.evaluate(()=>{ document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
    document.body.classList.add('playing'); __cogsworth.G.phase='playing'; __cogsworth.loadLevel(2); });
  for(let k=0;k<9;k++){
    const st=await p.evaluate(()=>({x:+__cogsworth.G.ball.x.toFixed(1),y:+__cogsworth.G.ball.y.toFixed(1),
      col:__cogsworth.G.collected, deaths:__cogsworth.G.deaths, phase:__cogsworth.G.phase,
      presses:__cogsworth.G.presses.length, gates:(__cogsworth.G.gates||[]).length}));
    console.log(k, JSON.stringify(st));
    const pt=toScreen(200,300); await p.mouse.move(pt.x,pt.y); await p.waitForTimeout(300);
  }
  await b.close();
})();
