// Lost & Found V2 — ses: tamamı tarayıcıda sentezlenen ortam sesleri ve nesne sesleri (dış dosya yok)
import { Music, PLAYLIST } from './music.js';
export class Audio {
  constructor() { this.on = false; this.ctx = null; this.loops = {}; this.vol = 0.8; }
  async start(enabled = true) {
    this.on = enabled; if (!enabled) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.on = false; return; }
    const c = this.ctx; this.master = c.createGain(); this.master.gain.value = this.vol; this.comp = c.createDynamicsCompressor(); this.master.connect(this.comp).connect(c.destination);
    this.rev = c.createConvolver(); this.rev.buffer = this.impulse(2.4, 2.6); this.revG = c.createGain(); this.revG.gain.value = 0.22; this.rev.connect(this.revG).connect(this.master);
    this.noiseBuf = this.noise(2.5); this.music = new Music(this); if (c.state === 'suspended') await c.resume();
  }
  setEnabled(v) { this.on = v; if (!this.ctx) { if (v) this.start(true); return; } this.master.gain.setTargetAtTime(v ? this.vol : 0, this.ctx.currentTime, 0.15); if (v && this.ctx.state === 'suspended') this.ctx.resume(); }
  get t() { return this.ctx.currentTime; }
  noise(sec) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 2.5; } return b; }
  impulse(sec, decay) { const c = this.ctx, len = c.sampleRate * sec, b = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); } return b; }
  out(node, wet = 0.15) { node.connect(this.master); if (wet) { const g = this.ctx.createGain(); g.gain.value = wet; node.connect(g).connect(this.rev); } return node; }
  env(g, t, a, peak, d, sus = 0) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + d); }
  osc(type, f, t, dur, peak, { a = 0.005, wet = 0.15, detune = 0, filter = null } = {}) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune; let n = o.connect(g); if (filter) { const fl = c.createBiquadFilter(); fl.type = filter[0]; fl.frequency.value = filter[1]; fl.Q.value = filter[2] || 0.7; g.connect(fl); n = fl; } this.out(n, wet); this.env(g, t, a, peak, dur); o.start(t); o.stop(t + a + dur + 0.05); return o; }
  burst(t, dur, peak, type = 'bandpass', f = 2000, q = 1, wet = 0.1) { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(g); this.out(g, wet); this.env(g, t, 0.002, peak, dur); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return { s, fl, g }; }
  loop(name, build) { if (!this.on || !this.ctx || this.loops[name]) return; this.loops[name] = build(); }
  stop(name, fade = 0.6) { const L = this.loops[name]; if (!L) return; delete this.loops[name]; try { L.g.gain.setTargetAtTime(0, this.t, fade / 3); setTimeout(() => L.stop && L.stop(), fade * 1000 + 100); } catch {} }
  stopAll(fade = 0.6) { for (const k of Object.keys(this.loops)) this.stop(k, fade); }
  bed(name, { type = 'lowpass', f = 600, q = 0.6, gain = 0.05, wet = 0.2, lfo = 0 } = {}) { this.loop(name, () => { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(g); this.out(g, wet); g.gain.value = 0; g.gain.setTargetAtTime(gain, this.t, 0.6); let l; if (lfo) { l = c.createOscillator(); const lg = c.createGain(); l.frequency.value = lfo; lg.gain.value = f * 0.35; l.connect(lg).connect(fl.frequency); l.start(); } s.start(); return { g, stop: () => { s.stop(); l && l.stop(); } }; }); }
  // ---- müzik: özgün, kasetten çalıyormuş gibi titreyen elektrik piyano melodisi ----
  melody(name, { notes, tempo = 84, wow = 0.004, type = 'tape', gain = 0.09 } = {}) {
    this.loop(name, () => { const c = this.ctx, g = c.createGain(); g.gain.value = gain; this.out(g, 0.25); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.55; lg.gain.value = wow * 1200; lfo.connect(lg); lfo.start();
      const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = type === 'radio' ? 2200 : type === 'vinyl' ? 3200 : 4200; flt.connect(g); let stopAt = Infinity, timer; const beat = 60 / tempo; let i = 0, next = this.t + 0.1;
      const tick = () => { while (next < this.t + 0.4) { const [n, len] = notes[i % notes.length]; if (n !== null) { const f = 220 * Math.pow(2, n / 12); for (const [h, a, tp] of [[1, 1, 'sine'], [2, 0.22, 'triangle'], [3, 0.06, 'sine']]) { const o = c.createOscillator(), og = c.createGain(); o.type = tp; o.frequency.value = f * h; lg.connect(o.detune); o.connect(og).connect(flt); og.gain.setValueAtTime(0.0001, next); og.gain.linearRampToValueAtTime(0.35 * a, next + 0.012); og.gain.exponentialRampToValueAtTime(0.0001, next + len * beat * 1.6 + 0.2); o.start(next); o.stop(next + len * beat * 1.6 + 0.3); } }
          next += len * beat; i++; } timer = setTimeout(tick, 120); }; tick();
      return { g, stop: () => { clearTimeout(timer); lfo.stop(); } }; });
  }
  // sahne sesleri
  scene(id) { if (!this.on || !this.ctx) return;
    if (id === 's1') { this.bed('room', { f: 380, gain: 0.03 }); this.clock(); this.chirps(0.12); }
    if (id === 's2') { this.bed('hiss', { type: 'highpass', f: 5200, gain: 0.012, wet: 0 }); this.melody('tape', { notes: TUNE_A, tempo: 78 }); }
    if (id === 's3') { this.stop('clock'); }
    if (id === 's4') { this.stop('room'); this.stop('hiss', 1.5); this.bed('wind', { f: 520, gain: 0.05, lfo: 0.08 }); this.chirps(0.6); }
    if (id === 's5') { this.stop('tape', 3); this.bed('dusk', { f: 260, gain: 0.025 }); }
    if (id === 'museum') { this.stopAll(1.2); setTimeout(() => this.bed('hall', { f: 300, gain: 0.025, wet: 0.5 }), 900); }
  }
  clock() { this.loop('clock', () => { let alive = true, k = 0; const tick = () => { if (!alive) return; const t = this.t; this.burst(t, 0.025, k % 2 ? 0.05 : 0.07, 'bandpass', k % 2 ? 2400 : 3100, 6, 0.3); k++; setTimeout(tick, 900); }; tick(); return { g: this.ctx.createGain(), stop: () => (alive = false) }; }); }
  chirps(rate) { this.loop('birds', () => { let alive = true; const go = () => { if (!alive) return; if (Math.random() < rate) { const t = this.t, f = 3800 + Math.random() * 1400; for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { const o = this.osc('sine', f, t + i * 0.09, 0.06, 0.02, { wet: 0.4 }); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + i * 0.09 + 0.05); } } setTimeout(go, 400); }; go(); return { g: this.ctx.createGain(), stop: () => (alive = false) }; }); }
  fx(name, p = {}) { if (!this.on || !this.ctx) return; const t = this.t, c = this.ctx;
    switch (name) {
      case 'key': this.burst(t, 0.03, 0.4, 'bandpass', 1800, 2, 0.05); this.osc('square', 120, t, 0.05, 0.05, { filter: ['lowpass', 600] }); break;
      case 'crack': this.burst(t, 0.09, 0.5, 'bandpass', 1400, 1.5, 0.1); this.burst(t + 0.03, 0.05, 0.3, 'highpass', 3000, 1, 0.1); this.osc('sine', 90, t, 0.12, 0.2); break;
      case 'paper': for (let i = 0; i < 5; i++) this.burst(t + i * 0.07, 0.12, 0.08, 'bandpass', 2500 + i * 300, 0.8, 0.2); break;
      case 'clack': this.osc('sine', 3600, t, 0.05, 0.25, { wet: 0.2 }); this.osc('sine', 5200, t + 0.003, 0.03, 0.12); break;
      case 'whirr': { const o = this.osc('sawtooth', 160, t, 3.5, 0.025, { a: 0.2, filter: ['lowpass', 700], wet: 0.1 }); o.frequency.linearRampToValueAtTime(70, t + 3.6); break; }
      case 'lamp': this.osc('sine', 50, t, 1.5, 0.03, { a: 0.3 }); break;
      case 'door': { for (let i = 0; i < 3; i++) { const o = this.osc('sawtooth', 180 + i * 40, t + i * 0.2, 0.5, 0.03, { filter: ['bandpass', 900, 8], wet: 0.4 }); o.frequency.linearRampToValueAtTime(260 + i * 30, t + i * 0.2 + 0.5); } this.bed('glow', { f: 200, gain: 0.04, wet: 0.6 }); setTimeout(() => this.stop('glow', 2), 2200); break; }
      case 'click': this.burst(t, 0.02, 0.25, 'bandpass', 2600, 3, 0); break;
      case 'pulse': this.burst(t, 0.018, 0.35, 'bandpass', 1500, 4, 0.05); this.osc('square', 300, t, 0.012, 0.03); break;
      case 'ratchet': for (let i = 0; i < (p.n || 6); i++) this.burst(t + i * 0.035, 0.012, 0.12, 'bandpass', 3200, 6, 0); break;
      case 'coin': [1, 2.76, 5.4, 8.9].forEach((h, i) => this.osc('sine', 1450 * h, t + 0.002 * i, 0.5 / (i + 1), 0.08 / (i + 1), { wet: 0.25 })); break;
      case 'pour': { const n = this.burst(t, 2.2, 0.12, 'bandpass', 900, 3, 0.2); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 9; lg.gain.value = 500; l.connect(lg).connect(n.fl.frequency); l.start(t); l.stop(t + 2.3); break; }
      case 'tear': this.burst(t, 0.35, 0.25, 'highpass', 1800, 0.7, 0.1); break;
      case 'glass': [1, 2.32, 4.25].forEach((h, i) => this.osc('sine', 2100 * h, t, 1.2 / (i + 1), 0.05 / (i + 1), { wet: 0.4 })); break;
      case 'crt': this.osc('sine', 60, t, 0.25, 0.12); this.burst(t + 0.05, 0.9, 0.05, 'highpass', 6000, 0.7, 0); break;
      case 'thump': this.osc('sine', 70, t, 0.18, 0.25); break;
      case 'flame': this.burst(t, 0.4, 0.06, 'lowpass', 500, 0.5, 0.1); break;
      case 'drop': this.osc('sine', 1900, t, 0.08, 0.1); this.burst(t + 0.02, 0.05, 0.1, 'bandpass', 3000, 3, 0.1); break;
    }
  }
  // nesne sesleri (sürekli)
  // V4.2: kaset, pikap ve radyo artık sentez ud/kanun ile makam ezgileri çalar (music.js)
  tape(play, which = 'kaset') { if (play) { this.bed('hiss', { type: 'highpass', f: 5200, gain: 0.012, wet: 0 }); if (this.music) this.music.play('tape', PLAYLIST[which][0], { tone: 'tape', gain: 0.17 }); } else { this.stop('tape', 0.2); this.stop('hiss', 0.2); } }
  vinyl(play) { if (play) { const L = PLAYLIST.pikap; this._rec = ((this._rec ?? -1) + 1) % L.length; if (this.music) this.music.play('vinyl', L[this._rec], { tone: 'vinyl', gain: 0.17 }); this.loop('crackle', () => { let alive = true; const go = () => { if (!alive) return; for (let i = 0; i < 4; i++) if (Math.random() < 0.5) this.burst(this.t + Math.random() * 0.1, 0.004, 0.06 + Math.random() * 0.08, 'highpass', 2500, 1, 0); setTimeout(go, 100); }; go(); return { g: this.ctx.createGain(), stop: () => (alive = false) }; }); } else { this.stop('vinyl', 0.4); this.stop('crackle', 0.1); } }
  radio(on, signal = 0, station = 0, speech = false) { if (!on) { this.stop('static', 0.3); this.stop('station', 0.3); this.stop('hum', 0.5); this._st = null; return; } this.loop('hum', () => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 100; g.gain.value = 0.006; o.connect(g); this.out(g, 0); o.start(); return { g, stop: () => o.stop() }; });
    this.bed('static', { type: 'bandpass', f: 1800, q: 0.4, gain: 0.0, wet: 0 }); const pid = PLAYLIST.radyo[station % PLAYLIST.radyo.length];
    if (this._st !== pid) { this.stop('station', 0.15); this._st = pid; setTimeout(() => { if (this._st === pid && this.music) { this.music.play('station', pid, { tone: 'radio', gain: 0.0001 }); } }, 180); }
    if (this.loops.static) this.loops.static.g.gain.setTargetAtTime(0.05 * (1 - signal), this.t, 0.08); if (this.loops.station) this.loops.station.g.gain.setTargetAtTime((speech ? 0.035 : 0.18) * signal, this.t, 0.1); }
  dialTone(on) { if (on) this.loop('dial', () => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 425; g.gain.value = 0.04; o.connect(g); this.out(g, 0); o.start(); return { g, stop: () => o.stop() }; }); else this.stop('dial', 0.05); }
  ringback(on) { if (on) this.loop('ring', () => { let alive = true; const go = () => { if (!alive) return; this.osc('sine', 425, this.t, 1.0, 0.04, { a: 0.01, wet: 0 }); setTimeout(go, 4000); }; go(); return { g: this.ctx.createGain(), stop: () => (alive = false) }; }); else this.stop('ring', 0.05); }
}
// özgün melodiler (A tabanına göre yarım ses, uzunluk vuruş): hicaz esintili, nostaljik
const TUNE_A = [[0, 1], [1, 0.5], [4, 0.5], [5, 1], [4, 0.5], [1, 0.5], [0, 1.5], [null, 0.5], [-2, 0.5], [0, 0.5], [1, 1], [4, 1], [1, 0.5], [0, 0.5], [-2, 2], [5, 1], [7, 0.5], [8, 0.5], [7, 1], [5, 0.5], [4, 0.5], [5, 1.5], [null, 0.5], [4, 0.5], [1, 0.5], [0, 1], [1, 0.5], [-2, 0.5], [0, 2.5], [null, 1]];
const TUNE_B = [[7, 0.5], [9, 0.5], [12, 1], [11, 0.5], [9, 0.5], [7, 1], [4, 1], [5, 0.5], [7, 0.5], [9, 1], [7, 0.5], [5, 0.5], [4, 2], [2, 0.5], [4, 0.5], [5, 1], [7, 1], [9, 0.5], [7, 0.5], [5, 0.5], [4, 0.5], [2, 1], [0, 2], [null, 1]];
const TUNE_C = [[0, 1.5], [3, 0.5], [5, 1], [7, 1], [8, 1.5], [7, 0.5], [5, 1], [3, 1], [2, 1.5], [3, 0.5], [5, 1], [3, 1], [2, 2], [null, 1], [0, 1], [2, 1], [3, 2], [null, 1]];
