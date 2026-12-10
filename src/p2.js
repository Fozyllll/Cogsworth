/* ============================================================
   1. CONSTANTS
   ============================================================ */
const W = 960, H = 620, HEAD = 60, CELL = 40, COLS = 24, ROWS = 14;
const BX = 0, BY = HEAD, BW = COLS * CELL, BH = ROWS * CELL;
const R = 11;
const COG_R = 13.5;
const HOLE_R = 16.5;
const EXIT_R = 16;

const C = {
  paper:'#f4eee0', paper2:'#efe5d1', desk:'#c8bca2', deskDark:'#b5a88c',
  ink:'#211f1b', wall:'#33302a', wallTop:'#46412f', wallHi:'#615a47',
  brass:'#c8912f', brassHi:'#f2d68f', brassDeep:'#8d6320',
  teal:'#2f7d74', tealHi:'#8fcac1', rust:'#a8492f', steel:'#93a3a6', muted:'#7c7364'
};
const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';
const SANS  = '"Avenir Next","Segoe UI",system-ui,-apple-system,sans-serif';

/* ============================================================
   2. LEVELS   '#' wall  '.' floor  'o' cog  'S' start  'E' hatch
               'X' pit   '^' spikes  '=' shutter  '*' trapdoor
               '?' decoy hatch
   ============================================================ */
const LEVELS = [
  { name:'First Turn', par:30, map:[
    '########################',
    '#......................#',
    '#.S.......##...........#',
    '#......o..##...........#',
    '#......................#',
    '#....##..........##....#',
    '#....##.......o..##....#',
    '#......................#',
    '#........##............#',
    '#........##....##......#',
    '#..o...................#',
    '#...................E..#',
    '#......................#',
    '########################',
  ]},
  { name:'Corridors', par:42, map:[
    '########################',
    '#.S....................#',
    '#..................o...#',
    '#################......#',
    '#......................#',
    '#..o...................#',
    '#......#################',
    '#......................#',
    '#..................o...#',
    '#################......#',
    '#......................#',
    '#..o...................#',
    '#....................E.#',
    '########################',
  ]},
  { name:'The Drop', par:48, map:[
    '########################',
    '#......................#',
    '#.S...#....#....#......#',
    '#.....#....#....#......#',
    '#.....#..o.#..o.#......#',
    '#..o.......#...........#',
    '#.......X..#.X.....o...#',
    '#......................#',
    '#..X..#....#....#.X....#',
    '#.....#....#....#...X..#',
    '#.....#....#.o..#......#',
    '#.....#....#....#......#',
    '#....................E.#',
    '########################',
  ]},
  { name:'Needles', par:52, map:[
    '########################',
    '#.S....^^......^^......#',
    '#......^^...o..^^......#',
    '#..........^...........#',
    '#..##..........##..^...#',
    '#..##...^^.....##..^...#',
    '#.......^^.............#',
    '#.o..........^^....o...#',
    '#............^^........#',
    '#....^^...........^^...#',
    '#....^^....^^....^^....#',
    '#......o...^^.o........#',
    '#..^................E..#',
    '########################',
  ]},
  { name:'Shutters', par:56, map:[
    '########################',
    '#.S.................o..#',
    '#....##....##....##....#',
    '#....##....##....##....#',
    '#..........=...........#',
    '#..o..=====..=====..o..#',
    '#..........=...........#',
    '#....##....##....##....#',
    '#....##....##....##....#',
    '#.......o..............#',
    '#..====...====...====..#',
    '#......................#',
    '#.........o.........E..#',
    '########################',
  ]},
  { name:'Chambers', par:58, map:[
    '########################',
    '#......................#',
    '#...#...#...#........E.#',
    '#...#...#...#......#...#',
    '#...#.o.#...#......#...#',
    '#...#............o.#...#',
    '#...#..########....#...#',
    '#......................#',
    '#...............#..#...#',
    '#...######o#....#..#...#',
    '#...............#..#...#',
    '#.S...........o.#....o.#',
    '#......................#',
    '########################',
  ]},
  { name:'Trapwork', par:60, map:[
    '########################',
    '#.S....................#',
    '#..*....*...o...*...*..#',
    '#......................#',
    '#..o.......##.......o..#',
    '#..........##..........#',
    '#..*....*..##..*....*..#',
    '#......................#',
    '#.....^^....^^.........#',
    '#..o..^^....^^.....o...#',
    '#..........##..........#',
    '#......................#',
    '#........o.........E...#',
    '########################',
  ]},
  { name:'Zigzag', par:62, map:[
    '########################',
    '#......................#',
    '#...#................E.#',
    '#.o.#..................#',
    '#...#....#######.......#',
    '#...#..o.#.....#.......#',
    '#...#....#..o..#.......#',
    '#...######.....#..o....#',
    '#..............#.......#',
    '#..............######..#',
    '#......................#',
    '#.S...............o....#',
    '#........^........^....#',
    '########################',
  ]},
  { name:'Two Rooms', par:64, map:[
    '########################',
    '#..........#....#......#',
    '#......o...#..o.#...o..#',
    '#..S.......#....#......#',
    '#..........#....#......#',
    '#..........#....#......#',
    '#...............#...X..#',
    '#....#####.X...........#',
    '#..X...................#',
    '#..........#...........#',
    '#..........#........E..#',
    '#......o...#..o........#',
    '#....^^....#....^^.....#',
    '########################',
  ]},
  { name:'False Bottom', par:66, map:[
    '########################',
    '#.S....................#',
    '#....##....##....##....#',
    '#..o...............o...#',
    '#....##....##....##....#',
    '#..........*...........#',
    '#..^^......*.......^^..#',
    '#..........*...........#',
    '#....##....##....##....#',
    '#..o...............o...#',
    '#....##....##....##....#',
    '#.........?............#',
    '#...............????..E#',
    '########################',
  ]},
  { name:'The Clock', par:68, map:[
    '########################',
    '#......................#',
    '#....................E.#',
    '#....##############....#',
    '#....#..o......o..#....#',
    '#....#.S..........#....#',
    '#..X.#....^^......#....#',
    '#....#....^^......#....#',
    '#....#............#....#',
    '#....#..o......o..#....#',
    '#....#######.######....#',
    '#......................#',
    '#..^................o..#',
    '########################',
  ]},
  { name:'The Last Turn', par:74, map:[
    '########################',
    '#.S...=...=......=.....#',
    '#..o................o..#',
    '#.....##....##....##...#',
    '#.....##....##....##...#',
    '#..=.......o........=..#',
    '#....##....##....##....#',
    '#....##....##....##....#',
    '#.......*.......*......#',
    '#..o...*.......*...o...#',
    '#........^^^...........#',
    '#..=..........=........#',
    '#.........o.........E..#',
    '########################',
  ]},
];

