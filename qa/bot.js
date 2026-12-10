const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  await p.goto('file://'+__dirname+'/../index.html');
  await p.click('#playBtn'); await p.waitForTimeout(300);
  const box = {w:1280,h:800};
  const scale = Math.min(box.w/960, box.h/620), offX=(box.w-960*scale)/2, offY=(box.h-620*scale)/2;
  const toScreen=(x,y)=>({x:offX+x*scale, y:offY+y*scale});

  for(let round=0; round<3; round++){
    const t0 = Date.now();
    let done=false, last=null;
    while(Date.now()-t0 < 25000 && !done){
      const st = await p.evaluate(()=>{
        const G=__cogsworth.G;
        const c = G.cogs.find(c=>!c.got) || G.exit;
        return {bx:G.ball.x, by:G.ball.y, tx:c.x, ty:c.y, phase:G.phase, open:G.exit.open, col:G.collected};
      });
      if(st.phase!=='playing'){ done=true; break; }
      const dx = st.tx-st.bx, dy = st.ty-st.by;
      const l = Math.hypot(dx,dy)||1;
      const tx = 480 + (dx/l)*300, ty = 310 + (dy/l)*300;
      const pt = toScreen(tx,ty);
      await p.mouse.move(pt.x, pt.y);
      await p.waitForTimeout(40);
    }
    const res = await p.evaluate(()=>({phase:__cogsworth.G.phase, col:__cogsworth.G.collected, t:__cogsworth.G.time, lvl:__cogsworth.G.level}));
    console.log('round', round, JSON.stringify(res), 'elapsed', ((Date.now()-t0)/1000).toFixed(1));
    if(res.phase==='clear'){ await p.click('#nextBtn'); await p.waitForTimeout(400); }
  }
  await p.screenshot({path:__dirname+'/shots/shot-bot.png'});
  await b.close();
})();
