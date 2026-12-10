
/* ============================================================
   10. MECHANISMS
   ============================================================ */
const GATE_PERIOD = 3.6;
function gatePhase(g){ return ((G.elapsed + g.ph*GATE_PERIOD) % GATE_PERIOD); }
function gateOpenness(g){            // 0 = shut, 1 = wide open
  const t = gatePhase(g);
  const shut = 1.95, slide = 0.28;
  if(t < shut) return 0;
  if(t < shut+slide) return (t-shut)/slide;
  if(t < GATE_PERIOD-slide) return 1;
  return (GATE_PERIOD-t)/slide;
}

function updateEntities(dt){
  G.elapsed += dt;
  G.dynWalls = [];
  for(const g of G.gates){
    if(gateOpenness(g) < 0.55) G.dynWalls.push({x:g.x, y:g.y, w:g.w, h:g.h});
  }
  for(const f of G.fakes){
    if(f.shut){ f.t += dt; G.dynWalls.push({x:f.x-EXIT_R, y:f.y-EXIT_R, w:EXIT_R*2, h:EXIT_R*2}); }
  }
  for(const tr of G.traps){
    if(tr.cool > 0) tr.cool -= dt;
    if(tr.open){
      tr.t += dt;
      if(tr.t > 2.6 && tr.cool <= 0){ tr.open = false; tr.t = 0; tr.cool = 0.7; tr.slam = 1; Audio.shutter(); }
    }
    if(tr.slam > 0) tr.slam = Math.max(0, tr.slam - dt*4);
  }
}

/* ============================================================
   11. RENDERING
   ============================================================ */
function drawGear(g,x,y,r,rot,teeth,colors){
  g.save(); g.translate(x,y); g.rotate(rot);
  gearPath(g,0,0,r,teeth);
  g.fillStyle = colors[0]; g.fill();
  g.lineWidth = 1.2; g.strokeStyle = colors[1]; g.stroke();
  g.beginPath(); g.arc(0,0,r*0.34,0,TAU); g.fillStyle = colors[2]; g.fill();
  g.beginPath(); g.arc(0,0,r*0.16,0,TAU); g.fillStyle = colors[1]; g.fill();
  g.restore();
}

function spikeAt(c,r){
  for(const s of G.spikes) if(s.c===c && s.r===r) return true;
  return false;
}

