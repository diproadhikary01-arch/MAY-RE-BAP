/* =====================================
MAY RE BAP - VERSION 4.2
DIRECT 125 LEVEL SELECT
UNIQUE TROLL EVENT SYSTEM
MP3 BACKGROUND MUSIC
SETTINGS SYSTEM
===================================== */

(() => {
"use strict";

/* BASIC SETTINGS */

const TOTAL_LEVELS = 125;
const LEVELS_PER_STAGE = 5;
const TOTAL_STAGES = 25;

const $ = id => document.getElementById(id);

const screens = {
  main: $("mainMenu"),
  world: $("modeMenu"),
  game: $("gameScreen")
};

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const levels = window.MRB_LEVELS || [];
const themes = window.MRB_THEMES || [];

const SAVE_KEY = "mrb_unlocked_125";
const OLD_SAVE_KEY = "mrb_unlocked";
const SETTINGS_KEY = "mrb_game_settings";

/* =====================================
SETTINGS SYSTEM
===================================== */

const defaultSettings = {
  music: false,
  sfx: true,
  volume: 65,
  animation: true,
  graphics: "medium"
};

let settings = { ...defaultSettings };

try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));

  if (saved && typeof saved === "object") {
    settings = {
      ...defaultSettings,
      ...saved
    };
  }
} catch (error) {
  console.warn("Settings could not be loaded.");
}

settings.music = Boolean(settings.music);
settings.sfx = Boolean(settings.sfx);
settings.animation = Boolean(settings.animation);

settings.volume = Math.max(
  0,
  Math.min(100, Number(settings.volume) || 0)
);

if (!["low", "medium", "high"].includes(settings.graphics)) {
  settings.graphics = "medium";
}

function saveSettings() {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(settings)
    );
  } catch (error) {
    console.warn("Settings could not be saved.");
  }
}

/* SETTINGS ELEMENTS */

const settingsPanel = $("settingsPanel");

function updateToggle(id, enabled) {
  const button = $(id);

  button.textContent = enabled ? "ON" : "OFF";
  button.setAttribute("aria-pressed", String(enabled));
}

function applySettings() {
  updateToggle("settingMusic", settings.music);
  updateToggle("settingSfx", settings.sfx);
  updateToggle("settingAnimation", settings.animation);

  $("settingVolume").value = settings.volume;
  $("volumeValue").textContent = `${settings.volume}%`;

  $("settingGraphics").value = settings.graphics;

  document.body.classList.toggle(
    "no-game-animation",
    !settings.animation
  );

  funnyMusic.volume = settings.volume / 100;

  if (!settings.music) {
    stopMusic();
  } else if (musicOn) {
    funnyMusic.volume = settings.volume / 100;
  }

  saveSettings();
}

/* OPEN SETTINGS */

$("settingsBtn").addEventListener("click", () => {
  settingsPanel.classList.remove("hidden");
});

/* CLOSE SETTINGS */

function closeSettings() {
  settingsPanel.classList.add("hidden");
}

$("closeSettingsBtn").addEventListener("click", closeSettings);

settingsPanel.addEventListener("click", e => {
  if (e.target === settingsPanel) {
    closeSettings();
  }
});

/* ESCAPE KEY */

window.addEventListener("keydown", e => {
  if (
    e.key === "Escape" &&
    !settingsPanel.classList.contains("hidden")
  ) {
    closeSettings();
  }
});

/* MUSIC SETTING */

$("settingMusic").addEventListener("click", async () => {
  settings.music = !settings.music;

  if (settings.music) {
    await startMusic();
  } else {
    stopMusic();
  }

  updateToggle("settingMusic", settings.music);
  saveSettings();
});

/* SOUND EFFECT SETTING */

$("settingSfx").addEventListener("click", () => {
  settings.sfx = !settings.sfx;

  updateToggle("settingSfx", settings.sfx);
  saveSettings();

  if (settings.sfx) {
    playSfx(600, 0.08);
  }
});

/* VOLUME SETTING */

$("settingVolume").addEventListener("input", e => {
  settings.volume = Number(e.target.value);

  $("volumeValue").textContent = `${settings.volume}%`;

  funnyMusic.volume = settings.volume / 100;

  saveSettings();
});

/* ANIMATION SETTING */

