/* 조명과 디머 계산, 빛줄기 */
import * as THREE from 'three';
import { GEAR } from './settings.js';
import { hub, clamp, fmt, CH, inStage, SHOW_SPACE, cue, item, light, spotAt, poly, sides } from './core.js';
import { phone, ubox, ucyl, part, wipe } from './kit.js';
import { nrm } from './things.js';

const maps = new Map();
function shutter(l) { // 엘립의 셔터와 고보를 빛 모양 그림으로 만든다. 그림의 위쪽이 무대 안쪽
  if (l.type !== 'ellip' || !(l.cl || l.cr || l.ct || l.cb || l.gobo)) return null; const key = [l.cl, l.cr, l.ct, l.cb, l.gobo].join(); if (maps.has(key)) return maps.get(key);
  const k = document.createElement('canvas'), N = k.width = k.height = 256, g = k.getContext('2d'); g.fillStyle = l.gobo ? '#000' : '#fff'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff';
  if (l.gobo === 'window') for (const x of [62, 134]) for (const y of [48, 132]) g.fillRect(x, y, 60, 76);
  else if (l.gobo === 'bars') for (let x = 30; x < 230; x += 34) g.fillRect(x, 20, 18, 216);
  else if (l.gobo === 'leaf') for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * 112; g.save(); g.translate(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); g.rotate(a * 1.7); g.beginPath(); g.ellipse(0, 0, 15, 6.5, 0, 0, 7); g.fill(); g.restore(); }
  else if (l.gobo === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 42 : 104; g.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } g.fill(); }
  g.fillStyle = '#000'; const q = v => v / 100 * N; g.fillRect(0, 0, q(l.cl), N); g.fillRect(N - q(l.cr), 0, N, N); g.fillRect(0, 0, N, q(l.ct)); g.fillRect(0, N - q(l.cb), N, N);
  const tx = new THREE.CanvasTexture(k); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; if (maps.size > 40) { maps.forEach(m => m.dispose()); maps.clear(); } maps.set(key, tx); return tx; }
const BRIGHT = .075, power = (l, v) => { const g = GEAR[l.type], c = a => 1 - Math.cos(a * Math.PI / 180); return g[1] * g[6] * BRIGHT * c(24) / c(l.angle) * (v / 100) ** 1.4; }; // 같은 밝기라면 나오는 빛의 양이 같다: 좁히면 한곳에 모여 진해지고, 넓히면 퍼진 만큼 연해진다
export let lamps = [], lightTags = [];
// 조명 모드에서 조명을 하나 고르면 그 조명만 밝게, 나머지와 작업등은 어둡게 보여 준다. 저장된 장면의 밝기는 바꾸지 않는다
hub.solo = true; const alone = () => hub.solo && hub.tab === 'light' && !!light(), workNow = () => (alone() ? Math.min(hub.shown.work, 5) : hub.shown.work) / 100 * 3;
export const level = l => { const v = l.ch ? hub.shown.lv[l.ch] || 0 : 0; return !alone() ? v : l.id === hub.selL ? v || 80 : v * .12; };
// 빛줄기: 원뿔의 줄마다 바닥이나 벽에 닿는 곳까지 잇는다. 그래서 공중에서 잘린 면이 생기지 않는다
const probe = new THREE.Raycaster(), beams = new Map();
function firstHit(from, dir) { probe.set(from, dir); probe.near = .3; probe.far = 30; for (const h of probe.intersectObjects(hub.solid, false)) { if (!h.face) continue; nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); return { p: h.point, d: h.distance, up: Math.abs(nrm.y) > .6 }; } return null; }
export function beam(from, dir, a) { const key = [...from.toArray(), ...dir.toArray(), a].map(v => v.toFixed(3)).join(); if (beams.has(key)) return beams.get(key).clone(); const N = phone ? 24 : 40, u = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(dir, u), p = [0, 0, 0], ix = [], e = new THREE.Vector3();
  for (let k = 0; k < N; k++) { const f = k / N * Math.PI * 2; e.copy(dir).multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a) * Math.cos(f)).addScaledVector(v, Math.sin(a) * Math.sin(f)); const h = firstHit(from, e), d = h ? h.d : e.y < -.02 ? Math.min(30, (from.y + hub.S.stage.rise) / -e.y) : 12; p.push(e.x * d, e.y * d, e.z * d); ix.push(0, k + 1, (k + 1) % N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); if (beams.size > 80) beams.clear(); beams.set(key, g); return g.clone(); }
