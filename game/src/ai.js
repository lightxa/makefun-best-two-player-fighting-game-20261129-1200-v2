// ai.js — a readable demo opponent: it walks into range, picks the move whose
// reach fits the gap, blocks sometimes, and jumps over projectiles. It never
// reads the other fighter's inputs, only positions and states, so a human can
// learn its habits and beat it by reading it.
import { MOVES } from "./config.js";

export function createAi() {
  return { thinkTimer: 0, plan: null, aggression: 0.55 };
}

// Returns a held-movement intent {left, right, jump, block} plus a move index
// to fire this frame (or -1), for the AI fighter `me` against `foe`.
export function aiDecide(ai, me, foe, dt) {
  ai.thinkTimer -= dt;
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const intent = { left: false, right: false, jump: false, block: false };
  let move = -1;

  if (me.state === "attack" || me.state === "hit" || me.state === "blockstun" || me.state === "ko") {
    return { intent, move };
  }

  // Block when the foe is mid-attack and close, sometimes.
  if (foe.state === "attack" && gap < 160 && Math.random() < 0.45) {
    intent.block = true;
    return { intent, move };
  }

  if (ai.thinkTimer > 0 && ai.plan) {
    if (ai.plan === "approach") {
      if (toward === 1) intent.right = true; else intent.left = true;
    }
    return { intent, move };
  }

  ai.thinkTimer = 14 + Math.random() * 18;
  const roll = Math.random();

  if (gap > 300) {
    // Far away: close in, or throw a projectile if the meter of patience allows.
    if (roll < 0.3) {
      move = me.def.moveKeys.indexOf("projectile");
      if (move < 0) move = me.def.moveKeys.indexOf("toss");
    } else {
      ai.plan = "approach";
    }
  } else if (gap > 130) {
    // Mid range: use the long move (charge / sweep) or keep walking in.
    if (roll < 0.45) {
      const longKey = me.def.moveKeys.includes("charge") ? "charge" : "sweep";
      move = me.def.moveKeys.indexOf(longKey);
    } else {
      ai.plan = "approach";
    }
  } else {
    // In range: pick a short, fast move, or the heavy one when the foe is stunned.
    if (foe.state === "hit" || foe.state === "blockstun") {
      const heavy = me.def.moveKeys.includes("slam") ? "slam" : "swipe";
      move = me.def.moveKeys.indexOf(heavy);
    } else if (roll < 0.5) {
      move = 0; // jab, the fastest read
    } else if (roll < 0.75) {
      move = 1;
    } else if (roll < 0.9) {
      move = me.def.moveKeys.indexOf("spin");
      if (move < 0) move = 2;
    } else {
      move = 2;
    }
  }

  // Spend a full meter on the special instead of a normal move.
  if (me.meter >= 100 && roll < 0.6) move = 6; // 6 means "special" to main.js

  if (move === -1) ai.plan = "approach";
  else ai.plan = null;
  return { intent, move };
}

// Reach of a named move, for the AI's spacing choices (kept honest: same table).
export function moveReach(key) {
  return MOVES[key] ? MOVES[key].reach : 60;
}
