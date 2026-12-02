
const $ = id => document.getElementById(id);

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 960;
const H = 540;
const TOTAL_LEVELS = 250;
const LEVELS_PER_PAGE = 50;
const TOTAL_PAGES = 5;

const screens = [
  $("mainMenu"),
  $("modeMenu"),
  $("levelMenu"),
  $("gameScreen")
];

let state = "menu";
let currentLevel = 1;
let currentPage = 1;
let unlockedLevel = 1;
let deaths = 0;
let frame = 0;

let player = null;
let currentData = null;
let traps = [];
let platforms = [];
let checkpoint = null;
let checkpointActive = false;
let boss = null;
let floorGap = null;
let movingWall = null;
let teleportCooldown = 0;
let fakeDoorUsed = false;
let skinIndex = 0;

const skins = [
  "#20c9e8",
  "#ff4242",
  "#f5c542",
  "#a56bff",
  "#55df82"
];

const CONFIG = {
  speed: 4.5,
  jump: -13.2,
  gravity: .62
};

const input = {
  left: false,
  right: false,
  jump: false
};

/* MUSIC */

let audioContext = null;
let masterVolume = null;
let musicTimer = null;
let musicEnabled = true;
let musicStep = 0;

function setupAudio() {
  if (audioContext) return;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  audioContext = new AudioCtx();
  masterVolume = audioContext.createGain();
  masterVolume.gain.value = musicEnabled ? .22 : 0;
  masterVolume.connect(audioContext.destination);
}

function tone(freq, duration, type, volume, when) {
  if (!audioContext || !masterVolume) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);

  gain.gain.setValueAtTime(volume, when);
  gain.gain.exponentialRampToValueAtTime(.001, when + duration);

  osc.connect(gain);
  gain.connect(masterVolume);

  osc.start(when);
  osc.stop(when + duration);
}

function musicBeat() {
  if (!audioContext || !musicEnabled) return;

  const now = audioContext.currentTime;
  const notes = [
    110, 0, 164.81, 0,
    146.83, 0, 196, 0,
    110, 0, 164.81, 0,
    130.81, 0, 174.61, 0
  ];

  const note = notes[musicStep % 16];

  if (musicStep % 4 === 0) {
    tone(65, .18, "sine", .5, now);
  }

  if (note) {
    tone(note, .22, "triangle", .10, now);
    tone(note / 2, .3, "sawtooth", .04, now);
  }

  musicStep++;
}

function startMusic() {
  if (!musicEnabled) return;

  setupAudio();
  if (!audioContext) return;

  audioContext.resume();

  if (musicTimer) return;

  musicStep = 0;
  musicBeat();
  musicTimer = setInterval(musicBeat, 250);
}

function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  setupAudio();

  if (masterVolume) {
    masterVolume.gain.setTargetAtTime(
      musicEnabled ? .22 : 0,
      audioContext.currentTime,
      .08
    );
  }

  $("musicBtn").textContent =
    musicEnabled ? "♫ MUSIC ON" : "♫ MUSIC OFF";

  if (musicEnabled && state === "playing") {
    startMusic();
  } else if (!musicEnabled) {
    stopMusic();
  }
}

$("musicBtn").onclick = toggleMusic;
$("musicBtn").textContent = "♫ MUSIC ON";

/* SCREEN SYSTEM */

function showScreen(screen) {
  screens.forEach(s => s.classList.add("hidden"));
  screen.classList.remove("hidden");
}

function getProgress() {
  return Math.max(
    1,
    Math.min(
      TOTAL_LEVELS,
      Number(localStorage.getItem("mrb_unlocked") || 1)
    )
  );
}

function saveProgress(level) {
  unlockedLevel = Math.max(getProgress(), level);

  localStorage.setItem(
    "mrb_unlocked",
    String(Math.min(TOTAL_LEVELS, unlockedLevel))
  );
}

/* WORLD MAP */

const pageNames = [
  "THE FORBIDDEN LAND",
  "THE HAUNTED FOREST",
  "THE DARK CASTLE",
  "THE BLOOD VALLEY",
  "THE FINAL NIGHTMARE"
];

const worldNames = [
  "THE HAUNTED WORLD",
  "THE CURSED FOREST",
  "THE DARK KINGDOM",
  "THE BLOOD WORLD",
  "THE FINAL WORLD"
];

