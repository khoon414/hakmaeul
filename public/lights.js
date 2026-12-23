/* 조명과 디머 계산 */
import * as THREE from 'three';
import { GEAR, HAZE, BARS } from './settings.js';
import { hub, clamp, fmt, CH, inStage, SHOW_SPACE, cue, outOf, glowOf, outAll, item, light, spotAt, poly, sides } from './core.js';
import { phone, ucyl, ink, LAMPBLACK, part, lampBody, wipe } from './kit.js';
import { roof } from './theater.js';
import { firstHit, edge, airMesh, flareMesh } from './haze.js';
import { soft, room, spot, cast } from './shadow.js';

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
// 번호 상자: 맞춰 둔 밝기가 셀수록 흰색에 가깝다. 숫자는 어두운 상자에서 흰색, 밝은 상자에서 진한 색이라 늘 읽힌다
const boxOf = v => { const k = glowOf(v), m = (a, b) => Math.round(a + (b - a) * k); return { bg: `rgb(${m(38, 255)},${m(28, 255)},${m(33, 255)})`, ink: k > .37 ? '#2a0610' : '#fff' }; };
export let lamps = [], lightTags = [];
// 조명 탭에서 조명을 하나 고르면 그 조명만 밝게, 나머지와 작업등은 어둡게 보여 준다. 저장된 장면의 밝기는 바꾸지 않는다
hub.solo = true; const picked = () => hub.tab === 'light' && hub.sub === 'rig' && light(), alone = () => hub.solo && !!picked(), workNow = () => (alone() ? Math.min(hub.shown.work, 5) : hub.shown.work) / 100 * 3;
export const level = l => { const v = l.ch ? hub.shown.lv[l.ch] || 0 : 0; return !alone() ? v : l.id === hub.selL ? v || cue().lv[l.ch] || 80 : v * .12; };
// 스탠드의 방향. pan은 좌우(0 무대 안쪽, 90 오른쪽, 180 객석 쪽), tilt는 위아래(0 수평, +는 위). 저장은 비추는 곳(tx, ty, tz)으로 한다
const eye = new THREE.Raycaster(), landing = (from, dir) => { eye.set(from, dir); eye.near = .3; eye.far = 24; const h = eye.intersectObjects([...hub.solid, ...roof.children, ...hub.itemsG.children], true).find(h => h.face); return h && { p: h.point, n: h.face.normal.clone().transformDirection(h.object.matrixWorld) }; };
export const facing = l => { const x = l.tx - l.x, y = l.ty - l.y, z = l.tz - l.z, D = 180 / Math.PI; return { pan: Math.round(Math.atan2(x, -z) * D), tilt: Math.round(Math.atan2(y, Math.hypot(x, z)) * D) }; };
export function steer(l, change) { const { pan, tilt } = { ...facing(l), ...change }, a = pan * Math.PI / 180, b = tilt * Math.PI / 180, from = new THREE.Vector3(l.x, l.y, l.z), dir = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)), p = landing(from, dir)?.p || from.addScaledVector(dir, 3); [l.tx, l.ty, l.tz] = p.toArray().map(v => +v.toFixed(3)); }
let air = []; // 디머가 바뀌면 함께 밝기를 바꿀 렌즈 번짐
const glow = l => Math.sqrt(clamp(level(l), 0, 100) / 100);
export function buildLights(keep) {
  wipe(hub.lightsG); lamps = []; lightTags = []; air = []; const c = cue(); if (!keep) { hub.fading = 0; hub.shown = outAll(c); } hub.hemi.intensity = workNow();
  const lit = l => Math.max(level(l), keep && l.ch ? outOf(c, l.ch) : 0), shape = l => (alone() && l.id === hub.selL ? 2 : 0) + (shutter(l) ? 1 : 0);
  const live = hub.S.rig.filter(lit).sort((a, b) => shape(b) - shape(a) || power(b, lit(b)) - power(a, lit(a))).slice(0, 16), mapMax = phone ? 2 : 4, real = soft(), max = hub.lite ? 0 : phone ? 1 : real ? 16 : 4; let sh = 0, left = room();
  live.forEach((l, k) => { const r = edge(l), s = spot(k), m = shutter(l); s.color.set(l.color); s.intensity = power(l, level(l)) * r.k; s.angle = r.a; s.penumbra = r.soft; s.position.set(...spotAt(l)); s.target.position.set(l.tx, l.ty, l.tz);
    if (sh < (m ? mapMax : max) && left >= (m ? 2 : 1)) { sh++; left -= m ? 2 : 1; cast(s, l, m); } hub.lightsG.add(s, s.target); lamps.push([l, s, r.k]); });
  // 렌즈 번짐: 켜진 조명에, 휴대폰에서는 가장 센 몇 개에만. 조명 모드에서 고른 조명은 어디를 비추는지 알 수 있게 종류와 상관없이, 꺼져 있어도 빛줄기를 보여 준다
  const me = hub.showGuides && picked(), flares = new THREE.Group(), line = l => { const from = new THREE.Vector3(...spotAt(l)); return [from, new THREE.Vector3(l.tx, l.ty, l.tz).sub(from).normalize()]; };
  // 빛줄기: 켜진 엘립과 소파에만. 퍼넬은 뿌옇기만 하고 느려서 그리지 않는다. 여러 대면 겹쳐서 하얗게 뜨지 않게 하나씩은 옅게 한다
  const strong = l => l.sort((a, b) => power(b, lit(b)) - power(a, lit(a))), rays = hub.fx && !hub.lite && !hub.thin ? strong(live.filter(l => HAZE.rays.includes(l.type) && l !== me)).slice(0, phone ? HAZE.phone : 12) : [], crowd = Math.min(1, (3 / (rays.length || 1)) ** .7);
  if (me) { const ray = airMesh(0, me, ...line(me), me.angle * Math.PI / 180), on = rays.length < (phone ? HAZE.phone : 12) && HAZE.rays.includes(me.type); ray.o.userData.air = true; hub.lightsG.add(ray.o); air.push(() => ray.set(Math.max(.6, on ? glow(me) * crowd : 0))); }
  hub.beamsOn = rays.length > 0; rays.forEach((l, k) => { const ray = airMesh(k + 1, l, ...line(l), l.angle * Math.PI / 180); ray.o.userData.air = true; hub.lightsG.add(ray.o); air.push(() => ray.set(glow(l) * crowd)); });
  if (hub.fx && !hub.lite && hub.showGuides) [...rays, ...strong(live.filter(l => !rays.includes(l)))].slice(0, phone ? HAZE.phone : 16).forEach((l, k) => { const f = flareMesh(k, l, ...line(l)); flares.add(f.o); air.push(() => f.set(glow(l))); });
  hub.lightsG.add(flares); air.forEach(f => f());
  // 조명을 끄는 동안(hub.hang) 걸 수 있는 바튼을 보여 준다. 지금 걸린 바튼은 밝고 굵게
  if (hub.hang != null) BARS.forEach(([z, len], k) => { const on = k === hub.hang, g = new THREE.Group(), o = part(g, ucyl, new THREE.MeshBasicMaterial({ color: on ? '#ffc93c' : '#8d7440', toneMapped: false }), on ? .1 : .065, len, on ? .1 : .065, 0, hub.S.stage.lamp + .2, z - hub.G.d / 2, 0, Math.PI / 2); o.castShadow = o.receiveShadow = false; hub.lightsG.add(g); lightTags.push({ p: new THREE.Vector3(-len / 2 - .35, hub.S.stage.lamp + .2, z - hub.G.d / 2), t: `${k + 1}번 바튼`, c: 'rod' + (on ? ' on' : '') }); });
  if (!hub.showGuides) return;
  hub.S.rig.forEach(l => { const from = new THREE.Vector3(...spotAt(l)), to = new THREE.Vector3(l.tx, l.ty, l.tz), dir = to.clone().sub(from).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir), on = lit(l);
    // 옆으로 비출 때도 몸통이 기울지 않게 가로축을 수평으로 맞춘다
    const f = new THREE.Group(), flat = Math.hypot(dir.x, dir.z) > .01, X = flat ? new THREE.Vector3(-dir.z, 0, dir.x).normalize() : new THREE.Vector3(1, 0, 0), Y = dir.clone().negate();
    q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); f.position.copy(from);
    lampBody(f, l.type, () => ink(l.id === hub.selL ? '#ff4f80' : LAMPBLACK), new THREE.MeshBasicMaterial({ color: on ? l.color : '#2a2c31' }), q, Math.atan2(-X.z, X.x), l.bar === 3).userData.own = true; f.traverse(o => { o.userData.light = l.id; }); hub.lightsG.add(f);
    if (l.bar === 3) { const st = new THREE.Group(), base = Math.abs(l.x) < hub.G.w / 2 && inStage([l.x, l.z]) ? 0 : -hub.S.stage.rise; part(st, ucyl, '#2b2b30', .035, l.y - base, .035, l.x, (l.y + base) / 2, l.z); part(st, ucyl, '#2b2b30', .5, .03, .5, l.x, base + .015, l.z); st.traverse(o => o.castShadow = false);
      // 봉은 가늘어서 잡기 어렵다. 보이지 않는 굵은 기둥을 둘러서 스탠드 어디를 잡아도 옮길 수 있게 한다
      part(st, ucyl, new THREE.MeshBasicMaterial({ visible: false }), .36, l.y - base, .36, l.x, (l.y + base) / 2, l.z).castShadow = false; st.traverse(o => { o.userData.light = l.id; }); hub.lightsG.add(st); }
    if (hub.tab !== 'light') return; lightTags.push({ id: l.id, p: from.clone().add(new THREE.Vector3(0, .3, 0)), t: l.ch ? l.ch[0] === 'M' ? l.ch[1] : '소' + l.ch[1] : '?', ...boxOf(l.ch ? outOf(c, l.ch) : 0), c: 'main' + (l.id === hub.selL ? ' pick' : '') });
    if (l === picked()) { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.RingGeometry(.16, .24, 32), new THREE.MeshBasicMaterial({ color: '#ff4d7a', depthTest: false, transparent: true })), d = new THREE.Mesh(new THREE.CircleGeometry(.4, 20), new THREE.MeshBasicMaterial({ color: '#ff4d7a', depthTest: false, transparent: true, opacity: .25 })); if (l.bar === 3) { const c = landing(from, dir), n = c && c.p.distanceTo(to) < .2 ? c.n : dir.clone().negate(); if (n.dot(dir) > 0) n.negate(); g.position.copy(to).addScaledVector(n, .02); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); } else { const c = firstHit(from, dir); if (c && !inStage([l.tx, l.tz]) && c.up) g.position.copy(c.p).setY(c.p.y + .02); else g.position.set(l.tx, .02, l.tz); } [o, d].forEach(m => { m.rotation.x = -Math.PI / 2; m.renderOrder = 6; m.userData = { own: true, aim: l.id }; g.add(m); }); hub.lightsG.add(g); } });
}
export function goScene(id) { // 다음 장면으로 넘어가는 모습을 정한 시간만큼 보여 준다
  const from = JSON.parse(JSON.stringify(hub.shown)); hub.S.scene = id; const c = outAll(cue()), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : cue().fade * 1000; hub.shown = from; buildLights(true); const t0 = performance.now(), me = hub.fading = Math.random() + 1;
  const step = now => { if (hub.fading !== me) return; const k = T ? clamp((now - t0) / T, 0, 1) : 1, mix = (a, b) => a + (b - a) * k; hub.shown = { work: mix(from.work, c.work), lv: Object.fromEntries(CH.map(q => [q, mix(from.lv[q] || 0, c.lv[q] || 0)])) }; hub.hemi.intensity = workNow(); lamps.forEach(([l, s, r]) => s.intensity = power(l, level(l)) * r); air.forEach(f => f()); if (k < 1) { hub.draw(); requestAnimationFrame(step); } else { buildLights(); hub.draw(true); } }; requestAnimationFrame(step); }
export let tags = [];
export function buildGuides() {
  wipe(hub.guideG); tags = []; const i = item(); if (!i) return;
  const line = (pts, c) => { const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, depthTest: false })); o.userData.own = true; o.renderOrder = 5; hub.guideG.add(o); };
  // 고른 물건의 바닥 테두리. 원기둥과 구는 동그랗게 그린다
  const P = i.kind === 'cylinder' || i.kind === 'ball' ? Array.from({ length: 48 }, (_, k) => [i.x + Math.cos(k * Math.PI / 24) * i.w / 2, i.z + Math.sin(k * Math.PI / 24) * i.w / 2]) : poly(i), y = i.y + .03; line([...P, P[0]].map(p => new THREE.Vector3(p[0], y, p[1])), '#ffffff');
  if (SHOW_SPACE) sides(i).forEach(s => { if (s.d < .03) return; const ok = s.d >= hub.S.stage.pass, a = new THREE.Vector3(s.a[0], y, s.a[1]), b = new THREE.Vector3(s.b[0], y, s.b[1]); line([a, b], ok ? '#3fe0c5' : '#ff6b57'); tags.push({ p: a.clone().add(b).multiplyScalar(.5), t: fmt(s.d), ok }); });
}
