
/* ============================================================
   7. LEVEL LOADING
   ============================================================ */
function loadLevel(i){
  const L = LEVELS[i];
  G.level = i;
  G.walls = []; G.cogs = []; G.holes = [];
  G.spikes = []; G.gates = []; G.traps = []; G.fakes = []; G.presses = [];
  G.collected = 0; G.totalCogs = 0;
  G.time = 0; G.elapsed = 0; G.deaths = 0;
  G.exitAnim = 0; G.particles.length = 0; G.rings.length = 0; G.toasts.length = 0;
  G.shake = 0; G.flash = 0;

  for(let r=0;r<ROWS;r++){
    const row = L.map[r];
    for(let c=0;c<COLS;c++){
      const ch = row[c];
      const x = BX + c*CELL + CELL/2;
      const y = BY + r*CELL + CELL/2;
      if(ch === '#') G.walls.push({x:BX+c*CELL, y:BY+r*CELL, w:CELL, h:CELL, c, r});
      else if(ch === 'o'){ G.cogs.push({x,y,got:false,rot:Math.random()*TAU,ph:Math.random()*TAU}); G.totalCogs++; }
      else if(ch === 'X') G.holes.push({x,y});
      else if(ch === 'S') G.start = {x,y};
      else if(ch === 'E') G.exit = {x,y, open:false};
      else if(ch === '^') G.spikes.push({x,y,c,r});
      else if(ch === '=') G.gates.push({x:BX+c*CELL, y:BY+r*CELL, w:CELL, h:CELL, c, r, ph:((c*7+r*5)%6)/6});
      else if(ch === '*') G.traps.push({x,y,c,r, open:false, t:0, cool:0, slam:0});
      else if(ch === '?') G.fakes.push({x,y, shut:false, t:0});
      else if(ch === '!') G.presses.push({x,y,c,r, ph:((c*3+r*5)%7)/7, slam:0});
    }
  }
  G.exit.open = false;
  buildBoard();
  resetBall(true);
  G.hintT = i === 0 ? 4.5 : 0;
  Elf.hud();
  Elf.stars(Save.data.stars[i]||0);
}

function resetBall(atStart){
  const b = G.ball;
  b.x = G.start.x; b.y = G.start.y;
  b.vx = 0; b.vy = 0; b.alive = true; b.scale = atStart ? 1 : 0.2;
  b.trail.length = 0;
  G.tilt.x = 0; G.tilt.y = 0;
  G.tiltSmooth.x = 0; G.tiltSmooth.y = 0;
}

/* ============================================================
   8. BOARD PRE-RENDER
   ============================================================ */
let caseCanvas = null;
let trayCanvas = null;
const PX = BX+CELL, PY = BY+CELL, PW = BW-2*CELL, PH = BH-2*CELL;