const mapPoints = [
  [11, 38],
  [19, 24],
  [27, 43],
  [34, 31],
  [42, 34],
  [49, 54],
  [58, 68],
  [66, 55],
  [74, 47],
  [82, 33],
  [91, 27]
];

function getMapPosition(index) {
  const segmentCount = mapPoints.length - 1;
  const progress = index / 49;
  const scaled = progress * segmentCount;

  const segment = Math.min(
    segmentCount - 1,
    Math.floor(scaled)
  );

  const t = scaled - segment;

  const a = mapPoints[segment];
  const b = mapPoints[segment + 1];

  return {
    x: a[0] + (b[0] - a[0]) * t,
    y: a[1] + (b[1] - a[1]) * t
  };
}

function openWorldMap(page = 1) {
  currentPage = Math.max(1, Math.min(TOTAL_PAGES, page));
  unlockedLevel = getProgress();

  const firstLevel = (currentPage - 1) * 50 + 1;
  const lastLevel = currentPage * 50;

  $("worldName").textContent = worldNames[currentPage - 1];
  $("pageTitle").textContent = pageNames[currentPage - 1];
  $("pageText").textContent = `PAGE ${currentPage} / 5`;
  $("currentPageLabel").textContent = `PAGE ${currentPage}`;

  $("progressText").textContent =
    `${unlockedLevel} / ${TOTAL_LEVELS} UNLOCKED`;

  const grid = $("levelGrid");
  grid.innerHTML = "";

  for (let i = 0; i < 50; i++) {
    const level = firstLevel + i;
    const pos = getMapPosition(i);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "world-door";

    const isUnlocked = level <= unlockedLevel;
    const isBoss = level % 50 === 0;
    const isHard = level % 10 === 0 && !isBoss;

    button.textContent = isBoss ? "👹" : "🚪";

    button.style.left = pos.x + "%";
    button.style.top = pos.y + "%";

    button.title = isBoss
      ? `LEVEL ${level} - BOSS`
      : isHard
        ? `LEVEL ${level} - HARD CHALLENGE`
        : `LEVEL ${level}`;

    if (isUnlocked) {
      button.classList.add("unlocked");
    } else {
      button.classList.add("locked");
    }

    if (level === unlockedLevel) {
      button.classList.add("current");
    }

    if (isHard) {
      button.classList.add("hard-door");
    }

    if (isBoss) {
      button.classList.add("boss-door");
    }

    const number = document.createElement("span");
    number.className = "door-number";
    number.textContent = level;

    button.appendChild(number);

    if (!isUnlocked) {
      button.disabled = true;
    } else {
      button.onclick = () => {
        startGame(level);
      };
    }

    grid.appendChild(button);
  }

  $("pagePrevBtn").disabled = currentPage === 1;
  $("pageNextBtn").disabled =
    currentPage === TOTAL_PAGES ||
    unlockedLevel < lastLevel;

  state = "map";
  showScreen($("modeMenu"));
}

$("playBtn").onclick = () => {
  openWorldMap(1);
};

$("pagePrevBtn").onclick = () => {
  if (currentPage > 1) {
    openWorldMap(currentPage - 1);
  }
};

$("pageNextBtn").onclick = () => {
  const pageEnd = currentPage * LEVELS_PER_PAGE;

  if (
    currentPage < TOTAL_PAGES &&
    unlockedLevel >= pageEnd
  ) {
    openWorldMap(currentPage + 1);
  }
};

$("modeBackBtn").onclick = () => {
  state = "menu";
  showScreen($("mainMenu"));
};

/* OLD LEVEL SELECT BUTTONS REMOVED */

if ($("levelBtn")) {
  $("levelBtn").style.display = "none";
}

/* LEVEL GENERATOR */

