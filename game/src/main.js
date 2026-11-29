// main.js — the match: loop, rounds, clock, hitstop, demo mode and menus.
// It wires input, fighter, ai, render and audio together and nothing else.
import { ARENA, FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN, STAGES } from "./config.js";
import { P1_KEYS, P2_KEYS, createInput, isHeld, moveIndexFor, takePressed } from "./input.js";
import {
  createFighter, resolveAttack, separateFighters,
  startAttack, startSpecial, updateFighter, updateProjectiles,
} from "./fighter.js";
import { aiDecide, createAi } from "./ai.js";
import { drawBanner, drawFighter, drawHud, drawMenu, drawProjectiles, drawSparks, drawStage } from "./render.js";
import { playBlock, playHit, playJump, playKo, playRound, playSpecial } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

export function createMatch(stageIndex) {
  const stage = STAGES[stageIndex || 0];
  return {
    stages: STAGES,
    stageIndex: stageIndex || 0,
    stage,
    p1: createFighter(FIGHTERS.kestrel, -1, 420),
    p2: createFighter(FIGHTERS.bram, 1, 860),
    round: 1,
    clock: ROUND_TIME,
    phase: "menu", // menu | fight | roundEnd | matchEnd
    banner: "",
    bannerSub: "",
    bannerTimer: 0,
    hitstop: 0,
    sparks: [],
    projectiles: [],
    time: 0,
    demo: false,
    demoBoth: false,
    shotHold: false,
    ai1: createAi(),
    ai2: createAi(),
  };
}

let match = createMatch(0);
let input = createInput();

function startFight(m) {
  const w1 = m.p1.wins;
  const w2 = m.p2.wins;
  const round = m.round;
  m.p1 = createFighter(FIGHTERS.kestrel, -1, 420);
  m.p2 = createFighter(FIGHTERS.bram, 1, 860);
  m.p1.wins = w1;
  m.p2.wins = w2;
  m.round = round;
  m.clock = ROUND_TIME;
  m.sparks = [];
  m.projectiles = [];
  m.hitstop = 0;
  m.phase = "fight";
  m.banner = "ROUND " + round;
  m.bannerSub = m.stage.name + " — first to " + ROUNDS_TO_WIN + " rounds";
  m.bannerTimer = 70;
  playRound();
}

function endRound(m, winner) {
  const loser = winner === m.p1 ? m.p2 : m.p1;
  winner.wins += 1;
  winner.state = "win";
  loser.state = "ko";
  loser.health = 0;
  m.phase = "roundEnd";
  m.bannerTimer = 150;
  if (winner.wins >= ROUNDS_TO_WIN) {
    m.phase = "matchEnd";
    m.banner = winner.def.name + " WINS!";
    m.bannerSub = "Best of 3 — press R for a rematch, Esc for the menu";
    m.bannerTimer = 9999;
    playKo();
  } else {
    m.banner = "K.O.!";
    m.bannerSub = winner.def.name + " takes round " + m.round + " — first to " + ROUNDS_TO_WIN + " rounds wins";
    playKo();
  }
  statusEl.textContent = m.banner + " " + m.bannerSub;
}

function heldIntent(m, player) {
  const keys = player === 1 ? P1_KEYS : P2_KEYS;
  return {
    left: isHeld(input, keys.left),
    right: isHeld(input, keys.right),
    jump: isHeld(input, keys.jump),
    block: isHeld(input, keys.block),
  };
}

function fireMove(m, player, moveIndex) {
  const f = player === 1 ? m.p1 : m.p2;
  if (moveIndex === 6) {
    if (startSpecial(f)) playSpecial();
    return;
  }
  if (moveIndex < 0) return;
  // Air dive: a jab in the air becomes the lunging dive for Kestrel.
  if (!f.onGround && f.def.moveKeys[moveIndex] === "jab") {
    f.vy = 6;
  }
  startAttack(f, moveIndex);
}

