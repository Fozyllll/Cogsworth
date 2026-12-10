
/* ============================================================
   12. PHYSICS
   ============================================================ */
const ACCEL = 1320;
const DAMP = 3.4;
const REST = 0.34;

function collideCircleRect(b, w){
  const cx = clamp(b.x, w.x, w.x+w.w);
  const cy = clamp(b.y, w.y, w.y+w.h);
  let dx = b.x-cx, dy = b.y-cy;
  let d2 = dx*dx+dy*dy;
  if(d2 > R*R) return 0;

  let nx, ny, pen;
  if(d2 > 0.0001){
    const d = Math.sqrt(d2);
    nx = dx/d; ny = dy/d; pen = R-d;
  } else {
    const left = b.x-w.x, right = w.x+w.w-b.x, top = b.y-w.y, bot = w.y+w.h-b.y;
    const m = Math.min(left,right,top,bot);
    if(m===left){ nx=-1; ny=0; pen=R+left; }
    else if(m===right){ nx=1; ny=0; pen=R+right; }
    else if(m===top){ nx=0; ny=-1; pen=R+top; }
    else { nx=0; ny=1; pen=R+bot; }
  }
  b.x += nx*pen; b.y += ny*pen;
  const vn = b.vx*nx + b.vy*ny;
  if(vn < 0){
    b.vx -= (1+REST)*vn*nx;
    b.vy -= (1+REST)*vn*ny;
    b.vx *= 0.965; b.vy *= 0.965;
    return -vn;
  }
  return 0;
}

function die(reason){
  if(G.phase !== 'playing') return;
  const b = G.ball;
  b.alive = false;
  G.phase = 'falling'; G.fallT = 0; G.fallReason = reason;
  G.deaths++;
  G.flash = 1; G.shake = reason === 'spike' ? 7 : 5;
  if(reason === 'spike'){ Audio.sting(); for(let i=0;i<10;i++) spawnParticle(b.x,b.y,'rgba(220,206,170,.9)',2.2,190); }
  else if(reason === 'press'){ Audio.clang(); for(let i=0;i<8;i++) spawnParticle(b.x,b.y,'rgba(120,128,124,.8)',2.0,150); }
  else Audio.fall();
  ring(b.x, b.y, reason === 'spike' ? '#e6eeed' : 'rgba(200,145,47,.7)', R, 22, 0.4);
}