function createLevel(n) {
  const ground = 470;
  const levelOnPage = ((n - 1) % 50) + 1;

  const traps = [];
  const platforms = [];

  const isBoss = n % 50 === 0;
  const isHard = n % 10 === 0 && !isBoss;

  const difficulty = Math.min(
    5,
    1 + Math.floor((n - 1) / 50)
  );

  const count = Math.min(
    7,
    1 + Math.floor(n / 12) + difficulty
  );

  for (let i = 0; i < count; i++) {
    const x = 170 + i * 105 + ((n * 37 + i * 19) % 40);

    traps.push({
      type: i % 4 === 0 ? "movingSpike" : "spike",
      x,
      y: ground - 28,
      width: 42,
      height: 28,
      active: true,
      originX: x,
      range: 35 + difficulty * 5,
      speed: 1 + difficulty * .2
    });
  }

  for (let i = 0; i < 2; i++) {
    const x = 250 + i * 300 + (n * 13 % 60);

    platforms.push({
      x,
      y: 390 - i * 35,
      width: 100,
      height: 16
    });
  }

  if (n % 3 === 0 || difficulty >= 2) {
    traps.push({
      type: "fallingBlock",
      x: 520,
      y: 80,
      width: 48,
      height: 48,
      active: true,
      triggerX: 400,
      originX: 520,
      originY: 80
    });
  }

  if (n % 4 === 0) {
    traps.push({
      type: "ceilingSpike",
      x: 600,
      y: 55,
      width: 55,
      height: 35,
      active: true,
      originX: 600,
      originY: 55
    });
  }

  const features = {
    floorGap: n % 5 === 0
      ? { x: 390, width: 100, active: false }
      : null,

    fakeDoor: n % 4 === 0,

    checkpoint: n % 3 === 0
      ? { x: 460, y: ground - 42 }
      : null,

    movingWall: n % 6 === 0
      ? { x: 680, y: 250, width: 35, height: 220 }
      : null,

    teleport: n % 7 === 0
      ? {
          x: 360,
          y: ground - 40,
          width: 35,
          height: 40,
          toX: 720
        }
      : null,

    boss: isBoss,
    hardChallenge: isHard
  };

  if (isHard) {
    traps.push({
      type: "spike",
      x: 810,
      y: ground - 28,
      width: 42,
      height: 28,
      active: true,
      originX: 810,
      originY: ground - 28
    });
  }

  if (isBoss) {
    traps.push({
      type: "movingSpike",
      x: 420,
      y: ground - 28,
      width: 48,
      height: 28,
      active: true,
      originX: 420,
      range: 100,
      speed: 2.2
    });
  }

  return {
    id: n,

    theme: isBoss
      ? "BOSS BATTLE"
      : isHard
        ? "HARD CHALLENGE"
        : "TRAP CHALLENGE",

    ground,

    playerStart: {
      x: 45,
      y: ground - 42
    },

    exit: {
      x: 890,
      y: ground - 92,
      width: 38,
      height: 92
    },

    traps,
    platforms,
    ...features
  };
}

/* GAME START */

function startGame(n) {
  if (n < 1 || n > TOTAL_LEVELS) return;
  if (n > getProgress()) return;

  currentLevel = n;
  currentData = createLevel(n);

  deaths = 0;
  frame = 0;

  checkpointActive = false;
  checkpoint = { ...currentData.playerStart };

  fakeDoorUsed = false;
  teleportCooldown = 0;

  floorGap = currentData.floorGap
    ? { ...currentData.floorGap }
    : null;

  movingWall = currentData.movingWall
    ? {
        ...currentData.movingWall,
        originX: currentData.movingWall.x
      }
    : null;

  player = {
    x: currentData.playerStart.x,
    y: currentData.playerStart.y - 70,
    w: 28,
    h: 40,
    vx: 0,
    vy: 0,
    grounded: false
  };

  traps = currentData.traps.map(t => ({
    ...t,
    active: t.active !== false,
    originX: t.x,
    originY: t.y
  }));

  platforms = currentData.platforms.map(p => ({ ...p }));

  boss = currentData.boss
    ? {
        x: 690,
        y: currentData.ground - 75,
        w: 65,
        h: 75,
        hp: 3,
        dir: -1
      }
    : null;

  $("levelNumber").textContent =
    currentData.theme === "BOSS BATTLE"
      ? `BOSS · LEVEL ${n}`
      : currentData.theme === "HARD CHALLENGE"
        ? `HARD · LEVEL ${n}`
        : `LEVEL ${n}`;

  $("deathCount").textContent = "DEATHS: 0";

  $("gameMessage").classList.add("hidden");
  $("nextBtn").classList.add("hidden");
  $("nextBtn").textContent = "NEXT LEVEL";

  $("introLevel").textContent =
    currentData.theme === "BOSS BATTLE"
      ? "BOSS LEVEL " + n
      : "LEVEL " + n;

  $("introMode").textContent = currentData.theme;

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

  if (musicEnabled) startMusic();

  setTimeout(() => {
    if (state === "intro") {
      intro.classList.add("hidden");
      state = "playing";
    }
  }, 1800);
}

