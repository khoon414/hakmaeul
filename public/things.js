/* 물건과 배우의 3D 모양 */
import * as THREE from 'three';
import { TOPS } from './settings.js';
import { hub, clamp, SOLID, floorAt, inStage, PANTS, toast, poly, inside } from './core.js';
import { phone, ubox, mats, tex, cube, shape, sball, scyl, uball, ucyl, shade, urnd, ucap, KEEP, wood, part, leaf, wipe } from './kit.js';

// 배우: 관절이 있는 사람 모델을 처음 필요할 때 한 번 내려받는다. 동작마다 모양을 한 번만 계산해 두고 여러 배우가 함께 쓴다
let folk = null, folkAsk = null; const shapes = new Map();
const callFolk = () => folkAsk ||= import('./people.js').then(({ meta, data }) => { const b = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer; folk = { meta, get: (T, [o, n]) => new T(b, o, n) }; if (hub.S) { hub.rebuild(); hub.draw(true); } }).catch(e => { console.error(e); toast('배우 모델을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'); });
// 손잡기는 미리 구해 둔 각도와 높이 사이를 섞어서, 옆 사람 손에 정확히 닿는 팔을 만든다. hold: [옆 사람이 앞쪽으로 벌어진 각도, 왼손 높이, 오른손 높이]
function holdPose(me, [th, hl, hr]) { const { meta, get } = folk, { th: T, h: H } = meta.hold, all = get(Float32Array, me.hold), B = meta.bones * 12, i = clamp(Math.floor(th / T[1]), 0, T.length - 2), u = (th - T[i]) / T[1], out = new Float32Array(B), up = h => (h - H[0]) / (H[1] - H[0]);
  for (let b = 0; b < meta.bones; b++) { const v = up(meta.side[b] === 'R' ? hr : hl); for (let k = b * 12; k < b * 12 + 12; k++) { const at = (a, c) => all[(a * 2 + c) * B + k]; out[k] = (1 - u) * ((1 - v) * at(i, 0) + v * at(i, 1)) + u * ((1 - v) * at(i + 1, 0) + v * at(i + 1, 1)); } } return out; }
const crowded = () => hub.S.items.reduce((a, i) => a + (i.kind === 'person'), 0) > (phone ? 4 : 8); // 사람이 많으면 가벼운 모델을 쓴다
function posed(sex, pose, lod, hold) {
  const h = pose === 'hold' ? hold || [0, .88, .88] : null, id = [sex, pose, lod, h && h.map(v => v.toFixed(2))].join(); if (shapes.has(id)) return shapes.get(id); const { meta, get } = folk, me = meta[sex], n = meta.poses.indexOf(pose), size = meta.bones * 12, M = h ? holdPose(me, h) : get(Float32Array, me.mats).subarray(n * size, (n + 1) * size);
  const make = q => { const p = get(Int16Array, q.p), b = get(Uint8Array, q.b), w = get(Uint8Array, q.w), N = p.length / 3, out = new Float32Array(p.length), g = new THREE.BufferGeometry();
    for (let i = 0; i < N; i++) { const x = p[i * 3] / meta.q, y = p[i * 3 + 1] / meta.q, z = p[i * 3 + 2] / meta.q; for (let k = 0; k < 4; k++) { const a = w[i * 4 + k] / 255; if (!a) continue; const m = b[i * 4 + k] * 12; for (let r = 0; r < 3; r++) out[i * 3 + r] += a * (M[m + r * 4] * x + M[m + r * 4 + 1] * y + M[m + r * 4 + 2] * z + M[m + r * 4 + 3]); } }
    g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setIndex(new THREE.BufferAttribute(get(Uint16Array, q.f), 1)); if (q.c) { const c = get(Uint8Array, q.c), f = new Float32Array(c.length), t = new THREE.Color(); for (let i = 0; i < c.length; i += 3) { t.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace); t.toArray(f, i); } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); }
    g.computeVertexNormals(); KEEP.add(g); return g; };
  const o = me[lod].map(make); shapes.set(id, o); return o;
}
const body = ({ roughness = .8, ...o }) => phone ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ roughness, ...o });
const clothOf = c => { const k = 'cloth' + c; if (!mats.has(k)) mats.set(k, body({ color: c, side: THREE.DoubleSide })); return mats.get(k); }, skinMat = () => { if (!mats.has('skin')) mats.set('skin', body({ vertexColors: true, side: THREE.DoubleSide, roughness: .7 })); return mats.get('skin'); };
export function gagMan() { if (!folk) { callFolk(); return null; } if (!shapes.has('gag')) { const { meta: { gag: q }, get } = folk, g = new THREE.BufferGeometry(), c = get(Uint8Array, q.c), f = new Float32Array(c.length), t = new THREE.Color(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(get(Int16Array, q.p), v => v / q.q), 3)); g.setIndex(new THREE.BufferAttribute(get(Uint16Array, q.f), 1));
  for (let i = 0; i < c.length; i += 3) { t.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace); t.toArray(f, i); } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.computeVertexNormals(); KEEP.add(g); shapes.set('gag', g); } const o = new THREE.Mesh(shapes.get('gag'), gagMat); o.receiveShadow = true; o.add(badge(shapes.get('gag'))); return o; }