function physics(dt){
  const b = G.ball;
  if(!b.alive) return;

  updateEntities(dt);

  b.vx += G.tiltSmooth.x * ACCEL * dt;
  b.vy += G.tiltSmooth.y * ACCEL * dt;

  const damp = Math.exp(-DAMP*dt);
  b.vx *= damp; b.vy *= damp;

  const sp = Math.hypot(b.vx,b.vy);
  const tl = Math.hypot(G.tiltSmooth.x,G.tiltSmooth.y);
  if(sp < 9 && tl < 0.10){ b.vx = 0; b.vy = 0; }

  b.x += b.vx*dt; b.y += b.vy*dt;

  let bump = 0;
  for(const w of G.walls){
    if(b.x < w.x-R || b.x > w.x+w.w+R || b.y < w.y-R || b.y > w.y+w.h+R) continue;
    const f = collideCircleRect(b, w);
    if(f > bump) bump = f;
  }
  for(const w of G.dynWalls){
    if(b.x < w.x-R || b.x > w.x+w.w+R || b.y < w.y-R || b.y > w.y+w.h+R) continue;
    const f = collideCircleRect(b, w);
    if(f > bump) bump = f;
  }
  if(bump > 60){
    Audio.thud(bump);
    G.shake = Math.min(5, bump*0.012);
    if(bump > 200) for(let i=0;i<5;i++) spawnParticle(b.x,b.y,'rgba(120,100,64,.5)',1.6,120);
  }

  if(b.x < BX+R){ b.x = BX+R; b.vx = Math.abs(b.vx)*REST; }
  if(b.x > BX+BW-R){ b.x = BX+BW-R; b.vx = -Math.abs(b.vx)*REST; }
  if(b.y < BY+R){ b.y = BY+R; b.vy = Math.abs(b.vy)*REST; }
  if(b.y > BY+BH-R){ b.y = BY+BH-R; b.vy = -Math.abs(b.vy)*REST; }

  // ---- spikes
  for(const s of G.spikes){
    if(Math.abs(b.x-s.x) < CELL/2-R*0.55 && Math.abs(b.y-s.y) < CELL/2-R*0.55){ die('spike'); return; }
  }

  // ---- presses
  for(const p of G.presses){
    if((p.drop||0) > 0.6 && Math.abs(b.x-p.x) < CELL/2-R*0.35 && Math.abs(b.y-p.y) < CELL/2-R*0.35){ die('press'); return; }
  }

  // ---- trapdoors
  for(const tr of G.traps){
    const inside = Math.abs(b.x-tr.x) < CELL/2-3 && Math.abs(b.y-tr.y) < CELL/2-3;
    if(!inside) continue;
    if(!tr.open && tr.cool <= 0){ tr.open = true; tr.t = 0; Audio.shutter(); }
    if(tr.open){ die('pit'); return; }
  }

  // ---- decoy hatches
  for(const f of G.fakes){
    if(Math.hypot(b.x-f.x, b.y-f.y) < EXIT_R+3){
      if(!f.shut){
        f.shut = true;
        Audio.clang(); G.shake = 6;
        ring(f.x,f.y,C.rust,EXIT_R,40,0.6);
      }
      const dx = b.x-f.x, dy = b.y-f.y, d = Math.hypot(dx,dy)||1;
      b.x = f.x + dx/d*(EXIT_R+5);
      b.y = f.y + dy/d*(EXIT_R+5);
    }
  }

  // ---- cogs
  for(let i=0;i<G.cogs.length;i++){
    const c = G.cogs[i];
    if(c.got) continue;
    if(Math.hypot(b.x-c.x, b.y-c.y) < R+COG_R){
      c.got = true; G.collected++;
      Audio.chime(G.collected-1);
      ring(c.x,c.y,C.brassHi,COG_R,26,0.5);
      for(let k=0;k<9;k++) spawnParticle(c.x,c.y,'rgba(242,214,143,.9)',2.2,150);
      Elf.hud();
      if(G.collected === G.totalCogs){
        G.exit.open = true; Audio.hatch();
        ring(G.exit.x,G.exit.y,C.tealHi,EXIT_R,60,0.9);
      }
    }
  }

  // ---- hatch
  if(G.exit.open && Math.hypot(b.x-G.exit.x, b.y-G.exit.y) < EXIT_R-2){
    completeLevel(); return;
  } else if(!G.exit.open && Math.hypot(b.x-G.exit.x, b.y-G.exit.y) < EXIT_R-2){
    const dx = b.x-G.exit.x, dy = b.y-G.exit.y, d = Math.hypot(dx,dy)||1;
    b.x = G.exit.x + dx/d*(EXIT_R+2);
    b.y = G.exit.y + dy/d*(EXIT_R+2);
  }

  // ---- pits
  for(const h of G.holes){
    if(Math.hypot(b.x-h.x, b.y-h.y) < HOLE_R - R*0.45){ die('pit'); return; }
  }

  if(sp > 60){
    b.trail.push({x:b.x,y:b.y});
    if(b.trail.length > 9) b.trail.shift();
  } else if(b.trail.length){
    b.trail.shift();
  }
}

function spawnParticle(x,y,col,size,speed){
  const a = Math.random()*TAU, v = speed*(0.35+Math.random());
  G.particles.push({ x,y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:0.5+Math.random()*0.35, max:0.85, size, col });
}
function ring(x,y,col,r,grow,life){
  G.rings.push({x,y,col,r,r0:r,grow,life,max:life,w:2.2});
}

