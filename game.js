
/* =====================================
   MAY RE BAP
   HORROR PLATFORMER - VERSION 3.2
   25 STAGES / 125 LEVELS
   NEW: SHADOW STALKER
===================================== */

(() => {
"use strict";

/* ==============================
   GAME SETTINGS
============================== */

const TOTAL_LEVELS = 125;
const LEVELS_PER_STAGE = 5;
const TOTAL_STAGES = 25;

const $ = id => document.getElementById(id);

const screens = {
  main: $("mainMenu"),
  world: $("modeMenu"),
  stage: $("stageMenu"),
  game: $("gameScreen")
};

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const levels = window.MRB_LEVELS || [];
const themes = window.MRB_THEMES || [];

const SAVE_KEY = "mrb_unlocked_125";
const OLD_SAVE_KEY = "mrb_unlocked";

let unlocked = Number(localStorage.getItem(SAVE_KEY));

if (!Number.isFinite(unlocked) || unlocked < 1) {
  const oldProgress = Number(
    localStorage.getItem(OLD_SAVE_KEY) || 1
  );

  unlocked = Math.max(
    1,
    Math.min(TOTAL_LEVELS, oldProgress)
  );
}

unlocked = Math.max(1, Math.min(TOTAL_LEVELS, unlocked));

localStorage.setItem(SAVE_KEY, String(unlocked));


/* ==============================
   GAME VARIABLES
============================== */

let currentLevel = 1;
let currentStage = 1;

let deaths = 0;
let cameraX = 0;

let player = null;
let world = null;
let running = false;

let keys = {
  left: false,
  right: false
};

let jumpQueued = false;

let lastTime = 0;
let introToken = 0;

const gravity = 0.62;


/* ==============================
   SHADOW STALKER
============================== */

let shadow = null;
let shadowWarning = 0;

const SHADOW_START_DELAY = 180;
const SHADOW_SPEED = 1.35;
const SHADOW_START_DISTANCE = 280;
const SHADOW_HIT_DISTANCE = 34;

function createShadow() {
  shadow = {
    x: Math.max(0, player.x - SHADOW_START_DISTANCE),
    y: world.ground - 68,
    active: false,
    timer: 0,
    pulse: 0
  };

  shadowWarning = 0;
}

function updateShadow(dt) {
  if (!shadow || !player || !running) return;

  shadow.timer += dt;

  if (shadow.timer < SHADOW_START_DELAY) return;

  shadow.active = true;

  // Shadow follows the player
  const targetX = player.x - 12;
  const distance = targetX - shadow.x;

  if (Math.abs(distance) > 3) {
    shadow.x += Math.sign(distance) * SHADOW_SPEED * dt;
  }

  // Keep shadow inside the world
  shadow.x = Math.max(
    0,
    Math.min(world.worldWidth - 30, shadow.x)
  );

  shadow.y = world.ground - 68;

  shadow.pulse += dt;

  const gap = Math.abs(player.x - shadow.x);

  shadowWarning = Math.max(
    0,
    Math.min(1, 1 - gap / 250)
  );

  // Shadow catches player
  if (gap < SHADOW_HIT_DISTANCE) {
    die();
  }
}

function drawShadow() {
  if (!shadow || !shadow.active) return;

  const x = shadow.x - cameraX;
  const y = shadow.y;

  if (x < -100 || x > canvas.width + 100) return;

  const pulse = Math.sin(shadow.pulse * 0.08) * 3;

  ctx.save();

  // Shadow glow
  ctx.shadowColor = "#a00028";
  ctx.shadowBlur = 18 + shadowWarning * 22;

  // Body
  ctx.fillStyle = "rgba(0, 0, 0, 0.94)";

  ctx.beginPath();
  ctx.ellipse(
    x + 15,
    y + 17,
    17 + pulse,
    24,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.arc(x + 15, y - 5, 13, 0, Math.PI * 2);
  ctx.fill();

  // Arms
  ctx.strokeStyle = "#050307";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(x + 4, y + 10);
  ctx.lineTo(x - 5, y + 38);
  ctx.moveTo(x + 26, y + 10);
  ctx.lineTo(x + 35, y + 38);
  ctx.stroke();

  // Legs
  ctx.beginPath();
  ctx.moveTo(x + 9, y + 34);
  ctx.lineTo(x + 5, y + 61);
  ctx.moveTo(x + 21, y + 34);
  ctx.lineTo(x + 25, y + 61);
  ctx.stroke();

  // Red eyes
  ctx.shadowColor = "#ff001e";
  ctx.shadowBlur = 15;

  ctx.fillStyle = "#ff1738";

  ctx.fillRect(x + 8, y - 8, 4, 4);
  ctx.fillRect(x + 19, y - 8, 4, 4);

  ctx.restore();
}

function drawShadowWarning() {
  if (!shadow || !shadow.active || shadowWarning <= 0) return;

  const alpha = shadowWarning * 0.17;

  ctx.save();

  ctx.fillStyle = `rgba(180, 0, 25, ${alpha})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (shadowWarning > 0.45) {
    ctx.fillStyle = "#ff3048";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "SOMETHING IS FOLLOWING YOU...",
      canvas.width / 2,
      65
    );
  }

  ctx.restore();
}


/* ==============================
   MUSIC VARIABLES
============================== */

let musicOn = false;
let audio = null;
let musicNodes = [];
let musicMaster = null;


/* ==============================
   SCREEN MANAGEMENT
============================== */

function showScreen(name) {
  Object.values(screens).forEach(screen => {
    screen.classList.add("hidden");
  });

  screens[name].classList.remove("hidden");
}


/* ==============================
   PROGRESS SYSTEM
============================== */

function stageFor(level) {
  return Math.ceil(level / LEVELS_PER_STAGE);
}

function saveProgress() {
  unlocked = Math.max(
    unlocked,
    Math.min(TOTAL_LEVELS, currentLevel + 1)
  );

  localStorage.setItem(SAVE_KEY, String(unlocked));
}


/* ==============================
   WORLD MAP
============================== */

function renderWorld() {
  $("progressText").textContent =
    `${unlocked} / ${TOTAL_LEVELS} UNLOCKED`;

  $("pageText").textContent =
    `${TOTAL_STAGES} STAGES`;

  const grid = $("levelGrid");
  grid.innerHTML = "";

  for (let stage = 1; stage <= TOTAL_STAGES; stage++) {
    const firstLevel =
      (stage - 1) * LEVELS_PER_STAGE + 1;

    const isUnlocked = firstLevel <= unlocked;
    const isCompleted = unlocked > firstLevel + 4;
    const isBossStage = stage % 5 === 0;

    const button = document.createElement("button");

    button.className =
      "world-door " +
      (isUnlocked ? "unlocked " : "locked ") +
      (isCompleted ? "completed " : "") +
      (isBossStage ? "boss-door" : "");

    button.innerHTML = `
      <span class="door-icon">
        ${isBossStage ? "♛" : "▣"}
      </span>

      <span class="door-number">
        STAGE ${String(stage).padStart(2, "0")}
      </span>

      <small>
        ${
          isCompleted
            ? "CLEARED"
            : isUnlocked
              ? "ENTER"
              : "LOCKED"
        }
      </small>
    `;

    button.disabled = !isUnlocked;

    button.addEventListener("click", () => {
      openStage(stage);
    });

    grid.appendChild(button);
  }
}


/* ==============================
   STAGE SELECT
============================== */

function openStage(stage) {
  currentStage = stage;

  $("stageHeading").textContent = `STAGE ${stage}`;
  $("stageTheme").textContent =
    themes[stage - 1] || "THE UNKNOWN";

  const firstLevel =
    (stage - 1) * LEVELS_PER_STAGE + 1;

  const cleared = Math.max(
    0,
    Math.min(LEVELS_PER_STAGE, unlocked - firstLevel)
  );

  $("stageProgress").textContent =
    `${cleared} / 5 CLEARED`;

  const grid = $("stageLevelGrid");
  grid.innerHTML = "";

  for (let i = 1; i <= LEVELS_PER_STAGE; i++) {
    const levelId = firstLevel + i - 1;

    const isUnlocked = levelId <= unlocked;
    const isCompleted = levelId < unlocked;

    const isBoss = stage % 5 === 0 && i === 5;

    const button = document.createElement("button");

    button.className =
      "stage-level-btn " +
      (isUnlocked ? "unlocked " : "locked ") +
      (isCompleted ? "completed " : "") +
      (isBoss ? "boss-door" : "");

    button.innerHTML = `
      <span>
        ${isBoss ? "♛" : String(i).padStart(2, "0")}
      </span>

      <b>
        ${isBoss ? "BOSS LEVEL" : `LEVEL ${i}`}
      </b>

      <small>
        ${
          isCompleted
            ? "CLEARED"
            : isUnlocked
              ? "PLAY"
              : "LOCKED"
        }
      </small>
    `;

    button.disabled = !isUnlocked;

    button.addEventListener("click", () => {
      startGame(levelId);
    });

    grid.appendChild(button);
  }

  showScreen("stage");
}

function showWorld() {
  renderWorld();
  showScreen("world");
}


/* ==============================
   START GAME
============================== */

function startGame(id) {
  if (id < 1 || id > TOTAL_LEVELS) return;
  if (id > unlocked) return;

  if (!levels[id - 1]) {
    console.error("Level data missing:", id);
    return;
  }

  running = false;

  currentLevel = id;
  currentStage = stageFor(id);

  deaths = 0;
  cameraX = 0;

  world = JSON.parse(
    JSON.stringify(levels[id - 1])
  );

  world.traps = world.traps || [];
  world.platforms = world.platforms || [];

  player = {
    x: world.playerStart.x,
    y: world.playerStart.y,
    vx: 0,
    vy: 0,
    w: 30,
    h: 42,
    onGround: false
  };

  keys.left = false;
  keys.right = false;
  jumpQueued = false;

  createShadow();

  $("levelNumber").textContent =
    `STAGE ${currentStage} · LEVEL ${world.inStage}` +
    (world.isBoss ? " · BOSS" : "");

  $("deathCount").textContent = "DEATHS: 0";

  $("gameMessage").classList.add("hidden");

  showScreen("game");

  running = true;

  const token = ++introToken;

  $("introLevel").textContent =
    `STAGE ${currentStage} · LEVEL ${world.inStage}`;

  $("introMode").textContent = world.theme;

  $("introAnimation").classList.remove("hidden");

  setTimeout(() => {
    if (token === introToken) {
      $("introAnimation").classList.add("hidden");
    }
  }, 900);

  lastTime = performance.now();

  requestAnimationFrame(gameLoop);
}


/* ==============================
   GAME OVER
============================== */

function die() {
  if (!running) return;

  running = false;
  deaths++;

  $("deathCount").textContent = `DEATHS: ${deaths}`;

  $("messageTitle").textContent = "YOU DIED!";

  $("messageText").textContent =
    shadow && shadow.active &&
    Math.abs(player.x - shadow.x) < 80
      ? "THE SHADOW CAUGHT YOU..."
      : "THE TRAPS WON. TRY AGAIN.";

  $("retryBtn").classList.remove("hidden");
  $("nextBtn").classList.add("hidden");

  $("messageMenuBtn").textContent = "STAGE MAP";

  $("gameMessage").classList.remove("hidden");
}


/* ==============================
   LEVEL COMPLETE
============================== */

function win() {
  if (!running) return;

  running = false;

  saveProgress();

  const stageComplete = world.inStage === 5;

  $("messageTitle").textContent =
    world.isBoss ? "BOSS DEFEATED!" : "LEVEL CLEARED!";

  $("messageText").textContent =
    stageComplete
      ? "STAGE CLEARED! THE NEXT STAGE IS UNLOCKED."
      : "YOU SURVIVED THIS LEVEL.";

  $("retryBtn").classList.add("hidden");

  if (currentLevel < TOTAL_LEVELS) {
    $("nextBtn").classList.remove("hidden");
  } else {
    $("nextBtn").classList.add("hidden");

    $("messageText").textContent =
      "YOU COMPLETED ALL 125 LEVELS!";
  }

  $("messageMenuBtn").textContent = "STAGE MAP";

  $("gameMessage").classList.remove("hidden");
}


/* ==============================
   TRAP MOVEMENT
============================== */

function moveTraps(dt) {
  for (const trap of world.traps) {

    if (trap.type === "movingSpike") {
      trap.x += trap.speed * trap.direction * dt;

      const distance = trap.x - trap.originX;

      if (Math.abs(distance) >= trap.range) {
        trap.x =
          trap.originX +
          Math.sign(distance) * trap.range;

        trap.direction *= -1;
      }
    }

    if (
      trap.type === "fallingBlock" &&
      player.x > trap.triggerX
    ) {
      trap.vy = Math.min(
        9,
        (trap.vy || 0) + 0.25 * dt
      );

      trap.y += trap.vy * dt;
    }

    if (trap.type === "boss") {
      trap.x =
        trap.originX +
        Math.sin(performance.now() / 450) * 70;
    }
  }
}


/* ==============================
   COLLISION
============================== */

function rectHit(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.w > b.x &&
    a.y < b.y + b.height &&
    a.y + a.h > b.y
  );
}


/* ==============================
   PLAYER UPDATE
============================== */

function update(dt) {
  const speed = 4.2;

  player.vx =
    (keys.right ? speed : 0) -
    (keys.left ? speed : 0);

  player.x += player.vx * dt;

  if (jumpQueued && player.onGround) {
    player.vy = -12.5;
    player.onGround = false;
  }

  jumpQueued = false;

  player.vy = Math.min(
    14,
    player.vy + gravity * dt
  );

  const oldY = player.y;

  player.y += player.vy * dt;
  player.onGround = false;

  if (
    player.vy >= 0 &&
    player.y + player.h >= world.ground &&
    oldY + player.h <= world.ground + 20
  ) {
    player.y = world.ground - player.h;
    player.vy = 0;
    player.onGround = true;
  }

  for (const platform of world.platforms) {
    if (
      player.vy >= 0 &&
      player.x + player.w > platform.x &&
      player.x < platform.x + platform.width &&
      oldY + player.h <= platform.y + 8 &&
      player.y + player.h >= platform.y
    ) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  moveTraps(dt);

  for (const trap of world.traps) {

    if (
      trap.type === "hiddenSpike" &&
      Math.abs(player.x - trap.x) < 65
    ) {
      trap.revealed = true;
    }

    const dangerousTypes = [
      "spike",
      "hiddenSpike",
      "movingSpike",
      "fallingBlock",
      "boss"
    ];

    if (!dangerousTypes.includes(trap.type)) {
      continue;
    }

    if (
      trap.type === "hiddenSpike" &&
      !trap.revealed
    ) {
      continue;
    }

    if (rectHit(player, trap)) {
      die();
      return;
    }
  }

  player.x = Math.max(
    0,
    Math.min(world.worldWidth - player.w, player.x)
  );

  if (player.y > canvas.height + 100) {
    die();
    return;
  }

  // Shadow update
  updateShadow(dt);

  if (!running) return;

  if (player.x + player.w > world.exit.x) {
    win();
    return;
  }

  cameraX = Math.max(
    0,
    Math.min(
      world.worldWidth - canvas.width,
      player.x - canvas.width * 0.35
    )
  );
}


/* ==============================
   DRAW BACKGROUND
============================== */

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, 540);

  gradient.addColorStop(0, "#100d20");
  gradient.addColorStop(1, "#211019");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 960, 540);

  ctx.fillStyle = "#241b2a";

  for (let i = 0; i < 14; i++) {
    const x =
      ((i * 113 - cameraX * 0.25) % 1100 + 1100) % 1100;

    ctx.fillRect(
      x,
      100 + (i % 4) * 30,
      35,
      300
    );
  }
}


/* ==============================
   DRAW GROUND
============================== */

function drawGround() {
  ctx.fillStyle = "#080709";

  ctx.fillRect(0, world.ground, 960, 200);

  ctx.strokeStyle = "#6b303b";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(0, world.ground);
  ctx.lineTo(960, world.ground);
  ctx.stroke();
}


/* ==============================
   DRAW PLATFORMS
============================== */

function drawPlatforms() {
  for (const platform of world.platforms) {
    const x = platform.x - cameraX;

    ctx.fillStyle = "#6c4a50";

    ctx.fillRect(
      x,
      platform.y,
      platform.width,
      platform.height
    );

    ctx.fillStyle = "#bd7373";

    ctx.fillRect(x, platform.y, platform.width, 4);
  }
}


/* ==============================
   DRAW TRAPS
============================== */

function drawTraps() {
  for (const trap of world.traps) {

    if (
      trap.type === "hiddenSpike" &&
      !trap.revealed
    ) {
      continue;
    }

    const x = trap.x - cameraX;

    ctx.fillStyle =
      trap.type === "boss"
        ? "#a20e2b"
        : "#d33b4c";

    if (
      trap.type === "spike" ||
      trap.type === "hiddenSpike" ||
      trap.type === "movingSpike"
    ) {
      ctx.beginPath();

      ctx.moveTo(x, trap.y + trap.height);
      ctx.lineTo(x + trap.width / 2, trap.y);
      ctx.lineTo(x + trap.width, trap.y + trap.height);

      ctx.closePath();
      ctx.fill();
    }

    else if (trap.type === "boss") {
      ctx.fillRect(x, trap.y, trap.width, trap.height);

      ctx.fillStyle = "#f3d9d9";

      ctx.fillRect(x + 22, trap.y + 25, 10, 10);
      ctx.fillRect(x + 58, trap.y + 25, 10, 10);
    }

    else {
      ctx.fillRect(x, trap.y, trap.width, trap.height);
    }
  }
}


/* ==============================
   DRAW EXIT DOOR
============================== */

function drawExit() {
  const x = world.exit.x - cameraX;

  ctx.fillStyle = "#f0d2a1";

  ctx.fillRect(
    x,
    world.exit.y,
    world.exit.width,
    world.exit.height
  );

  ctx.fillStyle = "#471c2c";

  ctx.fillRect(
    x + 8,
    world.exit.y + 10,
    26,
    82
  );
}


/* ==============================
   DRAW PLAYER
============================== */

function drawPlayer() {
  const x = player.x - cameraX;

  ctx.fillStyle = "#f2eeee";

  ctx.fillRect(x, player.y, player.w, player.h);

  ctx.fillStyle = "#a31331";

  ctx.fillRect(x + 5, player.y + 9, 6, 6);
  ctx.fillRect(x + 19, player.y + 9, 6, 6);
}


/* ==============================
   DRAW GAME
============================== */

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();
  drawGround();
  drawPlatforms();
  drawTraps();
  drawExit();

  // Draw shadow behind player
  drawShadow();

  drawPlayer();

  // Horror warning overlay
  drawShadowWarning();

  ctx.fillStyle = "#ddd";
  ctx.font = "16px Arial";

  ctx.fillText(world.theme, 20, 28);
}


/* ==============================
   GAME LOOP
============================== */

function gameLoop(now) {
  if (!running) return;

  const dt = Math.min(
    2,
    (now - lastTime) / 16.67 || 1
  );

  lastTime = now;

  update(dt);
  draw();

  if (running) {
    requestAnimationFrame(gameLoop);
  }
}


/* ==============================
   HORROR BACKGROUND MUSIC
============================== */

function startMusic() {
  try {
    const AudioContext =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioContext) {
      console.log("Audio not supported");
      return;
    }

    audio = audio || new AudioContext();

    if (audio.state === "suspended") {
      audio.resume();
    }

    if (musicNodes.length > 0) return;

    const master = audio.createGain();
    master.gain.value = 0.035;

    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 350;

    filter.connect(master);
    master.connect(audio.destination);

    musicMaster = master;

    const notes = [55, 82.41, 110, 164.81];

    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.type =
        index === 1 ? "triangle" : "sine";

      oscillator.frequency.value = frequency;

      gain.gain.value =
        index === 0 ? 0.45 :
        index === 1 ? 0.20 :
        index === 2 ? 0.12 : 0.06;

      oscillator.connect(gain);
      gain.connect(filter);

      oscillator.start();

      musicNodes.push(oscillator);
      musicNodes.push(gain);
    });

    musicNodes.push(filter);
    musicNodes.push(master);

    $("musicBtn").textContent = "♫ MUSIC ON";

  } catch (error) {
    console.log("Music error:", error);
  }
}

function stopMusic() {
  musicNodes.forEach(node => {
    try {
      if (node.stop) node.stop();
      node.disconnect();
    } catch (error) {
      // Already stopped
    }
  });

  musicNodes = [];
  musicMaster = null;

  $("musicBtn").textContent = "♫ MUSIC OFF";
}

function toggleMusic() {
  musicOn = !musicOn;

  if (musicOn) {
    startMusic();
  } else {
    stopMusic();
  }
}


/* ==============================
   BUTTON EVENTS
============================== */

$("playBtn").addEventListener("click", showWorld);

$("modeBackBtn").addEventListener("click", () => {
  showScreen("main");
});

$("stageBackBtn").addEventListener("click", showWorld);

$("homeBtn").addEventListener("click", () => {
  running = false;
  showWorld();
});

$("retryBtn").addEventListener("click", () => {
  startGame(currentLevel);
});

$("nextBtn").addEventListener("click", () => {
  if (currentLevel < TOTAL_LEVELS) {
    startGame(currentLevel + 1);
  }
});

$("messageMenuBtn").addEventListener("click", () => {
  running = false;
  openStage(currentStage);
});

$("musicBtn").addEventListener("click", toggleMusic);

$("musicBtn").textContent = "♫ MUSIC OFF";


/* ==============================
   MOBILE MOVEMENT
============================== */

function bindHold(id, key) {
  const element = $(id);

  element.addEventListener("pointerdown", event => {
    event.preventDefault();
    keys[key] = true;
  });

  [
    "pointerup",
    "pointerleave",
    "pointercancel"
  ].forEach(eventName => {
    element.addEventListener(eventName, () => {
      keys[key] = false;
    });
  });
}

bindHold("leftBtn", "left");
bindHold("rightBtn", "right");

$("jumpBtn").addEventListener("pointerdown", event => {
  event.preventDefault();
  jumpQueued = true;
});


/* ==============================
   KEYBOARD CONTROLS
============================== */

window.addEventListener("keydown", event => {

  if (["ArrowLeft", "a", "A"].includes(event.key)) {
    keys.left = true;
  }

  if (["ArrowRight", "d", "D"].includes(event.key)) {
    keys.right = true;
  }

  if ([" ", "ArrowUp", "w", "W"].includes(event.key)) {
    jumpQueued = true;
  }
});

window.addEventListener("keyup", event => {

  if (["ArrowLeft", "a", "A"].includes(event.key)) {
    keys.left = false;
  }

  if (["ArrowRight", "d", "D"].includes(event.key)) {
    keys.right = false;
  }
});


/* ==============================
   UPDATE NOTICE - VERSION 3.2
============================== */

const UPDATE_VERSION = "3.2";
const UPDATE_SAVE_KEY = "mrb_seen_update_version";

function showUpdateNotice() {
  const notice = $("updateNotice");

  if (!notice) return;

  const seenVersion =
    localStorage.getItem(UPDATE_SAVE_KEY);

  if (seenVersion !== UPDATE_VERSION) {
    notice.classList.remove("hidden");
  }
}

const updateGotIt = $("updateGotIt");

if (updateGotIt) {
  updateGotIt.addEventListener("click", () => {
    localStorage.setItem(
      UPDATE_SAVE_KEY,
      UPDATE_VERSION
    );

    $("updateNotice").classList.add("hidden");
  });
}


/* ==============================
   GAME INITIALIZATION
============================== */

renderWorld();

showScreen("main");

showUpdateNotice();

})();
