// Lost & Found — motor: renderer, sinematik son işleme, kalite seviyeleri, yükleyiciler, yardımcılar
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ease = { inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t * t, sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2, lin: (t) => t };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
export let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || store.get('lf3-rm', false);
export function setReducedMotion(v) { reducedMotion = !!v; store.set('lf3-rm', !!v); }

/* ---------- KALİTE ---------- */
export function detectQuality() {
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches;
  let gpu = ''; try { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl && gl.getExtension('WEBGL_debug_renderer_info'); gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch {}
  const soft = /SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(gpu), cores = navigator.hardwareConcurrency || 4;
  let tier = store.get('lf2-quality', null) || (soft ? 'low' : mobile ? 'mid' : cores >= 6 ? 'high' : 'mid');
  const dpr = window.devicePixelRatio || 1;
  const P = {
    high: { tier: 'high', dpr: Math.min(dpr, 2), shadow: 2048, bokeh: true, bloom: true, msaa: 4, cobble: 1, ao: true, spotShadow: true },
    mid: { tier: 'mid', dpr: Math.min(dpr, mobile ? 1.5 : 1.35), shadow: 1024, bokeh: false, bloom: true, msaa: 2, cobble: 0.55, ao: !mobile, spotShadow: false },
    low: { tier: 'low', dpr: Math.min(dpr, 1), shadow: 1024, bokeh: false, bloom: false, msaa: 0, cobble: 0.4, ao: false, spotShadow: false }
  };
  return { ...(P[tier] || P.mid), mobile, gpu };
}
export const Q = detectQuality();

/* ---------- SİNEMATİK RENK / GREN / VİNYET ---------- */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uGrain: { value: 0.045 }, uVig: { value: 0.32 }, uCA: { value: 0.0012 }, uSepia: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uWarm: { value: 0.35 }, uScan: { value: 0 }, uLift: { value: 0.004 }, uSat: { value: 1.12 }, uCon: { value: 1.06 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uGrain,uVig,uCA,uSepia,uFade,uFlash,uWarm,uScan,uLift,uSat,uCon; uniform vec2 uRes; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec2 d=vUv-0.5; float r2=dot(d,d);
    vec3 c; c.r=texture2D(tDiffuse,vUv+d*uCA*r2*6.0).r; c.g=texture2D(tDiffuse,vUv).g; c.b=texture2D(tDiffuse,vUv-d*uCA*r2*6.0).b;
    float l=dot(c,vec3(0.299,0.587,0.114));
    vec3 warm=c*vec3(1.035,1.0,0.93); warm=mix(warm, warm+vec3(-0.01,0.004,-0.006)*(1.0-l), 0.8); c=mix(c,warm,uWarm);
    c=c*(1.0-uLift)+uLift*vec3(0.07,0.078,0.066);
    // canlılık: hafif S eğrisi (kontrast) ve doygunluk; beyazlar sütleşmesin diye siyahlar kaldırılmaz
    c=clamp((c-0.5)*uCon+0.5,0.0,1.0); c=mix(c,c*c*(3.0-2.0*c),(uCon-1.0)*0.6); float l2=dot(c,vec3(0.2126,0.7152,0.0722)); c=max(mix(vec3(l2),c,uSat),0.0);
    vec3 sep=vec3(l)*vec3(1.08,0.93,0.72); c=mix(c,sep,uSepia);
    c*=1.0-uVig*smoothstep(0.1,0.9,r2*2.3);
    c*=1.0-uScan*0.22*(0.5+0.5*sin(vUv.y*uRes.y*1.5708));
    float n=h(vUv*uRes+fract(uTime*7.13)*91.7)-0.5; c+=n*uGrain*(1.15-l*0.6);
    c=mix(c,vec3(1.0,0.94,0.84),uFlash); c=mix(c,vec3(0.0706,0.0784,0.0667),uFade);
    gl_FragColor=vec4(c,1.0); }`
};

export class Engine {
  constructor(canvas) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    R.setPixelRatio(Q.dpr); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; R.localClippingEnabled = true; // Khronos PBR Neutral: malzeme renklerini soldurmadan korur (AgX sahneyi gri ve sütlü gösteriyordu)
    this.pmrem = new THREE.PMREMGenerator(R);
    const s0 = new THREE.Scene(), c0 = new THREE.PerspectiveCamera(40, 1, 0.01, 200);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa });
    this.composer = new EffectComposer(R, rt);
    this.pass = new RenderPass(s0, c0); this.composer.addPass(this.pass);
    this.aoCam = new THREE.PerspectiveCamera(); if (Q.ao) { this.ao = new GTAOPass(s0, this.aoCam, 4, 4); this.ao.blendIntensity = 0.9; this.ao.updateGtaoMaterial({ radius: 0.32, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 12, distanceFallOff: 1 }); this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 }); this.composer.addPass(this.ao); } // ortam kapanması (köşe ve temas gölgeleri)
    this.bokeh = new BokehPass(s0, c0, { focus: 1, aperture: 0.004, maxblur: 0.008 }); this.bokeh.enabled = false; this.composer.addPass(this.bokeh);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.42, 1.02); this.bloom.enabled = Q.bloom; this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader); this.composer.addPass(this.grade);
    this.U = this.grade.uniforms; this.time = 0; this.dofWanted = false;
    this.resize(); addEventListener('resize', () => this.resize());
  }
  view(scene, camera) { this.scene = scene; this.camera = camera; this.pass.scene = scene; this.pass.camera = camera; this.bokeh.scene = scene; this.bokeh.camera = camera; camera.layers.enable(1); this.prepLayers(scene); if (this.ao) this.ao.scene = scene; this.resizeCam(); }
  // saydam, eklemeli, nokta ve sprite nesneleri katman 1'e: ana kamera görür, AO ve gölge hesabı onları yok sayar
  prepLayers(scene) { scene.traverse((o) => { const m = o.material; if (o.isPoints || o.isSprite || o.isLine || o.userData.noAO || (o.isMesh && m && !Array.isArray(m) && (m.transparent || m.blending === THREE.AdditiveBlending || (m.isShaderMaterial && m.side === THREE.BackSide)))) o.layers.set(1); }); }
  aoRadius(r) { if (this.ao) this.ao.updateGtaoMaterial({ radius: r }); }
  dof(on, focus = 1, aperture = 0.004, maxblur = 0.008) { this.dofWanted = on; this.bokeh.enabled = on && Q.bokeh; const u = this.bokeh.uniforms; u.focus.value = focus; u.aperture.value = aperture; u.maxblur.value = maxblur; }
  focus(f) { this.bokeh.uniforms.focus.value = f; }
  resize() {
    const w = innerWidth, h = innerHeight; this.R.setPixelRatio(Q.dpr); this.R.setSize(w, h, false); this.composer.setPixelRatio(Q.dpr); this.composer.setSize(w, h);
    this.U.uRes.value.set(w * Q.dpr, h * Q.dpr); this.resizeCam();
  }
  resizeCam() { if (!this.camera) return; const a = innerWidth / innerHeight; this.camera.aspect = a; this.camera.updateProjectionMatrix(); }
  render(dt) { this.time += dt; this.U.uTime.value = this.time; if (!this.scene) return; if (this.ao) { this.aoCam.copy(this.camera); this.aoCam.layers.set(0); this.aoCam.updateMatrixWorld(); } this.composer.render(dt); }
  // HDR dosyaları yayın ortamında base64 metin olarak taşınır (.hdr.b64.txt) ve tarayıcıda çözülür
  async hdr(url) { const d = new RGBELoader().parse(await b64(url)); const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true; const env = this.pmrem.fromEquirectangular(t).texture; t.dispose(); return env; }
  degrade() { if (this.ao && this.ao.enabled) { this.ao.enabled = false; return true; } if (Q.dpr > 0.8) { Q.dpr = Math.max(0.75, Q.dpr - 0.25); this.resize(); return true; } if (this.bloom.enabled) { this.bloom.enabled = false; return true; } return false; }
}

async function b64(url) { try { const r0 = await fetch(url); if (r0.ok && !/text\/html/.test(r0.headers.get('content-type') || '')) return new Uint8Array(await r0.arrayBuffer()).buffer; } catch (e) { /* düz dosya yoksa .b64.txt dene */ } const r = await fetch(url + '.b64.txt'); if (!r.ok) throw new Error(url + ' ' + r.status); const s = atob((await r.text()).trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
const gl = new GLTFLoader();
export async function gltf(url) { const buf = await b64(url); const cib = window.createImageBitmap; let g; try { window.createImageBitmap = undefined; g = await gl.parseAsync(buf, ''); } finally { window.createImageBitmap = cib; } /* gömülü dokular <img> ile yüklenir */ g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }

/* ---------- ARA GEÇİŞLER (tween) ---------- */
const TW = [];
// real: true → geçiş gerçek saatle ilerler (kare süresi kısılmaz; yavaş bir kare geçişi uzatmaz)
export function tween(dur, fn, { ease: e = ease.inOut, delay = 0, real = false } = {}) {
  let res; const p = new Promise((r) => (res = r)); const t = { t: -delay, dur: Math.max(1e-4, dur), fn, e, res, dead: false, real };
  if (reducedMotion) { t.t = t.dur; } TW.push(t); p.cancel = () => { t.dead = true; res(); }; return p;
}
export function updateTweens(dt, raw = dt) { for (let i = TW.length - 1; i >= 0; i--) { const t = TW[i]; if (t.dead) { TW.splice(i, 1); continue; } t.t += t.real ? Math.min(raw, 0.5) : dt; if (t.t < 0) continue; const k = clamp(t.t / t.dur); t.fn(t.e(k), k); if (k >= 1) { TW.splice(i, 1); t.res(); } } }
export const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

/* ---------- GEOMETRİ & MALZEME YARDIMCILARI ---------- */
export const G = {
  lathe: (pts, seg = 48, phi = 0, len = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, phi, len),
  rbox: (w, h, d, r = 0.01, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)),
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt, rb, h, seg = 32, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open),
  sph: (r, ws = 32, hs = 24) => new THREE.SphereGeometry(r, ws, hs),
  plane: (w, h, sx = 1, sy = 1) => new THREE.PlaneGeometry(w, h, sx, sy),
  disc: (r, seg = 48) => new THREE.CircleGeometry(r, seg),
  torus: (R, r, rs = 12, ts = 48, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
  tube: (pts, r, seg = 64, rs = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed), seg, r, rs, closed),
  extrude: (shape, depth, bevel = 0.002, bs = 2) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: bs, curveSegments: 24 }); g.center(); return g; },
  rrShape: (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
};
export function mesh(geo, mat, parent, { pos, rot, scale, cast = true, recv = true, name, act } = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; if (name) m.name = name;
  if (pos) m.position.set(pos[0], pos[1], pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); if (scale != null) (typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(scale[0], scale[1], scale[2]));
  if (act) m.userData.act = act; if (parent) parent.add(m); return m;
}
// görünür parçaların sınır kutusu (gizli akış/buhar gibi yardımcıları saymaz)
export function visibleBox(obj) { const box = new THREE.Box3(), b = new THREE.Box3(); obj.updateMatrixWorld(true);
  obj.traverseVisible((o) => { if (o.isMesh && o.geometry && !o.userData.noBox && !(o.material && o.material.blending === THREE.AdditiveBlending && o.userData.fx)) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.union(b); } }); return box; }
export function group(parent, pos, rot) { const g = new THREE.Group(); if (pos) g.position.set(pos[0], pos[1], pos[2]); if (rot) g.rotation.set(rot[0], rot[1], rot[2]); if (parent) parent.add(g); return g; }
export const M = {
  std: (color, roughness = 0.6, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o }),
  phys: (o) => new THREE.MeshPhysicalMaterial(o),
  glass: ({ color = '#ffffff', rough = 0.02, ior = 1.5, thick = 0.004, att = '#ffffff', attDist = 1, disp = 0, o = {} } = {}) => new THREE.MeshPhysicalMaterial({ color, transmission: 1, roughness: rough, ior, thickness: thick, attenuationColor: att, attenuationDistance: attDist, dispersion: disp, specularIntensity: 1, envMapIntensity: 1.25, ...o }),
  liquid: (att, attDist = 0.03, o = {}) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.03, ior: 1.34, thickness: 0.03, attenuationColor: att, attenuationDistance: attDist, specularIntensity: 1, ...o }),
  brass: (rough = 0.3, o = {}) => new THREE.MeshStandardMaterial({ color: '#b98d48', roughness: rough, metalness: 1, ...o }),
  chrome: (rough = 0.1, o = {}) => new THREE.MeshStandardMaterial({ color: '#d9dbde', roughness: rough, metalness: 1, ...o }),
  bakelite: (color, rough = 0.28, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.8, clearcoatRoughness: 0.12, ...o }),
  ceramic: (color = '#f4f1ea', o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, ...o }),
  fabric: (color, sheen = '#ffffff', o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.55, ...o }),
  paper: (map, o = {}) => new THREE.MeshStandardMaterial({ color: '#ffffff', map, roughness: 0.88, ...o }),
  // ince cam: yalnızca yansıma ekleyen kabuk (içindeki sıvı/alev görünür kalır)
  shell: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.035, metalness: 0, ior: 1.5, specularIntensity: 1, envMapIntensity: 2.4, clearcoat: 0.7, clearcoatRoughness: 0.03, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o }),
  glow: (color, intensity = 2, o = {}) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, roughness: 1, ...o })
};
