import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { KINDS, WEAR, MAXCAST, TALL, PLAN, BOOTH, SEATS, BARS, WINDOWS, WIN, SPEAKER, GEAR, GELS, SCENES } from './settings.js';

/* ---------- 상태 ----------
   좌표: 무대 바닥 한가운데(전체 깊이의 절반)가 (0,0,0), x는 객석에서 볼 때 오른쪽, z는 객석 쪽. 단위는 미터. */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = v => (Math.round(v * 100) / 100).toFixed(2) + 'm';
const uid = () => Math.random().toString(36).slice(2, 9);
// 기본 도형. 정육면체와 구는 한 가지 크기로, 원기둥은 지름과 높이로, 직육면체는 가로 세로 높이로 고친다
const SOLID = { cube: '한 변', ball: '지름', cylinder: '', cuboid: '' };
const mk = (kind, x, z, r = 0, o = {}) => { const k = KINDS[kind]; return { id: uid(), kind, name: k[0], x, z, y: 0, auto: true, r, w: k[1], h: k[2], d: k[3], color: k[4], img: '', ...(kind === 'person' ? { sex: 'm', pose: 'stand', pants: PANTS, team: '', hold: null } : {}), ...o }; };
const BAR_NAMES = ['1번 바튼 (무대 위)', '2번 바튼 (객석 위)', '3번 바튼 (소디머)', '스탠드 (바닥)'];
const CH = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6'], chName = c => c ? (c[0] === 'M' ? '메인 ' : '소디머 ') + c[1] + '번' : '채널 없음';
const GOBOS = { '': '없음', window: '창문', leaf: '나뭇잎', bars: '창살', star: '별' };
const SO_LIMIT = 3000, SO_MAX = 3300, MAXL = 24;
// 콘센트는 바튼마다 9개, 채널 번호가 세 개씩 되풀이된다(기본서 1쪽 그림). 3번 바튼과 스탠드는 소디머에 꽂는다
const outlet = (bar, x) => { const k = clamp(Math.round(x / .95) + 4, 0, 8) % 3; return bar === 0 ? 'M' + (4 + k) : bar === 1 ? 'M' + (1 + k) : 'S1'; };
const lt = (type, bar, x, tx, tz, o = {}) => ({ id: uid(), name: GEAR[type][0], type, bar, x, y: 1.8, z: 3, tx, ty: 0, tz, color: GELS[0][1], angle: GEAR[type][4], ch: outlet(bar, x), cl: 0, cr: 0, ct: 0, cb: 0, gobo: '', ...o });
// 첫 세팅: 기본서 1쪽 그림대로 2번 바튼에 퍼넬 9대를 1 2 3 1 2 3 1 2 3 순서로 달고, 1번은 왼쪽, 2번은 중앙, 3번은 오른쪽(객석에서 볼 때)을 비춘다. 뒤쪽은 1번 바튼의 4·5·6번 한 대씩
const SIDES = ['왼쪽', '중앙', '오른쪽'], basicRig = () => [
  ...Array.from({ length: 9 }, (_, k) => lt('fresnel', 1, +((k - 4) * .95).toFixed(2), (k % 3 - 1) * 2.7, .7, { ch: 'M' + (k % 3 + 1), angle: 24, name: SIDES[k % 3] + ' 퍼넬' })),
  ...[[-2.2, -.6], [0, -1.7], [2.2, -.6]].map(([c, z], k) => lt('fresnel', 0, c * 1.2, c, z, { ch: 'M' + (k + 4), angle: 30, name: `뒤 ${SIDES[k]} 퍼넬` })),
  lt('par', 2, -3.2, -1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 왼쪽' }), lt('par', 2, 3.2, 1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 오른쪽' }), lt('ellip', 2, 0, -.739, -.533, { ch: 'S2', name: '독백 엘립', angle: 10 })];
// 2026년 12월 22일까지 쓰던 첫 세팅. 손대지 않은 저장본을 새 세팅으로 바꾸고, 그때 만든 짧은 코드를 그대로 열기 위해 남겨 둔다
const olderRig = () => [ // 기본서 2쪽처럼 앞 구역 1·2·3은 양쪽 앞에서 두 대씩, 뒤 구역 4·5·6은 한 대씩
  ...[[-2.9, 'M1'], [0, 'M2'], [2.9, 'M3']].flatMap(([c, ch]) => [-1.05, 1.05].map(o => lt('fresnel', 1, c + o, c * .95, .9, { ch, angle: 27 }))),
  ...[[-2.2, -.6, 'M4'], [0, -1.7, 'M5'], [2.2, -.6, 'M6']].map(([c, z, ch]) => lt('fresnel', 0, c * 1.2, c, z, { ch, angle: 30 })),
  lt('par', 2, -3.2, -1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 왼쪽' }), lt('par', 2, 3.2, 1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 오른쪽' }), lt('ellip', 2, 0, -.739, -.533, { ch: 'S2', name: '독백 엘립', angle: 10 })];
const mkScene = (name, work, lv, fade = 2) => ({ id: uid(), name, work, fade, lv });
const basicScenes = () => SCENES.map(([name, work, lv, fade]) => mkScene(name, work, lv, fade));
const olderScenes = () => [mkScene('1장 낮', 14, { M1: 85, M2: 85, M3: 85, M4: 65, M5: 65, M6: 65 }), mkScene('독백', 2, { S2: 100 }), mkScene('암전', 0, {}, 1), mkScene('2장 밤', 3, { S1: 100, M5: 20 }, 3)];
const backFloor = () => slope(99) - S.stage.rise, sillY = () => backFloor() + BOOTH.sill;
const ENTRY = 1.1; // 왼쪽 가벽과 무대 사이 입구 폭: 사진으로 어림한 값
// 양옆 의자 구역(객석 사진의 의자 줄을 원근 계산으로 맞춘 값): 통로 쪽 앞자리 [x, z], 줄이 틀어진 각도, 의자 간격, 줄 간격, 줄마다 통로 쪽으로 물러나는 거리
const SIDE = { 1: [3.48, 4.99, 32.3, .55, 1, -.24], [-1]: [3.08, 4.85, 24.3, .57, .98, -.13] }, SIDE_ROWS = [7, 8, 9, 10, 11, 4];
let G; // 평면에서 계산한 무대 모양: 바깥선 pts, 전체 폭 w, 전체 깊이 d
function plan(s) {
  const a = s.ang * Math.PI / 360, sn = Math.sin(a), cs = Math.cos(a), B = [s.wall * sn, s.wall * cs], C = [B[0] - s.notch * cs, B[1] + s.notch * sn], D = [C[0] + s.wing * sn, C[1] + s.wing * cs];
  const R = (D[0] ** 2 + s.arc ** 2) / 2 / s.arc, d = D[1] + s.arc, cz = d - R, half = Math.atan2(D[0], D[1] - cz), arc = [];
  for (let i = 1; i < 32; i++) { const q = half * (1 - i / 16); arc.push([Math.sin(q) * R, cz + Math.cos(q) * R]); }
  const m = p => [-p[0], p[1]], pts = [[0, 0], B, C, D, ...arc, m(D), m(C), m(B)].map(p => [p[0], p[1] - d / 2]); // 위에서 볼 때 시계 방향
  let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  return { w: D[0] * 2, d, line: D[1], R, cz: cz - d / 2, half, pts, area: Math.abs(area) / 2, turn: Math.atan2(cs, sn), sn, cs, h: s.lamp, bar: BARS[1][0] - d / 2 };
}
// 옆 꺾인 곳(B-C-D)은 벽이 아니라 무대 바닥이 파인 빈자리이고, B-C에서 계단이 내려간다. 기둥은 그 바깥쪽 벽에 붙어 있다
const post = () => 1, sideOf = s => { const P = G.pts, L = P.length, at = i => P[s > 0 ? i : (L - i) % L], [A, B, C, D] = [0, 1, 2, 3].map(at), u = [s * G.sn, G.cs], v = [-s * G.cs, G.sn], go = (p, a, b = 0) => [p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b]; return { A, B, C, D, u, v, go }; };
const wallEdges = () => [1, -1].flatMap(s => { const q = sideOf(s); return [[q.A, q.B]]; });
const stairFront = s => { const q = sideOf(s); return [q.B, q.C, q.go(q.C, -.6), q.go(q.B, -.6)]; };
// 객석 뒷벽(사진으로 어림): 옆벽 끝 E, 앞으로 나온 벽 끝 P, 문이 있는 물러난 자리 Q~T, 비스듬히 V로 나와 조명실 벽
// 객석 바닥은 뒤로 갈수록 완만하게 높아지고, 의자 줄은 그 위에 낮은 단을 놓은 모양이다. slope는 무대 곡선의 중심에서 r만큼 떨어진 바닥의 높이
const slope = r => { const { gap, rows, step } = S.stage, k = Math.min(rows - 1, 4.8); return step * k * Math.min(1, Math.max(0, (r - G.R - gap + .5) / (k * .9 + .5))); }, floorAt = ([x, z]) => slope(Math.hypot(x, z - G.cz)), DECK = .07;
// s: 1은 객석에서 볼 때 오른쪽, -1은 왼쪽. 건물 벽은 양쪽이 거의 대칭이고, 왼쪽에는 그 안쪽에 가벽이 더 서 있다. E-S는 의자 뒤의 길고 평평한 벽
// 뒷벽은 사진 다섯 장의 원근을 함께 맞춰 잰 값이다: V 조명실 벽 끝, V-C 비스듬한 벽(작은 문), C-Q 큰 문이 있는 벽, (밖에서 보면 조명실 뒷벽까지 한 면으로 이어진다), Q-P 객석 쪽으로 튀어나온 벽, P-S 짧은 벽
// b는 V에서 C로 물러나는 방향, d는 C에서 Q로 가는 방향. deep을 늘리면 큰 문 벽(C-Q)만 더 뒤로 물러난다
const BACK = { half: 2.36, b: [.7, .714], d: [.714, -.7], len: 4.85, door: 3.06, short: .84, turn: [.63, -.776], far: 7.72 };
const hall = s => { const q = sideOf(s), E = q.go(q.B, post() + BACK.far), z = Math.max(E[1] + 9.3, G.d / 2 + S.stage.gap + S.stage.rows * .9 + .8), { deep } = S.stage, w = v => [v[0] * s, v[1]], b = w(BACK.b), d = w(BACK.d), go = (p, i, j) => [p[0] + b[0] * i + d[0] * j, p[1] + b[1] * i + d[1] * j], V = [BACK.half * s, z], C = go(V, deep, 0), Q = go(C, 0, BACK.len), P = go(V, .04, BACK.len), H = { E, V, C, Q, P, S: [P[0] + BACK.turn[0] * BACK.short * s, P[1] + BACK.turn[1] * BACK.short], M: go(C, 0, BACK.door), b, d, go, side: go(V, deep - .55, 0) }; return H; };
// 왼쪽 가벽의 바닥 선: 무대 옆 입구에서 시작해 옆벽을 따라가다 꺾여 긴 벽과 나란히 가고, 두 번 물러나 뒤쪽 짧은 벽에 닿는다. [시작, 끝, 위쪽 높이 차이]
const screens = () => { const { ph, pw } = S.stage; if (ph <= .2) return []; const q = sideOf(-1), { E, S: K, P } = hall(-1), A = q.go(q.D, ENTRY), l = Math.hypot(E[0] - K[0], E[1] - K[1]), w = [(E[0] - K[0]) / l, (E[1] - K[1]) / l], at = (a, b) => [K[0] + w[0] * a - w[1] * b, K[1] + w[1] * a + w[0] * b], o = at(0, pw), det = q.u[0] * w[1] - q.u[1] * w[0], t = ((o[0] - A[0]) * w[1] - (o[1] - A[1]) * w[0]) / det;
  const pts = [A, q.go(A, Math.max(.5, t)), at(2.15, pw), at(2, pw * .55), at(.1, pw * .4), [K[0] + (P[0] - K[0]) * .25, K[1] + (P[1] - K[1]) * .25]], up = [0, .15, .15, .31, .31]; return up.map((y, i) => [pts[i], pts[i + 1], y]); };
const within = ([x, z], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const hallLine = (s, seats) => { const q = sideOf(s), H = hall(s), sc = s < 0 && seats ? screens() : []; return [...(sc.length ? [q.D, sc[0][0], ...sc.map(k => k[1])] : [q.go(q.B, post()), H.E, H.S]), H.P, H.Q, H.C, H.V]; };
const inStage = p => { let c = false; const P = G.pts; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const edgeD = p => Math.min(...G.pts.map((a, i) => segD(p, a, G.pts[(i + 1) % G.pts.length])[0]));
const fits = P => P.every(p => inStage(p) || edgeD(p) < .015) && ![2, G.pts.length - 2].some(i => inside(G.pts[i], P) && P.every((a, k) => segD(G.pts[i], a, P[(k + 1) % 4])[0] > .015));
// 처음 상태: 빈 무대와 기본 조명
function first() { const scenes = basicScenes(); return { v: 3, stage: { ...PLAN }, items: [], rig: basicRig(), scenes, scene: scenes[0].id }; }
const n = (v, a, b, f) => Number.isFinite(+v) && v !== '' && v !== null ? clamp(+v, a, b) : f;
const col = (v, f) => /^#[0-9a-f]{6}$/i.test(v) ? v : f, str = (v, f) => typeof v === 'string' && v.trim() ? v.slice(0, 40) : f;
// 배우 동작: 동작마다의 관절 각도는 people.js에 들어 있다
const POSES = { stand: '서기', crane: '학포즈', sit: '의자에 앉기', floor: '바닥에 앉기', arms: '팔 벌리기', point: '가리키기', hold: '손잡기' };
const PANTS = WEAR[0][2];
// 예전 기본 조명을 손대지 않은 채 저장해 둔 것은 지금의 기본 조명으로 바꾼다
const bare = l => JSON.stringify(l.map(({ id, ...q }) => q));
const fresh = o => { if (o) { if (bare(o.rig) === bare(olderRig())) { const same = bare(o.scenes) === bare(olderScenes()), k = o.scenes.findIndex(c => c.id === o.scene); o.rig = basicRig(); if (same) { o.scenes = basicScenes(); o.scene = o.scenes[Math.max(0, k)].id; } } } return o; };
function clean(o) { // 저장본이나 붙여넣은 코드는 여기서 걸러서 받는다
  const b = first(); if (!o || typeof o !== 'object' || !o.stage || !Array.isArray(o.items)) return null;
  const s = o.stage, key = v => typeof v === 'string' && /^[a-z0-9]{1,12}$/.test(v) ? v : '';
  const q = (k, a, b) => n(s[k], a, b, PLAN[k]);
  const stage = { wall: q('wall', 1, 20), ang: q('ang', 60, 170), notch: q('notch', 0, 3), wing: q('wing', .1, 5), arc: q('arc', .05, 4), h: q('h', .5, 12), rise: q('rise', 0, 2), lamp: q('lamp', 2, 12), gap: q('gap', .5, 10), rows: Math.round(q('rows', 1, 20)), step: q('step', 0, .6), exit: s.exit > 5 ? PLAN.exit : q('exit', 0, 5), deep: q('deep', 1.4, 5), fun: true, ph: q('ph', 0, 6), pw: q('pw', .6, 3), treads: Math.round(q('treads', 0, 8)), pass: q('pass', .3, 2), seat: '', back: col(s.back, PLAN.back), cloth: !!s.cloth, front: !!s.front, dark: !!s.dark, backImg: '', floor: col(s.floor, PLAN.floor), paint: col(s.paint, PLAN.paint) };
  const items = o.items.filter(i => i && Object.hasOwn(KINDS, i.kind)).slice(0, MAXITEMS).map(i => { const k = KINDS[i.kind]; const one = SOLID[i.kind] ? n(i.w, .05, 12, k[1]) : 0; return { id: uid(), kind: i.kind, name: str(i.name, k[0]), x: n(i.x, -20, 20, 0), z: n(i.z, -20, 20, 0), y: n(i.y, 0, 12, 0), auto: i.auto !== false, r: n(i.r, -360, 360, 0), w: n(i.w, .05, 20, k[1]), h: n(i.h, .05, 12, k[2]), d: n(i.d, .05, 20, k[3]), color: col(i.color, k[4]), img: key(i.img), ...(one ? { w: one, h: one, d: one } : i.kind === 'cylinder' ? { d: n(i.w, .05, 20, k[1]) } : {}), ...(i.kind === 'person' ? { auto: true, sex: i.sex === 'f' ? 'f' : 'm', pose: i.pose === 'kneel' ? 'floor' : Object.hasOwn(POSES, i.pose) ? i.pose : 'stand', pants: col(i.pants, PANTS), team: Object.hasOwn(FORMS, i.team) ? i.team : '', hold: Array.isArray(i.hold) && i.hold.length === 3 ? [n(i.hold[0], 0, 66, 0), n(i.hold[1], .7, 1.1, .88), n(i.hold[2], .7, 1.1, .88)] : null } : {}) }; });
  const raw = (Array.isArray(o.scenes) ? o.scenes : []).filter(c => c && typeof c === 'object').slice(0, 30), level = (l, k) => n(l?.[k], 0, 100, 0); let rig, scenes;
  if (Array.isArray(o.rig)) {
    rig = o.rig.filter(l => l && Object.hasOwn(GEAR, l.type)).slice(0, MAXL).map(l => { const g = GEAR[l.type]; return { id: uid(), name: str(l.name, g[0]), type: l.type, bar: Math.round(n(l.bar, 0, 3, 1)), x: n(l.x, -15, 15, 0), y: n(l.y, .1, 12, 1.8), z: n(l.z, -15, 20, 3), tx: n(l.tx, -15, 15, 0), ty: n(l.ty, 0, 5, 0), tz: n(l.tz, -15, 15, 0), color: col(l.color, GELS[0][1]), angle: n(l.angle, g[2], g[3], g[4]), ch: CH.includes(l.ch) ? l.ch : '', cl: n(l.cl, 0, 90, 0), cr: n(l.cr, 0, 90, 0), ct: n(l.ct, 0, 90, 0), cb: n(l.cb, 0, 90, 0), gobo: Object.hasOwn(GOBOS, l.gobo) ? l.gobo : '' }; });
    scenes = raw.map(c => ({ id: uid(), was: c.id, name: str(c.name, '장면'), work: n(c.work, 0, 100, 15), fade: n(c.fade, 0, 20, 2), lv: Object.fromEntries(CH.filter(k => level(c.lv, k)).map(k => [k, level(c.lv, k)])) }));
  } else { // 첫 버전은 장면마다 조명이 따로 있었다: 같은 조명은 한 대로 합쳐 가까운 바튼에 달고, 켜짐과 밝기는 채널로 옮긴다
    rig = []; const seen = new Map(), G0 = plan(stage);
    scenes = raw.map(c => { const lv = {}; (Array.isArray(c.lights) ? c.lights : []).filter(Boolean).slice(0, 8).forEach(l => { const k = [l.x, l.y, l.z, l.tx, l.tz, l.color, l.angle].join(); if (!seen.has(k)) { if (rig.length >= CH.length) return; const z = n(l.z, -15, 20, 3), y = n(l.y, .1, 12, 3), bar = y > 2.5 ? BARS.findIndex(b => Math.abs(b[0] - G0.d / 2 - z) < .8) : -1, ch = CH[rig.length]; seen.set(k, ch); rig.push(lt('big', bar < 0 ? 3 : bar, n(l.x, -15, 15, 0), n(l.tx, -15, 15, 0), n(l.tz, -15, 15, 0), { name: str(l.name, '조명'), y, z, color: col(l.color, '#ffffff'), angle: n(l.angle, 10, 42, 30), ch })); } if (l.on !== false) lv[seen.get(k)] = n(l.power, 0, 100, 60); }); return { id: uid(), was: c.id, name: str(c.name, '장면'), work: n(c.work, 0, 100, 15), fade: 2, lv }; });
  }
  // 비추는 곳은 언제나 바닥이다. 예전에 공중을 겨눈 조명은 같은 방향 그대로 바닥까지 늘린다
  { const D = plan(stage).d / 2; rig.forEach(l => { if (!l.ty) return; const [x, y, z] = l.bar < 3 ? [l.x, stage.lamp, BARS[l.bar][0] - D] : [l.x, l.y, l.z], drop = y - l.ty; if (drop > .05) { const len = Math.hypot(l.tx - x, l.tz - z), k = Math.min(y / drop, len > .01 ? 14 / len : 1e3); l.tx = clamp(+(x + (l.tx - x) * k).toFixed(3), -15, 15); l.tz = clamp(+(z + (l.tz - z) * k).toFixed(3), -15, 15); } l.ty = 0; }); }
  if (!scenes.length) scenes = b.scenes;
  const cur = scenes.find(c => c.was === o.scene) || scenes[0]; scenes.forEach(c => delete c.was);
  return { v: 3, stage, items, rig, scenes, scene: cur.id };
}
// 남는 공간, 지나갈 수 있는 바닥, 좁거나 겹친 곳 표시. true로 바꾸면 모두 다시 보인다
const SHOW_SPACE = false;
let S, sel = null, selL = null, tab = 'place', imgs = {}, showFloor = true, showGuides = true, gagOn = true, quality = 'auto';
const MAXITEMS = 120, KEY = 'hakmaeul-sogeukjang', store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const cue = () => S.scenes.find(c => c.id === S.scene) || S.scenes[0], item = () => S.items.find(i => i.id === sel), light = () => S.rig.find(l => l.id === selL);
let sub = 'rig', shown = null, fading = 0; // shown: 지금 화면에 켜져 있는 밝기(장면이 바뀌는 동안에는 두 장면의 사이 값)
const spotAt = l => l.bar < 3 ? [l.x, S.stage.lamp, BARS[l.bar][0] - G.d / 2] : [l.x, l.y, l.z];
const watt = l => GEAR[l.type][1], onCh = c => S.rig.filter(l => l.ch === c), chWatt = c => onCh(c).reduce((a, l) => a + watt(l), 0);
const load = (c, k) => CH.filter(q => q[0] === k && c.lv[q] > 0).reduce((a, q) => a + chWatt(q), 0);

/* 되돌리기 */
let past = [], future = [], last = '', saved = true;
function commit() { const now = JSON.stringify(S); if (now === last) return; past.push(last); if (past.length > 60) past.shift(); future = []; last = now; saved = store.set(KEY, S); hist(); }
function travel(a, b) { if (!a.length) return; b.push(last); last = a.pop(); S = JSON.parse(last); saved = store.set(KEY, S); if (!item()) sel = null; if (!light()) selL = null; hist(); rebuild(); draw(); }
function hist() { $('undo').disabled = !past.length; $('redo').disabled = !future.length; }
let tt; const toast = m => { $('toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('toast').textContent = '', 3500); };

/* ---------- 간격 계산 ---------- */
const box2 = (cx, cz, w, d, r) => { const a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * w / 2, z = j * d / 2; return [cx + x * c + z * s, cz - x * s + z * c]; }); };
const poly = i => box2(i.x, i.z, i.w, i.d, i.r);
const inside = (p, P) => { let sgn = 0; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); if (Math.abs(c) < 1e-9) continue; if (sgn && Math.sign(c) !== sgn) return false; sgn = Math.sign(c); } return true; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), q = [a[0] + dx * t, a[1] + dz * t]; return [Math.hypot(p[0] - q[0], p[1] - q[1]), q]; };
function overlap(A, B) { // 분리축 검사
  for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], l = Math.hypot(nx, nz), pr = Q => Q.map(p => (p[0] * nx + p[1] * nz) / l), a = pr(A), b = pr(B); if (Math.max(...a) <= Math.min(...b) + .005 || Math.max(...b) <= Math.min(...a) + .005) return false; }
  return true;
}
function nearest(A, B) { if (overlap(A, B)) return { d: -1 }; let m = { d: 1e9 }; for (const [P, Q, f] of [[A, B, 0], [B, A, 1]]) for (const p of P) for (let i = 0; i < 4; i++) { const [d, q] = segD(p, Q[i], Q[(i + 1) % 4]); if (d < m.d) m = f ? { d, a: q, b: p } : { d, a: p, b: q }; } return m; }
const sameHeight = (a, b) => a.y < b.y + b.h - .02 && b.y < a.y + a.h - .02;
function ray(p, dir, Q, exit) { let m = 1e9; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ex = b[0] - a[0], ez = b[1] - a[1], det = dir[0] * ez - dir[1] * ex; if (Math.abs(det) < 1e-9 || exit && det < 0) continue; const ax = a[0] - p[0], az = a[1] - p[1], t = (ax * ez - az * ex) / det, u = (ax * dir[1] - az * dir[0]) / det; if (t >= -1e-6 && u >= -1e-6 && u <= 1 + 1e-6) m = Math.min(m, Math.max(0, t)); } return m; }
const DIRS = [['왼쪽', -1, 0], ['오른쪽', 1, 0], ['뒤쪽', 0, -1], ['앞쪽(객석)', 0, 1]];
function sides(it) { // 네 방향으로 곧장 갔을 때 처음 만나는 것까지의 거리
  const P = poly(it), out = !fits(P), sharp = [G.pts[2], G.pts[G.pts.length - 2]];
  return DIRS.map(([name, dx, dz]) => {
    if (out) return { name, d: -1, to: '무대 끝' };
    const far = Math.max(...P.map(p => p[0] * dx + p[1] * dz)), flat = P.filter(p => p[0] * dx + p[1] * dz > far - .01), mid = [0, 1].map(k => flat.reduce((t, q) => t + q[k], 0) / flat.length);
    let r = { name, d: 1e9 };
    for (const p of [mid, ...P]) { const d = ray(p, [dx, dz], G.pts, true); if (d < r.d - 1e-4) { const e = [p[0] + dx * d, p[1] + dz * d]; r = { name, d, a: p, to: wallEdges().some(q => segD(e, ...q)[0] < .01) ? '극장 벽' : [1, -1].some(s => { const q = sideOf(s); return Math.min(segD(e, q.B, q.C)[0], segD(e, q.C, q.D)[0]) < .01; }) ? '계단 쪽 끝' : '무대 앞 끝' }; } }
    for (const q of sharp) { const d = ray(q, [-dx, -dz], P); if (d < r.d - 1e-4) r = { name, d, a: [q[0] - dx * d, q[1] - dz * d], to: '계단 쪽 끝' }; }
    for (const o of S.items) { if (o === it || !sameHeight(it, o)) continue; const Q = poly(o); if (overlap(P, Q)) continue;
      const tries = [mid, ...P].map(p => ({ a: p, d: ray(p, [dx, dz], Q) })).concat(Q.map(q => { const d = ray(q, [-dx, -dz], P); return { a: [q[0] - dx * d, q[1] - dz * d], d }; }));
      for (const c of tries) if (c.d < r.d - 1e-4) r = { name, d: c.d, a: c.a, to: o.name }; }
    r.b = [r.a[0] + dx * r.d, r.a[1] + dz * r.d]; return r; });
}
function problems() {
  const out = [], P = S.items.map(poly);
  S.items.forEach((a, i) => {
    if (!fits(P[i])) out.push([`${a.name}: 무대 밖으로 나감`, '확인', a.id]);
    if (a.kind !== 'person' && a.y < 2 && [1, -1].some(s => overlap(P[i], stairFront(s)))) out.push([`${a.name}: 계단 앞을 막음`, '확인', a.id]);
    if (a.y + a.h > S.stage.h + .005) out.push([`${a.name}: 천장보다 높음`, fmt(a.y + a.h), a.id]);
    for (let j = i + 1; j < S.items.length; j++) { const b = S.items[j]; if (!sameHeight(a, b) || a.kind === 'person' || b.kind === 'person') continue; const m = nearest(P[i], P[j]);
      if (m.d < 0) out.push([`${a.name} ↔ ${b.name}`, '겹침', a.id]); else if ([a, b].some(o => o.kind === 'chair') && [a, b].some(o => o.kind === 'table')) continue; else if (m.d >= .03 && m.d < S.stage.pass) out.push([`${a.name} ↔ ${b.name}`, fmt(m.d), a.id]); } });
  return out;
}
function solids(i) { if (i.kind === 'person' || i.y > 1.9) return []; if (i.kind !== 'doorwall' || i.w < 1.2) return [poly(i)]; const sw = (i.w - .9) / 2, off = (i.w - sw) / 2, a = i.r * Math.PI / 180; return [-1, 1].map(s => box2(i.x + s * off * Math.cos(a), i.z - s * off * Math.sin(a), sw, i.d, i.r)); }
const fc = document.createElement('canvas'); let free = 0, narrow = 0;
function floorMap() { // 바닥을 10cm 칸으로 나눠, 지나갈 폭의 원이 들어가는 곳을 찾는다
  const c = Math.max(.1, Math.sqrt(G.w * G.d / 20000)), nx = Math.round(G.w / c), nz = Math.round(G.d / c), sx = G.w / nx, sz = G.d / nz, r = S.stage.pass / 2, R = S.items.flatMap(solids), WE = wallEdges(), st = new Uint8Array(nx * nz), cov = new Uint8Array(nx * nz);
  const bb = R.map(Q => [Math.min(...Q.map(p => p[0])) - r, Math.max(...Q.map(p => p[0])) + r, Math.min(...Q.map(p => p[1])) - r, Math.max(...Q.map(p => p[1])) + r]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = [(i + .5) * sx - G.w / 2, (j + .5) * sz - G.d / 2]; if (!inStage(p)) continue; let v = Math.min(...WE.map(q => segD(p, ...q)[0])) >= r - c * .5 ? 2 : 1; for (let k = 0; k < R.length && v; k++) { const b = bb[k]; if (p[0] < b[0] || p[0] > b[1] || p[1] < b[2] || p[1] > b[3]) continue; if (inside(p, R[k])) v = 0; else if (v === 2) for (let e = 0; e < 4; e++) if (segD(p, R[k][e], R[k][(e + 1) % 4])[0] < r - c * .25) { v = 1; break; } } st[j * nx + i] = v; }
  const q = Math.ceil(r / c) + 1, off = []; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) if (Math.hypot(a, b) * c <= r + c * 1.2) off.push([a, b]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (st[j * nx + i] === 2) for (const [a, b] of off) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < nx && z < nz) cov[z * nx + x] = 1; }
  fc.width = nx; fc.height = nz; const g = fc.getContext('2d'), im = g.createImageData(nx, nz); free = narrow = 0;
  for (let k = 0; k < nx * nz; k++) if (st[k]) { free++; const o = k * 4; if (cov[k]) im.data.set([40, 200, 175, 26], o); else { narrow++; im.data.set([255, 70, 50, 170], o); } }
  g.putImageData(im, 0, 0); free *= sx * sz; narrow *= sx * sz;
}

