// input.js — keyboard and mouse input for both players, one clear job: keys in,
// named intents out. Held keys steer movement; pressed keys fire one move each.
export const P1_KEYS = {
  left: ["KeyA"],
  right: ["KeyD"],
  jump: ["KeyW"],
  block: ["KeyS"],
  moves: ["KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL"],
};

export const P2_KEYS = {
  left: ["ArrowLeft"],
  right: ["ArrowRight"],
  jump: ["ArrowUp"],
  block: ["ArrowDown"],
  moves: ["Comma", "Period", "Slash", "KeyM", "KeyN", "Enter"],
};

export function createInput() {
  const held = new Set();
  const pressed = [];
  const state = { held, pressed, demo: false, demoBoth: false };

  function onKeyDown(event) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    pressed.push(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  return state;
}

// Read and clear the pressed queue once per frame; returns the codes pressed.
export function takePressed(input) {
  const out = input.pressed.splice(0, input.pressed.length);
  return out;
}

export function isHeld(input, codes) {
  return codes.some((code) => input.held.has(code));
}

// Which move index (0..5) a pressed code means for a player, or -1.
export function moveIndexFor(keys, code) {
  return keys.moves.indexOf(code);
}

// Mouse: clicking a fighter's side buttons is handled by main.js through this
// helper, which maps a canvas click to a coarse intent for the nearer fighter.
export function clickIntent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 1280;
  const y = ((event.clientY - rect.top) / rect.height) * 720;
  return { x, y };
}