function stepFight(m, dt) {
  m.time += dt;
  // A posed screenshot scene holds its frame: the clock, fighters and sparks
  // stay exactly as shots.js arranged them.
  if (m.shotHold) return;
  m.clock -= dt / 60;
  if (m.bannerTimer > 0) m.bannerTimer -= dt;

  // Hitstop freezes both fighters for a few frames after a clean hit.
  if (m.hitstop > 0) {
    m.hitstop -= dt;
    return;
  }

  const pressed = takePressed(input);
  for (const code of pressed) {
    if (code === "KeyR") { startFight(m); return; }
    if (code === "Escape") { m.phase = "menu"; return; }
    if (code === "Digit1" || code === "Digit2" || code === "Digit3") {
      m.stageIndex = Number(code.slice(-1)) - 1;
      m.stage = STAGES[m.stageIndex];
      startFight(m);
      return;
    }
  }

  // Player 1: human unless demo mode drives them too.
  if (m.demoBoth) {
    const d = aiDecide(m.ai1, m.p1, m.p2, dt);
    fireMove(m, 1, d.move);
    updateFighter(m.p1, d.intent, dt);
  } else {
    for (const code of pressed) {
      const idx = moveIndexFor(P1_KEYS, code);
      if (idx >= 0) fireMove(m, 1, idx);
      if (code === "KeyL") fireMove(m, 1, 6);
    }
    const intent = heldIntent(m, 1);
    if (intent.jump && m.p1.onGround) playJump();
    updateFighter(m.p1, intent, dt);
  }

  // Player 2: human, or the AI in demo mode.
  if (m.demo) {
    const d = aiDecide(m.ai2, m.p2, m.p1, dt);
    fireMove(m, 2, d.move);
    updateFighter(m.p2, d.intent, dt);
  } else {
    for (const code of pressed) {
      const idx = moveIndexFor(P2_KEYS, code);
      if (idx >= 0) fireMove(m, 2, idx);
      if (code === "Enter") fireMove(m, 2, 6);
    }
    const intent = heldIntent(m, 2);
    if (intent.jump && m.p2.onGround) playJump();
    updateFighter(m.p2, intent, dt);
  }

  // Face each other.
  m.p1.facing = m.p1.x <= m.p2.x ? 1 : -1;
  m.p2.facing = m.p2.x <= m.p1.x ? 1 : -1;
  separateFighters(m.p1, m.p2);

  // Hits.
  const r1 = resolveAttack(m.p1, m.p2, m.sparks, m.projectiles);
  const r2 = resolveAttack(m.p2, m.p1, m.sparks, m.projectiles);
  for (const r of [r1, r2]) {
    if (r === "hit") { m.hitstop = 5; playHit(); }
    if (r === "blocked") { m.hitstop = 2; playBlock(); }
  }
  m.projectiles = updateProjectiles(m.projectiles, m.p2, m.sparks, dt);
  m.projectiles = updateProjectiles(m.projectiles, m.p1, m.sparks, dt);

  // Sparks age.
  for (const s of m.sparks) s.life -= dt;
  m.sparks = m.sparks.filter((s) => s.life > 0);

  // Round end: KO or time.
  if (m.p1.health <= 0 || m.p2.health <= 0) {
    endRound(m, m.p1.health > 0 ? m.p1 : m.p2);
    return;
  }
  if (m.clock <= 0) {
    m.clock = 0;
    const winner = m.p1.health === m.p2.health ? m.p1 : (m.p1.health > m.p2.health ? m.p1 : m.p2);
    endRound(m, winner);
  }
}

function stepRoundEnd(m, dt) {
  m.time += dt;
  if (m.bannerTimer > 0) m.bannerTimer -= dt;
  const pressed = takePressed(input);
  for (const code of pressed) {
    if (code === "KeyR") { startFight(m); return; }
    if (code === "Escape") { m.phase = "menu"; return; }
  }
  if (m.bannerTimer <= 0 && m.phase === "roundEnd") {
    m.round += 1;
    startFight(m);
  }
}

function stepMatchEnd(m) {
  const pressed = takePressed(input);
  for (const code of pressed) {
    if (code === "KeyR") {
      m.round = 1;
      m.p1.wins = 0;
      m.p2.wins = 0;
      startFight(m);
      return;
    }
    if (code === "Escape") { m.phase = "menu"; return; }
  }
}

function stepMenu(m) {
  m.time += 1;
  const pressed = takePressed(input);
  for (const code of pressed) {
    if (code === "Enter" || code === "Space") {
      m.round = 1;
      m.p1.wins = 0;
      m.p2.wins = 0;
      startFight(m);
      return;
    }
    if (code === "KeyD") {
      m.demo = true;
      m.demoBoth = true;
      m.round = 1;
      m.p1.wins = 0;
      m.p2.wins = 0;
      startFight(m);
      return;
    }
    if (code === "Digit1" || code === "Digit2" || code === "Digit3") {
      m.stageIndex = Number(code.slice(-1)) - 1;
      m.stage = STAGES[m.stageIndex];
    }
  }
}

function render(m) {
  drawStage(ctx, m.stage, m.time);
  if (m.phase === "menu") {
    drawMenu(ctx, m.stage, m.time);
    return;
  }
  drawProjectiles(ctx, m.projectiles);
  drawFighter(ctx, m.p1);
  drawFighter(ctx, m.p2);
  drawSparks(ctx, m.sparks);
  drawHud(ctx, m);
  if (m.banner && m.bannerTimer > 0) {
    drawBanner(ctx, m.banner, m.bannerSub, m.phase === "matchEnd" ? "#37ff9e" : "#ffe14d");
  }
  if (m.demo) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = "bold 14px Verdana, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("DEMO FIGHT — press any P1 key to take over", ARENA.width - 20, ARENA.height - 20);
    ctx.restore();
  }
}

function frame(now) {
  const dt = 1;
  if (match.phase === "menu") stepMenu(match);
  else if (match.phase === "fight") stepFight(match, dt);
  else if (match.phase === "roundEnd") stepRoundEnd(match, dt);
  else if (match.phase === "matchEnd") stepMatchEnd(match);
  render(match);
  requestAnimationFrame(frame);
}

// Test and screenshot hook: the live match, exposed read-only for play tests.
window.GAME = {
  get match() { return match; },
  get phase() { return match.phase; },
  startDemo() {
    match.demo = true;
    match.demoBoth = true;
    match.round = 1;
    match.p1.wins = 0;
    match.p2.wins = 0;
    startFight(match);
  },
  startFight() { startFight(match); },
};

// Screenshot staging from the URL, e.g. ?shot=cover&seed=1.
const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot) {
  match.demo = true;
  match.demoBoth = true;
  applyShot(match, shot);
} else if (params.get("demo") === "1") {
  match.demo = true;
  match.demoBoth = true;
  match.round = 1;
  startFight(match);
}

requestAnimationFrame(frame);