/* ---------- 3D ---------- */
const view = $('view'), phone = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
let renderer, cam, ctl, world, itemsG, stageG, lightsG, guideG, hemi, floorMesh, slow = 0, lite = false, camName = 'free';
const tl = new THREE.TextureLoader(), ubox = new THREE.BoxGeometry(1, 1, 1), mats = new Map(), texs = new Map();
const mat = c => { if (!mats.has(c)) { if (mats.size > 300) mats.clear(); mats.set(c, phone ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: .78 })); } return mats.get(c); };
const tex = id => { if (!imgs[id]) return null; if (!texs.has(id)) { const t = tl.load(imgs[id], () => draw()); t.colorSpace = THREE.SRGBColorSpace; texs.set(id, t); } return texs.get(id); };
const cube = (g, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(ubox, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const shape = (g, geo, x, y, z, c, s) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); if (s) m.scale.set(...s); m.castShadow = m.receiveShadow = true; g.add(m); };
const sball = new THREE.SphereGeometry(.5, 48, 32), scyl = new THREE.CylinderGeometry(.5, .5, 1, 48), uball = new THREE.SphereGeometry(.5, 16, 12), ucyl = new THREE.CylinderGeometry(.5, .5, 1, 14), ucone = new THREE.ConeGeometry(.5, 1, 10);
const shade = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
const urnd = new RoundedBoxGeometry(1, 1, 1, 3, .12), ucap = new THREE.CapsuleGeometry(.5, 1, 5, 12), useat = new RoundedBoxGeometry(1, 1, 1, 1, .1), KEEP = new Set([ubox, uball, ucyl, ucone, urnd, ucap, useat]);
const wood = c => { const k = 'wood' + c; if (!mats.has(k)) { const t = grain(c); mats.set(k, phone ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); } return mats.get(k); };
function grain(c) { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 3) { g.strokeStyle = `rgba(${y % 2 ? '30,12,0' : '255,235,200'},${.05 + (y * 37 % 11) / 90})`; g.beginPath(); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x / 22 + y / 17) * 2.5); g.stroke(); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; }
const part = (g, geo, m, w, h, d, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const leaf = new THREE.IcosahedronGeometry(.6, 1); KEEP.add(leaf);
function wipe(g) { g.traverse(o => { if (o !== g && o.geometry && !KEEP.has(o.geometry)) o.geometry.dispose(); if (o.userData.own) { [o.material].flat().forEach(m => { m.map?.dispose(); m.dispose(); }); } if (o.isLight) o.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); g.clear(); }
// 배우: 관절이 있는 사람 모델을 처음 필요할 때 한 번 내려받는다. 동작마다 모양을 한 번만 계산해 두고 여러 배우가 함께 쓴다
let folk = null, folkAsk = null; const shapes = new Map();
const callFolk = () => folkAsk ||= import('./people.js').then(({ meta, data }) => { const b = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer; folk = { meta, get: (T, [o, n]) => new T(b, o, n) }; if (S) { rebuild(); draw(true); } }).catch(e => { console.error(e); toast('배우 모델을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'); });
// 손잡기는 미리 구해 둔 각도와 높이 사이를 섞어서, 옆 사람 손에 정확히 닿는 팔을 만든다. hold: [옆 사람이 앞쪽으로 벌어진 각도, 왼손 높이, 오른손 높이]
function holdPose(me, [th, hl, hr]) { const { meta, get } = folk, { th: T, h: H } = meta.hold, all = get(Float32Array, me.hold), B = meta.bones * 12, i = clamp(Math.floor(th / T[1]), 0, T.length - 2), u = (th - T[i]) / T[1], out = new Float32Array(B), up = h => (h - H[0]) / (H[1] - H[0]);
  for (let b = 0; b < meta.bones; b++) { const v = up(meta.side[b] === 'R' ? hr : hl); for (let k = b * 12; k < b * 12 + 12; k++) { const at = (a, c) => all[(a * 2 + c) * B + k]; out[k] = (1 - u) * ((1 - v) * at(i, 0) + v * at(i, 1)) + u * ((1 - v) * at(i + 1, 0) + v * at(i + 1, 1)); } } return out; }
const crowded = () => S.items.reduce((a, i) => a + (i.kind === 'person'), 0) > (phone ? 4 : 8); // 사람이 많으면 가벼운 모델을 쓴다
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
function gagMan() { if (!folk) { callFolk(); return null; } if (!shapes.has('gag')) { const { meta: { gag: q }, get } = folk, g = new THREE.BufferGeometry(), c = get(Uint8Array, q.c), f = new Float32Array(c.length), t = new THREE.Color(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(get(Int16Array, q.p), v => v / q.q), 3)); g.setIndex(new THREE.BufferAttribute(get(Uint16Array, q.f), 1));
  for (let i = 0; i < c.length; i += 3) { t.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace); t.toArray(f, i); } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.computeVertexNormals(); KEEP.add(g); shapes.set('gag', g); } const o = new THREE.Mesh(shapes.get('gag'), gagMat); o.receiveShadow = true; return o; }
const gagMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mats.set('gag', gagMat);
function actor(sex, pose, shirt, pants, skin, lod = 'hi', hold) { if (!folk) { callFolk(); return null; } const g = new THREE.Group(), M = [shirt, pants, skin]; posed(sex === 'f' ? 'f' : 'm', pose || 'stand', lod, hold).forEach((geo, k) => { const o = new THREE.Mesh(geo, M[k]); o.castShadow = o.receiveShadow = true; g.add(o); }); return g; }
function model(i) {
  let g = new THREE.Group(); const { w, h, d, color: c } = i, dk = shade(c, .7), t = Math.min(.06, w / 5, d / 5);
  const legs = (lh, x = w / 2 - t, z = d / 2 - t, m = wood(dk)) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => part(g, ucyl, m, t, lh, t, a * x, lh / 2, b * z, b * -.05, a * .05));
  if (i.kind === 'doorwall' && w >= 1.2 && h > 2.05) { const s = (w - .9) / 2; cube(g, s, h, d, -(w - s) / 2, h / 2, 0, c); cube(g, s, h, d, (w - s) / 2, h / 2, 0, c); cube(g, .9, h - 2, d, 0, (h + 2) / 2, 0, c); const a = new THREE.Group(); part(a, ubox, wood('#7b4a2d'), .86, 1.98, .04, .43, .99, 0); [.52, 1.42].forEach(y => [-.025, .025].forEach(z => part(a, urnd, wood('#8c5836'), .6, .72, .02, .43, y, z))); shape(a, uball, .78, 1, .04, '#e8c25a', [.06, .06, .06]); a.position.set(-.44, 0, 0); a.rotation.y = .9; g.add(a); [-1, 1].forEach(s => cube(g, .08, 2.04, d + .05, s * .47, 1.02, 0, '#efe6d6')); cube(g, 1.02, .08, d + .05, 0, 2.04, 0, '#efe6d6'); [-1, 1].forEach(q => cube(g, s - .04, .1, d + .03, q * ((w - s) / 2 + .02), .05, 0, '#efe6d6')); }
  else if (i.kind === 'windowwall' && w >= 1.2 && h >= 1.8) { const ww = Math.min(1.2, w - .4), s = (w - ww) / 2, y0 = h * .38, y1 = h * .82; cube(g, s, h, d, -(w - s) / 2, h / 2, 0, c); cube(g, s, h, d, (w - s) / 2, h / 2, 0, c); cube(g, ww, y0, d, 0, y0 / 2, 0, c); cube(g, ww, h - y1, d, 0, (h + y1) / 2, 0, c); cube(g, .05, y1 - y0, d * .6, 0, (y0 + y1) / 2, 0, '#f4efe6'); cube(g, ww, .05, d * .6, 0, (y0 + y1) / 2, 0, '#f4efe6'); }
  else if (i.kind === 'table') { part(g, urnd, wood(c), w, .05, d, 0, h - .025, 0); cube(g, w - t * 4, .07, .02, 0, h - .085, d / 2 - t, dk); cube(g, w - t * 4, .07, .02, 0, h - .085, t - d / 2, dk); legs(h - .05); }
  else if (i.kind === 'stool') { const m = '#2a2a2d', sw = w * .8, sd = d * .8, lh = h - .02; part(g, ucyl, c, sw, .022, sd, 0, h - .011, 0); part(g, ucyl, m, sw * .72, .014, sd * .72, 0, h - .028, 0);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const k = Math.SQRT1_2, p = new THREE.Vector3(a * k * sw * .36, lh, b * k * sd * .36), q = new THREE.Vector3(a * k * w * .48, .01, b * k * d * .48), o = part(g, ucyl, m, .016, p.distanceTo(q), .016, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.sub(q).normalize()); part(g, ucyl, c, .024, .02, .024, q.x, .01, q.z); }); }
  else if (i.kind === 'bench') { [-1, 0, 1].forEach(k => part(g, ubox, wood(c), w, .035, d / 3 - .012, 0, h - .018, k * d / 3)); legs(h - .035); }
  else if (i.kind === 'chair') { const s = h * .5, m = wood(c); part(g, urnd, m, w, .04, d, 0, s, 0); legs(s, w / 2 - .04, d / 2 - .04); [-1, 1].forEach(q => part(g, ucyl, m, .035, h - s, .035, q * (w / 2 - .03), (h + s) / 2, -d / 2 + .02, -.06)); [.3, .6, .9].forEach(q => part(g, urnd, m, w - .06, .06, .02, 0, s + (h - s) * q, -d / 2 + .02 - q * .012, -.06)); }
  else if (i.kind === 'sofa') { const a = .18, sw = (w - a * 2) / Math.max(1, Math.round((w - a * 2) / .7)), k = Math.round((w - a * 2) / sw); part(g, urnd, dk, w - .04, h * .28, d - .04, 0, h * .24, 0); part(g, urnd, c, w - a, h * .72, d * .26, 0, h * .63, -d * .37, -.05); [-1, 1].forEach(s => part(g, urnd, c, a, h * .62, d, s * (w / 2 - a / 2), h * .42, 0)); for (let q = 0; q < k; q++) { const x = (q - (k - 1) / 2) * sw; part(g, urnd, shade(c, 1.12), sw - .015, h * .2, d * .7, x, h * .47, d * .13); part(g, urnd, shade(c, 1.12), sw - .03, h * .42, d * .17, x, h * .74, -d * .2, -.18); } [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => part(g, ucyl, wood('#4a2f20'), .05, h * .12, .05, p * (w / 2 - .1), h * .06, q * (d / 2 - .1))); }
  else if (i.kind === 'bed') { const m = wood('#7b5236'); part(g, urnd, m, w, h * .22, d, 0, h * .24, 0); part(g, urnd, '#f3efe8', w * .95, h * .24, d * .95, 0, h * .43, 0); part(g, urnd, c, w * .99, h * .2, d * .66, 0, h * .48, d * .16); part(g, urnd, m, w, h, .07, 0, h / 2, -d / 2 + .035); part(g, urnd, m, w, h * .5, .06, 0, h * .25, d / 2 - .03); const k = w > 1.3 ? 2 : 1; for (let q = 0; q < k; q++) part(g, urnd, '#ffffff', w * .8 / k, .14, .38, (q - (k - 1) / 2) * w * .44, h * .6, -d * .36, .15); }
  else if (i.kind === 'shelf') { const m = wood(c), k = Math.max(2, Math.round(h / .36)), books = ['#8c2f39', '#2f5d62', '#c79a3b', '#e6dcc8', '#4a4e69', '#6b8f71']; [-1, 1].forEach(s => part(g, ubox, m, .03, h, d, s * (w / 2 - .015), h / 2, 0)); part(g, ubox, wood(dk), w - .04, h, .015, 0, h / 2, -d / 2 + .01); for (let q = 0; q <= k; q++) part(g, ubox, m, w - .06, .025, d - .01, 0, .013 + (h - .026) * q / k, 0); const cell = h / k; for (let q = 0; q < k; q++) for (let x = -w / 2 + .06, b = q * 3; x < w / 2 - .1 - (q % 3) * w * .2; b++) { const bw = .025 + (b * 7 % 5) * .008, bh = cell * (.6 + (b * 5 % 4) * .06); part(g, ubox, books[b % 6], bw, bh, d * .65, x + bw / 2, cell * q + .026 + bh / 2, 0); x += bw + .003; } }
  else if (i.kind === 'lamp') { part(g, ucyl, '#2d2a28', w * .65, .03, d * .65, 0, .015, 0); part(g, ucyl, '#2d2a28', .025, h - .1, .025, 0, h / 2, 0); const o = new THREE.Mesh(new THREE.CylinderGeometry(w * .3, w * .5, h * .19, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); o.position.y = h * .9; o.userData.own = true; g.add(o); }
  else if (i.kind === 'stairs') { const k = Math.max(2, Math.round(h / .2)); for (let q = 0; q < k; q++) { const top = h * (q + 1) / k, z = d / 2 - d / k * (q + .5); cube(g, w - .04, top - .03, d / k, 0, (top - .03) / 2, z, c); part(g, ubox, wood(shade(c, 1.25)), w, .03, d / k + .015, 0, top - .015, z + .0075); } }
  else if (SOLID[i.kind]) part(g, i.kind === 'ball' ? sball : i.kind === 'cylinder' ? scyl : ubox, c, w, h, d, 0, h / 2, 0);
  else if (i.kind === 'platform') { cube(g, w - .03, h - .03, d - .03, 0, (h - .03) / 2, 0, dk); part(g, ubox, wood(c), w, .03, d, 0, h - .015, 0); }
  else if (i.kind === 'tree') { const b = wood('#6e4b30'); part(g, new THREE.CylinderGeometry(.35, .6, 1, 10), b, w * .12, h * .5, w * .12, 0, h * .25, 0); [[.7, .5], [-.8, .45], [.2, .55]].forEach(([a, y], k) => part(g, ucyl, b, w * .04, h * .28, w * .04, -a * w * .12, h * y, (k - 1) * d * .1, (k - 1) * .5, a)); for (let k = 0; k < 13; k++) { const a = k * 2.4, y = k / 12, q = Math.sin(Math.PI * (.2 + y * .75)) * .3; part(g, leaf, k % 3 ? c : shade(c, 1.2), w * .42, h * .2, d * .42, Math.cos(a) * w * q, h * (.45 + y * .44), Math.sin(a) * d * q, a, k); } }
  else if (i.kind === 'person') { const o = actor(i.sex, i.pose, clothOf(c), clothOf(i.pants || PANTS), skinMat(), crowded() ? 'lo' : 'hi', i.hold); if (o) { o.scale.set(w / .5, h / 1.7, d / .3); g.add(o); } else part(g, ucap, c, .36 * w / .5, h / 2, .24 * d / .3, 0, h / 2, 0); }
  else if (i.kind === 'box') { const m = wood(c), e = Math.min(.05, w / 6, h / 6, d / 6); part(g, ubox, m, w - e / 2, h - e / 2, d - e / 2, 0, h / 2, 0); [-1, 1].forEach(a => { [-1, 1].forEach(b => { part(g, ubox, wood(dk), e, h, e, a * (w - e) / 2, h / 2, b * (d - e) / 2); part(g, ubox, wood(dk), w, e, e, 0, h / 2 + a * (h - e) / 2, b * (d - e) / 2); part(g, ubox, wood(dk), e, e, d, b * (w - e) / 2, h / 2 + a * (h - e) / 2, 0); }); }); }
  else { cube(g, w, h, d, 0, h / 2, 0, c); if (h > 1 && !i.img) cube(g, w, .1, d + .03, 0, .05, 0, '#efe6d6'); }
  if (i.kind === 'wall' && tex(i.img)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex(i.img) })); m.position.set(0, h / 2, d / 2 + .006); m.receiveShadow = true; g.add(m); }
  g.position.set(i.x, i.y, i.z); g.rotation.y = i.r * Math.PI / 180; g.userData.id = i.id; return g;
}
function planks(c) { const k = document.createElement('canvas'); k.width = 256; k.height = 256; const g = k.getContext('2d'), b = new THREE.Color(c); for (let i = 0; i < 8; i++) { g.fillStyle = '#' + b.clone().multiplyScalar(.9 + ((i * 7) % 5) * .05).getHexString(); g.fillRect(0, i * 32, 256, 32); g.fillStyle = '#00000050'; g.fillRect(0, i * 32, 256, 1.5); g.fillRect((i * 97) % 256, i * 32, 1.5, 32); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
let walls = [], roof, rig;
function slats() { // 사진 속 가로 줄무늬 원목 벽: 1m에 16줄
  const k = document.createElement('canvas'); k.width = 256; k.height = 512; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(120,80,30,${(i * 5 % 4) * .03})`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(70,40,10,.5)'; g.fillRect(0, i * 32, 256, 5); }
  const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let slatTex; const slat = c => { const k = 'slat' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ map: slatTex ||= slats(), color: c, side: THREE.DoubleSide })); return mats.get(k); };
// 사진 속 회색 흡음판: 한 장이 가로 1.41m, 세로 0.75m
const greyWall = () => { if (!mats.has('grey')) { const k = document.createElement('canvas'); k.width = 256; k.height = 136; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 136); g.fillStyle = 'rgba(60,52,50,.42)'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 136); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / 1.41, 1 / .75); t.offset.set(.1, -1.78 / .75); mats.set('grey', new THREE.MeshLambertMaterial({ map: t, color: '#bcb6b3', side: THREE.DoubleSide })); } return mats.get('grey'); };
const panel = (g, m, x0, x1, y0, y1, z = 0) => { if (x1 - x0 < .005 || y1 - y0 < .005) return; const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0), uv = geo.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, x0 + uv.getX(k) * (x1 - x0), y0 + uv.getY(k) * (y1 - y0)); const o = new THREE.Mesh(geo, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.receiveShadow = true; g.add(o); return o; };
function drape(w, h, folds, amp = .05) { const g = new THREE.PlaneGeometry(w, h, folds * 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + .5) * folds * Math.PI * 2) * amp); g.computeVertexNormals(); return g; }
function windowIn(g, x, y0, y1) { const w = WIN.w, m = (y0 + y1) / 2, h = y1 - y0, b = '#6b3f24'; cube(g, w, h, .02, x, m, -.12, '#141a24'); [-1, 1].forEach(s => { cube(g, .04, h, .15, x + s * (w / 2 - .02), m, -.045, b); cube(g, w, .04, .15, x, m + s * (h / 2 - .02), -.045, b); }); cube(g, w - .08, .04, .04, x, y0 + h * .26, -.09, '#d5dade'); [-1, 1].forEach(s => cube(g, .03, h - .08, .03, x + s * (w / 2 - .055), m, -.09, '#d5dade')); cube(g, w - .08, .06, .04, x, y0 + .07, -.09, '#d5dade'); }
// 객석 뒤쪽과 그 바깥: 튀어나온 조명실 벽, 양쪽 문, 조명실, 메인 문 밖 계단, 조명창고. 치수는 모두 사진으로 어림한 값
const DADO = () => backFloor() + 1.2; // 뒤쪽 벽 나무 띠 높이
const glow = (g, c, w, h, d, x, y, z) => { const o = new THREE.Mesh(ubox, new THREE.MeshBasicMaterial({ color: c })); o.scale.set(w, h, d); o.position.set(x, y, z); o.userData.own = true; g.add(o); return o; };
const lit = c => { const k = 'lit' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .22, side: THREE.DoubleSide })); return mats.get(k); }; // 불이 켜진 방 안의 색
function signTex(lines, bg, fg) { const k = document.createElement('canvas'); k.width = 256; k.height = 192; const g = k.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 192); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((s, i) => { g.font = `bold ${lines.length > 1 ? 58 : 90}px sans-serif`; g.fillText(s, 128, 192 * (i + .5) / lines.length); }); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; }
const plate = (g, lines, bg, fg, w, hh, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: signTex(lines, bg, fg) })); o.position.set(x, y, z); o.userData.own = true; g.add(o); };
// 움직이지 않는 부품을 재료별로 한 덩어리로 합쳐 그리는 횟수를 줄인다. 불 켜진 방의 색은 꼭짓점에 담아 재료 하나로 그린다
let litAll; const litMat = () => { if (!litAll) { litAll = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); litAll.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * .22;'); }; } return litAll; };
function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), isLit = m => m.isMeshLambertMaterial && m.emissiveIntensity === .22;
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.own || Array.isArray(o.material) || !o.geometry.attributes.uv) return; const k = (isLit(o.material) ? 'lit' : o.material.uuid) + o.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); });
  sets.forEach(list => { if (list.length < 2) return; const L = isLit(list[0].material), pos = [], nor = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3();
    list.forEach(o => { const g = o.geometry, { position: a, normal: b, uv: c } = g.attributes, base = pos.length / 3, q = o.material.color; M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); uv.push(c.getX(i), c.getY(i)); if (L) col.push(q.r, q.g, q.b); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < a.count; i++) idx.push(base + i); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (L) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, L ? litMat() : list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list.some(o => o.receiveShadow); list.forEach(o => { o.removeFromParent(); if (!KEEP.has(o.geometry)) o.geometry.dispose(); }); root.add(m); });
}
const bakeStage = () => stageG.children.filter(o => o.isGroup).forEach(bake);
function buildBack(stand, plain, grey) {
  const { h, rise } = S.stage, Y0 = backFloor(), R = hall(1), Lf = hall(-1), room = (p, y, ry) => { const g = new THREE.Group(); g.position.set(p[0], y, p[1]); g.rotation.y = ry; stageG.add(g); return g; }, box = (g, w, hh, d, x, y, z, c, rx = 0) => part(g, ubox, lit(c), w, hh, d, x, y, z, rx), DOOR = '#c29a63', WOOD = '#8a5c36';
  // 양쪽 문: 두 짝 여닫이, 나무 테두리, 비상구 표시
  const leaves = (g, x, m) => [-1, 1].forEach(s => { part(g, ubox, m || wood(DOOR), .86, 2.1, .05, x + s * .44, Y0 + 1.05, .05); [0, 1, 2, 3].forEach(k => cube(g, .42, .36, .02, x + s * .46, Y0 + .42 + k * .39, .085, '#6b4a33')); cube(g, .04, .7, .05, x + s * .1, Y0 + 1.1, .11, '#3a2620'); });
  const on = (g, p) => { g.updateMatrixWorld(true); return g.worldToLocal(new THREE.Vector3(p[0], 0, p[1])).x; }, single = (g, x) => { part(g, ubox, wood(DOOR), .82, 2.05, .05, x, Y0 + 1.03, .05); cube(g, .28, 1.2, .02, x, Y0 + 1.15, .085, '#4c3430'); cube(g, .12, .03, .06, x - .3, Y0 + 1, .1, '#c9ccd0'); [-1, 1].forEach(k => cube(g, .06, 2.1, .09, x + k * .44, Y0 + 1.05, .05, WOOD)); cube(g, .94, .07, .09, x, Y0 + 2.1, .05, WOOD); };
  [[R, 1], [Lf, -1]].forEach(([H, s]) => {
    const e = plain(H.C, H.V), g = plain(H.Q, H.C), x = on(g, H.M); single(e, on(e, H.side)); leaves(g, x); [-1, 1].forEach(k => cube(g, .12, 2.22, .12, x + k * .94, Y0 + 1.11, .05, WOOD)); cube(g, 2, .12, .12, x, Y0 + 2.16, .05, WOOD); glow(g, '#2fa58a', .32, .16, .05, x, Y0 + 2.42, .05);
    const w = plain(H.P, H.Q), k = s < 0 ? H.go(H.Q, -1.15, 0) : H.go(H.Q, -.53, 0); plain(H.S, H.P); // 객석 쪽으로 튀어나온 벽. 왼쪽은 피아노, 오른쪽은 조명창고 쪽문(316)
    if (s < 0) { const e = room(k, Y0, w.rotation.y), k2 = '#17171a'; e.translateZ(.36); part(e, ubox, k2, 1.5, 1.2, .36, 0, .62, -.1); part(e, ubox, k2, 1.54, .04, .44, 0, 1.23, -.08); part(e, urnd, k2, 1.5, .14, .34, 0, .68, .2); cube(e, 1.3, .015, .13, 0, .755, .27, '#e8e6e0'); [-1, 1].forEach(q => cube(e, .07, .62, .07, q * .7, .31, .32, k2)); part(e, urnd, '#222225', .75, .09, .34, 0, .48, .72); [-1, 1].forEach(q => [-1, 1].forEach(j => cube(e, .04, .44, .04, q * .33, .22, .72 + j * .13, k2))); }
    else { const x = on(w, k); single(w, x); plate(w, ['316'], '#4a5568', '#ffffff', .16, .1, x, Y0 + 2.2, .1); } });
  // 조명실 벽: 가운데 창은 뚫려 있고 왼쪽 짝만 유리로 닫혀 있다. 안쪽 면은 따로 세워 방 안에서도 보이게 한다
  const { w: W, h: H } = BOOTH, y0 = sillY(), y1 = y0 + H, X = R.V[0], z0 = R.V[1], hole = (g, m, lo, hi, x) => { panel(g, m, -x, -W / 2, lo, hi); panel(g, m, W / 2, x, lo, hi); panel(g, m, -W / 2, W / 2, lo, y0); panel(g, m, -W / 2, W / 2, y1, hi); }, glass = new THREE.MeshBasicMaterial({ color: '#bcd2d0', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
  const face = stand(Lf.V, R.V, 0, -1), dado = DADO(); panel(face, slat('#d9c69c'), -X, X, -rise, dado); hole(face, grey, dado, h, X); cube(face, X * 2, .1, .06, 0, dado, .02, '#a8743f'); if (h - y1 > .1) part(face, urnd, '#1d1d20', .4, .24, .24, .1, h - .13, .16, .2);
  const f = room([0, z0 + .07], 0, 0); [-1, 1].forEach(s => { box(f, .07, H, .2, s * W / 2, (y0 + y1) / 2, 0, '#9a6a3c'); box(f, W, .07, .2, 0, s < 0 ? y0 : y1, 0, '#9a6a3c'); }); [-W / 2 + .07, .02].forEach(x => box(f, .06, H - .07, .06, x, (y0 + y1) / 2, 0, '#8f989a')); [y0 + .07, y1 - .07].forEach(y => box(f, W / 2, .07, .05, -W / 4, y, 0, '#8f989a')); { const o = panel(f, glass, -W / 2, 0, y0, y1); o.userData.own = true; o.receiveShadow = false; }
  // 조명실 안(손으로 그린 평면도와 사진 기준). 오른쪽 비스듬한 벽의 작은 문으로 들어와 뒷벽을 따라 계단을 오른다. 칸막이벽 너머는 창고이고 문은 왼쪽 비스듬한 벽에 있다
  const F = y0 - BOOTH.floor, top = Math.min(h, F + 2.55) - F, wall = lit('#dcdcb4'), carpet = '#5a463e', drop = Y0 - F, off = .16, add2 = (p, u, k) => [p[0] + u[0] * k, p[1] + u[1] * k], len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  // 바깥 벽보다 조금 안쪽으로 들인 모서리. A는 양쪽 뒷벽이 만나는 꼭짓점, J는 칸막이벽이 뒷벽에 닿는 곳
  const vr = [X - .06, z0 + off], vl = [-X + .06, z0 + off], cr = R.go(R.C, -off, -off), cl = Lf.go(Lf.C, -off, -off), A = [0, cr[1] - cr[0] * BACK.d[1] / BACK.d[0]], back = [-BACK.d[0], -BACK.d[1]], tj = (() => { const k = Math.SQRT1_2, det = k * -back[1] + back[0] * k, dx = cr[0] - vl[0], dz = cr[1] - vl[1]; return (dx * -back[1] + back[0] * dz) / det; })(), part45 = [Math.SQRT1_2, Math.SQRT1_2], J = add2(vl, part45, tj), nP = [Math.SQRT1_2, -Math.SQRT1_2];
  const inner = (p, q, n, lo, hi = top, base = F) => { const g = stand(p, q, ...n), l = len(p, q); g.position.y = base; panel(g, wall, -l / 2, l / 2, lo, hi); box(g, l, .1, .02, 0, lo + .05, .01, '#1c1a1a'); return g; }, frame = (p, n) => room(p, F, Math.atan2(...n));
  { const g = stand([-X, z0 + .15], [X, z0 + .15], 0, 1); hole(g, wall, F, F + top, X); box(g, W + .2, .05, .16, 0, y0 - .06, .04, '#8d8b84'); }
  const nR = [-BACK.b[0], -BACK.b[1]], nL = [BACK.b[0], -BACK.b[1]]; inner(cr, J, nR, drop);
  // 칸막이벽: 뒤쪽 탁자 자리는 움푹 들어가 있다
  const nic = 1.8, dent = .22, N1 = add2(J, part45, -nic), N2 = add2(N1, nP, dent), vl2 = add2(vl, part45, dent); inner(J, N1, nP, 0); inner(N1, N2, part45, 0); inner(N2, vl2, nP, 0); { const g = frame(add2(J, part45, -nic / 2), nP); box(g, nic, .35, dent, 0, top - .175, dent / 2, '#d2d2aa'); }
  // 계단: 로컬 x는 문에서 안쪽으로, z는 뒷벽에서 방 쪽으로
  const n5 = Math.max(2, Math.round(-drop / .17)), run = .3, well = 1.1, x0 = .45, xe = x0 + run * (n5 - 1), sr = frame(cr, nR); for (let k = 0; k < n5; k++) { const y = drop * (1 - (k + 1) / n5), x = x0 + run * k; if (k < n5 - 1) box(sr, run, y - drop, well, x + run / 2, (y + drop) / 2, well / 2, '#6b5348'); else box(sr, .03, -drop, well, x, drop / 2, well / 2, '#6b5348'); box(sr, .06, .04, well, x + .02, y + .005, well / 2, '#3f2620'); }
  box(sr, xe, .04, well, xe / 2, drop - .02, well / 2, carpet); box(sr, xe, -drop, .04, xe / 2, drop / 2, well + .02, '#cfcfa8'); box(sr, xe, .05, .06, xe / 2, .005, well + .02, '#3f2620');
  const deck = (pts, y, c) => { const o = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])))), lit(c)); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; stageG.add(o); }, s1 = R.go(cr, -well, 0), s2 = add2(s1, back, xe), s3 = add2(cr, back, xe); deck([vl, vr, s1, s2, s3, J], F, carpet);
  { const g = inner(vr, cr, back, drop), k = on(g, R.side); box(g, .9, 2.05, .04, k, drop + 1.03, .02, '#b98a55'); box(g, .28, 1.2, .02, k, drop + 1.15, .045, '#4c3430'); }
  // 가구: 창 앞 책상과 콘솔, 창 왼쪽 구석의 음향 장비, 칸막이벽의 흰 수납장, 뒤쪽 구석의 긴 탁자
  const b = room([0, z0 + .15], F, 0), rk = frame(add2(add2(vl2, part45, .7), nP, .33), part45), cb = frame(add2(vl2, part45, 1.86), nP), tb = frame(add2(J, part45, -.85), nP);
  box(cb, .95, .9, .5, 0, .45, .26, '#e4e2da'); box(cb, 1, .04, .54, 0, .92, .27, '#5e2f22'); [-.05, .05].forEach(x => box(cb, .03, .1, .03, x, .62, .53, '#77716a')); box(cb, .015, .84, .01, 0, .45, .515, '#aaa79c');
  // 음향 장비: 창 왼쪽 구석에 옆면을 칸막이벽에 붙이고 방 안쪽을 본다. 창 오른쪽 검은 장비(0.92m)보다 살짝 높다
  box(rk, .56, 1.04, .56, 0, .52, .3, '#6b7074'); box(rk, .47, .88, .02, 0, .5, .585, '#17181b'); [.3, .44, .58, .72, .86].forEach(y => box(rk, .46, .012, .02, 0, y, .595, '#6d7378')); for (let k = 0; k < 9; k++) box(rk, .012, .05, .01, -.18 + k * .045, .51, .6, '#cfd2d4'); glow(rk, '#3fd0c0', .1, .025, .02, -.1, .2, .605); box(rk, .34, .08, .3, .04, 1.08, .26, '#24262a');
  // 계단 난간 옆에 있는 조금 높은 오디오 장비. 사진에 없어서 크기와 높이(1.45m)는 어림한 값
  { const g = frame(R.go(cr, -well - .08, 0), nR); [.42, 1.02].forEach(x => { box(g, .57, 1.45, .6, x, .725, .32, '#2a2c30'); box(g, .48, 1.32, .02, x, .74, .625, '#131417'); [.25, .42, .6, .78, .95, 1.12, 1.28].forEach(y => box(g, .47, .014, .02, x, y, .635, '#62676c')); [-1, 1].forEach(k => box(g, .02, 1.45, .02, x + k * .275, .725, .625, '#a9adb1')); [.34, .69, 1.03].forEach((y, k) => glow(g, k === 1 ? '#e0533a' : '#4fd07a', .02, .02, .01, x - .19, y, .64)); }); }
  box(tb, 1.4, .04, .55, 0, .76, .3, '#24211f'); [-1, 1].forEach(z => [-1, 1].forEach(x => box(tb, .04, .74, .04, x * .66, .37, .3 + z * .24, '#1a1a1c')));
  box(b, 1.2, .05, .8, .25, .74, .46, '#c79a68'); [-.55, .55].forEach(x => box(b, .04, .72, .7, .25 + x, .36, .46, '#26262a'));
  { const c = new THREE.Group(); c.position.set(.4, .83, .42); c.rotation.x = .16; b.add(c); box(c, .66, .07, .46, 0, 0, 0, '#9ea4a8'); box(c, .58, .02, .4, 0, .035, 0, '#24262b'); for (let k = 0; k < 10; k++) { const x = -.22 + k * .049; box(c, .008, .006, .15, x, .047, .09, '#0c0c0e'); box(c, .022, .025, .03, x, .055, .05 + (k * 7 % 5) * .02, '#d9dadc'); } for (let k = 0; k < 9; k++) box(c, .025, .015, .025, -.02 + (k % 3) * .06, .05, -.14 + Math.floor(k / 3) * .045, k < 3 ? '#e0b53a' : '#b9bcc0'); part(c, ucyl, lit('#c4242c'), .06, .05, .06, -.2, .06, -.12); }
  part(b, urnd, lit('#4a2226'), .44, .05, .42, .25, .44, 1.2); part(b, urnd, lit('#4a2226'), .42, .42, .04, .25, .72, 1.42, .12); [-1, 1].forEach(x => [-1, 1].forEach(z => box(b, .025, .43, .025, .25 + x * .19, .215, 1.2 + z * .17, '#8b8f94'))); part(b, ucyl, lit('#2c3034'), .32, .04, .32, -.75, .46, 1); [-1, 1].forEach(x => box(b, .025, .45, .2, -.75 + x * .1, .225, 1, '#1d1f22'));
  box(b, .66, .92, .7, 1.4, .46, .45, '#1b1c20'); [-1, 1].forEach(x => box(b, .02, .92, .02, 1.4 + x * .33, .46, .8, '#a9adb1')); box(b, .68, .02, .02, 1.4, .92, .8, '#a9adb1');
  // 창고: 칸막이벽 너머. 안에 무엇이 있는지는 몰라서 비워 둔다
  inner(vl, cl, [BACK.d[0], -BACK.d[1]], 0, top - drop, Y0); inner(cl, A, nL, 0, top - drop, Y0); inner(A, J, nR, 0, top - drop, Y0); inner(vl, J, [-nP[0], -nP[1]], 0, top - drop, Y0); deck([vl, J, A, cl], Y0 + .004, '#7d6a60');
  // 메인 문 밖: 문 앞 넓은 단에서 둥글게 내려가는 계단. 로컬 x는 문을 보고 섰을 때 오른쪽, z는 바깥쪽
  const n = R.b, at = R.go(R.M, .14, 0), apex = R.go(R.C, .14, -R.C[0] / R.d[0]), L1 = 2.8 + len(at, apex), o = room(at, Y0, Math.atan2(...n)), rug = '#9c7a62', edge = '#40292a', UP = .16, steps = 4;
  const oEnd = R.go(at, 0, 2.8), out = stand(apex, oEnd, ...n), oy = Y0 - UP * steps, ox = x => x + L1 / 2 - 2.8; // 바깥쪽 벽: 문, 돌무늬 판과 회색 판, 위는 연두색 아래는 갈색
  panel(out, lit('#9a7d62'), -L1 / 2, L1 / 2, oy, oy + 1.55, -.02); panel(out, lit('#dcebc0'), -L1 / 2, L1 / 2, oy + 1.55, h, -.02); leaves(out, ox(0), lit('#c89a68')); [-1, 1].forEach(k => { box(out, .06, 2.16, .1, ox(k * .91), Y0 + 1.08, .03, '#7d8a90'); box(out, .84, h - oy, .03, ox(k * 1.37), (h + oy) / 2, 0, '#b09c86'); box(out, .3, 1.75, .02, ox(k * 1.42), oy + 1.25, .02, '#6d6864'); box(out, .72, .36, .02, ox(k * 1.33), Y0 + 1.72, .025, '#6d6864'); [oy + .7, oy + 1.35, oy + 2, oy + 2.75].forEach(y => box(out, .84, .01, .035, ox(k * 1.37), y, 0, '#8a7663')); }); box(out, 1.9, .06, .1, ox(0), Y0 + 2.15, .03, '#7d8a90'); box(out, 1.9, h - Y0 - 2.18, .03, ox(0), (h + Y0 + 2.18) / 2, 0, '#b09c86'); [-5.1, -4.15, -3.2].forEach(x => box(out, .78, h - oy, .03, ox(x), (h + oy) / 2, 0, '#b09c86')); [-4.63, -3.68].forEach(x => box(out, .17, h - oy, .02, ox(x), (h + oy) / 2, 0, '#6d6864')); plate(out, ['소극장', '311'], '#e9dfb8', '#3c3a38', .26, .2, ox(1.22), Y0 + 1.72, .05);
  const curve = k => { const s = new THREE.Shape(), x = 1.5 + k * .3, z = 1.9 + k * .3, r = 1.6 + k * .3; const l = -1.95 - k * .3, m = 1.3 + k * .3; s.moveTo(l, 0); s.lineTo(x, 0); s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, Math.PI / 2, false); s.lineTo(l + m, z); s.absarc(l + m, z - m, m, Math.PI / 2, Math.PI, false); s.closePath(); return s; }, lay = (geo, c, y) => { const m = new THREE.Mesh(geo, lit(c)); m.rotation.x = Math.PI / 2; m.position.y = y; m.receiveShadow = true; o.add(m); };
  for (let k = 0; k < steps; k++) { const y = -UP * k, ex = d => ({ depth: d, bevelEnabled: false, curveSegments: 20 }); lay(new THREE.ExtrudeGeometry(curve(k), ex(UP)), k % 2 ? '#93725b' : rug, y - .045); lay(new THREE.ExtrudeGeometry(curve(k + .06), ex(.045)), edge, y); lay(new THREE.ShapeGeometry(curve(k - .24), 20), rug, y + .004); }
  box(o, L1, .04, 5.4, 2.8 - L1 / 2, -UP * steps - .02, 2.7, '#8f8570');
  if (gagOn) { // 웃음 포인트: 계단에 드러누운 사람. 이 계단에 닿도록 자세를 미리 풀어 둔 모양이고 얼굴은 누구도 닮지 않았다
    const p = gagMan(); if (p) o.add(p); }
  // 메인 문 반대쪽 바깥 벽. 사진이 없어서 모두 예상이다: 안쪽 벽을 따라 돌고, 마감은 메인 문 쪽과 같게, 안쪽에 문이 있는 두 곳에만 문을 둔다
  { const q = sideOf(-1), t = .16, along = (p, r) => { const l = len(p, r); return [(r[0] - p[0]) / l, (r[1] - p[1]) / l]; }, meet = (p, u, r, v) => { const D = u[0] * v[1] - u[1] * v[0], k = ((r[0] - p[0]) * v[1] - (r[1] - p[1]) * v[0]) / D; return add2(p, u, k); }, W0 = q.go(q.B, post());
    const line = [[Lf.C, Lf.Q], [Lf.Q, Lf.P], [Lf.S, Lf.E], [Lf.E, W0]].map(([p, r]) => { const u = along(p, r); let n = [u[1], -u[0]]; const m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; if (n[0] * m[0] + n[1] * (m[1] - 7) < 0) n = [-n[0], -n[1]]; return { p: add2(p, n, t), u, n }; });
    { const u = line[1].u, n = [-line[0].u[0], -line[0].u[1]]; line[1].n = [-n[0], -n[1]]; line[1].p = add2(Lf.Q, line[1].n, t); line[1].u = u; }
    const at = (i, j) => meet(line[i].p, line[i].u, line[j].p, line[j].u), K = [apex, at(0, 1), at(1, 2), at(2, 3), add2(add2(W0, line[3].n, t), line[3].u, .1)], face = (a, b, n) => { const g = stand(a, b, ...n), l = len(a, b); walls[walls.length - 1].out = true; panel(g, lit('#9a7d62'), -l / 2, l / 2, -rise, Y0 + .91); panel(g, lit('#dcebc0'), -l / 2, l / 2, Y0 + .91, h); return g; }, F4 = [0, 1, 2, 3].map(i => face(K[i], K[i + 1], line[i].n));
    const doorOut = (g, p, half) => { const x = on(g, p); if (half > .8) leaves(g, x, lit('#c89a68')); else { [-1, 1].forEach(k => { box(g, .64, 2.26, .05, x + k * .325, Y0 + 1.13, .04, '#7a4f33'); box(g, .05, .5, .05, x + k * .08, Y0 + 1.1, .09, '#2c2320'); }); } [-1, 1].forEach(k => box(g, .06, 2.24, .1, x + k * (half + .03), Y0 + 1.12, .03, '#7d8a90')); box(g, half * 2 + .12, .06, .1, x, Y0 + 2.27, .03, '#7d8a90'); };
    doorOut(F4[0], Lf.M, .88); if (S.stage.exit > 0) { const l = len(Lf.E, Lf.S), k = Math.max(.8, l - S.stage.exit), u = along(Lf.E, Lf.S); doorOut(F4[2], add2(Lf.E, u, k), .66); }
    // 문 앞 바닥은 있다는 것만 보이게 띠로 둔다
    const wide = 2.2, off2 = (i, j) => { const a = { p: add2(line[i].p, line[i].n, wide), u: line[i].u }, b = { p: add2(line[j].p, line[j].n, wide), u: line[j].u }; return meet(a.p, a.u, b.p, b.u); }; deck([K[0], K[1], K[2], K[3], K[4], add2(K[4], line[3].n, wide), off2(3, 2), off2(2, 1), off2(1, 0), add2(K[0], line[0].n, wide)], Y0 + .012, '#8f8570'); }
  // 조명창고: 쪽문 뒤 작은 방. 로컬 x는 벽을 따라 안쪽(P)으로, z는 방 안으로. 조명 대수는 보기용이고 실제 보유 대수가 아니다
  const wallL = len(R.P, R.Q), mid = R.go(R.P, wallL / 2, .14), s = room(mid, Y0, Math.atan2(...R.d)), sw = Math.min(2.4, wallL - .06), sd = 1.9, st = Math.min(h - Y0, 2.6), cream = lit('#e0dcbc'), toW = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyEuler(s.rotation).add(s.position); return [v.x, v.z]; }, sideW = (p, q, nx, nz) => { const v = new THREE.Vector3(nx, 0, nz).applyEuler(s.rotation), l = Math.hypot(q[0] - p[0], q[1] - p[1]), g = stand(toW(...p), toW(...q), v.x, v.z); g.position.y = Y0; panel(g, cream, -l / 2, l / 2, 0, st); };
  sideW([-sw / 2, 0], [-sw / 2, sd], 1, 0); sideW([sw / 2, 0], [sw / 2, sd], -1, 0); sideW([-sw / 2, sd], [sw / 2, sd], 0, -1); sideW([-sw / 2, 0], [sw / 2, 0], 0, 1); box(s, sw, .04, sd, 0, -.005, sd / 2, '#7d6a60');
  const beam = '#c89a63', kit = (x, y, z, type, rx = 0) => { const g = new THREE.Group(), c = '#232327'; g.position.set(x, y, z); g.rotation.x = rx; s.add(g); if (type) { part(g, ucyl, lit(c), .2, .34, .2, 0, .17, 0); part(g, ucyl, lit('#2c2c31'), .15, .26, .15, 0, .46, 0); part(g, ucyl, lit(c), .19, .03, .19, 0, .34, 0); [-1, 1].forEach(k => box(g, .015, .36, .03, k * .11, .5, 0, '#3a3a40')); box(g, .23, .015, .03, 0, .68, 0, '#3a3a40'); } else { box(g, .26, .26, .3, 0, 0, 0, c); [-1, 0, 1].forEach(k => box(g, .264, .012, .24, 0, k * .07, 0, '#3a3a40')); part(g, ucyl, lit('#2c2c31'), .22, .08, .22, 0, 0, -.18, Math.PI / 2); part(g, ucyl, lit('#8fa3ad'), .17, .02, .17, 0, 0, -.225, Math.PI / 2); [-1, 1].forEach(k => box(g, .015, .3, .03, k * .145, .12, 0, '#3a3a40')); box(g, .3, .015, .03, 0, .27, 0, '#3a3a40'); box(g, .04, .1, .05, 0, .32, 0, '#3a3a40'); } };
  [.25, 1.05].forEach((x, k) => [1.15, sd - .06].forEach(z => box(s, .06, 2.2, .06, k ? sw / 2 - .08 : -sw / 2 + .08, 1.1, z, beam))); [1.15, sd - .06].forEach(z => { box(s, sw - .1, .06, .05, 0, 2.05, z, beam); box(s, sw - .1, .06, .05, 0, 1.2, z, beam); });
  [-.85, -.42, .02, .46, .88].forEach((x, k) => kit(x, 1.68, 1.15, 0, -.3 - (k % 2) * .15)); [-.6, .05, .7].forEach((x, k) => kit(x, .84, 1.15, 0, -.2)); [-.85, -.5, -.15, .2, .55].forEach((x, k) => kit(x, 0, 1.55 + (k % 2) * .16, 1));
  box(s, .5, .36, .36, -.85, .18, .3, '#b88f62'); ['#7a3fa0', '#2f8f55', '#d9a03a', '#c43a3a'].forEach((c, k) => box(s, .36, .3, .012, -.85, .3, .2 + k * .06, c, .12));
}
function buildStage() { raiseStage(); stageG.updateMatrixWorld(true); solid = []; heights.clear(); beams.clear(); stageG.traverse(o => { let p = o, skip = false; while (p) { if (p === roof || p === rig) skip = true; p = p.parent; } if (o.isMesh && !o.isInstancedMesh && !skip && o !== floorMesh) solid.push(o); }); }
function raiseStage() {
  G = plan(S.stage); wipe(stageG); walls = []; const { w, d } = G, { wall, h, rise, gap, rows, step, cloth, back } = S.stage, front = d / 2, black = () => mat('#17151a');
  const add = (geo, m, x, y, z, rx = 0, ry = 0, own = false, to = stageG) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true; o.userData.own = own; to.add(o); return o; };
  const t = planks(S.stage.floor); t.repeat.set(1 / 2.4, 1 / .8); const shp = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), sh = shp(G.pts), M = phone ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  add(new THREE.ShapeGeometry(sh), new M({ ...(S.stage.dark ? { color: S.stage.paint } : { map: t }), ...(phone ? {} : { roughness: S.stage.dark ? .85 : .5 }) }), 0, 0, 0, -Math.PI / 2, 0, true);
  if (rise > 0) { const a = G.half, face = (hh, y, m, k) => { const geo = new THREE.CylinderGeometry(G.R + k, G.R + k, hh, 48, 1, true, -a, a * 2), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * hh); add(geo, m, 0, y, G.cz); }; face(rise, -rise / 2, S.stage.front ? black() : slat('#c9bd94'), 0); face(.09, -.045, S.stage.front ? black() : mat('#5d5236'), .015); }
  // 벽: 두 점과 안쪽 방향으로 세운다. 보는 쪽이 벽 뒤로 가면 숨겨서 무대가 가려지지 않게 한다
  const stand = (p, q, nx, nz) => { const g = new THREE.Group(); g.position.set((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2); g.rotation.y = Math.atan2(nx, nz); stageG.add(g); walls.push({ g, x: g.position.x, z: g.position.z, nx, nz }); return g; };
  const grey = greyWall(), plain = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), y = DADO(); let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; if (nx * (p[0] + q[0]) / 2 + nz * ((p[1] + q[1]) / 2 - 8) > 0) { nx = -nx; nz = -nz; } const g = stand(p, q, nx, nz); panel(g, slat('#d9c69c'), -l / 2, l / 2, -rise, y); panel(g, grey, -l / 2, l / 2, y, h); cube(g, l, .1, .06, 0, y, .02, '#a8743f'); return g; };
  const P = G.pts, L = P.length, m = slat(back), bt = tex(S.stage.backImg), side = slat('#d9c69c');
  [1, -1].forEach(s => {
    const at = i => P[s > 0 ? i : (L - i) % L], [A, B, C, D] = [0, 1, 2, 3].map(at), W = wall / 2, g = stand(A, B, -s * G.cs, G.sn);
    const holes = WIN.y1 < h ? WINDOWS.filter(x => x + WIN.w < wall).map(x => s > 0 ? x - W : W - x - WIN.w).sort((a, b) => a - b) : []; let x = -W;
    holes.forEach(a => { panel(g, m, x, a, 0, h); panel(g, m, a, a + WIN.w, 0, WIN.y0); panel(g, m, a, a + WIN.w, WIN.y1, h); windowIn(g, a + WIN.w / 2, WIN.y0, WIN.y1); x = a + WIN.w; }); panel(g, m, x, W, 0, h);
    if (cloth) panel(g, mat('#17151a'), -W, W, 0, h, .07); // 주름 없이 벽 전체를 덮는 면
    if (bt) { const geo = new THREE.PlaneGeometry(wall, h), uv = geo.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, uv.getX(k) / 2 + (s > 0 ? .5 : 0)); add(geo, new THREE.MeshLambertMaterial({ map: bt }), 0, h / 2, .11, 0, 0, false, g); }
    if (SPEAKER.x + SPEAKER.w < wall && SPEAKER.y + SPEAKER.h < h) part(g, urnd, '#d9d8d4', SPEAKER.w, SPEAKER.h, SPEAKER.d, s * (SPEAKER.x + SPEAKER.w / 2 - W), SPEAKER.y + SPEAKER.h / 2, SPEAKER.d / 2);
    const q = sideOf(s), w0 = post(), N = S.stage.notch, wing = S.stage.wing, out = .2;
    const flat = (p, y, ry, f) => { const g = new THREE.Group(); g.position.set(p[0], y, p[1]); g.rotation.y = ry; stageG.add(g); f(g); return g; }, yaw = Math.atan2(...q.v);
    // 기둥: 계단 빈자리 바깥쪽 건물 벽에서 20cm 나와 있고 바닥까지 내려간다
    const c1 = q.go(B, 0, out), c2 = q.go(B, w0, out); const pm = cloth ? black() : m; panel(stand(c1, c2, ...q.v), pm, -w0 / 2, w0 / 2, -rise, h); panel(stand(q.go(B, w0), c2, ...q.u), pm, -out / 2, out / 2, -rise, h); panel(stand(B, c1, -q.u[0], -q.u[1]), pm, -out / 2, out / 2, -rise, h);
    if (rise > 0 && N > out) { const skirt = slat('#c9bd94'); flat(q.go(C, wing / 2), 0, yaw, g => { panel(g, S.stage.front ? black() : skirt, -wing / 2, wing / 2, -rise, 0); cube(g, wing, .07, .03, 0, -.04, 0, S.stage.front ? '#17151a' : '#5d5236'); });
      // 계단: 무대 / 디딤판 / 디딤판 / 바닥. B-C에서 객석 쪽으로 내려간다
      flat(q.go(B, 0, (N + out) / 2), 0, Math.atan2(...q.u), g => { const W = N - out, k = S.stage.treads + 1, run = Math.min(.32, wing * .85 / Math.max(1, k - 1)); panel(g, skirt, -W / 2, W / 2, -rise, 0); cube(g, W, .07, .03, 0, -.04, 0, '#5d5236');
        for (let i = 1; i < k; i++) { const y = -rise * i / k, z = run * (i - .5); cube(g, W - .04, rise + y - .03, run, 0, (y - .03 - rise) / 2, z, '#7d5a3c'); part(g, ubox, wood('#c08d5a'), W, .03, run + .02, 0, y - .015, z); cube(g, W, .012, .03, 0, y + .004, run * i - .025, '#2c2320'); } }); }
    const far = BACK.far, W0 = q.go(B, w0), a = stand(W0, q.go(W0, far), ...q.v); // 건물 옆벽: 아래는 가로 줄무늬 원목, 위는 회색 판과 창문 두 쌍
    panel(a, side, -far / 2, far / 2, -rise, DADO()); panel(a, grey, -far / 2, far / 2, DADO(), h); cube(a, far, .1, .06, 0, DADO(), .02, '#a8743f');
    if (cloth) { const run = Math.min(wing + .1, far), e = [W0, q.go(W0, run)], k = [e[0], e[1]].map(p => q.go(p, 0, out + .002)), g = stand(...k, ...q.v); panel(g, black(), -run / 2, run / 2, -rise, h); panel(stand(e[1], k[1], ...q.u), black(), -out / 2, out / 2, -rise, h); } // 뒷벽 천을 계단 옆 벽까지 잇는다. 기둥 앞면과 같은 면이라 계단 길을 막지 않는다
    const exit = s < 0 && S.stage.exit > 0; if (h > 2.7) (s < 0 ? [.6, 1.9, 4.7, 6.05] : [3.7, 5.2]).forEach(x => { const o = new THREE.Group(); o.position.set(s * (x - far / 2), 0, .13); a.add(o); windowIn(o, 0, 1.18, 2.6); });
    if (h > 3) part(a, urnd, '#1d1d20', .24, .36, .24, s * (4.45 - far / 2), 2.8, .16);
    // 의자 뒤의 길고 평평한 벽(E-S)과 흰 스피커, 양 끝의 나무 기둥
    const H = hall(s), Y0 = backFloor(), b = plain(H.E, H.S), bl = Math.hypot(H.S[0] - H.E[0], H.S[1] - H.E[1]), bx = x => s * (x - bl / 2); if (h > 3) part(b, urnd, '#e3e2de', .36, .66, .26, bx(3.8), 3.05, .14); [.04, bl - .05].forEach(x => cube(b, .1, h - DADO(), .06, bx(x), (h + DADO()) / 2, .03, '#9a6a3c'));
    if (exit) { // 짧은 가벽 바로 뒤 건물 벽에 있는, 밖으로 나가는 문. 크기는 어림한 값
      const x = bx(Math.max(.8, bl - S.stage.exit)), y = Y0, dh = 2.26; [-1, 1].forEach(k => { part(b, ubox, wood('#7a4f33'), .64, dh, .05, x + k * .325, y + dh / 2, .05); cube(b, .05, .5, .05, x + k * .08, y + 1.1, .1, '#2c2320'); cube(b, .08, dh + .06, .1, x + k * .69, y + dh / 2, .05, '#5b3a26'); }); cube(b, 1.46, .1, .1, x, y + dh + .05, .05, '#5b3a26');}
    if (s < 0) screens().forEach(([p, r, dy], k) => { // 객석 왼쪽 가벽: 무대와의 틈이 입구이고, 가벽과 건물 벽 사이는 비어 있다
      const len = Math.hypot(r[0] - p[0], r[1] - p[1]), top = S.stage.ph - rise + dy, up = (g, m, x0, x1, z) => { const o = panel(g, m, x0, x1, -rise, top, z), uv = o.geometry.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getY(k), uv.getX(k)); o.castShadow = true; };
      flat([(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], 0, Math.atan2(-(r[1] - p[1]) / len, (r[0] - p[0]) / len) + Math.PI, g => { [.03, -.03].forEach(z => up(g, slat('#ecd9a4'), -len / 2, len / 2, z)); part(g, ubox, wood('#cfae72'), len, .05, .09, 0, top + .02, 0); [-1, 1].forEach(k => part(g, ubox, wood('#cfae72'), .07, top + rise, .1, k * len / 2, (top - rise) / 2, 0)); });
      if (!k) flat(q.go(q.go(p, .2), 0, -N / 2), 0, yaw, g => part(g, ubox, wood('#b98a4e'), .3, .04, N, 0, top, 0)); }); });
  buildBack(stand, plain, grey);
  bakeStage();
  // 천장, 자주색 막: 객석 높이에서 볼 때만 보인다
  roof = new THREE.Group(); stageG.add(roof); const Dz = P[3][1];
  add(new THREE.ShapeGeometry(shp([P[0], P[1], P[2], P[3], P[L - 3], P[L - 2], P[L - 1]])), new THREE.MeshLambertMaterial({ color: '#1b191b', side: THREE.DoubleSide }), 0, h, 0, -Math.PI / 2, 0, true, roof);
  add(new THREE.ShapeGeometry(shp([P[1], ...hallLine(1), ...hallLine(-1).reverse(), P[L - 1]])), new THREE.MeshLambertMaterial({ color: '#cfc6bd', side: THREE.DoubleSide }), 0, h + .02, 0, -Math.PI / 2, 0, true, roof);
  { const F = sillY() - BOOTH.floor, H = hall(1), L = hall(-1), A = [0, H.C[1] - H.C[0] * H.d[1] / H.d[0]], s = add(new THREE.PlaneGeometry(2.4, 1.9), lit('#e4e2d2'), ...(p => [p[0], backFloor() + Math.min(h - backFloor(), 2.6), p[1]])(H.go(H.P, (S.stage.deep - .15) / 2, 1.09)), 0, 0, false, roof); s.rotation.set(Math.PI / 2, 0, -Math.atan2(...H.d)); s.receiveShadow = false;
    add(new THREE.ShapeGeometry(shp([H.V, H.C, A, L.C, L.V])), lit('#e4e2d2'), 0, Math.min(h, F + 2.55) - .01, 0, -Math.PI / 2, 0, false, roof).receiveShadow = false; }
  for (let z = -front + 1; z < Dz; z += .9) cube(roof, (z + front) * G.sn / G.cs * 1.9, .1, .06, 0, h - .06, z, '#0e0d0f');
  add(drape(w - .05, .5, Math.round(w * 3.2)), mat('#7c1230'), 0, h - .25, Dz + .06, 0, 0, false, roof);
  rig = new THREE.Group(); stageG.add(rig); BARS.map(([z, len]) => [z - front, len]).forEach(([z, len]) => { const o = part(rig, ucyl, '#1a1a1d', .05, len, .05, 0, S.stage.lamp + .2, z, 0, Math.PI / 2); o.castShadow = false; });
  // 객석: 무대 앞 곡선과 같은 중심의 호를 따라 가운데(파랑)와 양옆(자주) 세 구역으로 놓는다
  // 바닥은 객석 벽 안쪽까지만 깐다: 무대 곡선의 중심에서 각도마다 벽까지 거리를 잰다
  const ground = mat('#4d484a'); add(new THREE.CircleGeometry(G.R + 1.5, 48, -Math.PI / 2 - G.half * 1.3, G.half * 2.6), ground, 0, -rise - .01, G.cz, -Math.PI / 2);
  const line = [...hallLine(1), ...hallLine(-1).reverse()], ang = p => Math.atan2(p[0], p[1] - G.cz), open = ang(line[0]), wide = ang(line[1]) - .002;
  const reach = a => { const dx = Math.sin(a), dz = Math.cos(a), hits = []; for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], ex = q[0] - p[0], ez = q[1] - p[1], det = ex * dz - ez * dx; if (Math.abs(det) < 1e-9) continue; const px = p[0], pz = p[1] - G.cz, r = (ex * pz - ez * px) / det, k = (dx * pz - dz * px) / det; if (k >= -1e-6 && k <= 1 + 1e-6 && r > 0) hits.push(r); } return hits.length ? [Math.abs(a) > open ? Math.min(...hits) : 0, Math.max(...hits)] : [0, 0]; };
  const band = (r0, rEnd, half) => { const N = 96, pos = [], idx = [], nor = []; for (let i = 0; i <= N; i++) { const a = -half + 2 * half * i / N, [lo, hi] = reach(a), fit = r => Math.max(lo, Math.min(hi, r)), ra = fit(r0), r1 = fit(rEnd), s = Math.sin(a), c = Math.cos(a); pos.push(s * ra, slope(ra) - rise, G.cz + c * ra, s * r1, slope(r1) - rise, G.cz + c * r1); nor.push(0, 1, 0, 0, 1, 0); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); add(g, ground, 0, 0, 0); };
  { const r0 = G.R + gap - .5, r1 = r0 + Math.min(rows - 1, 4.8) * .9 + .5; band(G.R - .5, r0, wide); band(r0, r1, wide); band(r1, 99, wide); }
  { const Y = backFloor(); [1, -1].forEach(s => { const H = hall(s); add(new THREE.ShapeGeometry(shp([H.P, H.Q, H.C, H.V])), new THREE.MeshLambertMaterial({ color: '#4d484a', side: THREE.DoubleSide }), 0, Y - .003, 0, -Math.PI / 2, 0, true); }); }
  const spots = [], [navy, blue, wine] = Object.values(SEATS).map(c => new THREE.Color(S.stage.seat || c));
  const bounds = Object.fromEntries([1, -1].map(s => [s, [[0, -9], ...hallLine(s, true), [0, hall(s).V[1]]]])), rowMat = mat('#373234'), decks = new THREE.Group(); stageG.add(decks);
  // 의자 줄이 놓이는 낮은 단: 위에서 본 모양을 바닥에서부터 세운다
  const deck = (shape, y) => { add(new THREE.ExtrudeGeometry(shape, { depth: y + rise, bevelEnabled: false, curveSegments: 24 }), rowMat, 0, -rise, 0, -Math.PI / 2, 0, false, decks); add(new THREE.ShapeGeometry(shape, 24), ground, 0, y + .003, 0, -Math.PI / 2, 0, false, decks); };
  // 가운데 구역: 사진 두 장에서 보이는 양 끝을 재 보니 앞줄 7석에서 한 줄마다 한 석씩 늘어난다(어림)
  for (let q = 0; q < rows; q++) { const R = G.R + gap + q * .9, y0 = slope(R) - rise + DECK, mid = Math.min(7 + q, 13) - (q > 6 && q === rows - 1), a = (mid * .26 + .06) / R, s = new THREE.Shape();
    for (let c = 0; c < mid; c++) { const a = (c - (mid - 1) / 2) * .52 / R; spots.push([Math.sin(a) * R, G.cz + Math.cos(a) * R, a, y0, rows > 4 && q >= rows - 2 ? blue : navy]); }
    s.absarc(0, -G.cz, R + .45, -Math.PI / 2 - a, -Math.PI / 2 + a, false); s.absarc(0, -G.cz, R - .45, -Math.PI / 2 + a, -Math.PI / 2 - a, true); s.closePath(); deck(s, y0); }
  // 양옆 구역: 앞줄부터 7, 8, 9, 10, 11석이고 맨 뒤는 통로 쪽에만 4석. 가벽이나 건물 벽에 닿는 자리는 뺀다
  for (const s of [1, -1]) { const [gx, gz, deg, sp, rp, sh] = SIDE[s], f = deg * Math.PI / 180, cs = Math.cos(f), sn = Math.sin(f), at = (r, c, b = 0) => { const t = sp * c + sh * r, n = rp * r + b; return [s * (gx + cs * t + sn * n), gz + gap - PLAN.gap - sn * t + cs * n]; };
    SIDE_ROWS.slice(0, rows).forEach((n, r) => { const m = at(r, 0), y0 = slope(Math.hypot(m[0], m[1] - G.cz)) - rise + DECK; let last = 0; for (let c = 0; c < n; c++) { const p = at(r, c); if (![0, 1, 2, 3, 4, 5, 6, 7].every(k => within([p[0] + Math.cos(k * .7854) * .3, p[1] + Math.sin(k * .7854) * .3], bounds[s]))) continue; spots.push([...p, s * f, y0, wine]); last = c + 1; }
      if (last) deck(shp([at(r, -.6, -.46), at(r, last - .4, -.46), at(r, last - .4, .5), at(r, -.6, .5)]), y0); }); }
  bake(decks);
  const mx = new THREE.Matrix4(), rot = new THREE.Matrix4(), place = (geo, c, sw, shh, sd, y, dz, tilt = 0, only = spots) => { if (!only.length) return; const o = new THREE.InstancedMesh(geo, mat(c || '#ffffff'), only.length); only.forEach(([x, z, a, y0, co], k) => { mx.makeRotationX(tilt).scale(new THREE.Vector3(sw, shh, sd)).setPosition(0, y0 + y, dz); rot.makeRotationY(a).setPosition(x, 0, z); o.setMatrixAt(k, mx.premultiply(rot)); if (!c) o.setColorAt(k, co); }); o.receiveShadow = true; stageG.add(o); };
  place(useat, '', .46, .07, .44, .42, 0); place(useat, '', .46, .42, .05, .68, .25, .14); place(ubox, '#9a9fa3', .05, .4, .05, .2, .02); if (!S.stage.seat) place(useat, '#a9a59c', .48, .44, .04, .68, .285, .14, spots.filter(q => q[4] === blue));
  floorMesh = add(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), 0, .008, 0, -Math.PI / 2, 0, true);
}
function paintFloor() { floorMap(); const m = floorMesh.material; m.map?.dispose(); m.map = new THREE.CanvasTexture(fc); m.map.colorSpace = THREE.SRGBColorSpace; m.map.magFilter = THREE.NearestFilter; m.needsUpdate = true; }
// 극장 바닥: 무대, 계단, 객석 단처럼 위를 보는 면만 바닥으로 친다. 의자와 천장은 뺀다
let solid = [], heights = new Map(); const down = new THREE.Raycaster(), nrm = new THREE.Vector3();
const flatHit = (rc, wall) => { for (const h of rc.intersectObjects(solid, false)) { let o = h.object, seen = true; while (o) { if (!o.visible) seen = false; o = o.parent; } if (!seen || !h.face) continue; nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (nrm.dot(rc.ray.direction) > 0) nrm.negate(); if (nrm.y > .6) return h.point; if (wall) return null; } return null; };
function groundAt(x, z) { const id = x.toFixed(2) + ',' + z.toFixed(2); if (heights.has(id)) return heights.get(id); const rough = inStage([x, z]) ? 0 : floorAt([x, z]) - S.stage.rise; down.set(new THREE.Vector3(x, rough + .95, z), new THREE.Vector3(0, -1, 0)); const p = flatHit(down), y = p ? +p.y.toFixed(3) : null; if (heights.size > 4000) heights.clear(); heights.set(id, y); return y; }
const settle = i => { if (i.kind === 'person' && !inStage([i.x, i.z])) { i.y = groundAt(i.x, i.z) ?? floorAt([i.x, i.z]) - S.stage.rise; return; } if (!i.auto) return; const under = S.items.filter(o => o !== i && o.kind === 'platform' && inside([i.x, i.z], poly(o))); i.y = i.kind === 'platform' ? 0 : Math.max(0, ...under.map(o => o.y + o.h)); };
function buildItems() { S.items.forEach(settle); wipe(itemsG); if (shapes.size > 150) { shapes.forEach((l, id) => { if (id.includes('hold')) { l.forEach(g => { KEEP.delete(g); g.dispose(); }); shapes.delete(id); } }); } S.items.forEach(i => itemsG.add(model(i))); }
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
let lamps = [], lightTags = [];
// 조명 모드에서 조명을 하나 고르면 그 조명만 밝게, 나머지와 작업등은 어둡게 보여 준다. 저장된 장면의 밝기는 바꾸지 않는다
let solo = true; const alone = () => solo && tab === 'light' && !!light(), workNow = () => (alone() ? Math.min(shown.work, 5) : shown.work) / 100 * 3;
const level = l => { const v = l.ch ? shown.lv[l.ch] || 0 : 0; return !alone() ? v : l.id === selL ? v || 80 : v * .12; };
// 빛줄기: 원뿔의 줄마다 바닥이나 벽에 닿는 곳까지 잇는다. 그래서 공중에서 잘린 면이 생기지 않는다
const probe = new THREE.Raycaster(), beams = new Map();
function firstHit(from, dir) { probe.set(from, dir); probe.near = .3; probe.far = 30; for (const h of probe.intersectObjects(solid, false)) { if (!h.face) continue; nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); return { p: h.point, d: h.distance, up: Math.abs(nrm.y) > .6 }; } return null; }
function beam(from, dir, a) { const key = [...from.toArray(), ...dir.toArray(), a].map(v => v.toFixed(3)).join(); if (beams.has(key)) return beams.get(key).clone(); const N = phone ? 24 : 40, u = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(dir, u), p = [0, 0, 0], ix = [], e = new THREE.Vector3();
  for (let k = 0; k < N; k++) { const f = k / N * Math.PI * 2; e.copy(dir).multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a) * Math.cos(f)).addScaledVector(v, Math.sin(a) * Math.sin(f)); const h = firstHit(from, e), d = h ? h.d : e.y < -.02 ? Math.min(30, (from.y + S.stage.rise) / -e.y) : 12; p.push(e.x * d, e.y * d, e.z * d); ix.push(0, k + 1, (k + 1) % N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); if (beams.size > 80) beams.clear(); beams.set(key, g); return g.clone(); }
function buildLights(keep) {
  wipe(lightsG); lamps = []; lightTags = []; const c = cue(); if (!keep) { fading = 0; shown = { work: c.work, lv: { ...c.lv } }; } hemi.intensity = workNow();
  const lit = l => Math.max(level(l), keep && l.ch ? c.lv[l.ch] || 0 : 0), shape = l => (alone() && l.id === selL ? 2 : 0) + (shutter(l) ? 1 : 0);
  const live = S.rig.filter(lit).sort((a, b) => shape(b) - shape(a) || power(b, lit(b)) - power(a, lit(a))).slice(0, 16), mapMax = phone ? 2 : 4, max = lite ? 0 : phone ? 1 : 4; let sh = 0;
  live.forEach(l => { const g = GEAR[l.type], s = new THREE.SpotLight(l.color, power(l, level(l)), 0, l.angle * Math.PI / 180, g[5], 2), m = shutter(l); s.position.set(...spotAt(l)); s.target.position.set(l.tx, l.ty, l.tz);
    if (sh < (m ? mapMax : max)) { sh++; s.castShadow = true; s.map = m; s.shadow.mapSize.setScalar(phone ? 512 : 1024); s.shadow.bias = -.002; s.shadow.normalBias = .03; s.shadow.camera.near = .2; s.shadow.camera.far = 40; } lightsG.add(s, s.target); lamps.push([l, s]); });
  if (!showGuides) return;
  S.rig.forEach(l => { const from = new THREE.Vector3(...spotAt(l)), to = new THREE.Vector3(l.tx, l.ty, l.tz), len = from.distanceTo(to) || .1, dir = to.clone().sub(from).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir), on = lit(l), a = l.angle * Math.PI / 180;
    const f = new THREE.Group(), R = l.type === 'big' ? .34 : l.type === 'par' ? .2 : l.type === 'ellip' ? .19 : .25, H = l.type === 'ellip' ? .62 : l.type === 'big' ? .42 : .32, body = l.id === selL ? '#c22b50' : '#2b2b30'; f.position.copy(from); f.quaternion.copy(q);
    part(f, ucyl, body, R, H, R, 0, H / 2 - .06, 0); part(f, ubox, body, R + .08, .03, .03, 0, H * .6, 0); if (l.type === 'fresnel' || l.type === 'big') [-1, 1].forEach(s => part(f, ubox, body, R * .9, .14, .012, 0, -.12, s * R * .55, s * -.35)); if (l.type === 'ellip') [-1, 1].forEach(s => { part(f, ubox, '#9a9aa0', .12, .012, .03, s * R * .7, .12, 0); part(f, ubox, '#9a9aa0', .03, .012, .12, 0, .12, s * R * .7); });
    const lens = new THREE.Mesh(ucyl, new THREE.MeshBasicMaterial({ color: on ? l.color : '#55555a' })); lens.scale.set(R * .9, .02, R * .9); lens.position.y = -.065; lens.userData.own = true; f.add(lens); f.traverse(o => { o.userData.light = l.id; o.castShadow = false; }); lightsG.add(f);
    if (l.bar === 3) { const st = new THREE.Group(), base = Math.abs(l.x) < G.w / 2 && inStage([l.x, l.z]) ? 0 : -S.stage.rise; part(st, ucyl, '#2b2b30', .035, l.y - base, .035, l.x, (l.y + base) / 2, l.z); part(st, ucyl, '#2b2b30', .5, .03, .5, l.x, base + .015, l.z); st.traverse(o => o.castShadow = false); lightsG.add(st); }
    if (tab !== 'light') return; lightTags.push({ p: from.clone().add(new THREE.Vector3(0, .3, 0)), t: l.ch ? l.ch[0] === 'M' ? l.ch[1] : '소' + l.ch[1] : '?', c: (l.ch ? l.ch[0] === 'M' ? 'main' : 'so' : 'bad') + (l.id === selL ? ' pick' : '') });
    if (on || l.id === selL) { const geo = beam(from, dir, a); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: l.color, transparent: true, opacity: l.id === selL ? clamp(.07 * Math.sqrt((1 - Math.cos(.42)) / (1 - Math.cos(a))), .03, .2) : .008, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.copy(from); m.userData.own = true; m.raycast = () => {}; lightsG.add(m); }
    if (l.id === selL) { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.RingGeometry(.16, .24, 32), new THREE.MeshBasicMaterial({ color: '#ff4d7a', depthTest: false, transparent: true })), d = new THREE.Mesh(new THREE.CircleGeometry(.4, 20), new THREE.MeshBasicMaterial({ color: '#ff4d7a', depthTest: false, transparent: true, opacity: .25 })); { const c = firstHit(from, dir); if (c && !inStage([l.tx, l.tz]) && c.up) g.position.copy(c.p).setY(c.p.y + .02); else g.position.set(l.tx, .02, l.tz); } [o, d].forEach(m => { m.rotation.x = -Math.PI / 2; m.renderOrder = 6; m.userData = { own: true, aim: l.id }; g.add(m); }); lightsG.add(g); } });
}
function goScene(id) { // 다음 장면으로 넘어가는 모습을 정한 시간만큼 보여 준다
  const from = JSON.parse(JSON.stringify(shown)); S.scene = id; const c = cue(), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : c.fade * 1000; shown = from; buildLights(true); const t0 = performance.now(), me = fading = Math.random() + 1;
  const step = now => { if (fading !== me) return; const k = T ? clamp((now - t0) / T, 0, 1) : 1, mix = (a, b) => a + (b - a) * k; shown = { work: mix(from.work, c.work), lv: Object.fromEntries(CH.map(q => [q, mix(from.lv[q] || 0, c.lv[q] || 0)])) }; hemi.intensity = workNow(); lamps.forEach(([l, s]) => s.intensity = power(l, level(l))); if (k < 1) { draw(); requestAnimationFrame(step); } else { buildLights(); draw(true); } }; requestAnimationFrame(step); }
let tags = [];
function buildGuides() {
  wipe(guideG); tags = []; const i = item(); if (!i) return;
  const line = (pts, c) => { const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, depthTest: false })); o.userData.own = true; o.renderOrder = 5; guideG.add(o); };
  const P = poly(i), y = i.y + .03; line([...P, P[0]].map(p => new THREE.Vector3(p[0], y, p[1])), '#ffffff');
  if (SHOW_SPACE) sides(i).forEach(s => { if (s.d < .03) return; const ok = s.d >= S.stage.pass, a = new THREE.Vector3(s.a[0], y, s.a[1]), b = new THREE.Vector3(s.b[0], y, s.b[1]); line([a, b], ok ? '#3fe0c5' : '#ff6b57'); tags.push({ p: a.clone().add(b).multiplyScalar(.5), t: fmt(s.d), ok }); });
}
function rebuild(what = 'all') { // 3D와 계산 결과를 상태에 맞춘다
  if (what === 'all') buildStage(); if (what === 'drag') { S.items.forEach(settle); itemsG.children.forEach((g, k) => g.position.set(S.items[k].x, S.items[k].y, S.items[k].z)); } else buildItems(); if (what !== 'drag') { if (SHOW_SPACE) paintFloor(); buildLights(); } buildGuides(); if (what !== 'drag') renderPanel(); else gapInfo(); draw(true);
}
let queued = false, shadows = true;
function draw(sh) { if (sh === true) shadows = true; if (!queued) { queued = true; requestAnimationFrame(frame); } }
let prev = 0;
function frame(t) { // 바뀐 것이 있을 때만 그린다: 가만히 두면 배터리를 쓰지 않는다
  queued = false; if (!renderer) return; ctl.update(); floorMesh.visible = SHOW_SPACE && showFloor && (camName === 'free' || camName === 'top') && tab !== 'light';
  roof.visible = cam.position.y < S.stage.h - .1 && camName !== 'door'; rig.visible = roof.visible || tab === 'light'; lightsG.children.forEach(o => { if (o.isGroup) o.visible = rig.visible; }); walls.forEach(q => q.g.visible = !(q.out && cam.position.y > S.stage.h - .1) && (cam.position.x - q.x) * q.nx + (cam.position.z - q.z) * q.nz > -.05); renderer.shadowMap.needsUpdate = shadows; shadows = false; renderer.toneMappingExposure = camName === 'door' ? 2.1 : 1.25; renderer.render(world, cam); placeTags();
  if (quality === 'auto' && !lite && t - prev < 250) { slow = t - prev > 45 ? slow + 1 : Math.max(0, slow - 1); if (slow > 25) { lite = true; setQuality(); toast('화면이 느려서 그림자를 끄고 가볍게 바꿨어요. 설정 탭에서 바꿀 수 있어요.'); } }
  prev = t;
}
function setQuality() { if (quality !== 'auto') lite = quality === 'lite'; renderer.setPixelRatio(lite ? Math.min(1, devicePixelRatio) : Math.min(devicePixelRatio, phone ? 1.5 : 2)); size(); buildLights(); draw(true); }
function placeTags() { placePop(); const L = $('labels'), v = new THREE.Vector3(), W = view.clientWidth, H = view.clientHeight, all = [...tags, ...lightTags]; while (L.children.length < all.length) L.append(document.createElement('span')); [...L.children].forEach((e, k) => { const g = all[k]; if (!g) return e.remove(); v.copy(g.p).project(cam); e.hidden = v.z > 1; e.textContent = g.t; e.className = g.c || (g.ok ? '' : 'bad'); e.style.transform = `translate(${(v.x + 1) * W / 2}px,${(1 - v.y) * H / 2}px) translate(-50%,-50%)`; }); }
function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
const CAMS = { free: '비스듬히', top: '위에서', front: '앞줄', back: '뒷줄', left: '왼쪽 끝 자리', right: '오른쪽 끝 자리', booth: '조명실', door: '메인 문 밖' };
// 시점을 부드럽게 옮긴다. 사용자가 직접 움직이기 시작하면 바로 멈춘다
let gliding = 0, home = null, follow = true;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function glide(pos, target, fov, done) {
  const me = ++gliding, p0 = cam.position.clone(), t0 = ctl.target.clone(), f0 = cam.fov, T = calm.matches ? 0 : 750; let start = 0; [...$('cams').querySelectorAll('[data-cam]')].forEach(b => b.setAttribute('aria-pressed', false));
  const step = now => { if (me !== gliding) return; start ||= now; const k = T ? clamp((now - start) / T, 0, 1) : 1, e = k * k * (3 - 2 * k); cam.position.lerpVectors(p0, pos, e); ctl.target.lerpVectors(t0, target, e); cam.fov = f0 + (fov - f0) * e; cam.updateProjectionMatrix(); draw(); if (k < 1) requestAnimationFrame(step); else done?.(); }; requestAnimationFrame(step);
}
const halt = () => { gliding++; };
// 주어진 점이 모두 화면에 들어오는 가장 가까운 자리. dir은 가운데에서 카메라로 가는 방향
const FOV = 45;
function frameUp(pts, dir) {
  const mid = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length), f = dir.clone().negate(), right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, f), ty = Math.tan(FOV * Math.PI / 360), tx = ty * cam.aspect;
  let d = 3; pts.forEach(p => { const v = p.clone().sub(mid), z = v.dot(f), y = v.dot(up); d = Math.max(d, Math.abs(v.dot(right)) / tx / .84 - z, y / ty / .7 - z, -y / ty / .82 - z); }); return { pos: mid.clone().addScaledVector(dir, d), target: mid, d };
}
const compass = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
// 달린 자리와 무대에 비친 빛이 함께 보이는 자리: 빛줄기를 옆에서 보고, 천장에 가리지 않게 위에서 내려다본다
function lightView(l) {
  const from = new THREE.Vector3(...spotAt(l)), to = new THREE.Vector3(l.tx, l.ty, l.tz), beam = to.clone().sub(from), len = beam.length() || .1, R = Math.min(3.5, Math.tan(l.angle * Math.PI / 180) * len + .3); beam.normalize();
  const pts = [from.clone().add(new THREE.Vector3(0, .55, 0)), from]; for (let k = 0; k < 8; k++) pts.push(new THREE.Vector3(to.x + Math.cos(k * Math.PI / 4) * R, 0, to.z + Math.sin(k * Math.PI / 4) * R));
  let best = null; for (let a = -65; a <= 65; a += 13) for (const e of [24, 32, 40]) { const dir = compass(a * Math.PI / 180, e * Math.PI / 180), v = frameUp(pts, dir), near = S.stage.h + .5 - v.pos.y; if (near > 0) v.pos.addScaledVector(dir, near / dir.y);
    const score = dir.clone().cross(beam).length() + .5 * dir.y + .25 * Math.cos(a * Math.PI / 180) - v.d * .02; if (!best || score > best.score) best = { ...v, score }; }
  return best;
}
const rigView = () => { const y = S.stage.lamp + .4, pts = [...G.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), ...BARS.flatMap(([z, len]) => [-1, 1].map(s => new THREE.Vector3(s * len / 2, y, z - G.d / 2)))]; return frameUp(pts, compass(0, .5)); };
const showLight = () => { if (!follow || tab !== 'light' || !cam) return; const l = light(), v = l ? lightView(l) : rigView(); camName = 'light'; glide(v.pos, v.target, FOV); };
// 조명 모드: 조명 도구만 남기고 물건은 고정한다. 나가면 들어오기 전 시점과 탭으로 돌아간다
function lightMode(on) {
  if (on === (tab === 'light') || !cam) return;
  if (on) { home = { tab, camName, pos: cam.position.clone(), target: ctl.target.clone(), fov: cam.fov }; tab = 'light'; sub = 'rig'; sel = null; pop = false; } else { tab = home?.tab || 'place'; selL = null; }
  dressMode(); $('panel').scrollTop = 0; buildLights(); buildGuides(); renderPanel(); draw(true);
  if (on) { const f = follow; follow = true; showLight(); follow = f; } else if (home) { const h = home; home = null; glide(h.pos, h.target, h.fov, () => { camName = h.camName; [...$('cams').querySelectorAll('[data-cam]')].forEach(b => b.setAttribute('aria-pressed', b.dataset.cam === h.camName)); draw(true); }); }
}
const HINT = matchMedia('(pointer:coarse)').matches ? ['물건을 눌러 고르고 끌어서 옮기세요. 빈 곳을 끌면 고개를 돌리고, 두 손가락으로 다가가요.', '조명을 누르면 그 빛이 보이는 자리로 옮겨 가요.'] : ['빈 곳 끌기: 둘러보기 · 휠: 다가가기 · W A S D: 이동 · Q E: 아래위 · Shift: 빠르게', '조명을 누르면 그 빛이 보이는 자리로 옮겨 가요. 빈 곳 끌기: 둘러보기 · 휠: 다가가기 · W A S D: 이동'];
function dressMode() { const on = tab === 'light'; document.body.classList.toggle('lighting', on); $('mode').hidden = on; $('tabs').hidden = on; $('lighthead').hidden = !on; $('hint').textContent = HINT[+on]; }
function look(name) {
  halt();
  camName = name; const { w, d } = G, { h, rise, gap, rows, step } = S.stage, row = name === 'back' ? rows - 1 : 0, R = G.R + gap + row * .9, a = name === 'left' ? -G.half * .93 : name === 'right' ? G.half * .93 : 0, t = new THREE.Vector3(0, name === 'free' ? 0 : h * .36, name === 'free' ? .3 : -.5);
  cam.fov = name === 'free' || name === 'top' || name === 'booth' ? 45 : 62; const need = (ww, hh) => Math.max(hh / 2, ww / 2 / cam.aspect) / Math.tan(cam.fov * Math.PI / 360);
  if (name === 'free') cam.position.set(.2, .5, .84).normalize().multiplyScalar(need(w * 1.02, h * 1.5) + d * .4).add(t);
  else if (name === 'top') { t.set(0, 0, 0); cam.position.set(0, need(w * 1.15, d * 1.25), .01); }
  else if (name === 'booth') { t.set(0, .7, -.5); cam.position.set(.62, sillY() + .5, hall(1).V[1] + 1.5); }
  else if (name === 'door') { const H = hall(1), p = H.go(H.M, 6.3, 1.3), q = H.go(H.M, .9, .7); cam.position.set(p[0], backFloor() + 1.5, p[1]); t.set(q[0], backFloor() + .45, q[1]); }
   else cam.position.set(Math.sin(a) * R, slope(R) + DECK - rise + 1.2, G.cz + Math.cos(a) * R);
  ctl.target.copy(t); cam.updateProjectionMatrix(); ctl.update(); [...$('cams').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.cam === name)); buildLights(); draw(true);
}
/* 캡처: 지금 보이는 3D 장면만(메뉴, 이름표, 선택 표시 없이) 그림으로 만든다 */
const shot = { url: '', blob: null, name: '', save: null };
if (window.claude?.use) window.claude.use('downloads').then(d => { shot.save = d; renderShot(); }, () => {});
function snap() {
  if (!renderer) return; const w = view.clientWidth, h = view.clientHeight, ratio = renderer.getPixelRatio(), hide = [guideG], swap = [];
  lightsG.children.forEach(o => { hide.push(...o.children.filter(q => q.userData.aim)); }); const plain = new THREE.MeshLambertMaterial({ color: '#2b2b30' });
  lightsG.traverse(o => { if (o.isMesh && selL && o.userData.light === selL && o.material.color?.getHexString() === 'c22b50') { swap.push([o, o.material]); o.material = plain; } });
  const c = document.createElement('canvas'), was = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
  try { renderer.setPixelRatio(clamp(1920 / Math.max(w, h), ratio, 4)); frame(performance.now()); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0); } // 그린 바로 뒤에 옮겨 담아야 검게 나오지 않는다
  finally { hide.forEach((o, k) => o.visible = was[k]); swap.forEach(([o, m]) => o.material = m); plain.dispose(); renderer.setPixelRatio(ratio); draw(); }
  c.toBlob(b => { if (!b) return toast('그림을 만들지 못했어요. 다시 눌러 주세요.'); if (shot.url) URL.revokeObjectURL(shot.url); const d = new Date(), two = v => String(v).padStart(2, '0');
    Object.assign(shot, { blob: b, url: URL.createObjectURL(b), name: `hakmaeul_${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.png` }); renderShot(); ($('shot').querySelector('.main') || $('shot').querySelector('button')).focus(); }, 'image/png');
}
const shotFile = () => new File([shot.blob], shot.name, { type: 'image/png' }), canSave = () => !window.claude?.use || !!shot.save, canSend = () => { try { return !window.claude?.use && matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [shotFile()] }); } catch { return false; } };
function renderShot() { const e = $('shot'); e.hidden = !shot.url; if (!shot.url) { e.innerHTML = ''; return; }
  e.innerHTML = `<div class="nh"><b>캡처</b>${btn('닫기', 'shotClose', '', 'class="quiet"')}</div><img src="${shot.url}" alt="지금 보이는 무대 그림"><div class="row">${canSave() ? btn('저장하기', 'shotSave', '', 'class="main"') : ''}${canSend() ? btn('보내기', 'shotSend') : ''}${btn('그림 복사', 'shotCopy')}</div><p class="note">${canSave() ? '저장이 안 되면 ' : ''}그림을 ${phone ? '길게 눌러' : '오른쪽 버튼으로 눌러'} 저장해도 돼요.</p>`; }
async function shotAct(a) {
  if (a === 'shotClose') { URL.revokeObjectURL(shot.url); shot.url = ''; shot.blob = null; renderShot(); $('snap').focus(); return; }
  try { if (a === 'shotSave') { if (shot.save) await shot.save.save({ filename: shot.name, data: shot.blob }); else { const l = document.createElement('a'); l.href = shot.url; l.download = shot.name; document.body.append(l); l.click(); l.remove(); } toast('그림을 저장했어요.'); }
    else if (a === 'shotSend') await navigator.share({ files: [shotFile()] });
    else if (a === 'shotCopy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': shot.blob })]); toast('그림을 복사했어요. 채팅에 붙여 넣으세요.'); }
  } catch (e) { if (e?.name !== 'AbortError' && a !== 'shotSend') { console.info(e); toast(a === 'shotSave' ? '저장하지 못했어요. 아래 안내대로 그림에서 바로 저장해 주세요.' : '여기서는 복사가 안 돼요. 그림에서 바로 저장해 주세요.'); } }
}
/* 시점 조작. 끌면 서 있는 자리에서 고개만 돌리고(잡은 곳이 마우스를 따라온다), 휠과 두 손가락 벌리기는 가리킨 곳으로 다가간다.
   바로 위에서 내려다볼 때는 지도처럼 밀어서 옮긴다. 마우스 오른쪽 버튼은 그 반대로 한다.
   target은 바라보는 곳, probe는 화면의 한 점이 향하는 방향과 거기 있는 물체까지의 거리 */
const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
// 극장에서 너무 멀리 나가지 않게 한다. 이미 밖에 있으면 더 멀어지는 것만 막아서 화면이 튀지 않는다
function shift(v) {
  const p = cam.position, keep = (at, by, a, b) => clamp(at + by, Math.min(a, at), Math.max(b, at)) - at;
  const d = new THREE.Vector3(keep(p.x, v.x, -25, 25), keep(p.y, v.y, -S.stage.rise + .3, 30), keep(p.z, v.z, -20, 35)); p.add(d); ctl.target.add(d); draw();
}
function lookAround(el, probe) {
  const LOW = -80 * Math.PI / 180, HIGH = 60 * Math.PI / 180, on = new Map(), turn = new THREE.Euler(0, 0, 0, 'YXZ'); let mode = '', from = null, depth = 8, spot = null;
  const me = { enabled: true, target: new THREE.Vector3(), update: () => cam.lookAt(me.target) };
  const pitch = () => turn.setFromQuaternion(cam.quaternion).x, depthAt = p => clamp(probe(p).far || cam.position.distanceTo(me.target), 1, 40);
  const perPx = () => 2 * Math.tan(cam.fov * Math.PI / 360) / el.clientHeight;
  // 화면 두 점 사이의 실제 각도만큼 돌려서, 가장자리를 잡아도 잡은 곳이 마우스에서 벗어나지 않는다
  const angle = (v, side, whole) => Math.atan((v - side - whole / 2) * perPx());
  const rotate = (a, b) => { const r = el.getBoundingClientRect(), x = pitch(), dx = angle(b.clientX, r.left, r.width) - angle(a.clientX, r.left, r.width), dy = angle(b.clientY, r.top, r.height) - angle(a.clientY, r.top, r.height); turn.x = clamp(x + dy, Math.min(LOW, x), HIGH); turn.y += dx / Math.max(.5, Math.cos(x)); turn.z = 0; const far = cam.position.distanceTo(me.target); me.target.copy(new THREE.Vector3(0, 0, -far).applyEuler(turn).add(cam.position)); draw(); };
  const slide = (dx, dy) => { const k = perPx() * depth; shift(new THREE.Vector3(-dx * k, dy * k, 0).applyQuaternion(cam.quaternion)); };
  // k배 거리가 되도록 가리킨 곳 쪽으로 옮긴다. 바라보는 방향은 그대로다
  const near = (hit, k) => { const go = clamp(hit.far * (1 - k), -6, Math.max(0, hit.far - .4)), y = cam.position.clone(); shift(hit.dir.clone().multiplyScalar(go)); hit.far -= cam.position.distanceTo(y) * Math.sign(go); const f = cam.getWorldDirection(new THREE.Vector3()); me.target.copy(cam.position).addScaledVector(f, clamp(hit.far, 1.5, 40)); };
  const mid = () => { const [a, b] = [...on.values()]; return { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2, gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 }; };
  const spotOf = p => { const h = probe(p); return { dir: h.dir, far: h.far || clamp(cam.position.distanceTo(me.target), 1.5, 40) }; };
  const begin = () => { if (on.size === 2) { from = mid(); spot = spotOf(from); depth = clamp(spot.far, 1, 40); mode = 'two'; } else if (on.size === 1) { from = [...on.values()][0]; const map = pitch() < LOW - .02; mode = (from.button === 2) !== map ? 'slide' : 'turn'; if (mode === 'slide') depth = depthAt(from); } else mode = ''; };
  const at = e => ({ clientX: e.clientX, clientY: e.clientY, button: on.get(e.pointerId)?.button ?? e.button, touch: e.pointerType !== 'mouse' });
  el.style.touchAction = 'none'; el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { if (!me.enabled || on.size > 1 || e.button === 1) return; halt(); on.set(e.pointerId, at(e)); el.setPointerCapture(e.pointerId); begin(); if (mode !== 'two') { from.wait = true; } });
  el.addEventListener('pointermove', e => { if (!on.has(e.pointerId)) return; const p = at(e); on.set(e.pointerId, p); if (!me.enabled || !mode) return;
    if (mode === 'two') { const m = mid(); slide(m.clientX - from.clientX, m.clientY - from.clientY); spot.dir = probe(m).dir; near(spot, from.gap / m.gap); depth = clamp(spot.far, 1, 40); from = m; return; }
    const dx = p.clientX - from.clientX, dy = p.clientY - from.clientY; if (from.wait && Math.hypot(dx, dy) < (p.touch ? 6 : 3)) return; if (mode === 'turn') rotate(from, p); else slide(dx, dy); from = p; });
  const end = e => { if (on.delete(e.pointerId)) begin(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  let rolled = null; el.addEventListener('wheel', e => { e.preventDefault(); if (!me.enabled) return; halt(); const d = clamp(e.deltaY * [1, 33, 400][e.deltaMode], -200, 200) * (e.ctrlKey ? 5 : 1);
    if (!rolled || e.timeStamp - rolled.t > 300 || Math.hypot(e.clientX - rolled.x, e.clientY - rolled.y) > 4) rolled = { ...spotOf(e), x: e.clientX, y: e.clientY }; rolled.t = e.timeStamp; near(rolled, Math.exp(clamp(d, -300, 300) * .0013)); }, { passive: false });
  return me;
}
function init3d() {
  renderer = new THREE.WebGLRenderer({ antialias: !phone || devicePixelRatio < 2, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  view.prepend(renderer.domElement); $('loading').remove(); world = new THREE.Scene(); world.background = new THREE.Color('#191013'); cam = new THREE.PerspectiveCamera(45, 1, .05, 200);
  hemi = new THREE.HemisphereLight('#ffffff', '#b7a096', 1); world.add(hemi); [stageG, itemsG, lightsG, guideG] = [0, 0, 0, 0].map(() => { const g = new THREE.Group(); world.add(g); return g; });
  const el = renderer.domElement, rc = new THREE.Raycaster(), pt = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(); let drag = null, down = null;
  const aim = e => { const b = el.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); rc.setFromCamera(pt, cam); };
  const hold = (o, e) => { if (e) aim(e); const v = new THREE.Vector3(o.x, o.y, o.z).project(cam); return { px: v.x - pt.x, py: v.y - pt.y, mx: pt.x, my: pt.y, x: o.x, z: o.z }; };
  const pick = () => { const h = rc.intersectObjects(itemsG.children, true)[0]; let o = h?.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id; };
  const grab = () => { const h = rc.intersectObjects(lightsG.children, true).filter(h => h.object.userData.aim || h.object.userData.light); return (h.find(q => q.object.userData.aim) || h[0])?.object.userData; };
  // 화면 조작보다 먼저 받아서, 물건을 잡았을 때는 시점이 돌지 않게 한다
  view.addEventListener('pointerdown', e => { if (e.target !== el || e.button) return; aim(e); down = [e.clientX, e.clientY];
    if (tab === 'light') { const h = grab(), l = h && S.rig.find(q => q.id === (h.aim || h.light)); if (!e.isPrimary || !l) return; halt(); const fresh = selL !== l.id; if (fresh) { selL = l.id; sub = 'rig'; buildLights(); renderPanel(); $('panel').scrollTop = 0; draw(true); } const p = h.aim ? [l.tx, l.ty, l.tz] : spotAt(l); plane.set(new THREE.Vector3(0, 1, 0), -p[1]); if (rc.ray.intersectPlane(plane, hit)) { drag = { dx: p[0] - hit.x, dz: p[2] - hit.z, id: e.pointerId, moved: false, l, aim: !!h.aim, fresh }; ctl.enabled = false; el.setPointerCapture(e.pointerId); } return; }
    const id = pick(); if (e.isPrimary && id && (e.pointerType === 'mouse' || id === sel)) { if (sel !== id) choose(id); const i = item(); halt(); drag = { ...hold(i), id: e.pointerId, moved: false }; ctl.enabled = false; el.setPointerCapture(e.pointerId); } }, true);
  el.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.moved && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) return; aim(e);
    if (drag.l) { if (!rc.ray.intersectPlane(plane, hit)) return; drag.moved = true; const l = drag.l, q = v => Math.round(v * 20) / 20, x = q(hit.x + drag.dx), z = q(hit.z + drag.dz); if (drag.aim) { l.tx = clamp(x, -G.w / 2, G.w / 2); l.tz = clamp(z, -G.d / 2, G.d / 2); } else if (l.bar < 3) l.x = clamp(x, -BARS[l.bar][1] / 2, BARS[l.bar][1] / 2); else { l.x = clamp(x, -9, 9); l.z = clamp(z, -5, 12); } buildLights(); draw(true); return; }
    const i = item(); if (!i) return; drag.moved = true; if (pop) { pop = false; renderPop(); }
    // 바닥에 닿은 점이 화면에서 마우스와 같은 만큼만 움직인다. 낮은 각도에서는 조금만 올려도 바닥에서 아주 멀어지므로 한 번에 가는 거리를 제한한다
    const o = new THREE.Vector3(drag.x, i.y, drag.z), H = el.clientHeight, unit = 2 * o.distanceTo(cam.position) * Math.tan(cam.fov * Math.PI / 360) / H, ux = (pt.x - drag.mx) * H * cam.aspect / 2, uy = (pt.y - drag.my) * H / 2, most = Math.hypot(ux, uy) * unit * 2; pt.x += drag.px; pt.y += drag.py; rc.setFromCamera(pt, cam); plane.set(new THREE.Vector3(0, 1, 0), -i.y);
    let vx, vz; if (rc.ray.intersectPlane(plane, hit)) { vx = hit.x - o.x; vz = hit.z - o.z; } else { const f = cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(f.x, f.z) || 1; vx = (f.x * uy * 2 - f.z * ux) * unit / l; vz = (f.z * uy * 2 + f.x * ux) * unit / l; }
    const far = Math.hypot(vx, vz), k = far > most ? most / far : 1, g = e.altKey ? .01 : .05, snap = v => +(Math.round(v / g) * g).toFixed(2), who = i.kind === 'person'; let x = o.x + vx * k, z = o.z + vz * k; if (!who) { x = clamp(x, -G.w / 2 - .5, G.w / 2 + .5); z = clamp(z, -G.d / 2 - .5, G.d / 2 + .5); }
    if (who && !inStage([x, z]) && groundAt(snap(x), snap(z)) === null) { Object.assign(drag, hold({ x: drag.x, y: i.y, z: drag.z }, e)); return; }
    const y = i.y, nx = snap(x), nz = snap(z); drag.x = x; drag.z = z; drag.mx = pt.x - drag.px; drag.my = pt.y - drag.py; if (nx !== i.x || nz !== i.z) { i.x = nx; i.z = nz; rebuild('drag'); } if (k < 1 || i.y !== y || !who) Object.assign(drag, hold({ x, y: i.y, z }, e)); });
  const up = e => { if (drag && e.pointerId === drag.id) { const m = drag.moved, l = drag.l, see = drag.fresh; drag = null; ctl.enabled = true; if (m) { commit(); rebuild('items'); } else if (!l && e.type === 'pointerup') { pop = true; renderPop(); } else if (see && e.type === 'pointerup') showLight(); } else if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { aim(e); if (tab === 'light') { if (selL) { selL = null; buildLights(); renderPanel(); draw(true); } } else { const id = pick() || null; choose(id); pop = !!id; renderPop(); } } down = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  ctl = lookAround(el, p => { aim(p); const h = rc.intersectObjects([itemsG, stageG], true).find(h => seen(h.object)); return { dir: rc.ray.direction.clone(), far: h ? h.distance : 0 }; });
  el.addEventListener('webglcontextlost', e => e.preventDefault()); el.addEventListener('webglcontextrestored', () => rebuild());
  new ResizeObserver(size).observe(view);
}

/* ---------- 패널 ---------- */
const num = (label, path, min, max, step, val) => `<label>${label}<input type="number" inputmode="decimal" id="${path.replace('.', '-')}" data-p="${path}" min="${min}" max="${max}" step="${step}" value="${+(+val).toFixed(2)}"></label>`;
const fill = (v, a, b) => clamp((v - a) / (b - a) * 100, 0, 100).toFixed(1) + '%';
const rng = (label, path, min, max, val, unit = '') => `<label><span>${label}</span> <output>${Math.round(val * 10) / 10}${unit}</output><input type="range" id="${path.replace('.', '-')}" data-p="${path}" data-u="${unit}" min="${min}" max="${max}" step="${max - min > 40 ? 1 : .1}" value="${val}" style="--v:${fill(val, min, max)}"></label>`;
const colr = (label, path, val) => `<label>${label}<input type="color" id="${path.replace('.', '-')}" data-p="${path}" value="${val}"></label>`;
const txt = (label, path, val) => `<label>${label}<input type="text" maxlength="40" id="${path.replace('.', '-')}" data-p="${path}" value="${esc(val)}"></label>`;
const btn = (t, act, arg = '', o = '') => `<button data-a="${act}" data-v="${arg}" ${o}>${t}</button>`;
// 크기 칸: 배우는 키와 성별, 나머지는 가로 세로 높이. pre로 오른쪽 메뉴와 작은 메뉴의 칸을 구분한다
const field = (h, pre) => pre ? h.replace(/id="item-/g, `id="${pre}-`) : h;
const sizeFields = (i, pre = '') => field(i.kind === 'person' ? num('키 (cm)', 'item.cm', 100, 220, 1, i.h * 100) : SOLID[i.kind] ? num(SOLID[i.kind], 'item.all', .05, 12, .1, i.w) : i.kind === 'cylinder' ? num('지름', 'item.dia', .05, 20, .1, i.w) + num('높이', 'item.h', .05, 12, .1, i.h) : num('가로', 'item.w', .05, 20, .1, i.w) + num('세로', 'item.d', .05, 20, .1, i.d) + num('높이', 'item.h', .05, 12, .1, i.h), pre);
const poseButtons = i => i.kind === 'person' ? `<h2>동작</h2><div class="poses">${Object.entries(POSES).map(([k, v]) => btn(v, 'pose', k, `aria-pressed="${(i.pose || 'stand') === k}"`)).join('')}</div>` : '';
const sexButtons = i => i.kind === 'person' ? `<div class="pair">${btn('남자', 'sex', 'm', `aria-pressed="${i.sex !== 'f'}"`)}${btn('여자', 'sex', 'f', `aria-pressed="${i.sex === 'f'}"`)}</div>` : '';
const SIGN = { left: '<path d="M4 5v5h5M4.6 10a8 8 0 1 1-.4 4.6"/>', right: '<path d="M20 5v5h-5M19.4 10a8 8 0 1 0 .4 4.6"/>', del: '<path d="M6 6l12 12M18 6L6 18"/>' }, sign = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGN[k]}</svg>`, named = t => `class="sign" title="${t}" aria-label="${t}"`;
const turnButtons = () => btn(sign('left'), 'turn', 15, named('왼쪽으로 돌리기')) + btn(sign('right'), 'turn', -15, named('오른쪽으로 돌리기'));
let pop = false; // 물건을 눌렀을 때 옆에 뜨는 작은 메뉴
function renderPop() { const e = $('pop'), i = item(); if (!i) pop = false; e.hidden = !pop; if (!pop) return; e.innerHTML = `<div class="bar1"><b>${esc(i.name)}</b>${turnButtons()}${btn(sign('del'), 'del', '', 'class="sign del" title="삭제" aria-label="삭제"')}</div><div class="f">${sizeFields(i, 'pop')}</div>${i.kind === 'person' ? `<div class="who2">${sexButtons(i)}<select id="pop-pose" data-p="item.pose" aria-label="동작">${Object.entries(POSES).map(([k, v]) => `<option value="${k}" ${i.pose === k ? 'selected' : ''}>${v}</option>`).join('')}</select>${wearDots(i)}</div>` : ''}`; placePop(); }
function placePop() { const i = item(), e = $('pop'); if (!pop || !i || !cam) return; const v = new THREE.Vector3(i.x, i.y + i.h, i.z).project(cam), W = view.clientWidth, H = view.clientHeight, w = e.offsetWidth, h = e.offsetHeight, x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2, up = y - h - 14; e.style.visibility = v.z > 1 ? 'hidden' : ''; e.style.transform = up >= 60 ? `translate(${clamp(x - w / 2, 8, Math.max(8, W - w - 8))}px,${up}px)` : `translate(${clamp(x + 50 + w > W ? x - w - 50 : x + 50, 8, Math.max(8, W - w - 8))}px,${clamp(y, 8, Math.max(8, H - h - 8))}px)`; }
let sizes = false, exact = false; // 숫자 칸은 평소에 접어 둔다: 극장 치수, 고른 물건의 위치
const folder = (label, act, on) => `<div class="row">${btn(label, act, on ? '' : '1', `aria-expanded="${on}"`)}</div>`;
const sizePanel = () => { const s = S.stage, f = (l, k, a, b, st = .05) => num(l, 'stage.' + k, a, b, st, s[k]); return `<h2>도면의 치수 (미터)</h2><p class="temp">앞 폭 <b>${G.w.toFixed(2)}</b> · 전체 깊이 <b>${G.d.toFixed(2)}</b> · 앞 직선까지 <b>${G.line.toFixed(2)}</b> · 바닥 <b>${G.area.toFixed(1)}㎡</b></p>
    <div class="f">${f('뒷벽 한 면', 'wall', 1, 20)}${f('무대각(°)', 'ang', 60, 170, 1)}${f('옆 꺾인 폭', 'notch', 0, 3)}${f('옆날개 길이', 'wing', .1, 5)}${f('둥근 앞부분', 'arc', .05, 4)}</div>
    <h2>SketchUp 파일의 높이 (미터)</h2><div class="f">${f('벽 높이', 'h', .5, 12)}${f('무대 단 높이', 'rise', 0, 2)}</div>
    <h2>사진을 보고 어림한 임시값</h2><p class="note">실제로 재서 맞춰 주세요.</p><div class="f">${f('조명 거는 높이', 'lamp', 2, 12, .1)}${f('첫 줄까지 거리', 'gap', .5, 10, .1)}${f('객석 줄 수', 'rows', 1, 20, 1)}${f('줄마다 높아지는 높이', 'step', 0, .6)}${f('왼쪽 가벽 높이', 'ph', 0, 6, .1)}${f('가벽 뒤 공간 폭', 'pw', .6, 3)}${f('뒤 모서리에서 나가는 문까지', 'exit', 0, 5)}${f('메인 문이 들어간 깊이', 'deep', 1.4, 5, .1)}${f('계단 디딤판 수', 'treads', 0, 8, 1)}</div>
    ${SHOW_SPACE ? `<h2>지나갈 폭</h2>${num('이보다 좁으면 빨간색', 'stage.pass', .3, 2, .05, s.pass)}<p class="note">0.6m는 한 사람이 지나가는 정도로 잡은 값이에요. 의상이 크거나 소품을 들고 지나가면 늘려 주세요.</p>` : ''}`; };
/* 배우 대형 */
const REACH = .52, safe = (p, m) => inStage(p) && edgeD(p) >= m;
let cast = { n: 8, mix: 'mix' }, shelf = 'things', limits = { key: '' };
const people = () => S.items.filter(i => i.kind === 'person'), things = () => S.items.filter(i => i.kind !== 'person'), team = () => S.items.filter(i => i.team);
function dress(k, sex) { const h = TALL[sex][(k * 3 + (k / 7 | 0)) % 7], [, color, pants] = WEAR[k % WEAR.length]; return mk('person', 0, 0, 0, { sex, h, w: +(h * .5 / 1.7).toFixed(3), d: +(h * .3 / 1.7).toFixed(3), color, pants, pose: 'stand' }); }
const SHOULDER = .6; // 두 사람 사이의 가장 좁은 간격(m). 어깨 폭보다 넓어서 몸이 겹치지 않는다
function openSpots() { const block = S.items.filter(i => i.kind !== 'person' && i.kind !== 'platform' && i.y < 1.9).map(poly), solo = people().filter(i => !i.team), out = [], X = G.w / 2, Z = G.d / 2, away = (p, P) => !inside(p, P) && P.every((a, k) => segD(p, a, P[(k + 1) % P.length])[0] > .36);
  for (let x = -X; x <= X; x += .15) for (let z = -Z; z <= Z; z += .15) { const p = [x, z]; if (safe(p, .4) && block.every(P => away(p, P)) && solo.every(i => Math.hypot(i.x - x, i.z - z) > .75)) out.push(p); } return out; }
function scatter(free, n, gap, old, rnd) { const got = old.filter(Boolean).map(p => [p.x, p.z]), a = free.slice(), fits = p => got.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) >= gap), pts = []; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
  const need = n - got.length; for (const p of a) { if (pts.length >= need) break; if (fits(p)) { got.push(p); pts.push(p); } } if (pts.length < need) return null; return Array.from({ length: n }, (_, k) => { if (old[k]) return { x: old[k].x, z: old[k].z, r: old[k].r, pose: 'stand' }; const p = pts.pop(); return { x: p[0], z: p[1], r: Math.floor(rnd() * 360) - 180, pose: 'stand' }; }); }
const FORMS = {
  // 자유롭게: 무대 위 아무 데나, 아무 방향으로. 벽과 가구, 따로 놓은 배우를 피하고 서로 붙지 않게 둔다. 자리가 모자라면 간격만 조금씩 줄인다
  spread: ['자유롭게', (l, keep = []) => { const free = openSpots(), old = l.map((_, k) => keep[k] || null); for (let gap = 1.5; gap > SHOULDER - .001; gap -= .07) for (let t = 0; t < 4; t++) { const p = scatter(free, l.length, gap, old, Math.random); if (p) return p; } return null; }],
  // 단체사진: 작은 사람이 앞, 큰 사람이 뒤. 줄마다 반 칸씩 엇갈리고, 줄이 둘 이상이고 7명이 넘으면 앞줄은 바닥에 앉는다
  photo: ['단체사진', l => { const N = l.length, order = l.map((_, k) => k).sort((a, b) => l[a].h - l[b].h);
    for (let rows = N < 6 ? 1 : N < 14 ? 2 : N < 26 ? 3 : 4; rows <= 6; rows++) { const sit = rows > 1 && N >= 7, size = Array.from({ length: rows }, () => 0); let left = N; if (sit) { size[0] = Math.max(2, Math.round(N / rows * .8)); left -= size[0]; } for (let r = sit ? 1 : 0, m = rows - r; r < rows; r++, m--) { size[r] = Math.floor(left / m); left -= size[r]; }
      const off = [0]; for (let r = 1; r < rows; r++) { const half = v => Math.abs(((v % 1) + 1) % 1 - .5) < .01; off[r] = half((off[r - 1] + size[r - 1] / 2) - size[r] / 2) ? 0 : off[r - 1] > 0 ? off[r - 1] - .5 : off[r - 1] + .5; } const mean = off.reduce((a, b) => a + b, 0) / rows;
      for (let z0 = 1 + rows * .3; z0 > -2.5; z0 -= .1) { const out = []; let k = 0; size.forEach((m, r) => { for (let c = 0; c < m; c++, k++) { const low = sit && !r, x = (c - (m - 1) / 2 + off[r] - mean) * (low ? .84 : .64), z = z0 - r * .72 - (sit && r ? .12 : 0) + x * x * .012; out[order[k]] = { x, z, r: Math.round(-x * 2.2), pose: low ? 'floor' : 'stand' }; } }); if (out.every(p => safe([p.x, p.z], p.pose === 'floor' ? .5 : .3))) return out; } } return null; }],
  // 불나비: 원 안쪽을 보고 옆 사람과 손을 잡는다. 두 사람 사이 거리는 두 사람 팔이 닿는 거리의 합이라 손이 맞닿는다
  moth: ['불나비', l => { const N = l.length; if (N < 3) return null; const D = l.map(i => REACH * i.h / 1.7), rings = ringList(), at = (e, q) => [Math.sin(q) * e.a, e.z + Math.cos(q) * e.b];
    const walk = e => { const qs = [0]; let q = 0; for (let i = 0; i < N; i++) { const s = D[i] + D[(i + 1) % N], p = at(e, q); let a = 0, b = Math.PI; if (Math.hypot(at(e, q + b)[0] - p[0], at(e, q + b)[1] - p[1]) < s) return [qs, 99]; for (let k = 0; k < 30; k++) { const m = (a + b) / 2, t = at(e, q + m); Math.hypot(t[0] - p[0], t[1] - p[1]) < s ? a = m : b = m; } q += b; if (i < N - 1) qs.push(q); } return [qs, q]; };
    const ring = t => { if (t <= 1) return { a: rings[0].a * t, b: rings[0].b * t, z: rings[0].z }; const k = Math.min(rings.length - 2, Math.floor(t - 1)), u = t - 1 - k, A = rings[k], B = rings[k + 1]; return { a: A.a + (B.a - A.a) * u, b: A.b + (B.b - A.b) * u, z: A.z + (B.z - A.z) * u }; };
    let hi = .1; while (hi <= rings.length && walk(ring(hi))[1] > 2 * Math.PI) hi += .05; if (hi > rings.length) return null; let lo = hi - .05; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; walk(ring(m))[1] > 2 * Math.PI ? lo = m : hi = m; } const e = ring(hi), P = walk(e)[0].map(q => at(e, q));
    return P.map((p, i) => { const to = j => { const v = [P[j][0] - p[0], P[j][1] - p[1]], d = Math.hypot(...v); return [v[0] / d, v[1] / d]; }, a = (i + 1) % N, b = (i + N - 1) % N, u = to(a), v = to(b); let f = [u[0] + v[0], u[1] + v[1]]; const m = Math.hypot(...f); f = m < .02 ? [0, e.z - p[1] > 0 ? 1 : -1] : [f[0] / m, f[1] / m]; const nextLeft = u[0] * f[1] - u[1] * f[0] > 0, meet = j => +(.88 * (l[i].h + l[j].h) / 2 / l[i].h).toFixed(3);
      return { x: p[0], z: p[1], r: +(Math.atan2(f[0], f[1]) * 180 / Math.PI).toFixed(1), pose: 'hold', fine: true, hold: [+clamp(Math.asin(clamp(u[0] * f[0] + u[1] * f[1], -1, 1)) * 180 / Math.PI, 0, 66).toFixed(1), meet(nextLeft ? a : b), meet(nextLeft ? b : a)] }; }); }] };
// 무대에 들어가는 고리들: 가장 큰 원에서 시작해 옆으로 넓어지는 타원까지. 가장자리에서 40cm 안쪽
let ringMemo = { key: '' };
function ringList() { const key = JSON.stringify(G.pts); if (ringMemo.key === key) return ringMemo.list; const ok = (a, b, z) => { for (let k = 0; k < 40; k++) { const q = k * Math.PI / 20; if (!safe([Math.sin(q) * a, z + Math.cos(q) * b], .4)) return false; } return true; };
  const best = (a, max) => { let top = null; for (let z = -G.d / 2 + 1; z < G.d / 2; z += .15) { let lo = 0, hi = max; if (!ok(a || .3, .3, z)) continue; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; ok(a || m, m, z) ? lo = m : hi = m; } if (!top || lo > top.b + .01) top = { a: a || lo, b: lo, z }; } return top; };
  const list = [best(0, 5)]; for (let a = list[0].a + .2; a < 9; a += .2) { const e = best(a, a); if (!e || e.b < .9) break; list.push(e); } if (list.length < 2) list.push(list[0]); ringMemo = { key, list }; return list; }
function most(kind) { if (kind === 'spread') { const block = S.items.filter(i => i.kind !== 'person' || !i.team).map(i => [i.kind, i.x, i.z, i.w, i.d, i.r, i.y]), key = JSON.stringify([G.pts, block]); if (most.key !== key) { let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, free = openSpots(); let n = MAXCAST; while (n > 1 && !scatter(free, Math.ceil(n * 1.1), SHOULDER, [], rnd)) n--; most.key = key; most.n = n; } return most.n; }
  const key = JSON.stringify(G.pts); if (limits.key !== key) limits = { key }; if (limits[kind]) return limits[kind]; let lo = 3, hi = MAXCAST + 1; const fake = n => Array.from({ length: n }, (_, k) => ({ h: 1.8 })); while (hi - lo > 1) { const m = (lo + hi) >> 1; FORMS[kind][1](fake(m)) ? lo = m : hi = m; } return limits[kind] = lo; }
function lineUp(kind, remix, stay) { // 전에 만든 대형만 새로 짜고, 따로 놓은 배우는 건드리지 않는다
  const old = team(), solo = people().length - old.length, room = Math.min(most(kind), MAXITEMS - (S.items.length - old.length)), least = kind === 'moth' ? 3 : 1; let note = '';
  if (cast.n > room) { cast.n = room; note = `${FORMS[kind][0]}${kind === 'moth' ? '는' : kind === 'photo' ? '은' : kind === 'spread' ? ' 서면' : ''} 무대에 ${room}명까지 설 수 있어요.`; } if (cast.n < least) { cast.n = least; note = '불나비는 세 명부터 만들 수 있어요.'; }
  const l = Array.from({ length: cast.n }, (_, k) => old[k] && !remix ? old[k] : { ...dress(k, cast.mix === 'mix' ? (k % 2 ? 'f' : 'm') : cast.mix), ...(old[k] ? { id: old[k].id } : {}) }), spots = FORMS[kind][1](l, stay && old[0]?.team === kind ? old : []); if (!spots) return toast('이 무대 크기에는 이 대형이 들어가지 않아요.');
  const fresh = l.map((i, k) => { const { x, z, r, pose, hold = null, fine } = spots[k], q = v => +v.toFixed(fine ? 3 : 2); return { ...i, x: q(x), z: q(z), r, pose, hold, team: kind, auto: true }; }), gone = new Set(old.map(i => i.id)); S.items = [...S.items.filter(i => !gone.has(i.id)), ...fresh]; sel = null; pop = false; commit(); rebuild('items'); toast(note || (solo ? `${cast.n}명이 섰어요. 따로 놓은 배우 ${solo}명은 그대로 뒀어요.` : `${cast.n}명이 섰어요.`)); }
const DOTS = { spread: [[8, 10], [22, 6], [36, 12], [14, 21], [29, 24], [41, 25]], photo: [[10, 9], [20, 9], [30, 9], [40, 9], [15, 18], [25, 18], [35, 18], [20, 27], [30, 27]], moth: Array.from({ length: 10 }, (_, k) => [25 + Math.cos(k * .6283) * 15, 17 + Math.sin(k * .6283) * 12]) };
const wearDots = i => `<div class="wear">${WEAR.map(([t, a, b], k) => `<button data-a="wear" data-v="${k}" title="${t}" aria-label="옷 색: ${t}" aria-pressed="${i.color === a && i.pants === b}" style="--a:${a};--b:${b}"></button>`).join('')}</div>`;
const castPanel = () => { const all = people(), now = team()[0]?.team, top = now ? most(now) : MAXCAST; return `<div class="count"><h2 id="cast-t">몇 명</h2>${btn('−', 'castN', -1, `aria-label="한 명 줄이기" ${cast.n > 1 ? '' : 'disabled'}`)}<output id="cast-n">${cast.n}</output>${btn('+', 'castN', 1, `aria-label="한 명 늘리기" ${cast.n < top ? '' : 'disabled'}`)}</div><input type="range" id="cast-range" aria-labelledby="cast-t" min="1" max="${top}" value="${cast.n}">
    <div class="pair">${[['mix', '섞어서'], ['m', '남자만'], ['f', '여자만']].map(([k, t]) => btn(t, 'castMix', k, `aria-pressed="${cast.mix === k}"`)).join('')}</div>
    <h2>대형</h2><div class="forms">${Object.entries(FORMS).map(([k, [t]]) => `<button data-a="form" data-v="${k}" aria-pressed="${now === k}"><svg viewBox="0 0 50 34" aria-hidden="true">${DOTS[k].map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`).join('')}</svg>${t}<small>최대 ${most(k)}명</small></button>`).join('')}</div>
    <h2>한 명씩 놓기</h2><div class="cast">${thing('person:m')}${thing('person:f')}</div><p class="note">배우는 끌어서 객석과 통로로도 옮길 수 있어요.</p>${all.length ? `<div class="foot"><p class="note">배우 ${all.length}명</p>${btn('배우 모두 치우기', 'castClear', '', 'class="quiet"')}</div>` : ''}`; };
// 물건 메뉴: 종류별로 묶고, 그림은 icons.webp 한 장에 차례대로 들어 있다
const ICONS = ['person:m', 'person:f', 'wall', 'doorwall', 'windowwall', 'table', 'chair', 'stool', 'sofa', 'bed', 'shelf', 'bench', 'platform', 'stairs', 'box', 'tree', 'lamp', 'cube', 'cuboid', 'cylinder', 'ball'];
const SHELF = [['도형', ['cube', 'cuboid', 'cylinder', 'ball']], ['벽', ['wall', 'doorwall', 'windowwall']], ['가구', ['table', 'chair', 'stool', 'sofa', 'bed', 'shelf', 'bench', 'lamp']], ['무대 장치와 소품', ['platform', 'stairs', 'box', 'tree']]];
const icon = k => `<i class="pic" style="background-position-x:${(ICONS.indexOf(k) / (ICONS.length - 1) * 100).toFixed(3)}%"></i>`, iconOf = i => icon(i.kind === 'person' ? `person:${i.sex === 'f' ? 'f' : 'm'}` : i.kind);
const thing = k => btn(`${icon(k)}<span>${{ 'person:m': '남자 배우', 'person:f': '여자 배우' }[k] || KINDS[k][0]}</span>`, 'add', k);
const PANELS = {
  place() { const i = item(); return i ? `<div class="top">${btn(i.kind === 'person' ? '배우 목록' : '물건 목록', 'none', '', 'class="back"')}</div><div class="who">${iconOf(i)}<div><h2>${esc(i.name)}</h2><p>${i.kind === 'person' ? `키 ${Math.round(i.h * 100)}cm` : SOLID[i.kind] ? `${SOLID[i.kind]} ${fmt(i.w)}` : i.kind === 'cylinder' ? `지름 ${fmt(i.w)}, 높이 ${fmt(i.h)}` : `${fmt(i.w)} × ${fmt(i.d)} × ${fmt(i.h)}`}</p></div></div>${SHOW_SPACE ? '<div id="gaps"></div>' : ''}${sexButtons(i)}${poseButtons(i)}${i.kind === 'person' ? `<h2>옷 색</h2>${wearDots(i)}` : ''}
    <div class="acts">${turnButtons()}${btn('복제', 'copy')}${btn('삭제', 'del')}</div>
    ${folder(exact ? '숫자 접기' : '크기와 위치를 숫자로 고치기', 'exact', exact)}${exact ? `<h2>크기와 위치 (미터)</h2><div class="f">${sizeFields(i)}${num('각도(°)', 'item.r', -360, 360, 5, i.r)}${num('좌우 (가운데 0)', 'item.x', -20, 20, .05, i.x)}${num('앞뒤 (객석 쪽 +)', 'item.z', -20, 20, .05, i.z)}${i.kind === 'person' ? '' : num('바닥에서 높이', 'item.y', 0, 12, .1, i.y)}</div>` : ''}<div class="f">${colr(i.kind === 'person' ? '윗옷 색' : '색', 'item.color', i.color)}${i.kind === 'person' ? colr('바지 색', 'item.pants', i.pants || PANTS) : ''}</div>
    ${txt('이름', 'item.name', i.name)}${i.kind === 'wall' ? `<div class="row">${btn('그림 붙이기', 'pic', 'item')}${i.img ? btn('그림 떼기', 'unpic', 'item') : ''}</div>` : ''}`
    : `<div class="pair">${btn('물건', 'shelf', 'things', `aria-pressed="${shelf === 'things'}"`)}${btn('배우', 'shelf', 'cast', `aria-pressed="${shelf === 'cast'}"`)}</div>` + (shelf === 'cast' ? castPanel() : `${SHELF.map(([t, l]) => `<h2>${t}</h2><div class="things">${l.map(thing).join('')}</div>`).join('')}${SHOW_SPACE ? '<h2>남는 공간</h2><div id="gaps"></div>' : ''}<div class="foot"><p class="note">${things().length ? `놓은 물건 ${things().length}개` : '누르면 무대에 놓여요.'}</p>${things().length ? btn('물건 모두 치우기', 'clearThings', '', 'class="quiet"') : ''}</div>`); },
  stage() { const s = S.stage, off = same => same ? 'disabled' : ''; return `<h2>뒷벽</h2><div class="pair">${btn('원목 벽', 'cloth', '', `aria-pressed="${!s.cloth}"`)}${btn('검은 천', 'cloth', '1', `aria-pressed="${s.cloth}"`)}</div><div class="tint">${s.cloth ? '<span></span>' : colr('벽 색', 'stage.back', s.back)}${btn('원목 벽 기본값으로', 'plainWall', '', off(!s.cloth && s.back === PLAN.back))}</div>
    <h2>무대 바닥</h2><div class="pair">${btn('나무 바닥', 'floorDark', '', `aria-pressed="${!s.dark}"`)}${btn('한 가지 색', 'floorDark', '1', `aria-pressed="${s.dark}"`)}</div><div class="tint">${s.dark ? colr('칠할 색', 'stage.paint', s.paint) : colr('나무 색', 'stage.floor', s.floor)}${btn('나무 바닥 기본값으로', 'plainFloor', '', off(!s.dark && s.floor === PLAN.floor && s.paint === PLAN.paint))}</div>${s.dark ? '<p class="note">나무 무늬 없이 고른 색으로만 칠해요.</p>' : ''}
    <h2>무대 앞면</h2><div class="pair">${btn('나무 앞면', 'front', '', `aria-pressed="${!s.front}"`)}${btn('검은 천', 'front', '1', `aria-pressed="${s.front}"`)}</div>`; },
  light() { return sub === 'cue' ? cuePanel() : light() ? lampPanel(light()) : rigPanel(); },
  dim: () => dimPanel(),
  save() { return `<div class="top">${btn('닫기', 'gear', '', 'class="back"')}</div>`+`<h2>저장</h2><p>바꾼 내용은 이 기기의 브라우저에 자동으로 저장돼요. 다른 사람에게는 보이지 않아요.</p>
    <h2>부원과 나누기</h2><div id="shared"></div>
    <div class="row">${btn('내 배치 코드 복사', 'export', '', 'class="main"')}</div><label for="code">받은 코드로 열기</label><div class="put"><input id="code" autocomplete="off" spellcheck="false" placeholder="HM1-…">${btn('열기', 'import')}</div><p class="note">코드를 채팅으로 보내면 받은 사람이 여기에 붙여넣어 열 수 있어요. 직접 올린 그림은 함께 가지 않아요.</p>
    <h2>화면 속도</h2><div class="pair">${[['auto', '자동'], ['lite', '가볍게'], ['high', '선명하게']].map(([k, t]) => btn(t, 'quality', k, `aria-pressed="${quality === k}"`)).join('')}</div><p class="note">느리면 ‘가볍게’를 고르세요. 그림자를 끄고 해상도를 낮춰요.</p>
    ${SHOW_SPACE ? `<label class="chk"><input type="checkbox" id="c-floor" data-c="floor" ${showFloor ? 'checked' : ''}>바닥에 지나갈 수 있는 곳 표시</label>` : ''}
    <h2>보이는 것</h2><label class="chk"><input type="checkbox" id="c-gag" data-c="gag" ${gagOn ? 'checked' : ''}>메인 문 밖에 누워 있는 사람</label>
    <h2>극장 치수</h2>${folder(sizes ? '치수 숫자 접기' : '치수를 숫자로 고치기', 'sizes', sizes)}${sizes ? sizePanel() : ''}
    <h2>처음으로</h2><div class="row">${btn('무대 비우기', 'clear')}${btn('초기화하기', 'reset')}</div><p class="note">무대 비우기는 물건과 배우만 치워요. 초기화하기는 조명, 색, 치수까지 모두 처음 상태로 돌려요. 둘 다 ‘되돌리기’로 돌아올 수 있어요.</p><p class="note">배우 모델: MakeHuman(CC0, 누구나 자유롭게 쓸 수 있는 모델)을 고쳐서 썼어요.</p>`; } };
const swatch = l => { const own = GELS.some(g => g[1] === l.color); return `<div class="gels">${GELS.map(([t, c]) => `<button data-a="gel" data-v="${c}" aria-label="${t}" title="${t}" aria-pressed="${l.color === c}" style="--c:${c}"></button>`).join('')}<label class="any${own ? '' : ' on'}" title="다른 색" style="--c:${own ? 'conic-gradient(#ff5a4a,#ffd84a,#4fd06a,#4aa8ff,#a45cff,#ff5a4a)' : l.color}"><input type="color" id="light-color" data-p="light.color" value="${l.color}" aria-label="다른 색 고르기"></label></div>`; };
function warn(l) { const w = []; if (!l.ch) w.push('채널이 없어서 켜지지 않아요.'); if (l.bar === 2 && l.ch[0] === 'M') w.push('3번 바튼은 메인 디머로 켤 수 없어요. 소디머 채널을 골라 주세요.'); return w.map(x => `<p class="bad">${x}</p>`).join(''); }
// 접어 두는 칸: 펼친 상태를 기억해서 화면을 다시 그려도 그대로 둔다
const opened = new Set(), fold = (id, title, body, side = '') => `<details data-d="${id}" ${opened.has(id) ? 'open' : ''}><summary><span>${title}</span>${side}</summary><div>${body}</div></details>`;
const viewOptions = () => `<label class="chk"><input type="checkbox" id="c-follow" data-c="follow" ${follow ? 'checked' : ''}>고른 조명으로 시점 옮기기</label><label class="chk"><input type="checkbox" id="c-solo" data-c="solo" ${solo ? 'checked' : ''}>고른 조명만 밝게 보기</label><label class="chk"><input type="checkbox" id="c-guide" data-c="guides" ${showGuides ? 'checked' : ''}>조명 기구 표시</label>`;
const CAUTION = '<p class="note care">실제 밝기와 퍼지는 정도는 화면과 다를 수 있어요. 조명은 안전핀까지 걸고, 설치는 선생님이나 극장 담당자와 꼭 확인하세요.</p>';
const lampOrder = () => [...S.rig].sort((p, q) => p.bar - q.bar || p.x - q.x), sideText = x => Math.abs(x) < .05 ? '가운데' : `${x < 0 ? '왼쪽' : '오른쪽'} ${Math.abs(x).toFixed(1)}m`;
let adding = false, editing = false; // 조명 고르기 칸과 장면 고치기 칸을 펼쳤는지
function rigPanel() {
  const c = cue(), row = q => { const v = Math.round(q.ch ? c.lv[q.ch] || 0 : 0); return `<li><button data-a="light" data-v="${q.id}"><i style="--c:${q.color}" class="${v ? 'lit' : ''}"></i><span>${esc(q.name)}<small>${sideText(q.x)} · <em class="${q.ch ? '' : 'bad'}">${chName(q.ch)}</em></small></span><b>${v ? v + '%' : '꺼짐'}</b></button></li>`; };
  return `<button data-a="adding" data-v="${adding ? '' : 1}" class="wide" aria-expanded="${adding}">${adding ? '닫기' : '조명 달기'}</button>${adding ? `<div class="gear">${Object.entries(GEAR).map(([k, g]) => btn(`${g[0].replace(/ \(.*/, '')}<small>${g[1]}W</small>`, 'lightAdd', k)).join('')}</div><p class="note">2번 바튼에 달려요. 단 뒤에 끌어서 옮길 수 있어요.</p>` : ''}
    <p class="now">‘${esc(c.name)}’ 장면의 밝기예요.</p>${S.rig.length ? BAR_NAMES.map((b, k) => { const a = lampOrder().filter(q => q.bar === k); return a.length ? `<h2>${b.replace(/ \((.*)\)/, '<small>$1</small>')}</h2><ul class="pick">${a.map(row).join('')}</ul>` : ''; }).join('') : '<p class="note">아직 달린 조명이 없어요. 위에서 하나 고르거나, 아래 ‘한꺼번에 바꾸기’에서 기본 조명을 달아 보세요.</p>'}
    <div class="folds">${fold('all', '한꺼번에 바꾸기', `<div class="row">${btn('기본 조명 달기', 'rigBasic')}${btn('모두 떼기', 'rigClear')}${btn('설치 목록 복사', 'rigList')}</div><p class="note">기본 조명은 무대를 여섯 구역으로 나눠 비춰요. 장면도 예시로 바뀌지만 ‘되돌리기’로 돌아올 수 있어요.</p><textarea id="sheet" rows="6" aria-label="설치 목록" readonly hidden></textarea>`)}${fold('view', '보기 설정', viewOptions())}</div>${CAUTION}`; }
function lampPanel(l) {
  const g = GEAR[l.type], half = l.bar < 3 ? BARS[l.bar][1] / 2 : 9, c = cue(), mates = l.ch ? onCh(l.ch).length - 1 : 0, all = lampOrder(), at = all.indexOf(l) + 1, v = l.ch ? c.lv[l.ch] || 0 : 0;
  return `<div class="top">${btn('목록', 'light', '', 'class="back"')}<span>${at} / ${all.length}</span>${btn('이전', 'lampStep', -1, 'aria-label="이전 조명"')}${btn('다음', 'lampStep', 1, 'aria-label="다음 조명"')}</div>
    <div class="who"><i style="--c:${l.color}" class="lit"></i><div><h2>${esc(l.name)}</h2><p>${g[0]} ${g[1]}W · ${BAR_NAMES[l.bar].replace(/ \(.*/, '')} ${sideText(l.x)}</p></div></div>${warn(l)}
    ${l.ch ? rng(`밝기<small>‘${esc(c.name)}’ 장면</small>`, 'lv.' + l.ch, 0, 100, v, '%').replace(/<output>.*?<\/output>/, pct('lv.' + l.ch, v, chName(l.ch))) + (mates ? `<p class="note">${chName(l.ch)}에 함께 꽂힌 조명 ${mates}대도 같이 바뀌어요.</p>` : '') + (!v && solo ? '<p class="note">이 장면에서는 꺼져 있어서 80%로 미리 보여 드려요.</p>' : '') : ''}
    <h3>색</h3>${swatch(l)}${l.type === 'par' ? '' : rng('빛 넓이<small>좁을수록 진하고 넓을수록 연해요</small>', 'light.angle', g[2], g[3], l.angle, '°')}
    <div class="acts">${btn('다시 보기', 'lightSee')}${btn('복제', 'lightCopy')}${btn('떼기', 'lightDel')}</div>
    <div class="folds">${fold('aim', '위치와 방향', `<p class="note">화면에서 조명을 끌면 바튼을 따라 움직이고, 바닥의 분홍 동그라미를 끌면 비추는 곳이 바뀌어요.</p>${rng('좌우 위치', 'light.x', -half, half, l.x, 'm')}${l.bar === 3 ? rng('앞뒤 위치', 'light.z', -G.d / 2, 12, l.z, 'm') + rng('높이', 'light.y', .1, 3.5, l.y, 'm') : ''}${rng('비추는 곳 좌우', 'light.tx', -G.w / 2, G.w / 2, l.tx, 'm')}${rng('비추는 곳 앞뒤', 'light.tz', -G.d / 2, G.d / 2, l.tz, 'm')}`)}
    ${l.type === 'ellip' ? fold('cut', '빛 모양', `<label>고보 (은박지 모양)<select id="light-gobo" data-p="light.gobo">${Object.entries(GOBOS).map(([k, t]) => `<option value="${k}" ${k === l.gobo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${rng('왼쪽 깎기', 'light.cl', 0, 90, l.cl, '%')}${rng('오른쪽 깎기', 'light.cr', 0, 90, l.cr, '%')}${rng('위쪽 깎기', 'light.ct', 0, 90, l.ct, '%')}${rng('아래쪽 깎기', 'light.cb', 0, 90, l.cb, '%')}<p class="note">무대에 비친 모양이 기준이에요. 실제 엘립은 반대로 움직여서, 왼쪽을 깎으려면 오른쪽 셔터를 넣어요.</p>`) : ''}
    ${fold('plug', '기기와 채널', `<div class="f"><label>기기<select id="light-type" data-p="light.type">${Object.entries(GEAR).map(([k, q]) => `<option value="${k}" ${k === l.type ? 'selected' : ''}>${q[0]}</option>`).join('')}</select></label><label>다는 곳<select id="light-bar" data-p="light.bar">${BAR_NAMES.map((b, k) => `<option value="${k}" ${k === l.bar ? 'selected' : ''}>${b}</option>`).join('')}</select></label><label>채널<select id="light-ch" data-p="light.ch"><option value="">채널 없음</option>${CH.map(q => `<option value="${q}" ${q === l.ch ? 'selected' : ''}>${chName(q)}</option>`).join('')}</select></label>${txt('이름', 'light.name', l.name)}</div><p class="note">${l.ch ? (l.ch[0] === 'M' ? 'U자 코드로 꽂아요. ' : '가정용 코드로 꽂아요. ') : ''}${l.bar < 2 ? `가장 가까운 콘센트는 ${chName(outlet(l.bar, l.x))}이에요. 다른 채널에 꽂아도 돼요.` : ''}${l.type === 'par' ? ' 소파는 조리개가 없어서 빛 넓이를 바꿀 수 없어요.' : ''}</p>`, `<small>${chName(l.ch)}</small>`)}${fold('view', '보기 설정', viewOptions())}</div>`; }
function meter(c) { const s = load(c, 'S'), m = load(c, 'M'), k = s > SO_MAX ? 'bad' : ''; return `<p>메인 디머 <b>${m.toLocaleString()}W</b></p><p>소디머 <b class="${k}">${s.toLocaleString()}W</b> / 권장 ${SO_LIMIT.toLocaleString()}W 안팎</p><div class="bar ${k}"><i style="width:${Math.min(100, s / SO_LIMIT * 100)}%"></i></div>${s > SO_MAX ? '<p class="bad">소디머에 한 번에 켜기에는 전력이 너무 커요. 채널을 나눠 켜거나 메인 디머로 옮겨 주세요.</p>' : s > SO_LIMIT ? '<p class="note">권장값을 조금 넘어요. 조명을 하나 줄이면 더 안전해요.</p>' : ''}`; }
const watts = c => { const a = load(c, 'S'); return a > SO_MAX ? '<span class="bad">소디머 전력 초과</span>' : a > SO_LIMIT ? '<span class="bad">소디머 여유 적음</span>' : `소디머 ${a.toLocaleString()}W`; };
// 퍼센트 숫자는 눌러서 직접 적을 수 있다. 엔터나 바깥을 누르면 적용된다
const pct = (path, v, label) => `<span class="pct"><input type="number" inputmode="numeric" id="${path.replace('.', '-')}-n" data-p="${path}" min="0" max="100" step="1" value="${Math.round(v)}" aria-label="${label} 밝기 퍼센트">%</span>`;
const fader = (label, more, path, v, dots) => `<label class="fader"><span><em>${dots.map(d => `<i style="--c:${d}"></i>`).join('')}${label}</em><small>${more}</small></span><input type="range" id="${path.replace('.', '-')}" data-p="${path}" data-u="%" min="0" max="100" step="1" value="${v}" style="--v:${fill(v, 0, 100)}">${pct(path, v, label)}</label>`;
const chFaders = (c, more = a => a.length > 1 ? `${esc(a[0].name)} 외 ${a.length - 1}대` : esc(a[0].name), kind = '') => CH.filter(q => q.startsWith(kind) && onCh(q).length).map(q => { const a = onCh(q); return fader(chName(q), more(a), 'lv.' + q, c.lv[q] || 0, [...new Set(a.map(l => l.color))].slice(0, 3)); }).join('') || (kind ? '' : '<p class="note">채널에 연결된 조명이 없어요. ‘조명’에서 먼저 달아 주세요.</p>');
// 디머: 조명 모드에 들어가지 않고 지금 장면의 밝기만 조절한다. 조명 모드의 장면 밝기와 같은 값이다
const whereLit = a => { const at = l => (l.tz < -.55 ? '뒤 ' : '') + (l.tx < -.9 ? '왼쪽' : l.tx > .9 ? '오른쪽' : '중앙'), w = [...new Set(a.map(at))]; return `${w.length > 2 ? '여러 곳' : w.join(', ')} · ${a.length}대`; };
function dimPanel() { const c = cue(), M = chFaders(c, whereLit, 'M'), S2 = chFaders(c, whereLit, 'S');
  return `<div class="chips" role="group" aria-label="장면">${S.scenes.map((x, k) => btn(`${k + 1} ${esc(x.name)}`, 'scene', x.id, `aria-pressed="${x === c}"`)).join('')}</div>
    <div class="line"><h2>무대등</h2>${btn('모두 끄기', 'dark', '', 'class="plain"')}</div>${fader('무대 LED등', '전체 조명', 'cue.work', c.work, [])}
    ${M ? `<h2>메인디머</h2>${M}` : ''}${S2 ? `<h2>소디머</h2>${S2}` : ''}${M || S2 ? '' : '<p class="note">채널에 연결된 조명이 없어요. ‘조명 모드’에서 먼저 달아 주세요.</p>'}
    <p class="note">바꾼 밝기는 ‘${esc(c.name)}’ 장면에 바로 저장되고, 조명 모드에서도 똑같이 보여요. 잘못 바꿨으면 ‘되돌리기’를 누르세요.</p>`; }
function cuePanel() {
  const c = cue(), i = S.scenes.indexOf(c), end = S.scenes.length - 1;
  const row = (x, k) => `<li class="${x === c ? 'on' : ''}"><button data-a="scene" data-v="${x.id}" ${x === c ? 'aria-current="true"' : ''}><b>${k + 1}</b><span>${esc(x.name)}</span><small>${x.fade ? `${x.fade}초에 걸쳐` : '바로'}</small></button>${x === c ? btn(editing ? '닫기' : '편집', 'editing', editing ? '' : 1, `class="more" aria-expanded="${editing}"`) : ''}${x === c && editing ? `<div class="edit"><div class="f">${txt('이름', 'cue.name', x.name)}${num('바뀌는 시간(초)', 'cue.fade', 0, 20, .5, x.fade)}</div><div class="acts">${btn('위로', 'sceneMove', -1, k ? '' : 'disabled')}${btn('아래로', 'sceneMove', 1, k < end ? '' : 'disabled')}${btn('복제', 'sceneAdd')}${btn('삭제', 'sceneDel', '', end ? '' : 'disabled')}</div></div>` : ''}</li>`;
  return `<div class="go">${btn('이전', 'step', -1, `aria-label="이전 장면" ${i ? '' : 'disabled'}`)}${btn(i < end ? `다음<small>${esc(S.scenes[i + 1].name)}</small>` : '마지막 장면', 'step', 1, `class="main" ${i < end ? '' : 'disabled'}`)}</div>
    <ol class="scenes">${S.scenes.map(row).join('')}</ol><button data-a="sceneNew" class="plain">장면 추가</button>
    <div class="line"><h2>밝기</h2>${btn('모두 끄기', 'dark', '', 'class="plain"')}</div>${fader('무대 LED등', '전체 조명', 'cue.work', c.work, [])}${chFaders(c)}
    <div class="folds">${fold('watt', '전력', `<div id="meter">${meter(c)}</div><p class="note">채널을 조금만 올려도 조명의 소비 전력을 전부 더한 값이에요. 메인 디머의 한도는 기본서에 없어서 합계만 보여요.</p>`, `<small id="watts">${watts(c)}</small>`)}</div>${S.rig.filter(l => c.lv[l.ch] > 0).length > 16 ? '<p class="note">화면에는 밝은 조명 16대까지만 그려요.</p>' : ''}${CAUTION}`; }
function sheet() { const cnt = {}; S.rig.forEach(l => cnt[l.type] = (cnt[l.type] || 0) + 1); return ['[조명 설치 목록]', Object.entries(cnt).map(([k, v]) => `${GEAR[k][0]} ${v}대`).join(', '), ...BAR_NAMES.flatMap((b, k) => { const a = S.rig.filter(l => l.bar === k).sort((p, q) => p.x - q.x); return a.length ? ['', b, ...a.map(l => `- ${l.name} (${GEAR[l.type][0]} ${watt(l)}W): ${Math.abs(l.x) < .03 ? '가운데' : `가운데에서 ${l.x < 0 ? '왼쪽' : '오른쪽'} ${Math.abs(l.x).toFixed(1)}m`}, ${chName(l.ch)}${l.ch ? `, ${l.ch[0] === 'M' ? 'U자' : '가정용'} 코드` : ''}${l.color === GELS[0][1] ? '' : `, 젤라틴 ${(GELS.find(g => g[1] === l.color) || [l.color])[0]}`}${l.gobo ? `, 고보 ${GOBOS[l.gobo]}` : ''}`)] : []; }), '', '[장면]', ...S.scenes.map(c => `- ${c.name}: ${CH.filter(q => c.lv[q] > 0 && onCh(q).length).map(q => `${chName(q)} ${Math.round(c.lv[q])}%`).join(', ') || '모두 꺼짐'} (소디머 ${load(c, 'S')}W)`)].join('\n'); }
function gapInfo() {
  const g = $('gaps'); if (!g) return; const i = item(), pass = S.stage.pass;
  if (i) { const bad = problems().filter(p => p[2] === i.id && !/m$/.test(p[1]) || p[0].endsWith('↔ ' + i.name) && p[1] === '겹침'); g.innerHTML = `<ul>${sides(i).map(s => `<li><span>${s.name} · ${esc(s.to)}까지</span><b class="${s.d >= pass ? 'ok' : 'bad'}">${s.d < 0 ? '밖으로 나감' : s.d < .03 ? '붙어 있음' : fmt(s.d)}</b></li>`).join('')}${bad.map(p => `<li class="bad"><span>${esc(p[0])}</span><b>${p[1]}</b></li>`).join('')}</ul><p class="note"><b class="ok">초록</b>은 지나갈 수 있고, <b class="bad">빨강</b>은 ${fmt(pass)}보다 좁아요.</p>`; return; }
  const p = problems(), all = G.area; g.innerHTML = `<p class="big">${free.toFixed(1)}㎡</p><p>무대 바닥 ${all.toFixed(1)}㎡ 가운데 비어 있는 넓이예요. ${narrow >= .1 ? `이 중 약 ${narrow.toFixed(1)}㎡는 좁아서 사람이 들어가기 어려워요(바닥의 빨간 부분).` : ''}</p>${p.length ? `<h2>좁거나 겹친 곳</h2><ul>${p.slice(0, 12).map(q => `<li><span>${esc(q[0])}</span><b class="bad">${q[1]}</b></li>`).join('')}</ul>${p.length > 12 ? `<p class="note">외 ${p.length - 12}곳</p>` : ''}` : '<p class="ok">좁거나 겹친 곳이 없어요.</p>'}`;
}
function renderPanel() { document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab)); $('gear').setAttribute('aria-pressed', tab === 'save'); $('panel').classList.toggle('desk', tab === 'light' || tab === 'dim'); const top = $('panel').scrollTop; document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === sub)); $('panel').innerHTML = PANELS[tab](); $('panel').scrollTop = top; if (tab === 'save') renderShared(); gapInfo(); renderPop(); trail(); }
function choose(id) { if (id === sel && (!id || tab === 'place')) return; sel = id; pop = false; if (id && tab !== 'place') tab = 'place'; buildLights(); buildGuides(); renderPanel(); if (id) $('panel').scrollTop = 0; draw(true); }
/* 배치 나누기: 기본값과 다른 것만 골라 압축해서 짧은 코드로 만든다 */
const SHORT = { kind: 'k', type: 'k', name: 'n', color: 'c', auto: 'a', angle: 'a', sex: 's', pose: 'p', pants: 'q', team: 't', hold: 'o', bar: 'b', work: 'w', fade: 'f', lv: 'l' };
const tidy = v => typeof v === 'number' ? +v.toFixed(3) : v;
const slim = (o, base, keep, skip) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !skip.includes(k) && (k === keep || JSON.stringify(tidy(v)) !== JSON.stringify(base[k]))).map(([k, v]) => [SHORT[k] || k, tidy(v)]));
const wide = (o, names) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [names.find(q => SHORT[q] === k) || k, v]));
const ITEM = ['kind', 'name', 'color', 'auto', 'sex', 'pose', 'pants', 'team', 'hold'], LAMP = ['type', 'name', 'color', 'angle', 'bar'], CUE = ['name', 'work', 'fade', 'lv'];
const blank = (o = {}) => clean({ stage: {}, items: [], rig: [], scenes: [], ...o });
function pack(o) {
  const st = blank().stage, items = o.items.map(i => slim(i, blank({ items: [{ kind: i.kind }] }).items[0], 'kind', ['id', 'img'])), rig = l => l.map(q => slim(q, blank({ rig: [{ type: q.type }] }).rig[0], 'type', ['id'])), cues = l => l.map(q => slim(q, blank({ scenes: [{}] }).scenes[0], '', ['id']));
  const out = { v: 2, s: slim(o.stage, st, '', ['backImg', 'fun']), i: items }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), R = rig(o.rig), C = cues(o.scenes), at = o.scenes.findIndex(c => c.id === o.scene);
  if (!same(R, rig(basicRig()))) out.r = R; if (!same(C, cues(basicScenes()))) out.c = C; if (at > 0) out.a = at; return out;
}
function unpack(o) {
  if (!o || typeof o !== 'object') return null; if (o.stage) return clean(o); // stage가 있으면 예전의 긴 코드
  if (!o.s || !Array.isArray(o.i)) return null; const [rig0, cues0] = o.v === 2 ? [basicRig, basicScenes] : [olderRig, olderScenes], list = (a, names) => a.map(q => wide(q, names)), scenes = (Array.isArray(o.c) ? list(o.c, CUE) : cues0()).map((c, k) => ({ ...c, id: k }));
  return clean({ stage: wide(o.s, []), items: list(o.i, ITEM), rig: Array.isArray(o.r) ? list(o.r, LAMP) : rig0(), scenes, scene: o.a || 0 });
}
async function squeeze(bytes, Way, max = 4e6) { const rd = new Blob([bytes]).stream().pipeThrough(new Way('deflate-raw')).getReader(), out = []; let size = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; size += value.length; if (size > max) { rd.cancel(); throw Error('too big'); } out.push(value); } return new Uint8Array(await new Blob(out).arrayBuffer()); }
async function toCode(o) { let b = new TextEncoder().encode(JSON.stringify(pack(o))), head = 'HM0-'; try { b = await squeeze(b, CompressionStream); head = 'HM1-'; } catch {} let t = ''; b.forEach(c => t += String.fromCharCode(c)); return head + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function fromCode(text) { // 앞뒤에 다른 말이 붙어 있어도 코드만 찾아 읽는다
  text = String(text).trim(); try { const m = text.match(/HM([01])-([\w-]+)/); if (!m || text[0] === '{') return unpack(JSON.parse(text)); let b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (m[1] === '1') b = await squeeze(b, DecompressionStream); return unpack(JSON.parse(new TextDecoder().decode(b))); } catch { return null; }
}
async function openCode(text, name) { if (!String(text).trim()) return toast('받은 코드를 먼저 붙여넣어 주세요.'); const o = await fromCode(text); if (!o) return toast(name ? '이 배치는 열 수 없어요.' : '코드를 읽지 못했어요. 처음부터 끝까지 복사했는지 확인해 주세요.'); S = o; sel = selL = null; commit(); rebuild(); look(CAMS[camName] ? camName : 'free'); toast(`${name ? `‘${name}’ 배치를` : '배치를'} 열었어요. ‘되돌리기’를 누르면 전 배치로 돌아가요.`); }
async function copyCode() { const made = toCode(S), done = () => toast('코드를 복사했어요. 채팅에 붙여넣어 보내세요.');
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': made.then(t => new Blob([t], { type: 'text/plain' })) })]); return done(); } catch {}
  const t = await made; try { await navigator.clipboard.writeText(t); done(); } catch { const e = $('code'); if (e) { e.value = t; e.select(); } toast('아래 칸에 코드를 골라 두었어요. 직접 복사해 주세요.'); } }
/* 함께 쓰는 목록: 사람마다 문서 하나(plans/자기 id)에만 쓸 수 있어서 남의 배치를 덮어쓰거나 지울 수 없다 */
const board = { state: 'wait', list: [], me: null, can: false, ask: '', busy: false, name: '' }; let boardDb = null;
const plansOf = d => (Array.isArray(d?.list) ? d.list : []).filter(p => p && typeof p.i === 'string' && typeof p.n === 'string' && typeof p.c === 'string').slice(0, 30).map(p => ({ i: p.i, n: p.n.slice(0, 40), c: p.c, t: +p.t || 0 }));
/* Cloudflare에 올린 사이트는 로그인 없이 자기 서버(worker)의 /api에 저장한다. Claude 페이지에서는 API가 비어 있다 */
const API = document.documentElement.dataset.api || '';
const mineKeys = () => store.get(KEY + '-mine') || {};
async function call(path, method = 'GET', body) { const r = await fetch(API + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(12000) }), d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(d.error || 'fail'), { status: r.status, say: d.error }); return d; }
async function pullPlans() { try { const keys = mineKeys(), d = await call('/plans'); board.list = d.plans.map(p => ({ ...p, by: keys[p.i] ? 'me' : '' })); board.state = 'on'; } catch { if (board.state !== 'on') board.state = 'late'; } renderShared(); }
async function pullNotes() { try { const keys = mineKeys(); notes.list = (await call('/notes')).notes.map(m => ({ ...m, by: keys[m.i] ? 'me' : '' })); notes.state = 'on'; } catch { if (notes.state !== 'on') notes.state = 'late'; } renderNotes(); }
async function openBoard() {
  if (API) { board.me = 'me'; board.can = true; pullPlans(); pullNotes(); return; }
  const say = st => { board.state = st; renderShared(); }; let late = setTimeout(() => { if (board.state === 'wait') say('late'); }, 10000);
  try { const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db) return say('none');
    boardDb = db; board.me = await user?.id() || null; board.can = !!board.me && (await user.isOwner() || await user.canEdit() || await user.can('data.write') === true);
    notes.owner = !!board.me && await user.isOwner(); db.collection('guest').onSnapshot(q => { notes.list = q.docs.flatMap(d => notesOf(d.data()).map(m => ({ ...m, by: d.id }))).sort((a, b) => b.t - a.t).slice(0, 300); notes.state = 'on'; renderNotes(); }, e => console.warn(e));
    db.collection('plans').onSnapshot(q => { board.list = q.docs.flatMap(d => plansOf(d.data()).map(p => ({ ...p, by: d.id }))).sort((a, b) => b.t - a.t).slice(0, 200); if (!q.metadata.fromCache || board.list.length) { clearTimeout(late); say('on'); } }, () => { clearTimeout(late); say('none'); });
  } catch { say('none'); } finally { if (board.state === 'none') clearTimeout(late); }
}
function renderShared() { const e = $('shared'); if (!e) return; const on = board.state === 'on', typing = document.activeElement?.id === 'plan-name', when = t => t ? new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '';
  const row = (p, k) => `<li><span><b>${esc(p.n)}</b><small>${esc(when(p.t))}${p.by === board.me ? ' · 내가 올림' : ''}</small></span>${board.ask === p.i && p.by === board.me ? btn('정말 지우기', 'planDrop', k, 'class="del"') + btn('취소', 'planKeep') : btn('열기', 'planOpen', k) + (p.by === board.me ? btn('지우기', 'planDel', k) : '')}</li>`;
  const html = board.state === 'none' ? '<p class="note">Claude에 로그인하고 열면 함께 쓰는 배치 목록이 여기에 보여요. 아래 코드는 로그인하지 않아도 쓸 수 있어요.</p>' : board.state === 'wait' ? '<p class="note">함께 쓰는 목록을 불러오고 있어요…</p>' : !on ? '<p class="note">목록을 아직 불러오지 못했어요. 아래 코드로 주고받을 수 있어요.</p>'
    : (board.can ? `<label for="plan-name">지금 배치를 목록에 올리기</label><div class="put"><input id="plan-name" maxlength="40" autocomplete="off" placeholder="예: 1막 거실">${btn(board.busy ? '올리는 중' : '올리기', 'planPut', '', `class="main" ${board.busy ? 'disabled' : ''}`)}</div>` : '') + (board.list.length ? `<ul class="plans">${board.list.map(row).join('')}</ul>` : '<p class="note">아직 올린 배치가 없어요.</p>') + (API ? '<p class="note">이 사이트를 여는 사람은 누구나 이 목록을 보고 배치를 올릴 수 있어요. 지우기는 올린 기기에서만 돼요.</p>' : `<p class="note">이 페이지를 열 수 있고 Claude에 로그인한 사람은 목록을 모두 볼 수 있어요. ${board.can ? '지우기는 내가 올린 것만 돼요.' : '목록에 올리려면 이 페이지의 편집 권한이 필요해요. 대신 아래 코드로 보내세요.'}</p>`);
  if (e._html === html) return; e._html = html; const a = document.activeElement, pos = typing ? a.selectionStart : 0; e.innerHTML = html; const f = $('plan-name'); if (f) { f.value = board.name; f.oninput = () => board.name = f.value; f.onkeydown = q => { if (q.key === 'Enter' && !q.isComposing) putPlan(); }; if (typing) { f.focus(); f.setSelectionRange(pos, pos); } }
}
/* 의견 남기기: 방명록처럼 누구나 남기고 모두가 본다. 지우기는 내가 남긴 글만 된다. 글은 항상 글자로만 보여 준다 */
const notes = { open: false, state: 'wait', owner: false, list: [], busy: false, ask: '', sent: false, name: '', text: '' };
const notesOf = d => (Array.isArray(d?.list) ? d.list : []).filter(m => m && typeof m.m === 'string' && typeof m.i === 'string').slice(0, 50).map(m => ({ i: m.i, n: String(m.n || '').slice(0, 20), m: m.m.slice(0, 500), t: +m.t || 0 }));
function renderNotes() { const b = $('note-btn'), e = $('note'); b.setAttribute('aria-expanded', notes.open); b.dataset.n = notes.list.length ? Math.min(99, notes.list.length) : ''; e.hidden = !notes.open; if (!notes.open) return; const f = document.activeElement?.id, at = document.activeElement?.selectionStart;
  const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '', can = !!API || !!boardDb && board.can;
  e.innerHTML = `<div class="nh"><b>의견 남기기</b>${btn('닫기', 'noteClose', '', 'class="quiet"')}</div>${notes.sent ? `<p>보냈어요. 고마워요!</p>${btn('하나 더 쓰기', 'noteMore')}` : `<label for="note-name">이름</label><input id="note-name" maxlength="20" autocomplete="off"><label for="note-text">내용</label><textarea id="note-text" maxlength="500" rows="4"></textarea>${can ? btn(notes.busy ? '보내는 중' : '보내기', 'noteSend', '', `class="main" ${notes.busy ? 'disabled' : ''}`) + '<p class="note">남긴 글과 이름은 모두에게 보여요.</p>' : `${btn('복사하기', 'noteCopy', '', 'class="main"')}<p class="note">지금은 여기서 바로 보낼 수 없어요. 복사해서 단톡방에 붙여 넣어 주세요.</p>`}`}${notes.state === 'on' ? `<h2>남긴 의견 ${notes.list.length}개</h2>${notes.list.length ? `<ul>${notes.list.map((m, k) => `<li><small>${esc(m.n || '이름 없음')} · ${esc(when(m.t))}</small><p>${esc(m.m)}</p>${!(m.by && m.by === board.me || notes.owner) ? '' : notes.ask === m.by + m.i ? btn('정말 지우기', 'noteDrop', k, 'class="del"') + btn('취소', 'noteKeep') : btn('지우기', 'noteDel', k, 'class="quiet"')}</li>`).join('')}</ul>` : '<p class="note">아직 없어요. 첫 의견을 남겨 보세요.</p>'}` : ''}`;
  for (const [id, k] of [['note-name', 'name'], ['note-text', 'text']]) { const q = $(id); if (!q) continue; q.value = notes[k]; q.oninput = () => notes[k] = q.value; if (f === id) { q.focus(); q.setSelectionRange(at, at); } } }
async function sendNote() { const n = notes.name.trim(), m = notes.text.trim(); if (!n || !m) { $(n ? 'note-text' : 'note-name')?.focus(); return toast(n ? '내용을 적어 주세요.' : '이름을 적어 주세요.'); } if (notes.busy) return; notes.busy = true; renderNotes();
  if (API) { try { const d = await call('/notes', 'POST', { n, m }); store.set(KEY + '-mine', { ...mineKeys(), [d.i]: d.key }); notes.text = ''; notes.sent = true; pullNotes(); } catch (e) { console.warn(e); toast(e.say || '보내지 못했어요. 적은 글은 그대로 있으니 잠시 뒤에 다시 눌러 주세요.'); } notes.busy = false; return renderNotes(); }
  try { const ref = boardDb.doc('guest/' + board.me), snap = await ref.get(); if (snap.metadata.fromCache) throw Error('offline'); const list = notesOf(snap.data()); if (list.length >= 50) toast('한 사람이 50개까지 남길 수 있어요.'); else { await ref.set({ list: [...list, { i: uid(), n, m, t: Date.now() }] }); notes.text = ''; notes.sent = true; } } catch (e) { console.warn(e); toast('보내지 못했어요. 적은 글은 그대로 있으니 잠시 뒤에 다시 눌러 주세요.'); } notes.busy = false; renderNotes(); }
async function dropNote(m) { if (!m) return; notes.ask = ''; if (API) { try { await call('/notes/' + m.i, 'DELETE', { key: mineKeys()[m.i] || '' }); const k = mineKeys(); delete k[m.i]; store.set(KEY + '-mine', k); } catch (e) { toast(e.say || '지우지 못했어요. 잠시 뒤에 다시 해 주세요.'); } return pullNotes(); } try { const ref = boardDb.doc('guest/' + m.by), snap = await ref.get(); if (snap.metadata.fromCache) throw Error('offline'); await ref.set({ list: notesOf(snap.data()).filter(q => q.i !== m.i) }); } catch (e) { console.warn(e); toast('지우지 못했어요. 잠시 뒤에 다시 해 주세요.'); } renderNotes(); }
function noteAct(a, v) { if (a === 'noteClose') { notes.open = false; $('note-btn').focus(); } else if (a === 'noteMore') notes.sent = false; else if (a === 'noteSend') return sendNote(); else if (a === 'noteDel') { const m = notes.list[v]; notes.ask = m.by + m.i; } else if (a === 'noteKeep') notes.ask = ''; else if (a === 'noteDrop') return dropNote(notes.list[v]);
  else if (a === 'noteCopy') { if (!notes.text.trim()) return toast('내용을 적어 주세요.'); const t = `[학마을 소극장 의견] ${notes.name.trim() || '이름 없음'}: ${notes.text.trim()}`; navigator.clipboard?.writeText(t).then(() => toast('복사했어요. 단톡방에 붙여 넣어 주세요.'), () => { $('note-text').select(); toast('글을 골라 두었어요. 직접 복사해 주세요.'); }); return; } renderNotes(); }
$('note-btn').onclick = () => { notes.open = !notes.open; notes.sent = false; renderNotes(); if (notes.open && !phone) $('note-name')?.focus(); };
$('note').addEventListener('click', e => { const q = e.target.closest('[data-a]'); if (q && !q.disabled) noteAct(q.dataset.a, q.dataset.v); }); $('note').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') noteAct('noteClose'); });
async function mine(change) { // 내 문서만 새로 읽어서 고쳐 쓴다
  const ref = boardDb.doc('plans/' + board.me), snap = await ref.get(); if (snap.metadata.fromCache) throw Error('offline'); const list = change(plansOf(snap.data())); if (list) await ref.set({ list }); return !!list; }
async function putPlan() { const n = board.name.trim(); if (!n) { $('plan-name')?.focus(); return toast('배치 이름을 먼저 적어 주세요.'); } if (board.busy || !boardDb && !API) return; board.busy = true; renderShared();
  try { const c = await toCode(S); if (API) { const d = await call('/plans', 'POST', { n, c }); store.set(KEY + '-mine', { ...mineKeys(), [d.i]: d.key }); board.name = ''; toast(`‘${n}’ 배치를 목록에 올렸어요.`); await pullPlans(); } else if (await mine(l => l.length >= 30 ? null : [...l, { i: uid(), n, c, t: Date.now() }])) { board.name = ''; toast(`‘${n}’ 배치를 목록에 올렸어요.`); } else toast('한 사람이 30개까지 올릴 수 있어요. 안 쓰는 배치를 지워 주세요.'); } catch (e) { console.warn(e); toast(e.say || '목록에 올리지 못했어요. 잠시 뒤에 다시 하거나 코드로 보내세요.'); } board.busy = false; const e = $('shared'); if (e) e._html = null; renderShared(); }
async function dropPlan(p) { if (!p || p.by !== board.me || board.busy) return; board.busy = true; board.ask = ''; try { if (API) { await call('/plans/' + p.i, 'DELETE', { key: mineKeys()[p.i] || '' }); const k = mineKeys(); delete k[p.i]; store.set(KEY + '-mine', k); await pullPlans(); } else await mine(l => l.filter(q => q.i !== p.i)); toast('목록에서 지웠어요.'); } catch (e) { console.warn(e); toast('지우지 못했어요. 잠시 뒤에 다시 해 주세요.'); } board.busy = false; renderShared(); }
// 사이트 안에서 띄우는 확인 창. 누른 대답을 돌려준다
function ask(title, text, yes, no) { return new Promise(done => { const d = $('ask'); if (d.open) d.close(); d.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="row"><button value="" autofocus>${no}</button><button value="yes" class="main">${yes}</button></div>`; d.returnValue = ''; d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); else if (e.target === d) d.close(''); }; d.onclose = () => done(d.returnValue === 'yes'); held.clear(); d.showModal(); }); }
async function resetAll() {
  if (!await ask('모두 처음 상태로 돌릴까요?', '놓은 물건과 배우, 조명과 디머, 장면, 벽과 바닥 색, 극장 치수가 모두 처음 값으로 돌아가요. 의견과 함께 쓰는 배치 목록은 지워지지 않아요.', '초기화하기', '그만두기')) return;
  S = first(); sel = selL = null; pop = solo = false; follow = showGuides = gagOn = true; store.set(KEY + '-gag', true); commit(); rebuild(); look('free'); toast('처음 상태로 돌렸어요. ‘되돌리기’를 누르면 전으로 돌아가요.');
}
function setCast(n) { const t = team()[0]?.team; cast.n = clamp(n, 1, t ? most(t) : MAXCAST); if (t) lineUp(t, false, true); else renderPanel(); }
function act(a, v) {
  const i = item(), c = cue(), s = S.stage, g = G; let what = 'items';
  if (a === 'add') { if (S.items.length >= MAXITEMS) return toast('물건과 배우는 모두 120개까지 놓을 수 있어요.'); const [kind, sex] = v.split(':'), o = mk(kind, 0, 0, 0, sex ? { ...dress(sex === 'f' ? 5 : 0, sex), id: uid() } : {}); // 빈자리를 앞쪽부터 찾는다
    let best = null; for (let z = g.d / 2 - 1.4; z > -g.d / 2 && !best; z -= .3) for (let k = 0; k * .3 < g.w / 2; k++) { for (const sg of [1, -1]) { const t = { ...o, x: k * .3 * sg, z }; if (fits(poly(t)) && !S.items.some(q => overlap(poly(t), poly(q)))) { best = best || t; break; } } if (best) break; }
    if (best) { o.x = +best.x.toFixed(2); o.z = +best.z.toFixed(2); } S.items.push(o); sel = o.id; pop = false; }
  else if (a === 'turn' && i) i.r = ((i.r + +v + 540) % 360) - 180;
  else if (a === 'sex' && i) i.sex = v;
  else if (a === 'pose' && i) i.pose = v;
  else if (a === 'copy' && i) { if (S.items.length >= MAXITEMS) return; const o = { ...i, id: uid(), x: +(i.x + .3).toFixed(2), z: +(i.z + .3).toFixed(2) }; S.items.push(o); sel = o.id; pop = false; }
  else if (a === 'del' && i) { S.items = S.items.filter(o => o !== i); sel = null; }
  else if (a === 'pic') { picFor = v; $('pic').value = ''; return $('pic').click(); }
  else if (a === 'unpic') { if (i) i.img = ''; }
  else if (a === 'cloth') { s.cloth = !!v; what = 'all'; }
  else if (a === 'front') { s.front = !!v; what = 'all'; }
  else if (a === 'floorDark') { s.dark = !!v; what = 'all'; }
  else if (a === 'plainWall') { s.back = PLAN.back; s.cloth = false; what = 'all'; }
  else if (a === 'plainFloor') { Object.assign(s, { floor: PLAN.floor, paint: PLAN.paint, dark: false }); what = 'all'; }
  else if (a === 'none') { shelf = item()?.kind === 'person' ? 'cast' : 'things'; choose(null); $('panel').scrollTop = 0; return; }
  else if (a === 'shelf') { shelf = v; $('panel').scrollTop = 0; return renderPanel(); }
  else if (a === 'castN') return setCast(cast.n + +v);
  else if (a === 'castMix') { cast.mix = v; const t = team()[0]?.team; return t ? lineUp(t, true, true) : renderPanel(); }
  else if (a === 'form') return lineUp(v);
  else if (a === 'castClear') { S.items = S.items.filter(q => q.kind !== 'person'); sel = null; }
  else if (a === 'wear' && i) { [, i.color, i.pants] = WEAR[v]; }
  else if (a === 'sub') { sub = v; if (v === 'cue') selL = null; $('panel').scrollTop = 0; }
  else if (a === 'adding' || a === 'editing') { if (a === 'adding') adding = !!v; else editing = !!v; return renderPanel(); }
  else if (a === 'lampStep') { const l = lampOrder(), k = l.findIndex(q => q.id === selL); selL = l[(k + +v + l.length) % l.length]?.id || null; a = 'light'; }
  else if (a === 'sceneMove') { const k = S.scenes.indexOf(c), to = k + +v; if (!S.scenes[to]) return; S.scenes.splice(k, 1); S.scenes.splice(to, 0, c); }
  else if (a === 'sceneNew') { if (S.scenes.length >= 30) return toast('장면은 30개까지 만들 수 있어요.'); const o = mkScene(`새 장면 ${S.scenes.length + 1}`, 10, {}); S.scenes.push(o); S.scene = o.id; editing = true; }
  else if (a === 'scene' || a === 'step') { const k = S.scenes.indexOf(c), to = a === 'step' ? S.scenes[k + +v]?.id : v; if (!to || to === c.id) return; goScene(to); commit(); renderPanel(); draw(); return; }
  else if (a === 'sceneAdd') { if (S.scenes.length >= 30) return toast('장면은 30개까지 만들 수 있어요.'); const o = { ...c, id: uid(), name: (c.name + ' 복사').slice(0, 40), lv: { ...c.lv } }; S.scenes.splice(S.scenes.indexOf(c) + 1, 0, o); S.scene = o.id; }
  else if (a === 'sceneDel') { S.scenes = S.scenes.filter(x => x !== c); S.scene = S.scenes[0].id; }
  else if (a === 'gear') return toggleGear();
  else if (a === 'dark') { c.lv = {}; c.work = 0; }
  else if (a === 'light') { selL = selL === v || !v ? null : v; $('panel').scrollTop = 0; }
  else if (a === 'lightAdd' || a === 'lightCopy' && light()) { if (S.rig.length >= MAXL) return toast(`조명은 ${MAXL}대까지 달 수 있어요.`); const o = light(), taken = S.rig.filter(q => q.bar === 1).map(q => q.x); let x = 0; for (let k = 0; k < 40; k++) { x = Math.ceil(k / 2) * .45 * (k % 2 ? -1 : 1); if (Math.abs(x) < BARS[1][1] / 2 && taken.every(q => Math.abs(q - x) > .4)) break; } const l = a === 'lightCopy' ? { ...o, id: uid(), x: +clamp(o.x + (o.x > 3.5 ? -.5 : .5), -9, 9).toFixed(2) } : lt(v, 1, +x.toFixed(2), +(x * .7).toFixed(2), .8); S.rig.push(l); selL = l.id; if (l.ch && !(c.lv[l.ch] > 0)) { c.lv[l.ch] = 80; toast(`${chName(l.ch)}을 80%로 켰어요.`); } $('panel').scrollTop = 0; }
  else if (a === 'lightSee') { const f = follow; follow = true; showLight(); follow = f; return; }
  else if (a === 'lightDel') { S.rig = S.rig.filter(l => l.id !== selL); selL = null; }
  else if (a === 'gel' && light()) light().color = v;
  else if (a === 'rigBasic') { S.rig = basicRig(); S.scenes = basicScenes(); S.scene = S.scenes[0].id; selL = null; }
  else if (a === 'rigClear') { S.rig = []; selL = null; }
  else if (a === 'rigList') { const e = $('sheet'); e.hidden = false; e.value = sheet(); e.select(); navigator.clipboard?.writeText(e.value).then(() => toast('설치 목록을 복사했어요.'), () => toast('목록을 골라 두었어요. 직접 복사해 주세요.')); return; }
  else if (a === 'sizes' || a === 'exact') { if (a === 'sizes') sizes = !!v; else exact = !!v; return renderPanel(); }
  else if (a === 'quality') { quality = v; if (v === 'auto') { lite = false; slow = 0; } store.set(KEY + '-q', v); setQuality(); return renderPanel(); }
  else if (a === 'clear') { S.items = []; sel = null; }
  else if (a === 'clearThings') { S.items = S.items.filter(q => q.kind === 'person'); sel = null; }
  else if (a === 'reset') return resetAll();
  else if (a === 'export') return copyCode();
  else if (a === 'import') return openCode($('code').value);
  else if (a === 'planPut') return putPlan();
  else if (a === 'planOpen') { const p = board.list[v]; return p && openCode(p.c, p.n); }
  else if (a === 'planDel') { board.ask = board.list[v]?.i || ''; return renderShared(); }
  else if (a === 'planKeep') { board.ask = ''; return renderShared(); }
  else if (a === 'planDrop') return dropPlan(board.list[v]);
  commit(); rebuild(what); if (['light', 'lightAdd', 'lightCopy', 'lightDel', 'rigBasic'].includes(a) || a === 'sub' && camName === 'light') showLight();
}
let picFor = '';
$('pic').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f);
  try { const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const id = uid(); imgs[id] = c.toDataURL('image/jpeg', .82);
    if (item()) item().img = id;
    const used = new Set([S.stage.backImg, ...S.items.map(i => i.img)]), keep = Object.fromEntries(Object.entries(imgs).filter(([k]) => used.has(k))); if (!store.set(KEY + '-img', keep)) toast('그림이 커서 저장은 못 했어요. 새로 열면 다시 올려 주세요.'); commit(); rebuild(); }
  catch { toast('이 그림은 열 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.'); } finally { URL.revokeObjectURL(url); } });
