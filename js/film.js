// Lost & Found V2 — canlı film: tarayıcıda gerçek zamanlı oynayan 20 saniyelik açılış (eşleşen kesmeler, video değil)
import { THREE, lerp, clamp, smooth, ease, tween, reducedMotion } from './core.js';
import { photoMaterial, BUILDERS } from './objects.js';
import * as TX from './tex.js';
import { G, M, mesh, group, visibleBox } from './core.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const SCENES = [
  { id: 's1', t0: 0, t1: 3, cap: 'Bir zamanlar…' },
  { id: 's2', t0: 3, t1: 6, cap: 'Bir şarkıyı beklerdik.' },
  { id: 's3', t0: 6, t1: 9, cap: 'Bir mektubun yolunu gözlerdik.' },
  { id: 's4', t0: 9, t1: 13, cap: 'Sokaklar bizim dünyamızdı.' },
  { id: 'sm', t0: 13, t1: 16, cap: 'Bir çay daha, bir şeker daha.' },
  { id: 's5', t0: 16, t1: 20, cap: 'Bazı şeyler kaybolmaz. Sadece hatırlanmayı bekler.' }
];
// V3 kurgusu: 20 saniyelik duvar saati, eski sahnelerin iç zamanına eşlenir; 13–16 arası yeni "anı kurgusu" (semaver buharı, bayram şekerleri)
const CUT = [[0, 3, 0, 4], [3, 6, 4, 8], [6, 9, 8, 12], [9, 13, 12, 16], [13, 16, null, null], [16, 20, 16, 20]];
export function tauOf(t) { for (const [a, b, c, d] of CUT) if (t < b) return c == null ? 16 : c + ((t - a) / (b - a)) * (d - c); return t; }
const PHOTO = { w: 0.09, h: 0.06, aspect: 1.5, fov: 40 };
const coverV = (vP, aP, aS) => (aS > aP ? 2 * Math.atan(Math.tan(vP * Math.PI / 360) * aP / aS) * 180 / Math.PI : vP);

