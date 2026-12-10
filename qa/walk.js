const { chromium } = require('playwright');
const CELL=40, BX=0, BY=60;
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  const box={w:1280,h:800}, scale=Math.min(box.w/960,box.h/620);
  const offX=(box.w-960*scale)/2, offY=(box.h-620*scale)/2;
  const toScreen=(x,y)=>({x:offX+x*scale, y:offY+y*scale});
  const startLevel = async (i)=>{
    await p.evaluate((i)=>{ const C=__cogsworth;
      document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
      document.body.classList.add('playing'); C.G.phase='playing'; C.loadLevel(i); }, i);
    await p.waitForTimeout(250);
  };
  const simulate = async (i, budgetMs)=>{
    await startLevel(i);
    const t0=Date.now();
    while(Date.now()-t0 < budgetMs){
      const st = await p.evaluate(()=>{
        const G=__cogsworth.G, L=__cogsworth.LEVELS[G.level];
        const solid=(c,r)=> r<0||r>=14||c<0||c>=24 ? true : (L.map[r][c]==='#'||L.map[r][c]==='^');
        const bc=Math.floor(G.ball.x/40), br=Math.floor((G.ball.y-60)/40);
        const cogs=G.cogs.filter(c=>!c.got);
        const tg = cogs.length ? cogs[0] : G.exit;
        return {bx:G.ball.x, by:G.ball.y, bc, br, phase:G.phase, t:G.time,
                taken:G.cogs.filter(c=>c.got).length, total:G.cogs.length,
                tx:tg.x, ty:tg.y, solidArr:null,
                map:L.map};
      });
      if(st.phase!=='playing') return {i, phase:st.phase, t:st.t, cogs:st.taken+'/'+st.total, ms:Date.now()-t0};
      // BFS on grid from ball cell to target cell
      const map=st.map, solid=(c,r)=> r<0||r>=14||c<0||c>=24 ? true : (map[r][c]==='#'||map[r][c]==='^');
      const tc=Math.max(0,Math.min(23,Math.floor(st.tx/40))), tr=Math.max(0,Math.min(13,Math.floor((st.ty-60)/40)));
      const key=(c,r)=>r*24+c;
      const prev=new Map(); const q=[[st.bc,st.br]]; prev.set(key(st.bc,st.br),null);
      let found=false;
      while(q.length){
        const [c,r]=q.shift();
        if(c===tc&&r===tr){found=true;break;}
        for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const nc=c+dc, nr=r+dr;
          if(solid(nc,nr)||prev.has(key(nc,nr))) continue;
          prev.set(key(nc,nr),[c,r]); q.push([nc,nr]);
        }
      }
      let aim=[st.tx, st.ty];
      if(found){
        // walk back two steps from target for a lookahead waypoint
        let cur=[tc,tr], path=[[tc,tr]];
        while(prev.get(key(cur[0],cur[1]))){ cur=prev.get(key(cur[0],cur[1])); path.push(cur); }
        path.reverse();
        const wp = path[Math.min(2, path.length-1)];
        aim = [wp[0]*40+20, 60+wp[1]*40+20];
      }
      const dx=aim[0]-st.bx, dy=aim[1]-st.by, l=Math.hypot(dx,dy)||1;
      const pt=toScreen(480+(dx/l)*300, 340+(dy/l)*300);
      await p.mouse.move(pt.x, pt.y);
      await p.waitForTimeout(45);
    }
    const st2 = await p.evaluate(()=>({phase:__cogsworth.G.phase, t:__cogsworth.G.time, taken:__cogsworth.G.cogs.filter(c=>c.got).length, total:__cogsworth.G.cogs.length}));
    return {i, phase:'timeout:'+st2.phase, t:st2.t, cogs:st2.taken+'/'+st2.total, ms:budgetMs};
  };
  const out=[];
  for(let i=0;i<20;i++){
    const r = await simulate(i, 22000);
    out.push(r);
    console.log(JSON.stringify(r));
    if(r.phase!=='clear') break;
  }
  console.log('ERR', JSON.stringify(errs));
  await b.close();
})();