/* ============================================================
   13. FLOW
   ============================================================ */
const Elf = {
  hud(){
    document.getElementById('lvl').textContent = String(G.level+1).padStart(2,'0');
    document.getElementById('lvltotal').textContent = String(LEVELS.length);
    document.getElementById('cogs').textContent = G.collected;
    document.getElementById('cogmax').textContent = G.totalCogs;
  },
  time(){ document.getElementById('time').textContent = fmt(G.time); },
  stars(n){
    const el = document.getElementById('stars');
    let html = '';
    for(let i=0;i<3;i++){
      html += '<svg width="11" height="11" viewBox="0 0 12 12"><path d="M6 0.8L7.6 4.3 11.3 4.7 8.5 7.2 9.3 10.9 6 9 2.7 10.9 3.5 7.2 0.7 4.7 4.4 4.3z" fill="'+(i<n?'#c8912f':'none')+'" stroke="'+(i<n?'#c8912f':'#b6ab93')+'" stroke-width="1"/></svg>';
    }
    el.innerHTML = html;
  }
};

function showOverlay(id){
  document.querySelectorAll('.overlay').forEach(o=>o.classList.remove('on'));
  document.getElementById('ovHome').classList.remove('on');
  if(id) document.getElementById(id).classList.add('on');
}

function firstPlayable(){
  for(let i=0;i<LEVELS.length;i++) if(Save.unlocked(i) && !(Save.data.stars[i] > 0)) return i;
  return 0;
}

const CH_BLURB = {
  'The Works': 'Five quiet turns to learn the floor, the walls and your own weight.',
  'The Needle Room': 'The floor grows teeth. Thin needles, thinner lanes.',
  'The Press Room': 'Iron comes down on a beat. Trapdoors wait for a pause.',
  'The Clock': 'Everything the workshop has, wired into one escapement.'
};
const ROMAN = ['I','II','III','IV','V','VI'];
function chapterIndex(name){
  const seen = [];
  for(const L of LEVELS) if(seen.indexOf(L.chapter) < 0) seen.push(L.chapter);
  return Math.max(0, seen.indexOf(name));
}
function chapterRange(name){
  let a = -1, b = -1;
  LEVELS.forEach((L,i)=>{ if(L.chapter === name){ if(a < 0) a = i; b = i; } });
  return [a, b];
}

function openHome(){
  clearToasts();
  G.phase = 'home';
  Audio.resume();
  Audio.roll(0, false);
  document.body.classList.remove('playing');
  renderHome();
  showOverlay(null);
  document.getElementById('ovHome').classList.add('on');
  requestAnimationFrame(drawPath);
}

function chapterGroups(){
  const out = [];
  LEVELS.forEach((L,i)=>{
    let c = out.filter(x=>x.name===L.chapter)[0];
    if(!c){ c = { name:L.chapter, items:[] }; out.push(c); }
    c.items.push(i);
  });
  return out;
}

