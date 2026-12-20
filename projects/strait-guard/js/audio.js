/** Procedural soundtrack and SFX. Nothing loads; audio starts on the first gesture. */

const ZONES = [
  {
    bpm: 84,
    root: 50,
    scale: [0, 2, 3, 5, 7, 9, 10],
    bass: [0, 0, 3, 5, 7, 5, 3, 0],
    arp: [0, 2, 4, 7, 4, 2, 3, 0],
    bassWave: "sine",
    arpWave: "triangle",
    pad: 0.04,
    hat: 0.012,
    cut: 1500,
  },
  {
    bpm: 76,
    root: 52,
    scale: [0, 1, 3, 5, 7, 8, 10],
    bass: [0, 0, 0, 1, 5, 3, 1, 0],
    arp: [0, 1, 4, 7, 8, 4, 1, 0],
    bassWave: "triangle",
    arpWave: "sine",
    pad: 0.045,
    hat: 0.01,
    cut: 980,
  },
  {
    bpm: 94,
    root: 45,
    scale: [0, 3, 5, 7, 10],
    bass: [0, 0, 7, 3, 0, 10, 7, 5],
    arp: [0, 2, 4, 7, 9, 7, 4, 2],
    bassWave: "sine",
    arpWave: "triangle",
    pad: 0.038,
    hat: 0.014,
    cut: 1700,
  },
  {
    bpm: 110,
    root: 48,
    scale: [0, 2, 3, 5, 7, 8, 10],
    bass: [0, -2, 0, 3, 5, 3, 0, -2],
    arp: [0, 2, 3, 5, 7, 5, 3, 2],
    bassWave: "square",
    arpWave: "square",
    pad: 0.03,
    hat: 0.028,
    cut: 720,
  },
];

