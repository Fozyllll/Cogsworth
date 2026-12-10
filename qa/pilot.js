const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1280,height:800} });
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  await p.waitForTimeout(900);
  const res = await p.evaluate(async ()=>{
    const C = __cogsworth, G = C.G;
    const cv = document.getElementById('game');
    const R = ()=>Math.min(innerWidth/960, innerHeight/620);
    const OX = ()=> (innerWidth - 960*R())/2, OY = ()=> (innerHeight - 620*R())/2;
    const ev = (t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{clientX:OX()+x*R(), clientY:OY()+y*R(), bubbles:true, pointerId:1, pointerType:'mouse', isPrimary:true}));
    ev('pointerenter',0,0);

    function solidAt(L,c,r){
      if(r<0||r>=14||c<0||c>=24) return true;
      const ch = L.map[r][c];
      return ch==='#'||ch==='^'||ch==='X';
    }
    function pathTo(L, sc, sr, tc, tr){
      const key=(c,r)=>r*24+c, prev=new Map([[key(sc,sr),null]], []), q=[[sc,sr]];
      prev.set(key(sc,sr),null);
      while(q.length){
        const [c,r]=q.shift();
        if(c===tc&&r===tr){
          let cur=[c,r], path=[[c,r]];
          while(prev.get(key(cur[0],cur[1]))){ cur=prev.get(key(cur[0],cur[1])); path.push(cur); }
          return path.reverse();
        }
        for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const nc=c+dc, nr=r+dr;
          if(solidAt(L,nc,nr)) continue;
          if(prev.has(key(nc,nr))) continue;
          prev.set(key(nc,nr),[c,r]); q.push([nc,nr]);
        }
      }
      return null;
    }
    const out = [];
    for(let i=0;i<20;i++){
      C.loadLevel(i);
      document.querySelectorAll('.overlay,.home').forEach(o=>o.classList.remove('on'));
      document.body.classList.add('playing');
      G.phase = 'playing';
      const t0 = performance.now();
      let last = null;
      const live = ()=> G.phase==='playing' || G.phase==='falling' || G.phase==='dead';
      while(live() && performance.now()-t0 < 30000){
        const L = C.LEVELS[i];
        const bc = Math.floor(G.ball.x/40), br = Math.floor((G.ball.y-60)/40);
        const goals = G.cogs.filter(c=>!c.got);
        const tgt = goals.length ? goals[0] : G.exit;
        const tc = Math.max(1,Math.min(22,Math.round((tgt.x-20)/40)));
        const tr = Math.max(1,Math.min(12,Math.round((tgt.y-80)/40)));
        let aim = [tgt.x, tgt.y];
        const path = pathTo(L, bc, br, tc, tr);
        if(path && path.length>1){
          const wp = path[Math.min(2, path.length-1)];
          aim = [wp[0]*40+20, 60+wp[1]*40+20];
        }
        const dx = aim[0]-G.ball.x, dy = aim[1]-G.ball.y, l = Math.hypot(dx,dy)||1;
        ev('pointermove', 480 + dx/l*240, 340 + dy/l*240);
        await new Promise(r=>setTimeout(r, 16));
      }
      const r = {i, phase:G.phase, t:+G.time.toFixed(2), cogs:G.cogs.filter(c=>c.got).length+'/'+G.cogs.length, deaths:G.deaths|0};
      out.push(r);
      if(G.phase!=='clear') break;
    }
    return out;
  });
  console.log(JSON.stringify(res,null,1));
  console.log('ERR', JSON.stringify(errs));
  await b.close();
})();