function renderHome(){
  const grid = document.getElementById('lvGrid');
  const next = firstPlayable();
  const groups = chapterGroups();
  const curName = LEVELS[next].chapter;
  let html = '';
  groups.forEach((c, ci)=>{
    const cur = c.name === curName;
    html += '<div class="mrow"><span class="rlab'+(cur?' cur':'')+'"><b>'+ROMAN[ci]+'</b>'+c.name+'</span><div class="rnode">';
    for(const i of c.items){
      const st = Save.data.stars[i]|0;
      const unlocked = Save.unlocked(i);
      let dots = '';
      for(let k=0;k<3;k++) dots += '<i class="'+(k<st?'on':'')+'"></i>';
      html += '<button class="node'+(unlocked?'':' locked')+(i===next?' now':'')+(st>0?' done':'')+'" data-i="'+i+'"'
           +  (unlocked?'':' disabled') + ' title="'+LEVELS[i].name+'">'
           +  '<span class="num">'+(i+1)+'</span>'
           +  (unlocked ? '<span class="nstars">'+dots+'</span>'
                        : '<span class="lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg></span>')
           +  '</button>';
    }
    html += '</div></div>';
  });
  grid.innerHTML = html;

  let list = '<h3>Chapters</h3>';
  let totStars = 0;
  groups.forEach((c, ci)=>{
    let st = 0;
    for(const i of c.items) st += Save.data.stars[i]|0;
    const max = c.items.length*3;
    totStars += st;
    list += '<div class="crow'+(c.name===curName?' cur':'')+'"><span class="rn">'+ROMAN[ci]+'</span>'
          + '<span class="cn">'+c.name.replace(/^The /,'')+'</span>'
          + '<span class="cb"><i style="width:'+(max?st/max*100:0)+'%"></i></span>'
          + '<span class="ct">'+st+'/'+max+'</span></div>';
  });
  document.getElementById('chapList').innerHTML = list;

  const ch = curName;
  const [a, b] = chapterRange(ch);
  let chStars = 0, chMax = 0;
  for(let i=a;i<=b;i++){ chStars += Save.data.stars[i]|0; chMax += 3; }

  document.getElementById('chapKick').textContent = 'Chapter ' + ROMAN[chapterIndex(ch)];
  document.getElementById('chapName').textContent = ch;
  const sn = document.getElementById('sealNum'); if(sn) sn.textContent = ROMAN[chapterIndex(ch)];
  document.getElementById('chapLine').textContent = CH_BLURB[ch] || '';
  document.getElementById('chapBar').style.width = (chMax ? (chStars/chMax*100) : 0) + '%';
  document.getElementById('chapCount').textContent = chStars + ' / ' + chMax + ' stars';
  document.getElementById('mapTitle').textContent = LEVELS.length + ' turns';
  document.getElementById('playSub').textContent = 'turn ' + String(next+1).padStart(2,'0');
  document.getElementById('wallet').textContent = Save.data.brass;
  document.getElementById('wallet2').textContent = Save.data.brass;
  document.getElementById('starTotal').textContent = totStars;
  document.getElementById('starMax').textContent = '/ ' + (LEVELS.length*3);
  renderShop();
  requestAnimationFrame(drawPath);
}

function drawPath(){
  const svg = document.getElementById('pathSvg');
  const host = document.querySelector('.hmap');
  if(!svg || !host) return;
  const nodes = Array.prototype.slice.call(document.querySelectorAll('#lvGrid .node'));
  if(nodes.length < 2){ svg.innerHTML = ''; return; }
  const hb = host.getBoundingClientRect();
  const pts = nodes.map(n=>{
    const r = n.getBoundingClientRect();
    return { x:r.left-hb.left+r.width/2, y:r.top-hb.top+r.height/2 };
  });
  const d = pts.reduce((acc,p,i)=>{
    if(i===0) return 'M'+p.x.toFixed(1)+' '+p.y.toFixed(1);
    const a = pts[i-1];
    if(Math.abs(a.y-p.y) < 2) return acc+' L'+p.x.toFixed(1)+' '+p.y.toFixed(1);
    const my = (a.y+p.y)/2;
    return acc+' C'+a.x.toFixed(1)+' '+my.toFixed(1)+' '+p.x.toFixed(1)+' '+my.toFixed(1)+' '+p.x.toFixed(1)+' '+p.y.toFixed(1);
  }, '');
  const next = firstPlayable();
  const cut = Math.min(next, pts.length-1);
  let prog = '';
  for(let i=0;i<=cut;i++){
    const p = pts[i];
    if(i===0) prog = 'M'+p.x.toFixed(1)+' '+p.y.toFixed(1);
    else { const a = pts[i-1]; const my = (a.y+p.y)/2;
      prog += Math.abs(a.y-p.y) < 2 ? ' L'+p.x.toFixed(1)+' '+p.y.toFixed(1)
        : ' C'+a.x.toFixed(1)+' '+my.toFixed(1)+' '+p.x.toFixed(1)+' '+my.toFixed(1)+' '+p.x.toFixed(1)+' '+p.y.toFixed(1); }
  }
  svg.innerHTML =
    '<path d="'+d+'" fill="none" stroke="rgba(200,145,47,.26)" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>' +
    (cut > 0 ? '<path d="'+prog+'" fill="none" stroke="rgba(242,214,143,.75)" stroke-width="2.5" stroke-linecap="round"/>' : '');
}