const target = p => p === 'stage' ? S.stage : p === 'item' ? item() : p === 'cue' ? cue() : p === 'lv' ? cue().lv : light();
function setField(e, done) { const p = e.dataset.p; if (!p) return; const [o, k] = p.split('.'), t = target(o); if (!t) return;
  if (e.type === 'number' || e.type === 'range') { if (e.value === '' || !Number.isFinite(+e.value)) { if (done) e.value = k === 'cm' ? Math.round(t.h * 100) : k === 'all' || k === 'dia' ? t.w : Math.round((t[k] ?? 0) * 100) / 100; return; } let v = +e.value; if (!done && (v < +e.min || v > +e.max)) return; v = clamp(v, +e.min, +e.max); if (k === 'rows' || k === 'treads') v = Math.round(v); if (done) { e.value = v; document.querySelectorAll(`[data-p="${p}"]`).forEach(q => { if (q !== e) { q.value = v; if (q.type === 'range') q.style.setProperty('--v', fill(v, +q.min, +q.max)); } }); } if (k === 'cm') { t.h = +(v / 100).toFixed(2); t.w = +(t.h * .5 / 1.7).toFixed(3); t.d = +(t.h * .3 / 1.7).toFixed(3); } else if (k === 'all') t.w = t.h = t.d = v; else if (k === 'dia') t.w = t.d = v; else t[k] = v; if (o === 'item' && k === 'y') t.auto = false; if (o === 'lv' && !v) delete t[k]; if (e.type === 'range') { e.style.setProperty('--v', fill(v, +e.min, +e.max)); const w = e.parentNode.querySelector('output'), q = e.parentNode.querySelector('.pct input'); if (w) w.textContent = Math.round(v * 10) / 10 + e.dataset.u; if (q) q.value = Math.round(v); } }
  else if (e.type === 'text') { if (e.value.trim()) t[k] = e.value; else if (done) e.value = t[k]; } else if (k === 'bar') { t.bar = +e.value; if (t.bar < 3) t.x = clamp(t.x, -BARS[t.bar][1] / 2, BARS[t.bar][1] / 2); t.ch = outlet(t.bar, t.x); } else { t[k] = e.value; if (k === 'type') { const g = GEAR[t.type]; t.angle = g[4]; if (Object.values(GEAR).some(q => q[0] === t.name)) t.name = g[0]; } }
  if (o === 'stage') { buildStage(); buildItems(); if (SHOW_SPACE) paintFloor(); } else if (o === 'item') { buildItems(); if (done && SHOW_SPACE) paintFloor(); }
  buildLights(); buildGuides(); gapInfo(); if ($('meter')) { $('meter').innerHTML = meter(cue()); $('watts').innerHTML = watts(cue()); } draw(true); if (done) { commit(); if (e.tagName === 'SELECT' || k === 'color' && o === 'light' || o === 'stage' && e.type === 'color') renderPanel(); if (o === 'light' && (k === 'bar' || k === 'type')) showLight(); if (o === 'stage' && e.type === 'number' && k !== 'pass') { look(CAMS[camName] ? camName : 'free'); renderPanel(); } if (e.type === 'text') renderPanel(); } }
