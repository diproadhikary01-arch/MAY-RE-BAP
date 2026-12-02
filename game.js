
const $ = id => document.getElementById(id);
const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 960, H = 540;
const TOTAL_LEVELS = 50;

const screens = [
  $("mainMenu"),
  $("modeMenu"),
  $("levelMenu"),
  $("gameScreen")
];

let state = "menu";
let selectedMode = "normal";
let currentLevel = 1;
let unlockedLevel = 1;
let deaths = 0;
let frame = 0;

let player = null;
let currentData = null;
let traps = [];
let platforms = [];

const input = { left:false, right:false, jump:false };

const MODES = {
  normal: {
    label:"NORMAL",
    speed:4.5,
    jump:-13.2,
    gravity:.62,
    extra:0
  },
  hard: {
    label:"HARD",
    speed:4.9,
    jump:-13.5,
    gravity:.68,
    extra:1
  },
  nightmare: {
    label:"NIGHTMARE",
    speed:5.2,
    jump:-13.8,
    gravity:.73,
    extra:2
  }
};

/* =================================
   ORIGINAL GAMING MUSIC
================================= */

let audioContext = null;
let masterVolume = null;
let musicTimer = null;
let musicEnabled = true;
let musicStep = 0;

function setupAudio() {
  if(audioContext) return;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if(!AudioCtx) return;

  audioContext = new AudioCtx();

  masterVolume = audioContext.createGain();
  masterVolume.gain.value = musicEnabled ? 0.22 : 0;
  masterVolume.connect(audioContext.destination);
}

function playTone(frequency,duration,type,volume,when) {
  if(!audioContext || !masterVolume) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency,when);

  gain.gain.setValueAtTime(volume,when);
  gain.gain.exponentialRampToValueAtTime(.001,when+duration);

  osc.connect(gain);
  gain.connect(masterVolume);

  osc.start(when);
  osc.stop(when+duration);
}

function playKick(when) {
  if(!audioContext) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(130,when);
  osc.frequency.exponentialRampToValueAtTime(42,when+.16);

  gain.gain.setValueAtTime(.65,when);
  gain.gain.exponentialRampToValueAtTime(.001,when+.18);

  osc.connect(gain);
  gain.connect(masterVolume);

  osc.start(when);
  osc.stop(when+.19);
}

