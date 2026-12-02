
// =====================================
// MAY RE BAP - GAME ENGINE
// =====================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("mainMenu");
const levelMenu = document.getElementById("levelMenu");
const gameScreen = document.getElementById("gameScreen");
const levelGrid = document.getElementById("levelGrid");

const levelNumber = document.getElementById("levelNumber");
const deathCount = document.getElementById("deathCount");
const gameMessage = document.getElementById("gameMessage");
const messageTitle = document.getElementById("messageTitle");
const messageText = document.getElementById("messageText");

const WIDTH = 900;
const HEIGHT = 500;

let currentLevel = 1;
let deaths = 0;
let unlockedLevel = Number(localStorage.getItem("mrbUnlocked") || 1);

let player;
let currentData;
let traps = [];
let platforms = [];

let cameraTime = 0;
let gameState = "menu";

const input = {
  left: false,
  right: false,
  jump: false
};

const GRAVITY = 0.65;
const SPEED = 4.5;
const JUMP_POWER = -13;

// =====================================
// MENU SYSTEM
// =====================================

function showScreen(screen) {
  mainMenu.classList.add("hidden");
  levelMenu.classList.add("hidden");
  gameScreen.classList.add("hidden");

  screen.classList.remove("hidden");
}

function openLevels() {
  showScreen(levelMenu);
  gameState = "levels";
  createLevelButtons();
}

function createLevelButtons() {
  levelGrid.innerHTML = "";

  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    const btn = document.createElement("button");

    btn.className = "level-button";
    btn.textContent = i;

    if (i <= unlockedLevel) {
      btn.classList.add("unlocked");
      btn.disabled = false;

      btn.onclick = () => startGame(i);
    } else {
      btn.disabled = true;
    }

    levelGrid.appendChild(btn);
  }
}

document.getElementById("playBtn").onclick = () => {
  startGame(unlockedLevel);
};

document.getElementById("levelBtn").onclick = openLevels;

document.getElementById("backBtn").onclick = () => {
  gameState = "menu";
  showScreen(mainMenu);
};

document.getElementById("homeBtn").onclick = () => {
  gameState = "menu";
  showScreen(mainMenu);
};

document.getElementById("retryBtn").onclick = () => {
  startGame(currentLevel);
};

document.getElementById("nextBtn").onclick = () => {
  if (currentLevel < TOTAL_LEVELS) {
    startGame(currentLevel + 1);
  } else {
    gameState = "menu";
    showScreen(mainMenu);
  }
};

// =====================================
// PLAYER
// =====================================

function createPlayer() {
  return {
    x: currentData.playerStart.x,
    y: currentData.playerStart.y,
    w: 30,
    h: 40,
    vx: 0,
    vy: 0,
    grounded: false
  };
}

// =====================================
// START GAME
// =====================================

function startGame(level) {
  currentLevel = level;

  currentData = levels[level - 1];

  player = createPlayer();

  traps = currentData.traps.map(t => ({
    ...t,
    active: t.type === "hiddenSpike" ? false : true
  }));

  platforms = currentData.platforms.map(p => ({ ...p }));

  deaths = 0;
  cameraTime = 0;
  gameState = "playing";

  levelNumber.textContent = "LEVEL " + level;
  deathCount.textContent = "DEATHS: 0";

  gameMessage.classList.add("hidden");
  document.getElementById("nextBtn").classList.add("hidden");

  showScreen(gameScreen);
}

// =====================================
// INPUT CONTROLS
// =====================================

function bindButton(id, action) {
  const button = document.getElementById(id);

  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    input[action] = true;

    if (action === "jump") {
      jump();
    }

    button.setPointerCapture(e.pointerId);
  });

  const release = () => {
    input[action] = false;
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

bindButton("leftBtn", "left");
bindButton("rightBtn", "right");
bindButton("jumpBtn", "jump");

document.addEventListener("keydown", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    input.left = true;
    e.preventDefault();
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    input.right = true;
    e.preventDefault();
  }

  if (e.code === "Space" || e.code === "ArrowUp") {
    if (!input.jump) jump();
    input.jump = true;
    e.preventDefault();
  }
});

document.addEventListener("keyup", e => {
  if (["ArrowLeft", "KeyA"].includes(e.code)) {
    input.left = false;
  }

  if (["ArrowRight", "KeyD"].includes(e.code)) {
    input.right = false;
  }

  if (["Space", "ArrowUp"].includes(e.code)) {
    input.jump = false;
  }
});

function jump() {
  if (gameState === "playing" && player.grounded) {
    player.vy = JUMP_POWER;
    player.grounded = false;
  }
}

// =====================================
// COLLISION
// =====================================

function overlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.w > b.x &&
    a.y < b.y + b.height &&
    a.y + a.h > b.y
  );
}

// =====================================
// UPDATE GAME
// =====================================

