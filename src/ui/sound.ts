/** All sound is made here from simple waves. There are no audio files. Muted until the player turns it on. */
import { useProgress } from '../store/progress';

let ctx: AudioContext | null = null;
let tune: ReturnType<typeof setInterval> | null = null;
const audio = () => (ctx ??= new AudioContext());
function note(freq: number, at: number, len: number, type: OscillatorType = 'triangle', vol = 0.12, slide = 1) {
  const c = audio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
function noise(at: number, len: number, vol: number, low: number) {
  const c = audio(), buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = low; g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination);
  s.start(c.currentTime + at);
}
const FX = {
  tap: () => note(520, 0, 0.06, 'square', 0.03),
  run: () => { note(220, 0, 0.25, 'sawtooth', 0.05, 2); note(330, 0.12, 0.2, 'sawtooth', 0.04, 1.6); },
  same: () => { note(523, 0, 0.14); note(659, 0.1, 0.2); },
  crack: () => { noise(0, 0.35, 0.5, 2600); note(110, 0, 0.4, 'square', 0.12, 0.4); note(880, 0.05, 0.25, 'sawtooth', 0.05, 0.5); },
  stamp: () => { noise(0, 0.12, 0.6, 500); note(80, 0, 0.18, 'sine', 0.3, 0.6); },
  wrong: () => { note(300, 0, 0.2, 'triangle', 0.1, 0.7); note(210, 0.16, 0.3, 'triangle', 0.1, 0.7); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.35)),
  hoot: () => { note(392, 0, 0.18, 'sine', 0.14, 0.9); note(330, 0.24, 0.4, 'sine', 0.14, 0.9); },
  lamp: () => note(988, 0, 0.12, 'sine', 0.08),
};
export function sfx(name: keyof typeof FX) {
  if (useProgress.getState().settings.muted) return;
  try { FX[name](); } catch { /* no sound on this device */ }
}
const LINE = [262, 311, 392, 466, 392, 311, 233, 294, 349, 440, 349, 294];
export function music(on: boolean) {
  if (tune) { clearInterval(tune); tune = null; }
  if (!on) return;
  let i = 0;
  tune = setInterval(() => {
    if (document.hidden) return;
    try { note(LINE[i % LINE.length]!, 0, 0.5, 'triangle', 0.03); if (i % 4 === 0) note(LINE[i % LINE.length]! / 2, 0, 1.1, 'sine', 0.05); } catch { /* no sound */ }
    i++;
  }, 420);
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
export function speak(text: string) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' minus ').replace(/²/g, ' squared ').replace(/³/g, ' cubed ').replace(/√/g, ' square root of ').replace(/=/g, ' equals '));
  u.lang = 'en';
  u.rate = 0.92;
  speechSynthesis.speak(u);
}
