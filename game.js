
"use strict";

/* =====================================
   MAY RE BAP - DARK HORROR EDITION
   250 LEVELS / 5 WORLDS
===================================== */

const W = 960;
const H = 540;
const TOTAL_LEVELS = 250;
const LEVELS_PER_PAGE = 50;
const TOTAL_PAGES = 5;

const $ = id => document.getElementById(id);

const mainMenu = $("mainMenu");
const worldMenu = $("modeMenu");
const levelMenu = $("levelMenu");
const gameScreen = $("gameScreen");

const playBtn = $("playBtn");
const backBtn = $("backBtn");
const modeBackBtn = $("modeBackBtn");

const levelGrid = $("levelGrid");
const pagePrevBtn = $("pagePrevBtn");
const pageNextBtn = $("pageNextBtn");

const progressText = $("progressText");
const pageText = $("pageText");
const pageTitle = $("pageTitle");
const currentPageLabel = $("currentPageLabel");

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const levelNumber = $("levelNumber");
const deathCount = $("deathCount");

const gameMessage = $("gameMessage");
const messageTitle = $("messageTitle");
const messageText = $("messageText");

const retryBtn = $("retryBtn");
const nextBtn = $("nextBtn");
const messageMenuBtn = $("messageMenuBtn");

const introAnimation = $("introAnimation");
const introLevel = $("introLevel");
const introMode = $("introMode");

const homeBtn = $("homeBtn");
const musicBtn = $("musicBtn");

const leftBtn = $("leftBtn");
const rightBtn = $("rightBtn");
const jumpBtn = $("jumpBtn");

/* =====================================
   PROGRESS
===================================== */

let unlockedLevel = Number(
  localStorage.getItem("mrb_unlocked") || 1
);

unlockedLevel = Math.max(
  1,
  Math.min(TOTAL_LEVELS, unlockedLevel)
);

let currentPage = 1;
let currentLevel = 1;
let deaths = 0;

function saveProgress() {
  localStorage.setItem("mrb_unlocked", String(unlockedLevel));
}

function getPageStart(page) {
  return (page - 1) * LEVELS_PER_PAGE + 1;
}

function getPageEnd(page) {
  return page * LEVELS_PER_PAGE;
}

function isPageUnlocked(page) {
  return page >= 1 &&
    page <= TOTAL_PAGES &&
    getPageStart(page) <= unlockedLevel;
}

function getWorldName(page) {
  const names = [
    "THE FORBIDDEN LAND",
    "THE BLOOD FOREST",
    "THE CURSED CASTLE",
    "THE SHADOW KINGDOM",
    "THE FINAL NIGHTMARE"
  ];

  return names[page - 1] || "UNKNOWN WORLD";
}

/* =====================================
   SCREEN CONTROL
===================================== */

function hideAllScreens() {
  mainMenu.classList.add("hidden");
  worldMenu.classList.add("hidden");
  levelMenu.classList.add("hidden");
  gameScreen.classList.add("hidden");
}

function showMainMenu() {
  gameRunning = false;
  stopMusic();

  gameMessage.classList.add("hidden");
  introAnimation.classList.add("hidden");

  hideAllScreens();
  mainMenu.classList.remove("hidden");
}

function openWorldMap(page = 1) {
  currentPage = Math.max(
    1,
    Math.min(TOTAL_PAGES, page)
  );

  gameRunning = false;
  stopMusic();

  hideAllScreens();
  worldMenu.classList.remove("hidden");

  renderWorldMap();
}

/* =====================================
   WORLD MAP POSITION
   50 DOORS / 5 ROWS / 10 COLUMNS
===================================== */

function getDoorPosition(index) {
  const row = Math.floor(index / 10);
  const column = index % 10;

  // Alternate direction on each row
  const actualColumn = row % 2 === 0
    ? column
    : 9 - column;

  const x = 7 + actualColumn * 9.5;

  // Five winding rows
  const rowY = [13, 31, 50, 69, 87];

  // Small curve along each row
  const curve = Math.sin(
    (actualColumn / 9) * Math.PI
  ) * 3;

  return {
    x,
    y: rowY[row] + curve
  };
}

