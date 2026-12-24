/* 화면 그리기, 시점, 캡처 */
import * as THREE from 'three';
import { BARS, TURN } from './settings.js';
import { hub, $, clamp, sillY, backFloor, slope, DECK, hall, inStage, SHOW_SPACE, item, light, spotAt, commit, toast, within, segD, outlet, chName, wallSet } from './core.js';
import { view, phone, ink, LAMPBLACK } from './kit.js';
import { groundAt, settle, carry, buildItems } from './things.js';
import { walls, outline, roof, rig, buildStage, paintFloor } from './theater.js';
import { soft } from './shadow.js';
import { lightTags, buildLights, tags, buildGuides } from './lights.js';

export function rebuild(what = 'all') { // 3D와 계산 결과를 상태에 맞춘다
  if (what === 'all') buildStage(); if (what === 'drag') { hub.S.items.forEach(settle); carry(); hub.itemsG.children.forEach((g, k) => { const i = hub.S.items[k]; g.position.set(i.x, i.y, i.z); g.rotation.y = i.r * Math.PI / 180; }); } else buildItems(); if (what !== 'drag') { if (SHOW_SPACE) paintFloor(); buildLights(); } buildGuides(); if (what !== 'drag') hub.renderPanel(); else hub.gapInfo(); draw(true);
}
let queued = false, shadows = true;
export function draw(sh) { if (sh === true) shadows = true; if (!queued) { queued = true; requestAnimationFrame(t => { pace(t - prev); frame(t); }); } }
let prev = 0;
// 바깥벽을 걷어내고 안을 보여 줄지: 건물 위에 있거나, 밖에서 벽 너머로 충분히(약 22도) 내려다볼 때만 걷는다. 그보다 낮으면 막힌 건물로 보인다
const lookIn = (p = hub.cam.position) => { const { x, y, z } = p, up = y - hub.S.stage.h; return up > -.1 && (within([x, z], outline) || up / Math.min(...outline.map((a, i) => segD([x, z], a, outline[(i + 1) % outline.length])[0])) > .4); };
// 극장 안이 보이는 자리인지: 건물 안이거나, 벽을 걷고 들여다보는 중
const indoors = p => within([p.x, p.z], outline) || lookIn(p);
// 자동 품질이고 움직일 때 화면이 느리면, 움직이는 동안만 화면을 조금 성기게 그리고 멈추면 바로 또렷하게 다시 그린다
let quick = 0, heavy = 0, calmDown = 0; const sharp = () => { quick = 0; prev = 0; hub.renderer.setPixelRatio(ratioNow()); size(); frame(performance.now()); }; // 크기를 바꾸면 화면이 지워지므로 그 자리에서 바로 그린다
const ratioNow = () => (hub.lite ? Math.min(1, devicePixelRatio) : Math.min(devicePixelRatio, phone ? 1.5 : 2)) * (quick ? .66 : 1);
function pace(gap) {
  if (hub.quality !== 'auto') return; clearTimeout(calmDown);
  if (!quick && !hub.lite && gap < 250 && (heavy = gap > 30 ? heavy + 1 : Math.max(0, heavy - 1)) > 4) { quick = 1; heavy = 0; hub.renderer.setPixelRatio(ratioNow()); size(); }
  if (quick) calmDown = setTimeout(sharp, 220);
}
function frame(t) { // 바뀐 것이 있을 때만 그린다: 가만히 두면 배터리를 쓰지 않는다
  queued = false; if (!hub.renderer) return; hub.ctl.update(); hub.floorMesh.visible = SHOW_SPACE && hub.showFloor && (hub.camName === 'free' || hub.camName === 'top') && hub.tab !== 'light';
  const outside = !indoors(hub.cam.position); roof.visible = hub.cam.position.y < hub.S.stage.h - .1 && !outside; rig.visible = roof.visible || hub.tab === 'light'; hub.lightsG.children.forEach(o => { if (o.isGroup) o.visible = rig.visible; else if (o.userData.air) o.visible = !outside; }); const open = lookIn(); walls.forEach(q => q.g.visible = !(q.out && open) && (hub.cam.position.x - q.x) * q.nx + (hub.cam.position.z - q.z) * q.nz > -.05); hub.renderer.shadowMap.needsUpdate = shadows; shadows = false; hub.renderer.toneMappingExposure = outside ? 2.1 : 1.25; hub.renderer.render(hub.world, hub.cam); placeTags();
  if (hub.quality === 'auto' && !hub.lite && t - prev < 250) { hub.slow = t - prev > 45 ? hub.slow + 1 : Math.max(0, hub.slow - 1); if (hub.slow > 25 && hub.beamsOn && !hub.thin) { hub.thin = true; hub.slow = 0; buildLights(); draw(); toast('화면이 느려서 빛줄기를 잠시 껐어요.'); } else if (hub.slow > 25 && soft()) { hub.few = true; hub.slow = 0; buildLights(); draw(true); toast('화면이 느려서 그림자를 가볍게 바꿨어요.'); } else if (hub.slow > 25) { hub.lite = true; setQuality(); toast('화면이 느려서 그림자를 끄고 가볍게 바꿨어요. 설정 탭에서 바꿀 수 있어요.'); } }
  prev = t;
}
export function setQuality() { if (hub.quality !== 'auto') hub.lite = hub.quality === 'lite'; hub.renderer.setPixelRatio(ratioNow()); size(); buildLights(); draw(true); }
// 회전 버튼: 고른 물건 옆에 떠 있고, 잡아 끌면 물건이 손을 따라 단계 없이 돈다
const spin = document.createElement('button'); spin.id = 'spin'; spin.hidden = true; spin.setAttribute('aria-label', '잡고 끌어서 돌리기'); spin.title = '잡고 끌어서 돌리기'; spin.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5v5h-5M19.4 10a8 8 0 1 0 .4 4.6"/></svg><output></output>'; view.append(spin); let turning = null, side = 1;
const spinAt = (i, s) => { const a = i.r * Math.PI / 180, l = s * (i.w / 2 + .3); return new THREE.Vector3(i.x + Math.cos(a) * l, i.y + Math.min(i.h / 2, .8), i.z - Math.sin(a) * l); };
// 소주병은 손잡이가 병을 가려서 회전 버튼으로만 돌린다
function placeSpin() { const i = hub.tab === 'place' && item(); spin.hidden = !i || i.kind === 'soju'; if (spin.hidden) return; const W = view.clientWidth, H = view.clientHeight, R = spin.offsetWidth / 2, box = hub.pop ? $('pop').getBoundingClientRect() : null, v0 = view.getBoundingClientRect();
  const on = s => { const v = spinAt(i, s).project(hub.cam), x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2, cx = clamp(x, R + 6, W - R - 6), cy = clamp(y, R + 6, H - R - 6), hit = box && cx + R > box.left - v0.left && cx - R < box.right - v0.left && cy + R > box.top - v0.top && cy - R < box.bottom - v0.top; return { x: cx, y: cy, off: v.z > 1 ? 1e6 : Math.hypot(cx - x, cy - y) + (hit ? 5e3 : 0) }; };
  if (!turning) { const p = on(1), q = on(-1); side = p.off === q.off ? (p.x >= q.x ? 1 : -1) : p.off < q.off ? 1 : -1; } const p = on(side); spin.style.visibility = p.off >= 1e6 ? 'hidden' : ''; spin.style.transform = `translate(${p.x - R}px,${p.y - R}px)`; }
{ const rc = new THREE.Raycaster(), hit = new THREE.Vector3(), plane = new THREE.Plane(), norm = v => ((v % 360) + 540) % 360 - 180;
  // 물건 가운데에서 손이 있는 쪽의 각도. 거의 옆에서 볼 때는 바닥 위의 자리가 크게 튀므로 좌우로 끈 거리로 돌린다
  const angle = (e, i) => { const b = hub.renderer.domElement.getBoundingClientRect(), y = i.y + Math.min(i.h / 2, .8), c = new THREE.Vector3(i.x, y, i.z), up = hub.cam.position.y - y; if (up / hub.cam.position.distanceTo(c) < .2) return null; rc.setFromCamera(new THREE.Vector2((e.clientX - b.left - turning.ox) / b.width * 2 - 1, 1 - (e.clientY - b.top - turning.oy) / b.height * 2), hub.cam); plane.set(new THREE.Vector3(0, 1, 0), -y); return rc.ray.intersectPlane(plane, hit) && Math.hypot(hit.x - i.x, hit.z - i.z) > .05 ? Math.atan2(i.z - hit.z, hit.x - i.x) * 180 / Math.PI : null; };
  spin.addEventListener('pointerdown', e => { const i = item(); if (!i || e.button || turning) return; e.preventDefault(); halt(); const b = spin.getBoundingClientRect(); turning = { id: e.pointerId, i, x: e.clientX, ox: e.clientX - b.left - b.width / 2, oy: e.clientY - b.top - b.height / 2, moved: false }; turning.last = angle(e, i); spin.setPointerCapture(e.pointerId); });
  spin.addEventListener('pointermove', e => { const t = turning, i = t?.i; if (!t || e.pointerId !== t.id || (!t.moved && Math.abs(e.clientX - t.x) < 3 && t.last === null)) return; const a = angle(e, i), dx = e.clientX - t.x, turn = a === null || t.last === null ? dx * .6 : norm(a - t.last); t.x = e.clientX; t.last = a; if (!turn) return; if (!t.moved) { t.moved = true; t.r = i.r; if (hub.pop) { hub.pop = false; hub.renderPop(); } spin.classList.add('on'); } t.r = norm(t.r + turn); i.r = +t.r.toFixed(1); spin.lastChild.textContent = Math.round(i.r) + '°'; rebuild('drag'); });
  const end = e => { const t = turning; if (!t || e.pointerId !== t.id) return; turning = null; spin.classList.remove('on'); spin.lastChild.textContent = ''; if (t.moved) { commit(); rebuild('items'); } else if (e.type === 'pointerup') toast('이 버튼을 잡고 끌면 물건이 돌아가요.'); };
  for (const k of ['pointerup', 'pointercancel']) spin.addEventListener(k, end); }
