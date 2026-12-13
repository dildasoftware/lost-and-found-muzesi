// Lost & Found V3 — kamera yönetmeni: tek hedef poz (birikme yok), rehberli duraklar, serbest keşif, lens kaydırma, uzak geçişte kısa karartma
import { THREE, clamp, lerp, store, visibleBox } from './core.js';
import * as CORE from './core.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

export class Director {
  constructor(app) {
    this.app = app; this.cam = app.cam; this.mode = 'guided';
    this.pos = V(0, 1.6, -1.6); this.tgt = V(0, 1.5, -8); this.gPos = this.pos.clone(); this.gTgt = this.tgt.clone();
    this.shift = { x: 0, y: 0, gx: 0, gy: 0 }; this.fov = 44; this.gFov = 44;
    this.free = { x: 0, z: -2, yaw: 0, pitch: -0.06, sens: store.get('lf3-sens', 1) }; this.keys = new Set(); this.speed = 0; this.turn = 0;
    this.fading = null; this.lastGoalAt = 0;
  }
  get rm() { return CORE.reducedMotion; }
  // kullanılabilir ekran alanı: üst çubuk, alt gezinme ve inceleme paneli dışarıda
  usable() { return this.app.usableRect ? this.app.usableRect() : { x0: 0, y0: 0, x1: innerWidth, y1: innerHeight }; }
  shiftFor(r) { const W = innerWidth, H = innerHeight; return { x: ((r.x0 + r.x1) / 2 - W / 2) / (W / 2), y: -((r.y0 + r.y1) / 2 - H / 2) / (H / 2) }; }
  // bir kutuyu (merkez c, yarıçaplar hx, hy) kullanılabilir alana sığdıran uzaklık
  fitDistance(hx, hy, depth = 0, margin = 1.18) { const r = this.usable(), uw = (r.x1 - r.x0) / innerWidth, uh = (r.y1 - r.y0) / innerHeight, t = Math.tan(this.gFov * PI / 360), A = innerWidth / innerHeight;
    return Math.max(hy / (t * uh), hx / (t * A * uw)) * margin + depth; }
  setGoal(pos, tgt, { fov = this.gFov, jump = null, instant = false } = {}) {
    const far = jump != null ? jump : pos.distanceTo(this.pos) > 7;
    this.gPos.copy(pos); this.gTgt.copy(tgt); this.gFov = fov; const r = this.shiftFor(this.usable()); this.shift.gx = r.x; this.shift.gy = r.y; this.lastGoalAt = performance.now();
    if (instant || this.rm) { this.snap(); return; }
    if (far) this.fadeJump();
  }
  snap() { this.pos.copy(this.gPos); this.tgt.copy(this.gTgt); this.fov = this.gFov; this.shift.x = this.shift.gx; this.shift.y = this.shift.gy; }
  fadeJump() { const U = this.app.E.U; const token = (this.fading = {}); const t0 = performance.now(); const step = () => { if (this.fading !== token) return; const t = (performance.now() - t0) / 1000;
      if (t < 0.16) U.uFade.value = t / 0.16; else if (!token.done) { token.done = true; this.snap(); U.uFade.value = 1; } else if (t < 0.46) U.uFade.value = 1 - (t - 0.16) / 0.3; else { U.uFade.value = 0; this.fading = null; return; } requestAnimationFrame(step); }; step(); }
  // serbest yürüyüşte uzak hedef: kısa karartma, ortada konum değişir
  fadeTo(fn) { const U = this.app.E.U, token = (this.fading = {}), t0 = performance.now(); let done = false; const step = () => { if (this.fading !== token) return; const t = (performance.now() - t0) / 1000;
      if (t < 0.18) U.uFade.value = t / 0.18; else if (!done) { done = true; token.done = true; fn(); U.uFade.value = 1; } else if (t < 0.5) U.uFade.value = 1 - (t - 0.18) / 0.32; else { U.uFade.value = 0; this.fading = null; return; } requestAnimationFrame(step); }; step(); }
  refreshShift() { const r = this.shiftFor(this.usable()); this.shift.gx = r.x; this.shift.gy = r.y; }
  // ---------- serbest keşif ----------
  enterFree() { const d = this.tgt.clone().sub(this.pos); this.free.x = this.pos.x; this.free.z = this.pos.z; this.free.yaw = Math.atan2(d.x, -d.z); this.free.pitch = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.34, 0.32); this.mode = 'free'; this.speed = this.turn = this.vf = this.vs = 0; this.walkTo = null; this.gFov = 50; this.refreshShift(); }
  // bakış: eğim sınırlı (zemine ya da tavana bakılmaz), sürüklemeyle dönüş yumuşak
  look(dx, dy) { const s = 0.0036 * this.free.sens; this.face = null; this.free.yaw += dx * s; this.free.pitch = clamp(this.free.pitch - dy * s, -0.34, 0.32); }
  collide(x, z, px, pz) { const mu = this.app.museum; if (!mu) return [x, z]; const HW = 4.62; x = clamp(x, -HW, HW); z = clamp(z, mu.memoryZ - 3.6, -0.7);
    for (const wz of mu.walls || []) { const crossed = (pz - wz) * (z - wz) <= 0 || Math.abs(z - wz) < 0.3; if (crossed && Math.abs(x) > 1.85) { z = pz; if (Math.abs(z - wz) < 0.3) z = wz + Math.sign(pz - wz || 1) * 0.3; } }
    for (const s of [...mu.slots, ...(mu.obstacles || []).map((o) => ({ pos: { x: o.x, z: o.z }, r: o.r }))]) { const r = s.r || (s.big ? 0.85 : 0.7); let dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz); if (d < r) { if (d < 1e-3) { dx = px - s.pos.x; dz = pz - s.pos.z; d = Math.hypot(dx, dz) || 1; if (d === 1 && !dx && !dz) dx = -Math.sign(s.pos.x) || 1; } x = s.pos.x + dx / d * r; z = s.pos.z + dz / d * r; } }
    return [x, z]; }
  // ---------- her kare ----------
  update(dt) {
    if (this.mode === 'free') { const F = this.free, k = this.keys, run = k.has('run') ? 1.7 : 1, tr = 1.55 * F.sens;
      // W/S ileri-geri, A/D yana adım, ←/→ dönüş; çapraz hareket normalize; tuş bırakılınca hızla durur (kare süresinden bağımsız)
      const wantT = (k.has('tr') ? 1 : 0) - (k.has('tl') ? 1 : 0); let mf = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0), ms = (k.has('sr') ? 1 : 0) - (k.has('sl') ? 1 : 0), sp = 1.55 * run;
      if (mf || ms || wantT) this.walkTo = null;
      if (this.walkTo) { const W = this.walkTo, dx = W.x - F.x, dz = W.z - F.z, d = Math.hypot(dx, dz);
        if (d < 0.14) { this.walkTo = W.next || null; if (!this.walkTo) { this.onArrive && this.onArrive(W); } }
        else { let dy = Math.atan2(dx, -dz) - F.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; F.yaw += dy * (1 - Math.exp(-7 * dt));
          if (W.look) { F.pitch = lerp(F.pitch, -0.06, 1 - Math.exp(-3 * dt)); } mf = clamp(d / 0.7, 0.25, 1) * (Math.abs(dy) < 1.0 ? 1 : 0.15); sp = W.speed || 1.9;
          W.prog = W.prog || { d, t: 0 }; W.prog.t += dt; if (W.prog.t > 0.9) { if (W.prog.d - d < 0.08) { this.walkTo = null; this.onStuck && this.onStuck(); } W.prog = { d, t: 0 }; } } }
      const len = Math.hypot(mf, ms); if (len > 1) { mf /= len; ms /= len; } const kk = 1 - Math.exp(-11 * dt); this.vf = lerp(this.vf || 0, mf, kk); this.vs = lerp(this.vs || 0, ms, kk); this.turn = lerp(this.turn, wantT, 1 - Math.exp(-12 * dt));
      F.yaw += this.turn * tr * dt; if (this.face) { let dy = this.face.yaw - F.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; const f = 1 - Math.exp(-5 * dt); F.yaw += dy * f; F.pitch = lerp(F.pitch, this.face.pitch, f); if (Math.abs(dy) < 0.01) this.face = null; }
      const fx = Math.sin(F.yaw), fz = -Math.cos(F.yaw), rx = Math.cos(F.yaw), rz = Math.sin(F.yaw);
      const nx = F.x + (fx * this.vf + rx * this.vs) * sp * dt, nz = F.z + (fz * this.vf + rz * this.vs) * sp * dt; [F.x, F.z] = this.collide(nx, nz, F.x, F.z);
      const bob = this.rm ? 0 : Math.sin((this.step = (this.step || 0) + Math.hypot(this.vf, this.vs) * sp * dt * 5.2)) * 0.012 * Math.min(1, Math.hypot(this.vf, this.vs));
      const eye = 1.64 + bob; this.gPos.set(F.x, eye, F.z); this.gTgt.set(F.x + fx * Math.cos(F.pitch), eye + Math.sin(F.pitch), F.z + fz * Math.cos(F.pitch)); this.pos.copy(this.gPos); this.tgt.copy(this.gTgt);
      const k2 = 1 - Math.exp(-6 * dt); this.shift.x = lerp(this.shift.x, 0, k2); this.shift.y = lerp(this.shift.y, this.shift.gy, k2); this.fov = lerp(this.fov, this.gFov, k2); }
    else if (!this.fading || this.fading.done) { const k = this.rm ? 1 : 1 - Math.exp(-7.5 * dt); this.pos.lerp(this.gPos, k); this.tgt.lerp(this.gTgt, k); this.fov = lerp(this.fov, this.gFov, k); this.shift.x = lerp(this.shift.x, this.shift.gx, k); this.shift.y = lerp(this.shift.y, this.shift.gy, k); }
    const c = this.cam; c.position.copy(this.pos); c.up.set(0, 1, 0); c.lookAt(this.tgt); c.fov = this.fov; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix();
    const m = c.projectionMatrix.elements; m[8] = -this.shift.x; m[9] = -this.shift.y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  settled() { return this.pos.distanceTo(this.gPos) < 0.03 && this.tgt.distanceTo(this.gTgt) < 0.05 && !this.fading; }
}

