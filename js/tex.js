// Lost & Found V2 — prosedürel doku üreticileri (lisans sorunu olmayan, tarayıcıda üretilen PBR dokular)
import * as THREE from 'three';

const cache = new Map();
export const memo = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function tex(c, { srgb = true, rep = [1, 1], wrap = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]); t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export function rng(seed = 1) { let s = (seed * 2654435761) >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const hex = (h) => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; };
const mix = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function noise2(seed, size = 256) {
  const r = rng(seed), g = new Float32Array(size * size); for (let i = 0; i < g.length; i++) g[i] = r(); const m = size - 1;
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = g[(yi & m) * size + (xi & m)], b = g[(yi & m) * size + ((xi + 1) & m)], c = g[((yi + 1) & m) * size + (xi & m)], d = g[((yi + 1) & m) * size + ((xi + 1) & m)];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
}
export function fbm(seed) { const n = noise2(seed); return (x, y, o = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); t += a; f *= 2; a *= 0.5; } return s / t; }; }

// yükseklik → normal haritası (döşenebilir)
export function normalFrom(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function field(w, h, fn) { // fn(u,v) → [r,g,b,height]
  const c = cv(w, h), hc = cv(w, h), g = c.getContext('2d'), gh = hc.getContext('2d'), im = g.createImageData(w, h), ih = gh.createImageData(w, h), d = im.data, e = ih.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = fn(x / w, y / h, x, y), i = (y * w + x) * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255; e[i] = e[i + 1] = e[i + 2] = Math.max(0, Math.min(255, o[3] * 255)); e[i + 3] = 255; }
  g.putImageData(im, 0, 0); gh.putImageData(ih, 0, 0); return { c, hc };
}

/* ---- AHŞAP (damarlı, isteğe bağlı tahta derzleri) ---- */
export function wood({ base = '#5a3820', dark = '#321e10', light = '#8a5c36', rings = 18, seed = 3, planks = 0, size = 512, rep = [1, 1], gloss = 0.45 } = {}) {
  return memo('wood' + [base, dark, light, rings, seed, planks, size].join(), () => {
    const f = fbm(seed), A = hex(dark), B = hex(light), C = hex(base), r = rng(seed + 9), tint = Array.from({ length: 64 }, () => 0.85 + r() * 0.3);
    const { c, hc } = field(size, size, (u, v) => {
      const pi = planks ? Math.floor(v * planks) : 0, pv = planks ? (v * planks) % 1 : 0.5;
      const n = f(u * 4 + pi * 7.3, v * 16, 4), ring = 0.5 + 0.5 * Math.sin((v * rings + n * 4 + pi * 1.7) * Math.PI * 2), fine = f(u * 64, v * 300 + pi * 5, 2);
      let t = ring * 0.55 + fine * 0.45, k = planks ? tint[pi % 64] : 1; const gap = planks ? sm(0.0, 0.035, pv) * sm(1.0, 0.965, pv) : 1;
      const col = [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)].map((x, j) => (x * 0.6 + C[j] * 0.4) * k * (0.35 + 0.65 * gap));
      return [col[0], col[1], col[2], t * 0.6 + gap * 0.4];
    });
    const map = tex(c, { rep }), nrm = tex(normalFrom(hc, 1.2), { srgb: false, rep });
    return { map, normalMap: nrm, roughness: gloss };
  });
}

/* ---- KÂĞIT (lifli) ---- */
export function paperCanvas(w, h, { base = '#efe6d2', seed = 5, age = 0.25 } = {}) {
  const f = fbm(seed), B = hex(base), { c } = field(w, h, (u, v) => { const n = f(u * 6 * w / 512, v * 6 * h / 512, 5), k = 1 - age * 0.25 + n * age * 0.35; return [B[0] * k, B[1] * k, B[2] * (k - age * 0.06), 0]; });
  const g = c.getContext('2d'), r = rng(seed); g.globalAlpha = 0.08; g.strokeStyle = '#7a6a50';
  for (let i = 0; i < w * h / 900; i++) { const x = r() * w, y = r() * h, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a + 0.6) * 12, y + Math.sin(a + 0.6) * 12); g.lineWidth = 0.6; g.stroke(); }
  g.globalAlpha = 1; return c;
}

