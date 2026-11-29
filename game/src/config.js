// config.js — every number that defines the duel: fighters, moves, stages, rounds.
// A move's reach is its hit-box length in pixels, recovery is frames after the
// active frames before the fighter can act again, startup is frames before it lands.
export const ARENA = { width: 1280, height: 720, floorY: 600, leftWall: 60, rightWall: 1220 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const WALK_SPEED = 4.2;
export const JUMP_SPEED = 15;
export const GRAVITY = 0.85;

// One move entry: damage, reach, startup, active, recovery, knockback, meter gained.
export const MOVES = {
  jab:        { damage: 5,  reach: 62,  startup: 4,  active: 3,  recovery: 8,  knock: 2,  meter: 6 },
  swipe:      { damage: 9,  reach: 92,  startup: 8,  active: 4,  recovery: 14, knock: 5,  meter: 9 },
  sweep:      { damage: 8,  reach: 110, startup: 11, active: 4,  recovery: 20, knock: 7,  meter: 9, low: true },
  rising:     { damage: 12, reach: 78,  startup: 9,  active: 6,  recovery: 22, knock: 9,  meter: 12, antiAir: true },
  projectile: { damage: 7,  reach: 520, startup: 13, active: 2,  recovery: 24, knock: 3,  meter: 8, shot: true },
  charge:     { damage: 11, reach: 150, startup: 12, active: 8,  recovery: 18, knock: 10, meter: 11, lunge: true },
  slam:       { damage: 14, reach: 84,  startup: 16, active: 5,  recovery: 26, knock: 12, meter: 13, overhead: true },
  spin:       { damage: 10, reach: 104, startup: 10, active: 8,  recovery: 19, knock: 8,  meter: 10 },
  tackle:     { damage: 9,  reach: 130, startup: 10, active: 7,  recovery: 21, knock: 9,  meter: 10, lunge: true, low: true },
  toss:       { damage: 8,  reach: 480, startup: 15, active: 2,  recovery: 26, knock: 4,  meter: 8, shot: true, arc: true },
};

export const FIGHTERS = {
  kestrel: {
    id: "kestrel",
    name: "KESTREL",
    title: "Falcon of the High Wind",
    color: "#37c8ff",
    dark: "#0e6ea8",
    accent: "#bfefff",
    height: 132,
    width: 60,
    speed: 4.6,
    jump: 16,
    // Six moves, each with its own reach and recovery. Order matches the key row.
    moveKeys: ["jab", "swipe", "sweep", "rising", "projectile", "charge"],
    moveNames: ["Beak Jab", "Talon Swipe", "Tail Sweep", "Rising Wing", "Feather Dart", "Sky Dive"],
    specialName: "SKYFALL STORM",
    specialDamage: 22,
    blurb: "Fast, light, long reach. Wins by poking from range and punishing whiffs.",
  },
  bram: {
    id: "bram",
    name: "BRAM",
    title: "Badger of the Old Stone",
    color: "#ffb347",
    dark: "#a86a12",
    accent: "#ffe1a8",
    height: 104,
    width: 84,
    speed: 3.6,
    jump: 13,
    moveKeys: ["jab", "charge", "slam", "tackle", "toss", "spin"],
    moveNames: ["Paw Jab", "Shoulder Charge", "Ground Slam", "Rolling Tackle", "Boulder Toss", "Backfist Spin"],
    specialName: "AVALANCHE RUSH",
    specialDamage: 24,
    blurb: "Slow, heavy, close range. Wins by walking through pokes and trading up close.",
  },
};

export const STAGES = [
  {
    id: "aurora-cliff",
    name: "AURORA CLIFF",
    sub: "Snowy ledge under the northern lights",
    sky: ["#05081a", "#0d1b4a", "#1c3a6e"],
    aurora: ["#37ff9e", "#37c8ff", "#b46bff"],
    ground: "#22304f",
    groundTop: "#9db8e8",
    accent: "#37ff9e",
  },
  {
    id: "crystal-cavern",
    name: "CRYSTAL CAVERN",
    sub: "Glowing ice crystals deep below the peak",
    sky: ["#030712", "#0a1a2e", "#123a4a"],
    aurora: ["#4de3ff", "#7bffce", "#ff7bd5"],
    ground: "#1a2a3d",
    groundTop: "#7fe3ff",
    accent: "#4de3ff",
  },
  {
    id: "cloud-temple",
    name: "CLOUD TEMPLE",
    sub: "A floating shrine above the sea of clouds",
    sky: ["#12082a", "#2a1450", "#5a2a7a"],
    aurora: ["#ffb347", "#ff7bd5", "#ffe9a8"],
    ground: "#3d2a55",
    groundTop: "#e8c8ff",
    accent: "#ffb347",
  },
];

export const MOVE_LIST_TEXT = [
  "KESTREL: F Beak Jab, G Talon Swipe, H Tail Sweep, J Rising Wing, K Feather Dart, L Skyfall (full meter)",
  "BRAM: , Paw Jab, . Shoulder Charge, / Ground Slam, M Rolling Tackle, N Boulder Toss, Enter Avalanche (full meter)",
];
