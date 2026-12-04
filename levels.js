/* MAY RE BAP - 125 LEVELS + UNIQUE TROLL EVENT DATA */

(() => {
"use strict";

const themes = [
"THE ABANDONED CHURCH","BLOOD MOON FOREST","THE ROTTEN MANSION",
"FORGOTTEN GRAVEYARD","THE BONE CAVERN","DROWNED VILLAGE",
"THE CURSED CIRCUS","SHADOW FACTORY","THE FROZEN ASYLUM",
"THE HOLLOW CASTLE","BURNING WASTELAND","THE WITCH'S SWAMP",
"BROKEN CLOCKTOWER","THE SILENT HOSPITAL","DEMON'S PLAYGROUND",
"THE BLACK CATACOMBS","THE LOST TEMPLE","NIGHTMARE PRISON",
"THE HAUNTED SHIP","THE DARK KINGDOM","THE ASHEN CITY",
"THE MIRROR WORLD","THE VOID GARDEN","THE FINAL ABYSS","HELL'S THRONE"
];

const patterns = [
[{type:"spike",x:300,width:42},{type:"platform",x:170,y:390,width:105},{type:"platform",x:470,y:350,width:105}],
[{type:"spike",x:220,width:42},{type:"hiddenSpike",x:570,width:48},{type:"platform",x:350,y:390,width:130}],
[{type:"spike",x:390,width:55},{type:"platform",x:180,y:390,width:105},{type:"platform",x:330,y:340,width:105},{type:"platform",x:560,y:390,width:105}],
[{type:"hiddenSpike",x:260,width:50},{type:"spike",x:650,width:55},{type:"platform",x:390,y:370,width:140}],
[{type:"spike",x:180,width:42},{type:"spike",x:420,width:42},{type:"platform",x:260,y:380,width:105},{type:"platform",x:540,y:350,width:105}],
[{type:"spike",x:330,width:55},{type:"hiddenSpike",x:720,width:45},{type:"platform",x:180,y:370,width:105},{type:"platform",x:500,y:390,width:105}],
[{type:"hiddenSpike",x:250,width:45},{type:"platform",x:160,y:390,width:105},{type:"platform",x:330,y:350,width:105},{type:"platform",x:510,y:310,width:105}],
[{type:"spike",x:200,width:42},{type:"hiddenSpike",x:500,width:60},{type:"platform",x:330,y:390,width:160},{type:"platform",x:650,y:370,width:105}],
[{type:"spike",x:360,width:42},{type:"platform",x:180,y:360,width:105},{type:"platform",x:430,y:400,width:105},{type:"platform",x:650,y:345,width:105}],
[{type:"hiddenSpike",x:230,width:48},{type:"spike",x:430,width:48},{type:"hiddenSpike",x:680,width:48},{type:"platform",x:330,y:370,width:105}]
];

// FAKE EXIT REMOVED
const eventTypes = [
"vanishExit","fakeSpike","vanishingPlatform",
"surpriseBlock","movingExit","fakeWin","doubleFakeExit",
"reverseControls","decoyDoor","fallingFloor","teleportDoor",
"fakePlatform","trapReveal","tinyDetour","doorBlink",
"baitCoin","shakyPlatform","lateSpike","switchDoor"
];

const allLevels = [];

for (let id = 1; id <= 125; id++) {

  const stage = Math.ceil(id / 5);
  const inStage = ((id - 1) % 5) + 1;
  const ground = 465;

  const pattern = patterns[(id - 1) % patterns.length];

  const traps = [];
  const platforms = [];

  pattern.forEach(item => {
    if (item.type === "platform") {
      platforms.push({
        x: item.x,
        y: item.y,
        width: item.width,
        height: 16
      });
    } else {
      traps.push({
        type: item.type,
        x: item.x,
        y: ground - 28,
        width: item.width,
        height: 28,
        active: true,
        revealed: false
      });
    }
  });

  const extra = Math.floor(
    (inStage - 1) * 0.8 + (stage % 4) * 0.35
  );

  for (let i = 0; i < extra; i++) {
    traps.push({
      type: i % 2 === 0 ? "spike" : "hiddenSpike",
      x: 760 + i * 115,
      y: ground - 28,
      width: 40,
      height: 28,
      active: true,
      revealed: false
    });
  }

  if (id % 4 === 0) {
    traps.push({
      type: "fallingBlock",
      x: 530,
      y: 80,
      width: 48,
      height: 48,
      active: true,
      triggerX: 420,
      vy: 0
    });
  }

  if (id % 3 === 0) {
    traps.push({
      type: "movingSpike",
      x: 680,
      y: ground - 28,
      width: 48,
      height: 28,
      active: true,
      range: 85,
      speed: 1.1 + stage * 0.025,
      direction: 1,
      originX: 680
    });
  }

  const isBoss = stage % 5 === 0 && inStage === 5;

  if (isBoss) {
    traps.push({
      type: "boss",
      x: 720,
      y: ground - 112,
      width: 90,
      height: 112,
      active: true,
      hp: 3,
      originX: 720
    });
  }

  allLevels.push({
    id,
    stage,
    inStage,
    name: `LEVEL ${id}`,
    theme: themes[stage - 1],
    ground,
    worldWidth: 1250 + stage * 12,

    playerStart: {
      x: 45,
      y: ground - 42
    },

    exit: {
      x: 1120,
      y: ground - 92,
      width: 42,
      height: 92
    },

    traps,
    platforms,
    difficulty: inStage,
    isBoss,

    trollEvent: {
      id: `MRB-TROLL-${String(id).padStart(3,"0")}`,
      type: isBoss
        ? "bossSurprise"
        : eventTypes[(id - 1) % eventTypes.length],
      triggerX: 790 + ((id * 23) % 100),
      amount: 90 + ((id * 19) % 100),
      duration: 100 + ((id * 13) % 100),
      used: false
    }
  });
}

window.MRB_THEMES = themes;
window.MRB_LEVELS = allLevels;

})();