/* ---- TRAVERTEN ---- */
export function travertine({ size = 1024, seed = 11, tile = [2, 4], rep = [1, 1] } = {}) {
  return memo('trav' + [size, seed, tile].join(), () => {
    const f = fbm(seed), f2 = fbm(seed + 5), f3 = fbm(seed + 9), A = hex('#e6dccb'), B = hex('#d3c4a8'), C = hex('#c2ae8c'), D = hex('#9b8a6e'), r = rng(seed);
    const { c, hc } = field(size, size, (u, v) => {
      const warp = f2(u * 3, v * 3, 3) * 5, band = f(u * 1.5, v * 26 + warp, 4), t = sm(0.3, 0.7, band), fine = f3(u * 90, v * 30, 2), cloud = f2(u * 6, v * 6, 4);
      let col = [0, 1, 2].map((j) => mix(mix(A[j], B[j], t), C[j], sm(0.62, 0.85, band) * 0.6) * (0.95 + fine * 0.07 + (cloud - 0.5) * 0.06));
      let hgt = 0.75 + fine * 0.05; const tu = (u * tile[0]) % 1, tv = (v * tile[1]) % 1, gu = Math.min(tu, 1 - tu) / tile[0], gv = Math.min(tv, 1 - tv) / tile[1], grout = Math.min(gu, gv);
      if (grout < 0.0011) { col = col.map((x, j) => mix(D[j], x, 0.35)); hgt = 0.45; }
      return [col[0], col[1], col[2], hgt];
    });
    const g = c.getContext('2d'), gh = hc.getContext('2d');
    for (let i = 0; i < 1400; i++) { // gözenekler: bant yönünde uzamış, yumuşak kenarlı
      const x = r() * size, y = r() * size, rx = (0.6 + r() * 3.2) * size / 1024 * (r() < 0.08 ? 3 : 1), ry = rx * (0.22 + r() * 0.25);
      for (const [ctx, a, rgb] of [[g, 0.22 + r() * 0.25, '125,104,74'], [gh, 0.8, '40,40,40']]) { const gr = ctx.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = gr; ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y); ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2); ctx.restore(); }
    }
    return { map: tex(c, { rep }), normalMap: tex(normalFrom(hc, 0.9), { srgb: false, rep }) };
  });
}