function placeTags() { hub.placePop(); placeSpin(); const L = $('labels'), v = new THREE.Vector3(), W = view.clientWidth, H = view.clientHeight, all = [...tags, ...lightTags]; while (L.children.length < all.length) L.append(document.createElement('span')); [...L.children].forEach((e, k) => { const g = all[k]; if (!g) return e.remove(); g.e = e; v.copy(g.p).project(hub.cam); g.z = v.z; e.hidden = v.z > 1; e.style.zIndex = g.id ? Math.round((1 - v.z) * 1e5) : ''; e.textContent = g.t; e.className = g.c || (g.ok ? '' : 'bad'); e.style.background = g.bg || ''; e.style.color = g.ink || ''; const X = (v.x + 1) * W / 2; e.style.transform = `translate(${g.c?.startsWith('rod') ? Math.max(X, 44) : X}px,${(1 - v.y) * H / 2}px) translate(-50%,-50%)`; }); }
export function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; hub.renderer.setSize(w, h); hub.cam.aspect = w / h; hub.cam.updateProjectionMatrix(); draw(); }
// 왼쪽 위 '시점' 버튼에 지금 자리의 이름을 보여 준다. 직접 움직여서 정해 둔 자리를 벗어나면 이름을 지운다
let marked = ''; export function markCam(name) { marked = CAMS[name] ? name : ''; $('cams').querySelectorAll('[data-cam]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cam === marked)); $('cams-btn').querySelector('span').textContent = marked ? `시점 · ${CAMS[marked]}` : '시점'; }
export const CAMS = { free: '비스듬히', top: '위에서', front: '앞줄', back: '뒷줄', left: '왼쪽 끝 자리', right: '오른쪽 끝 자리', booth: '조명실', stage: '무대 위' };
// 시점을 부드럽게 옮긴다. 사용자가 직접 움직이기 시작하면 바로 멈춘다
let gliding = 0, moving = false; let home = null; hub.follow = true;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const aimOf = (p, t) => { const v = t.clone().sub(p), far = v.length() || 1; return { yaw: Math.atan2(v.x, v.z), pitch: Math.asin(clamp(v.y / far, -1, 1)), far }; }; // 자리와 고개 방향을 따로 옮겨야 중간에 화면이 뒤집히지 않는다
function glide(pos, target, fov, done) {
  const me = ++gliding, p0 = hub.cam.position.clone(), f0 = hub.cam.fov, a = aimOf(p0, hub.ctl.target), b = aimOf(pos, target), turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)), T = calm.matches ? 0 : 750; let start = 0; going = { pos, target, fov }; markCam('');
  moving = true; const step = now => { if (me !== gliding) return; start ||= now; const k = T ? clamp((now - start) / T, 0, 1) : 1, e = k * k * (3 - 2 * k); hub.cam.position.lerpVectors(p0, pos, e); if (k < 1) { const y = a.yaw + turn * e, q = a.pitch + (b.pitch - a.pitch) * e, r = a.far + (b.far - a.far) * e; hub.ctl.target.set(Math.sin(y) * Math.cos(q), Math.sin(q), Math.cos(y) * Math.cos(q)).multiplyScalar(r).add(hub.cam.position); } else hub.ctl.target.copy(target); hub.cam.fov = f0 + (fov - f0) * e; hub.cam.updateProjectionMatrix(); draw(); if (k < 1) requestAnimationFrame(step); else { moving = false; done?.(); } }; requestAnimationFrame(step);
}
export const halt = () => { gliding++; moving = false; };
// 주어진 점이 모두 화면에 들어오는 가장 가까운 자리. dir은 가운데에서 카메라로 가는 방향
const FOV = 45;
function frameUp(pts, dir) {
  const mid = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length), f = dir.clone().negate(), right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, f), ty = Math.tan(FOV * Math.PI / 360), tx = ty * hub.cam.aspect;
  let d = 3; pts.forEach(p => { const v = p.clone().sub(mid), z = v.dot(f), y = v.dot(up); d = Math.max(d, Math.abs(v.dot(right)) / tx / .84 - z, y / ty / .7 - z, -y / ty / .82 - z); }); return { pos: mid.clone().addScaledVector(dir, d), target: mid, d };
}
const compass = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
// 조명을 고른 시점: 조명 뒤(객석 쪽)에서 늘 무대 정면을 본다. 위에는 조명 줄, 가운데에는 무대 바닥 전체가 보여서 어디를 비추는지 알 수 있다
// 높이, 각도, 화면 넓이는 봉마다 하나로 정하고 조명마다 좌우로만 옮긴다. 두 번째 봉보다 앞으로는 가지 않는다: 그 봉의 조명이 화면을 가린다
function lampView(l) {
  const [x, y, z] = spotAt(l), top = hub.S.stage.lamp, edge = hub.G.d / 2, mid = BARS[1][0] - edge, line = Math.max(z, mid), pts = [...hub.G.pts.map(p => [p[0], 0, p[1]]), [0, y + .5, z]], wide = hub.cam.aspect; let best;
  for (let back = 2.1; back < 7; back += .3) { const h = top * (line + edge + back) / (line + edge); best = null; // 이 높이면 봉이 무대 안쪽 모서리와 겹쳐 보여서 바닥을 가리지 않는다
    for (let a = 20; a <= 60; a++) { const q = a * Math.PI / 180, c = Math.cos(q), s = Math.sin(q), far = p => (line + back - p[2]) * c - (p[1] - h) * s; let need = 0; for (const p of pts) { const up = ((p[1] - h) * c + (line + back - p[2]) * s) / far(p); need = Math.max(need, far(p) < .3 ? 9 : Math.abs(p[0]) / far(p) / wide / .97, up / .72, -up / .85); } if (!best || need < best.need) best = { need, h, back, c, s, far: far([0, y, z]) }; }
    if (line < mid + .5 || Math.atan(best.need) * 360 / Math.PI < 60) break; } // 맨 앞 봉은 뒤에 가리는 것이 없어서 무대가 다 들어올 때까지 물러난다. 다른 봉은 물러나면 앞 봉이 가리므로 화면을 넓힌다
  const fov = clamp(Math.atan(best.need) * 360 / Math.PI, 45, 78), room = Math.tan(fov * Math.PI / 360) * wide * Math.max(.5, best.far) * .84, pos = new THREE.Vector3(Math.sign(x) * Math.max(Math.abs(x) * .3, Math.abs(x) - room), best.h, line + best.back); // 끝에 달린 조명도 화면 안에 들어오게 한다
  return { pos, target: pos.clone().add(new THREE.Vector3(0, -best.s, -best.c).multiplyScalar(5)), fov };
}
const rigView = () => { const y = hub.S.stage.lamp + .4, pts = [...hub.G.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), ...BARS.flatMap(([z, len]) => [-1, 1].map(s => new THREE.Vector3(s * len / 2, y, z - hub.G.d / 2)))]; return frameUp(pts, compass(0, .5)); };
// 조명을 고르면 그 조명 뒤로 가고(보던 시점은 before에 적어 둔다), 고른 것을 풀면 보던 시점으로 돌아온다
let before = null, going = null;
// '조명 시점' 버튼: 조명을 다는 사람처럼 그 조명 자리에서 비추는 쪽을 그대로 본다. 몸체와 옆 조명이 가리지 않게 렌즈 바로 앞에 눈을 두고, 빛이 닿는 원이 화면에 다 들어오게 한다
function eyeView(l) {
  const from = new THREE.Vector3(...spotAt(l)), to = new THREE.Vector3(l.tx, l.ty, l.tz), pos = from.clone().addScaledVector(to.clone().sub(from).normalize(), .4);
  return { pos, target: to, fov: clamp(Math.atan(Math.tan(l.angle * Math.PI / 180) * 1.25 / Math.min(1, hub.cam.aspect)) * 360 / Math.PI, 40, 85) };
}
export function showLight(eye) {
  if (hub.tab !== 'light' || !hub.cam) return; const l = light(); if (!l && hub.camName === 'lamp') return unlamp(); if (!hub.follow && !eye) return;
  if (l && hub.camName !== 'lamp') before = { camName: hub.camName, mark: marked, ...(moving ? going : { pos: hub.cam.position.clone(), target: hub.ctl.target.clone(), fov: hub.cam.fov }) };
  const v = !l ? rigView() : eye === true ? eyeView(l) : lampView(l); hub.camName = l ? 'lamp' : 'light'; $('unlamp').hidden = !l; glide(v.pos, v.target, v.fov || FOV);
}
export function unlamp() { if (hub.camName !== 'lamp' || !before) return; const v = before; hub.camName = v.camName; $('unlamp').hidden = true; glide(v.pos, v.target, v.fov, () => pressCam(v.mark)); }
const pressCam = name => { markCam(name); draw(true); };
// 조명 모드: 조명 도구만 남기고 물건은 고정한다. 나가면 들어오기 전 시점과 탭으로 돌아간다
export function lightMode(on) {
  if (on === (hub.tab === 'light') || !hub.cam) return;
  $('unlamp').hidden = true; if (on) { home = { tab: hub.tab, camName: hub.camName, mark: marked, pos: hub.cam.position.clone(), target: hub.ctl.target.clone(), fov: hub.cam.fov }; hub.sub = hub.tab === 'dim' ? 'dim' : 'rig'; hub.tab = 'light'; hub.sel = null; hub.pop = false; } else { hub.tab = hub.sub === 'dim' ? 'dim' : home?.tab || 'place'; hub.selL = null; }
  dressMode(); $('panel').scrollTop = 0; buildLights(); buildGuides(); hub.renderPanel(); draw(true);
  if (on) { const f = hub.follow; hub.follow = true; showLight(); hub.follow = f; } else if (home) { const h = home; home = null; glide(h.pos, h.target, h.fov, () => { hub.camName = h.camName; pressCam(h.mark); }); }
}
// 줄이 바뀌어도 '무엇: 무엇' 한 묶음은 갈라지지 않게 안쪽 빈칸을 붙는 빈칸으로 바꾼다
const keys = (say, ...a) => (say ? say + ' ' : '') + a.map(t => t.replace(/ /g, '\u00a0')).join(' · ');
const HINT = matchMedia('(pointer:coarse)').matches ? [keys('물건을 눌러 고르고 끌어서 옮기세요.', '손가락으로 화면 끌기: 둘러보기', '두 손가락: 확대/축소'), '조명이나 번호를 누르면 그 조명이 비추는 곳이 보여요.']
  : [keys('', '마우스로 화면 끌기: 둘러보기', '휠: 확대/축소', 'W A S D: 이동', 'Q E: 아래위', 'Shift: 빠르게'), keys('조명이나 번호를 누르면 그 조명이 비추는 곳이 보여요.', '마우스로 화면 끌기: 둘러보기', '휠: 확대/축소', 'W A S D: 이동')];
