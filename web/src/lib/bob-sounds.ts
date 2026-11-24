/**
 * Bob's noises, made live with the Web Audio API (no audio files, nothing to license or download).
 * Everything is quiet by design and can be switched off (localStorage "bob-sound").
 */

let ctx: AudioContext | null = null;
let lastPlay = 0;

export function soundOn(): boolean {
  try {
    return localStorage.getItem("bob-sound") !== "off";
  } catch {
    return true;
  }
}

export function setSound(on: boolean) {
  try {
    localStorage.setItem("bob-sound", on ? "on" : "off");
  } catch {
    /* ignore */
  }
  if (!on && typeof window !== "undefined") window.speechSynthesis?.cancel();
}

function ac(throttle = true): AudioContext | null {
  if (typeof window === "undefined" || !soundOn()) return null;
  const now = performance.now();
  if (throttle && now - lastPlay < 120) return null;
  lastPlay = now;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** A cartoon "meow": a gliding sawtooth through two moving vowel-like filters, with a little wobble. */
export function meow() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const k = 0.9 + Math.random() * 0.3;
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(480 * k, t);
  osc.frequency.linearRampToValueAtTime(900 * k, t + 0.14);
  osc.frequency.exponentialRampToValueAtTime(430 * k, t + 0.55);
  const lfo = c.createOscillator();
  lfo.frequency.value = 6;
  const lg = c.createGain();
  lg.gain.value = 22;
  lfo.connect(lg);
  lg.connect(osc.frequency);
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 4;
  f.frequency.setValueAtTime(700, t);
  f.frequency.linearRampToValueAtTime(1300, t + 0.2);
  f.frequency.linearRampToValueAtTime(800, t + 0.55);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.45, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  osc.connect(f);
  f.connect(g);
  g.connect(c.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 0.65);
  lfo.stop(t + 0.65);
}

/** Rubber-toy squeak. */
export function squeak() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(650, t);
  osc.frequency.exponentialRampToValueAtTime(2300, t + 0.1);
  osc.frequency.exponentialRampToValueAtTime(1500, t + 0.22);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.3);
}

/** Spring "boing". */
export function boing() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(950, t);
  osc.frequency.exponentialRampToValueAtTime(170, t + 0.55);
  const lfo = c.createOscillator();
  lfo.frequency.value = 26;
  const lg = c.createGain();
  lg.gain.value = 70;
  lfo.connect(lg);
  lg.connect(osc.frequency);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 0.7);
  lfo.stop(t + 0.7);
}

/** Slide whistle going down: Bob zooming home. */
export function slideDown() {
  const c = ac(false);
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1700, t);
  osc.frequency.exponentialRampToValueAtTime(260, t + 0.7);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.8);
}

/** Continuous slide whistle while Bob is dragged: pitch follows how fast you move him. */
let whistleNode: { osc: OscillatorNode; g: GainNode } | null = null;
export function whistle(speed: number) {
  const c = ac(false);
  if (!c) return;
  if (!whistleNode) {
    const osc = c.createOscillator();
    osc.type = "sine";
    const g = c.createGain();
    g.gain.value = 0;
    osc.connect(g);
    g.connect(c.destination);
    osc.start();
    whistleNode = { osc, g };
  }
  const f = Math.min(1900, 380 + speed * 950);
  whistleNode.osc.frequency.setTargetAtTime(f, c.currentTime, 0.05);
  whistleNode.g.gain.setTargetAtTime(Math.min(0.06, speed * 0.05), c.currentTime, 0.05);
}
export function whistleStop() {
  if (!whistleNode || !ctx) return;
  const w = whistleNode;
  whistleNode = null;
  w.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  setTimeout(() => {
    try {
      w.osc.stop();
    } catch {
      /* already stopped */
    }
  }, 400);
}

