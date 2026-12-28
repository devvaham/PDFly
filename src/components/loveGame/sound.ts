// All sound is made here from oscillators and noise: nothing to download and nothing to licence.
type Name = "open" | "heart" | "gold" | "bad" | "flip" | "match" | "miss" | "level" | "win" | "squeak";

let ctx: AudioContext | undefined;
let out: GainNode;
let tune: GainNode;
let timer = 0;
let muted = false;

function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 1;
    // Keeps a busy moment (music, hearts and a fanfare at once) from crackling on phone speakers.
    const squash = ctx.createDynamicsCompressor();
    out.connect(squash).connect(ctx.destination);
    tune = ctx.createGain();
    tune.connect(out);
    document.addEventListener("visibilitychange", () => void (document.hidden ? ctx!.suspend() : ctx!.resume()));
  }
  void ctx.resume();
  return ctx;
}

const hz = (semitonesFromC5: number) => 523.25 * 2 ** (semitonesFromC5 / 12);

/** One note: a quick start and a soft tail, optionally sliding to another pitch. */
function note(to: AudioNode, at: number, freq: number, long: number, loud: number, type: OscillatorType = "sine", slide?: number) {
  const tone = ctx!.createOscillator();
  const gain = ctx!.createGain();
  tone.type = type;
  tone.frequency.setValueAtTime(freq, at);
  if (slide) tone.frequency.exponentialRampToValueAtTime(slide, at + long);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(loud, at + Math.min(0.02, long / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
  tone.connect(gain).connect(to);
  tone.start(at);
  tone.stop(at + long + 0.02);
}

/** A music-box pluck: the note plus a quieter, shorter octave above it. */
function bell(to: AudioNode, at: number, semi: number, loud: number) {
  note(to, at, hz(semi), 0.9, loud);
  note(to, at, hz(semi + 12), 0.35, loud * 0.35);
}

const SFX: Record<Name, (t: number) => void> = {
  open: (t) => {
    note(out, t, 320, 0.12, 0.25, "sine", 900); // a pop
    [4, 7, 12, 16].forEach((s, i) => bell(out, t + 0.08 + i * 0.07, s, 0.14));
  },
  heart: (t) => {
    note(out, t, 700, 0.14, 0.18, "sine", 1400);
    bell(out, t + 0.06, 19, 0.1);
  },
  gold: (t) => [12, 16, 19, 24, 28].forEach((s, i) => bell(out, t + i * 0.05, s, 0.13)),
  bad: (t) => {
    note(out, t, 420, 0.35, 0.22, "triangle", 110); // a sad little plop
  },
  flip: (t) => note(out, t, 500, 0.08, 0.14, "triangle", 760),
  match: (t) => [0, 4, 7, 12].forEach((s, i) => bell(out, t + i * 0.06, s, 0.15)),
  miss: (t) => [3, -2].forEach((s, i) => note(out, t + i * 0.12, hz(s - 12), 0.18, 0.12, "triangle")),
  level: (t) => [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => bell(out, t + i * 0.11, s, 0.16)),
  win: (t) => [0, 4, 7, 12, 11, 7, 9, 12, 16, 19, 24].forEach((s, i) => bell(out, t + i * 0.14, s, 0.17)),
  squeak: (t) => {
    note(out, t, 900, 0.1, 0.16, "sine", 1500);
    note(out, t + 0.11, 1200, 0.14, 0.16, "sine", 1900);
  },
};

export function chime(name: Name) {
  try {
    SFX[name](audio().currentTime);
  } catch {
    // No sound on this device: the game plays the same without it.
  }
}

// Background: a slow four-chord music box, with birds by day or crickets at night.
const CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
const MELODY = [12, 16, 19, 16, 14, 12, 9, 0, 9, 12, 16, 12, 17, 16, 14, 0, 12, 9, 12, 17, 21, 19, 17, 0, 14, 19, 23, 19, 16, 14, 11, 0];

/** `lively` speeds the loop up and adds a soft tick, for the catching level. Call from a tap. */
export function music(on: { night: boolean; lively?: boolean } | null) {
  window.clearInterval(timer);
  try {
    if (!on) {
      if (ctx) tune.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      return;
    }
    audio();
    tune.gain.setTargetAtTime(1, ctx!.currentTime, 0.3);
    const beat = on.lively ? 0.26 : 0.42;
    let step = 0;
    let next = ctx!.currentTime + 0.1;
    let chirp = next + 2;
    timer = window.setInterval(() => {
      // A tab that was asleep picks up from now instead of playing everything it missed.
      if (next < ctx!.currentTime) next = ctx!.currentTime + 0.05;
      while (next < ctx!.currentTime + 0.4) {
        const chord = CHORDS[Math.floor(step / 8) % 4];
        const lead = MELODY[step % MELODY.length];
        if (lead) bell(tune, next, lead, 0.05);
        if (step % 8 === 0) for (const s of chord) note(tune, next, hz(s - 12), beat * 8, 0.022, "triangle");
        if (step % 4 === 0) note(tune, next, hz(chord[0] - 24), beat * 3, 0.05);
        if (on.lively && step % 2 === 1) note(tune, next, 2400, 0.04, 0.012, "square");
        step++;
        next += beat;
      }
      if (chirp < ctx!.currentTime) {
        const t = ctx!.currentTime + 0.05;
        if (on.night) for (let i = 0; i < 4; i++) note(tune, t + i * 0.07, 4300, 0.04, 0.012);
        else for (let i = 0; i < 2 + Math.round(Math.random() * 2); i++) note(tune, t + i * 0.13, 2200 + Math.random() * 500, 0.09, 0.025, "sine", 3300);
        chirp = t + (on.night ? 1.6 : 3 + Math.random() * 5);
      }
    }, 120);
  } catch {
    // No sound on this device.
  }
}

export function setMuted(value: boolean) {
  muted = value;
  if (ctx) out.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.02);
}