export class LiveFilm {
  constructor(E, cam, { home, street, audio, ui }) {
    Object.assign(this, { E, cam, home, street, audio, ui }); this.t = 0; this.fired = new Set(); this.done = false; this.hold = 0;
    this.streetPath = new THREE.CatmullRomCurve3([V(1.3, 0.2, -0.62), V(1.12, 0.5, -2.7), V(0.62, 0.98, -7.6), V(0.18, 1.24, -13.4), V(0.02, 1.4, -19.4), V(0, 1.47, -23.35)], false, 'centripetal');
    this.lookPath = new THREE.CatmullRomCurve3([V(0.3, 0.62, -14), V(0.22, 0.86, -18), V(0.1, 1.25, -26), V(0.02, 1.42, -27.6), V(0, 1.48, -27.6), V(0, 1.5, -27.6)], false, 'centripetal');
    this.tmp = new THREE.PerspectiveCamera(); // lookAt: kamera −z yönüne bakar
  }
  setStreet(street) { this.street = street; }
  // sokak fotoğrafı: S4'ün ilk karesiyle aynı kameradan, gerçek zamanlı render
  preparePhoto() { try { this.props(); } catch (e) { console.warn('montage', e); } if (this.photoRT || !this.street) return; const rt = new THREE.WebGLRenderTarget(900, 600, { type: THREE.HalfFloatType, samples: 4 }); const c = new THREE.PerspectiveCamera(PHOTO.fov, PHOTO.aspect, 0.03, 200); c.position.copy(this.streetPath.getPoint(0)); c.lookAt(this.lookPath.getPoint(0)); c.updateMatrixWorld();
    this.street.setDusk(0.1); this.street.update(0.016, 0, c); const R = this.E.R; R.setRenderTarget(rt); R.render(this.street.S, c); R.setRenderTarget(null); this.photoRT = rt;
    const ph = this.home.o.photos[0]; ph.userData.photo.material = photoMaterial(rt.texture, { tone: 'sepia', age: 0.55 }); const ph2 = this.home.o.photos[1]; if (ph2) ph2.userData.photo.material = photoMaterial(rt.texture, { tone: 'bw', age: 0.7 }); }
  look(pos, at, up = V(0, 1, 0), fov) { const c = this.cam; c.position.copy(pos); c.up.copy(up); c.lookAt(at); c.up.set(0, 1, 0); if (fov && Math.abs(c.fov - fov) > 1e-3) { c.fov = fov; c.updateProjectionMatrix(); } }
  poseQ(pos, at, up) { this.tmp.position.copy(pos); this.tmp.up.copy(up); this.tmp.lookAt(at); return this.tmp.quaternion.clone(); }
  once(id, t, fn) { if ((this.tau ?? this.t) >= t && !this.fired.has(id)) { this.fired.add(id); fn(); } }
  world(name) { if (this.cur !== name) { this.cur = name; const w = name === 'home' ? this.home : this.street; this.E.view(w.S, this.cam); this.ui && this.ui.onWorld && this.ui.onWorld(name); } }
  seek(T) { this.t = T; const t = this.tau = tauOf(T); // atlama: olayları anında uygula
    const H = this.home.o, S = this.street; if (t >= 4) { H.deck.api.act('play'); this.fired.add('play'); }
    if (t >= 9.2) { H.letters.api.st.cracked = true; H.letters.api.setOpen(1); H.letters.api.setPull(0.55); ['crack', 'flap', 'pull'].forEach((k) => this.fired.add(k)); }
    if (t >= 12 && S) { const M = S.o.marbles; this.fired.add('hit'); this.fired.add('top'); }
  }
  update(dt) {
    const E = this.E, U = E.U, H = this.home, S = this.street; if (!this.done) this.t += dt; const T = this.t, t = this.tau = tauOf(T);
    if (this.waitStreet && S) this.waitStreet = false;
    // sahne seçimi ve başlıklar
    const sc = SCENES.find((s) => T >= s.t0 && T < s.t1) || SCENES[SCENES.length - 1];
    if (this.lastCap !== sc.id) { this.lastCap = sc.id; this.ui.caption(sc.cap, sc.id); this.audio && this.audio.scene(sc.id); }
    U.uSepia.value = 0; U.uVig.value = 0.34; U.uFlash.value = 0; U.uFade.value = clamp(1 - t / 0.9); U.uGrain.value = 0.05; U.uWarm.value = 0.65;
    if (T >= 13 && T < 16 && !(this.waitStreet && !S)) { this.montage(dt, T); return; }
    if (t < 12) {
      this.world('home'); H.update(dt, t, this.cam); E.dof(false);
      if (t < 4) { const c = H.cams.s1, k = t / 4, e = ease.sine(k); this.look(c.from[0].clone().lerp(c.from[1], e), c.at[0].clone().lerp(c.at[1], k), V(0, 1, 0), 40); }
      else if (t < 8) { const k = (t - 4) / 4, e = ease.inOut(k), h = this.hub || (this.hub = H.points.hub()); this.once('play', 4.15, () => { H.o.deck.api.act('play'); this.audio && this.audio.fx('key'); });
        const p0 = h.clone().add(V(-0.1, 0.07, 0.42)), p1 = h.clone().add(V(0.002, 0.001, 0.075)); this.look(p0.lerp(p1, e), h.clone().add(V(-0.02 * (1 - k), -0.01 * (1 - k), 0)), V(0, 1, 0), lerp(34, 30, e)); E.dof(true, lerp(0.43, 0.075, e), 0.0035, 0.01); }
      else { const s = this.seal || (this.seal = H.points.seal()), L = H.o.letters.api; const ph = H.o.photos[0];
        this.once('crack', 9.2, () => { L.crack(); this.audio && this.audio.fx('crack'); }); this.once('flap', 9.45, () => { tween(1.0, (e) => L.setOpen(e)); this.audio && this.audio.fx('paper'); }); this.once('pull', 10.05, () => tween(1.0, (e) => L.setPull(e * 0.55)));
        const topP = (d) => s.clone().add(V(0, d, 0)), wHub = 3.1;
        if (t < 9.2) { const k = (t - 8) / 1.2, d = lerp(0.2, 0.3, ease.out(k)), th = wHub * (k * 1.2 - 0.6 * k * k * 1.2); this.look(topP(d), s, V(Math.sin(th), 0, -Math.cos(th)), 30); }
        else { const k1 = clamp((t - 9.2) / 1.8), e1 = ease.inOut(k1), thE = wHub * 0.48, qTop = this.poseQ(topP(0.3), s, V(Math.sin(thE), 0, -Math.cos(thE))), oblP = s.clone().add(V(0.05, 0.42, 0.36)), qObl = this.poseQ(oblP, s.clone().add(V(0.04, 0, -0.02)), V(0, 1, 0));
          let pos = topP(0.3).lerp(oblP, e1), q = qTop.clone().slerp(qObl, e1), fov = lerp(30, 34, e1);
          if (t >= 11) { const k2 = ease.inOut(clamp((t - 11) / 1.0)); ph.updateMatrixWorld(); const pc = ph.getWorldPosition(V()), pq = ph.getWorldQuaternion(new THREE.Quaternion()), up = V(0, 1, 0).applyQuaternion(pq), A = innerWidth / innerHeight, f = 34, th = Math.tan(f * Math.PI / 360), d = A > PHOTO.aspect ? PHOTO.w / (2 * th * A) : PHOTO.h / (2 * th);
            const pp = pc.clone().add(V(0, 0, 1).applyQuaternion(pq).multiplyScalar(d)), qp = this.poseQ(pp, pc, up); pos = pos.lerp(pp, k2); q = q.slerp(qp, k2); fov = lerp(fov, f, k2); }
          this.cam.position.copy(pos); this.cam.quaternion.copy(q); if (Math.abs(this.cam.fov - fov) > 1e-3) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }
        E.dof(t > 9.6 && t < 11.4, 0.5, 0.003, 0.006); }
    } else {
      if (!S) { this.t = 8.999; this.waitStreet = true; return; }
      this.world('street'); S.update(dt, t, this.cam); E.dof(false);
      const k = clamp((t - 12.35) / (19.2 - 12.35)), u = ease.inOut(k), A = innerWidth / innerHeight;
      const pos = this.streetPath.getPoint(u), at = this.lookPath.getPoint(Math.min(1, u * 1.05));
      if (reducedMotion) { pos.copy(this.streetPath.getPoint(t < 16 ? 0.2 : 1)); at.copy(this.lookPath.getPoint(t < 16 ? 0.2 : 1)); }
      const fov0 = coverV(PHOTO.fov, PHOTO.aspect, A); this.look(pos, at, V(0, 1, 0), lerp(fov0, 42, smooth(12.3, 14.5, t)));
      U.uSepia.value = 1 - smooth(12.0, 12.9, t); U.uVig.value = lerp(0.55, 0.34, smooth(12, 13, t)); U.uFlash.value = 0.12 * Math.sin(clamp((t - 12) / 0.6) * Math.PI);
      // misket atışı
      const M = S.o.marbles; if (!this.mStart) { this.mStart = M.shooter.position.clone(); this.tStart = M.targets[0].position.clone(); }
      const hitT = 12.55, rr = 0.011; { const k1 = clamp((t - 12.05) / (hitT - 12.05)), hit = this.tStart.clone().add(V(0.004, 0, 0.019)), p = this.mStart.clone().lerp(hit, ease.in(k1)); if (t > hitT) p.add(V(0.003, 0, -0.06 * ease.out(clamp((t - hitT) / 1.2)))); M.shooter.position.copy(p); M.shooter.rotation.x = -(p.z - this.mStart.z) / rr; }
      { const k2 = clamp((t - hitT) / 1.1), d = V(0.12, 0, -1).normalize().multiplyScalar(0.55 * ease.out(k2)); M.targets[0].position.copy(this.tStart).add(d); M.targets[0].rotation.x -= (t > hitT && k2 < 1 ? 1 : 0) * dt * 30; }
      this.once('hit', hitT, () => this.audio && this.audio.fx('clack')); this.once('top', 12.6, () => { S.o.top.api.spin(); this.audio && this.audio.fx('whirr'); });
      // alacakaranlık, fenerler, kapı ışığı
      S.setDusk(t < 16 ? lerp(0.1, 0.5, smooth(12, 16, t)) : lerp(0.5, 0.86, smooth(16, 18.2, t))); S.setLamps(smooth(16.4, 18.2, t)); S.setDoor(0, 0.55 * smooth(17.2, 18.8, t));
      this.once('lamps', 16.5, () => this.audio && this.audio.fx('lamp'));
      if (t >= 19 && !this.ctaShown && !this.holdCTA) { this.ctaShown = true; this.ui.cta(true); }
      if (t > 20) { this.done = true; this.hold += dt; const b = Math.sin(this.hold * 0.6) * 0.012; this.cam.position.y += b; }
    }
  }
  // 13–16 sn: anı kurgusu — evin köşesindeki sehpada semaver buharı ve bayram şekerleri (yakın plan, sığ alan derinliği)
  props() { const H = this.home; if (H.o.montage) return H.o.montage; const g = group(H.S, [-2.45, 0, 2.05]); const wood = M.std('#ffffff', 0.5, 0, { map: TX.wood({ base: '#5a3a22', rings: 10, seed: 91 }).map });
    mesh(G.cyl(0.36, 0.36, 0.03, 48), wood, g, { pos: [0, 0.55, 0] }); mesh(G.cyl(0.04, 0.05, 0.54, 16), wood, g, { pos: [0, 0.27, 0] }); mesh(G.cyl(0.22, 0.26, 0.02, 32), wood, g, { pos: [0, 0.01, 0] });
    mesh(G.plane(0.62, 0.62), M.std('#ffffff', 0.9, 0, { map: TX.doily(), transparent: true, depthWrite: false }), g, { pos: [0, 0.567, 0], rot: [-Math.PI / 2, 0, 0], cast: false });
    const sem = BUILDERS.semaver(), bowl = BUILDERS.sekerlik(); g.add(sem.g, bowl.g); const top = 0.57;
    const place = (o, x, z, ry) => { o.g.position.set(x, 0, z); o.g.rotation.y = ry; o.g.updateMatrixWorld(true); const b = visibleBox(o.g); o.g.position.y = top - (b.min.y - g.position.y); o.g.updateMatrixWorld(true); };
    place(sem, 0.08, -0.1, 0.6); place(bowl, -0.2, 0.17, 0); H.o.montage = { g, sem, bowl }; return H.o.montage; }
  montage(dt, T) { const H = this.home, U = this.E.U, E = this.E, P = this.props(); this.world('home'); H.update(dt, 8, this.cam); P.sem.api.update && P.sem.api.update(dt, this.cam); P.bowl.api.update && P.bowl.api.update(dt, this.cam);
    U.uWarm.value = 0.75; U.uVig.value = 0.42; U.uFade.value = Math.max(0, 1 - Math.abs(T - 14.5) / 0.14) * 0.9 + clamp(1 - (T - 13) / 0.14) * 0.9;
    const fire = (id, at, fn) => { if (T >= at && !this.fired.has(id)) { this.fired.add(id); fn(); } };
    if (T < 14.5) { fire('mPour', 13.25, () => { try { P.sem.api.pour(); } catch {} this.audio && this.audio.fx('pour'); });
      const b = visibleBox(P.sem.g), c = b.getCenter(V()), h = b.max.y - b.min.y, k = (T - 13) / 1.5, e = reducedMotion ? 0.5 : ease.inOut(k), a = lerp(0.95, 0.6, e), d = lerp(1.25, 1.02, e);
      const at = V(c.x, c.y + h * 0.12, c.z), pos = V(c.x + Math.sin(a) * d, c.y + h * 0.42, c.z + Math.cos(a) * d); this.look(pos, at, V(0, 1, 0), 30); E.dof(true, d, 0.004, 0.009); }
    else { fire('mLid', 14.7, () => { try { P.bowl.api.lift(); } catch {} this.audio && this.audio.fx('click'); }); fire('mCandy', 15.3, () => { try { P.bowl.api.take(); } catch {} });
      const b = visibleBox(P.bowl.g), c = b.getCenter(V()), k = (T - 14.5) / 1.5, e = reducedMotion ? 0.5 : ease.inOut(k), d = lerp(0.55, 0.4, e), el = lerp(0.75, 0.55, e);
      const pos = V(c.x + Math.sin(0.4) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(0.4) * Math.cos(el) * d); this.look(pos, c, V(0, 1, 0), 30); E.dof(true, d, 0.004, 0.009); }
    if (T > 15.86) U.uFade.value = Math.max(U.uFade.value, (T - 15.86) / 0.14 * 0.9); }
  // kapı açılır → ışık → müze portalı
  async enterMuseum(museum, onCam) {
    const S = this.street, U = this.E.U, cam = this.cam, p0 = cam.position.clone(); this.audio && this.audio.fx('door'); this.ui.cta(false); this.ui.caption('', 'none');
    await tween(1.9, (e, k) => { S.setDoor(ease.inOut(clamp(k / 0.85)), lerp(0.55, 1.6, k)); this.look(p0.clone().lerp(V(0, 1.56, -26.3), e), V(0, 1.5, -29.5), V(0, 1, 0), lerp(42, 52, e)); U.uFlash.value = 0.92 * smooth(0.55, 1, k); S.update(1 / 60, this.t + k * 2, cam); }, { ease: ease.lin, real: true });
    this.E.view(museum.S, cam); this.ui.onWorld && this.ui.onWorld('museum');
    const a = V(0, 1.66, 4.8), b = V(0, 1.62, -1.6);
    await tween(2.6, (e, k) => { U.uFlash.value = 0.92 * (1 - smooth(0, 0.45, k)); U.uSepia.value = 0; this.look(a.clone().lerp(b, e), V(0, 1.7 - 0.12 * e, -8), V(0, 1, 0), lerp(50, 44, e)); onCam && onCam(cam.position.z); }, { ease: ease.out, real: true });
    U.uFlash.value = 0;
  }
}