const tipSeen = {};
let tipToken = 0;
function clearToasts(){
  tipToken++;
  const w = document.getElementById('toasts'); if(w) w.innerHTML = '';
}
function later(fn, ms){
  const tok = tipToken;
  return setTimeout(()=>{ if(tok === tipToken) fn(); }, ms);
}
function toast(html, ms){
  const wrap = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = html;
  wrap.appendChild(el);
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(), 340); }, ms || 3400);
}

function showIntro(i){
  const L = LEVELS[i];
  const cogs = (L.map.join('').match(/o/g) || []).length;
  document.getElementById('introK').textContent = 'Chapter ' + ROMAN[chapterIndex(L.chapter)];
  document.getElementById('introT').textContent = L.name;
  document.getElementById('introP').textContent = 'par ' + fmt(L.par).replace(/\.\d$/,'') + ' \u00b7 ' + cogs + ' cogs';
  const el = document.getElementById('intro');
  el.classList.add('on');
  clearTimeout(showIntro._t);
  showIntro._t = setTimeout(()=>el.classList.remove('on'), 1150);
}

function renderShop(){
  const list = document.getElementById('shopList');
  let html = '';
  const owned = Save.data.owned, cur = Save.data.skin;
  for(const sk of SKINS){
    const has = owned.indexOf(sk.id) >= 0;
    const on = cur === sk.id;
    const c = sk.cols;
    html += '<div class="skin'+(on?' on':'')+'">'
      + '<span class="swatch" style="background:radial-gradient(circle at 34% 30%,'+c[0]+','+c[1]+' 40%,'+c[2]+' 78%,'+c[3]+')"></span>'
      + '<span class="nm">'+sk.name+'<small>'+sk.hint+'</small></span>';
    if(on) html += '<button class="buy worn" disabled>Worn</button>';
    else if(has) html += '<button class="buy" data-wear="'+sk.id+'">Wear</button>';
    else html += '<button class="buy" data-buy="'+sk.id+'"'+(Save.data.brass < sk.price ? ' disabled':'')+'>'
      + '<svg width="10" height="10" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="#c08a20"/><circle cx="6" cy="6" r="1.9" fill="#f8ecd2"/></svg>'
      + sk.price + '</button>';
    html += '</div>';
  }
  list.innerHTML = html;
}

function startGame(){
  Audio.init(); Audio.resume();
  openHome();
}

function loadAndPlay(i){
  if(!Save.unlocked(i)) return;
  Audio.init(); Audio.resume(); Audio.click();
  showOverlay(null);
  document.getElementById('ovHome').classList.remove('on');
  document.body.classList.add('playing');
  G.phase = 'playing';
  clearToasts();
  loadLevel(i);
  Elf.stars(Save.data.stars[i]|0);
  showIntro(i);
  const L = LEVELS[i];
  if(i !== 0 && !(Save.data.stars[i] > 0) && L.tip && !tipSeen[i]){
    tipSeen[i] = true;
    later(()=>{ if(G.phase==='playing'||G.phase==='paused') toast('<b>Mind</b> '+L.tip, 4600); }, 1500);
  }
  if(i === 0 && !(Save.data.stars[0] > 0)){
    later(()=>toast('Steer with the pointer. The marble follows your hand.', 4400), 2200);
    later(()=>toast('Take every cog, then roll into the hatch.', 4400), 6300);
  }
}