/* ---- DUVAR: yağlı boya alt kısım, rulo desen bandı, açık üst kısım (taban → tavan) ---- */
export function wallPaint({ lower = '#6f7a63', upper = '#d9cfb8', band = '#55604b', seed = 21 } = {}) {
  return memo('wall' + lower + upper, () => {
    const w = 1024, h = 1024, f = fbm(seed), L = hex(lower), U = hex(upper), BD = hex(band), split = 1 - 1.05 / 2.8, bt = 1 - 1.22 / 2.8;
    const { c } = field(w, h, (u, v) => { const n = f(u * 8, v * 8, 5), stain = f(u * 2 + 3, v * 2, 3); const below = v > split; const B = below ? L : U, k = 0.95 + n * 0.1 - (below ? 0 : sm(0.55, 0.9, stain) * 0.06); return [B[0] * k, B[1] * k, B[2] * k, 0]; });
    const g = c.getContext('2d'), y0 = bt * h, y1 = split * h, step = 64;
    g.fillStyle = `rgb(${BD})`; g.globalAlpha = 0.7;
    for (let x = 0; x < w; x += step) { // şablon motif: lale ve kıvrım
      const cx = x + step / 2, cy = (y0 + y1) / 2, s = (y1 - y0) * 0.42;
      g.beginPath(); g.ellipse(cx, cy - s * 0.15, s * 0.28, s * 0.5, 0, 0, 6.283); g.fill();
      g.beginPath(); g.ellipse(cx - s * 0.35, cy + s * 0.1, s * 0.22, s * 0.38, -0.7, 0, 6.283); g.fill();
      g.beginPath(); g.ellipse(cx + s * 0.35, cy + s * 0.1, s * 0.22, s * 0.38, 0.7, 0, 6.283); g.fill();
      g.fillRect(x + 4, y0 + 2, step - 8, 2); g.fillRect(x + 4, y1 - 4, step - 8, 2);
      g.beginPath(); g.arc(x, cy, s * 0.12, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1; g.fillStyle = 'rgba(40,40,30,.35)'; g.fillRect(0, y1 - 1, w, 3);
    return tex(c, { rep: [1, 1] });
  });
}

/* ---- PARKE (balıksırtı) ---- */
export function parquet({ size = 1024, seed = 31 } = {}) {
  return memo('parq', () => {
    const c = cv(size, size), g = c.getContext('2d'), r = rng(seed), wd = wood({ base: '#7a4a28', dark: '#4a2c16', light: '#a06a3c', rings: 9, seed: 4, size: 256 });
    const img = wd.map.image, pw = size / 16, pl = size / 4;
    g.fillStyle = '#2b1a0e'; g.fillRect(0, 0, size, size);
    for (let row = -2; row < 18; row++) for (let col = -2; col < 10; col++) {
      for (let k = 0; k < 2; k++) {
        g.save(); const x = col * pl * 0.5 + (k ? pw : 0), y = row * pw * 2 + col * pw * 2 * 0.5 + (k ? 0 : 0);
        g.translate(x, y); g.rotate(k ? Math.PI / 4 : -Math.PI / 4); g.globalAlpha = 0.8 + r() * 0.2;
        g.filter = `brightness(${0.82 + r() * 0.36})`; g.drawImage(img, r() * 128, r() * 128, 128, 32, 0, 0, pl * 0.72, pw * 1.0); g.restore();
      }
    }
    g.filter = 'none'; return tex(c, { rep: [3, 3] });
  });
}

/* ---- KİLİM (yün, geometrik motifler) ---- */
export function kilim({ w = 1024, h = 700, seed = 41 } = {}) {
  return memo('kilim', () => {
    const c = cv(w, h), g = c.getContext('2d'), P = { bordo: '#7a3328', koyu: '#2e1f19', zeytin: '#5c6a4c', krem: '#e8dcc2', hardal: '#b98a3a', lacivert: '#2f3b55' };
    g.fillStyle = P.bordo; g.fillRect(0, 0, w, h);
    const border = 70; g.fillStyle = P.koyu; g.fillRect(0, 0, w, border); g.fillRect(0, h - border, w, border); g.fillRect(0, 0, border, h); g.fillRect(w - border, 0, border, h);
    g.fillStyle = P.hardal; for (let x = 0; x < w; x += 28) { for (const y of [8, h - 30]) { g.beginPath(); g.moveTo(x, y + 22); g.lineTo(x + 14, y); g.lineTo(x + 28, y + 22); g.fill(); } }
    for (let y = 0; y < h; y += 28) { for (const x of [8, w - 30]) { g.beginPath(); g.moveTo(x + 22, y); g.lineTo(x, y + 14); g.lineTo(x + 22, y + 28); g.fill(); } }
    const med = (cx, cy, s, a, b) => { // göz motifli madalyon + koçboynuzu
      g.fillStyle = a; g.beginPath(); g.moveTo(cx, cy - s); g.lineTo(cx + s * 0.75, cy); g.lineTo(cx, cy + s); g.lineTo(cx - s * 0.75, cy); g.fill();
      g.fillStyle = b; g.beginPath(); g.moveTo(cx, cy - s * 0.62); g.lineTo(cx + s * 0.46, cy); g.lineTo(cx, cy + s * 0.62); g.lineTo(cx - s * 0.46, cy); g.fill();
      g.fillStyle = a; g.fillRect(cx - s * 0.12, cy - s * 0.12, s * 0.24, s * 0.24);
      g.strokeStyle = a; g.lineWidth = s * 0.09; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * s * 0.4, cy + sy * s * 0.55); g.lineTo(cx + sx * s * 0.75, cy + sy * s * 0.55); g.lineTo(cx + sx * s * 0.75, cy + sy * s * 0.3); g.stroke(); }
    };
    med(w * 0.3, h / 2, h * 0.3, P.krem, P.zeytin); med(w * 0.7, h / 2, h * 0.3, P.krem, P.lacivert); med(w * 0.5, h / 2, h * 0.17, P.hardal, P.koyu);
    for (const x of [w * 0.15, w * 0.85]) for (const y of [h * 0.28, h * 0.72]) med(x, y, h * 0.08, P.hardal, P.krem);
    // dokuma izi ve yün tüyü
    const f = fbm(seed), im = g.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = 0.86 + (y % 3 === 0 ? -0.06 : 0.03) + f(x / 64, y / 64, 3) * 0.2; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    g.putImageData(im, 0, 0); return tex(c, { wrap: false });
  });
}

