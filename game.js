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

  $("message