function midi(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function degree(scale, step) {
  const n = scale.length;
  const o = Math.floor(step / n);
  const i = ((step % n) + n) % n;
  return scale[i] + o * 12;
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let music = null;
  let sfx = null;
  let noiseBuf = null;
  let timer = null;
  let muted = false;
  let zone = 0;
  let nextNote = 0;
  let stepIndex = 0;
  let started = false;

  try {
    muted = localStorage.getItem("vesper-strait-mute") === "1";
  } catch {
    muted = false;
  }

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.008;
    comp.release.value = 0.22;
    master = ctx.createGain();
    master.gain.value = 0;
    music = ctx.createGain();
    music.gain.value = 0.62;
    sfx = ctx.createGain();
    sfx.gain.value = 0.85;
    music.connect(comp);
    sfx.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    const len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  function applyMute(ramp) {
    if (!master || !ctx) return;
    const now = ctx.currentTime;
    const target = muted ? 0 : 0.72;
    master.gain.cancelScheduledValues(now);
    if (ramp) {
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, target || 0.0001), now + 0.35);
      if (muted) master.gain.setValueAtTime(0, now);
    } else {
      master.gain.setValueAtTime(target, now);
    }
  }

  function tone(freq, dur, type, gain, dest, opts = {}) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(opts.cut || 2200, t);
    if (opts.cutTo) f.frequency.exponentialRampToValueAtTime(Math.max(60, opts.cutTo), t + dur);
    o.type = type;
    o.frequency.setValueAtTime(Math.max(30, freq), t);
    if (opts.freqTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqTo), t + dur * 0.92);
    const peak = Math.max(0.0002, gain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (opts.atk || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, dur));
    o.connect(f);
    f.connect(g);
    g.connect(dest || sfx);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noise(dur, gain, cutoff) {
    if (!ctx || !noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(cutoff, t);
    f.frequency.exponentialRampToValueAtTime(160, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, gain), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(sfx);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function schedule() {
    if (!ctx || !started) return;
    if (nextNote < ctx.currentTime) nextNote = ctx.currentTime + 0.02;
    const z = ZONES[zone % 4];
    const eighth = 60 / z.bpm / 2;
    const horizon = ctx.currentTime + 0.22;
    while (nextNote < horizon) {
      const i = stepIndex % 8;
      const bar = Math.floor(stepIndex / 8);
      if (i % 2 === 0) {
        const semi = z.bass[(i / 2 + (bar % z.bass.length)) % z.bass.length];
        tone(midi(z.root - 12 + semi), eighth * 1.7, z.bassWave, z.bassWave === "square" ? 0.055 : 0.11, music, {
          cut: z.cut,
          atk: 0.012,
        });
      }
      const semi = degree(z.scale, z.arp[i % z.arp.length]);
      tone(midi(z.root + 12 + semi), eighth * 0.42, z.arpWave, z.arpWave === "square" ? 0.028 : 0.045, music, {
        cut: z.cut + 400,
        atk: 0.004,
      });
      if (i === 0) {
        for (const deg of [0, 2, 4]) {
          const f = midi(z.root + degree(z.scale, deg));
          tone(f, eighth * 8 * 0.92, "sine", z.pad, music, { atk: 0.08, cut: 900 });
          tone(f * 1.004, eighth * 8 * 0.92, "sine", z.pad * 0.55, music, { atk: 0.1, cut: 900 });
        }
      }
      if (i % 2 === 1) noise(0.03, z.hat, 5000);
      nextNote += eighth;
      stepIndex += 1;
    }
  }

  function startScheduler() {
    if (timer || !ctx) return;
    nextNote = ctx.currentTime + 0.06;
    schedule();
    timer = setInterval(schedule, 90);
  }

  return {
    get muted() {
      return muted;
    },
    unlock() {
      ensure();
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume();
      const first = !started;
      started = true;
      applyMute(first && !muted);
      startScheduler();
    },
    toggle() {
      muted = !muted;
      try {
        localStorage.setItem("vesper-strait-mute", muted ? "1" : "0");
      } catch {
        /* private mode */
      }
      if (ctx) applyMute(false);
      return muted;
    },
    setZone(z) {
      zone = ((z % 4) + 4) % 4;
      if (!ctx || !music) return;
      const now = ctx.currentTime;
      music.gain.cancelScheduledValues(now);
      music.gain.setValueAtTime(Math.max(0.0001, music.gain.value), now);
      music.gain.linearRampToValueAtTime(0.2, now + 0.12);
      music.gain.linearRampToValueAtTime(0.62, now + 0.55);
    },
    sfx(name) {
      if (!ctx || muted || !started) return;
      if (name === "shot") tone(1180, 0.07, "square", 0.05, sfx, { freqTo: 320, cut: 1800 });
      else if (name === "explode") {
        noise(0.26, 0.16, 1500);
        tone(110, 0.28, "sine", 0.12, sfx, { freqTo: 48 });
      } else if (name === "hit") {
        noise(0.24, 0.22, 900);
        tone(78, 0.32, "sine", 0.22, sfx, { freqTo: 34 });
        const now = ctx.currentTime;
        music.gain.cancelScheduledValues(now);
        music.gain.setValueAtTime(0.2, now);
        music.gain.linearRampToValueAtTime(0.62, now + 0.45);
      } else if (name === "break") {
        tone(720, 0.14, "sine", 0.08, sfx, { freqTo: 180 });
        noise(0.12, 0.08, 2000);
      } else if (name === "near") tone(880, 0.07, "square", 0.035, sfx, { freqTo: 1400, cut: 2400 });
      else if (name === "sonar") tone(420, 0.24, "sine", 0.07, sfx, { freqTo: 1320, cut: 3200 });
      else if (name === "shield") {
        tone(660, 0.12, "sine", 0.07, sfx);
        tone(990, 0.16, "triangle", 0.045, sfx);
      } else if (name === "zone") {
        tone(220, 0.2, "triangle", 0.05, sfx, { freqTo: 440 });
        tone(330, 0.24, "sine", 0.035, sfx);
      } else if (name === "die") {
        noise(0.45, 0.24, 700);
        tone(90, 0.5, "sine", 0.2, sfx, { freqTo: 28 });
        tone(180, 0.35, "triangle", 0.06, sfx, { freqTo: 50 });
      }
    },
  };
}