function playNoise(when,duration,volume,frequency) {
  if(!audioContext) return;

  const size = audioContext.sampleRate*duration;
  const buffer = audioContext.createBuffer(
    1,size,audioContext.sampleRate
  );

  const data = buffer.getChannelData(0);

  for(let i=0;i<size;i++) {
    data[i] = Math.random()*2-1;
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.value = frequency;

  gain.gain.setValueAtTime(volume,when);
  gain.gain.exponentialRampToValueAtTime(.001,when+duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterVolume);

  source.start(when);
  source.stop(when+duration);
}

function musicBeat() {
  if(!audioContext || !musicEnabled) return;

  const now = audioContext.currentTime;
  const step = musicStep%16;

  if(step%4===0) playKick(now);

  if(step===4 || step===12)
    playNoise(now,.16,.19,900);

  if(step%2===0)
    playNoise(now,.045,.045,6500);

  const notes = [
    110,0,164.81,0,
    146.83,0,196,0,
    110,0,164.81,0,
    130.81,0,174.61,0
  ];

  const note = notes[step];

  if(note>0) {
    playTone(note,.22,"triangle",.10,now);
    playTone(note/2,.30,"sawtooth",.045,now);
  }

  musicStep++;
}

function startMusic() {
  if(!musicEnabled) return;

  setupAudio();
  if(!audioContext) return;

  audioContext.resume();

  if(musicTimer) return;

  musicStep = 0;
  musicBeat();

  musicTimer = setInterval(musicBeat,250);
}

function stopMusic() {
  if(musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  setupAudio();

  if(masterVolume) {
    masterVolume.gain.setTargetAtTime(
      musicEnabled ? .22 : 0,
      audioContext.currentTime,
      .08
    );
  }

  $("musicBtn").textContent =
    musicEnabled ? "♫ MUSIC ON" : "♫ MUSIC OFF";

  if(musicEnabled && state!=="menu" &&
     state!=="modes" && state!=="levels") {
    startMusic();
  } else if(!musicEnabled) {
    stopMusic();
  }
}

$("musicBtn").onclick = toggleMusic;
$("musicBtn").textContent = "♫ MUSIC ON";

/* =================================
   PROGRESS
================================= */

function getProgress(mode) {
  return Math.max(
    1,
    Math.min(
      TOTAL_LEVELS,
      Number(localStorage.getItem("mrb_"+mode+"_unlocked") || 1)
    )
  );
}

function showScreen(screen) {
  screens.forEach(s => s.classList.add("hidden"));
  screen.classList.remove("hidden");
}

function openModes() {
  state = "modes";
  showScreen($("modeMenu"));
}

function openLevels(mode) {
  if(mode) selectedMode = mode;

  unlockedLevel = getProgress(selectedMode);

  $("modeLabel").textContent = MODES[selectedMode].label+" MODE";
  $("levelHeading").textContent = "SELECT LEVEL";

  makeLevels();

  state = "levels";
  showScreen($("levelMenu"));
}

function makeLevels() {
  const grid = $("levelGrid");
  grid.innerHTML = "";

  unlockedLevel = getProgress(selectedMode);

  for(let i=1;i<=TOTAL_LEVELS;i++) {
    const button = document.createElement("button");

    button.className = "level-button";
    button.textContent = i;
    button.disabled = i>unlockedLevel;

    if(!button.disabled) button.classList.add("unlocked");
    if(i===unlockedLevel) button.classList.add("current");

    button.onclick = () => startGame(i);
    grid.appendChild(button);
  }

  $("progressText").textContent =
    `${unlockedLevel} / ${TOTAL_LEVELS} UNLOCKED`;
}

/* =================================
   50 DIFFERENT LEVEL DESIGNS
================================= */

function createLevel(n,mode) {
  const ground = 470;

  // Each level has its own layout.
  // s = normal spikes, h = hidden spikes
  // m = moving spikes, b = falling blocks
  // p = platforms

  const L = [
    {s:[[280,45]],p:[[160,390,100],[430,350,100]]},
    {s:[[220,45],[590,50]],h:[[430,45]],p:[[310,390,110]]},
    {s:[[350,60],[700,45]],p:[[170,380,100],[480,340,100]]},
    {s:[[180,45],[480,45],[740,45]],p:[[300,390,120],[570,370,100]]},
    {s:[[300,50]],h:[[560,45]],p:[[180,370,100],[410,340,100],[680,390,100]]},
    {s:[[230,45],[650,55]],m:[[450,48]],p:[[330,380,110]]},
    {s:[[400,60],[700,45]],b:[[550,390,450]],p:[[180,380,100],[610,350,100]]},
    {s:[[200,45],[500,50]],h:[[700,45]],p:[[330,360,130],[590,390,90]]},
    {s:[[360,45]],p:[[180,360,100],[430,400,100],[650,345,100]]},
    {s:[[230,48],[430,48]],h:[[680,48]],p:[[330,370,100]]},

    {s:[[250,45],[600,45]],m:[[430,50]],p:[[150,380,100],[350,340,100],[650,380,100]]},
    {s:[[180,45],[420,45],[700,45]],b:[[500,390,380]],p:[[280,370,110]]},
    {s:[[300,55],[720,45]],h:[[500,45]],m:[[600,48]],p:[[170,390,100],[400,350,100]]},
    {s:[[220,45],[480,55],[750,45]],p:[[330,360,100],[570,390,100]]},
    {s:[[350,45],[650,55]],b:[[420,390,350],[700,390,650]],p:[[180,370,100],[520,340,100]]},
    {s:[[200,45],[400,45],[680,50]],m:[[520,48]],h:[[780,45]],p:[[290,380,100],[570,350,100]]},
    {s:[[300,50],[560,50],[760,45]],b:[[460,390,400]],p:[[170,360,100],[620,380,100]]},
    {s:[[220,45],[500,45]],h:[[350,45],[700,45]],p:[[270,370,100],[570,340,100]]},
    {s:[[180,45],[380,45],[600,45],[780,45]],m:[[480,48]],p:[[280,380,100],[650,350,100]]},
    {s:[[300,55],[700,55]],b:[[520,390,450]],h:[[450,45]],p:[[170,380,100],[580,350,100]]},

    {s:[[200,50],[420,50],[680,50]],h:[[550,45]],p:[[300,370,100],[570,340,100]]},
    {s:[[280,45],[500,55],[740,45]],m:[[400,48],[650,48]],p:[[170,390,100],[550,370,100]]},
    {s:[[180,45],[350,45],[570,45],[760,45]],b:[[650,390,450]],p:[[260,360,100],[480,330,100]]},
    {s:[[250,55],[650,55]],h:[[420,45],[750,45]],p:[[160,380,100],[350,350,100],[570,380,100]]},
    {s:[[350,45],[650,55]],m:[[550,48]],b:[[350,390,300]],p:[[280,360,100],[610,340,100]]},
    {s:[[200,45],[400,50],[680,50]],h:[[220,45]],m:[[620,48]],p:[[290,350,100],[570,380,100]]},
    {s:[[180,45],[380,45],[600,50],[780,45]],b:[[500,390,420]],p:[[270,360,100],[570,330,100]]},
    {s:[[280,55],[520,55],[760,55]],h:[[400,45],[650,45]],m:[[480,48]],p:[[170,390,100],[350,350,100]]},
    {s:[[200,45],[400,50],[620,45],[780,45]],b:[[550,390,450]],p:[[300,370,100],[650,340,100]]},
    {s:[[280,55],[480,55],[700,55]],h:[[580,45]],m:[[380,48],[650,48]],p:[[160,380,100],[420,340,100],[650,380,90]]},

    {s:[[180,50],[350,50],[550,50],[760,50]],h:[[650,45]],p:[[260,360,100],[470,330,100]]},
    {s:[[250,50],[500,50],[730,50]],m:[[400,48],[650,48]],b:[[580,390,450]],p:[[160,380,100],[550,350,100]]},
    {s:[[200,45],[420,55],[650,50],[780,45]],h:[[320,45],[570,45]],p:[[280,370,100],[600,340,100]]},
    {s:[[300,55],[520,55],[740,55]],b:[[400,390,350],[700,390,600]],m:[[600,48]],p:[[170,370,100],[500,330,100]]},
    {s:[[180,50],[380,50],[580,50],[780,50]],m:[[300,48],[700,48]],h:[[480,45]],p:[[270,350,100],[550,370,100]]},
    {s:[[250,55],[450,55],[680,55]],b:[[350,390,300]],h:[[600,45],[780,45]],p:[[160,380,100],[490,340,100]]},
    {s:[[200,45],[400,45],[600,45],[780,45]],m:[[350,48],[650,48]],b:[[500,390,420]],p:[[280,360,100],[570,330,100]]},
    {s:[[280,55],[520,55],[760,55]],h:[[400,45],[650,45]],b:[[600,390,500]],p:[[170,370,100],[470,340,100]]},
    {s:[[180,50],[350,50],[550,50],[750,50]],m:[[450,48]],h:[[620,45]],p:[[260,350,100],[500,370,100]]},
    {s:[[220,55],[430,55],[650,55],[790,45]],b:[[350,390,300],[650,390,550]],m:[[550,48]],p:[[280,360,100],[570,330,100]]},

    {s:[[180,55],[360,55],[550,55],[740,55]],h:[[450,45],[650,45]],m:[[300,48]],p:[[260,350,100],[520,330,100]]},
    {s:[[250,55],[480,55],[700,55]],b:[[380,390,330],[680,390,600]],m:[[550,48]],p:[[160,370,100],[500,340,100]]},
    {s:[[180,50],[380,50],[580,50],[780,50]],h:[[280,45],[680,45]],m:[[450,48],[700,48]],p:[[280,350,100],[550,330,100]]},
    {s:[[220,55],[430,55],[650,55],[790,45]],b:[[350,390,300],[600,390,500]],h:[[520,45]],p:[[280,360,100],[570,330,100]]},
    {s:[[180,55],[350,55],[530,55],[710,55]],m:[[430,48],[680,48]],h:[[600,45]],p:[[260,350,100],[500,330,100]]},
    {s:[[250,55],[470,55],[690,55]],b:[[350,390,300],[650,390,550]],h:[[400,45],[750,45]],m:[[550,48]],p:[[170,370,100],[500,340,100]]},
    {s:[[180,55],[380,55],[580,55],[780,55]],m:[[300,48],[500,48],[700,48]],h:[[450,45]],p:[[270,350,100],[550,330,100]]},
    {s:[[220,55],[420,55],[620,55],[790,45]],b:[[350,390,300],[600,390,500]],h:[[300,45],[700,45]],p:[[280,360,100],[570,330,100]]},
    {s:[[180,55],[360,55],[540,55],[720,55]],m:[[280,48],[480,48],[680,48]],h:[[420,45],[760,45]],p:[[260,350,100],[520,330,100]]},
    {s:[[200,55],[380,55],[560,55],[740,55]],b:[[300,390,250],[500,390,450],[700,390,650]],h:[[450,45],[650,45]],m:[[350,48],[600,48]],p:[[270,350,100],[550,330,100]]}
  ];

  const layout = L[n-1];
  const traps = [];
  const platforms = [];

  function addSpike(item,hidden=false) {
    traps.push({
      type:hidden ? "hiddenSpike" : "spike",
      x:item[0],
      y:ground-28,
      width:item[1],
      height:28,
      active:!hidden
    });
  }

  (layout.s || []).forEach(item => addSpike(item));
  (layout.h || []).forEach(item => addSpike(item,true));

  (layout.m || []).forEach(item => {
    traps.push({
      type:"movingSpike",
      x:item[0],
      y:ground-28,
      width:item[1],
      height:28,
      active:true,
      range:75,
      speed:1.2+Math.floor((n-1)/10)*.25
    });
  });

  (layout.b || []).forEach(item => {
    traps.push({
      type:"fallingBlock",
      x:item[0],
      y:80,
      width:48,
      height:48,
      active:true,
      triggerX:item[2]
    });
  });

  (layout.p || []).forEach(item => {
    platforms.push({
      x:item[0],
      y:item[1],
      width:item[2],
      height:16
    });
  });

  // Hard mode extra traps
  if(mode==="hard") {
    addSpike([820,42],n%2===0);
    if(n%3===0) {
      traps.push({
        type:"movingSpike",
        x:700,y:ground-28,
        width:48,height:28,
        active:true,range:90,speed:1.8
      });
    }
  }

  // Nightmare mode extra traps
  if(mode==="nightmare") {
    addSpike([820,42],n%2===0);

    traps.push({
      type:"movingSpike",
      x:760,y:ground-28,
      width:48,height:28,
      active:true,range:100,speed:2.2
    });

    if(n%2===0) {
      traps.push({
        type:"fallingBlock",
        x:620,y:80,
        width:48,height:48,
        active:true,triggerX:500
      });
    }
  }

  const themes = [
    "TRAP TRAINING",
    "MOVING DEATH",
    "HIDDEN DANGER",
    "FALLING BLOCKS",
    "SPIKE MAZE"
  ];

  return {
    id:n,
    theme:themes[Math.floor((n-1)/10)],
    ground,
    playerStart:{x:45,y:ground-42},
    exit:{x:890,y:ground-92,width:38,height:92},
    traps,
    platforms
  };
}

/* =================================
   MENU BUTTONS
================================= */

$("playBtn").onclick = openModes;

if($("levelBtn")) {
  $("levelBtn").onclick = openModes;
}

$("modeBackBtn").onclick = () => {
  state = "menu";
  showScreen($("mainMenu"));
};

document.querySelectorAll(".mode-btn").forEach(button => {
  button.addEventListener("click",() => {
    openLevels(button.dataset.mode);
  });
});

$("backBtn").onclick = openModes;

function goHome() {
  input.left = false;
  input.right = false;
  input.jump = false;

  stopMusic();

  state = "menu";
  showScreen($("mainMenu"));
}

$("homeBtn").onclick = goHome;
$("messageMenuBtn").onclick = goHome;

$("retryBtn").onclick = () => startGame(currentLevel);

$("nextBtn").onclick = () => {
  if(currentLevel<TOTAL_LEVELS) {
    startGame(currentLevel+1);
  } else {
    openLevels(selectedMode);
  }
};

/* =================================
   GAME START
================================= */

function startGame(n) {
  currentLevel = n;
  currentData = createLevel(n,selectedMode);
  deaths = 0;
  frame = 0;

  const config = MODES[selectedMode];

  player = {
    x:currentData.playerStart.x,
    y:currentData.playerStart.y+90,
    w:28,
    h:40,
    vx:0,
    vy:0,
    grounded:false
  };

  traps = currentData.traps.map(t => ({
    ...t,
    active:t.active!==false,
    originX:t.x,
    originY:t.y
  }));

  platforms = currentData.platforms.map(p => ({...p}));

  $("levelNumber").textContent =
    `${config.label} · LEVEL ${n}`;

  $("deathCount").textContent = "DEATHS: 0";

  $("gameMessage").classList.add("hidden");
  $("nextBtn").classList.add("hidden");
  $("nextBtn").textContent = "NEXT LEVEL";

  $("introLevel").textContent = "LEVEL "+n;
  $("introMode").textContent = config.label+" MODE";

  showScreen($("gameScreen"));

  const intro = $("introAnimation");
  intro.classList.remove("hidden");

  intro.style.animation = "none";
  void intro.offsetWidth;
  intro.style.animation = "";

  state = "intro";

  input.left = false;
  input.right = false;
  input.jump = false;

  if(musicEnabled) startMusic();

  setTimeout(() => {
    if(state==="intro") {
      intro.classList.add("hidden");
      state = "playing";
    }
  },2800);
}

/* =================================
   CONTROLS
================================= */

function bind(id,key) {
  const button = $(id);

  const down = event => {
    event.preventDefault();
    input[key] = true;
    button.classList.add("pressed");

    if(key==="jump") jump();
  };

  const up = event => {
    if(event) event.preventDefault();
    input[key] = false;
    button.classList.remove("pressed");
  };

  button.addEventListener("pointerdown",down);

  ["pointerup","pointercancel","lostpointercapture"].forEach(type => {
    button.addEventListener(type,up);
  });
}

bind("leftBtn","left");
bind("rightBtn","right");
bind("jumpBtn","jump");

function jump() {
  if(state==="playing" && player && player.grounded) {
    player.vy = MODES[selectedMode].jump;
    player.grounded = false;
  }
}

document.addEventListener("keydown",event => {
  if(["ArrowLeft","ArrowRight","ArrowUp","Space"].includes(event.code))
    event.preventDefault();

  if(event.code==="ArrowLeft" || event.code==="KeyA")
    input.left = true;

  if(event.code==="ArrowRight" || event.code==="KeyD")
    input.right = true;

  if(
    (event.code==="Space" || event.code==="ArrowUp" || event.code==="KeyW")
    && !event.repeat
  ) jump();
});

document.addEventListener("keyup",event => {
  if(event.code==="ArrowLeft" || event.code==="KeyA")
    input.left = false;

  if(event.code==="ArrowRight" || event.code==="KeyD")
    input.right = false;
});

/* =================================
   COLLISION
================================= */

function hit(a,b) {
  return a.x<b.x+b.width &&
    a.x+a.w>b.x &&
    a.y<b.y+b.height &&
    a.y+a.h>b.y;
}

/* =================================
   DEATH AND WIN
================================= */

function die() {
  if(state!=="playing") return;

  state = "dead";
  deaths++;

  input.left = false;
  input.right = false;

  $("deathCount").textContent = "DEATHS: "+deaths;
  $("messageTitle").textContent = "OH NO!";
  $("messageText").textContent = "THAT TRAP GOT YOU!";

  $("nextBtn").classList.add("hidden");
  $("gameMessage").classList.remove("hidden");
}

function win() {
  if(state!=="playing") return;

  state = "won";

  input.left = false;
  input.right = false;

  if(currentLevel<TOTAL_LEVELS) {
    const newUnlock = Math.max(
      getProgress(selectedMode),
      currentLevel+1
    );

    localStorage.setItem(
      "mrb_"+selectedMode+"_unlocked",
      String(newUnlock)
    );
  }

  $("messageTitle").textContent =
    currentLevel===TOTAL_LEVELS
    ? "YOU BEAT THE MODE!"
    : "LEVEL COMPLETE!";

  $("messageText").textContent =
    currentLevel===TOTAL_LEVELS
    ? "ALL 50 LEVELS CLEARED!"
    : "YOU SURVIVED THIS ONE!";

  $("nextBtn").classList.remove("hidden");

  if(currentLevel===TOTAL_LEVELS)
    $("nextBtn").textContent = "LEVEL SELECT";

  $("gameMessage").classList.remove("hidden");
}

/* =================================
   PHYSICS
================================= */

function update() {
  if(state!=="playing") return;

  frame++;

  const config = MODES[selectedMode];

  player.vx =
    (input.right ? config.speed : 0) -
    (input.left ? config.speed : 0);

  player.x = Math.max(
    0,
    Math.min(W-player.w,player.x+player.vx)
  );

  const oldBottom = player.y+player.h;

  player.vy = Math.min(16,player.vy+config.gravity);
  player.y += player.vy;
  player.grounded = false;

  if(
    player.vy>=0 &&
    oldBottom<=currentData.ground &&
    player.y+player.h>=currentData.ground
  ) {
    player.y = currentData.ground-player.h;
    player.vy = 0;
    player.grounded = true;
  }

  platforms.forEach(p => {
    if(
      player.vy>=0 &&
      oldBottom<=p.y+8 &&
      player.x+player.w>p.x &&
      player.x<p.x+p.width &&
      player.y+player.h>=p.y
    ) {
      player.y = p.y-player.h;
      player.vy = 0;
      player.grounded = true;
    }
  });

  traps.forEach(t => {
    if(t.type==="hiddenSpike" && player.x>t.x-85)
      t.active = true;

    if(t.type==="movingSpike") {
      t.x = t.originX+
        Math.sin(frame*t.speed/35)*(t.range||70);
    }

    if(t.type==="fallingBlock" && player.x>t.triggerX) {
      t.y = Math.min(
        currentData.ground-t.height,
        t.y+4
      );
    }

    if(t.active && hit(player,{
      x:t.x,
      y:t.y,
      width:t.width,
      height:t.height
    })) die();
  });

  if(player.y>H+30) die();

  if(hit(player,currentData.exit)) win();
}

/* =================================
   DRAWING
================================= */

function draw() {
  ctx.clearRect(0,0,W,H);

  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,"#202a38");
  grad.addColorStop(1,"#45404a");

  ctx.fillStyle = grad;
  ctx.fillRect(0,0,W,H);

  // Background stars
  ctx.fillStyle = "#ffffff18";

  for(let i=0;i<28;i++) {
    const x = (i*137)%W;
    const y = 45+(i*71)%300;
    ctx.fillRect(x,y,3,3);
  }

  // Ground
  ctx.fillStyle = "#28252a";
  ctx.fillRect(0,currentData.ground,W,H-currentData.ground);

  ctx.fillStyle = "#d4a34e";
  ctx.fillRect(0,currentData.ground,W,6);

  // Platforms
  platforms.forEach(p => {
    ctx.fillStyle = "#766b61";
    ctx.fillRect(p.x,p.y,p.width,p.height);

    ctx.fillStyle = "#d2b27a";
    ctx.fillRect(p.x,p.y,p.width,4);
  });

  // Traps
  traps.forEach(t => {
    if(!t.active) return;

    ctx.fillStyle =
      t.type==="fallingBlock" ? "#b58c46" : "#e33b42";

    if(t.type==="fallingBlock") {
      ctx.fillRect(t.x,t.y,t.width,t.height);
    } else {
      ctx.beginPath();
      ctx.moveTo(t.x,t.y+t.height);
      ctx.lineTo(t.x+t.width/2,t.y);
      ctx.lineTo(t.x+t.width,t.y+t.height);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Exit
  const d = currentData.exit;

  ctx.fillStyle = "#258b55";
  ctx.fillRect(d.x,d.y,d.width,d.height);

  ctx.fillStyle = "#a7e6bd";
  ctx.fillRect(d.x+6,d.y+8,d.width-12,18);

  ctx.fillStyle = "#171717";
  ctx.beginPath();
  ctx.arc(d.x+d.width-9,d.y+53,3,0,Math.PI*2);
  ctx.fill();

  // Player
  if(player) {
    const bob = state==="playing" && player.grounded
      ? Math.sin(frame*.2)*1.5
      : 0;

    ctx.save();

    ctx.shadowColor = "#20c9e8";
    ctx.shadowBlur = 12;

    ctx.fillStyle = "#20c9e8";
    ctx.fillRect(
      player.x,
      player.y+bob,
      player.w,
      player.h
    );

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#10232a";

    ctx.fillRect(player.x+17,player.y+8+bob,5,5);
    ctx.fillRect(player.x+7,player.y+8+bob,5,5);

    ctx.restore();
  }

  // Level title
  ctx.fillStyle = "#fff";
  ctx.font = "bold 18px Arial";

  ctx.fillText(
    `MAY RE BAP · ${currentData.theme} · ${MODES[selectedMode].label}`,
    18,30
  );
}

/* =================================
   MAIN LOOP
================================= */

function loop() {
  if(currentData && player) {
    if(state==="intro") {
      player.y = Math.min(
        currentData.ground-player.h,
        player.y+5
      );
    }

    update();
    draw();
  }

  requestAnimationFrame(loop);
}

showScreen($("mainMenu"));
loop();