/* =====================================
   WORLD MAP RENDER
===================================== */

function renderWorldMap() {
  if (!levelGrid) return;

  levelGrid.innerHTML = "";

  const start = getPageStart(currentPage);
  const end = getPageEnd(currentPage);

  const worldName = $("worldName");

  if (pageTitle) {
    pageTitle.textContent = getWorldName(currentPage);
  }

  if (worldName) {
    worldName.textContent = "WORLD " + currentPage;
  }

  if (progressText) {
    progressText.textContent =
      unlockedLevel + " / " + TOTAL_LEVELS + " UNLOCKED";
  }

  if (pageText) {
    pageText.textContent =
      "PAGE " + currentPage + " / " + TOTAL_PAGES;
  }

  if (currentPageLabel) {
    currentPageLabel.textContent =
      "PAGE " + currentPage;
  }

  if (pagePrevBtn) {
    pagePrevBtn.disabled = currentPage === 1;
  }

  if (pageNextBtn) {
    pageNextBtn.disabled =
      currentPage === TOTAL_PAGES ||
      !isPageUnlocked(currentPage + 1);
  }

  // Ensure doors are positioned relative to the map
  levelGrid.style.position = "relative";

  for (let level = start; level <= end; level++) {
    const index = level - start;
    const pos = getDoorPosition(index);

    const unlocked = level <= unlockedLevel;
    const current = level === unlockedLevel;

    const isBoss = level % 50 === 0;
    const isHard = level % 10 === 0 && !isBoss;

    const door = document.createElement("button");

    door.type = "button";
    door.className = "world-door";

    door.classList.add(
      unlocked ? "unlocked" : "locked"
    );

    if (current) door.classList.add("current");
    if (isHard) door.classList.add("hard-door");
    if (isBoss) door.classList.add("boss-door");

    door.style.position = "absolute";
    door.style.left = pos.x + "%";
    door.style.top = pos.y + "%";
    door.style.transform = "translate(-50%, -50%)";
    door.style.zIndex = "2";

    let icon = "🚪";

    if (isBoss) {
      icon = "💀";
    } else if (isHard) {
      icon = "🔥";
    } else if (!unlocked) {
      icon = "🔒";
    }

    door.innerHTML = `
      <span class="door-icon">${icon}</span>
      <span class="door-number">${level}</span>
    `;

    door.setAttribute(
      "aria-label",
      "Level " + level +
      (unlocked ? " unlocked" : " locked")
    );

    if (unlocked) {
      door.addEventListener("click", () => {
        startGame(level);
      });
    } else {
      door.disabled = true;
    }

    levelGrid.appendChild(door);
  }
}

/* =====================================
   MAP BUTTONS
===================================== */

if (playBtn) {
  playBtn.addEventListener("click", () => {
    openWorldMap(1);
  });
}

if (modeBackBtn) {
  modeBackBtn.addEventListener("click", showMainMenu);
}

if (backBtn) {
  backBtn.addEventListener("click", () => {
    openWorldMap(currentPage);
  });
}

if (pagePrevBtn) {
  pagePrevBtn.addEventListener("click", () => {
    if (currentPage > 1) {
      openWorldMap(currentPage - 1);
    }
  });
}

if (pageNextBtn) {
  pageNextBtn.addEventListener("click", () => {
    const nextPage = currentPage + 1;

    if (isPageUnlocked(nextPage)) {
      openWorldMap(nextPage);
    }
  });
}

/* =====================================
   GAME CONFIGURATION
===================================== */

let player = null;
let platforms = [];
let traps = [];
let exitDoor = null;

let gameRunning = false;
let animationId = null;
let cameraX = 0;
let worldWidth = 2600;