$("settingAnimation").addEventListener("click", () => {
  settings.animation = !settings.animation;

  updateToggle("settingAnimation", settings.animation);

  document.body.classList.toggle(
    "no-game-animation",
    !settings.animation
  );

  saveSettings();
});

/* GRAPHICS SETTING */

$("settingGraphics").addEventListener("change", e => {
  settings.graphics = e.target.value;
  saveSettings();
});

/* =====================================
SOUND EFFECT SYSTEM
===================================== */

let audioContext = null;

function playSfx(frequency = 500, duration = 0.12) {
  if (!settings.sfx || settings.volume <= 0) return;

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sawtooth";

    oscillator.frequency.setValueAtTime(
      frequency,
      audioContext.currentTime
    );

    gain.gain.setValueAtTime(
      0.08 * (settings.volume / 100),
      audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);

  } catch (error) {
    console.warn("Sound effect unavailable.");
  }
}

/* =====================================
SAVE PROGRESS
===================================== */

let unlocked = Number(localStorage.getItem(SAVE_KEY));

if (!Number.isFinite(unlocked) || unlocked < 1) {
  const old = Number(localStorage.getItem(OLD_SAVE_KEY) || 1);

  unlocked = Math.max(
    1,
    Math.min(TOTAL_LEVELS, old)
  );
}

unlocked = Math.max(
  1,
  Math.min(TOTAL_LEVELS, unlocked)
);

localStorage.setItem(SAVE_KEY, String(unlocked));

/* =====================================
GAME VARIABLES
===================================== */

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

/* =====================================
BACKGROUND MUSIC
===================================== */

let musicOn = false;

const funnyMusic = new Audio("funny.mp3");

funnyMusic.loop = true;
funnyMusic.volume = settings.volume / 100;
funnyMusic.preload = "auto";

/* TROLL VARIABLES */

let trollMessage = "";
let trollMessageTime = 0;
let trollFlash = 0;
let trollReverseTime = 0;
let trollShakeTime = 0;
let trollDoorVisible = true;
let vanishDoorTimer = null;

/* =====================================
SCREEN CONTROL
===================================== */

function showScreen(name) {
  Object.values(screens).forEach(s => {
    s.classList.add("hidden");
  });

  screens[name].classList.remove("hidden");
}

function stageFor(level) {
  return Math.ceil(level / LEVELS_PER_STAGE);
}

/* SAVE PROGRESS */

function saveProgress() {
  unlocked = Math.max(
    unlocked,
    Math.min(TOTAL_LEVELS, currentLevel + 1)
  );

  localStorage.setItem(SAVE_KEY, String(unlocked));
}

/* =====================================
DIRECT 125 LEVEL SELECT
===================================== */

function renderWorld() {
  $("progressText").textContent =
    `${unlocked} / ${TOTAL_LEVELS} UNLOCKED`;

  $("pageText").textContent =
    `${TOTAL_LEVELS} LEVELS`;

  const grid = $("levelGrid");
  grid.innerHTML = "";

  for (let id = 1; id <= TOTAL_LEVELS; id++) {
    const open = id <= unlocked;
    const done = id < unlocked;
    const boss = id % 25 === 0;

    const b = document.createElement("button");

    b.className =
      "level-card " +
      (open ? "unlocked " : "locked ") +
      (done ? "completed " : "") +
      (boss ? "boss-level" : "");

    b.innerHTML = `
      <span class="level-card-number">
        ${String(id).padStart(2, "0")}
      </span>
      <b>${boss ? "BOSS" : "LEVEL"}</b>
      <small>
        ${done ? "CLEARED" : open ? "PLAY" : "LOCKED"}
      </small>
    `;

    b.disabled = !open;

    b.addEventListener("click", () => {
      playSfx(450, 0.07);
      startGame(id);
    });

    grid.appendChild(b);
  }
}

function showWorld() {
  renderWorld();
  showScreen("world");
}

/* =====================================
START GAME
===================================== */

