// fighter.js — one fighter's body, physics and attacks. No drawing here; render.js
// draws what this file decides. A fighter is a plain state object the match owns.
import { ARENA, GRAVITY, MAX_HEALTH, MAX_METER, MOVES, WALK_SPEED } from "./config.js";

export function createFighter(def, side, x) {
  return {
    def,
    side, // -1 faces right (player 1, left side), 1 faces left (player 2)
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    width: def.width,
    height: def.height,
    health: MAX_HEALTH,
    meter: 0,
    wins: 0,
    facing: side === -1 ? 1 : -1,
    onGround: true,
    blocking: false,
    state: "idle", // idle | walk | jump | attack | hit | blockstun | ko | win
    stateFrame: 0,
    attackKey: null,
    attackHasHit: false,
    flash: 0,
    specialActive: false,
  };
}

export function fighterTop(f) {
  return f.y - f.height;
}

export function fighterCenterX(f) {
  return f.x;
}

// Start an attack if the fighter is free to act. Returns true when it started.
export function startAttack(f, moveIndex) {
  if (f.state === "ko" || f.state === "win") return false;
  if (f.state === "attack" || f.state === "hit" || f.state === "blockstun") return false;
  const key = f.def.moveKeys[moveIndex];
  if (!key) return false;
  f.attackKey = key;
  f.state = "attack";
  f.stateFrame = 0;
  f.attackHasHit = false;
  return true;
}

// Start the meter special: full meter only, big damage, long recovery.
export function startSpecial(f) {
  if (f.meter < MAX_METER) return false;
  if (f.state === "ko" || f.state === "win") return false;
  if (f.state === "attack" || f.state === "hit" || f.state === "blockstun") return false;
  f.meter = 0;
  f.attackKey = "special";
  f.state = "attack";
  f.stateFrame = 0;
  f.attackHasHit = false;
  f.specialActive = true;
  return true;
}

export function moveStats(f) {
  if (f.attackKey === "special") {
    return { damage: f.def.specialDamage, reach: 170, startup: 10, active: 10, recovery: 30, knock: 14, meter: 0 };
  }
  return MOVES[f.attackKey];
}

// The hit box of the current attack while it is in its active frames, else null.
export function attackHitBox(f) {
  if (f.state !== "attack" || !f.attackKey) return null;
  const stats = moveStats(f);
  const frame = f.stateFrame;
  if (frame < stats.startup || frame >= stats.startup + stats.active) return null;
  const reach = stats.reach;
  const front = f.x + f.facing * (f.width / 2);
  const x0 = f.facing === 1 ? front : front - reach;
  const top = f.attackKey === "sweep" || f.attackKey === "tackle" ? f.y - 46 : f.y - f.height + 18;
  const height = f.attackKey === "sweep" || f.attackKey === "tackle" ? 46 : f.height - 30;
  return { x: x0, y: top, w: reach, h: height, stats, key: f.attackKey };
}

