// Lost & Found V4.2 — müze müziği: tarayıcıda sentezlenen ud ve kanun (Karplus-Strong telli çalgı modeli).
// Ezgiler bu müze için bestelendi (özgün, telifsiz); makam aralıkları AEU koma değerlerine yakın sentlerle çalınır.
// İsteğe bağlı: assets/music/playlist.json varsa (ör. telifi bitmiş 1920'ler taş plak kayıtları) önce o dosyalar çalınır.

// makam dizileri: tonikten sent olarak 7 derece (8. derece = oktav)
export const MAKAM = {
  hicaz: { ad: 'Hicaz', dizi: [0, 113, 384, 498, 702, 882, 996] },
  ussak: { ad: 'Uşşak', dizi: [0, 181, 294, 498, 702, 792, 996] },
  nihavend: { ad: 'Nihavend', dizi: [0, 204, 294, 498, 702, 792, 1086] },
  rast: { ad: 'Rast', dizi: [0, 204, 384, 498, 702, 906, 1086] },
};

// notasyon: "derece:süre" (süre vuruş), "-" sus; derece 7 = üst oktav, -1 = alt sesler
const P = (s) => s.trim().split(/\s+/).map((t) => { const [d, l] = t.split(':'); return [d === '-' ? null : +d, l === undefined ? 0.5 : +l]; });

export const PIECES = {
  longa: { ad: 'Hicaz Longa', makam: 'hicaz', tonik: 220, tempo: 138, lead: 'kanun', usul: [1, 0, 0.5, 0], bass: true,
    notes: P(`4 3 4 5 4 3 2 3  4 4 3 2 1 2 0:1  7 6 5 6 7 6 5 4  5 4 3 4 3 2 1 0  0 1 2 3 4 3 2 1  2 1 0 1 2 3 4:1  4 5 6 5 4 3 2 1  2 1 0:1.5 -:0.5
      4 4 5 5 6 6 7:1  6 7 6 5 4 5 4 3  4 3 2 3 4 3 2 1  2 3 2 1 0:1 -:1`) },
  ussak: { ad: 'Uşşak Saz Semaisi', makam: 'ussak', tonik: 220, tempo: 84, lead: 'ud', usul: [1, 0, 0.5, 0, 0.6, 0], bass: true,
    notes: P(`3:1 2:0.5 1:0.5 0:1.5 -:0.5  1 2 3 4 3:1 2:1  3 4 5:1 4 3 2:1  1 2 1:1 0:2
      4:1 5:0.5 6:0.5 7:1.5 6:0.5  5 4 5 6 5:1 4:1  3 4 2:1 3 2 1:1  1 0 -1 0 0:2 -:1`) },
  nihavend: { ad: 'Nihavend Sirto', makam: 'nihavend', tonik: 196, tempo: 112, lead: 'kanun', usul: [1, 0, 0.6, 0.4], bass: true,
    notes: P(`4 5 4 3 2 3 4:1  5 6 7:1 6 5 4:1  3 4 3 2 1 2 3:1  2 1 0:1.5 -:0.5
      7 6 5 6 7:1 4:1  5 4 3 4 5:1 2:1  3 2 1 2 3 4 5 6  7:1.5 6:0.5 7:1 -:1`) },
  rast: { ad: 'Rast Peşrev', makam: 'rast', tonik: 196, tempo: 96, lead: 'ud', usul: [1, 0, 0, 0.5, 0.7, 0, 0.5, 0], bass: true,
    notes: P(`0 1 2 3 4:1 3 2  1 2 3:1 2 1 0:1  4 5 6 7 6 5 4:1  5 4 3 2 3:1.5 -:0.5
      7:1 6 5 4 5 6 7  6 5 4 3 4:1 3 2  1 2 3 2 1 0 1 2  0:2 -:1`) },
  taksim: { ad: 'Hicaz Taksim', makam: 'hicaz', tonik: 220, tempo: 62, lead: 'kanun', usul: null, bass: false, rubato: true,
    notes: P(`7:1.5 6:0.5 5:0.5 4:1.5 3:0.5 4:2  2:0.5 3:0.5 4:1 3:0.5 2:0.5 1:1.5 0:2.5 -:1
      4:0.5 5:0.5 6:0.5 7:1 9:1.5 8:0.5 7:2  6:0.5 5:0.5 4:0.5 3:0.5 2:1 1:1 0:3 -:1.5`) },
};

// hangi nesne neyi çalar
export const PLAYLIST = { pikap: ['longa', 'nihavend'], kaset: ['ussak'], radyoteyp: ['ussak', 'rast'], radyo: ['rast', 'ussak', 'nihavend', 'taksim'] };

