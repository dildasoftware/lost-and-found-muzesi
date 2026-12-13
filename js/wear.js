// Lost & Found V3 — öncelikli nesnelere malzemeye göre kullanım izi (yalnızca müzedeki kopyalar)
import { THREE } from './core.js';
import * as TX from './tex.js';
export const WEAR = { kaset: 'plastic', telefon: 'plastic', tv: 'plastic', radyoteyp: 'plastic', mektup: 'paper', semaver: 'metal', sekerlik: 'glass', misket: 'glass', lambaliradyo: 'plastic', pikap: 'plastic', kolonya: 'glass', gazlambasi: 'glass', jeton: 'metal', kumbara: 'plastic' };
const metalish = (m) => m.metalness > 0.5;
export function applyWear(root, id, seed = 1) { const want = WEAR[id]; if (!want) return 0; let n = 0;
  root.traverse((o) => { if (!o.isMesh || !o.material || Array.isArray(o.material)) return; const m = o.material;
    if (!(m.isMeshStandardMaterial) || m.roughnessMap || m.blending === THREE.AdditiveBlending || m.userData.noWear) return;
    if (m.emissiveMap || (m.emissiveIntensity > 0.6 && m.emissive && m.emissive.getHex() !== 0)) return; // ekranlar, ışıklar
    const isGlass = m.transmission > 0.2 || (m.transparent && m.opacity < 0.7); const kind = isGlass ? 'glass' : metalish(m) ? 'metal' : want === 'paper' ? 'paper' : want === 'glass' ? 'plastic' : want;
    o.geometry.computeBoundingSphere(); const rad = Math.max(0.01, o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z)), rep = Math.max(0.6, Math.min(4, rad * 7));
    // malzeme yerinde güncellenir (nesnenin api'si aynı malzemeyi tutuyor olabilir); bir malzeme bir kez işlenir
    if (m.userData.worn) return; m.userData.worn = true; const w = TX.wear({ kind, seed: seed + (kind === 'metal' ? 7 : 0) });
    m.roughnessMap = w.rough.clone(); m.roughnessMap.repeat.set(rep, rep); m.roughnessMap.needsUpdate = true;
    if (!m.normalMap && kind !== 'glass') { m.normalMap = w.nrm.clone(); m.normalMap.repeat.set(rep, rep); m.normalMap.needsUpdate = true; m.normalScale = new THREE.Vector2(0.14, 0.14); }
    if (kind === 'glass') m.roughness = Math.max(m.roughness, 0.06); else m.roughness = Math.min(1, m.roughness * 1.08 + 0.02);
    m.needsUpdate = true; n++; });
  return n; }