// 위쪽 탭: 자리는 같고, 조명 모드에서는 이름만 바뀐다. 디머는 두 모드에서 같은 화면이다
const TABS = [[['place', '배치'], ['stage', '무대'], ['dim', '디머']], [['rig', '조명'], ['cue', '장면'], ['dim', '디머']]];
export function dressMode() { const on = hub.tab === 'light'; document.body.classList.toggle('lighting', on); const m = $('mode'); m.setAttribute('aria-checked', on); $('tabs').innerHTML = TABS[+on].map(([k, t]) => `<button role="tab" data-tab="${k}">${t}</button>`).join(''); $('hint').textContent = HINT[+on]; }
export function look(name) {
  halt(); $('unlamp').hidden = true;
  hub.camName = name; const { w, d } = hub.G, { h, rise, gap, rows, step } = hub.S.stage, row = name === 'back' ? rows - 1 : 0, R = hub.G.R + gap + row * .9, a = name === 'left' ? -hub.G.half * .93 : name === 'right' ? hub.G.half * .93 : 0, t = new THREE.Vector3(0, name === 'free' ? 0 : h * .36, name === 'free' ? .3 : -.5);
  hub.cam.fov = name === 'free' || name === 'top' || name === 'booth' ? 45 : 62; const need = (ww, hh) => Math.max(hh / 2, ww / 2 / hub.cam.aspect) / Math.tan(hub.cam.fov * Math.PI / 360);
  if (name === 'free') hub.cam.position.set(.2, .5, .84).normalize().multiplyScalar(need(w * 1.02, h * 1.5) + d * .4).add(t);
  else if (name === 'top') { t.set(0, 0, 0); hub.cam.position.set(0, need(w * 1.15, d * 1.25), .01); }
  else if (name === 'booth') { t.set(0, .7, -.5); hub.cam.position.set(.62, sillY() + .5, hall(1).V[1] + 1.5); }
  else if (name === 'door') { const H = hall(1), p = H.go(H.M, -.65, -.27), y = backFloor() + 1.28; hub.cam.position.set(p[0], y, p[1]); t.set(p[0] - 4.75, y - 1.08, p[1] - 8.8); } // 문을 열고 막 들어온 자리. 이 사이트를 처음 여는 사람만 여기서 시작한다
  else if (name === 'stage') { const z = hub.G.cz + hub.G.R + gap + rows * .45; hub.cam.position.set(0, 1.6, wallSet()[1].z + .35); t.set(0, slope(z - hub.G.cz) + DECK - rise + .8, z); } // 벽 기본 세팅의 가운데 벽 바로 앞에 선 배우의 눈높이에서 객석을 본다. 벽이 없어도 같은 자리다
   else hub.cam.position.set(Math.sin(a) * R, slope(R) + DECK - rise + 1.2, hub.G.cz + Math.cos(a) * R);
  hub.ctl.target.copy(t); hub.cam.updateProjectionMatrix(); hub.ctl.update(); markCam(name); buildLights(); draw(true);
}
/* 캡처: 지금 보이는 3D 장면만(메뉴, 이름표, 선택 표시 없이) 그림으로 만든다 */
const shot = { url: '', blob: null, name: '', save: null };
if (window.claude?.use) window.claude.use('downloads').then(d => { shot.save = d; renderShot(); }, () => {});
export function snap() {
  if (!hub.renderer) return; const w = view.clientWidth, h = view.clientHeight, ratio = hub.renderer.getPixelRatio(), hide = [hub.guideG], swap = [];
  hub.lightsG.children.forEach(o => { hide.push(...o.children.filter(q => q.userData.aim)); }); const plain = ink(LAMPBLACK);
  hub.lightsG.traverse(o => { if (o.isMesh && hub.selL && o.userData.light === hub.selL && o.material.color?.getHexString() === 'ff4f80') { swap.push([o, o.material]); o.material = plain; } });
  const c = document.createElement('canvas'), was = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
  try { hub.renderer.setPixelRatio(clamp(1920 / Math.max(w, h), ratio, 4)); frame(performance.now()); c.width = hub.renderer.domElement.width; c.height = hub.renderer.domElement.height; c.getContext('2d').drawImage(hub.renderer.domElement, 0, 0); } // 그린 바로 뒤에 옮겨 담아야 검게 나오지 않는다
  finally { hide.forEach((o, k) => o.visible = was[k]); swap.forEach(([o, m]) => o.material = m); hub.renderer.setPixelRatio(ratio); draw(); }
  c.toBlob(b => { if (!b) return toast('그림을 만들지 못했어요. 다시 눌러 주세요.'); if (shot.url) URL.revokeObjectURL(shot.url); const d = new Date(), two = v => String(v).padStart(2, '0');
    Object.assign(shot, { blob: b, url: URL.createObjectURL(b), name: `hakmaeul_${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.png` }); renderShot(); ($('shot').querySelector('.main') || $('shot').querySelector('button')).focus(); }, 'image/png');
}
const shotFile = () => new File([shot.blob], shot.name, { type: 'image/png' }), canSave = () => !window.claude?.use || !!shot.save, canSend = () => { try { return !window.claude?.use && matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [shotFile()] }); } catch { return false; } };
function renderShot() { const e = $('shot'); e.hidden = !shot.url; if (!shot.url) { e.innerHTML = ''; return; }
  e.innerHTML = `<div class="nh"><b>캡처</b>${hub.btn('닫기', 'shotClose', '', 'class="quiet"')}</div><img src="${shot.url}" alt="지금 보이는 무대 그림"><div class="row">${canSave() ? hub.btn('저장하기', 'shotSave', '', 'class="main"') : ''}${canSend() ? hub.btn('보내기', 'shotSend') : ''}${hub.btn('그림 복사', 'shotCopy')}</div><p class="note">${canSave() ? '저장이 안 되면 ' : ''}그림을 ${phone ? '길게 눌러' : '오른쪽 버튼으로 눌러'} 저장해도 돼요.</p>`; }