/* BUTTONS */

function goHome() {
  input.left = false;
  input.right = false;
  input.jump = false;

  stopMusic();

  state = "menu";
  showScreen($("mainMenu"));
}

$("homeBtn").onclick = () => {
  openWorldMap(
    Math.ceil(currentLevel / LEVELS_PER_PAGE)
  );
  stopMusic();
};

$("messageMenuBtn").onclick = () => {
  openWorldMap(
    Math.ceil(currentLevel / LEVELS_PER_PAGE)
  );
  stopMusic();
};

$("retryBtn").onclick = () => {
  startGame(currentLevel);
};

$("nextBtn").onclick = () => {
  if (currentLevel < TOTAL_LEVELS) {
    startGame(currentLevel + 1);
  } else {
    openWorldMap(5);
  }
};

/* CONTROLS */

function bind(id, key) {
  const button = $(id);

  const down = e => {
    e.preventDefault();

    input[key] = true;
    button.classList.add("pressed");

    if (key === "jump") jump();
  };

  const up = e => {
    if (e) e.preventDefault();

    input[key] = false;
    button.classList.remove("pressed");
  };

  button.addEventListener("pointerdown", down);

  [
    "pointerup",
    "pointercancel",
    "lostpointercapture"
  ].forEach(t => {
    button.addEventListener(t, up);
  });
}

bind("leftBtn", "left");
bind("rightBtn", "right");
bind("jumpBtn", "jump");

function jump() {
  if (
    state === "playing" &&
    player &&
    player.grounded
  ) {
    player.vy = CONFIG.jump;
    player.grounded = false;
  }
}

document.addEventListener("keydown", e => {
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)
  ) {
    e.preventDefault();
  }

  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    input.left = true;
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    input.right = true;
  }

  if (
    ["Space", "ArrowUp", "KeyW"].includes(e.code) &&
    !e.repeat
  ) {
    jump();
  }
});

document.addEventListener("keyup", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    input.left = false;
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    input.right = false;
  }
});

/* COLLISION */

function hit(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.w > b.x &&
    a.y < b.y + b.height &&
    a.y + a.h > b.y
  );
}

/* DEATH AND CHECKPOINT */

function die() {
  if (state !== "playing") return;

  deaths++;

  $("deathCount").textContent = "DEATHS: " + deaths;

  input.left = false;
  input.right = false;

  if (checkpointActive && checkpoint) {
    player.x = checkpoint.x;
    player.y = checkpoint.y;
    player.vx = 0;
    player.vy = 0;

    state = "respawning";

    setTimeout(() => {
      if (state === "respawning") {
        state = "playing";
      }
    }, 500);

    return;
  }

  state = "dead";

  $("messageTitle").textContent = "OH NO!";
  $("messageText").textContent = "THAT TRAP GOT YOU!";

  $("nextBtn").classList.add("hidden");
  $("gameMessage").classList.remove("hidden");
}

/* WIN */

function win() {
  if (state !== "playing") return;

  state = "won";

  input.left = false;
  input.right = false;

  if (currentLevel < TOTAL_LEVELS) {
    saveProgress(currentLevel + 1);
  } else {
    saveProgress(TOTAL_LEVELS);
  }

  $("messageTitle").textContent =
    currentData.boss
      ? "BOSS DEFEATED!"
      : "LEVEL COMPLETE!";

  $("messageText").textContent =
    currentLevel === TOTAL_LEVELS
      ? "YOU COMPLETED ALL 250 LEVELS!"
      : currentData.hardChallenge
        ? "HARD CHALLENGE CLEARED!"
        : "YOU SURVIVED THIS ONE!";

  $("nextBtn").classList.remove("hidden");

  $("nextBtn").textContent =
    currentLevel === TOTAL_LEVELS
      ? "FINISH"
      : "NEXT LEVEL";

  $("gameMessage").classList.remove("hidden");
}

/* UPDATE */