// Harici video modu: film/manifest.json varsa beş klip sırayla oynar (dosyalar blob olarak yüklenir),
// son klibin bitiş karesi canlı sokak sahnesinin kapı karesiyle eşleşir; kapı geçişi yine canlı 3D'dir.
const CLIP_CACHE = new Map(); // klip adı -> Promise<blob URL>; önceden indirilir, film başlayınca hazır bekler
export class VideoFilm {
  static prefetch(manifest) { try { const el = document.createElement('video'), fm = manifest.formats || [], ext = fm.find((e) => el.canPlayType(e === 'mp4' ? 'video/mp4; codecs="avc1.42E01E"' : 'video/webm; codecs="vp9"')) || fm[0];
    manifest.clips.forEach((c) => { const u = ext && !/\.(mp4|webm)$/.test(c) ? c + '.' + ext : c; if (!CLIP_CACHE.has(u)) { const j = fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.blob(); }).then((b) => URL.createObjectURL(b)); j.catch(() => CLIP_CACHE.delete(u)); CLIP_CACHE.set(u, j); } }); } catch (e) { /* önceden indirme isteğe bağlı */ } }
  constructor(app, manifest) { this.app = app; this.m = manifest; const el = this.el = document.createElement('video'); el.muted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.preload = 'auto'; el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', objectFit: 'cover', zIndex: '5', background: '#000', transition: 'opacity .7s' }); document.body.appendChild(el);
    // klip doğrudan ya da (sunucu mp4 vermiyorsa) base64 metin olarak alınır
    const get = (c) => fetch(c).then((r) => { if (!r.ok) throw new Error(c); return r.blob(); }).catch(() => fetch(c + '.b64.txt').then((r) => { if (!r.ok) throw new Error(c); return r.text(); }).then((t) => { const s = atob(t.trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: 'video/mp4' }); }));
    const fm = this.m.formats || [], ext = fm.find((e) => el.canPlayType(e === 'mp4' ? 'video/mp4; codecs="avc1.42E01E"' : 'video/webm; codecs="vp9"')) || fm[0], name = (c) => (ext && !/\.(mp4|webm)$/.test(c) ? c + '.' + ext : c);
    this.jobs = this.m.clips.map((c) => CLIP_CACHE.get(name(c)) || get(name(c)).then((b) => URL.createObjectURL(b))); this.jobs.forEach((j) => j.catch(() => {})); }
  async play(onEnd) { for (let i = 0; i < this.jobs.length && !this.stopped; i++) { let url; try { url = await this.jobs[i]; } catch { break; } if (this.stopped) break; const sc = SCENES[i] || SCENES[SCENES.length - 1]; this.app.caption(sc.cap, sc.id); this.app.audio && this.app.audio.scene(sc.id);
      this.el.src = url; this.el.playbackRate = 1.3; await this.el.play().catch(() => {}); await new Promise((r) => { this._next = r; this.el.onended = r; this.el.onerror = r; }); } onEnd && onEnd(); }
  skip() { this.stopped = true; this._next && this._next(); }
  hide() { this.el.style.opacity = '0'; setTimeout(() => this.el.remove(), 800); }
}
