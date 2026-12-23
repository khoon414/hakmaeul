/* 빛 효과: 켜진 렌즈 주변의 빛 번짐과, 켜진 엘립과 소파, 조명 모드에서 고른 조명의 옅은 빛줄기. 세기는 settings.js의 HAZE에서 고친다 */
import * as THREE from 'three';
import { HAZE, GEAR } from './settings.js';
import { hub, clamp } from './core.js';
import { phone, KEEP } from './kit.js';
import { nrm } from './things.js';

/* 1. 빛줄기 모양: 원뿔의 줄마다 바닥이나 벽에 닿는 곳까지 잇는다. 그래서 공중에서 잘린 면이 생기지 않는다 */
const probe = new THREE.Raycaster(), beams = new Map(), N = phone ? 24 : 40, UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
export function firstHit(from, dir) { probe.set(from, dir); probe.near = .3; probe.far = 30; for (const h of probe.intersectObjects(hub.solid, false)) { if (!h.face) continue; nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); return { p: h.point, d: h.distance, up: Math.abs(nrm.y) > .6 }; } return null; }
const ring = Array.from({ length: N }, (_, k) => [Math.cos(k / N * Math.PI * 2), Math.sin(k / N * Math.PI * 2)]);
// 셔터와 고보를 쓴 엘립은 빛줄기도 그 모양을 따른다. 빛이 지나는 동그라미를 반지름 1로 보고, 구멍마다 테두리를 하나씩 만든다. 숫자는 lights.js의 shutter 그림과 같다
const cut = l => l.type === 'ellip' && !!(l.cl || l.cr || l.ct || l.cb || l.gobo && l.gobo !== 'leaf');
function holes(l) {
  if (!cut(l)) return [ring]; const at = (x, y) => [x / 128 - 1, 1 - y / 128], rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => at(...p));
  const list = l.gobo === 'window' ? [62, 134].flatMap(x => [48, 132].map(y => rect(x, y, 60, 76))) : l.gobo === 'bars' ? [30, 64, 98, 132, 166, 200].map(x => rect(x, 20, 18, 216))
    : l.gobo === 'star' ? [Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 42 : 104; return at(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); })] : [ring];
  const x0 = l.cl / 50 - 1, x1 = 1 - l.cr / 50, y0 = l.cb / 50 - 1, y1 = 1 - l.ct / 50; if (x1 <= x0 || y1 <= y0) return [];
  const fine = p => p.length > 12 ? p : p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [0, .25, .5, .75].map(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); });
  const inside = ([x, y]) => { const r = Math.max(1, Math.hypot(x, y)); return [clamp(x / r, x0, x1), clamp(y / r, y0, y1)]; }, size = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0));
  return list.map(p => fine(p).map(inside)).filter(p => size(p) > .001);
}
export function beam(from, dir, a, l = { type: '' }) {
  const key = [...from.toArray(), ...dir.toArray(), a].map(v => v.toFixed(3)).join() + (cut(l) ? [l.gobo, l.cl, l.cr, l.ct, l.cb].join() : ''); if (beams.has(key)) return beams.get(key).clone();
  const u = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > .99 ? SIDE : UP).normalize(), v = new THREE.Vector3().crossVectors(u, dir), T = Math.tan(a), p = [], end = [], ix = [], e = new THREE.Vector3();
  holes(l).forEach(line => { const n0 = p.length / 3, n = line.length; p.push(0, 0, 0); end.push(0); line.forEach(([x, y], k) => { e.copy(dir).addScaledVector(u, x * T).addScaledVector(v, y * T).normalize(); const h = firstHit(from, e), d = h ? h.d : e.y < -.02 ? Math.min(30, (from.y + hub.S.stage.rise) / -e.y) : 12; p.push(e.x * d, e.y * d, e.z * d); end.push(1); ix.push(n0, n0 + k + 1, n0 + (k + 1) % n + 1); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('end', new THREE.Float32BufferAttribute(end, 1)); g.setIndex(ix); if (beams.size > 80) beams.clear(); beams.set(key, g); return g.clone();
}

/* 2. 그리는 방법. 화면에 이미 그려진 색에 빛을 조금 더하기만 한다. 재료는 조명마다 하나씩 만들어 두고 계속 다시 쓴다 */
const add = (uniforms, vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
const airMat = () => add({ tint: { value: new THREE.Vector3() }, power: { value: 0 }, axis: { value: new THREE.Vector3() }, cosA: { value: 1 }, soft: { value: 1 } },
  `attribute float end; varying float vEnd; varying vec3 vRay, vEye;
  void main() { vEnd = end; vRay = mat3(modelMatrix) * position; vec4 w = modelMatrix * vec4(position, 1.); vEye = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  // 램프에서 멀수록, 원뿔의 가장자리로 갈수록, 바닥에 닿을 때, 눈앞에 가까울 때 옅어진다. 끝의 아주 작은 얼룩은 어두운 곳에 띠가 생기지 않게 한다
  `uniform vec3 tint, axis; uniform float power, cosA, soft; varying float vEnd; varying vec3 vRay, vEye;
  void main() { float r = length(vRay), eye = length(vEye); vec3 n = normalize(vRay / max(r, .001) * cosA - axis);
    float a = power * pow(max(abs(dot(n, vEye / eye)), .0001), soft) * 1.4 / (r + 1.4) * smoothstep(.12, .45, r) * (1. - .8 * smoothstep(.45, 1., vEnd)) * smoothstep(.3, 2.2, eye);
    float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5; gl_FragColor = vec4(tint * a + grain * min(a, .003), 1.); }`);
const flareMat = () => add({ tint: { value: new THREE.Vector3() }, power: { value: 0 }, axis: { value: new THREE.Vector3() }, size: { value: 1 } },
  // 렌즈가 보는 사람 쪽을 향할수록 밝다. 옆이나 뒤에서는 보이지 않는다
  `uniform vec3 axis; uniform float size; varying vec2 vAt; varying float vFace;
  void main() { vAt = position.xy * 2.; vec3 c = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, e = cameraPosition - c; float d = length(e); vFace = smoothstep(.25, 1., dot(axis, e / d)) * smoothstep(.3, 1.5, d);
    vec4 p = viewMatrix * vec4(c + e / d * min(.12, d * .3), 1.); p.xy += position.xy * size; gl_Position = projectionMatrix * p; }`,
  `uniform vec3 tint; uniform float power; varying vec2 vAt; varying float vFace;
  void main() { float r = 1. - min(1., length(vAt)); gl_FragColor = vec4(tint * power * vFace * (.35 * r * r + .65 * r * r * r * r * r), 1.); }`);
const airs = [], flares = [], card = new THREE.PlaneGeometry(1, 1); KEEP.add(card);
const tint = (m, c) => { const { r, g, b } = new THREE.Color(c).getRGB({}, THREE.SRGBColorSpace); m.uniforms.tint.value.set(r ** 1.6, g ** 1.6, b ** 1.6); }; // 옅게 더하면 색이 바래 보여서 조금 진하게 한다
const add3d = (geo, m, at) => { const o = new THREE.Mesh(geo, m); o.position.copy(at); o.raycast = () => {}; o.renderOrder = 4; return o; };
// 빛줄기 하나. 셔터나 고보로 자른 빛은 평평한 면이라 가장자리를 흐리지 않고 전체를 옅게 한다
export function airMesh(k, l, from, dir, a) {
  const m = airs[k] ||= airMat(), u = m.uniforms, flat = cut(l); tint(m, l.color); u.axis.value.copy(dir); u.cosA.value = Math.cos(a); u.soft.value = flat ? 0 : HAZE.edge[l.type];
  const gain = HAZE.beam * Math.sqrt(clamp(GEAR[l.type][4] / l.angle, .5, 2)) * (flat ? .45 : l.gobo && l.type === 'ellip' ? .5 : 1); return { o: add3d(beam(from, dir, a, l), m, from), set: v => { u.power.value = gain * v; } };
}
export function flareMesh(k, l, from, dir) {
  const m = flares[k] ||= flareMat(), u = m.uniforms; tint(m, l.color); u.axis.value.copy(dir); u.size.value = HAZE.size * (l.type === 'big' ? 1.25 : 1); const o = add3d(card, m, from.clone().addScaledVector(dir, .15)); o.frustumCulled = false; return { o, set: v => { u.power.value = HAZE.lens * v; } };
}
// 가장자리를 부드럽게 바꿔도 나오는 빛의 양이 같게 하는 배율
const flow = (a, soft) => { const c = Math.cos(a), p = Math.cos(a * (1 - soft)); return 1 - (p + c) / 2; };
export function edge(l) { const old = GEAR[l.type][5], a = l.angle * Math.PI / 180; if (!hub.fx) return { a, soft: old, k: 1 }; const [wide, soft] = HAZE.rim[l.type]; return { a: a * wide, soft, k: flow(a, old) / flow(a * wide, soft) }; }

Object.assign(hub, { beams });