function update() {
  if (state !== "playing") return;

  frame++;

  player.vx =
    (input.right ? CONFIG.speed : 0) -
    (input.left ? CONFIG.speed : 0);

  player.x = Math.max(
    0,
    Math.min(W - player.w, player.x + player.vx)
  );

  const oldBottom = player.y + player.h;

  player.vy = Math.min(
    16,
    player.vy + CONFIG.gravity
  );

  player.y += player.vy;
  player.grounded = false;

  const ground = currentData.ground;

  const inGap =
    floorGap &&
    player.x + player.w > floorGap.x &&
    player.x < floorGap.x + floorGap.width &&
    floorGap.active;

  if (
    !inGap &&
    player.vy >= 0 &&
    oldBottom <= ground &&
    player.y + player.h >= ground
  ) {
    player.y = ground - player.h;
    player.vy = 0;
    player.grounded = true;
  }

  platforms.forEach(p => {
    if (
      player.vy >= 0 &&
      oldBottom <= p.y + 8 &&
      player.x + player.w > p.x &&
      player.x < p.x + p.width &&
      player.y + player.h >= p.y
    ) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  });

  /* TRAPS */

  traps.forEach(t => {
    if (t.type === "movingSpike") {
      t.x =
        t.originX +
        Math.sin(frame * t.speed / 35) * t.range;
    }

    if (
      t.type === "fallingBlock" &&
      player.x > t.triggerX
    ) {
      t.y = Math.min(
        currentData.ground - t.height,
        t.y + 4
      );
    }

    if (t.active && hit(player, t)) {
      die();
    }
  });

  if (state !== "playing") return;

  /* DISAPPEARING FLOOR */

  if (
    floorGap &&
    !floorGap.active &&
    player.x + player.w > floorGap.x &&
    player.x < floorGap.x + floorGap.width &&
    player.y + player.h >= currentData.ground - 3
  ) {
    floorGap.active = true;
  }

  /* FAKE DOOR */

  if (
    currentData.fakeDoor &&
    !fakeDoorUsed &&
    hit(player, currentData.exit)
  ) {
    fakeDoorUsed = true;
    currentData.exit.x = 650;
    currentData.exit.y = 300;
  }

  /* CHECKPOINT */

  if (
    currentData.checkpoint &&
    !checkpointActive &&
    player.x > currentData.checkpoint.x
  ) {
    checkpointActive = true;
    checkpoint = { ...currentData.checkpoint };
  }

  /* MOVING WALL */

  if (movingWall) {
    movingWall.x =
      movingWall.originX + Math.sin(frame / 45) * 100;

    if (
      hit(player, {
        x: movingWall.x,
        y: movingWall.y,
        width: movingWall.width,
        height: movingWall.height
      })
    ) {
      die();
    }
  }

  /* TELEPORT */

  if (
    currentData.teleport &&
    teleportCooldown <= 0 &&
    hit(player, currentData.teleport)
  ) {
    player.x = currentData.teleport.toX;
    teleportCooldown = 90;
  }

  if (teleportCooldown > 0) {
    teleportCooldown--;
  }

  /* BOSS */

  if (boss) {
    boss.x += boss.dir * 1.5;

    if (boss.x < 620 || boss.x > 820) {
      boss.dir *= -1;
    }

    if (
      hit(player, {
        x: boss.x,
        y: boss.y,
        width: boss.w,
        height: boss.h
      })
    ) {
      if (
        player.vy > 0 &&
        oldBottom <= boss.y + 18
      ) {
        boss.hp--;
        player.vy = -9;

        if (boss.hp <= 0) {
          boss = null;
        }
      } else {
        die();
      }
    }
  }

  if (player.y > H + 30) {
    die();
  }

  if (
    state === "playing" &&
    hit(player, currentData.exit)
  ) {
    win();
  }
}

/* DRAW */

