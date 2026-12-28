/** Original synthesized booth audio. No samples, no third-party recordings. */

let ctx = null;
let muted = false;
let master = null;

function ensure() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(ctx.destination);
  return ctx;
}

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = Boolean(next);
  if (master) master.gain.value = muted ? 0 : 0.22;
  return muted;
}

export function unlockAudio() {
  const audio = ensure();
  if (audio && audio.state === "suspended") audio.resume();
}

function tone({ freq, dur, type = "sine", gain = 0.2, slide = 0, delay = 0 }) {
  const audio = ensure();
  if (!audio || muted) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp);
  amp.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain) {
  const audio = ensure();
  if (!audio || muted) return;
  const length = Math.floor(audio.sampleRate * dur);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = audio.createBufferSource();
  const amp = audio.createGain();
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  src.buffer = buffer;
  amp.gain.value = gain;
  src.connect(filter);
  filter.connect(amp);
  amp.connect(master);
  src.start();
}

export const sfx = {
  tap() {
    tone({ freq: 420, dur: 0.06, type: "triangle", gain: 0.08 });
  },
  call() {
    tone({ freq: 620, dur: 0.09, type: "sine", gain: 0.1 });
    tone({ freq: 880, dur: 0.12, type: "sine", gain: 0.08, delay: 0.07 });
  },
  hold(wardId) {
    if (wardId === "bulwark") {
      tone({ freq: 140, dur: 0.16, type: "triangle", gain: 0.14 });
      tone({ freq: 220, dur: 0.18, type: "sine", gain: 0.1, delay: 0.04 });
      tone({ freq: 330, dur: 0.22, type: "triangle", gain: 0.08, delay: 0.08 });
      return;
    }
    if (wardId === "flare") {
      tone({ freq: 660, dur: 0.1, type: "sine", gain: 0.1 });
      tone({ freq: 880, dur: 0.12, type: "sine", gain: 0.1, delay: 0.05 });
      tone({ freq: 1174, dur: 0.18, type: "triangle", gain: 0.08, delay: 0.1 });
      return;
    }
    tone({ freq: 300, dur: 0.08, type: "square", gain: 0.06 });
    noiseBurst(0.1, 0.06);
    tone({ freq: 480, dur: 0.12, type: "triangle", gain: 0.08, delay: 0.05 });
  },
  miss() {
    tone({ freq: 180, dur: 0.18, type: "sawtooth", gain: 0.08, slide: -60 });
    noiseBurst(0.12, 0.05);
  },
  wave() {
    tone({ freq: 196, dur: 0.22, type: "square", gain: 0.05 });
    tone({ freq: 294, dur: 0.28, type: "triangle", gain: 0.08, delay: 0.08 });
  },
  tick() {
    tone({ freq: 740, dur: 0.05, type: "square", gain: 0.04 });
  },
  end() {
    tone({ freq: 392, dur: 0.2, type: "triangle", gain: 0.1 });
    tone({ freq: 523, dur: 0.24, type: "triangle", gain: 0.1, delay: 0.12 });
    tone({ freq: 659, dur: 0.36, type: "sine", gain: 0.12, delay: 0.24 });
  },
  start() {
    tone({ freq: 330, dur: 0.1, type: "triangle", gain: 0.08 });
    tone({ freq: 494, dur: 0.16, type: "sine", gain: 0.1, delay: 0.08 });
  },
};