function update() {
  if (gameState !== "playing") return;

  cameraTime++;

  player.vx = 0;

  if (input.left) player.vx = -SPEED;
  if (input.right) player.vx = SPEED;

  // Horizontal movement
  player.x += player.vx;
  player.x = Math.max(0, Math.min(WIDTH - player.w, player.x));

  // Gravity
  const previousBottom = player.y + player.h;

  player.vy += GRAVITY;
  player.y += player.vy;

  player.grounded = false;

  // Ground collision
  if (
    player.y + player.h >= currentData.ground &&
    previousBottom <= currentData.ground + 5
  ) {
    player.y = currentData.ground - player.h;
    player.vy = 0;
    player.grounded = true;
  }

  // Platform collision
  platforms.forEach(p => {
    if (
      player.x + player.w > p.x &&
      player.x < p.x + p.width &&
      previousBottom <= p.y + 8 &&
      player.y + player.h >= p.y &&
      player.vy >= 0
    ) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  });

  // Hidden troll traps
  traps.forEach(t => {
    if (
      t.type === "hiddenSpike" &&
      Math.abs(player.x - t.x) < 100
    ) {
      t.active = true;
    }

    if (t.active && overlap(player, {
      x: t.x,
      y: t.y,
      width: t.width,
      height: t.height
    })) {
      die();
    }
  });

  // Fall detection
  if (player.y > HEIGHT + 50) {
    die();
  }

  // Exit collision
  if (overlap(player, {
    x: currentData.exit.x,
    y: currentData.exit.y,
    width: currentData.exit.width,
    height: currentData.exit.height
  })) {
    win();
  }
}

// =====================================
// DRAW GAME
// =====================================

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // Background
  ctx.fillStyle = "#171717";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Background decoration
  ctx.fillStyle = "#222";

  for (let i = 0; i < 15; i++) {
    ctx.fillRect(i * 80, 60 + (i % 3) * 35, 3, 3);
  }

  // Ground
  ctx.fillStyle = "#666";
  ctx.fillRect(
    0,
    currentData.ground,
    WIDTH,
    HEIGHT - currentData.ground
  );

  ctx.fillStyle = "#999";
  ctx.fillRect(0, currentData.ground, WIDTH, 5);

  // Platforms
  platforms.forEach(p => {
    ctx.fillStyle = "#888";
    ctx.fillRect(p.x, p.y, p.width, p.height);

    ctx.fillStyle = "#bbb";
    ctx.fillRect(p.x, p.y, p.width, 4);
  });

  // Traps
  traps.forEach(t => {
    if (!t.active) return;

    ctx.fillStyle = "#ff2929";

    ctx.beginPath();
    ctx.moveTo(t.x, t.y + t.height);
    ctx.lineTo(t.x + t.width / 2, t.y);
    ctx.lineTo(t.x + t.width, t.y + t.height);
    ctx.closePath();
    ctx.fill();
  });

  // Exit door
  const door = currentData.exit;

  ctx.fillStyle = "#16a34a";
  ctx.fillRect(door.x, door.y, door.width, door.height);

  ctx.fillStyle = "#a7f3d0";
  ctx.fillRect(door.x + 6, door.y + 7, door.width - 12, 15);

  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(door.x + 34, door.y + 43, 3, 0, Math.PI * 2);
  ctx.fill();

  // Player
  if (player) {
    ctx.fillStyle = "#00d9ff";
    ctx.fillRect(player.x, player.y, player.w, player.h);

    // Eyes
    ctx.fillStyle = "#111";
    ctx.fillRect(player.x + 18, player.y + 8, 5, 5);
  }

  // Level label
  ctx.fillStyle = "white";
  ctx.font = "bold 18px Arial";
  ctx.fillText("MAY RE BAP", 20, 35);
}

// =====================================
// GAME OVER
// =====================================

function die() {
  if (gameState !== "playing") return;

  gameState = "dead";
  deaths++;

  deathCount.textContent = "DEATHS: " + deaths;

  messageTitle.textContent = "MAY RE BAP!";
  messageText.textContent = "TRAPPED! TRY AGAIN.";

  document.getElementById("nextBtn").classList.add("hidden");

  gameMessage.classList.remove("hidden");
}

// =====================================
// LEVEL COMPLETE
// =====================================

function win() {
  if (gameState !== "playing") return;

  gameState = "won";

  if (currentLevel < TOTAL_LEVELS) {
    unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);
    localStorage.setItem("mrbUnlocked", unlockedLevel);
  }

  messageTitle.textContent = "LEVEL COMPLETE!";
  messageText.textContent = "YOU SURVIVED!";

  document.getElementById("nextBtn").classList.remove("hidden");

  if (currentLevel === TOTAL_LEVELS) {
    messageText.textContent = "YOU BEAT ALL 50 LEVELS!";
    document.getElementById("nextBtn").textContent = "MAIN MENU";
  } else {
    document.getElementById("nextBtn").textContent = "NEXT LEVEL";
  }

  gameMessage.classList.remove("hidden");
}

// =====================================
// MAIN LOOP
// =====================================

function gameLoop() {
  if (currentData && player) {
    update();
    draw();
  }

  requestAnimationFrame(gameLoop);
}

gameLoop();

// Initial menu
showScreen(mainMenu);