/** Purring: low filtered noise pulsing at about 25 Hz. Returns a function that stops it. */
export function purr(): () => void {
  const c = ac(false);
  if (!c) return () => {};
  const len = c.sampleRate;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 240;
  const g = c.createGain();
  g.gain.value = 0.35;
  const lfo = c.createOscillator();
  lfo.frequency.value = 25;
  const lg = c.createGain();
  lg.gain.value = 0.35;
  lfo.connect(lg);
  lg.connect(g.gain);
  const master = c.createGain();
  master.gain.setValueAtTime(0.0001, c.currentTime);
  master.gain.exponentialRampToValueAtTime(0.9, c.currentTime + 0.15);
  src.connect(lp);
  lp.connect(g);
  g.connect(master);
  master.connect(c.destination);
  src.start();
  lfo.start();
  return () => {
    const t = c.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(0.0001, t, 0.08);
    setTimeout(() => {
      try {
        src.stop();
        lfo.stop();
      } catch {
        /* already stopped */
      }
    }, 400);
  };
}

const PHRASES = ["Mind the gap!", "Cheerio!", "Brilliant!", "Blimey!", "Cup of tea?", "Jolly good!", "Proper job!", "Lovely jubbly!"];

/** A short British phrase in a chipmunk-high voice (browser text-to-speech, pitched up). */
export function sayPhrase() {
  if (typeof window === "undefined" || !soundOn() || !("speechSynthesis" in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(PHRASES[Math.floor(Math.random() * PHRASES.length)]);
    const voices = synth.getVoices();
    const v = voices.find((x) => /en[-_]gb/i.test(x.lang)) ?? voices.find((x) => /^en/i.test(x.lang));
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = "en-GB";
    u.pitch = 2;
    u.rate = 1.15;
    u.volume = 0.8;
    synth.speak(u);
  } catch {
    /* speech not available */
  }
}

const LETTER_NAMES: Record<string, string> = {
  a: "ay", b: "bee", c: "see", d: "dee", e: "ee", f: "eff", g: "jee", h: "aitch", i: "eye", j: "jay", k: "kay", l: "ell", m: "em",
  n: "en", o: "oh", p: "pee", q: "queue", r: "ar", s: "ess", t: "tee", u: "you", v: "vee", w: "double you", x: "ex", y: "why", z: "zed",
};

/**
 * Bob spells a word aloud, letter by letter in a squeaky voice, then says the whole word.
 * onLetter(i) fires as each letter starts so the page can light it up; onDone() when finished or cancelled.
 * Without speech support it still steps through the letters with little squeaks, so the visual works everywhere.
 */
export function spellWord(word: string, onLetter: (i: number) => void, onDone: () => void): () => void {
  const letters = word.replace(/[^a-zA-Z]/g, "").toLowerCase().split("");
  let cancelled = false;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    onDone();
  };
  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    timers.forEach(clearTimeout);
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    onDone();
  };
  // No speech voice on this device (or speech blocked): fall back to the letters lighting up with little squeaks.
  const canSpeak = typeof window !== "undefined" && soundOn() && "speechSynthesis" in window && window.speechSynthesis.getVoices().length > 0;
  if (!canSpeak) {
    letters.forEach((_, i) => {
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          onLetter(i);
          squeak();
        }, 420 * i),
      );
    });
    timers.push(setTimeout(finish, 420 * letters.length + 500));
    return cancel;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = synth.getVoices();
  const voice = voices.find((x) => /en[-_]gb/i.test(x.lang)) ?? voices.find((x) => /^en/i.test(x.lang));
  const make = (text: string, pitch: number, rate: number) => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else u.lang = "en-GB";
    u.pitch = pitch;
    u.rate = rate;
    u.volume = 0.9;
    return u;
  };
  letters.forEach((ch, i) => {
    const u = make(LETTER_NAMES[ch] ?? ch, 1.9, 0.95);
    u.onstart = () => !cancelled && onLetter(i);
    synth.speak(u);
  });
  const whole = make(word, 1.5, 0.85);
  whole.onend = () => {
    meow();
    finish();
  };
  whole.onerror = finish;
  synth.speak(whole);
  // Safety net in case the browser never reports the end of the speech.
  timers.push(setTimeout(finish, 1100 * (letters.length + 2) + 2000));
  return cancel;
}