// Lost & Found — bağımsız inceleme alanı: yumuşak fon, kaide, gerçek gölge, nesnenin dünyasına göre ışık
import { THREE, G, M, mesh, group, visibleBox, clamp, Q } from './core.js';
import * as TX from './tex.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TINT = { ev: ['#efe2cc', '#cdb796'], sokak: ['#f1dccb', '#c9ab8e'], muze: ['#ece6da', '#cfc6b6'] };

export function buildStage() {
  const S = new THREE.Scene(); S.name = 'stage';
  const fon = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#ece6da') }, bot: { value: new THREE.Color('#cfc6b6') }, dim: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z=gl_Position.w*0.9999; }',
    fragmentShader: 'uniform vec3 top,bot; uniform float dim; varying vec3 vP; void main(){ float h=clamp(normalize(vP).y*1.6+0.35,0.0,1.0); gl_FragColor=vec4(mix(bot,top,h)*dim,1.0); }' }));
  fon.userData.noAO = true; fon.renderOrder = -1; fon.frustumCulled = false; S.add(fon);
  const floorM = M.std('#d6cab4', 0.92, 0, { map: TX.plaster({ base: '#d6cab4' }) }); const floor = mesh(new THREE.CircleGeometry(30, 64), floorM, S, { rot: [-Math.PI / 2, 0, 0], cast: false }); floor.receiveShadow = true;
  const plinth = group(S); const trav = TX.travertine({ rep: [0.5, 0.5], seed: 31 });
  const body = mesh(G.cyl(1, 1, 1, 72), M.phys({ color: '#efe7da', map: trav.map, normalMap: trav.normalMap, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.45 }), plinth, { pos: [0, 0.5, 0] });
  const ring = mesh(G.torus(1, 0.012, 8, 96), M.brass(0.3, { color: '#b08c5a' }), plinth, { rot: [Math.PI / 2, 0, 0] });
  const key = new THREE.DirectionalLight('#fff0db', 2.6); key.castShadow = true; key.shadow.mapSize.set(Q.tier === 'low' ? 1024 : 2048, Q.tier === 'low' ? 1024 : 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.01; S.add(key, key.target);
  const fill = new THREE.HemisphereLight('#fff7ea', '#b6a585', 0.55); S.add(fill);
  const rim = new THREE.DirectionalLight('#dfe7ff', 1.3); S.add(rim, rim.target);
  const tv = new THREE.PointLight('#9fb6ff', 0, 4, 1.6); S.add(tv);
  const R = { S, plinth, floor, key, fill, rim, tv, fon, H: 0.86 };
  // nesneyi kaideye yerleştir; kaidenin ölçüsü nesneye göre
  R.place = (obj, { hidePlinth = false } = {}) => { obj.g.position.set(0, 0, 0); S.add(obj.g); obj.g.updateMatrixWorld(true);
    const b = visibleBox(obj.g), sz = b.getSize(V()), c = b.getCenter(V()); const pr = clamp(Math.max(sz.x, sz.z) * 0.78, 0.14, 0.62), H = hidePlinth ? 0 : R.H;
    obj.g.position.set(-c.x, H - b.min.y, -c.z); plinth.visible = !hidePlinth; body.scale.set(pr, H, pr); body.position.y = H / 2; ring.scale.set(pr, pr, 1); ring.position.y = H;
    obj.g.updateMatrixWorld(true); const b2 = visibleBox(obj.g), center = b2.getCenter(V()), size = b2.getSize(V()), rad = Math.max(0.05, size.length() / 2);
    key.position.set(center.x - rad * 3.2, center.y + rad * 5.5, center.z + rad * 4); key.target.position.copy(center); const sc = key.shadow.camera, e = Math.max(rad * 2.2, pr * 1.3); sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = rad * 0.5; sc.far = rad * 16 + 2; sc.updateProjectionMatrix();
    rim.position.set(center.x + rad * 4, center.y + rad * 2.5, center.z - rad * 4.5); rim.target.position.copy(center); tv.position.set(center.x, center.y, center.z + rad * 1.4);
    return { center, size, rad, top: H }; };
  R.setWorld = (world, envs) => { S.environment = envs[world] || envs.muze; S.environmentIntensity = world === 'ev' ? 0.7 : world === 'sokak' ? 0.65 : 0.55; const t = TINT[world] || TINT.muze; fon.material.uniforms.top.value.set(t[0]); fon.material.uniforms.bot.value.set(t[1]); R.mood(0); };
  // "Bir Evde Akşam": televizyon açıldığında oda kararır, ekran ışığı yayılır
  R.mood = (k, color = '#9fb6ff') => { const d = 1 - 0.62 * k; key.intensity = 2.6 * d; fill.intensity = 0.55 * (1 - 0.5 * k); rim.intensity = 1.3 * d; fon.material.uniforms.dim.value = 1 - 0.55 * k; S.environmentIntensity = (S.environmentIntensity || 0.6); tv.intensity = 3.2 * k; tv.color.set(color); };
  return R;
}
