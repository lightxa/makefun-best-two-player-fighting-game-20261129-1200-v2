// shots.js — deterministic staged scenes for the entry's screenshots. Each shot
// is a real state of the same game code, posed through the match object: the
// cover is a live mid-fight, the KO shot ends a round, the special shot fires
// a full-meter special, and the stage shot shows the menu on another stage.
// The URL query ?shot=cover|ko|special|stage picks one; without it the game
// opens on its menu as usual.
import { MAX_METER } from "./config.js";
import { startAttack, startSpecial } from "./fighter.js";

export function applyShot(match, name) {
  if (name === "cover") {
    match.phase = "fight";
    match.p1.x = 470;
    match.p2.x = 760;
    match.p1.health = 68;
    match.p2.health = 74;
    match.p1.meter = 62;
    match.p2.meter = 48;
    match.clock = 41;
    startAttack(match.p1, 1);
    match.p1.stateFrame = 8;
    match.p2.blocking = true;
    match.sparks.push({ x: 640, y: 430, life: 12, max: 14, color: "#ffe14d", big: true });
    match.sparks.push({ x: 660, y: 450, life: 9, max: 10, color: "#37c8ff", big: false });
    match.shotHold = true;
    return;
  }
  if (name === "ko") {
    match.phase = "fight";
    match.p1.x = 560;
    match.p2.x = 700;
    match.p1.health = 58;
    match.p2.health = 0;
    match.p1.meter = 40;
    match.p2.meter = 20;
    match.p2.state = "ko";
    match.p2.stateFrame = 0;
    match.p1.wins = 1;
    match.clock = 23;
    match.phase = "roundEnd";
    match.banner = "K.O.!";
    match.bannerSub = "KESTREL takes round 1 — first to 2 rounds wins";
    match.bannerTimer = 9999;
    match.shotHold = true;
    return;
  }
  if (name === "special") {
    match.phase = "fight";
    match.p1.x = 430;
    match.p2.x = 720;
    match.p1.health = 71;
    match.p2.health = 66;
    match.p1.meter = MAX_METER;
    match.p2.meter = 55;
    match.clock = 35;
    startSpecial(match.p1);
    match.p1.stateFrame = 12;
    match.sparks.push({ x: 700, y: 420, life: 13, max: 14, color: "#ffe14d", big: true });
    match.sparks.push({ x: 680, y: 400, life: 11, max: 12, color: "#37c8ff", big: true });
    match.sparks.push({ x: 720, y: 450, life: 10, max: 10, color: "#37ff9e", big: false });
    match.projectiles.push({
      owner: match.p1, x: 620, y: 430, vx: 11, vy: 0,
      damage: 7, knock: 3, radius: 12, arc: false, color: "#37c8ff", dead: false,
    });
    match.shotHold = true;
    return;
  }
  if (name === "stage") {
    match.phase = "menu";
    match.stageIndex = 1; // Crystal Cavern, a different stage from the cover.
    match.stage = match.stages[1];
    match.shotHold = true;
    return;
  }
}
