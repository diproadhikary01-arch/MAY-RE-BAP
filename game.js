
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
let animationStart = 0;

let player = null;
let currentData = null;
let traps = [];
let platforms = [];

const input = { left:false, right:false };

const MODES = {
  normal: {
    label:"NORMAL",
    speed:4.5,
    jump:-13.2,
    gravity:.62,
    trapExtra:0
  },
  hard: {
    label:"HARD",
    speed:4.9,
    jump:-13.5,
    gravity:.68,
    trapExtra:1
  },
  nightmare: {
    label:"NIGHTMARE",
    speed:5.2,
    jump:-13.8,
    gravity:.73,
    trapExtra:2
  }
};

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

  $("modeLabel").textContent = MODES[selectedMode].label + " MODE";
  $("levelHeading").textContent = "SELECT LEVEL";

  makeLevels();
  state = "levels";
  showScreen($("levelMenu"));
}

function makeLevels() {
  const grid = $("levelGrid");
  grid.innerHTML = "";

  unlockedLevel = getProgress(selectedMode);

  for(let i=1; i<=TOTAL_LEVELS; i++) {
    const button = document.createElement("button");

    button.className = "level-button";
    button.textContent = i;
    button.disabled = i > unlockedLevel;

    if(!button.disabled) button.classList.add("unlocked");
    if(i === unlockedLevel) button.classList.add("current");

    button.onclick = () => startGame(i);

    grid.appendChild(button);
  }

  $("progressText").textContent =
    `${unlockedLevel} / ${TOTAL_LEVELS} UNLOCKED`;
}

function createLevel(n, mode) {
  const config = MODES[mode];
  const ground = 470;
  const pattern = (n-1)%10;
  const difficulty = Math.floor((n-1)/10)+1;
  const platforms = [];
  const traps = [];

  function spike(x,width=44,hidden=false) {
    traps.push({
      type:hidden ? "hiddenSpike" : "spike",
      x,
      y:ground-28,
      width,
      height:28,
      active:!hidden
    });
  }

  function platform(x,y,width=110) {
    platforms.push({
      x,y,width,height:16
    });
  }

  switch(pattern) {
    case 0:
      spike(300+difficulty*15);
      platform(170,390);
      platform(470,350);
      break;

    case 1:
      spike(220);
      spike(570,48,true);
      platform(350,390,130);
      break;

    case 2:
      spike(390,55);
      platform(180,390);
      platform(330,340);
      platform(560,390);
      break;

    case 3:
      spike(260,50,true);
      spike(650,55);
      platform(390,370,140);
      break;

    case 4:
      spike(180);
      spike(420);
      platform(260,380);
      platform(540,350);
      break;

    case 5:
      spike(330,55);
      spike(720,45,true);
      platform(180,370);
      platform(500,390);
      break;

    case 6:
      spike(250,45,true);
      platform(160,390);
      platform(330,350);
      platform(510,310);
      break;

    case 7:
      spike(200);
      spike(500,60,true);
      platform(330,390,160);
      platform(650,370);
      break;

    case 8:
      spike(360);
      platform(180,360);
      platform(430,400);
      platform(650,345);
      break;

    case 9:
      spike(230,48,true);
      spike(430,48);
      spike(680,48,true);
      platform(330,370);
      break;
  }

  const extra = difficulty + config.trapExtra;

  if(extra >= 3 && n%3===0)
    spike(760-(n%4)*20,40,n%2===0);

  if(extra >= 4 && n%2===0)
    platform(700,400-(n%3)*22,75);

  if(extra >= 5 && n%4===0) {
    traps.push({
      type:"fallingBlock",
      x:480,
      y:90,
      width:48,
      height:48,
      active:true,
      triggerX:390
    });
  }

  if(extra >= 6 && n%2===1) {
    traps.push({
      type:"movingSpike",
      x:480,
      y:ground-28,
      width:48,
      height:28,
      active:true,
      range:100,
      speed:1.2+extra*.15
    });
  }

  if(mode==="nightmare" && n%3===0) {
    spike(540,45,true);
  }

  return {
    id:n,
    theme:["RUSTY RUINS","SPIKE HALL","FAKE FLOOR","MOVING MAZE","LAST CHANCE"][
      Math.floor((n-1)/10)
    ],
    ground,
    playerStart:{x:45,y:ground-42},
    exit:{x:890,y:ground-92,width:38,height:92},
    traps,
    platforms
  };
}

// Main menu
$("playBtn").onclick = openModes;
$("levelBtn").onclick = openModes;

$("modeBackBtn").onclick = () => {
  state = "menu";
  showScreen($("mainMenu"));
};

document.querySelectorAll(".mode-btn").forEach(button => {
  button.addEventListener("click", () => {
    openLevels(button.dataset.mode);
  });
});

$("backBtn").onclick = openModes;

$("homeBtn").onclick = () => {
  input.left = false;
  input.right = false;
  state = "menu";
  showScreen($("mainMenu"));
};

$("messageMenuBtn").onclick = () => {
  state = "menu";
  showScreen($("mainMenu"));
};

$("retryBtn").onclick = () => startGame(currentLevel);

$("nextBtn").onclick = () => {
  if(currentLevel < TOTAL_LEVELS) {
    startGame(currentLevel+1);
  } else {
    openLevels(selectedMode);
  }
};

// Game start and intro animation
function startGame(n) {
  currentLevel = n;
  currentData = createLevel(n,selectedMode);
  deaths = 0;
  frame = 0;

  const config = MODES[selectedMode];

  player = {
    x:currentData.playerStart.x,
    y:currentData.playerStart.y,
    w:28,
    h:40,
    vx:0,
    vy:0,
    grounded:false,
    entryY:currentData.playerStart.y+90
  };

  player.y = player.entryY;
  player.vy = 0;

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

  // Restart CSS animation
  intro.style.animation = "none";
  void intro.offsetWidth;
  intro.style.animation = "";

  animationStart = performance.now();
  state = "intro";

  input.left = false;
  input.right = false;

  setTimeout(() => {
    if(state === "intro") {
      intro.classList.add("hidden");
      state = "playing";
    }
  },2800);
}

// Controls
function bind(id,key) {
  const button = $(id);

  const down = event => {
    event.preventDefault();
    input[key] = true;
    button.classList.add("pressed");

    if(key === "jump") jump();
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

function hit(a,b) {
  return a.x < b.x+b.width &&
    a.x+a.w > b.x &&
    a.y < b.y+b.height &&
    a.y+a.h > b.y;
}

// Death and win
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

  if(currentLevel < TOTAL_LEVELS) {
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

// Physics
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

  player.vy = Math.min(
    16,
    player.vy+config.gravity
  );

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

// Drawing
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

  // Animated player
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

// Main animation loop
function loop() {
  if(currentData && player) {
    if(state==="intro") {
      // Player drops into the level during intro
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