const SKINS = [
  { id:'brass',    name:'Brass',    price:0,   hint:'The one you started with.', cols:['#fbeec6','#e8c471','#c08a2c','#7e5717'] },
  { id:'steel',    name:'Steel',    price:30,  hint:'Cold, quick, unbothered.',  cols:['#f6fafa','#ccd8da','#87979a','#47555a'] },
  { id:'copper',   name:'Copper',   price:70,  hint:'Warm from the workshop.',   cols:['#ffe6cf','#e8a878','#b96a35','#6e3717'] },
  { id:'obsidian', name:'Obsidian', price:140, hint:'Nearly invisible on paper.', cols:['#9a9a94','#63635e','#34342f','#121210'] }
];

/* ============================================================
   3. UTILITIES
   ============================================================ */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;
function roundRect(g,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  g.beginPath(); g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);     g.arcTo(x,y,x+w,y,r);
  g.closePath();
}
function gearPath(g,x,y,r,teeth){
  const n = teeth*4;
  g.beginPath();
  for(let i=0;i<n;i++){
    const a = i/n*TAU - Math.PI/2;
    const inner = (i%4===0 || i%4===3);
    const rr = inner ? r*0.76 : r;
    const px = x+Math.cos(a)*rr, py = y+Math.sin(a)*rr;
    if(i===0) g.moveTo(px,py); else g.lineTo(px,py);
  }
  g.closePath();
}
function fmt(t){
  const m=Math.floor(t/60), s=t-m*60;
  return m+':'+(s<10?'0':'')+s.toFixed(1);
}

/* ============================================================
   4. AUDIO
   ============================================================ */