/* ---- DANTEL: perde (döşenebilir) ve yuvarlak örtü ---- */
export function laceTile({ size = 256 } = {}) {
  return memo('lace', () => {
    const c = cv(size, size), g = c.getContext('2d'); g.clearRect(0, 0, size, size);
    g.strokeStyle = 'rgba(255,252,244,.55)'; g.lineWidth = 1; // tül ağı
    for (let i = -size; i < size * 2; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + size, size); g.stroke(); g.beginPath(); g.moveTo(i, size); g.lineTo(i + size, 0); g.stroke(); }
    g.strokeStyle = 'rgba(255,252,244,.95)'; g.fillStyle = 'rgba(255,252,244,.9)';
    const flower = (cx, cy, s) => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.ellipse(0, -s * 0.55, s * 0.18, s * 0.42, 0, 0, 6.283); g.lineWidth = 2.2; g.stroke(); g.restore(); } g.beginPath(); g.arc(cx, cy, s * 0.16, 0, 6.283); g.fill(); g.beginPath(); g.arc(cx, cy, s * 1.05, 0, 6.283); g.lineWidth = 1.4; g.stroke(); };
    for (const [x, y] of [[0, 0], [size, 0], [0, size], [size, size], [size / 2, size / 2]]) flower(x, y, size * 0.2);
    for (const [x, y] of [[size / 2, 0], [0, size / 2], [size, size / 2], [size / 2, size]]) { g.beginPath(); g.arc(x, y, size * 0.08, 0, 6.283); g.lineWidth = 2; g.stroke(); }
    const t = tex(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
export function doily({ size = 1024, color = 'rgba(250,246,236,.97)' } = {}) {
  return memo('doily' + size, () => {
    const c = cv(size, size), g = c.getContext('2d'), cx = size / 2, R = size / 2 - 6, sc = size / 1024;
    g.fillStyle = color; g.beginPath(); g.arc(cx, cx, R, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    const ring = (r, n, rad, rot = 0, rx = 1) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + rot; g.save(); g.translate(cx + Math.cos(a) * r, cx + Math.sin(a) * r); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rad * rx, rad, 0, 0, 6.283); g.fill(); g.restore(); } };
    ring(R * 0.08, 8, 4.5 * sc, 0, 1.6); ring(R * 0.16, 14, 5 * sc, 0.26, 2.0); ring(R * 0.25, 32, 3.6 * sc); ring(R * 0.34, 24, 7 * sc, 0.17, 1.8); ring(R * 0.43, 48, 3.4 * sc, 0.09); ring(R * 0.52, 36, 7 * sc, 0, 2.2); ring(R * 0.61, 64, 3.5 * sc); ring(R * 0.7, 48, 6 * sc, 0.09, 1.6); ring(R * 0.79, 80, 3.2 * sc); ring(R * 0.87, 56, 5.5 * sc, 0.05, 1.7);
    for (let k = 0; k < 120; k++) { const a = k / 120 * 6.283; g.beginPath(); g.arc(cx + Math.cos(a) * R * 1.0, cx + Math.sin(a) * R * 1.0, 6 * sc, 0, 6.283); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(205,196,178,.55)'; g.lineWidth = 1.2; for (const r of [0.3, 0.53, 0.75, 0.94]) { g.beginPath(); g.arc(cx, cx, R * r, 0, 6.283); g.stroke(); }
    return tex(c, { wrap: false });
  });
}

