// audio.js — synthesized sound effects with the Web Audio API. No audio files,
// no network: every sound is an oscillator shaped in code, and silence is fine
// when the browser has no audio context yet.
let audioCtx = null;

export function ensureAudio() {
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch (err) {
    return null;
  }
}

function blip(freq, dur, type, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (err) {
    // Sound is garnish; a failed blip never stops the fight.
  }
}

export function playHit() { blip(180, 0.12, "square", 0.12); }
export function playBlock() { blip(320, 0.08, "triangle", 0.07); }
export function playJump() { blip(420, 0.1, "sine", 0.05); }
export function playSpecial() { blip(90, 0.4, "sawtooth", 0.14); }
export function playKo() {
  blip(70, 0.5, "sawtooth", 0.16);
  setTimeout(() => blip(55, 0.5, "sawtooth", 0.14), 120);
}
export function playRound() { blip(520, 0.15, "triangle", 0.09); }
