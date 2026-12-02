
const TOTAL_LEVELS = 50;

const levels = Array.from({ length: TOTAL_LEVELS }, (_, i) => {
  const level = i + 1;

  return {
    id: level,
    name: `LEVEL ${level}`,

    playerStart: {
      x: 50,
      y: 390
    },

    ground: 440,

    exit: {
      x: 820,
      y: 360,
      width: 45,
      height: 80
    },

    traps: [
      {
        type: "spike",
        x: 300 + (level % 5) * 20,
        y: 410,
        width: 40,
        height: 30
      },
      {
        type: "hiddenSpike",
        x: 550,
        y: 410,
        width: 40,
        height: 30,
        active: false
      }
    ],

    platforms: [
      {
        x: 180,
        y: 370,
        width: 100,
        height: 15
      },
      {
        x: 430,
        y: 330,
        width: 100,
        height: 15
      }
    ],

    difficulty: Math.min(level, 10)
  };
});