/* ---- ARNAVUT KALDIRIMI (uzak zemin için renk + normal) ---- */
export function cobbles({ size = 512, seed = 51, rep = [1, 1] } = {}) {
  return memo('cob' + rep, () => {
    const r = rng(seed), G = 8, pts = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([(i + 0.15 + r() * 0.7) / G, (j + 0.15 + r() * 0.7) / G, 0.75 + r() * 0.5]);
    const f = fbm(seed), S = hex('#aaa294'), S2 = hex('#7b746a');
    const { c, hc } = field(size, size, (u, v) => {
      let d1 = 9, d2 = 9, k = 1; const gi = Math.floor(u * G), gj = Math.floor(v * G);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = (gi + di + G) % G, jj = (gj + dj + G) % G, p = pts[jj * G + ii]; let dx = p[0] + (gi + di - ii) / G - u, dy = p[1] + (gj + dj - jj) / G - v; const dd = Math.hypot(dx * 1.0, dy * 1.25); if (dd < d1) { d2 = d1; d1 = dd; k = p[2]; } else if (dd < d2) d2 = dd; }
      const edge = sm(0.0, 0.018, d2 - d1), n = f(u * 20, v * 20, 3), t = n * 0.6;
      const col = [mix(S2[0], S[0], t) * k, mix(S2[1], S[1], t) * k, mix(S2[2], S[2], t) * k].map((x) => x * (0.4 + 0.6 * edge));
      return [col[0], col[1], col[2], edge * (0.6 + n * 0.4) * (1 - d1 * 3)];
    });
    return { map: tex(c, { rep }), normalMap: tex(normalFrom(hc, 3), { srgb: false, rep }) };
  });
}

/* ---- METAL / PLASTİK / KUMAŞ yardımcıları ---- */
export function brushed({ size = 256, seed = 61 } = {}) { return memo('brush', () => { const f = fbm(seed); const { c } = field(size, size, (u, v) => { const n = 0.55 + f(u * 2, v * 120, 3) * 0.45; return [n * 255, n * 255, n * 255, 0]; }); return tex(c, { srgb: false }); }); }
export function hammered({ size = 512, seed = 71 } = {}) { return memo('ham', () => { const r = rng(seed), c = cv(size, size), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, size, size); for (let i = 0; i < 900; i++) { const x = r() * size, y = r() * size, s = 6 + r() * 14, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(40,40,40,.55)'); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } return tex(normalFrom(c, 2.5), { srgb: false }); }); }
export function grille({ size = 256, hole = 0.32, step = 10, base = '#c9cbcc', back = '#1a1a1a' } = {}) { return memo('gr' + [hole, step, base].join(), () => { const c = cv(size, size), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size); g.fillStyle = back; for (let y = step / 2, j = 0; y < size; y += step * 0.87, j++) for (let x = (j % 2 ? step : step / 2); x < size; x += step) { g.beginPath(); g.arc(x, y, step * hole, 0, 6.283); g.fill(); } return tex(c); }); }
export function weave({ size = 256, a = '#6b4a2e', b = '#c9a24a', seed = 81 } = {}) { return memo('weave' + a + b, () => { const c = cv(size, size), g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, size, size); for (let i = 0; i < size; i += 4) { g.fillStyle = i % 16 === 0 ? b : 'rgba(0,0,0,.25)'; g.fillRect(i, 0, 1.5, size); g.fillStyle = 'rgba(255,240,200,.12)'; g.fillRect(0, i + 2, size, 1.2); } return tex(c); }); }
export function speckle({ size = 256, base = '#888', amt = 0.08, seed = 91 } = {}) { return memo('spk' + base + amt, () => { const f = fbm(seed), B = hex(base); const { c } = field(size, size, (u, v) => { const k = 1 - amt + f(u * 24, v * 24, 3) * amt * 2; return [B[0] * k, B[1] * k, B[2] * k, 0]; }); return tex(c); }); }
export function leatherNormal({ size = 256, seed = 101 } = {}) { return memo('lea', () => { const f = fbm(seed); const { hc } = field(size, size, (u, v) => { const n = f(u * 48, v * 48, 3); return [0, 0, 0, sm(0.35, 0.6, n)]; }); return tex(normalFrom(hc, 1.6), { srgb: false }); }); }
export function plaster({ size = 512, base = '#d9cfba', seed = 111 } = {}) { return memo('pl' + base, () => { const f = fbm(seed), B = hex(base); const { c } = field(size, size, (u, v) => { const n = f(u * 10, v * 10, 5), k = 0.92 + n * 0.14; return [B[0] * k, B[1] * k, B[2] * k, 0]; }); return tex(c); }); }

/* ---- ETİKET / BASKI çizimleri için yardımcılar ---- */
export function label(w, h, draw, { srgb = true, wrap = false } = {}) { const c = cv(w, h), g = c.getContext('2d'); draw(g, w, h); return tex(c, { srgb, wrap }); }
export function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function grainOn(g, w, h, a = 0.05, n = 3000, seed = 7) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * a})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); } }