export function buildLights(keep) {
  wipe(hub.lightsG); lamps = []; lightTags = []; const c = cue(); if (!keep) { hub.fading = 0; hub.shown = { work: c.work, lv: { ...c.lv } }; } hub.hemi.intensity = workNow();
  const lit = l => Math.max(level(l), keep && l.ch ? c.lv[l.ch] || 0 : 0), shape = l => (alone() && l.id === hub.selL ? 2 : 0) + (shutter(l) ? 1 : 0);
  const live = hub.S.rig.filter(lit).sort((a, b) => shape(b) - shape(a) || power(b, lit(b)) - power(a, lit(a))).slice(0, 16), mapMax = phone ? 2 : 4, max = hub.lite ? 0 : phone ? 1 : 4; let sh = 0;
  live.forEach(l => { const g = GEAR[l.type], s = new THREE.SpotLight(l.color, power(l, level(l)), 0, l.angle * Math.PI / 180, g[5], 2), m = shutter(l); s.position.set(...spotAt(l)); s.target.position.set(l.tx, l.ty, l.tz);
    if (sh < (m ? mapMax : max)) { sh++; s.castShadow = true; s.map = m; s.shadow.mapSize.setScalar(phone ? 512 : 1024); s.shadow.bias = -.002; s.shadow.normalBias = .03; s.shadow.camera.near = .2; s.shadow.camera.far = 40; } hub.lightsG.add(s, s.target); lamps.push([l, s]); });
  if (!hub.showGuides) return;
  hub.S.rig.forEach(l => { const from = new THREE.Vector3(...spotAt(l)), to = new THREE.Vector3(l.tx, l.ty, l.tz), len = from.distanceTo(to) || .1, dir = to.clone().sub(from).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir), on = lit(l), a = l.angle * Math.PI / 180;
    const f = new THREE.Group(), R = l.type === 'big' ? .34 : l.type === 'par' ? .2 : l.type === 'ellip' ? .19 : .25, H = l.type === 'ellip' ? .62 : l.type === 'big' ? .42 : .32, body = l.id === hub.selL ? '#c22b50' : '#2b2b30'; f.position.copy(from); f.quaternion.copy(q);
    part(f, ucyl, body, R, H, R, 0, H / 2 - .06, 0); part(f, ubox, body, R + .08, .03, .03, 0, H * .6, 0); if (l.type === 'fresnel' || l.type === 'big') [-1, 1].forEach(s => part(f, ubox, body, R * .9, .14, .012, 0, -.12, s * R * .55, s * -.35)); if (l.type === 'ellip') [-1, 1].forEach(s => { part(f, ubox, '#9a9aa0', .12, .012, .03, s * R * .7, .12, 0); part(f, ubox, '#9a9aa0', .03, .012, .12, 0, .12, s * R * .7); });
    const lens = new THREE.Mesh(ucyl, new THREE.MeshBasicMaterial({ color: on ? l.color : '#55555a' })); lens.scale.set(R * .9, .02, R * .9); lens.position.y = -.065; lens.userData.own = true; f.add(lens); f.traverse(o => { o.userData.light = l.id; o.castShadow = false; }); hub.lightsG.add(f);
    if (l.bar === 3) { const st = new THREE.Group(), base = Math.abs(l.x) < hub.G.w / 2 && inStage([l.x, l.z]) ? 0 : -hub.S.stage.rise; part(st, ucyl, '#2b2b30', .035, l.y - base, .035, l.x, (l.y + base) / 2, l.z); part(st, ucyl, '#2b2b30', .5, .03, .5, l.x, base + .015, l.z); st.traverse(o => o.castShadow = false); hub.lightsG.add(st); }
    if (hub.tab !== 'light') return; lightTags.push({ id: l.id, p: from.clone().add(new THREE.Vector3(0, .3, 0)), t: l.ch ? l.ch[0] === 'M' ? l.ch[1] : '소' + l.ch[1] : '?', c: (l.ch ? l.ch[0] === 'M' ? 'main' : 'so' : 'bad') + (l.id === hub.selL ? ' pick' : '') });
    if (on || l.id === hub.selL) { const geo = beam(from, dir, a); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: l.color, transparent: true, opacity: l.id === hub.selL ? clamp(.07 * Math.sqrt((1 - Math.cos(.42)) / (1 - Math.cos(a))), .03, .2) : .008, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.copy(from); m.userData.own = true; m.raycast = () => {}; hub.lightsG.add(m); }
    if (l.id === hub.selL) { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.RingGeometry(.16, .24, 32), new THREE.MeshBasicMaterial({ color: '#ff4d7a', depthTest: false, transparent: true })), d = new THREE.Mesh(new THREE.CircleGeometry(.4, 20), new THREE.MeshBasicMaterial({ color: '#ff4d7a', depthTest: false, transparent: true, opacity: .25 })); { const c = firstHit(from, dir); if (c && !inStage([l.tx, l.tz]) && c.up) g.position.copy(c.p).setY(c.p.y + .02); else g.position.set(l.tx, .02, l.tz); } [o, d].forEach(m => { m.rotation.x = -Math.PI / 2; m.renderOrder = 6; m.userData = { own: true, aim: l.id }; g.add(m); }); hub.lightsG.add(g); } });
}
export function goScene(id) { // 다음 장면으로 넘어가는 모습을 정한 시간만큼 보여 준다
  const from = JSON.parse(JSON.stringify(hub.shown)); hub.S.scene = id; const c = cue(), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : c.fade * 1000; hub.shown = from; buildLights(true); const t0 = performance.now(), me = hub.fading = Math.random() + 1;
  const step = now => { if (hub.fading !== me) return; const k = T ? clamp((now - t0) / T, 0, 1) : 1, mix = (a, b) => a + (b - a) * k; hub.shown = { work: mix(from.work, c.work), lv: Object.fromEntries(CH.map(q => [q, mix(from.lv[q] || 0, c.lv[q] || 0)])) }; hub.hemi.intensity = workNow(); lamps.forEach(([l, s]) => s.intensity = power(l, level(l))); if (k < 1) { hub.draw(); requestAnimationFrame(step); } else { buildLights(); hub.draw(true); } }; requestAnimationFrame(step); }
export let tags = [];
export function buildGuides() {
  wipe(hub.guideG); tags = []; const i = item(); if (!i) return;
  const line = (pts, c) => { const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, depthTest: false })); o.userData.own = true; o.renderOrder = 5; hub.guideG.add(o); };
  // 고른 물건의 바닥 테두리. 원기둥과 구는 동그랗게 그린다
  const P = i.kind === 'cylinder' || i.kind === 'ball' ? Array.from({ length: 48 }, (_, k) => [i.x + Math.cos(k * Math.PI / 24) * i.w / 2, i.z + Math.sin(k * Math.PI / 24) * i.w / 2]) : poly(i), y = i.y + .03; line([...P, P[0]].map(p => new THREE.Vector3(p[0], y, p[1])), '#ffffff');
  if (SHOW_SPACE) sides(i).forEach(s => { if (s.d < .03) return; const ok = s.d >= hub.S.stage.pass, a = new THREE.Vector3(s.a[0], y, s.a[1]), b = new THREE.Vector3(s.b[0], y, s.b[1]); line([a, b], ok ? '#3fe0c5' : '#ff6b57'); tags.push({ p: a.clone().add(b).multiplyScalar(.5), t: fmt(s.d), ok }); });
}

Object.assign(hub, { beams });
