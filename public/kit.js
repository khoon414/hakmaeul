/* 3D 재료와 기본 모양 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { hub, $ } from './core.js';

/* ---------- 3D ---------- */
export const view = $('view'), phone = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
hub.renderer = undefined, hub.cam = undefined, hub.ctl = undefined, hub.world = undefined, hub.itemsG = undefined, hub.stageG = undefined, hub.lightsG = undefined, hub.guideG = undefined, hub.hemi = undefined, hub.floorMesh = undefined, hub.slow = 0, hub.lite = false, hub.camName = 'free';
export const tl = new THREE.TextureLoader(), ubox = new THREE.BoxGeometry(1, 1, 1), mats = new Map(), texs = new Map();
export const mat = c => { if (!mats.has(c)) { if (mats.size > 300) mats.clear(); mats.set(c, phone ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: .78 })); } return mats.get(c); };
export const tex = id => { if (!hub.imgs[id]) return null; if (!texs.has(id)) { const t = tl.load(hub.imgs[id], () => hub.draw()); t.colorSpace = THREE.SRGBColorSpace; texs.set(id, t); } return texs.get(id); };
export const cube = (g, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(ubox, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
export const shape = (g, geo, x, y, z, c, s) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); if (s) m.scale.set(...s); m.castShadow = m.receiveShadow = true; g.add(m); };
export const sball = new THREE.SphereGeometry(.5, 48, 32), scyl = new THREE.CylinderGeometry(.5, .5, 1, 48), uball = new THREE.SphereGeometry(.5, 16, 12), ucyl = new THREE.CylinderGeometry(.5, .5, 1, 14), ucone = new THREE.ConeGeometry(.5, 1, 10);
export const shade = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
export const urnd = new RoundedBoxGeometry(1, 1, 1, 3, .12), ucap = new THREE.CapsuleGeometry(.5, 1, 5, 12), useat = new RoundedBoxGeometry(1, 1, 1, 1, .1), KEEP = new Set([ubox, uball, ucyl, ucone, urnd, ucap, useat]);
export const wood = c => { const k = 'wood' + c; if (!mats.has(k)) { const t = grain(c); mats.set(k, phone ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); } return mats.get(k); };
function grain(c) { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 3) { g.strokeStyle = `rgba(${y % 2 ? '30,12,0' : '255,235,200'},${.05 + (y * 37 % 11) / 90})`; g.beginPath(); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x / 22 + y / 17) * 2.5); g.stroke(); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const part = (g, geo, m, w, h, d, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export const leaf = new THREE.IcosahedronGeometry(.6, 1); KEEP.add(leaf);
export function wipe(g) { g.traverse(o => { if (o !== g && o.geometry && !KEEP.has(o.geometry)) o.geometry.dispose(); if (o.userData.own) { [o.material].flat().forEach(m => { m.map?.dispose(); m.dispose(); }); } if (o.isLight) o.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); g.clear(); }