export async function shotAct(a) {
  if (a === 'shotClose') { URL.revokeObjectURL(shot.url); shot.url = ''; shot.blob = null; renderShot(); $('snap').focus(); return; }
  try { if (a === 'shotSave') { if (shot.save) await shot.save.save({ filename: shot.name, data: shot.blob }); else { const l = document.createElement('a'); l.href = shot.url; l.download = shot.name; document.body.append(l); l.click(); l.remove(); } toast('그림을 저장했어요.'); }
    else if (a === 'shotSend') await navigator.share({ files: [shotFile()] });
    else if (a === 'shotCopy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': shot.blob })]); toast('그림을 복사했어요. 채팅에 붙여 넣으세요.'); }
  } catch (e) { if (e?.name !== 'AbortError' && a !== 'shotSend') { console.info(e); toast(a === 'shotSave' ? '저장하지 못했어요. 아래 안내대로 그림에서 바로 저장해 주세요.' : '여기서는 복사가 안 돼요. 그림에서 바로 저장해 주세요.'); } }
}
/* 시점 조작. 끌면 서 있는 자리에서 고개만 돌리고(빠르기는 settings.js의 TURN), 휠과 두 손가락 벌리기는 보는 방향으로 앞뒤로만 움직인다.
   바로 위에서 내려다볼 때는 지도처럼 밀어서 옮긴다. 마우스 오른쪽 버튼은 그 반대로 한다.
   target은 바라보는 곳, probe는 화면의 한 점이 향하는 방향과 거기 있는 물체까지의 거리 */