function drawSpike(
  x,
  y,
  w,
  h,
  color = "#e33b42"
) {
  ctx.fillStyle = color;

  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();

  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  const grad = ctx.createLinearGradient(0, 0, 0, H);

  grad.addColorStop(0, "#17101d");
  grad.addColorStop(1, "#30202a");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  /* HORROR SKY */

  ctx.fillStyle = "#b80b2920";
  ctx.beginPath();
  ctx.arc(760, 100, 65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff18";

  for (let i = 0; i < 28; i++) {
    ctx.fillRect(
      (i * 137) % W,
      45 + (i * 71) % 300,
      3,
      3
    );
  }

  /* GROUND */

  ctx.fillStyle = "#211b24";
  ctx.fillRect(
    0,
    currentData.ground,
    W,
    H - currentData.ground
  );

  ctx.fillStyle = "#8d242d";
  ctx.fillRect(0, currentData.ground, W, 5);

  if (floorGap && floorGap.active) {
    ctx.fillStyle = "#17101d";
    ctx.fillRect(
      floorGap.x,
      currentData.ground - 3,
      floorGap.width,
      H
    );
  }

  /* PLATFORMS */

  platforms.forEach(p => {
    ctx.fillStyle = "#51434b";
    ctx.fillRect(p.x, p.y, p.width, p.height);

    ctx.fillStyle = "#a14c54";
    ctx.fillRect(p.x, p.y, p.width, 4);
  });

  /* TRAPS */

  traps.forEach(t => {
    if (!t.active) return;

    if (t.type === "fallingBlock") {
      ctx.fillStyle = "#75504d";
      ctx.fillRect(t.x, t.y, t.width, t.height);
    } else {
      drawSpike(
        t.x,
        t.y,
        t.width,
        t.height,
        t.type === "ceilingSpike"
          ? "#ff7777"
          : "#e33b42"
      );
    }
  });

  /* MOVING WALL */

  if (movingWall) {
    ctx.fillStyle = "#a32135";
    ctx.fillRect(
      movingWall.x,
      movingWall.y,
      movingWall.width,
      movingWall.height
    );
  }

  /* TELEPORT */

  if (currentData.teleport) {
    ctx.strokeStyle = "#b16cff";
    ctx.lineWidth = 5;

    ctx.strokeRect(
      currentData.teleport.x,
      currentData.teleport.y,
      currentData.teleport.width,
      currentData.teleport.height
    );
  }

  /* CHECKPOINT */

  if (currentData.checkpoint) {
    ctx.fillStyle = checkpointActive
      ? "#54e58a"
      : "#e6c34d";

    ctx.fillRect(
      currentData.checkpoint.x,
      currentData.checkpoint.y - 35,
      5,
      35
    );

    ctx.fillRect(
      currentData.checkpoint.x,
      currentData.checkpoint.y - 35,
      25,
      13
    );
  }

  /* BOSS */

  if (boss) {
    ctx.fillStyle = "#9e2038";

    ctx.fillRect(
      boss.x,
      boss.y,
      boss.w,
      boss.h
    );

    ctx.fillStyle = "#fff";

    ctx.fillRect(boss.x + 12, boss.y + 18, 9, 9);
    ctx.fillRect(boss.x + 43, boss.y + 18, 9, 9);

    ctx.font = "bold 15px Arial";
    ctx.fillText(
      "BOSS HP: " + boss.hp,
      boss.x - 5,
      boss.y - 12
    );
  }

  /* EXIT DOOR */

  const d = currentData.exit;

  ctx.fillStyle = "#258b55";
  ctx.fillRect(d.x, d.y, d.width, d.height);

  ctx.fillStyle = "#a7e6bd";
  ctx.fillRect(d.x + 6, d.y + 8, d.width - 12, 18);

  ctx.fillStyle = "#171717";

  ctx.beginPath();
  ctx.arc(
    d.x + d.width - 9,
    d.y + 53,
    3,
    0,
    Math.PI * 2
  );
  ctx.fill();

  /* PLAYER */

  if (player) {
    ctx.save();

    ctx.shadowColor = skins[skinIndex];
    ctx.shadowBlur = 12;

    ctx.fillStyle = skins[skinIndex];

    ctx.fillRect(
      player.x,
      player.y,
      player.w,
      player.h
    );

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#10232a";

    ctx.fillRect(player.x + 17, player.y + 8, 5, 5);
    ctx.fillRect(player.x + 7, player.y + 8, 5, 5);

    ctx.restore();
  }

  /* LEVEL LABEL */

  ctx.fillStyle = "#fff";
  ctx.font = "bold 18px Arial";

  ctx.fillText(
    `MAY RE BAP · ${currentData.theme} · LEVEL ${currentLevel}`,
    18,
    30
  );
}

/* MAIN LOOP */

function loop() {
  if (currentData && player) {
    if (state === "intro") {
      player.y = Math.min(
        currentData.ground - player.h,
        player.y + 5
      );
    }

    update();
    draw();
  }

  requestAnimationFrame(loop);
}

/* START */

unlockedLevel = getProgress();

showScreen($("mainMenu"));

loop();