export function bodyBox(f) {
  return { x: f.x - f.width / 2, y: f.y - f.height, w: f.width, h: f.height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Resolve one attack against the other fighter. Returns "hit", "blocked" or null.
export function resolveAttack(attacker, defender, sparks, projectiles) {
  const box = attackHitBox(attacker);
  if (!box || attacker.attackHasHit) return null;
  if (box.stats.shot) {
    if (attacker.stateFrame === box.stats.startup) {
      projectiles.push(makeProjectile(attacker, box));
      attacker.attackHasHit = true;
    }
    return null;
  }
  if (!boxesOverlap(box, bodyBox(defender))) return null;
  attacker.attackHasHit = true;
  return applyHit(attacker, defender, box.stats, sparks);
}

export function makeProjectile(f, box) {
  const stats = box.stats;
  const arc = !!stats.arc;
  return {
    owner: f,
    x: f.x + f.facing * (f.width / 2 + 10),
    y: arc ? f.y - f.height - 10 : f.y - f.height * 0.6,
    vx: f.facing * (arc ? 7 : 11),
    vy: arc ? -7 : 0,
    damage: stats.damage,
    knock: stats.knock,
    radius: arc ? 14 : 9,
    arc,
    color: f.def.color,
    dead: false,
  };
}

export function updateProjectiles(projectiles, defender, sparks, dt) {
  for (const p of projectiles) {
    if (p.dead) continue;
    p.x += p.vx * dt;
    if (p.arc) {
      p.vy += 0.35 * dt;
      p.y += p.vy * dt;
    }
    if (p.x < 20 || p.x > ARENA.width - 20 || p.y > ARENA.floorY) {
      p.dead = true;
      continue;
    }
    const box = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
    if (boxesOverlap(box, bodyBox(defender))) {
      p.dead = true;
      applyHit(p.owner, defender, { damage: p.damage, knock: p.knock, meter: 6 }, sparks);
    }
  }
  return projectiles.filter((p) => !p.dead);
}

// Apply damage, meter, knockback and stun. Returns "hit" or "blocked".
export function applyHit(attacker, defender, stats, sparks) {
  const blocked = defender.blocking && defender.onGround && defender.state !== "hit";
  const damage = blocked ? Math.max(1, Math.round(stats.damage * 0.2)) : stats.damage;
  defender.health = Math.max(0, defender.health - damage);
  defender.flash = 6;
  attacker.meter = Math.min(MAX_METER, attacker.meter + (stats.meter || 8));
  defender.meter = Math.min(MAX_METER, defender.meter + 4);
  defender.vx = attacker.facing * (blocked ? stats.knock * 0.4 : stats.knock);
  if (blocked) {
    defender.state = "blockstun";
    defender.stateFrame = 0;
  } else {
    defender.state = "hit";
    defender.stateFrame = 0;
  }
  if (sparks) {
    const sx = defender.x - attacker.facing * (defender.width / 2);
    const sy = defender.y - defender.height * 0.55;
    sparks.push({ x: sx, y: sy, life: 14, max: 14, color: blocked ? "#9db8e8" : "#ffe14d", big: !blocked });
    sparks.push({ x: sx, y: sy, life: 10, max: 10, color: attacker.def.color, big: false });
  }
  return blocked ? "blocked" : "hit";
}

// Per-frame physics and state timers. dt is in 60fps frames.
export function updateFighter(f, moveHeld, dt) {
  f.flash = Math.max(0, f.flash - dt);
  if (f.state === "ko" || f.state === "win") return;
  f.stateFrame += dt;

  if (f.state === "attack") {
    const stats = moveStats(f);
    const total = stats.startup + stats.active + stats.recovery;
    if (f.attackKey === "charge" || f.attackKey === "tackle") {
      if (f.stateFrame >= stats.startup && f.stateFrame < stats.startup + stats.active) {
        f.x += f.facing * 7 * dt;
      }
    }
    if (f.attackKey === "rising" && f.stateFrame < stats.startup + stats.active) {
      f.vy = -6 * dt;
      f.y += f.vy;
    }
    if (f.stateFrame >= total) {
      f.state = "idle";
      f.stateFrame = 0;
      f.attackKey = null;
      f.specialActive = false;
    }
    return;
  }

  if (f.state === "hit") {
    if (f.stateFrame >= 12) { f.state = "idle"; f.stateFrame = 0; }
  } else if (f.state === "blockstun") {
    if (f.stateFrame >= 8) { f.state = "idle"; f.stateFrame = 0; }
  }

  if (f.state === "idle" || f.state === "walk" || f.state === "jump") {
    f.blocking = !!moveHeld.block && f.onGround;
    if (moveHeld.left) {
      f.x -= f.def.speed * dt;
      if (f.onGround) f.state = "walk";
    } else if (moveHeld.right) {
      f.x += f.def.speed * dt;
      if (f.onGround) f.state = "walk";
    } else if (f.onGround) {
      f.state = "idle";
    }
    if (moveHeld.jump && f.onGround) {
      f.vy = -f.def.jump;
      f.onGround = false;
      f.state = "jump";
    }
  }

  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= ARENA.floorY) {
      f.y = ARENA.floorY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === "jump") { f.state = "idle"; f.stateFrame = 0; }
    }
  }

  f.x += f.vx * dt;
  f.vx *= 0.82;
  f.x = Math.max(ARENA.leftWall + f.width / 2, Math.min(ARENA.rightWall - f.width / 2, f.x));
}

// Keep the two fighters from walking through each other.
export function separateFighters(a, b) {
  const minGap = (a.width + b.width) / 2 + 4;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.x = Math.max(ARENA.leftWall + a.width / 2, Math.min(ARENA.rightWall - a.width / 2, a.x));
    b.x = Math.max(ARENA.leftWall + b.width / 2, Math.min(ARENA.rightWall - b.width / 2, b.x));
  }
}
