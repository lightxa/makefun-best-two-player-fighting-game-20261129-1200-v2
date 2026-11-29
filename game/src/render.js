// render.js — everything the eye sees: stage, fighters, sparks, HUD, menus.
// All art is drawn in code on the canvas; no images, no fonts from the network.
import { ARENA, MAX_HEALTH, MAX_METER } from "./config.js";
import { attackHitBox } from "./fighter.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, stage, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.55, stage.sky[1]);
  grad.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Stars.
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173 + 41) % ARENA.width;
    const sy = (i * 97 + 13) % 260;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time / 900 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Aurora ribbons drifting across the sky.
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    const baseY = 70 + r * 46;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= ARENA.width; x += 40) {
      ctx.lineTo(x, baseY + Math.sin(x / 190 + time / 1400 + r * 2.1) * 26 - r * 8);
    }
    ctx.lineTo(ARENA.width, baseY + 60);
    ctx.lineTo(0, baseY + 60);
    ctx.closePath();
    ctx.fillStyle = stage.aurora[r];
    ctx.globalAlpha = 0.16;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant peaks.
  ctx.fillStyle = "rgba(8,12,34,0.85)";
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY);
  const peaks = stage.id === "crystal-cavern"
    ? [[0, 470], [180, 330], [360, 480], [560, 300], [760, 470], [980, 340], [1180, 460], [1280, 400]]
    : [[0, 480], [200, 350], [420, 490], [640, 320], [860, 480], [1060, 360], [1280, 470]];
  for (const [px, py] of peaks) ctx.lineTo(px, py);
  ctx.lineTo(ARENA.width, ARENA.floorY);
  ctx.closePath();
  ctx.fill();

  // Stage dressing: pines on the cliff, crystals in the cavern, lanterns at the temple.
  if (stage.id === "crystal-cavern") {
    for (let i = 0; i < 6; i++) {
      const cx = 90 + i * 210;
      const ch = 90 + ((i * 53) % 70);
      ctx.fillStyle = stage.aurora[i % 3];
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - 26, ARENA.floorY);
      ctx.lineTo(cx, ARENA.floorY - ch);
      ctx.lineTo(cx + 26, ARENA.floorY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (stage.id === "cloud-temple") {
    ctx.fillStyle = "#e8c8ff";
    for (let i = 0; i < 5; i++) {
      const lx = 120 + i * 260;
      ctx.fillRect(lx, ARENA.floorY - 150, 6, 150);
      roundRect(ctx, lx - 16, ARENA.floorY - 178, 38, 34, 8);
      ctx.fill();
      ctx.fillStyle = "#ffb347";
      ctx.beginPath();
      ctx.arc(lx + 3, ARENA.floorY - 161, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e8c8ff";
    }
    // Drifting clouds.
    ctx.fillStyle = "rgba(232,200,255,0.25)";
    for (let i = 0; i < 4; i++) {
      const cx = ((time / 60 + i * 340) % 1500) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, 520 + (i % 2) * 40, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Pines on the aurora cliff.
    for (let i = 0; i < 7; i++) {
      const px = 40 + i * 190 + (i % 2) * 60;
      ctx.fillStyle = "#0a1a24";
      ctx.fillRect(px - 4, ARENA.floorY - 70, 8, 70);
      ctx.fillStyle = "#0d2b1e";
      for (let t = 0; t < 3; t++) {
        ctx.beginPath();
        ctx.moveTo(px - 34 + t * 8, ARENA.floorY - 40 - t * 26);
        ctx.lineTo(px, ARENA.floorY - 96 - t * 26);
        ctx.lineTo(px + 34 - t * 8, ARENA.floorY - 40 - t * 26);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Ground ledge.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 6);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let x = 20; x < ARENA.width; x += 90) {
    ctx.fillRect(x, ARENA.floorY + 26, 46, 4);
  }
}

function drawKestrel(ctx, f, box) {
  const c = f.def.color;
  const dark = f.def.dark;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir * 1.45, 1.45);
  if (flash) ctx.globalAlpha = 0.55;
  // Tail feathers.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-14, -58);
  ctx.lineTo(-44, -18);
  ctx.lineTo(-38, -8);
  ctx.lineTo(-12, -38);
  ctx.closePath();
  ctx.fill();
  // Body: tall, slim, leaning forward.
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-16, -118);
  ctx.quadraticCurveTo(18, -122, 20, -84);
  ctx.quadraticCurveTo(22, -40, 8, -6);
  ctx.lineTo(-10, -6);
  ctx.quadraticCurveTo(-20, -60, -16, -118);
  ctx.closePath();
  ctx.fill();
  // Belly.
  ctx.fillStyle = f.def.accent;
  ctx.beginPath();
  ctx.ellipse(2, -62, 11, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, raised when attacking.
  const wingUp = f.state === "attack" ? -30 : 0;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-8, -104);
  ctx.quadraticCurveTo(-46, -96 + wingUp, -52, -52 + wingUp);
  ctx.quadraticCurveTo(-24, -66, -6, -70);
  ctx.closePath();
  ctx.fill();
  // Head with beak and crest.
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(8, -128, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.moveTo(20, -132);
  ctx.lineTo(38, -126);
  ctx.lineTo(20, -120);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#10203a";
  ctx.beginPath();
  ctx.arc(12, -132, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-6, -142);
  ctx.lineTo(-18, -162);
  ctx.lineTo(2, -144);
  ctx.closePath();
  ctx.fill();
  // Legs and talons.
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-8, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.restore();
  if (box) drawRangeArc(ctx, f, box);
}

function drawBram(ctx, f, box) {
  const c = f.def.color;
  const dark = f.def.dark;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir * 1.45, 1.45);
  if (flash) ctx.globalAlpha = 0.55;
  // Stocky body, low and wide.
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-30, -88);
  ctx.quadraticCurveTo(0, -102, 30, -88);
  ctx.quadraticCurveTo(34, -40, 26, -6);
  ctx.lineTo(-26, -6);
  ctx.quadraticCurveTo(-34, -44, -30, -88);
  ctx.closePath();
  ctx.fill();
  // Dark back stripe and belly.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(0, -82, 26, 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = f.def.accent;
  ctx.beginPath();
  ctx.ellipse(4, -44, 18, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, low and broad, with pale stripe.
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(14, -96, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6e0";
  ctx.beginPath();
  ctx.moveTo(6, -114);
  ctx.lineTo(22, -114);
  ctx.lineTo(18, -80);
  ctx.lineTo(10, -80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#10203a";
  ctx.beginPath();
  ctx.arc(20, -100, 3, 0, Math.PI * 2);
  ctx.fill();
  // Snout and ears.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(33, -92, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, -112);
  ctx.lineTo(-6, -126);
  ctx.lineTo(6, -116);
  ctx.closePath();
  ctx.fill();
  // Heavy arms.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  const armSwing = f.state === "attack" ? 18 : 0;
  ctx.beginPath();
  ctx.moveTo(18, -70);
  ctx.lineTo(34 + armSwing, -44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-18, -70);
  ctx.lineTo(-30, -40);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = dark;
  roundRect(ctx, -28, -8, 24, 8, 3);
  ctx.fill();
  roundRect(ctx, 6, -8, 24, 8, 3);
  ctx.fill();
  ctx.restore();
  if (box) drawRangeArc(ctx, f, box);
}

// Faint arc showing the current move's reach, so ranges read in screenshots.
function drawRangeArc(ctx, f, box) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - f.height / 2);
  const reach = box.w;
  const ex = f.x + f.facing * (f.width / 2 + reach);
  ctx.lineTo(ex, f.y - f.height / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.arc(ex, f.y - f.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFighter(ctx, f) {
  const box = attackHitBox(f);
  // A knocked-out fighter lies flat on the ledge, so a KO reads at a glance.
  const fallen = f.state === "ko";
  if (fallen) {
    ctx.save();
    ctx.translate(f.x, f.y - 6);
    ctx.rotate(-f.facing * 1.45);
    ctx.translate(-f.x, -(f.y - 6));
  }
  // Block shield.
  if (f.blocking && f.state !== "attack") {
    ctx.save();
    ctx.strokeStyle = "rgba(157,184,232,0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.x + f.facing * (f.width / 2 + 6), f.y - f.height / 2, 44, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(157,184,232,0.18)";
    ctx.beginPath();
    ctx.arc(f.x + f.facing * (f.width / 2 + 6), f.y - f.height / 2, 44, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (f.def.id === "kestrel") drawKestrel(ctx, f, box);
  else drawBram(ctx, f, box);

  // Hit spark burst is drawn by drawSparks; the attack's active box flashes here.
  if (box) {
    ctx.save();
    ctx.fillStyle = "rgba(255,225,77,0.35)";
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.restore();
  }
  if (fallen) ctx.restore();
}

export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x - p.radius * 0.3, p.y - p.radius * 0.3, p.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const t = s.life / s.max;
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.big ? 5 : 3;
    const r = (1 - t) * (s.big ? 46 : 26) + 6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + s.life;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.big ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function healthBar(ctx, x, y, w, health, color, flip) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, x, y, w, 26, 6);
  ctx.fill();
  const frac = Math.max(0, health / MAX_HEALTH);
  const bw = (w - 6) * frac;
  ctx.fillStyle = health <= 25 ? "#ff4d4d" : color;
  if (flip) {
    roundRect(ctx, x + 3 + (w - 6 - bw), y + 3, bw, 20, 4);
  } else {
    roundRect(ctx, x + 3, y + 3, bw, 20, 4);
  }
  ctx.fill();
}

function meterBar(ctx, x, y, w, meter, color, flip) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, x, y, w, 12, 6);
  ctx.fill();
  const frac = Math.max(0, meter / MAX_METER);
  ctx.fillStyle = meter >= MAX_METER ? "#ffe14d" : color;
  const bw = (w - 4) * frac;
  if (flip) roundRect(ctx, x + 2 + (w - 4 - bw), y + 2, bw, 8, 4);
  else roundRect(ctx, x + 2, y + 2, bw, 8, 4);
  ctx.fill();
  if (meter >= MAX_METER) {
    ctx.fillStyle = "#10203a";
    ctx.font = "bold 10px Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SPECIAL READY", x + w / 2, y + 10);
  }
}

export function drawHud(ctx, match) {
  const p1 = match.p1;
  const p2 = match.p2;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  // Names and round pips.
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Verdana, sans-serif";
  ctx.fillText("P1  " + p1.def.name, 40, 34);
  ctx.textAlign = "right";
  ctx.fillText(p2.def.name + "  P2", ARENA.width - 40, 34);
  ctx.textAlign = "left";
  drawPips(ctx, 40, 52, p1.wins);
  drawPips(ctx, ARENA.width - 40, 52, p2.wins, true);

  // Health bars.
  healthBar(ctx, 40, 66, 480, p1.health, p1.def.color, false);
  healthBar(ctx, ARENA.width - 520, 66, 480, p2.health, p2.def.color, true);

  // Meter bars.
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillText("METER", 40, 108);
  ctx.textAlign = "right";
  ctx.fillText("METER", ARENA.width - 40, 108);
  ctx.textAlign = "left";
  meterBar(ctx, 40, 118, 240, p1.meter, p1.def.color, false);
  meterBar(ctx, ARENA.width - 280, 118, 240, p2.meter, p2.def.color, true);

  // Clock.
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px Verdana, sans-serif";
  ctx.textAlign = "center";
  const clock = Math.max(0, Math.ceil(match.clock));
  ctx.fillText(String(clock), ARENA.width / 2, 84);
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.fillText("ROUND " + match.round + "  •  " + match.stage.name, ARENA.width / 2, 122);
  ctx.textAlign = "left";

  // Move-range note, so the cover shows the system at a glance.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "13px Verdana, sans-serif";
  ctx.fillText("6 moves each: jab 62px, swipe 92px, sweep 110px, rising 78px, dart 520px, special 170px", 40, 700);
}

function drawPips(ctx, x, y, wins, flip) {
  for (let i = 0; i < 2; i++) {
    const px = flip ? x - i * 26 : x + i * 26;
    ctx.beginPath();
    ctx.arc(px + (flip ? -8 : 8), y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? "#ffe14d" : "rgba(255,255,255,0.25)";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.fillStyle = "rgba(5,8,26,0.72)";
  ctx.fillRect(0, 250, ARENA.width, 150);
  ctx.fillStyle = color || "#ffe14d";
  ctx.font = "bold 84px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, ARENA.width / 2, 305);
  if (sub) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px Verdana, sans-serif";
    ctx.fillText(sub, ARENA.width / 2, 368);
  }
  ctx.restore();
}

export function drawMenu(ctx, stage, time) {
  drawStage(ctx, stage, time);
  ctx.save();
  ctx.fillStyle = "rgba(5,8,26,0.66)";
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#37c8ff";
  ctx.font = "bold 26px Verdana, sans-serif";
  ctx.fillText("TWO FIGHTERS  •  SIX MOVES EACH  •  THREE STAGES  •  BEST OF THREE", ARENA.width / 2, 118);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 96px Verdana, sans-serif";
  ctx.fillText("AURORA CLIFF", ARENA.width / 2, 218);
  ctx.fillStyle = "#37ff9e";
  ctx.font = "bold 26px Verdana, sans-serif";
  ctx.fillText("KESTREL the falcon  vs  BRAM the badger", ARENA.width / 2, 282);
  ctx.fillStyle = "#dfe8ff";
  ctx.font = "20px Verdana, sans-serif";
  ctx.fillText("A duel on a snowy ledge under the northern lights. Read your rival, spend your meter, take the round.", ARENA.width / 2, 326);
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 20px Verdana, sans-serif";
  ctx.fillText("Press ENTER to fight  •  D for a demo fight  •  1 / 2 / 3 to pick a stage", ARENA.width / 2, 392);
  ctx.fillStyle = "#aebadd";
  ctx.font = "17px Verdana, sans-serif";
  ctx.fillText("P1: A/D move, W jump, S block, F G H J K moves, L special", ARENA.width / 2, 448);
  ctx.fillText("P2: arrows move and jump, down block, , . / M N moves, Enter special", ARENA.width / 2, 478);
  ctx.fillText("Stages: 1 Aurora Cliff  •  2 Crystal Cavern  •  3 Cloud Temple", ARENA.width / 2, 522);
  ctx.fillStyle = "#37c8ff";
  ctx.font = "bold 18px Verdana, sans-serif";
  ctx.fillText("60 second clock  •  hitstop and hit sparks  •  blocking halves the blow", ARENA.width / 2, 576);
  ctx.restore();
}