function drawSpikes(g, s){
  const X = s.x-CELL/2, Y = s.y-CELL/2, S = CELL;
  const openT = !spikeAt(s.c,s.r-1), openB = !spikeAt(s.c,s.r+1);
  const openL = !spikeAt(s.c-1,s.r), openR = !spikeAt(s.c+1,s.r);

  // a quiet bed of needles
  g.fillStyle = 'rgba(112,120,110,.05)';
  g.fillRect(X, Y, S, S);

  for(const [dx,dy,rot] of [[-8,-7,-0.05],[8,-7,0.05],[-8,7,-0.07],[8,7,0.07]]){
    g.save();
    g.translate(s.x+dx, s.y+dy+4.6);
    g.rotate(rot);
    const h = 13.4, hw = 2.7;

    g.beginPath();
    g.moveTo(-hw*1.7, 1.5); g.lineTo(hw*1.7, 1.5); g.lineTo(0.4, -h+3.5);
    g.closePath(); g.fillStyle = 'rgba(50,40,20,.12)'; g.fill();

    g.beginPath();
    g.moveTo(-hw, 0.6); g.lineTo(hw, 0.6); g.lineTo(0.2, -h);
    g.closePath();
    const lg = g.createLinearGradient(-hw, 0, hw, -h*0.6);
    lg.addColorStop(0,'#9aa59d'); lg.addColorStop(0.42,'#e8ece2'); lg.addColorStop(1,'#87938b');
    g.fillStyle = lg; g.fill();
    g.strokeStyle = 'rgba(58,66,58,.3)'; g.lineWidth = 0.55; g.stroke();

    g.beginPath();
    g.moveTo(-hw*0.55, 0); g.lineTo(-hw*0.05, 0); g.lineTo(0.15, -h*0.72); g.lineTo(-hw*0.3, -h*0.5);
    g.closePath(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    g.restore();
  }

  const rim = new Path2D(); const o = 0.5;
  if(openT){ rim.moveTo(X, Y+o); rim.lineTo(X+S, Y+o); }
  if(openB){ rim.moveTo(X, Y+S-o); rim.lineTo(X+S, Y+S-o); }
  if(openL){ rim.moveTo(X+o, Y); rim.lineTo(X+o, Y+S); }
  if(openR){ rim.moveTo(X+S-o, Y); rim.lineTo(X+S-o, Y+S); }
  g.lineWidth = 1; g.strokeStyle = 'rgba(96,86,60,.16)'; g.stroke(rim);
}

function drawGate(g, gate){
  const o = gateOpenness(gate);
  const t = gatePhase(gate);
  const warn = t > 1.48 && t < 1.95 ? (t-1.48)/0.47 : 0;
  const x=gate.x, y=gate.y, w=gate.w, h=gate.h;

  // recessed slot the bars drop into
  g.fillStyle = 'rgba(38,30,16,.14)';
  g.fillRect(x+3, y, w-6, h);

  // top + bottom rails
  g.fillStyle = '#6b4a14'; g.fillRect(x+2, y, w-4, 3.4);
  g.fillStyle = '#4a330e'; g.fillRect(x+2, y+h-3.4, w-4, 3.4);
  g.fillStyle = 'rgba(255,232,180,.32)'; g.fillRect(x+2, y, w-4, 1);

  const bh = (h-7)*(1-o);
  if(bh > 0.6){
    for(let i=0;i<3;i++){
      const bx = x + (i+0.5)*w/3 - 1.6;
      const lg = g.createLinearGradient(bx,0,bx+3.2,0);
      lg.addColorStop(0, warn>0 ? '#8f4a2c' : '#7d5a1c');
      lg.addColorStop(.42, warn>0 ? '#e09a76' : '#f0cf8d');
      lg.addColorStop(1, warn>0 ? '#63301c' : '#8d6622');
      g.fillStyle = lg;
      g.fillRect(bx, y+3, 3.2, bh);
      g.fillStyle = 'rgba(20,14,4,.42)';
      g.beginPath(); g.arc(bx+1.6, y+3+bh, 1.7, 0, TAU); g.fill();
    }
  }
  if(warn > 0){
    g.globalAlpha = warn*0.14;
    g.fillStyle = C.rust;
    g.fillRect(x+2, y, w-4, h);
    g.globalAlpha = 1;
  }
}

function mix(a,b,t){
  const pa = parseInt(a.slice(1),16), pb = parseInt(b.slice(1),16);
  const r = Math.round(lerp((pa>>16)&255,(pb>>16)&255,t));
  const gg = Math.round(lerp((pa>>8)&255,(pb>>8)&255,t));
  const bb = Math.round(lerp(pa&255,pb&255,t));
  return 'rgb('+r+','+gg+','+bb+')';
}

function drawTrap(g, tr){
  const x=tr.x, y=tr.y, half=CELL/2;
  if(tr.open){
    g.save();
    const rr = CELL*0.46;
    g.fillStyle = '#0a0908';
    g.beginPath(); g.ellipse(x,y,rr,rr*0.94,0,0,TAU); g.fill();
    const rg = g.createRadialGradient(x, y-2, 2, x, y, rr);
    rg.addColorStop(0,'#000'); rg.addColorStop(1,'rgba(34,26,14,.9)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(x,y,rr,rr*0.94,0,0,TAU); g.fill();
    g.strokeStyle = 'rgba(255,250,235,.34)'; g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(x,y,rr,rr*0.94,0,Math.PI*1.05,Math.PI*1.95); g.stroke();
    g.restore();
    return;
  }
  const x0=x-half+0.5, y0=y-half+0.5, w=CELL-1, h=CELL-1;
  g.save();
  // steel plate sitting flush with the floor
  g.fillStyle = tr.slam>0 ? 'rgba(200,145,47,'+(0.22+tr.slam*0.25)+')' : 'rgba(163,172,166,.55)';
  roundRect(g, x0, y0, w, h, 2); g.fill();
  g.strokeStyle = tr.slam>0 ? 'rgba(150,60,40,.7)' : 'rgba(58,66,62,.55)';
  g.lineWidth = 1.3; roundRect(g, x0+0.5, y0+0.5, w-1, h-1, 2); g.stroke();
  // bevel: light top-left, dark bottom-right
  g.strokeStyle = 'rgba(255,255,248,.55)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(x0+2, y0+h-2.5); g.lineTo(x0+2, y0+2); g.lineTo(x0+w-2.5, y0+2); g.stroke();
  g.strokeStyle = 'rgba(50,58,54,.30)';
  g.beginPath(); g.moveTo(x0+w-2, y0+2.5); g.lineTo(x0+w-2, y0+h-2); g.lineTo(x0+2.5, y0+h-2); g.stroke();
  // hinge barrels on the left edge
  for(const fy of [y-9, y+5]){
    g.fillStyle = 'rgba(150,116,50,.85)';
    roundRect(g, x0+1.5, fy, 6, 4, 1.4); g.fill();
    g.strokeStyle = 'rgba(48,36,12,.55)'; g.lineWidth = 0.8;
    roundRect(g, x0+1.5, fy, 6, 4, 1.4); g.stroke();
  }
  g.restore();
}

function drawHatch(g, e, open, tone){
  const rr = EXIT_R;
  g.save();
  g.translate(e.x,e.y);
  g.fillStyle = open > 0.5 ? 'rgba(47,125,116,.16)' : 'rgba(33,31,27,.07)';
  g.beginPath(); g.arc(0,0,rr+6,0,TAU); g.fill();
  g.lineWidth = open > 0.5 ? 2.6 : 2;
  g.strokeStyle = open > 0.5 ? C.teal : 'rgba(60,52,38,.42)';
  g.beginPath(); g.arc(0,0,rr,0,TAU); g.stroke();

  if(tone === 'fake' && open <= 0.5){
    g.strokeStyle = 'rgba(168,73,47,.55)'; g.lineWidth = 2;
    g.beginPath(); g.arc(0,0,rr-4,0,TAU); g.stroke();
    g.fillStyle = 'rgba(168,73,47,.75)';
    g.font = '600 14px '+SERIF; g.textAlign='center'; g.textBaseline='middle';
    g.fillText('?', 0, 0.5);
    g.restore(); return;
  }

  if(open > 0.5){
    const o = G.exitAnim;
    const p = (performance.now()%1400)/1400;
    g.globalAlpha = (1-p)*0.35;
    g.strokeStyle = C.tealHi; g.lineWidth = 2;
    g.beginPath(); g.arc(0,0,rr + p*22,0,TAU); g.stroke();
    g.globalAlpha = 1;
    g.strokeStyle = C.teal; g.lineWidth = 2.4; g.lineCap='round';
    for(let i=0;i<4;i++){
      g.save(); g.rotate(i*TAU/4 + performance.now()/2600);
      g.beginPath(); g.moveTo(0,-rr*0.62); g.lineTo(-4.5,-rr*0.34); g.moveTo(0,-rr*0.62); g.lineTo(4.5,-rr*0.34); g.stroke();
      g.restore();
    }
  } else {
    g.fillStyle = 'rgba(200,145,47,.16)';
    g.beginPath(); g.arc(0,0,rr-4,0,TAU); g.fill();
    g.fillStyle = 'rgba(70,58,34,.55)';
    g.beginPath(); g.arc(0,-2,3.4,0,TAU); g.fill();
    g.beginPath(); g.moveTo(-2.2,0.6); g.lineTo(2.2,0.6); g.lineTo(1.4,7); g.lineTo(-1.4,7); g.closePath(); g.fill();
  }
  g.restore();
}

function drawShutFake(g, f){
  g.save();
  g.translate(f.x,f.y);
  g.fillStyle = 'rgba(60,50,34,.9)';
  g.beginPath(); g.arc(0,0,EXIT_R+2,0,TAU); g.fill();
  g.strokeStyle = C.rust; g.lineWidth = 2.2;
  g.beginPath(); g.arc(0,0,EXIT_R,0,TAU); g.stroke();
  g.strokeStyle = 'rgba(244,238,224,.85)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(-6,-6); g.lineTo(6,6); g.moveTo(6,-6); g.lineTo(-6,6); g.stroke();
  g.restore();
}

function drawBall(g,b){
  const r = R*b.scale;
  const cols = Save.skin().cols;
  g.save();
  g.translate(b.x,b.y);
  const rg = g.createRadialGradient(-r*0.35,-r*0.4, r*0.15, 0,0, r*1.05);
  rg.addColorStop(0, cols[0]); rg.addColorStop(.35, cols[1]);
  rg.addColorStop(.78, cols[2]); rg.addColorStop(1, cols[3]);
  g.fillStyle = rg;
  g.beginPath(); g.arc(0,0,r,0,TAU); g.fill();
  g.strokeStyle = 'rgba(40,32,16,.45)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(0,0,r-0.6,0,TAU); g.stroke();
  g.fillStyle = 'rgba(255,252,235,.85)';
  g.beginPath(); g.ellipse(-r*0.32,-r*0.38, r*0.26, r*0.2, -0.6, 0, TAU); g.fill();
  g.restore();
}

function draw(){
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,cw,ch);

  const deskGrad = ctx.createRadialGradient(cw*0.42, ch*0.36, 40, cw/2, ch*0.5, Math.max(cw,ch)*0.85);
  deskGrad.addColorStop(0, '#d3c8af');
  deskGrad.addColorStop(.55,'#c6ba9f');
  deskGrad.addColorStop(1, '#ab9e82');
  ctx.fillStyle = deskGrad;
  ctx.fillRect(0,0,cw,ch);
  if(deskPattern){
    ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = deskPattern;
    ctx.fillRect(0,0,cw,ch); ctx.restore();
  }

  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  let sx = 0, sy = 0;
  if(G.shake > 0.1){
    sx = (Math.random()-.5)*G.shake;
    sy = (Math.random()-.5)*G.shake;
  }
  ctx.translate(sx, sy);

  // the tray sits flush in its case — no fake tilt
  if(caseCanvas) ctx.drawImage(caseCanvas, 0, 0, W, H);

  const tx = clamp(G.tiltSmooth.x,-1,1), ty = clamp(G.tiltSmooth.y,-1,1);

  if(trayCanvas) ctx.drawImage(trayCanvas, 0, 0, W, H);

  // trapdoors under everything
  for(const tr of G.traps) drawTrap(ctx, tr);
  // spikes
  for(const s of G.spikes) drawSpikes(ctx, s);
  // gates
  for(const g of G.gates) drawGate(ctx, g);
  // fakes
  for(const f of G.fakes){
    if(f.shut) drawShutFake(ctx, f);
    else drawHatch(ctx, f, 0, 'fake');
  }
  // hatch
  if(G.exit) drawHatch(ctx, G.exit, G.exitAnim, 'real');

  // cogs
  for(const c of G.cogs){
    if(c.got) continue;
    c.rot += 0.006;
    const bob = Math.sin(performance.now()/620 + c.ph) * 1.1;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = C.brassHi;
    ctx.beginPath(); ctx.arc(c.x, c.y+bob, COG_R+7, 0, TAU); ctx.fill();
    ctx.restore();
    drawGear(ctx, c.x, c.y+bob, COG_R, c.rot, 8, [C.brass, C.brassDeep, C.paper]);
    ctx.fillStyle = 'rgba(255,248,225,.55)';
    ctx.beginPath(); ctx.arc(c.x-4, c.y+bob-4.5, 2.2, 0, TAU); ctx.fill();
  }

  // particles
  for(const p of G.particles){
    const a = clamp(p.life/p.max,0,1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size*a,0,TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for(const r of G.rings){
    ctx.globalAlpha = clamp(r.life/r.max,0,1)*0.7;
    ctx.strokeStyle = r.col; ctx.lineWidth = r.w;
    ctx.beginPath(); ctx.arc(r.x,r.y,r.r,0,TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // ball shadow + trail + ball
  const b = G.ball;
  if(b.scale > 0.05){
    const shx = b.x - tx*6;
    const shy = b.y - ty*4 + 4;
    ctx.save();
    ctx.globalAlpha = 0.30 * b.scale;
    ctx.fillStyle = '#2b2416';
    ctx.beginPath(); ctx.ellipse(shx, shy, R*1.05*b.scale, R*0.85*b.scale, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  for(let i=0;i<b.trail.length;i++){
    const t = b.trail[i];
    const k = i/b.trail.length;
    ctx.globalAlpha = 0.10*k*b.scale;
    ctx.fillStyle = C.brass;
    ctx.beginPath(); ctx.arc(t.x,t.y,R*0.85*k*b.scale,0,TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if(b.scale > 0.05) drawBall(ctx, b);

  if(G.hintT > 0){
    const a = clamp(G.hintT,0,1) * 0.85;
    ctx.globalAlpha = a;
    ctx.fillStyle = C.muted;
    ctx.font = '500 13px '+SANS;
    ctx.textAlign = 'center';
    ctx.fillText(isCoarse ? 'D R A G   T O   S T E E R' : 'M O V E   T O   S T E E R', BW/2, BY+BH-CELL-9);
    ctx.globalAlpha = 1;
  }

  if(G.flash > 0.01){
    ctx.globalAlpha = Math.min(0.30, G.flash*0.5);
    ctx.fillStyle = C.rust;
    ctx.fillRect(BX,BY,BW,BH);
    ctx.globalAlpha = 1;
  }

  // vignette
  ctx.save();
  ctx.beginPath(); ctx.rect(PX, PY, PW, PH); ctx.clip();
  const vg = ctx.createRadialGradient(BW/2, BY+BH/2, BH*0.35, BW/2, BY+BH/2, BH*0.95);
  vg.addColorStop(0,'rgba(60,44,20,0)');
  vg.addColorStop(1,'rgba(60,44,20,.16)');
  ctx.fillStyle = vg; ctx.fillRect(PX,PY,PW,PH);
  ctx.restore();

  ctx.restore(); // world
}