const keys = {
  left: false,
  right: false
};

let jumpPressed = false;

function getDifficulty(level) {
  if (level % 50 === 0) return "BOSS";
  if (level % 10 === 0) return "HARD CHALLENGE";

  return "NORMAL";
}

/* =====================================
   CREATE LEVEL
===================================== */

function createLevel(level) {
  platforms = [];
  traps = [];

  const groundY = 465;
  const width = 2600 + level * 12;

  platforms.push({
    x: 0,
    y: groundY,
    w: width,
    h: 100,
    type: "ground"
  });

  const difficulty = getDifficulty(level);

  const obstacleCount = 7 + Math.floor(level / 4);

  for (let i = 0; i < obstacleCount; i++) {
    const x = 300 + i * 230 + Math.random() * 50;
    const type = Math.floor(Math.random() * 4);

    if (type === 0) {
      traps.push({
        x,
        y: groundY - 25,
        w: 45,
        h: 25,
        type: "spike",
        active: true
      });
    } else if (type === 1) {
      traps.push({
        x,
        y: groundY - 65,
        w: 65,
        h: 65,
        type: "block",
        active: true
      });
    } else if (type === 2) {
      platforms.push({
        x,
        y: groundY - 105,
        w: 120,
        h: 18,
        type: "floating"
      });
    } else {
      traps.push({
        x,
        y: groundY - 18,
        w: 80,
        h: 18,
        type: "fake",
        active: true
      });
    }
  }

  // Boss obstacle only on boss levels
  if (difficulty === "BOSS") {
    traps.push({
      x: width - 450,
      y: groundY - 90,
      w: 80,
      h: 90,
      type: "boss",
      active: true
    });
  }

  if (level % 5 === 0) {
    traps.push({
      x: width - 750,
      y: groundY - 35,
      w: 65,
      h: 35,
      type: "moving",
      active: true,
      startX: width - 750,
      direction: 1
    });
  }

  exitDoor = {
    x: width - 140,
    y: groundY - 95,
    w: 55,
    h: 95
  };

  return width;
}

/* =====================================
   START GAME
===================================== */

function startGame(level) {
  if (
    level < 1 ||
    level > unlockedLevel ||
    level > TOTAL_LEVELS
  ) {
    return;
  }

  currentLevel = level;
  deaths = 0;
  cameraX = 0;

  worldWidth = createLevel(level);

  player = {
    x: 70,
    y: 300,
    w: 34,
    h: 45,
    vx: 0,
    vy: 0,
    speed: 4.2,
    jumpPower: 12,
    grounded: false,
    alive: true
  };

  const difficulty = getDifficulty(level);

  if (difficulty === "HARD CHALLENGE") {
    player.speed = 4.8;
    player.jumpPower = 11.5;
  }

  if (difficulty === "BOSS") {
    player.speed = 5;
    player.jumpPower = 12;
  }

  if (levelNumber) {
    levelNumber.textContent =
      "LEVEL " + level + " · " + difficulty;
  }

  if (deathCount) {
    deathCount.textContent = "DEATHS: 0";
  }

  hideAllScreens();
  gameScreen.classList.remove("hidden");

  gameMessage.classList.add("hidden");

  if (introAnimation) {
    introLevel.textContent = "LEVEL " + level;
    introMode.textContent = difficulty;

    introAnimation.classList.remove("hidden");

    setTimeout(() => {
      introAnimation.classList.add("hidden");
    }, 2500);
  }

  if (animationId) {
    cancelAnimationFrame(animationId);
  }

  gameRunning = true;
  startMusic();
  gameLoop();
}