export class Music {
  constructor(audio) { this.a = audio; this.cache = new Map(); this.files = null; this.cur = {}; this.loadFiles(); }
  async loadFiles() { try { const r = await fetch('assets/music/playlist.json', { cache: 'no-store' }); if (r.ok) this.files = await r.json(); } catch { this.files = null; } }
  get ctx() { return this.a.ctx; }
  // tel modeli: gürültü patlaması + gecikme hattı ortalaması; ud koyu ve yuvarlak, kanun parlak ve çift telli
  pluck(f, inst) { const c = this.ctx, sr = c.sampleRate, ud = inst === 'ud', grp = ud ? 1 : 0.5, L = Math.max(8, Math.round(sr / f - grp)), key = inst + L;
    const rate = (f * (L + grp)) / sr; if (this.cache.has(key)) return { b: this.cache.get(key), rate };
    const dur = ud ? 2.2 : 1.7, b = c.createBuffer(1, Math.floor(sr * dur), sr), d = b.getChannelData(0), q = new Float32Array(L), decay = ud ? 0.9982 : 0.997; let lp = 0;
    for (let k = 0; k < L; k++) { const w = Math.random() * 2 - 1; lp += (w - lp) * (ud ? 0.42 : 0.75); q[k] = lp; }
    let p1 = 0, p2 = 0; for (let i = 0; i < d.length; i++) { const k = i % L, a0 = q[k]; d[i] = a0; /* gecikme: kanun L+0.5, ud L+1 örnek */ q[k] = ud ? decay * (0.25 * a0 + 0.5 * p1 + 0.25 * p2) : decay * 0.5 * (a0 + p1); p2 = p1; p1 = a0; }
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); const g = 0.9 / (peak || 1), fade = Math.floor(sr * 0.08); for (let i = 0; i < d.length; i++) { d[i] *= g; if (i > d.length - fade) d[i] *= (d.length - i) / fade; }
    this.cache.set(key, b); return { b, rate }; }
  hz(P, deg, oct = 0) { const m = MAKAM[P.makam].dizi, o = Math.floor(deg / 7), k = ((deg % 7) + 7) % 7; return P.tonik * Math.pow(2, (m[k] + 1200 * (o + oct)) / 1200); }
  note(dest, f, inst, t, vol, pan = 0) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), pk = this.pluck(f, inst); s.buffer = pk.b; s.playbackRate.value = pk.rate; g.gain.value = vol; let n = s.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; n = g.connect(p); } n.connect(dest); s.start(t);
    if (inst === 'kanun') { const s2 = c.createBufferSource(), g2 = c.createGain(); s2.buffer = s.buffer; s2.playbackRate.value = pk.rate; s2.detune.value = 4; g2.gain.value = vol * 0.55; s2.connect(g2).connect(dest); s2.start(t + 0.004); } }
  drum(dest, t, w) { const a = this.a, c = this.ctx; if (w >= 0.9) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.18); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.24 * w, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(dest); o.start(t); o.stop(t + 0.35); }
    else { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = a.noiseBuf; fl.type = 'bandpass'; fl.frequency.value = 1700; fl.Q.value = 1.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * w, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); s.connect(fl).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + 0.12); } }
  // bir parçayı Audio.loop içinde çalar; dönen nesne {g, stop} Audio'nun durdurma düzenine uyar
  play(name, pieceId, { gain = 0.16, tone = 'vinyl' } = {}) { const a = this.a; if (!a.on || !a.ctx) return null; const P = PIECES[pieceId]; if (!P) return null; this.cur[name] = pieceId;
    a.loop(name, () => { const c = this.ctx, g = c.createGain(); g.gain.value = gain; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = tone === 'radio' ? 2600 : tone === 'tape' ? 5200 : 4200; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = tone === 'radio' ? 320 : 90;
      fl.connect(hp).connect(g); a.out(g, 0.28); const file = this.fileFor(name); if (file) return this.playFile(file, fl, g);
      const beat = 60 / P.tempo; let i = 0, next = a.t + 0.15, b = 0, timer, lap = 0;
      const tick = () => { while (next < a.t + 0.5) { const [d, len] = P.notes[i % P.notes.length]; const sw = P.rubato ? 1 + (Math.random() - 0.5) * 0.18 : 1;
          if (d !== null) { const accent = (b % 2 === 0 ? 1 : 0.8) * (lap % 2 ? 0.92 : 1); this.note(fl, this.hz(P, d, P.lead === 'kanun' ? 1 : 0), P.lead, next, 0.5 * accent, P.lead === 'kanun' ? 0.15 : -0.1);
            if (P.bass && Number.isInteger(b) && b % 4 === 0) this.note(fl, this.hz(P, 0, -1), 'ud', next, 0.26, -0.25); if (P.bass && Number.isInteger(b) && b % 4 === 2) this.note(fl, this.hz(P, 4, -1), 'ud', next, 0.15, -0.25); }
          if (P.usul) { const u = P.usul, k = Math.round(b * 2) % u.length; if (u[k]) this.drum(fl, next, u[k]); }
          next += len * beat * sw; b += len; i++; if (i % P.notes.length === 0) lap++; }
        timer = setTimeout(tick, 120); }; tick();
      return { g, stop: () => clearTimeout(timer) }; });
    return P; }
  fileFor(name) { const k = name === 'vinyl' ? 'pikap' : name === 'tape' ? 'kaset' : name === 'station' ? 'radyo' : name; const L = this.files && this.files[k]; return L && L.length ? L[(this._fi = ((this._fi || 0) + 1)) % L.length] : null; }
  playFile(file, dest, g) { const el = new window.Audio(file.src); el.loop = true; el.crossOrigin = 'anonymous'; try { this.ctx.createMediaElementSource(el).connect(dest); } catch {} el.play().catch(() => {}); this.nowFile = file; return { g, stop: () => { el.pause(); el.src = ''; } }; }
  titleOf(pid) { const P = PIECES[pid]; return P ? `${P.ad} · ${MAKAM[P.makam].ad} makamı · ${P.lead === 'ud' ? 'ud' : 'kanun'} (bu müze için bestelendi)` : ''; }
  radioTitle(k) { return this.titleOf(PLAYLIST.radyo[k % PLAYLIST.radyo.length]); }
  title(name) { const id = this.cur[name], P = PIECES[id]; if (this.nowFile && this.files) return `♪ ${this.nowFile.title}${this.nowFile.credit ? ' · ' + this.nowFile.credit : ''}`; return P ? `♪ ${P.ad} · ${MAKAM[P.makam].ad} makamı · ${P.lead === 'ud' ? 'ud' : 'kanun'} (bu müze için bestelendi)` : ''; }
}