function buildBoard(){
  const S = 2;
  const cv = document.createElement('canvas');
  cv.width = W*S; cv.height = H*S;
  const g = cv.getContext('2d');
  g.scale(S,S);

  // the frame is rigid: case, brass inlay, screws, and the dark recess
  g.save();
  g.shadowColor = 'rgba(48,36,16,.40)';
  g.shadowBlur = 34; g.shadowOffsetY = 16;
  g.fillStyle = '#2a251d';
  roundRect(g, BX, BY, BW, BH, 5); g.fill();
  g.restore();

  g.strokeStyle = 'rgba(255,246,225,.16)'; g.lineWidth = 1.4;
  roundRect(g, BX+1.2, BY+1.2, BW-2.4, BH-2.4, 4.5); g.stroke();

  // recess the tray drops into
  g.fillStyle = '#3d3529';
  g.fillRect(PX-2, PY-2, PW+4, PH+4);
  const cav = g.createLinearGradient(PX, PY, PX+PW*0.5, PY+PH);
  cav.addColorStop(0,'rgba(20,15,8,.55)');
  cav.addColorStop(.5,'rgba(20,15,8,.18)');
  cav.addColorStop(1,'rgba(20,15,8,.42)');
  g.fillStyle = cav;
  g.fillRect(PX-2, PY-2, PW+4, PH+4);

  // brass inlay around the mouth of the recess
  g.strokeStyle = 'rgba(200,145,47,.80)'; g.lineWidth = 2.2;
  g.strokeRect(PX-3, PY-3, PW+6, PH+6);
  g.strokeStyle = 'rgba(255,232,180,.38)'; g.lineWidth = 1;
  g.strokeRect(PX-5.5, PY-5.5, PW+11, PH+11);

  const screws=[[BX+CELL/2,BY+CELL/2],[BX+BW-CELL/2,BY+CELL/2],[BX+CELL/2,BY+BH-CELL/2],[BX+BW-CELL/2,BY+BH-CELL/2]];
  for(const [sx,sy] of screws){
    g.fillStyle='rgba(214,178,110,.55)';
    g.beginPath(); g.arc(sx,sy,5.2,0,TAU); g.fill();
    g.strokeStyle='rgba(30,22,8,.75)'; g.lineWidth=1.4;
    g.beginPath(); g.moveTo(sx-3.4,sy-2.2); g.lineTo(sx+3.4,sy+2.2); g.stroke();
    g.fillStyle='rgba(255,244,214,.65)';
    g.beginPath(); g.arc(sx-1.4,sy-1.7,1.6,0,TAU); g.fill();
  }
  caseCanvas = cv;

  // the tray itself tilts
  const tv = document.createElement('canvas');
  tv.width = W*S; tv.height = H*S;
  const t = tv.getContext('2d');
  t.scale(S,S);

  t.save();
  t.beginPath(); t.rect(PX, PY, PW, PH); t.clip();

  t.fillStyle = C.paper;
  t.fillRect(PX, PY, PW, PH);

  const grad = t.createLinearGradient(PX, PY, PX+PW*0.7, PY+PH);
  grad.addColorStop(0,'rgba(255,252,242,.85)');
  grad.addColorStop(.5,'rgba(246,238,220,.35)');
  grad.addColorStop(1,'rgba(214,198,166,.30)');
  t.fillStyle = grad; t.fillRect(PX, PY, PW, PH);

  let seed = 11;
  const rnd = () => (seed = (seed*16807)%2147483647) / 2147483647;
  for(let i=0;i<5200;i++){
    const x = PX + rnd()*PW, y = PY + rnd()*PH;
    t.fillStyle = rnd() > .5 ? 'rgba(96,80,52,.07)' : 'rgba(255,255,255,.34)';
    t.fillRect(x, y, 1.2, 1.2);
  }

  t.strokeStyle = 'rgba(96,80,52,.13)'; t.lineWidth = 1;
  for(let r=1;r<ROWS-1;r++){
    for(let c2=1;c2<COLS-1;c2++){
      const x = BX+c2*CELL, y = BY+r*CELL;
      t.beginPath();
      t.moveTo(x-3,y); t.lineTo(x+3,y);
      t.moveTo(x,y-3); t.lineTo(x,y+3);
      t.stroke();
    }
  }

  const sh = 18;
  let lg;
  lg = t.createLinearGradient(0,PY,0,PY+sh); lg.addColorStop(0,'rgba(34,24,8,.20)'); lg.addColorStop(1,'rgba(34,24,8,0)');
  t.fillStyle=lg; t.fillRect(PX,PY,PW,sh);
  lg = t.createLinearGradient(0,PY+PH,0,PY+PH-sh); lg.addColorStop(0,'rgba(34,24,8,.22)'); lg.addColorStop(1,'rgba(34,24,8,0)');
  t.fillStyle=lg; t.fillRect(PX,PY+PH-sh,PW,sh);
  lg = t.createLinearGradient(PX,0,PX+sh,0); lg.addColorStop(0,'rgba(34,24,8,.18)'); lg.addColorStop(1,'rgba(34,24,8,0)');
  t.fillStyle=lg; t.fillRect(PX,PY,sh,PH);
  lg = t.createLinearGradient(PX+PW,0,PX+PW-sh,0); lg.addColorStop(0,'rgba(34,24,8,.18)'); lg.addColorStop(1,'rgba(34,24,8,0)');
  t.fillStyle=lg; t.fillRect(PX+PW-sh,PY,sh,PH);

  t.save();
  t.strokeStyle = '#6b5a36'; t.lineWidth = 2;
  t.globalAlpha = 0.055; t.beginPath(); t.arc(BX+BW/2, BY+BH/2, 196, 0, TAU); t.stroke();
  t.globalAlpha = 0.045; t.beginPath(); t.arc(BX+BW/2, BY+BH/2, 152, 0, TAU); t.stroke();
  t.globalAlpha = 0.035; t.beginPath(); t.arc(BX+BW/2, BY+BH/2, 104, 0, TAU); t.stroke();
  t.restore();

  const map = LEVELS[G.level].map;
  const isWall = (c2,r) => (r<0||r>=ROWS||c2<0||c2>=COLS) ? true : map[r][c2] === '#';
  const inner = G.walls.filter(w => w.r>0 && w.r<ROWS-1 && w.c>0 && w.c<COLS-1);

  t.save();
  t.shadowColor = 'rgba(44,32,12,.45)';
  t.shadowBlur = 10; t.shadowOffsetY = 7;
  t.fillStyle = 'rgba(44,32,12,.5)';
  for(const w of inner) t.fillRect(w.x+0.5, w.y+0.5, w.w, w.h);
  t.restore();

  t.fillStyle = '#767768';
  for(const w of inner) t.fillRect(w.x, w.y, w.w, w.h);

  t.save();
  t.beginPath();
  for(const w of inner) t.rect(w.x, w.y, w.w, w.h);
  t.clip();
  const wg = t.createLinearGradient(0, BY, 0, BY+BH);
  wg.addColorStop(0,'rgba(255,252,238,.16)'); wg.addColorStop(.55,'rgba(255,250,232,.02)');
  wg.addColorStop(1,'rgba(28,28,20,.22)');
  t.fillStyle = wg; t.fillRect(BX, BY, BW, BH);
  t.restore();

  for(const w of inner){
    if(!isWall(w.c, w.r+1)){
      const sg = t.createLinearGradient(0, w.y+w.h-12, 0, w.y+w.h);
      sg.addColorStop(0,'rgba(52,54,44,0)'); sg.addColorStop(1,'#43453a');
      t.fillStyle = sg; t.fillRect(w.x, w.y+w.h-12, w.w, 12);
    }
  }

  // brass rivets only on the outer corners of a wall body
  const near = (w, dc, dr) => inner.some(o => o.c===w.c+dc && o.r===w.r+dr);
  for(const w of inner){
    const pts = [];
    if(!near(w,0,-1) && !near(w,-1,0)) pts.push([w.x+5.5, w.y+5.5]);
    if(!near(w,0,-1) && !near(w,1,0))  pts.push([w.x+w.w-5.5, w.y+5.5]);
    if(!near(w,0,1) && !near(w,-1,0))  pts.push([w.x+5.5, w.y+w.h-5.5]);
    if(!near(w,0,1) && !near(w,1,0))   pts.push([w.x+w.w-5.5, w.y+w.h-5.5]);
    for(const [rx, ry] of pts){
      t.fillStyle = 'rgba(32,28,18,.35)';
      t.beginPath(); t.arc(rx+.5, ry+.7, 2.2, 0, TAU); t.fill();
      t.fillStyle = 'rgba(206,168,96,.92)';
      t.beginPath(); t.arc(rx, ry, 1.9, 0, TAU); t.fill();
      t.fillStyle = 'rgba(255,238,196,.8)';
      t.beginPath(); t.arc(rx-.5, ry-.6, .8, 0, TAU); t.fill();
    }
  }

  const lit = new Path2D(), dark = new Path2D();
  for(const w of inner){
    const x=w.x, y=w.y, ww=w.w, hh=w.h;
    if(!isWall(w.c, w.r-1)){ lit.moveTo(x, y+0.8); lit.lineTo(x+ww, y+0.8); }
    if(!isWall(w.c-1, w.r)){ lit.moveTo(x+0.8, y); lit.lineTo(x+0.8, y+hh); }
    if(!isWall(w.c, w.r+1)){ dark.moveTo(x, y+hh-1); dark.lineTo(x+ww, y+hh-1); }
    if(!isWall(w.c+1, w.r)){ dark.moveTo(x+ww-1, y); dark.lineTo(x+ww-1, y+hh); }
  }
  t.lineCap='butt'; t.lineJoin='round';
  t.lineWidth = 1.6; t.strokeStyle = 'rgba(226,228,206,.55)'; t.stroke(lit);
  t.lineWidth = 1.6; t.strokeStyle = 'rgba(32,30,20,.7)'; t.stroke(dark);

  t.save();
  t.beginPath();
  for(const w of inner) t.rect(w.x, w.y, w.w, w.h);
  t.clip();
  let s2 = 3;
  const rnd2 = () => (s2 = (s2*48271)%2147483647) / 2147483647;
  for(let i=0;i<2600;i++){
    const x = BX + rnd2()*BW, y = BY + rnd2()*BH;
    t.fillStyle = rnd2() > .5 ? 'rgba(255,240,210,.07)' : 'rgba(0,0,0,.12)';
    t.fillRect(x,y,1.7,1.7);
  }
  t.restore();

  for(const h of G.holes){
    const rg = t.createRadialGradient(h.x, h.y+1, 1, h.x, h.y, HOLE_R);
    rg.addColorStop(0,'#080706'); rg.addColorStop(.68,'#14120e'); rg.addColorStop(1,'#3b3327');
    t.fillStyle = rg;
    t.beginPath(); t.arc(h.x,h.y,HOLE_R,0,TAU); t.fill();
    t.strokeStyle = 'rgba(255,250,235,.42)'; t.lineWidth = 1.6;
    t.beginPath(); t.arc(h.x,h.y,HOLE_R-0.6, Math.PI*1.05, Math.PI*1.95); t.stroke();
    t.strokeStyle = 'rgba(52,38,14,.40)'; t.lineWidth = 2.6;
    t.beginPath(); t.arc(h.x,h.y,HOLE_R+1, -Math.PI*0.2, Math.PI*0.5); t.stroke();
  }

  t.restore(); // tray clip

  // crisp rim on the tray edge
  t.strokeStyle = 'rgba(255,248,232,.55)'; t.lineWidth = 1;
  t.strokeRect(PX+0.5, PY+0.5, PW-1, PH-1);
  t.strokeStyle = 'rgba(40,30,12,.55)';
  t.strokeRect(PX+1.5, PY+1.5, PW-3, PH-3);

  trayCanvas = tv;
}