/* =====================================
   DRAW BACKGROUND
===================================== */

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);

  gradient.addColorStop(0, "#090713");
  gradient.addColorStop(0.6, "#1b080d");
  gradient.addColorStop(1, "#080505");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Red moon
  ctx.fillStyle = "#a52c36";
  ctx.shadowColor = "#a00022";
  ctx.shadowBlur = 35;

  ctx.beginPath();
  ctx.arc(760 - cameraX * 0.08, 105, 45, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;

  // Distant buildings
  for (let i = 0; i < 12; i++) {
    const x = i * 140 - (cameraX * 0.25 % 140);

    ctx.fillStyle = "#100b13";
    ctx.fillRect(x, 250 + (i % 3) * 30, 75, 220);

    ctx.fillStyle = "#6d171c";

    for (let j = 0; j < 3; j++) {
      ctx.fillRect(x + 15 + j * 20, 280, 7, 12);
    }
  }

  // Ground fog
  const fog = ctx.createLinearGradient(0, 390, 0, 465);

  fog.addColorStop(0, "transparent");
  fog.addColorStop(1, "#4b101044");

  ctx.fillStyle = fog;
  ctx.fillRect(0, 390, W, 75);
}

/* =====================================
   DRAW WORLD
===================================== */

function drawWorld() {
  drawBackground();

  ctx.save();
  ctx.translate(-cameraX, 0);

  platforms.forEach(p => {
    ctx.fillStyle =
      p.type === "ground" ? "#211414" : "#594044";

    ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.fillStyle = "#a12b31";
    ctx.fillRect(p.x, p.y, p.w, 4);
  });

  traps.forEach(t => {
    if (!t.active) return;

    if (t.type === "spike") {
      ctx.fillStyle = "#d6c2c2";

      ctx.beginPath();
      ctx.moveTo(t.x, t.y + t.h);
      ctx.lineTo(t.x + t.w / 2, t.y);
      ctx.lineTo(t.x + t.w, t.y + t.h);
      ctx.closePath();
      ctx.fill();
    }

    if (t.type === "block") {
      ctx.fillStyle = "#6c161b";
      ctx.fillRect(t.x, t.y, t.w, t.h);

      ctx.strokeStyle = "#f04444";
      ctx.strokeRect(t.x, t.y, t.w, t.h);
    }

    if (t.type === "fake") {
      ctx.fillStyle = "#5e2222";
      ctx.fillRect(t.x, t.y, t.w, t.h);
    }

    if (t.type === "moving" || t.type === "boss") {
      ctx.fillStyle =
        t.type === "boss" ? "#bd101b" : "#7c171c";

      ctx.fillRect(t.x, t.y, t.w, t.h);

      ctx.fillStyle = "#fff";
      ctx.fillRect(t.x + 15, t.y + 15, 8, 8);
      ctx.fillRect(t.x + 40, t.y + 15, 8, 8);
    }
  });

  // Exit door
  ctx.fillStyle = "#3d0b0b";
  ctx.fillRect(exitDoor.x, exitDoor.y, exitDoor.w, exitDoor.h);

  ctx.strokeStyle = "#ff3333";
  ctx.lineWidth = 3;
  ctx.strokeRect(exitDoor.x, exitDoor.y, exitDoor.w, exitDoor.h);

  ctx.fillStyle = "#ffbbbb";
  ctx.font = "bold 15px Arial";
  ctx.fillText("EXIT", exitDoor.x + 7, exitDoor.y + 55);

  drawPlayer();

  ctx.restore();
}

/* =====================================
   DRAW PLAYER
===================================== */

function drawPlayer() {
  if (!player) return;

  ctx.fillStyle = "#dedede";
  ctx.fillRect(player.x, player.y, player.w, player.h);

  ctx.fillStyle = "#8c151b";
  ctx.fillRect(player.x + 4, player.y + 5, player.w - 8, 13);

  ctx.fillStyle = "#111";
  ctx.fillRect(player.x + 7, player.y + 10, 6, 5);
  ctx.fillRect(player.x + 22, player.y + 10, 6, 5);

  ctx.fillStyle = "#090909";
  ctx.fillRect(player.x + 3, player.y + player.h - 5, 12, 5);
  ctx.fillRect(player.x + 20, player.y + player.h - 5, 12, 5);
}