function completeLevel(){
  const L = LEVELS[G.level];
  G.phase = 'clear';
  const t = G.time;
  let s = 1;
  if(t <= L.par) s = 3;
  else if(t <= L.par*1.45) s = 2;
  const before = Save.data.stars[G.level]|0;
  Save.data.stars[G.level] = Math.max(before, s);
  const bt = Save.data.times[G.level] || 0;
  Save.data.times[G.level] = bt > 0 ? Math.min(bt, t) : t;
  Save.data.brass += G.collected + 5 + (s === 3 ? 10 : 0);
  Save.flush();
  Audio.win();

  document.getElementById('clearEyebrow').textContent = 'Turn ' + String(G.level+1).padStart(2,'0') + ' cleared';
  document.getElementById('clearTitle').textContent = L.name;
  document.getElementById('clearTime').textContent = fmt(t).replace(/\.\d$/,'');
  document.getElementById('clearPar').textContent = fmt(L.par).replace(/\.\d$/,'');
  document.getElementById('nextBtn').textContent = (G.level === LEVELS.length-1) ? 'Finish' : 'Next turn';
  let html='';
  for(let i=0;i<3;i++){
    html += '<svg width="34" height="34" viewBox="0 0 12 12"><path d="M6 0.8L7.6 4.3 11.3 4.7 8.5 7.2 9.3 10.9 6 9 2.7 10.9 3.5 7.2 0.7 4.7 4.4 4.3z" fill="'+(i<s?'#c8912f':'none')+'" stroke="'+(i<s?'#a8762a':'#c0b49b')+'" stroke-width="0.8"/></svg>';
  }
  document.getElementById('clearStars').innerHTML = html;

  const note = document.getElementById('clearNote');
  if(s === 3) note.textContent = 'Under par. Clean work.';
  else if(G.deaths > 0) note.textContent = 'Beat ' + fmt(L.par).replace(/\.\d$/,'') + ' for three. Mind the teeth.';
  else note.textContent = 'Beat ' + fmt(L.par).replace(/\.\d$/,'') + ' for three.';
  Elf.stars(Save.data.stars[G.level]);
  setTimeout(()=>{ if(G.phase==='clear') showOverlay('ovClear'); }, 420);
}

function nextLevel(){
  Audio.click();
  if(G.level === LEVELS.length-1) endGame();
  else loadAndPlay(G.level+1);
}

function endGame(){
  G.phase = 'end';
  const total = Save.totalStars;
  document.getElementById('endStars').textContent = total;
  const sum = Save.data.times.reduce((a,b)=>a+b,0) || G.time;
  document.getElementById('endTime').textContent = fmt(sum).replace(/\.\d$/,'');
  document.getElementById('endTag').textContent =
    total >= 30 ? 'Nothing left but polishing.' :
    total >= 20 ? 'A tidy piece of work.' : 'Room to wind it tighter.';
  showOverlay('ovEnd');
}

function togglePause(){
  if(G.phase === 'playing'){ G.phase='paused'; showOverlay('ovPause'); }
  else if(G.phase === 'paused'){ G.phase='playing'; showOverlay(null); Audio.resume(); }
}

/* ============================================================
   14. INPUT
   ============================================================ */
const isCoarse = window.matchMedia('(pointer: coarse)').matches;
const ptr = { down:false, ax:0, ay:0 };

function setTiltFromPointer(wx, wy){
  let tx, ty;
  if(isCoarse){
    if(!ptr.down){ G.tilt.x=0; G.tilt.y=0; return; }
    tx = (wx-ptr.ax)/95; ty = (wy-ptr.ay)/95;
  } else {
    const cx = BX+BW/2, cy = BY+BH/2;
    tx = (wx-cx)/235; ty = (wy-cy)/235;
  }
  const l = Math.hypot(tx,ty);
  if(l > 1){ tx/=l; ty/=l; }
  G.tilt.x = tx; G.tilt.y = ty;
}