/* ============================================================
   9. RESIZE / DESK
   ============================================================ */
function resize(){
  dpr = Math.min(window.devicePixelRatio||1, 2);
  cw = window.innerWidth; ch = window.innerHeight;
  canvas.width = Math.floor(cw*dpr);
  canvas.height = Math.floor(ch*dpr);
  canvas.style.width = cw+'px';
  canvas.style.height = ch+'px';
  scale = Math.min(cw/W, (ch - (ch < 560 ? 8 : 0))/H);
  offX = (cw - W*scale)/2;
  offY = (ch - H*scale)/2;
  const hud = document.getElementById('hud');
  const h = Math.max(42, HEAD*scale);
  hud.style.left = Math.max(0,offX)+'px';
  hud.style.top = offY+'px';
  hud.style.width = Math.min(cw, W*scale)+'px';
  hud.style.height = h+'px';
  hud.style.fontSize = (cw < 620 ? 10.5 : 12) + 'px';
}
window.addEventListener('resize', resize);

let deskPattern = null;
function buildDeskPattern(){
  const t = document.createElement('canvas');
  t.width = t.height = 180;
  const g = t.getContext('2d');
  let sd = 991;
  const rnd = () => (sd = (sd*16807)%2147483647) / 2147483647;
  for(let i=0;i<2600;i++){
    const x = rnd()*180, y = rnd()*180;
    g.fillStyle = rnd() > .5 ? 'rgba(255,248,232,.10)' : 'rgba(70,56,32,.10)';
    g.fillRect(x,y,1.4,1.4);
  }
  g.strokeStyle = 'rgba(90,74,46,.05)'; g.lineWidth = 1;
  for(let i=0;i<180;i+=6){
    g.beginPath(); g.moveTo(i,0); g.lineTo(i,180); g.stroke();
    g.beginPath(); g.moveTo(0,i); g.lineTo(180,i); g.stroke();
  }
  deskPattern = ctx.createPattern(t,'repeat');
}

function toWorld(clientX, clientY){
  return { x:(clientX-offX)/scale, y:(clientY-offY)/scale };
}