function startGame(id) {
  if (
    id < 1 ||
    id > TOTAL_LEVELS ||
    id > unlocked ||
    !levels[id - 1]
  ) {
    return;
  }

  running = false;

  if (vanishDoorTimer !== null) {
    clearTimeout(vanishDoorTimer);
    vanishDoorTimer = null;
  }

  currentLevel = id;
  currentStage = stageFor(id);
  deaths = 0;
  cameraX = 0;

  world = JSON.parse(JSON.stringify(levels[id - 1]));

  world.traps = world.traps || [];
  world.platforms = world.platforms || [];

  world.trollEvent = world.trollEvent || {
    id: `MRB-TROLL-${id}`,
    type: "none",
    triggerX: 850,
    amount: 120,
    duration: 120
  };

  world.trollEvent.used = false;

  trollMessage = "";
  trollMessageTime = 0;
  trollFlash = 0;
  trollReverseTime = 0;
  trollShakeTime = 0;
  trollDoorVisible = true;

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

  const isBossLevel = world.isBoss || id % 25 === 0;

  $("levelNumber").textContent =
    `LEVEL ${String(id).padStart(2, "0")}` +
    (isBossLevel ? " · BOSS" : "");

  $("deathCount").textContent = "DEATHS: 0";
  $("gameMessage").classList.add("hidden");

  showScreen("game");
  running = true;

  const token = ++introToken;

  $("introLevel").textContent =
    `LEVEL ${String(id).padStart(2, "0")}` +
    (isBossLevel ? " · BOSS" : "");

  $("introMode").textContent = world.theme;

  if (settings.animation) {
    $("introAnimation").classList.remove("hidden");

    setTimeout(() => {
      if (token === introToken) {
        $("introAnimation").classList.add("hidden");
      }
    }, 900);

  } else {
    $("introAnimation").classList.add("hidden");
  }

  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

/* =====================================
PLAYER DEATH
===================================== */

function die() {
  if (!running) return;

  running = false;
  deaths++;

  playSfx(120, 0.35);

  $("deathCount").textContent = `DEATHS: ${deaths}`;
  $("messageTitle").textContent = "YOU DIED!";
  $("messageText").textContent = "THE TRAPS WON. TRY AGAIN.";

  $("retryBtn").classList.remove("hidden");
  $("nextBtn").classList.add("hidden");

  $("messageMenuBtn").textContent = "LEVEL SELECT";
  $("gameMessage").classList.remove("hidden");
}

/* =====================================
LEVEL WIN
===================================== */

function win() {
  if (!running) return;

  running = false;
  saveProgress();

  playSfx(850, 0.2);

  const isBossLevel = world.isBoss || currentLevel % 25 === 0;

  $("messageTitle").textContent =
    isBossLevel ? "BOSS DEFEATED!" : "LEVEL CLEARED!";

  $("messageText").textContent =
    currentLevel < TOTAL_LEVELS
      ? `LEVEL ${String(currentLevel + 1).padStart(2, "0")} UNLOCKED!`
      : "YOU COMPLETED ALL 125 LEVELS!";

  $("retryBtn").classList.add("hidden");

  if (currentLevel < TOTAL_LEVELS) {
    $("nextBtn").classList.remove("hidden");
  } else {
    $("nextBtn").classList.add("hidden");
  }

  $("messageMenuBtn").textContent = "LEVEL SELECT";
  $("gameMessage").classList.remove("hidden");
}

/* =====================================
TROLL MESSAGE
===================================== */

function sayTroll(text) {
  trollMessage = text;
  trollMessageTime = 145;
  trollFlash = 18;

  playSfx(320, 0.1);
}

/* =====================================
TROLL EVENT SYSTEM
===================================== */

function triggerTroll() {
  const e = world.trollEvent;

  if (!e || e.used || player.x < e.triggerX) return;

  e.used = true;

  const a = e.amount || 120;
  const d = e.duration || 120;

  switch (e.type) {

    case "fakeExit":
    case "fakeWin":
    case "none":
      break;

    case "vanishExit": {
      trollDoorVisible = false;
      world.exit.x += a;

      const eventWorld = world;

      if (vanishDoorTimer !== null) {
        clearTimeout(vanishDoorTimer);
      }

      vanishDoorTimer = setTimeout(() => {
        if (world === eventWorld) {
          trollDoorVisible = true;
        }

        vanishDoorTimer = null;
      }, 1200);

      break;
    }

    case "fakeSpike":
      world.traps.push({
        type: "hiddenSpike",
        x: player.x + 100,
        y: world.ground - 28,
        width: 46,
        height: 28,
        active: true,
        revealed: true
      });

      sayTroll("SAFE PATH? THINK AGAIN! 😈");
      break;

    case "vanishingPlatform":
      if (world.platforms.length) {
        world.platforms.pop();
      }

      sayTroll("THAT PLATFORM WAS NOT REAL!");
      break;

    case "surpriseBlock":
      world.traps.push({
        type: "fallingBlock",
        x: player.x + 150,
        y: 65,
        width: 48,
        height: 48,
        active: true,
        triggerX: player.x + 70,
        vy: 0
      });

      sayTroll("LOOK UP! 😱");
      break;

    case "movingExit":
      world.exit.x += a + 90;
      sayTroll("THE EXIT IS RUNNING AWAY!");
      break;

    case "doubleFakeExit":
      world.exit.x += a;
      sayTroll("ONE MORE DOOR? NOT YET!");
      break;

    case "reverseControls":
      trollReverseTime = d;
      sayTroll("CONTROLS REVERSED! 🙃");
      break;

    case "decoyDoor":
      world.traps.push({
        type: "spike",
        x: player.x + 105,
        y: world.ground - 28,
        width: 42,
        height: 28,
        active: true
      });

      sayTroll("THAT DOOR IS A DECOY!");
      break;

    case "fallingFloor":
      world.traps.push({
        type: "hiddenSpike",
        x: player.x + 110,
        y: world.ground - 28,
        width: 55,
        height: 28,
        active: true,
        revealed: true
      });

      sayTroll("THE FLOOR IS NOT YOUR FRIEND!");
      break;

    case "teleportDoor":
      world.exit.x += a + 170;
      sayTroll("THE EXIT TELEPORTED!");
      break;

    case "fakePlatform":
      world.platforms.push({
        x: player.x + 100,
        y: world.ground - 75,
        width: 95,
        height: 16,
        isFake: true
      });

      sayTroll("DON'T TRUST EVERYTHING!");
      break;

    case "trapReveal":
      world.traps.forEach(t => {
        if (t.type === "hiddenSpike") {
          t.revealed = true;
        }
      });

      sayTroll("SURPRISE! SPIKES REVEALED!");
      break;

    case "tinyDetour":
      world.exit.x += a + 230;
      sayTroll("A LITTLE DETOUR! 😂");
      break;

    case "doorBlink": {
      trollDoorVisible = false;

      const eventWorld = world;

      setTimeout(() => {
        if (world === eventWorld) {
          trollDoorVisible = true;
        }
      }, 850);

      sayTroll("DID YOUR EYES JUST LIE?");
      break;
    }

    case "baitCoin":
      world.traps.push({
        type: "spike",
        x: player.x + 85,
        y: world.ground - 28,
        width: 42,
        height: 28,
        active: true
      });

      sayTroll("FREE REWARD? NOPE! 😂");
      break;

    case "shakyPlatform":
      trollShakeTime = d;
      sayTroll("EARTHQUAKE MODE!");
      break;

    case "lateSpike":
      world.traps.push({
        type: "hiddenSpike",
        x: player.x + 165,
        y: world.ground - 28,
        width: 48,
        height: 28,
        active: true,
        revealed: false
      });

      sayTroll("KEEP YOUR EYES OPEN!");
      break;

    case "switchDoor":
      world.exit.x += a + 130;
      sayTroll("WRONG EXIT! TRY AGAIN!");
      break;

    case "bossSurprise":
      world.exit.x += a + 140;

      world.traps.push({
        type: "movingSpike",
        x: player.x + 180,
        y: world.ground - 28,
        width: 50,
        height: 28,
        active: true,
        range: 90,
        speed: 2,
        direction: 1,
        originX: player.x + 180
      });

      sayTroll("THE BOSS HAS ONE LAST TRICK! 👑");
      break;

    default:
      break;
  }

  world.worldWidth = Math.max(
    world.worldWidth,
    world.exit.x + 180,
    player.x + canvas.width
  );
}

/* =====================================
TRAP MOVEMENT
===================================== */

function moveTraps(dt) {
  for (const t of world.traps) {

    if (t.type === "movingSpike") {
      t.x += t.speed * t.direction * dt;

      const dist = t.x - t.originX;

      if (Math.abs(dist) >= t.range) {
        t.x = t.originX + Math.sign(dist) * t.range;
        t.direction *= -1;
      }
    }

    if (t.type === "fallingBlock" && player.x > t.triggerX) {
      t.vy = Math.min(9, (t.vy || 0) + 0.25 * dt);
      t.y += t.vy * dt;
    }

    if (t.type === "boss") {
      t.x = t.originX + Math.sin(performance.now() / 450) * 70;
    }
  }
}

/* =====================================
COLLISION
===================================== */

function rectHit(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.w > b.x &&
    a.y < b.y + b.height &&
    a.y + a.h > b.y;
}

/* =====================================
GAME UPDATE
===================================== */

function update(dt) {
  const speed = 4.2;
  const reverse = trollReverseTime > 0;

  player.vx =
    ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) *
    speed * (reverse ? -1 : 1);

  player.x += player.vx * dt;

  if (jumpQueued && player.onGround) {
    player.vy = -12.5;
    player.onGround = false;

    playSfx(700, 0.07);
  }

  jumpQueued = false;

  player.vy = Math.min(14, player.vy + gravity * dt);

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

  /* PLATFORM COLLISION */

  for (const p of world.platforms) {
    if (
      player.vy >= 0 &&
      player.x + player.w > p.x &&
      player.x < p.x + p.width &&
      oldY + player.h <= p.y + 8 &&
      player.y + player.h >= p.y
    ) {
      if (p.isFake) {
        player.vy = 2;
      } else {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
      }
    }
  }

  moveTraps(dt);

  /* TRAP COLLISION */

  for (const t of world.traps) {
    if (
      t.type === "hiddenSpike" &&
      Math.abs(player.x - t.x) < 65
    ) {
      t.revealed = true;
    }

    if (![
      "spike",
      "hiddenSpike",
      "movingSpike",
      "fallingBlock",
      "boss"
    ].includes(t.type)) {
      continue;
    }

    if (t.type === "hiddenSpike" && !t.revealed) {
      continue;
    }

    if (rectHit(player, t)) {
      die();
      return;
    }
  }

  /* PLAYER BOUNDARIES */

  player.x = Math.max(
    0,
    Math.min(world.worldWidth - player.w, player.x)
  );

  if (player.y > canvas.height + 100) {
    die();
    return;
  }

  /* TROLL EVENTS */

  triggerTroll();

  if (trollMessageTime > 0) trollMessageTime -= dt;
  if (trollFlash > 0) trollFlash -= dt;

  if (trollReverseTime > 0) trollReverseTime -= dt;
  if (trollShakeTime > 0) trollShakeTime -= dt;

  /* EXIT COLLISION */

  if (
    player.x + player.w > world.exit.x &&
    trollDoorVisible
  ) {
    win();
    return;
  }

  /* CAMERA */

  cameraX = Math.max(
    0,
    Math.min(
      world.worldWidth - canvas.width,
      player.x - canvas.width * 0.35
    )
  );
}

