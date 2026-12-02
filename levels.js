/* =====================================
   MAY RE BAP
   25 STAGES × 5 LEVELS = 125 LEVELS
===================================== */

(() => {

  // 25 UNIQUE STAGE THEMES
  const themes = [
    "THE ABANDONED CHURCH",
    "BLOOD MOON FOREST",
    "THE ROTTEN MANSION",
    "FORGOTTEN GRAVEYARD",
    "THE BONE CAVERN",

    "DROWNED VILLAGE",
    "THE CURSED CIRCUS",
    "SHADOW FACTORY",
    "THE FROZEN ASYLUM",
    "THE HOLLOW CASTLE",

    "BURNING WASTELAND",
    "THE WITCH'S SWAMP",
    "BROKEN CLOCKTOWER",
    "THE SILENT HOSPITAL",
    "DEMON'S PLAYGROUND",

    "THE BLACK CATACOMBS",
    "THE LOST TEMPLE",
    "NIGHTMARE PRISON",
    "THE HAUNTED SHIP",
    "THE DARK KINGDOM",

    "THE ASHEN CITY",
    "THE MIRROR WORLD",
    "THE VOID GARDEN",
    "THE FINAL ABYSS",
    "HELL'S THRONE"
  ];


  // LEVEL DESIGN PATTERNS
  const patterns = [

    // PATTERN 1
    [
      { type: "spike", x: 300, width: 42 },
      { type: "platform", x: 170, y: 390, width: 105 },
      { type: "platform", x: 470, y: 350, width: 105 }
    ],

    // PATTERN 2
    [
      { type: "spike", x: 220, width: 42 },
      { type: "hiddenSpike", x: 570, width: 48 },
      { type: "platform", x: 350, y: 390, width: 130 }
    ],

    // PATTERN 3
    [
      { type: "spike", x: 390, width: 55 },
      { type: "platform", x: 180, y: 390, width: 105 },
      { type: "platform", x: 330, y: 340, width: 105 },
      { type: "platform", x: 560, y: 390, width: 105 }
    ],

    // PATTERN 4
    [
      { type: "hiddenSpike", x: 260, width: 50 },
      { type: "spike", x: 650, width: 55 },
      { type: "platform", x: 390, y: 370, width: 140 }
    ],

    // PATTERN 5
    [
      { type: "spike", x: 180, width: 42 },
      { type: "spike", x: 420, width: 42 },
      { type: "platform", x: 260, y: 380, width: 105 },
      { type: "platform", x: 540, y: 350, width: 105 }
    ],

    // PATTERN 6
    [
      { type: "spike", x: 330, width: 55 },
      { type: "hiddenSpike", x: 720, width: 45 },
      { type: "platform", x: 180, y: 370, width: 105 },
      { type: "platform", x: 500, y: 390, width: 105 }
    ],

    // PATTERN 7
    [
      { type: "hiddenSpike", x: 250, width: 45 },
      { type: "platform", x: 160, y: 390, width: 105 },
      { type: "platform", x: 330, y: 350, width: 105 },
      { type: "platform", x: 510, y: 310, width: 105 }
    ],

    // PATTERN 8
    [
      { type: "spike", x: 200, width: 42 },
      { type: "hiddenSpike", x: 500, width: 60 },
      { type: "platform", x: 330, y: 390, width: 160 },
      { type: "platform", x: 650, y: 370, width: 105 }
    ],

    // PATTERN 9
    [
      { type: "spike", x: 360, width: 42 },
      { type: "platform", x: 180, y: 360, width: 105 },
      { type: "platform", x: 430, y: 400, width: 105 },
      { type: "platform", x: 650, y: 345, width: 105 }
    ],

    // PATTERN 10
    [
      { type: "hiddenSpike", x: 230, width: 48 },
      { type: "spike", x: 430, width: 48 },
      { type: "hiddenSpike", x: 680, width: 48 },
      { type: "platform", x: 330, y: 370, width: 105 }
    ]

  ];


  // GENERATE ALL 125 LEVELS
  const allLevels = [];

  for (let id = 1; id <= 125; id++) {

    const stage = Math.ceil(id / 5);
    const levelInStage = ((id - 1) % 5) + 1;

    const ground = 465;

    // Select level pattern
    const pattern = patterns[(id - 1) % patterns.length];

    const traps = [];
    const platforms = [];


    // CREATE TRAPS AND PLATFORMS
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


    // INCREASE DIFFICULTY WITHIN EACH STAGE
    const extraTraps = Math.floor(
      (levelInStage - 1) * 0.8 +
      (stage % 4) * 0.35
    );

    for (let i = 0; i < extraTraps; i++) {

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


    // FALLING BLOCK TRAP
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


    // MOVING SPIKE TRAP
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


    // BOSS LEVELS
    const isBoss =
      stage % 5 === 0 &&
      levelInStage === 5;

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


    // FINAL LEVEL DATA
    allLevels.push({

      id: id,

      stage: stage,

      inStage: levelInStage,

      name: `LEVEL ${id}`,

      theme: themes[stage - 1],

      ground: ground,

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

      traps: traps,

      platforms: platforms,

      difficulty: levelInStage,

      isBoss: isBoss

    });

  }


  // MAKE DATA AVAILABLE TO GAME.JS
  window.MRB_THEMES = themes;

  window.MRB_LEVELS = allLevels;

})();