// 자켓 왼쪽 가슴의 흰 로고. 가슴 쪽 옷감 조각을 그대로 떠서 2mm 띄우고 그 위에 로고를 비추어, 옷의 굴곡을 따라 붙는다. at은 자리, side는 그 사람의 왼쪽, up은 머리 쪽
const BADGE = { at: [1.222, .25, .85], out: [.03, .957, -.29], feet: [.957, 0, .29], w: .091 };
function badge(from) {
  if (!shapes.has('badge')) { const n = new THREE.Vector3(...BADGE.out).normalize(), up = new THREE.Vector3(...BADGE.feet).negate().projectOnPlane(n).normalize(), side = up.clone().cross(n), at = new THREE.Vector3(...BADGE.at), W = BADGE.w, H = W * 304 / 512, P = from.attributes.position, N = from.attributes.normal, f = from.index, v = [0, 1, 2].map(() => new THREE.Vector3()), q = new THREE.Vector3(), pos = [], nor = [], uv = [];
    for (let i = 0; i < f.count; i += 3) { const flat = v.map((p, k) => { p.fromBufferAttribute(P, f.getX(i + k)).sub(at); return [p.dot(side) / W + .5, p.dot(up) / H + .5, p.dot(n)]; }); if (flat.some(p => Math.abs(p[2]) > .07) || [0, 1].some(k => flat.every(p => p[k] < 0) || flat.every(p => p[k] > 1)) || [0, 1, 2].some(k => q.fromBufferAttribute(N, f.getX(i + k)).dot(n) < .3)) continue;
      v.forEach((p, k) => { q.fromBufferAttribute(N, f.getX(i + k)); p.add(at).addScaledVector(q, .002); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); uv.push(flat[k][0], flat[k][1]); }); }
    const g = new THREE.BufferGeometry(); [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]].forEach(([k, a, s]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))); KEEP.add(g); shapes.set('badge', g); }
  if (!mats.has('badge')) { const c = document.createElement('canvas'), im = new Image(), t = new THREE.CanvasTexture(c); c.width = 512; c.height = 304; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; im.onload = () => { c.getContext('2d').drawImage(im, 5, 7); t.needsUpdate = true; hub.draw?.(); }; im.src = 'brand/logo.webp'; mats.set('badge', new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
  const o = new THREE.Mesh(shapes.get('badge'), mats.get('badge')); o.userData.own = true; o.raycast = () => {}; return o; }
const gagMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mats.set('gag', gagMat);
function actor(sex, pose, shirt, pants, skin, lod = 'hi', hold) { if (!folk) { callFolk(); return null; } const g = new THREE.Group(), M = [shirt, pants, skin]; posed(sex === 'f' ? 'f' : 'm', pose || 'stand', lod, hold).forEach((geo, k) => { const o = new THREE.Mesh(geo, M[k]); o.castShadow = o.receiveShadow = true; g.add(o); }); return g; }
// 소주병: 옆모습(반지름, 높이)을 한 바퀴 돌려 만든다. 상표는 실제 회사 것이 아니라 '소주' 글자만 넣는다
const turned = (l, seg = 40) => { const g = new THREE.LatheGeometry(l.map(p => new THREE.Vector2(p[0] / 1000, p[1] / 1000)), seg); KEEP.add(g); return g; };
// 유리의 옆모습(mm). 셋째 값은 그 높이의 밝기: 두꺼운 바닥, 목이 시작되는 곳, 술이 차 있는 선은 어둡게 보인다
const SOJU = [[0, .6, .2], [25, 0, .15], [28.5, 1.4, .18], [30.4, 4.2, .3], [31.4, 7.5, .6], [32.1, 11, .85], [32.5, 15, 1], [32.5, 60, 1], [32.5, 117.5, 1], [32.2, 120.5, 1], [31.4, 124.5, 1], [30.1, 127.5, 1], [28.4, 130, 1], [26.4, 132.5, .95], [24.4, 135, .7], [22.4, 137.4, .4], [20.4, 139.8, .16], [18.6, 142, .08], [17.3, 144.3, .12], [16.6, 146.8, .5], [16.1, 150.5, .85], [15.6, 156, 1], [14.9, 165, 1], [14.25, 170.6, .8], [14.15, 171.8, .15], [14.05, 172.9, .2], [13.95, 173.8, 1.12], [13.4, 180, 1.15], [13, 187, 1.1], [12.6, 191.5, .9], [13.5, 192.8, .4], [13.6, 195, .4], [12.2, 196.2, .4]];
const sojuGlass = turned(SOJU); { const n = SOJU.length, c = new Float32Array(sojuGlass.attributes.position.count * 3); for (let k = 0; k < c.length; k++) c[k] = SOJU[(k / 3 | 0) % n][2]; sojuGlass.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
// 돌림 뚜껑: 아래 고리, 나사산이 비치는 띠, 손이 미끄러지지 않게 파인 세로 홈
const CAP = [[13.4, 195.8], [14.3, 196.2], [14.4, 199.6], [13.9, 200], [13.5, 200.4], [13.9, 200.9], [14.1, 202], [13.6, 203.1], [14.1, 204.2], [13.6, 205.3], [14, 206.3], [13.7, 206.8], [14.2, 207.2], [14.2, 212.2], [13.9, 213.4], [13.2, 214.5], [12.2, 215], [0, 215]], sojuCap = turned(CAP, 96);
{ const P = sojuCap.attributes.position, n = CAP.length; for (let k = 0; k < P.count; k++) { const at = k % n, side = k / n | 0; if (side % 2 && (at === 12 || at === 13)) { P.setX(k, P.getX(k) * .955); P.setZ(k, P.getZ(k) * .955); } } sojuCap.computeVertexNormals(); }
const sojuLabel = turned([[32.75, 29], [32.75, 106]]), sojuReach = new THREE.CylinderGeometry(.075, .075, .25, 8); KEEP.add(sojuReach);
function labelMat() { // 미색 종이에 붓으로 쓴 듯한 '소주'. 앞뒤 양쪽에서 읽힌다
  if (mats.has('sojuLabel')) return mats.get('sojuLabel'); const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), x = c.getContext('2d'); c.width = 1360; c.height = 512; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  x.fillStyle = '#f3f5e6'; x.fillRect(0, 0, 1360, 512); x.lineCap = 'round';
  // 붓 한 획: 시작, 휘는 점, 끝, 시작 굵기, 끝 굵기
  const brush = (a, m, b, w0, w1) => { for (let k = 0; k <= 40; k++) { const u = k / 40, v = 1 - u; x.beginPath(); x.arc(v * v * a[0] + 2 * v * u * m[0] + u * u * b[0], v * v * a[1] + 2 * v * u * m[1] + u * u * b[1], (w0 * v + w1 * u) / 2, 0, 7); x.fill(); } };
  for (const at of [340, 1020]) { x.save(); x.translate(at, 0);
    const wash = x.createRadialGradient(-82, 330, 10, -82, 330, 74); wash.addColorStop(0, '#5fae6a'); wash.addColorStop(.75, '#8ccf86'); wash.addColorStop(1, '#8ccf8600'); x.fillStyle = wash; x.beginPath(); x.arc(-82, 330, 74, 0, 7); x.fill(); // 초록 물감 자국
    x.fillStyle = '#17181a'; brush([72, 62], [60, 120], [8, 158], 25, 9); brush([66, 100], [92, 132], [130, 146], 17, 22); brush([68, 158], [71, 178], [67, 198], 20, 17); brush([-4, 212], [66, 190], [146, 203], 17, 25); // 소
    brush([14, 272], [70, 258], [122, 264], 18, 21); brush([80, 272], [62, 320], [10, 348], 22, 9); brush([70, 306], [96, 332], [134, 342], 15, 21); brush([-6, 384], [70, 364], [150, 376], 17, 25); brush([74, 384], [80, 420], [66, 462], 23, 10); // 주
    x.fillStyle = '#6f7d72'; x.textAlign = 'center'; x.font = '600 25px "IBM Plex Sans KR", sans-serif'; x.fillText('360mL', -82, 462); x.fillText('SOJU', -82, 110); x.restore(); }
  const m = body({ map: t, roughness: .75 }); mats.set('sojuLabel', m); return m; }
// 비치는 초록 유리: 가운데는 맑고 옆으로 갈수록 두껍고 진해 보인다. 세로로 길게 비친 빛은 받은 조명만큼만 밝다. 진짜 굴절 계산은 느려서 쓰지 않는다
function glassMat(c) {
  const k = 'sojuGlass' + c; if (mats.has(k)) return mats.get(k); const m = new THREE.MeshLambertMaterial({ color: c, vertexColors: true, transparent: true });
  m.onBeforeCompile = s => { s.uniforms.rim = { value: new THREE.Color('#07451f') }; s.fragmentShader = 'uniform vec3 rim;\n' + s.fragmentShader
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 eye = normalize(vViewPosition); float side = 1. - clamp(dot(normal, eye), 0., 1.); vec3 across = normalize(cross(eye, (viewMatrix * vec4(0., 1., 0., 0.)).xyz)); float at = dot(normal, across);
      diffuseColor.rgb = mix(diffuseColor.rgb, rim * (.4 + .6 * vColor), smoothstep(.22, .78, side)); diffuseColor.a = mix(.86, .98, max(smoothstep(.2, .8, side), 1. - vColor.g)); normal = normalize(normal + eye);`)
    .replace('#include <opaque_fragment>', `float glint = .75 * smoothstep(.09, .03, abs(at + .6)) + .4 * smoothstep(.17, .06, abs(at - .5)); outgoingLight += reflectedLight.directDiffuse / max(diffuseColor.g, .08) * vec3(.85, 1., .7) * glint * .38; diffuseColor.a = min(1., diffuseColor.a + glint * .3);
      #include <opaque_fragment>`); };
  mats.set(k, m); return m; }
function soju(g, w, h, d, c) {
  const s = [w / .065, h / .215, d / .065]; part(g, sojuGlass, glassMat(c), ...s, 0, 0, 0); part(g, sojuCap, '#0e4825', ...s, 0, 0, 0); part(g, sojuLabel, labelMat(), ...s, 0, 0, 0).rotation.y = Math.PI / 2;
  const o = new THREE.Mesh(sojuReach, labelMat()); o.position.y = h / 2; o.visible = false; g.add(o); // 병이 가늘어서 조금 빗나가게 눌러도 잡히게 하는, 보이지 않는 통
}
function model(i) {
  let g = new THREE.Group(); const { w, h, d, color: c } = i, dk = shade(c, .7), t = Math.min(.06, w / 5, d / 5);
  const legs = (lh, x = w / 2 - t, z = d / 2 - t, m = wood(dk)) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => part(g, ucyl, m, t, lh, t, a * x, lh / 2, b * z, b * -.05, a * .05));
  if (i.kind === 'doorwall' && w >= 1.2 && h > 2.05) { const s = (w - .9) / 2; cube(g, s, h, d, -(w - s) / 2, h / 2, 0, c); cube(g, s, h, d, (w - s) / 2, h / 2, 0, c); cube(g, .9, h - 2, d, 0, (h + 2) / 2, 0, c); const a = new THREE.Group(); part(a, ubox, wood('#7b4a2d'), .86, 1.98, .04, .43, .99, 0); [.52, 1.42].forEach(y => [-.025, .025].forEach(z => part(a, urnd, wood('#8c5836'), .6, .72, .02, .43, y, z))); shape(a, uball, .78, 1, .04, '#e8c25a', [.06, .06, .06]); a.position.set(-.44, 0, 0); a.rotation.y = .9; g.add(a); [-1, 1].forEach(s => cube(g, .08, 2.04, d + .05, s * .47, 1.02, 0, '#efe6d6')); cube(g, 1.02, .08, d + .05, 0, 2.04, 0, '#efe6d6'); }
  else if (i.kind === 'windowwall' && w >= 1.2 && h >= 1.8) { const ww = Math.min(1.2, w - .4), s = (w - ww) / 2, y0 = h * .38, y1 = h * .82; cube(g, s, h, d, -(w - s) / 2, h / 2, 0, c); cube(g, s, h, d, (w - s) / 2, h / 2, 0, c); cube(g, ww, y0, d, 0, y0 / 2, 0, c); cube(g, ww, h - y1, d, 0, (h + y1) / 2, 0, c); cube(g, .05, y1 - y0, d * .6, 0, (y0 + y1) / 2, 0, '#f4efe6'); cube(g, ww, .05, d * .6, 0, (y0 + y1) / 2, 0, '#f4efe6'); }
  else if (i.kind === 'table') { part(g, urnd, wood(c), w, .05, d, 0, h - .025, 0); cube(g, w - t * 4, .07, .02, 0, h - .085, d / 2 - t, dk); cube(g, w - t * 4, .07, .02, 0, h - .085, t - d / 2, dk); legs(h - .05); }
  else if (i.kind === 'stool') { const m = '#2a2a2d', sw = w * .8, sd = d * .8, lh = h - .02; part(g, ucyl, c, sw, .022, sd, 0, h - .011, 0); part(g, ucyl, m, sw * .72, .014, sd * .72, 0, h - .028, 0);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const k = Math.SQRT1_2, p = new THREE.Vector3(a * k * sw * .36, lh, b * k * sd * .36), q = new THREE.Vector3(a * k * w * .48, .01, b * k * d * .48), o = part(g, ucyl, m, .016, p.distanceTo(q), .016, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.sub(q).normalize()); part(g, ucyl, c, .024, .02, .024, q.x, .01, q.z); }); }
  else if (i.kind === 'bench') { [-1, 0, 1].forEach(k => part(g, ubox, wood(c), w, .035, d / 3 - .012, 0, h - .018, k * d / 3)); legs(h - .035); }
  else if (i.kind === 'chair') { const s = h * .5, m = wood(c); part(g, urnd, m, w, .04, d, 0, s, 0); legs(s, w / 2 - .04, d / 2 - .04); [-1, 1].forEach(q => part(g, ucyl, m, .035, h - s, .035, q * (w / 2 - .03), (h + s) / 2, -d / 2 + .02, -.06)); [.3, .6, .9].forEach(q => part(g, urnd, m, w - .06, .06, .02, 0, s + (h - s) * q, -d / 2 + .02 - q * .012, -.06)); }
  else if (i.kind === 'sofa') { const a = .18, sw = (w - a * 2) / Math.max(1, Math.round((w - a * 2) / .7)), k = Math.round((w - a * 2) / sw); part(g, urnd, dk, w - .04, h * .28, d - .04, 0, h * .24, 0); part(g, urnd, c, w - a, h * .72, d * .26, 0, h * .63, -d * .37, -.05); [-1, 1].forEach(s => part(g, urnd, c, a, h * .62, d, s * (w / 2 - a / 2), h * .42, 0)); for (let q = 0; q < k; q++) { const x = (q - (k - 1) / 2) * sw; part(g, urnd, shade(c, 1.12), sw - .015, h * .2, d * .7, x, h * .47, d * .13); part(g, urnd, shade(c, 1.12), sw - .03, h * .42, d * .17, x, h * .74, -d * .2, -.18); } [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => part(g, ucyl, wood('#4a2f20'), .05, h * .12, .05, p * (w / 2 - .1), h * .06, q * (d / 2 - .1))); }
  else if (i.kind === 'bed') { const m = wood('#7b5236'); part(g, urnd, m, w, h * .22, d, 0, h * .24, 0); part(g, urnd, '#f3efe8', w * .95, h * .24, d * .95, 0, h * .43, 0); part(g, urnd, c, w * .99, h * .2, d * .66, 0, h * .48, d * .16); part(g, urnd, m, w, h, .07, 0, h / 2, -d / 2 + .035); part(g, urnd, m, w, h * .5, .06, 0, h * .25, d / 2 - .03); const k = w > 1.3 ? 2 : 1; for (let q = 0; q < k; q++) part(g, urnd, '#ffffff', w * .8 / k, .14, .38, (q - (k - 1) / 2) * w * .44, h * .6, -d * .36, .15); }
  else if (i.kind === 'shelf') { const m = wood(c), k = Math.max(2, Math.round(h / .36)), books = ['#8c2f39', '#2f5d62', '#c79a3b', '#e6dcc8', '#4a4e69', '#6b8f71']; [-1, 1].forEach(s => part(g, ubox, m, .03, h, d, s * (w / 2 - .015), h / 2, 0)); part(g, ubox, wood(dk), w - .04, h, .015, 0, h / 2, -d / 2 + .01); for (let q = 0; q <= k; q++) part(g, ubox, m, w - .06, .025, d - .01, 0, .013 + (h - .026) * q / k, 0); const cell = h / k; for (let q = 0; q < k; q++) for (let x = -w / 2 + .06, b = q * 3; x < w / 2 - .1 - (q % 3) * w * .2; b++) { const bw = .025 + (b * 7 % 5) * .008, bh = cell * (.6 + (b * 5 % 4) * .06); part(g, ubox, books[b % 6], bw, bh, d * .65, x + bw / 2, cell * q + .026 + bh / 2, 0); x += bw + .003; } }
  else if (i.kind === 'soju') soju(g, w, h, d, c);
  else if (i.kind === 'lamp') { part(g, ucyl, '#2d2a28', w * .65, .03, d * .65, 0, .015, 0); part(g, ucyl, '#2d2a28', .025, h - .1, .025, 0, h / 2, 0); const o = new THREE.Mesh(new THREE.CylinderGeometry(w * .3, w * .5, h * .19, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); o.position.y = h * .9; o.userData.own = true; g.add(o); }
  else if (i.kind === 'stairs') { const k = Math.max(2, Math.round(h / .2)); for (let q = 0; q < k; q++) { const top = h * (q + 1) / k, z = d / 2 - d / k * (q + .5); cube(g, w - .04, top - .03, d / k, 0, (top - .03) / 2, z, c); part(g, ubox, wood(shade(c, 1.25)), w, .03, d / k + .015, 0, top - .015, z + .0075); } }
  else if (Object.hasOwn(SOLID, i.kind)) part(g, i.kind === 'ball' ? sball : i.kind === 'cylinder' ? scyl : ubox, c, w, h, d, 0, h / 2, 0);
  else if (i.kind === 'platform') { cube(g, w - .03, h - .03, d - .03, 0, (h - .03) / 2, 0, dk); part(g, ubox, wood(c), w, .03, d, 0, h - .015, 0); }
  else if (i.kind === 'tree') { const b = wood('#6e4b30'); part(g, new THREE.CylinderGeometry(.35, .6, 1, 10), b, w * .12, h * .5, w * .12, 0, h * .25, 0); [[.7, .5], [-.8, .45], [.2, .55]].forEach(([a, y], k) => part(g, ucyl, b, w * .04, h * .28, w * .04, -a * w * .12, h * y, (k - 1) * d * .1, (k - 1) * .5, a)); for (let k = 0; k < 13; k++) { const a = k * 2.4, y = k / 12, q = Math.sin(Math.PI * (.2 + y * .75)) * .3; part(g, leaf, k % 3 ? c : shade(c, 1.2), w * .42, h * .2, d * .42, Math.cos(a) * w * q, h * (.45 + y * .44), Math.sin(a) * d * q, a, k); } }
  else if (i.kind === 'person') { const o = actor(i.sex, i.pose, clothOf(c), clothOf(i.pants || PANTS), skinMat(), crowded() ? 'lo' : 'hi', i.hold); if (o) { o.scale.set(w / .5, h / 1.7, d / .3); g.add(o); } else part(g, ucap, c, .36 * w / .5, h / 2, .24 * d / .3, 0, h / 2, 0); }
  else if (i.kind === 'box') { const m = wood(c), e = Math.min(.05, w / 6, h / 6, d / 6); part(g, ubox, m, w - e / 2, h - e / 2, d - e / 2, 0, h / 2, 0); [-1, 1].forEach(a => { [-1, 1].forEach(b => { part(g, ubox, wood(dk), e, h, e, a * (w - e) / 2, h / 2, b * (d - e) / 2); part(g, ubox, wood(dk), w, e, e, 0, h / 2 + a * (h - e) / 2, b * (d - e) / 2); part(g, ubox, wood(dk), e, e, d, b * (w - e) / 2, h / 2 + a * (h - e) / 2, 0); }); }); }
  else cube(g, w, h, d, 0, h / 2, 0, c);
  if (i.kind === 'wall' && tex(i.img)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex(i.img) })); m.position.set(0, h / 2, d / 2 + .006); m.receiveShadow = true; g.add(m); }
  g.position.set(i.x, i.y, i.z); g.rotation.y = i.r * Math.PI / 180; g.userData.id = i.id; return g;
}
// 극장 바닥: 무대, 계단, 객석 단처럼 위를 보는 면만 바닥으로 친다. 의자와 천장은 뺀다
hub.solid = []; let heights = new Map(); export const down = new THREE.Raycaster(), nrm = new THREE.Vector3();
const flatHit = (rc, wall) => { for (const h of rc.intersectObjects(hub.solid, false)) { let o = h.object, seen = true; while (o) { if (!o.visible) seen = false; o = o.parent; } if (!seen || !h.face) continue; nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (nrm.dot(rc.ray.direction) > 0) nrm.negate(); if (nrm.y > .6) return h.point; if (wall) return null; } return null; };
export function groundAt(x, z) { const id = x.toFixed(2) + ',' + z.toFixed(2); if (heights.has(id)) return heights.get(id); const rough = inStage([x, z]) ? 0 : floorAt([x, z]) - hub.S.stage.rise; down.set(new THREE.Vector3(x, rough + .95, z), new THREE.Vector3(0, -1, 0)); const p = flatHit(down), y = p ? +p.y.toFixed(3) : null; if (heights.size > 4000) heights.clear(); heights.set(id, y); return y; }
// 소주병이 놓인 물건과 그때의 자리. 물건을 옮기거나 돌리면 위에 놓인 병도 함께 간다
const rests = new Map(), topOf = o => o.y + o.h * TOPS[o.kind], under = i => hub.S.items.filter(o => Object.hasOwn(TOPS, o.kind) && inside([i.x, i.z], poly(o))).sort((a, b) => topOf(b) - topOf(a))[0];
export function carry() {
  for (const i of hub.S.items) { if (i.kind !== 'soju') continue; const was = rests.get(i.id), o = was && hub.S.items.find(q => q.id === was.on);
    if (o && i.x === was.x && i.z === was.z && (o.x !== was.ox || o.z !== was.oz || o.r !== was.or)) { const a = (o.r - was.or) * Math.PI / 180, dx = i.x - was.ox, dz = i.z - was.oz; i.x = +(o.x + dx * Math.cos(a) + dz * Math.sin(a)).toFixed(4); i.z = +(o.z - dx * Math.sin(a) + dz * Math.cos(a)).toFixed(4); i.r = ((i.r + o.r - was.or + 540) % 360) - 180; }
    const on = under(i); if (on) rests.set(i.id, { on: on.id, x: i.x, z: i.z, ox: on.x, oz: on.z, or: on.r }); else rests.delete(i.id); i.y = on ? +topOf(on).toFixed(4) : 0; }
}
hub.carry = carry;
// 새 병을 놓을 자리: 고른 물건이나 테이블 위에서 앞쪽 가운데부터 빈 곳을 찾는다. 없으면 null
export function shelfSpot(near) {
  const all = hub.S.items, tops = [near, ...all.filter(o => o.kind === 'table')].filter(o => o && Object.hasOwn(TOPS, o.kind));
  for (const o of tops) { const a = o.r * Math.PI / 180, W = o.w / 2 - .05, D = o.d / 2 - .05; for (let v = Math.min(D, .12); v >= -D; v -= .12) for (let k = 0; k * .12 <= W; k++) for (const s of k ? [1, -1] : [1]) { const u = k * .12 * s, x = +(o.x + u * Math.cos(a) + v * Math.sin(a)).toFixed(3), z = +(o.z - u * Math.sin(a) + v * Math.cos(a)).toFixed(3); if (!all.some(q => q.kind === 'soju' && Math.hypot(q.x - x, q.z - z) < .1)) return { x, z, r: o.r }; } }
  return null;
}
export const settle = i => { if (i.kind === 'soju') return; if (i.kind === 'person' && !inStage([i.x, i.z])) { i.y = groundAt(i.x, i.z) ?? floorAt([i.x, i.z]) - hub.S.stage.rise; return; } if (!i.auto) return; const under = hub.S.items.filter(o => o !== i && o.kind === 'platform' && inside([i.x, i.z], poly(o))); i.y = i.kind === 'platform' ? 0 : Math.max(0, ...under.map(o => o.y + o.h)); };
export function buildItems() { hub.S.items.forEach(settle); carry(); wipe(hub.itemsG); if (shapes.size > 150) { shapes.forEach((l, id) => { if (id.includes('hold')) { l.forEach(g => { KEEP.delete(g); g.dispose(); }); shapes.delete(id); } }); } hub.S.items.forEach(i => hub.itemsG.add(model(i))); }

export { heights };