$('panel').addEventListener('input', e => { if (e.target.id === 'cast-range') $('cast-n').textContent = e.target.value; else if (!e.target.closest('.pct')) setField(e.target, false); });
$('panel').addEventListener('focusin', e => { if (e.target.closest('.pct')) e.target.select(); }); $('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.pct')) e.target.blur(); });
$('panel').addEventListener('change', e => { if (e.target.id === 'cast-range') return setCast(+e.target.value); const c = e.target.dataset.c, v = e.target.checked; if (!c) return setField(e.target, true); if (c === 'measured') { S.stage.temp = !v; commit(); renderPanel(); } else if (c === 'floor') { showFloor = v; draw(); } else if (c === 'gag') { gagOn = v; store.set(KEY + '-gag', v); buildStage(); draw(true); } else if (c === 'follow') { follow = v; showLight(); } else if (c === 'solo') { solo = v; buildLights(); renderPanel(); draw(true); } else if (c === 'guides') { showGuides = v; buildLights(); draw(true); } });
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
$('pop').addEventListener('input', e => setField(e.target, false));
$('pop').addEventListener('change', e => setField(e.target, true));
$('pop').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
addEventListener('keydown', e => { if (e.key === 'Escape' && pop) { pop = false; renderPop(); } });
/* 브라우저의 뒤로, 앞으로 가기는 오른쪽 메뉴에서 열었던 화면 사이를 오간다. 맨 앞의 '문턱'(edge)까지 돌아오면 나갈지 물어본다.
   Claude 안의 페이지는 바깥 창의 기록을 건드리지 않도록 쓰지 않는다 */