/* =====================================
   PHYSICS
===================================== */

function updateGame() {
  if (!player || !player.alive) return;

  const gravity = 0.55;

  player.vx = 0;

  if (keys.left) player.vx = -player.speed;
  if (keys.right) player.vx = player.speed;

  if (jumpPressed && player.grounded) {
    player.vy = -player.jumpPower;
    player.grounded = false;
  }

  jumpPressed = false;

  player.x += player.vx;

  player.x = Math.max(
    0,
    Math.min(worldWidth - player.w, player.x)
  );

  player.vy += gravity;
  player.y += player.vy;

  player.grounded = false;

  platforms.forEach(p => {
    const hitX =
      player.x + player.w > p.x &&
      player.x < p.x + p.w;

    const hitY =
      player.y + player.h >= p.y &&
      player.y + player.h <= p.y + 20;

    if (hitX && hitY && player.vy >= 0) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  });

  traps.forEach(t => {
    if (t.type === "moving" && t.active) {
      t.x += t.direction * 2;

      if (Math.abs(t.x - t.startX) > 80) {
        t.direction *= -1;
      }
    }

    if (!t.active) return;

    const hit =
      player.x + player.w > t.x &&
      player.x < t.x + t.w &&
      player.y + player.h > t.y &&
      player.y < t.y + t.h;

    if (hit) {
      if (t.type === "fake") {
        t.active = false;
        player.y += 15;
      } else {
        die();
      }
    }
  });

  if (player.y > H + 100) {
    die();
    return;
  }

  const exitHit =
    player.x + player.w > exitDoor.x &&
    player.x < exitDoor.x + exitDoor.w &&
    player.y + player.h > exitDoor.y &&
    player.y < exitDoor.y + exitDoor.h;

  if (exitHit) {
    winLevel();
    return;
  }

  cameraX = Math.max(
    0,
    Math.min(worldWidth - W, player.x - W * 0.35)
  );
}

/* =====================================
   GAME LOOP
===================================== */

function gameLoop() {
  if (!gameRunning) return;

  updateGame();

  if (!gameRunning) return;

  drawWorld();

  animationId = requestAnimationFrame(gameLoop);
}

/* =====================================
   DEATH
===================================== */

function die() {
  if (!gameRunning || !player || !player.alive) return;

  player.alive = false;
  gameRunning = false;

  deaths++;

  if (deathCount) {
    deathCount.textContent = "DEATHS: " + deaths;
  }

  messageTitle.textContent = "YOU DIED!";
  messageText.textContent = "THE HORROR IS NOT OVER...";

  retryBtn.classList.remove("hidden");
  nextBtn.classList.add("hidden");

  gameMessage.classList.remove("hidden");

  stopMusic();
}

/* =====================================
   WIN
===================================== */

function winLevel() {
  if (!gameRunning) return;

  gameRunning = false;

  if (currentLevel < TOTAL_LEVELS) {
    unlockedLevel = Math.max(
      unlockedLevel,
      currentLevel + 1
    );
  }

  saveProgress();

  messageTitle.textContent =
    currentLevel % 50 === 0
      ? "BOSS DEFEATED!"
      : "LEVEL COMPLETED!";

  messageText.textContent =
    currentLevel === TOTAL_LEVELS
      ? "YOU CONQUERED THE FINAL NIGHTMARE!"
      : "YOU SURVIVED LEVEL " + currentLevel;

  retryBtn.classList.add("hidden");

  if (currentLevel < TOTAL_LEVELS) {
    nextBtn.classList.remove("hidden");
  } else {
    nextBtn.classList.add("hidden");
  }

  gameMessage.classList.remove("hidden");

  stopMusic();
}

/* =====================================
   MESSAGE BUTTONS
===================================== */

if (retryBtn) {
  retryBtn.addEventListener("click", () => {
    startGame(currentLevel);
  });
}