const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
// 극장에서 너무 멀리 나가지 않게 한다. 이미 밖에 있으면 더 멀어지는 것만 막아서 화면이 튀지 않는다
export function shift(v) {
  const p = hub.cam.position, keep = (at, by, a, b) => clamp(at + by, Math.min(a, at), Math.max(b, at)) - at;
  const d = new THREE.Vector3(keep(p.x, v.x, -25, 25), keep(p.y, v.y, -hub.S.stage.rise + .3, 30), keep(p.z, v.z, -20, 35)); p.add(d); hub.ctl.target.add(d); if (marked && d.lengthSq() > 1e-6) markCam(''); draw();
}
/* Q와 E로 아래위로 움직일 때(app.js의 walk). 극장 안에서 올라가다 천장에 닿으면 멈추고, 계속 누르고 있으면 HOLD초 뒤에 천장 위로 나간다.
   한 번 뚫으면 키를 뗄 때까지는 다시 멈추지 않는다. 내려갈 때는 바닥에서 멈춘다 */
const HOLD = .45, HEAD = .3, up = new THREE.Raycaster(); let pushed = 0, through = false;
export function climb(v, dt) {
  const p = hub.cam.position; if (v.y <= 0) { pushed = 0; through = false; } if (!v.y || !within([p.x, p.z], outline)) return v;
  if (v.y < 0) { const g = groundAt(p.x, p.z); if (g !== null && p.y > g) v.y = Math.max(v.y, Math.min(0, g + HEAD - p.y)); return v; }
  if (through) return v; up.set(p, new THREE.Vector3(0, 1, 0)); const top = up.intersectObjects(roof.children, false).find(h => h.face && /Shape|Plane/.test(h.object.geometry.type) && Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).y) > .9);
  if (!top || top.distance - HEAD > v.y) { pushed = 0; return v; }
  if ((pushed += dt) < HOLD) v.y = Math.max(0, top.distance - HEAD); else { through = true; v.y = top.distance + .05; } return v;
}
// 확대/축소용 이동. 벽 앞에서 멈추고, 벽을 뚫고 건물 안팎을 오가지 않는다. 정말 움직인 거리를 돌려준다
const middle = new THREE.Vector3(0, 1, 0), feeler = new THREE.Raycaster(), GAP = .4;
function travel(v) {
  const p = hub.cam.position, dir = v.clone(); let far = dir.length(); if (far < 1e-6) return 0; dir.divideScalar(far);
  const ahead = dir.dot(hub.cam.getWorldDirection(new THREE.Vector3())) > .5, solid = ahead ? [hub.itemsG, hub.stageG] : walls.map(q => q.g); // 뒤나 옆으로 갈 때는 의자와 물건에 걸리지 않게 벽만 본다
  feeler.set(p, dir); feeler.far = far + GAP; const h = feeler.intersectObjects(solid, true).find(h => seen(h.object)); if (h) far = Math.min(far, Math.max(0, h.distance - GAP));
  const stage = hub.S.stage, inBox = q => q.x > -25 && q.x < 25 && q.z > -20 && q.z < 35 && q.y > -stage.rise + .3 && q.y < 30, was = [indoors(p), inBox(p)], ok = k => { const q = p.clone().addScaledVector(dir, k); return indoors(q) === was[0] && (inBox(q) || !was[1]); };
  if (!ok(far)) { let a = 0, b = far; for (let n = 0; n < 6; n++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } far = a; }
  p.addScaledVector(dir, far); hub.ctl.target.addScaledVector(dir, far); if (marked && far > .001) markCam(''); draw(); return far;
}
function lookAround(el, probe) {
  const LOW = -80 * Math.PI / 180, HIGH = 60 * Math.PI / 180, on = new Map(), turn = new THREE.Euler(0, 0, 0, 'YXZ'); let mode = '', from = null, depth = 8;
  const me = { enabled: true, target: new THREE.Vector3(), update: () => hub.cam.lookAt(me.target) };
  const pitch = () => turn.setFromQuaternion(hub.cam.quaternion).x, depthAt = p => clamp(probe(p).far || hub.cam.position.distanceTo(me.target), 1, 40);
  const perPx = () => 2 * Math.tan(hub.cam.fov * Math.PI / 360) / el.clientHeight;
  // 화면 두 점 사이의 실제 각도에 TURN을 곱해서 돌린다. 1이면 잡은 곳이 마우스를 그대로 따라온다
  const angle = (v, side, whole) => Math.atan((v - side - whole / 2) * perPx());
  const rotate = (a, b) => { const r = el.getBoundingClientRect(), x = pitch(), k = b.touch ? TURN.touch : TURN.mouse, dx = k * (angle(b.clientX, r.left, r.width) - angle(a.clientX, r.left, r.width)), dy = k * (angle(b.clientY, r.top, r.height) - angle(a.clientY, r.top, r.height)); turn.x = clamp(x + dy, Math.min(LOW, x), HIGH); turn.y += dx / Math.max(.5, Math.cos(x)); turn.z = 0; const far = hub.cam.position.distanceTo(me.target); me.target.copy(new THREE.Vector3(0, 0, -far).applyEuler(turn).add(hub.cam.position)); draw(); };
  const slide = (dx, dy, solid) => { const k = perPx() * depth, v = new THREE.Vector3(-dx * k, dy * k, 0).applyQuaternion(hub.cam.quaternion); if (solid) travel(v); else shift(v); };
  // 확대/축소: 보는 방향 그대로 앞뒤로만 옮긴다. 한 번에 가는 거리는 물건이 아니라 무대 가운데까지의 거리로 정해서, 앞에 무엇이 있든 고르게 움직인다
  const reach = () => clamp(hub.cam.position.distanceTo(middle), 3, 12);
  const zoom = go => { const far = hub.cam.position.distanceTo(me.target), f = hub.cam.getWorldDirection(new THREE.Vector3()), gone = travel(f.clone().multiplyScalar(go)) * Math.sign(go); me.target.copy(hub.cam.position).addScaledVector(f, clamp(far - gone, 1.5, 40)); draw(); return Math.abs(gone) > Math.abs(go) * .5; };
  // 휠은 갈 거리를 모아 두고 조금씩 나눠서 간다. 다른 조작이 시작되거나(halt) 벽에 막히면 남은 거리는 버린다
  let left = 0, rolling = -1, last = 0;
  const roll = now => { if (rolling !== gliding) { left = 0; rolling = -1; return; } const k = calm.matches ? 1 : 1 - Math.exp(-clamp(now - last, 8, 50) / 70), go = Math.abs(left) < .01 ? left : left * k; last = now; left -= go; if (!zoom(go)) left = 0; if (left) requestAnimationFrame(roll); else rolling = -1; };
  const mid = () => { const [a, b] = [...on.values()]; return { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2, gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 }; };
  const begin = () => { if (on.size === 2) { from = mid(); mode = 'two'; } else if (on.size === 1) { from = [...on.values()][0]; const map = pitch() < LOW - .02; mode = (from.button === 2) !== map ? 'slide' : 'turn'; if (mode === 'slide') depth = depthAt(from); } else mode = ''; };
  const at = e => ({ clientX: e.clientX, clientY: e.clientY, button: on.get(e.pointerId)?.button ?? e.button, touch: e.pointerType !== 'mouse' });
  el.style.touchAction = 'none'; el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { if (!me.enabled || on.size > 1 || e.button === 1) return; halt(); on.set(e.pointerId, at(e)); el.setPointerCapture(e.pointerId); begin(); if (mode !== 'two') { from.wait = true; } });
  el.addEventListener('pointermove', e => { if (!on.has(e.pointerId)) return; const p = at(e); on.set(e.pointerId, p); if (!me.enabled || !mode) return;
    if (mode === 'two') { const m = mid(); depth = reach(); slide(m.clientX - from.clientX, m.clientY - from.clientY, true); zoom(clamp(Math.log(m.gap / from.gap) * depth, -1, 1)); from = m; return; }
    const dx = p.clientX - from.clientX, dy = p.clientY - from.clientY; if (from.wait && Math.hypot(dx, dy) < (p.touch ? 6 : 3)) return; if (mode === 'turn') rotate(from, p); else slide(dx, dy); from = p; });
  const end = e => { if (on.delete(e.pointerId)) begin(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  el.addEventListener('wheel', e => { e.preventDefault(); if (!me.enabled || on.size || moving) return; const d = clamp(e.deltaY * [1, 33, 400][e.deltaMode] * (e.ctrlKey ? 5 : 1), -200, 200);
    if (left * d > 0) left = 0; left = clamp(left - d * reach() * .0008, -2, 2); if (rolling !== gliding) { halt(); rolling = gliding; last = performance.now(); requestAnimationFrame(roll); } }, { passive: false });
  return me;
}
export function init3d() {
  hub.renderer = new THREE.WebGLRenderer({ antialias: !phone || devicePixelRatio < 2, powerPreference: 'high-performance' }); hub.renderer.shadowMap.enabled = true; hub.renderer.shadowMap.autoUpdate = false; hub.renderer.shadowMap.type = THREE.PCFShadowMap; hub.renderer.toneMapping = THREE.ACESFilmicToneMapping; hub.renderer.toneMappingExposure = 1.25;
  view.prepend(hub.renderer.domElement); $('loading').remove(); hub.world = new THREE.Scene(); hub.world.background = new THREE.Color('#191013'); hub.cam = new THREE.PerspectiveCamera(45, 1, .05, 200);
  hub.hemi = new THREE.HemisphereLight('#ffffff', '#b7a096', 1); hub.world.add(hub.hemi); [hub.stageG, hub.itemsG, hub.lightsG, hub.guideG] = [0, 0, 0, 0].map(() => { const g = new THREE.Group(); hub.world.add(g); return g; });
  const el = hub.renderer.domElement, rc = new THREE.Raycaster(), pt = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(); let drag = null, down = null;
  const aim = e => { const b = el.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); rc.setFromCamera(pt, hub.cam); };
  const hold = (o, e) => { if (e) aim(e); const v = new THREE.Vector3(o.x, o.y, o.z).project(hub.cam); return { px: v.x - pt.x, py: v.y - pt.y, mx: pt.x, my: pt.y, x: o.x, z: o.z }; };
  const pick = () => { const h = rc.intersectObjects(hub.itemsG.children, true)[0]; let o = h?.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id; };
  const onExtra = () => { let o = rc.intersectObjects([hub.itemsG, hub.stageG], true).find(h => seen(h.object))?.object; for (; o; o = o.parent) if (o === hub.gag) return 'gag'; else if (o === hub.piano) return 'piano'; return ''; }; // 벽이나 물건에 가리지 않은 누운 사람이나 피아노를 눌렀는지
  const grab = () => { const h = rc.intersectObjects(hub.lightsG.children, true).filter(h => h.object.userData.aim || h.object.userData.light); const own = h.find(q => q.object.userData.light === hub.selL && q.object.material.visible); return (own && light()?.bar === 3 ? own : h.find(q => q.object.userData.aim) || h[0])?.object.userData; }; // 스탠드는 비추는 곳 앞에 겹쳐 서기 쉬워서 스탠드를 먼저 잡는다
  // 조명 위 번호 상자를 눌렀는지. 상자는 화면 조작을 막지 않게 눌림을 받지 않으므로 자리로 찾는다. 겹치면 앞의 것, 손가락이면 조금 빗나가도 가까운 것을 고른다
  const tagAt = (e, near = 12) => { const r = lightTags.filter(g => g.e?.isConnected && !g.e.hidden).map(g => ({ g, b: g.e.getBoundingClientRect() })), out = ({ b }) => Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom)); return (r.filter(q => out(q) <= 0).sort((p, q) => p.g.z - q.g.z)[0] || (e.pointerType === 'mouse' ? null : r.filter(q => out(q) < near).sort((p, q) => out(p) - out(q))[0]))?.g.id; };
  const pickLamp = id => { const fresh = hub.selL !== id || hub.sub !== 'rig'; if (fresh) { hub.selL = id; hub.sub = 'rig'; buildLights(); hub.renderPanel(); $('panel').scrollTop = 0; draw(true); } return fresh; };
  // 끄는 조명을 어느 바튼의 어디에 걸지: 화면에서 마우스와 가장 가까운 바튼을 고른다. 지금 바튼보다 뚜렷하게(12px) 가까울 때만 옮겨서 두 바튼 사이에서 왔다 갔다 하지 않는다
  const onScreen = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(hub.cam); return v.z > 1 ? null : [(v.x + 1) * el.clientWidth / 2, (1 - v.y) * el.clientHeight / 2]; };
  const nearBar = (now, X, Y) => { let best = null; BARS.forEach(([z, len], bar) => { for (let x = -Math.floor(len * 10) / 20; x <= len / 2; x += .05) { const p = onScreen(x, hub.S.stage.lamp, z - hub.G.d / 2); if (!p) continue; const far = Math.hypot(p[0] - X, p[1] - Y) + (bar === now ? 0 : 12); if (!best || far < best.far) best = { bar, far, x: +x.toFixed(2) }; } }); return best; };
  // 스탠드가 서 있는 바닥 높이(무대 위인지 객석인지). 스탠드는 바닥에 닿은 점이 마우스를 따라온다
  const footOf = l => Math.abs(l.x) < hub.G.w / 2 && inStage([l.x, l.z]) ? 0 : -hub.S.stage.rise;
  // 화면 조작보다 먼저 받아서, 물건을 잡았을 때는 시점이 돌지 않게 한다
  view.addEventListener('pointerdown', e => { if (e.target !== el || e.button) return; aim(e); down = [e.clientX, e.clientY];
    if (hub.tab === 'light') { const body = grab(), tag = tagAt(e, body ? 0 : 12), h = tag ? { light: tag } : body, l = h && hub.S.rig.find(q => q.id === (h.aim || h.light)); if (!e.isPrimary || !l) return; halt(); const fresh = pickLamp(l.id), p = h.aim ? [l.tx, l.ty, l.tz] : spotAt(l); if (!h.aim && l.bar < 3) { const s = onScreen(...p); if (s) { drag = { px: s[0] - e.offsetX, py: s[1] - e.offsetY, id: e.pointerId, moved: false, l, bar: l.bar, ch: l.ch, fresh: fresh || !!tag }; hub.ctl.enabled = false; el.setPointerCapture(e.pointerId); } return; } if (l.bar === 3) { const s = h.aim ? onScreen(...p) : onScreen(l.x, footOf(l), l.z); if (s) { drag = { px: s[0] - e.offsetX, py: s[1] - e.offsetY, id: e.pointerId, moved: false, l, stand: h.aim ? 'aim' : 'foot', fresh: fresh || !!tag }; hub.ctl.enabled = false; el.setPointerCapture(e.pointerId); } return; } plane.set(new THREE.Vector3(0, 1, 0), -p[1]); if (rc.ray.intersectPlane(plane, hit)) { drag = { dx: p[0] - hit.x, dz: p[2] - hit.z, id: e.pointerId, moved: false, l, aim: !!h.aim, fresh: fresh || !!tag }; hub.ctl.enabled = false; el.setPointerCapture(e.pointerId); } return; }
    const id = pick(); if (e.isPrimary && id && (e.pointerType === 'mouse' || id === hub.sel)) { if (hub.sel !== id) hub.choose(id); const i = item(); halt(); drag = { ...hold(i), id: e.pointerId, moved: false }; hub.ctl.enabled = false; el.setPointerCapture(e.pointerId); } }, true);
  el.addEventListener('pointermove', e => { if (!drag && !e.buttons && e.pointerType === 'mouse') { let on = false; if (hub.tab === 'light') { on = !!tagAt(e); if (!on) { aim(e); on = !!grab(); } } el.style.cursor = on ? 'pointer' : ''; } if (!drag || e.pointerId !== drag.id) return; if (!drag.moved && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) return; aim(e);
    if (drag.bar !== undefined) { const l = drag.l, n = nearBar(l.bar, e.offsetX + drag.px, e.offsetY + drag.py); if (!n) return; drag.moved = true; hub.hang = l.bar = n.bar; l.x = n.x; l.ch = l.bar === drag.bar ? drag.ch : outlet(l.bar, l.x); buildLights(); draw(true); return; } // 다른 바튼으로 가면 그 자리에서 가장 가까운 콘센트에 꽂고, 돌아오면 원래 채널로 되돌린다
    if (drag.stand) { const l = drag.l; pt.set((e.offsetX + drag.px) / el.clientWidth * 2 - 1, 1 - (e.offsetY + drag.py) / el.clientHeight * 2); rc.setFromCamera(pt, hub.cam);
      if (drag.stand === 'aim') { const h = rc.intersectObjects([hub.itemsG, hub.stageG], true).find(h => h.face && h.object.parent !== rig && seen(h.object)); if (!h || h.point.distanceTo(new THREE.Vector3(...spotAt(l))) < .3) return; drag.moved = true; [l.tx, l.ty, l.tz] = h.point.toArray().map(v => +v.toFixed(3)); buildLights(); draw(true); return; } // 스탠드는 화면에 보이는 어느 면이든 비출 수 있다
      plane.set(new THREE.Vector3(0, 1, 0), -footOf(l)); if (!rc.ray.intersectPlane(plane, hit) || hit.distanceTo(hub.cam.position) > 40) return; drag.moved = true; l.x = clamp(Math.round(hit.x * 20) / 20, -9, 9); l.z = clamp(Math.round(hit.z * 20) / 20, -hub.G.d / 2, 12); buildLights(); draw(true); return; }
    if (drag.l) { if (!rc.ray.intersectPlane(plane, hit)) return; drag.moved = true; const l = drag.l, q = v => Math.round(v * 20) / 20, x = q(hit.x + drag.dx), z = q(hit.z + drag.dz); if (drag.aim) { l.tx = clamp(x, -hub.G.w / 2, hub.G.w / 2); l.tz = clamp(z, -hub.G.d / 2, hub.G.d / 2); } buildLights(); draw(true); return; }
    const i = item(); if (!i) return; drag.moved = true; if (hub.pop) { hub.pop = false; hub.renderPop(); }
    // 바닥에 닿은 점이 화면에서 마우스와 같은 만큼만 움직인다. 낮은 각도에서는 조금만 올려도 바닥에서 아주 멀어지므로 한 번에 가는 거리를 제한한다
    const o = new THREE.Vector3(drag.x, i.y, drag.z), H = el.clientHeight, unit = 2 * o.distanceTo(hub.cam.position) * Math.tan(hub.cam.fov * Math.PI / 360) / H, ux = (pt.x - drag.mx) * H * hub.cam.aspect / 2, uy = (pt.y - drag.my) * H / 2, most = Math.hypot(ux, uy) * unit * 2; pt.x += drag.px; pt.y += drag.py; rc.setFromCamera(pt, hub.cam); plane.set(new THREE.Vector3(0, 1, 0), -i.y);
    let vx, vz; if (rc.ray.intersectPlane(plane, hit)) { vx = hit.x - o.x; vz = hit.z - o.z; } else { const f = hub.cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(f.x, f.z) || 1; vx = (f.x * uy * 2 - f.z * ux) * unit / l; vz = (f.z * uy * 2 + f.x * ux) * unit / l; }
    const far = Math.hypot(vx, vz), k = far > most ? most / far : 1, g = e.altKey || i.kind === 'soju' ? .01 : .05, snap = v => +(Math.round(v / g) * g).toFixed(2), who = i.kind === 'person'; let x = o.x + vx * k, z = o.z + vz * k; if (!who) { x = clamp(x, -hub.G.w / 2 - .5, hub.G.w / 2 + .5); z = clamp(z, -hub.G.d / 2 - .5, hub.G.d / 2 + .5); }
    if (who && !inStage([x, z]) && groundAt(snap(x), snap(z)) === null) { Object.assign(drag, hold({ x: drag.x, y: i.y, z: drag.z }, e)); return; }
    const y = i.y, nx = snap(x), nz = snap(z); drag.x = x; drag.z = z; drag.mx = pt.x - drag.px; drag.my = pt.y - drag.py; if (nx !== i.x || nz !== i.z) { i.x = nx; i.z = nz; rebuild('drag'); } if (k < 1 || i.y !== y || !who) Object.assign(drag, hold({ x, y: i.y, z }, e)); });
  const up = e => { if (drag && e.pointerId === drag.id) { const m = drag.moved, l = drag.l, see = drag.fresh, from = drag.bar; drag = null; hub.hang = null; hub.ctl.enabled = true; if (m) { commit(); rebuild('items'); if (from !== undefined && l.bar !== from) toast(`${l.bar + 1}번 바튼으로 옮겼어요. 채널은 ${chName(l.ch)}이에요.`); } else if (!l && e.type === 'pointerup') { hub.pop = true; hub.renderPop(); } else if (see && e.type === 'pointerup') showLight(); } else if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { aim(e); if (hub.tab === 'light') { const id = tagAt(e); if (id) { pickLamp(id); showLight(); } else if (hub.selL && hub.sub === 'rig') { hub.selL = null; buildLights(); hub.renderPanel(); draw(true); if (hub.camName === 'lamp') unlamp(); } } else { const extra = onExtra(), id = !extra && pick() || null; hub.choose(id); hub.pop = extra || !!id; hub.renderPop(); } } down = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  hub.ctl = lookAround(el, p => { aim(p); const h = rc.intersectObjects([hub.itemsG, hub.stageG], true).find(h => seen(h.object)); return { dir: rc.ray.direction.clone(), far: h ? h.distance : 0 }; });
  el.addEventListener('webglcontextlost', e => e.preventDefault()); el.addEventListener('webglcontextrestored', () => rebuild());
  new ResizeObserver(size).observe(view);
}

export { gliding };
Object.assign(hub, { rebuild, draw });