const SITE = !window.claude; let armed = false, going = false, leaving = false;
const here = () => tab === 'light' ? { tab, sub, selL: sub === 'cue' ? null : selL } : tab === 'place' ? { tab, shelf, sel } : { tab }, face = v => [v.tab, v.sub, v.shelf && !v.sel ? v.shelf : '', !!v.sel, !!v.selL].join();
const dirty = () => past.length + future.length > 0 || !!notes.text.trim();
function trail() { if (!SITE || !armed || going || !cam) return; const v = here(), old = history.state?.hm; if (old && old !== 'edge' && face(old) === face(v)) history.replaceState({ hm: v }, ''); else if (!old || face(old) !== face(v)) { leaving = false; history.pushState({ hm: v }, ''); } }
// 브라우저는 사람이 누르기 전에 만든 기록을 건너뛰므로, 처음 누를 때 문턱을 만든다
function arm() { if (armed || !SITE || !S) return; armed = true; if (!history.state?.hm) { history.replaceState({ hm: 'edge' }, ''); history.pushState({ hm: here() }, ''); } else trail(); }
function openView(v) {
  going = true; if ((v.tab === 'light') !== (tab === 'light')) lightMode(v.tab === 'light');
  if (v.tab === 'light') { const id = S.rig.some(l => l.id === v.selL) ? v.selL : null, moved = id !== selL; sub = v.sub; selL = id; buildLights(); renderPanel(); if (moved) showLight(); draw(true); }
  else { goTab(v.tab); if (v.tab === 'place') { shelf = v.shelf; sel = S.items.some(i => i.id === v.sel) ? v.sel : null; pop = false; buildGuides(); renderPanel(); draw(true); } }
  going = false;
}
async function leave() {
  if (leaving) return; if (dirty()) { const text = !saved ? '이 브라우저에 저장하지 못해서, 나가면 지금 배치가 사라져요. 먼저 설정에서 배치 코드를 복사해 두세요.' : `지금 배치는 이 기기에 저장돼 있어서 다시 열면 그대로 보여요. 하지만 되돌리기 기록${notes.text.trim() ? '과 아직 보내지 않은 의견' : ''}은 사라져요.`; if (!await ask('사이트에서 나갈까요?', text, '나가기', '계속 작업하기')) { history.pushState({ hm: here() }, ''); return; } }
  leaving = true; history.back(); setTimeout(() => { if (document.visibilityState === 'visible') toast('뒤로 갈 페이지가 없어요. 탭을 닫으면 나갈 수 있어요.'); }, 900);
}
if (SITE) {
  for (const t of ['pointerup', 'keydown']) addEventListener(t, arm, true);
  addEventListener('popstate', e => { const v = e.state?.hm; if (!v || !S) return; if ($('ask').open) $('ask').close(''); if (v === 'edge') leave(); else openView(v); });
  addEventListener('beforeunload', e => { if (!leaving && dirty()) { e.preventDefault(); e.returnValue = ''; } }); // 이 창의 문구는 브라우저가 정한다
}
let beforeGear = 'place'; const toggleGear = () => { if (tab === 'light') lightMode(false); if (tab === 'save') goTab(beforeGear); else { beforeGear = tab; goTab('save'); } };
$('gear').onclick = toggleGear;
const goTab = t => { tab = t; if (tab !== 'place') sel = null; else selL = null; $('panel').scrollTop = 0; buildLights(); buildGuides(); renderPanel(); draw(true); };
$('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) goTab(b.dataset.tab); });
$('cams').innerHTML = Object.entries(CAMS).map(([k, v]) => `<button data-cam="${k}">${v}</button>`).join('');
$('cams').addEventListener('click', e => { const b = e.target.closest('[data-cam]'); if (b && cam) look(b.dataset.cam); });
$('mode').onclick = () => lightMode(true); $('leave').onclick = () => lightMode(false); $('seg').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.dataset.v !== sub) act('sub', b.dataset.v); });
$('panel').addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d) e.target.open ? opened.add(d) : opened.delete(d); }, true);
$('snap').onclick = snap; $('shot').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) shotAct(b.dataset.a); }); $('shot').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shotAct('shotClose'); });
$('undo').onclick = () => travel(past, future); $('redo').onclick = () => travel(future, past);
/* WASD로 걷듯이 움직이기. e.code는 키의 자리라서 한글 입력 상태(ㅈㅁㄴㅇ)에서도 같다 */
const WALK = { KeyW: [0, 0, 1], KeyS: [0, 0, -1], KeyA: [-1, 0, 0], KeyD: [1, 0, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0] }, held = new Set(); let walking = false, fast = false;
const isTyping = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
function walk() {
  if (walking || !cam) return; walking = true; halt(); let before = performance.now(); [...$('cams').children].forEach(b => b.setAttribute('aria-pressed', false));
  const step = now => { if (!held.size) { walking = false; return; } const dt = clamp((now - before) / 1000, 0, .1); before = now; const m = [0, 1, 2].map(k => [...held].reduce((a, c) => a + WALK[c][k], 0)), f = cam.getWorldDirection(new THREE.Vector3()); f.y = 0;
    if (f.lengthSq() < .001) f.set(0, 0, -1); f.normalize(); const v = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(m[0]).addScaledVector(f, m[2]); v.y = m[1]; if (v.lengthSq()) v.normalize().multiplyScalar(dt * Math.max(2.5, cam.position.distanceTo(ctl.target) * .35) * (fast ? 2.5 : 1));
    shift(v); requestAnimationFrame(step); }; requestAnimationFrame(step); }