if (nextBtn) {
  nextBtn.addEventListener("click", () => {
    if (currentLevel < TOTAL_LEVELS) {
      startGame(currentLevel + 1);
    }
  });
}

if (messageMenuBtn) {
  messageMenuBtn.addEventListener("click", () => {
    const page = Math.ceil(
      currentLevel / LEVELS_PER_PAGE
    );

    openWorldMap(page);
  });
}

if (homeBtn) {
  homeBtn.addEventListener("click", () => {
    if (animationId) {
      cancelAnimationFrame(animationId);
    }

    openWorldMap(
      Math.ceil(currentLevel / LEVELS_PER_PAGE)
    );
  });
}

/* =====================================
   MOBILE CONTROLS
===================================== */

function holdButton(button, key) {
  if (!button) return;

  button.addEventListener("pointerdown", e => {
    e.preventDefault();

    keys[key] = true;
    button.classList.add("pressed");
  });

  const release = e => {
    e.preventDefault();

    keys[key] = false;
    button.classList.remove("pressed");
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

holdButton(leftBtn, "left");
holdButton(rightBtn, "right");

if (jumpBtn) {
  jumpBtn.addEventListener("pointerdown", e => {
    e.preventDefault();

    jumpPressed = true;
    jumpBtn.classList.add("pressed");
  });

  const releaseJump = () => {
    jumpBtn.classList.remove("pressed");
  };

  jumpBtn.addEventListener("pointerup", releaseJump);
  jumpBtn.addEventListener("pointercancel", releaseJump);
  jumpBtn.addEventListener("pointerleave", releaseJump);
}

/* =====================================
   KEYBOARD CONTROLS
===================================== */

document.addEventListener("keydown", e => {
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(e.key)
  ) {
    e.preventDefault();
  }

  if (e.key === "ArrowLeft" || e.key === "a") {
    keys.left = true;
  }

  if (e.key === "ArrowRight" || e.key === "d") {
    keys.right = true;
  }

  if (
    e.key === "ArrowUp" ||
    e.key === " " ||
    e.key === "w"
  ) {
    jumpPressed = true;
  }
});

document.addEventListener("keyup", e => {
  if (e.key === "ArrowLeft" || e.key === "a") {
    keys.left = false;
  }

  if (e.key === "ArrowRight" || e.key === "d") {
    keys.right = false;
  }
});

/* =====================================
   MUSIC
===================================== */

let audioContext = null;
let musicTimer = null;
let musicEnabled = true;
let musicStep = 0;

function playTone(frequency, duration, volume) {
  if (!musicEnabled) return;

  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext ||
        window.webkitAudioContext
      )();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(
      volume,
      audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(
      audioContext.currentTime + duration
    );
  } catch (error) {
    console.log("Audio unavailable");
  }
}

function startMusic() {
  stopMusic();

  if (!musicEnabled) return;

  const notes = [
    110, 130, 98, 146, 110, 87, 123, 98
  ];

  musicTimer = setInterval(() => {
    if (!gameRunning) return;

    playTone(
      notes[musicStep % notes.length],
      0.35,
      0.035
    );

    musicStep++;
  }, 450);

  updateMusicButton();
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  updateMusicButton();
}

function updateMusicButton() {
  if (!musicBtn) return;

  musicBtn.textContent = musicEnabled
    ? "♫ MUSIC ON"
    : "♫ MUSIC OFF";
}

if (musicBtn) {
  musicBtn.addEventListener("click", () => {
    musicEnabled = !musicEnabled;

    if (musicEnabled && gameRunning) {
      startMusic();
    } else {
      stopMusic();
    }

    updateMusicButton();
  });
}

/* =====================================
   INITIALIZE
===================================== */

renderWorldMap();
updateMusicButton();
showMainMenu();

console.log("MAY RE BAP loaded successfully.");
console.log("Total levels:", TOTAL_LEVELS);