canvas.addEventListener('pointerdown', e=>{
  Audio.init(); Audio.resume();
  const p = toWorld(e.clientX, e.clientY);
  ptr.down = true;
  if(isCoarse){ ptr.ax = p.x; ptr.ay = p.y; }
  canvas.setPointerCapture?.(e.pointerId);
  setTiltFromPointer(p.x,p.y);
});
canvas.addEventListener('pointermove', e=>{
  const p = toWorld(e.clientX, e.clientY);
  setTiltFromPointer(p.x,p.y);
});
canvas.addEventListener('pointerup', ()=>{ ptr.down=false; if(isCoarse){ G.tilt.x=0; G.tilt.y=0; } });
canvas.addEventListener('pointercancel', ()=>{ ptr.down=false; G.tilt.x=0; G.tilt.y=0; });

let mouseOver = false;
canvas.addEventListener('pointerenter', ()=>{ mouseOver = true; });
canvas.addEventListener('pointerleave', ()=>{ mouseOver = false; if(!ptr.down){ G.tilt.x=0; G.tilt.y=0; } });

window.addEventListener('keydown', e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)) e.preventDefault();
  G.keys[e.code] = true;
  if(e.code === 'KeyP' || e.code === 'Escape'){
    if(G.phase==='playing' || G.phase==='paused') togglePause();
  }
  if(e.code === 'Space' || e.code === 'Enter'){
    if(G.phase==='clear') nextLevel();
    else if(G.phase==='end') openHome();
    else if(G.phase==='home') loadAndPlay(firstPlayable());
  }
});
window.addEventListener('keyup', e=>{ G.keys[e.code] = false; });
window.addEventListener('blur', ()=>{
  G.keys = {}; G.tilt.x=0; G.tilt.y=0;
  if(G.phase === 'playing') togglePause();
});
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden && G.phase === 'playing') togglePause();
});

function handleTiltInput(){
  let kx=0, ky=0;
  if(G.keys['ArrowLeft']||G.keys['KeyA']) kx -= 1;
  if(G.keys['ArrowRight']||G.keys['KeyD']) kx += 1;
  if(G.keys['ArrowUp']||G.keys['KeyW']) ky -= 1;
  if(G.keys['ArrowDown']||G.keys['KeyS']) ky += 1;
  if(kx||ky){
    const l = Math.hypot(kx,ky);
    G.tilt.x = kx/l; G.tilt.y = ky/l;
    return;
  }
  if(!mouseOver && !ptr.down){ G.tilt.x = 0; G.tilt.y = 0; }
}

/* ---- buttons ---- */
document.getElementById('playBtn').addEventListener('click', ()=>{ Audio.init(); Audio.resume(); loadAndPlay(firstPlayable()); });
document.getElementById('nextBtn').addEventListener('click', nextLevel);
document.getElementById('resumeBtn').addEventListener('click', togglePause);
document.getElementById('pauseBtn').addEventListener('click', togglePause);
document.getElementById('restartBtn').addEventListener('click', ()=>{ Audio.click(); showOverlay(null); document.body.classList.add('playing'); loadLevel(G.level); G.phase='playing'; });
document.getElementById('menuBtn').addEventListener('click', ()=>{ Audio.click(); openHome(); });
document.getElementById('againBtn').addEventListener('click', ()=>{ Audio.click(); openHome(); });
document.getElementById('againRetry').addEventListener('click', ()=>{ Audio.click(); loadAndPlay(0); });
document.getElementById('clearHome').addEventListener('click', ()=>{ Audio.click(); openHome(); });

document.getElementById('lvGrid').addEventListener('click', e=>{
  const btn = e.target.closest('.node');
  if(!btn || btn.disabled) return;
  loadAndPlay(parseInt(btn.dataset.i,10));
});