/* =====================================
BACKGROUND
===================================== */

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, 540);

  g.addColorStop(0, "#100d20");
  g.addColorStop(1, "#211019");

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 960, 540);

  const detailCount = {
    low: 5,
    medium: 9,
    high: 14
  }[settings.graphics];

  ctx.fillStyle = "#241b2a";

  for (let i = 0; i < detailCount; i++) {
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

/* =====================================
GROUND
===================================== */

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

/* =====================================
PLATFORMS
===================================== */

function drawPlatforms() {
  for (const p of world.platforms) {
    const x = p.x - cameraX;

    ctx.fillStyle = p.isFake ? "#b04a66" : "#6c4a50";
    ctx.fillRect(x, p.y, p.width, p.height);

    ctx.fillStyle = "#bd7373";
    ctx.fillRect(x, p.y, p.width, 4);
  }
}

/* =====================================
TRAPS
===================================== */

function drawTraps() {
  for (const t of world.traps) {
    if (t.type === "hiddenSpike" && !t.revealed) {
      continue;
    }

    const x = t.x - cameraX;

    ctx.fillStyle =
      t.type === "boss" ? "#a20e2b" : "#d33b4c";

    if ([
      "spike",
      "hiddenSpike",
      "movingSpike"
    ].includes(t.type)) {
      ctx.beginPath();
      ctx.moveTo(x, t.y + t.height);
      ctx.lineTo(x + t.width / 2, t.y);
      ctx.lineTo(x + t.width, t.y + t.height);
      ctx.closePath();
      ctx.fill();

    } else if (t.type === "boss") {
      ctx.fillRect(x, t.y, t.width, t.height);

      ctx.fillStyle = "#f3d9d9";
      ctx.fillRect(x + 22, t.y + 25, 10, 10);
      ctx.fillRect(x + 58, t.y + 25, 10, 10);

    } else {
      ctx.fillRect(x, t.y, t.width, t.height);
    }
  }
}

/* =====================================
EXIT DOOR
===================================== */

function drawExit() {
  if (!trollDoorVisible) return;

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

/* =====================================
PLAYER
===================================== */

function drawPlayer() {
  const x = player.x - cameraX;

  ctx.fillStyle = "#f2eeee";
  ctx.fillRect(x, player.y, player.w, player.h);

  ctx.fillStyle = "#a31331";
  ctx.fillRect(x + 5, player.y + 9, 6, 6);
  ctx.fillRect(x + 19, player.y + 9, 6, 6);
}

/* =====================================
DRAW GAME
===================================== */

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();
  drawGround();
  drawPlatforms();
  drawTraps();
  drawExit();
  drawPlayer();

  ctx.fillStyle = "#ddd";
  ctx.font = "16px Arial";
  ctx.fillText(world.theme, 20, 28);

  if (trollMessageTime > 0) {
    ctx.save();

    ctx.textAlign = "center";
    ctx.font = "bold 23px Arial";

    ctx.fillStyle =
      trollFlash > 0 ? "#ff4242" : "#ffdf45";

    ctx.fillText(
      trollMessage,
      canvas.width / 2,
      85
    );

    ctx.restore();
  }
}

/* =====================================
GAME LOOP
===================================== */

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

/* =====================================
MUSIC CONTROLS
===================================== */

async function startMusic() {
  if (!settings.music) return;

  try {
    funnyMusic.volume = settings.volume / 100;

    await funnyMusic.play();

    musicOn = true;
    $("musicBtn").textContent = "♫ MUSIC ON";

  } catch (error) {
    console.warn("MP3 playback error:", error);

    musicOn = false;
    $("musicBtn").textContent = "♫ TAP TO PLAY";
  }
}

function stopMusic() {
  funnyMusic.pause();
  funnyMusic.currentTime = 0;

  musicOn = false;
  $("musicBtn").textContent = "♫ MUSIC OFF";
}

async function toggleMusic() {
  settings.music = !settings.music;

  if (settings.music) {
    await startMusic();
  } else {
    stopMusic();
  }

  updateToggle("settingMusic", settings.music);
  saveSettings();
}

/* =====================================
MENU BUTTONS
===================================== */

$("playBtn").addEventListener("click", showWorld);

$("modeBackBtn").addEventListener("click", () => {
  showScreen("main");
});

$("homeBtn").addEventListener("click", () => {
  running = false;
  introToken++;

  $("introAnimation").classList.add("hidden");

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
  showWorld();
});

$("musicBtn").addEventListener("click", toggleMusic);

/* =====================================
MOBILE CONTROLS
===================================== */

function bindHold(id, key) {
  const el = $(id);

  el.addEventListener("pointerdown", e => {
    e.preventDefault();
    keys[key] = true;

    if (el.setPointerCapture) {
      el.setPointerCapture(e.pointerId);
    }
  });

  [
    "pointerup",
    "pointerleave",
    "pointercancel",
    "lostpointercapture"
  ].forEach(n => {
    el.addEventListener(n, () => {
      keys[key] = false;
    });
  });
}

bindHold("leftBtn", "left");
bindHold("rightBtn", "right");

$("jumpBtn").addEventListener("pointerdown", e => {
  e.preventDefault();
  jumpQueued = true;
});

/* =====================================
KEYBOARD CONTROLS
===================================== */

window.addEventListener("keydown", e => {
  if (["ArrowLeft", "a", "A"].includes(e.key)) {
    keys.left = true;
  }

  if (["ArrowRight", "d", "D"].includes(e.key)) {
    keys.right = true;
  }

  if ([" ", "ArrowUp", "w", "W"].includes(e.key)) {
    jumpQueued = true;
  }
});

window.addEventListener("keyup", e => {
  if (["ArrowLeft", "a", "A"].includes(e.key)) {
    keys.left = false;
  }

  if (["ArrowRight", "d", "D"].includes(e.key)) {
    keys.right = false;
  }
});

/* =====================================
INITIALIZE
===================================== */

applySettings();

$("musicBtn").textContent = "♫ MUSIC OFF";

renderWorld();
showScreen("main");

})();