const Audio = {
  ctx:null, muted:false, master:null, noise:null,
  init(){
    if(this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/len, 2);
    this.noise = buf;
  },
  resume(){ if(this.ctx && this.ctx.state==='suspended') this.ctx.resume(); },
  tone(freq, dur, type, gain, when, slideTo){
    if(!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + (when||0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type||'sine';
    o.frequency.setValueAtTime(freq, t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t+dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain||0.14, t+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t+dur+0.02);
  },
  thud(force){
    if(!this.ctx || this.muted || !this.noise) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type='lowpass';
    f.frequency.value = 380 + Math.min(force,600)*0.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.16, 0.02+force/9000), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t+0.16);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t+0.2);
  },
  tick(){ this.tone(1150,0.045,'square',0.035); },
  chime(step){
    const scale=[523.25,587.33,659.25,783.99,880,1046.5,1174.66];
    const f = scale[Math.min(step, scale.length-1)];
    this.tone(f,0.5,'sine',0.11,0);
    this.tone(f*2,0.28,'sine',0.035,0.01);
    this.tone(f*1.5,0.4,'triangle',0.02,0.03);
  },
  hatch(){ this.tone(196,0.5,'sine',0.10,0); this.tone(294,0.55,'sine',0.06,0.06); },
  fall(){ this.tone(220,0.5,'sine',0.09,0,70); },
  sting(){ this.tone(150,0.32,'sawtooth',0.055,0,90); this.tone(90,0.4,'sine',0.07,0.02,55); },
  clang(){ this.tone(180,0.28,'square',0.05,0,120); this.thud(320); },
  shutter(){ this.tone(120,0.18,'square',0.035,0,80); },
  win(){ [523.25,659.25,783.99,1046.5].forEach((f,i)=>this.tone(f,0.55,'sine',0.09,i*0.075)); },
  buy(){ this.tone(880,0.12,'triangle',0.07); this.tone(1174,0.3,'sine',0.07,0.09); },
  click(){ this.tone(660,0.07,'triangle',0.05); }
};

/* ============================================================
   5. SAVE
   ============================================================ */
const KEY = 'cogsworth';
const Save = {
  data: { stars:new Array(LEVELS.length).fill(0), brass:0, owned:['brass'], skin:'brass' },
  load(){
    try{
      const m = document.cookie.match(/(?:^|;\s*)cogsworth=([^;]*)/);
      if(m){
        const d = JSON.parse(decodeURIComponent(m[1]));
        if(d && Array.isArray(d.stars)){
          this.data.stars = LEVELS.map((_,i)=> d.stars[i]|0);
          this.data.brass = d.brass|0;
          this.data.owned = Array.isArray(d.owned) && d.owned.length ? d.owned : ['brass'];
          this.data.skin = SKINS.some(s=>s.id===d.skin) ? d.skin : 'brass';
        }
      }
    }catch(e){ /* storage unavailable: the session just stays in memory */ }
  },
  flush(){
    try{
      document.cookie = KEY+'='+encodeURIComponent(JSON.stringify(this.data))+';max-age=31536000;path=/;SameSite=Lax';
    }catch(e){}
  },
  get totalStars(){ return this.data.stars.reduce((a,b)=>a+b,0); },
  unlocked(i){ return i===0 || this.data.stars[i-1] > 0; },
  skin(){ return SKINS.find(s=>s.id===this.data.skin) || SKINS[0]; }
};
Save.load();

/* ============================================================
   6. STATE
   ============================================================ */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let dpr = 1, scale = 1, offX = 0, offY = 0, cw = 0, ch = 0;

const G = {
  phase:'title',
  level:0,
  walls:[], cogs:[], holes:[], spikes:[], gates:[], traps:[], fakes:[],
  start:{x:0,y:0}, exit:{x:0,y:0},
  collected:0, totalCogs:0,
  time:0, elapsed:0, deaths:0,
  ball:{x:0,y:0,vx:0,vy:0,alive:true,scale:1,trail:[]},
  tilt:{x:0,y:0}, tiltSmooth:{x:0,y:0},
  keys:{},
  fallT:0, fallReason:'pit', shake:0, hintT:0, exitAnim:0, flash:0,
  particles:[], rings:[], toasts:[]
};