document.getElementById('shopList').addEventListener('click', e=>{
  const buy = e.target.closest('[data-buy]');
  const wear = e.target.closest('[data-wear]');
  if(buy){
    const sk = SKINS.find(k=>k.id===buy.dataset.buy);
    if(!sk || Save.data.brass < sk.price) return;
    Save.data.brass -= sk.price;
    Save.data.owned.push(sk.id);
    Save.data.skin = sk.id;
    Save.flush(); Audio.buy(); renderHome();
  } else if(wear){
    Save.data.skin = wear.dataset.wear;
    Save.flush(); Audio.click(); renderHome();
  }
});

document.getElementById('muteBtn').addEventListener('click', ()=>{
  Audio.muted = !Audio.muted;
  if(Audio.master) Audio.master.gain.value = Audio.muted ? 0 : 0.5;
  document.getElementById('wave1').style.opacity = Audio.muted ? 0.15 : 1;
  document.getElementById('wave2').style.opacity = Audio.muted ? 0.15 : 1;
  Audio.roll(0, false);
  if(!Audio.muted) Audio.click();
});

/* ============================================================
   15. LOOP
   ============================================================ */
let last = performance.now();
let acc = 0;
const STEP = 1/120;

function frame(now){
  requestAnimationFrame(frame);
  let dt = (now-last)/1000;
  last = now;
  if(dt > 0.25) dt = 0.25;

  const k = 1 - Math.exp(-14*dt);
  if(G.phase === 'playing') handleTiltInput();
  G.tiltSmooth.x = lerp(G.tiltSmooth.x, G.tilt.x, k);
  G.tiltSmooth.y = lerp(G.tiltSmooth.y, G.tilt.y, k);

  if(G.phase === 'playing'){
    acc += dt;
    let guard = 0;
    while(acc >= STEP && guard < 8){
      physics(STEP);
      G.time += STEP;
      acc -= STEP; guard++;
      if(G.phase !== 'playing') break;
    }
    Elf.time();
  } else if(G.phase === 'falling'){
    G.fallT += dt;
    G.ball.scale = Math.max(0, 1 - G.fallT*3.4);
    if(G.fallT > 0.30){
      resetBall(false);
      G.phase = 'playing';
    }
  }

  for(let i=G.particles.length-1;i>=0;i--){
    const p = G.particles[i];
    p.life -= dt;
    p.x += p.vx*dt; p.y += p.vy*dt;
    p.vx *= 0.94; p.vy *= 0.94;
    if(p.life <= 0) G.particles.splice(i,1);
  }
  for(let i=G.rings.length-1;i>=0;i--){
    const r = G.rings[i];
    r.life -= dt;
    r.r = r.r0 + (1 - r.life/r.max)*r.grow;
    if(r.life <= 0) G.rings.splice(i,1);
  }
  G.shake *= Math.exp(-9*dt);
  G.flash = Math.max(0, G.flash - dt*2.2);
  if(G.hintT > 0) G.hintT -= dt;

  G.exitAnim = lerp(G.exitAnim, G.exit && G.exit.open ? 1 : 0, 1-Math.exp(-8*dt));

  if(G.ball.scale < 1 && G.phase === 'playing') G.ball.scale = Math.min(1, G.ball.scale + dt*3.2);

  const b = G.ball;
  Audio.roll(G.phase === 'playing' ? Math.hypot(b.vx, b.vy) : 0, G.phase === 'playing' && b.alive);

  draw();
}

/* ============================================================
   16. BOOT
   ============================================================ */
resize();
buildDeskPattern();
loadLevel(0);
G.phase = 'home';
renderHome();
document.getElementById('ovHome').classList.add('on');
requestAnimationFrame(frame);
requestAnimationFrame(drawPath);
setTimeout(()=>{
  const boot = document.getElementById('boot');
  if(boot) boot.classList.add('gone');
}, 620);
window.addEventListener('resize', ()=>{ if(G.phase === 'home') requestAnimationFrame(drawPath); });

window.__cogsworth = { G, loadLevel, buildBoard, startGame, openHome, Save, SKINS, LEVELS,
  completeLevel, nextLevel, endGame, loadAndPlay, togglePause };
})();
</script>
</body>
</html>