// V3: kullanım izi — ince çizikler, parmak izi lekeleri, kenar aşınması. Kırmızı/yeşil/mavi aynı (pürüzlülük çarpanı);
// yükseklik kanalından mikro normal haritası. kind: 'plastic' | 'metal' | 'glass' | 'paper'
export function wear({ kind = 'plastic', seed = 1, size = 512 } = {}) { return memo('wear' + kind + seed, () => {
  const r = rng(seed * 31 + kind.length), c = cv(size, size), g = c.getContext('2d'), hc = cv(size, size), h = hc.getContext('2d');
  const P = { plastic: [0.82, 220, 0.5, 14], metal: [0.72, 420, 0.65, 10], glass: [0.6, 90, 0.85, 22], paper: [0.9, 60, 0.25, 6] }[kind] || [0.82, 200, 0.5, 12];
  const [base, nScr, smudge, nSm] = P, v = (x) => `rgb(${x},${x},${x})`;
  g.fillStyle = v(Math.round(base * 255)); g.fillRect(0, 0, size, size); h.fillStyle = v(128); h.fillRect(0, 0, size, size);
  // geniş, yumuşak lekeler (parmak izi, toz) — pürüzlülüğü artırır
  for (let i = 0; i < nSm; i++) { const x = r() * size, y = r() * size, rad = size * (0.04 + r() * 0.12), gr = g.createRadialGradient(x, y, 0, x, y, rad), a = smudge * (0.25 + r() * 0.5);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    if (kind !== 'paper' && r() < 0.6) { g.strokeStyle = `rgba(255,255,255,${a * 0.5})`; g.lineWidth = 1.2; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x, y, rad * (0.2 + k * 0.08), rad * (0.14 + k * 0.06), r() * 3, 0, Math.PI * 1.6); g.stroke(); } } }
  // ince çizikler: çoğu aynı yönde (silme/kullanım yönü), birkaçı rastgele
  const dir = r() * Math.PI;
  for (let i = 0; i < nScr; i++) { const x = r() * size, y = r() * size, a = r() < 0.75 ? dir + (r() - 0.5) * 0.5 : r() * Math.PI, len = size * (0.01 + Math.pow(r(), 2.5) * 0.25), w = 0.4 + r() * (kind === 'metal' ? 0.9 : 1.3);
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, br = 200 + Math.floor(r() * 55), al = 0.25 + r() * 0.55;
    g.strokeStyle = `rgba(${br},${br},${br},${al})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    h.strokeStyle = `rgba(70,70,70,${al})`; h.lineWidth = w; h.beginPath(); h.moveTo(x, y); h.lineTo(x2, y2); h.stroke(); }
  if (kind === 'paper') { const f = fbm(seed + 3); const im = g.getImageData(0, 0, size, size), d = im.data; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, n = (f(x / 24, y / 24, 3) - 0.5) * 40; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, d[i] + n)); } g.putImageData(im, 0, 0); }
  const rough = tex(c, { srgb: false, aniso: 4 }), nrm = tex(normalFrom(hc, kind === 'metal' ? 1.6 : 1.1), { srgb: false, aniso: 4 });
  return { rough, nrm };
}); }