// müze durağı: nesneyi (vitrinin camıyla birlikte) kullanılabilir alana sığdıran, duvara ya da cama bakmayan 3/4 açı.
// Kamera her zaman vitrinin dışında kalır; hedef nesnenin kendi merkezidir.
export function stopPose(dir, slot, obj) {
  const b = visibleBox(obj.g), c = b.getCenter(V()), sz = b.getSize(V());
  const r = Math.max(sz.x, sz.z) / 2, half = Math.max(r * 1.45, 0.1), hh = Math.max(sz.y * 0.8, 0.09);
  const outside = Math.hypot((slot.w || 0.66) / 2, (slot.d || 0.6) / 2) + 0.5;
  const fit = dir.fitDistance(half, hh, 0, 1.22), dist = clamp(fit, outside, 3.2);
  // küçük nesne: kamera vitrinin dışında kalır, kadrajı odak uzaklığı daraltarak doldururuz (en az 18°)
  const fov = fit < dist ? clamp(2 * Math.atan(Math.tan(dir.gFov * PI / 360) * fit / dist) * 180 / PI, 18, dir.gFov) : dir.gFov;
  // vitrinin ön yüzünden ±22° yana: girişe (z+) yakın olan, eşitse koridor ortasına yakın olan, başka vitrine girmeyen aday seçilir
  const f = slot.front || V(-Math.sign(slot.pos.x) || 1, 0, 0), el = 0.27, others = (dir.app.museum ? dir.app.museum.slots : []).filter((o) => o !== slot);
  let best = null, bs = -1e9; for (const a of [0.38, -0.38]) { const cx = f.x * Math.cos(a) - f.z * Math.sin(a), cz = f.x * Math.sin(a) + f.z * Math.cos(a);
    const p = c.clone().addScaledVector(V(cx * Math.cos(el), Math.sin(el), cz * Math.cos(el)), dist); p.y = clamp(p.y, 1.05, 1.9); p.x = clamp(p.x, -4.4, 4.4);
    const hit = others.some((o) => Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < (o.big ? 0.75 : 0.62)); const sc = (p.z - c.z) * 1.0 - Math.abs(p.x) * 0.35 - (hit ? 100 : 0); if (sc > bs) { bs = sc; best = p; } }
  const pos = best;
  return { pos, tgt: c.clone(), fov };
}
