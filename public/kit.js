/* 3D 재료와 기본 모양 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { hub, $ } from './core.js';

/* ---------- 3D ---------- */
export const view = $('view'), phone = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
hub.renderer = undefined, hub.cam = undefined, hub.ctl = undefined, hub.world = undefined, hub.itemsG = undefined, hub.stageG = undefined, hub.lightsG = undefined, hub.guideG = undefined, hub.hemi = undefined, hub.floorMesh = undefined, hub.slow = 0, hub.thin = false, hub.beamsOn = false, hub.lite = false, hub.camName = 'free';
export const tl = new THREE.TextureLoader(), ubox = new THREE.BoxGeometry(1, 1, 1), mats = new Map(), texs = new Map();
export const mat = c => { if (!mats.has(c)) { if (mats.size > 300) mats.clear(); mats.set(c, phone ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: .78 })); } return mats.get(c); };
export const tex = id => { if (!hub.imgs[id]) return null; if (!texs.has(id)) { const t = tl.load(hub.imgs[id], () => hub.draw()); t.colorSpace = THREE.SRGBColorSpace; texs.set(id, t); } return texs.get(id); };
export const cube = (g, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(ubox, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
export const shape = (g, geo, x, y, z, c, s) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); if (s) m.scale.set(...s); m.castShadow = m.receiveShadow = true; g.add(m); };
export const sball = new THREE.SphereGeometry(.5, 48, 32), scyl = new THREE.CylinderGeometry(.5, .5, 1, 48), uball = new THREE.SphereGeometry(.5, 16, 12), ucyl = new THREE.CylinderGeometry(.5, .5, 1, 14), ucone = new THREE.ConeGeometry(.5, 1, 10);
export const shade = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
export const urnd = new RoundedBoxGeometry(1, 1, 1, 3, .12), ucap = new THREE.CapsuleGeometry(.5, 1, 5, 12), useat = new RoundedBoxGeometry(1, 1, 1, 1, .1), KEEP = new Set([sball, scyl, ubox, uball, ucyl, ucone, urnd, ucap, useat]);
export const wood = c => { const k = 'wood' + c; if (!mats.has(k)) { const t = grain(c); mats.set(k, phone ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); } return mats.get(k); };
function grain(c) { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 3) { g.strokeStyle = `rgba(${y % 2 ? '30,12,0' : '255,235,200'},${.05 + (y * 37 % 11) / 90})`; g.beginPath(); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x / 22 + y / 17) * 2.5); g.stroke(); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const part = (g, geo, m, w, h, d, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export const leaf = new THREE.IcosahedronGeometry(.6, 1); KEEP.add(leaf);
export function wipe(g) { g.traverse(o => { if (o !== g && o.geometry && !KEEP.has(o.geometry)) o.geometry.dispose(); if (o.userData.own) { [o.material].flat().forEach(m => { m.map?.dispose(); m.dispose(); }); } if (o.isLight) o.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); g.clear(); }
/* 조명기 모양. 빛은 -y 쪽으로 나가고, 네모난 퍼넬은 -z가 위다. 조각마다 [모양, 가로, 높이, 깊이, x, y, z, x축 기울기] */
const barrel = (R, H) => [[ucyl, R, H, R, 0, H / 2 - .06, 0], [ubox, R + .08, .03, .03, 0, H * .6, 0]];
const boxy = k => ({ // 퍼넬: 네모난 통 앞에 테두리를 두르고, 그 안쪽에 둥근 렌즈가 조금 들어가 있다
  body: [[ubox, .21, .25, .21, 0, .02, 0], ...[-1, 1].flatMap(s => [[ubox, .024, .045, .22, s * .098, -.1175, 0], [ubox, .22, .045, .024, 0, -.1175, s * .098]]), ...[-1, 0, 1].map(s => [ubox, .17, .014, .014, 0, .03 + s * .05, -.11])],
  yoke: [...[-1, 1].map(s => [ubox, .014, .2, .032, s * .122, .092, 0]), [ubox, .258, .014, .032, 0, .19, 0], [ucyl, .034, .04, .034, 0, .2, 0]], lens: [.165, -.112], size: k });
const LAMPS = { fresnel: boxy(1), big: boxy(1.28),
  par: { body: [...barrel(.25, .32), ...[-1, 1].map(s => [ubox, .225, .14, .012, 0, -.12, s * .1375, s * -.35])], lens: [.225, -.065] },
  ellip: { body: barrel(.19, .62), trim: [-1, 1].flatMap(s => [[ubox, .12, .012, .03, s * .133, .12, 0], [ubox, .03, .012, .12, 0, .12, s * .133]]), lens: [.171, -.065] } };
function fuse(list) { // 조각들을 한 덩어리로 합친다. 어두운 극장에서도 네모난 모양이 보이게 면마다 명암을 색으로 넣어 둔다(위와 앞이 밝다)
  const pos = [], nor = [], uv = [], idx = [], col = [], v = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion();
  list.forEach(([geo, w, h, d, x, y, z, rx = 0]) => { M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(w, h, d)); N.getNormalMatrix(M); const { position: a, normal: b, uv: c } = geo.attributes, base = pos.length / 3; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); col.push(...Array(3).fill(.24 + .76 * Math.max(0, v.x * .25 - v.y * .4 - v.z * .88))); uv.push(c.getX(i), c.getY(i)); } for (let i = 0; i < geo.index.count; i++) idx.push(base + geo.index.getX(i)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); KEEP.add(g); return g;
}
// 조명기의 검은색: 무광 검은 페인트처럼 윗면과 앞쪽 모서리만 살짝 밝다. 다른 조명을 받아도 회색으로 뜨지 않게 빛의 영향을 받지 않는 재료로 칠한다
export const LAMPBLACK = '#2b2b2c';
const inks = new Map(); export const ink = c => { if (!inks.has(c)) inks.set(c, new THREE.MeshBasicMaterial({ color: c, vertexColors: true })); return inks.get(c); };
// 조명기 하나를 g에 넣는다. tilt는 몸통을 비추는 쪽으로 돌리는 회전, face는 손잡이가 향하는 쪽(좌우 회전), down은 스탠드처럼 손잡이가 아래로 가는 경우
export function lampBody(g, type, paint, glass, tilt, face = 0, down = false) {
  const L = LAMPS[type], k = L.size || 1, f = new THREE.Group(), put = (to, key, m) => { if (!L[key]) return; L[key + 'Geo'] ||= fuse(L[key]); const o = new THREE.Mesh(L[key + 'Geo'], m); o.receiveShadow = true; to.add(o); };
  f.scale.setScalar(k); if (tilt) f.quaternion.copy(tilt); put(f, 'body', paint(0)); put(f, 'trim', paint(1)); const lens = new THREE.Mesh(scyl, glass); lens.scale.set(L.lens[0], .02, L.lens[0]); lens.position.y = L.lens[1]; f.add(lens); g.add(f);
  if (L.yoke) { const y = new THREE.Group(); y.rotation.set(down ? Math.PI : 0, face, 0, 'YXZ'); y.scale.setScalar(k); put(y, 'yoke', paint(0)); g.add(y); } return lens;
}