addEventListener('keydown', e => { fast = e.shiftKey; if (!Object.hasOwn(WALK, e.code) || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return; e.preventDefault(); held.add(e.code); walk(); });
addEventListener('keyup', e => { fast = e.shiftKey; held.delete(e.code); if (e.key === 'Meta' || e.key === 'Control') held.clear(); });
addEventListener('blur', () => held.clear()); document.addEventListener('focusin', e => { if (isTyping(e)) held.clear(); });
addEventListener('keydown', e => { const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox'; if (typing) return; const k = e.key.toLowerCase(), i = item();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); travel(future, past); }
  else if (k === 'escape' && tab === 'light') selL ? act('light', '') : lightMode(false); else if (!i || e.target.type === 'range' || e.ctrlKey || e.metaKey) return; else if (k === 'delete' || k === 'backspace') { e.preventDefault(); act('del'); } else if (k === 'escape') choose(null); else if (k === 'r') act('turn', e.shiftKey ? -15 : 15);
  else if (k.startsWith('arrow')) { e.preventDefault(); const g = e.shiftKey ? .5 : .05; i.x = +(i.x + (k === 'arrowright' ? g : k === 'arrowleft' ? -g : 0)).toFixed(2); i.z = +(i.z + (k === 'arrowdown' ? g : k === 'arrowup' ? -g : 0)).toFixed(2); commit(); rebuild('items'); } });

function start(d) {
  imgs = store.get(KEY + '-img') || {}; for (const k in imgs) if (!/^data:image\/jpeg;base64,/.test(imgs[k])) delete imgs[k];
  Object.assign(imgs, d?.imgs); G = plan(PLAN); S = clean(d?.S) || fresh(clean(store.get(KEY))) || first(); quality = store.get(KEY + '-q') || 'auto'; gagOn = store.get(KEY + '-gag') !== false; if (d?.tab && d.tab !== 'light') tab = d.tab; G = plan(S.stage); last = JSON.stringify(S); hist();
  try { init3d(); } catch (e) { console.error(e); $('loading').textContent = '이 브라우저에서는 3D를 켤 수 없어요. 크롬이나 엣지 최신 버전으로 열거나, 설정에서 하드웨어 가속을 켜 주세요.'; $('panel').textContent = ''; return; }
  dressMode();
  size(); rebuild(); setQuality(); look('free');
  openBoard();
  window.stageDebug = () => ({ beam, spotAt, clean, relight: () => { buildLights(); draw(true); }, tall: () => itemsG.children.filter(g => S.items.find(i => i.id === g.userData.id)?.kind === 'person').map(g => { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), i = S.items.find(i => i.id === g.userData.id); return [i.sex, i.pose, +i.h.toFixed(3), +(b.max.y - b.min.y).toFixed(4), +(b.min.y - i.y).toFixed(4), i.y]; }), redo: () => { rebuild('items'); draw(true); }, pickup: k => choose(S.items.find(i => i.kind === k)?.id), halls: () => [hall(1), hall(-1)], pts: G.pts, most, groundAt, inStage, edgeD, toCode, fromCode, cam, draw, hall, eye: cam.position.toArray().map(v => +v.toFixed(2)), lightMode, selL, gliding, level: S.rig.map(l => +level(l).toFixed(1)), see: (a, b) => { halt(); cam.position.set(...a); ctl.target.set(...b); ctl.update(); draw(true); }, lamps: lamps.map(([l, s]) => [l.ch, +s.intensity.toFixed(1), s.castShadow, !!s.map]), at: spotAt, sides: item() && sides(item()), problems: problems(), area: G.area, ...renderer.info.render, lite, sel, free, narrow, S, project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) * b.width / 2, b.top + (1 - v.y) * b.height / 2]; } });
}
const hot = window.claude?.hot; hot?.snapshot(() => ({ S, tab, imgs })); hot?.ready ? hot.ready(start) : start(hot?.data);
