/* 상태, 저장, 극장 평면과 간격 계산 */
import { KINDS, WEAR, PLAN, BOOTH, BARS, GEAR, GELS, SCENES } from './settings.js';

// 여러 파일이 함께 쓰고 바꾸는 값. 앞 파일이 뒤 파일의 기능을 부를 때도 여기를 거친다(import가 서로 물리지 않게)
export const hub = {};

/* ---------- 상태 ----------
   좌표: 무대 바닥 한가운데(전체 깊이의 절반)가 (0,0,0), x는 객석에서 볼 때 오른쪽, z는 객석 쪽. 단위는 미터. */
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const fmt = v => (Math.round(v * 100) / 100).toFixed(2) + 'm';
export const uid = () => Math.random().toString(36).slice(2, 9);
// 기본 도형. 정육면체와 구는 한 가지 크기로, 원기둥은 지름과 높이로, 직육면체는 가로 세로 높이로 고친다
// 도형들. 값은 크기를 숫자 하나로만 고치는 도형의 칸 이름이고, 빈 글자는 여러 숫자로 고친다
export const SOLID = { cube: '한 변', ball: '지름', cylinder: '', cuboid: '' };
export const mk = (kind, x, z, r = 0, o = {}) => { const k = KINDS[kind]; return { id: uid(), kind, name: k[0], x, z, y: 0, auto: true, r, w: k[1], h: k[2], d: k[3], color: k[4], img: '', ...(kind === 'person' ? { sex: 'm', pose: 'stand', pants: PANTS, team: '', hold: null } : {}), ...o }; };
export const BAR_NAMES = ['1번 바튼 (무대 위)', '2번 바튼 (객석 위)', '3번 바튼 (소디머)', '스탠드 (바닥)'];
export const CH = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6'], chName = c => c ? (c[0] === 'M' ? '메인 ' : '소디머 ') + c[1] + '번' : '채널 없음';
export const GOBOS = { '': '없음', window: '창문', leaf: '나뭇잎', bars: '창살', star: '별' };
export const SO_LIMIT = 3000, SO_MAX = 3300, MAXL = 24;
// 콘센트는 바튼마다 9개, 채널 번호가 세 개씩 되풀이된다(기본서 1쪽 그림). 3번 바튼과 스탠드는 소디머에 꽂는다
export const outlet = (bar, x) => { const k = clamp(Math.round(x / .95) + 4, 0, 8) % 3; return bar === 0 ? 'M' + (4 + k) : bar === 1 ? 'M' + (1 + k) : 'S1'; };
export const lt = (type, bar, x, tx, tz, o = {}) => ({ id: uid(), name: GEAR[type][0], type, bar, x, y: 1.8, z: 3, tx, ty: 0, tz, color: GELS[0][1], angle: GEAR[type][4], ch: outlet(bar, x), cl: 0, cr: 0, ct: 0, cb: 0, gobo: '', ...o });
// 첫 세팅: 기본서 1쪽 그림대로 2번 바튼에 퍼넬 9대를 1 2 3 1 2 3 1 2 3 순서로, 1번 바튼에 4 5 6을 한 대씩 단다. 1·2·3은 앞쪽 왼쪽·중앙·오른쪽, 4·5·6은 그 뒤쪽과 벽(wallSet이 세우는 자리)을 비춘다. 서로 겹쳐서 다 켜면 하나의 넓은 빛처럼 이어진다
// AIM: 비추는 곳과 빛 넓이 [좌우 m, 앞뒤 m, 각도]. 바닥과 벽이 얼룩 없이 고르고 무대 앞으로 새는 빛이 적은 값을 계산해서 골랐다. 왼쪽만 적고 오른쪽은 뒤집어 쓴다. 4는 [바튼 자리, 좌우, 앞뒤, 각도]
export const SIDES = ['왼쪽', '중앙', '오른쪽'];
const AIM = { 1: [[-3, 1.9, 28], [-2.9, 2.2, 20], [-2.5, 2, 16]], 2: [[-.4, 2.4, 23], [0, 1.9, 32]], 4: [-.6, -3.4, -.4, 35], 5: [0, 0, -1.2, 35] };
const BROAD = { 1: [[-4, .3, 30], [-3.4, 2.1, 19], [-3.9, .5, 24]], 2: [[-1.2, 2.5, 23], [0, 1.7, 32]], 4: [-.6, -2.8, -.8, 35], 5: [0, 0, -1, 35] }; // 예전 값
const RING = { 1: [[-3.3, 2.1, 22], [-2.4, 2.3, 23], [-2.6, .8, 13]], 2: [[-.4, 2.1, 23], [0, 2.1, 27]] }, WIDE = { 1: [[-4.7, .4, 32], [-4, 1.3, 32], [-4.2, 1.9, 24]], 2: [[.4, 2.1, 31], [0, -.3, 27]] }; // 예전 값
const mains = A => Array.from({ length: 9 }, (_, k) => { const ch = k % 3, n = (k - ch) / 3, flip = ([x, z, a]) => [-x, z, a], [tx, tz, angle] = ch === 0 ? A[1][n] : ch === 2 ? flip(A[1][2 - n]) : n < 2 ? A[2][n] : flip(A[2][0]); return lt('fresnel', 1, +((k - 4) * .95).toFixed(2), tx, tz, { ch: 'M' + (ch + 1), angle, name: SIDES[ch] + ' 퍼넬' }); });
const night = () => [ // 소디머 조명
  lt('par', 2, -3.2, -1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 왼쪽' }), lt('par', 2, 3.2, 1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 오른쪽' }), lt('ellip', 2, 0, -.739, -.533, { ch: 'S2', name: '독백 엘립', angle: 10 })];
const rears = A => { const { 4: [x, tx, tz, angle], 5: c } = A; return [[x, tx, tz, angle], c, [-x, -tx, tz, angle]].map(([x, tx, tz, angle], k) => lt('fresnel', 0, x, tx, tz, { ch: 'M' + (k + 4), angle, name: `뒤 ${SIDES[k]} 퍼넬` })); };
const rest = () => [ // 예전 세팅의 뒤쪽 조명
  ...[[-2.2, -.6], [0, -1.7], [2.2, -.6]].map(([c, z], k) => lt('fresnel', 0, c * 1.2, c, z, { ch: 'M' + (k + 4), angle: 30, name: `뒤 ${SIDES[k]} 퍼넬` })), ...night()];
export const basicRig = () => [...mains(AIM), ...rears(AIM), ...night()];
// 예전 첫 세팅들. 손대지 않은 저장본을 새 세팅으로 바꾸고, 그때 만든 짧은 코드를 그대로 열기 위해 남겨 둔다
export const broadRig = () => [...mains(BROAD), ...rears(BROAD), ...night()], broadScenes = () => [mkScene('1장 낮', 14, { M1: 55, M2: 60, M3: 55, M4: 95, M5: 95, M6: 95 }), ...olderScenes().slice(1)]; // 2026년 12월 23일 낮에 잠깐
export const ringRig = () => [...mains(RING), ...rest()], ringScenes = () => [mkScene('1장 낮', 14, { M1: 70, M2: 70, M3: 70, M4: 70, M5: 70, M6: 70 }), ...olderScenes().slice(1)]; // 2026년 12월 23일 낮에 잠깐
export const wideRig = () => [...mains(WIDE), ...rest()]; // 2026년 12월 23일 낮에 잠깐
export const midRig = () => [...Array.from({ length: 9 }, (_, k) => lt('fresnel', 1, +((k - 4) * .95).toFixed(2), (k % 3 - 1) * 2.7, .7, { ch: 'M' + (k % 3 + 1), angle: 24, name: SIDES[k % 3] + ' 퍼넬' })), ...rest()]; // 2026년 12월 23일까지
export const olderRig = () => [ // 2026년 12월 22일까지. 기본서 2쪽처럼 앞 구역 1·2·3은 양쪽 앞에서 두 대씩, 뒤 구역 4·5·6은 한 대씩
  ...[[-2.9, 'M1'], [0, 'M2'], [2.9, 'M3']].flatMap(([c, ch]) => [-1.05, 1.05].map(o => lt('fresnel', 1, c + o, c * .95, .9, { ch, angle: 27 }))),
  ...[[-2.2, -.6, 'M4'], [0, -1.7, 'M5'], [2.2, -.6, 'M6']].map(([c, z, ch]) => lt('fresnel', 0, c * 1.2, c, z, { ch, angle: 30 })),
  lt('par', 2, -3.2, -1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 왼쪽' }), lt('par', 2, 3.2, 1.2, .3, { color: '#3f6bff', ch: 'S1', name: '밤 소파 오른쪽' }), lt('ellip', 2, 0, -.739, -.533, { ch: 'S2', name: '독백 엘립', angle: 10 })];
// 디머마다 달린 스위치. 장면의 off에 이름이 있으면 꺼진 것이고, 맞춰 둔 밝기는 그대로 남는다. 다 켜져 있으면 off를 아예 두지 않는다
export const SWITCHES = ['work', ...CH], isOff = (c, k) => !!c.off?.includes(k), offOf = l => { const off = Array.isArray(l) ? SWITCHES.filter(k => l.includes(k)) : []; return off.length ? { off } : {}; };
export const setOff = (c, l) => { delete c.off; Object.assign(c, offOf(l)); }, flip = (c, k, on = isOff(c, k)) => setOff(c, on ? (c.off || []).filter(q => q !== k) : [...(c.off || []), k]);
// 스위치까지 따진, 실제로 나오는 밝기
// 조명의 밝기(%)를 화면 표시에 쓰는 0~1 값으로 바꾼다. 꺼짐은 0이고, 1%라도 켜져 있으면 꺼진 것과 구별되게 .18부터 시작한다
export const glowOf = v => v > 0 ? .18 + .82 * Math.min(v, 100) / 100 : 0;
export const outOf = (c, k) => isOff(c, k) ? 0 : (k === 'work' ? c.work : c.lv[k]) || 0, outAll = c => ({ work: outOf(c, 'work'), lv: Object.fromEntries(CH.map(k => [k, outOf(c, k)])) });
export const mkScene = (name, work, lv, fade = 2) => ({ id: uid(), name, work, fade, lv });
export const basicScenes = () => SCENES.map(([name, work, lv, fade]) => mkScene(name, work, { ...lv }, fade));
export const wideScenes = () => [mkScene('1장 낮', 14, { M1: 90, M2: 90, M3: 90, M4: 70, M5: 70, M6: 70 }), ...olderScenes().slice(1)];
export const midScenes = () => [mkScene('1장 낮', 14, { M1: 80, M2: 80, M3: 80, M4: 70, M5: 70, M6: 70 }), ...olderScenes().slice(1)];
export const olderScenes = () => [mkScene('1장 낮', 14, { M1: 85, M2: 85, M3: 85, M4: 65, M5: 65, M6: 65 }), mkScene('독백', 2, { S2: 100 }), mkScene('암전', 0, {}, 1), mkScene('2장 밤', 3, { S1: 100, M5: 20 }, 3)];
export const backFloor = () => slope(99) - hub.S.stage.rise, sillY = () => backFloor() + BOOTH.sill;
const ENTRY = 1.1; // 왼쪽 가벽과 무대 사이 입구 폭: 사진으로 어림한 값
// 양옆 의자 구역(객석 사진의 의자 줄을 원근 계산으로 맞춘 값): 통로 쪽 앞자리 [x, z], 줄이 틀어진 각도, 의자 간격, 줄 간격, 줄마다 통로 쪽으로 물러나는 거리
export const SIDE = { 1: [3.48, 4.99, 32.3, .55, 1, -.24], [-1]: [3.08, 4.85, 24.3, .57, .98, -.13] }, SIDE_ROWS = [7, 8, 9, 10, 11, 4];
hub.G = undefined; // 평면에서 계산한 무대 모양: 바깥선 pts, 전체 폭 w, 전체 깊이 d
export function plan(s) {
  const a = s.ang * Math.PI / 360, sn = Math.sin(a), cs = Math.cos(a), B = [s.wall * sn, s.wall * cs], C = [B[0] - s.notch * cs, B[1] + s.notch * sn], D = [C[0] + s.wing * sn, C[1] + s.wing * cs];
  const R = (D[0] ** 2 + s.arc ** 2) / 2 / s.arc, d = D[1] + s.arc, cz = d - R, half = Math.atan2(D[0], D[1] - cz), arc = [];
  for (let i = 1; i < 32; i++) { const q = half * (1 - i / 16); arc.push([Math.sin(q) * R, cz + Math.cos(q) * R]); }
  const m = p => [-p[0], p[1]], pts = [[0, 0], B, C, D, ...arc, m(D), m(C), m(B)].map(p => [p[0], p[1] - d / 2]); // 위에서 볼 때 시계 방향
  let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  return { w: D[0] * 2, d, line: D[1], R, cz: cz - d / 2, half, pts, area: Math.abs(area) / 2, turn: Math.atan2(cs, sn), sn, cs, h: s.lamp, bar: BARS[1][0] - d / 2 };
}
// 옆 꺾인 곳(B-C-D)은 벽이 아니라 무대 바닥이 파인 빈자리이고, B-C에서 계단이 내려간다. 기둥은 그 바깥쪽 벽에 붙어 있다
export const post = () => 1, sideOf = s => { const P = hub.G.pts, L = P.length, at = i => P[s > 0 ? i : (L - i) % L], [A, B, C, D] = [0, 1, 2, 3].map(at), u = [s * hub.G.sn, hub.G.cs], v = [-s * hub.G.cs, hub.G.sn], go = (p, a, b = 0) => [p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b]; return { A, B, C, D, u, v, go }; };
const wallEdges = () => [1, -1].flatMap(s => { const q = sideOf(s); return [[q.A, q.B]]; });
const stairFront = s => { const q = sideOf(s); return [q.B, q.C, q.go(q.C, -.6), q.go(q.B, -.6)]; };
// 객석 뒷벽(사진으로 어림): 옆벽 끝 E, 앞으로 나온 벽 끝 P, 문이 있는 물러난 자리 Q~T, 비스듬히 V로 나와 조명실 벽
// 객석 바닥은 뒤로 갈수록 완만하게 높아지고, 의자 줄은 그 위에 낮은 단을 놓은 모양이다. slope는 무대 곡선의 중심에서 r만큼 떨어진 바닥의 높이
export const slope = r => { const { gap, rows, step } = hub.S.stage, k = Math.min(rows - 1, 4.8); return step * k * Math.min(1, Math.max(0, (r - hub.G.R - gap + .5) / (k * .9 + .5))); }, floorAt = ([x, z]) => slope(Math.hypot(x, z - hub.G.cz)), DECK = .07;
// s: 1은 객석에서 볼 때 오른쪽, -1은 왼쪽. 건물 벽은 양쪽이 거의 대칭이고, 왼쪽에는 그 안쪽에 가벽이 더 서 있다. E-S는 의자 뒤의 길고 평평한 벽
// 뒷벽은 사진 다섯 장의 원근을 함께 맞춰 잰 값이다: V 조명실 벽 끝, V-C 비스듬한 벽(작은 문), C-Q 큰 문이 있는 벽, (밖에서 보면 조명실 뒷벽까지 한 면으로 이어진다), Q-P 객석 쪽으로 튀어나온 벽, P-S 짧은 벽
// b는 V에서 C로 물러나는 방향, d는 C에서 Q로 가는 방향. deep을 늘리면 큰 문 벽(C-Q)만 더 뒤로 물러난다
export const BACK = { half: 2.36, b: [.7, .714], d: [.714, -.7], len: 4.85, door: 3.06, short: .84, turn: [.63, -.776], far: 7.72 };
export const hall = s => { const q = sideOf(s), E = q.go(q.B, post() + BACK.far), z = Math.max(E[1] + 9.3, hub.G.d / 2 + hub.S.stage.gap + hub.S.stage.rows * .9 + .8), { deep } = hub.S.stage, w = v => [v[0] * s, v[1]], b = w(BACK.b), d = w(BACK.d), go = (p, i, j) => [p[0] + b[0] * i + d[0] * j, p[1] + b[1] * i + d[1] * j], V = [BACK.half * s, z], C = go(V, deep, 0), Q = go(C, 0, BACK.len), P = go(V, .04, BACK.len), H = { E, V, C, Q, P, S: [P[0] + BACK.turn[0] * BACK.short * s, P[1] + BACK.turn[1] * BACK.short], M: go(C, 0, BACK.door), b, d, go, side: go(V, deep - .55, 0) }; return H; };
// 왼쪽 가벽의 바닥 선: 무대 옆 입구에서 시작해 옆벽을 따라가다 꺾여 긴 벽과 나란히 가고, 두 번 물러나 뒤쪽 짧은 벽에 닿는다. [시작, 끝, 위쪽 높이 차이]
export const screens = () => { const { ph, pw } = hub.S.stage; if (ph <= .2) return []; const q = sideOf(-1), { E, S: K, P } = hall(-1), A = q.go(q.D, ENTRY), l = Math.hypot(E[0] - K[0], E[1] - K[1]), w = [(E[0] - K[0]) / l, (E[1] - K[1]) / l], at = (a, b) => [K[0] + w[0] * a - w[1] * b, K[1] + w[1] * a + w[0] * b], o = at(0, pw), det = q.u[0] * w[1] - q.u[1] * w[0], t = ((o[0] - A[0]) * w[1] - (o[1] - A[1]) * w[0]) / det;
  const pts = [A, q.go(A, Math.max(.5, t)), at(2.15, pw), at(2, pw * .55), at(.1, pw * .4), [K[0] + (P[0] - K[0]) * .25, K[1] + (P[1] - K[1]) * .25]], up = [0, .15, .15, .31, .31]; return up.map((y, i) => [pts[i], pts[i + 1], y]); };
export const within = ([x, z], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const hallLine = (s, seats) => { const q = sideOf(s), H = hall(s), sc = s < 0 && seats ? screens() : []; return [...(sc.length ? [q.D, sc[0][0], ...sc.map(k => k[1])] : [q.go(q.B, post()), H.E, H.S]), H.P, H.Q, H.C, H.V]; };
export const inStage = p => { let c = false; const P = hub.G.pts; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const edgeD = p => Math.min(...hub.G.pts.map((a, i) => segD(p, a, hub.G.pts[(i + 1) % hub.G.pts.length])[0]));
// 벽 기본 세팅: 공연 때 보통 세우는 자리. 가운데 세 장은 객석과 나란히, 양옆은 계단 옆으로 튀어나온 무대 앞 꼭짓점까지 비스듬히 이어 세운다. 끝의 한 장은 남는 폭만큼 좁다
// set은 이렇게 세운 벽이라는 표시로, 색을 한꺼번에 바꿀 때 쓴다. 두께 6cm는 계단 쪽 모서리에 걸리지 않는 값이다
export function wallSet(color) {
  const W = KINDS.wall[1], d = .06, D = hub.G.pts[3], kx = Math.min(W * 1.5, D[0] - .3), kz = D[1] - (D[0] - kx) * .757, L = Math.hypot(D[0] - kx, D[1] - kz), u = [(D[0] - kx) / L, (D[1] - kz) / L], r = Math.atan2(u[1], u[0]) * 180 / Math.PI, f = v => +v.toFixed(3), one = (x, z, r, w) => mk('wall', f(x), f(z), f(r), { w: f(w), d, color, set: true }), out = [-1, 0, 1].map(k => one(k * kx * 2 / 3, kz - d / 2, 0, kx * 2 / 3));
  for (let at = 0; L - at > .05; at += W) { const w = Math.min(W, L - at), m = at + w / 2, x = kx + u[0] * m + u[1] * d / 2, z = kz + u[1] * m - u[0] * d / 2; out.push(one(-x, z, r, w), one(x, z, -r, w)); }
  return out;
}
export const fits = P => P.every(p => inStage(p) || edgeD(p) < .015) && ![2, hub.G.pts.length - 2].some(i => inside(hub.G.pts[i], P) && P.every((a, k) => segD(hub.G.pts[i], a, P[(k + 1) % 4])[0] > .015));
// 처음 상태: 빈 무대와 기본 조명
export function first() { const scenes = basicScenes(); return { v: 3, stage: { ...PLAN }, items: [], rig: basicRig(), scenes, scene: scenes[0].id }; }
const n = (v, a, b, f) => Number.isFinite(+v) && v !== '' && v !== null ? clamp(+v, a, b) : f;
const col = (v, f) => /^#[0-9a-f]{6}$/i.test(v) ? v : f, str = (v, f) => typeof v === 'string' && v.trim() ? v.slice(0, 40) : f;
// 배우 동작: 동작마다의 관절 각도는 people.js에 들어 있다
export const setTall = (i, cm) => { i.h = +(cm / 100).toFixed(2); i.w = +(i.h * .5 / 1.7).toFixed(3); i.d = +(i.h * .3 / 1.7).toFixed(3); }; // 배우 키를 바꾸면 폭과 깊이도 같은 비율로
export const POSES = { stand: '서기', crane: '학포즈', sit: '의자에 앉기', floor: '바닥에 앉기', arms: '팔 벌리기', point: '가리키기', hold: '손잡기' };
export const PANTS = WEAR[0][2];
// 예전 기본 조명을 손대지 않은 채 저장해 둔 것은 지금의 기본 조명으로 바꾼다
const bare = l => JSON.stringify(l.map(({ id, ...q }) => q.lv ? { ...q, lv: Object.entries(q.lv).sort() } : q));
export const fresh = o => { const old = o && [[broadRig, broadScenes], [ringRig, ringScenes], [wideRig, wideScenes], [midRig, midScenes], [olderRig, olderScenes]].find(([r]) => bare(o.rig) === bare(r())); if (!old) return o; const same = bare(o.scenes) === bare(old[1]()), k = o.scenes.findIndex(c => c.id === o.scene); o.rig = basicRig(); if (same) { o.scenes = basicScenes(); o.scene = o.scenes[Math.max(0, k)].id; } return o; };
export function clean(o) { // 저장본이나 붙여넣은 코드는 여기서 걸러서 받는다
  const b = first(); if (!o || typeof o !== 'object' || !o.stage || !Array.isArray(o.items)) return null;
  const s = o.stage, key = v => typeof v === 'string' && /^[a-z0-9]{1,12}$/.test(v) ? v : '';
  const q = (k, a, b) => n(s[k], a, b, PLAN[k]);
  const stage = { wall: q('wall', 1, 20), ang: q('ang', 60, 170), notch: q('notch', 0, 3), wing: q('wing', .1, 5), arc: q('arc', .05, 4), h: q('h', .5, 12), rise: q('rise', 0, 2), lamp: q('lamp', 2, 12), gap: q('gap', .5, 10), rows: Math.round(q('rows', 1, 20)), step: q('step', 0, .6), exit: s.exit > 5 ? PLAN.exit : q('exit', 0, 5), deep: q('deep', 1.4, 5), fun: true, ph: q('ph', 0, 6), pw: q('pw', .6, 3), treads: Math.round(q('treads', 0, 8)), pass: q('pass', .3, 2), seat: '', back: col(s.back, PLAN.back), cloth: !!s.cloth, front: !!s.front, dark: !!s.dark, booth: s.booth === undefined ? PLAN.booth : !!s.booth, backImg: '', floor: col(s.floor, PLAN.floor), paint: col(s.paint, PLAN.paint), clothC: col(s.clothC, PLAN.clothC), frontC: col(s.frontC, PLAN.frontC) };
  const items = o.items.filter(i => i && Object.hasOwn(KINDS, i.kind)).slice(0, MAXITEMS).map(i => { const k = KINDS[i.kind]; const one = SOLID[i.kind] ? n(i.w, .05, 12, k[1]) : 0; return { id: uid(), kind: i.kind, name: str(i.name, k[0]), x: n(i.x, -20, 20, 0), z: n(i.z, -20, 20, 0), y: n(i.y, 0, 12, 0), auto: i.auto !== false, r: n(i.r, -360, 360, 0), w: n(i.w, .05, 20, k[1]), h: n(i.h, .05, 12, k[2]), d: n(i.d, .05, 20, k[3]), color: i.kind === 'soju' ? k[4] : col(i.color, k[4]), img: key(i.img), ...(i.kind === 'wall' && i.set === true ? { set: true } : {}), ...(one ? { w: one, h: one, d: one } : i.kind === 'cylinder' ? { d: n(i.w, .05, 20, k[1]) } : {}), ...(i.kind === 'person' ? { auto: true, sex: i.sex === 'f' ? 'f' : 'm', pose: i.pose === 'kneel' ? 'floor' : Object.hasOwn(POSES, i.pose) ? i.pose : 'stand', pants: col(i.pants, PANTS), team: Object.hasOwn(hub.FORMS, i.team) ? i.team : '', hold: Array.isArray(i.hold) && i.hold.length === 3 ? [n(i.hold[0], 0, 66, 0), n(i.hold[1], .7, 1.1, .88), n(i.hold[2], .7, 1.1, .88)] : null } : {}) }; });
  const raw = (Array.isArray(o.scenes) ? o.scenes : []).filter(c => c && typeof c === 'object').slice(0, 30), level = (l, k) => n(l?.[k], 0, 100, 0); let rig, scenes;
  if (Array.isArray(o.rig)) {
    rig = o.rig.filter(l => l && Object.hasOwn(GEAR, l.type)).slice(0, MAXL).map(l => { const g = GEAR[l.type]; return { id: uid(), name: str(l.name, g[0]), ...(str(l.own, '') ? { own: str(l.own, '') } : {}), type: l.type, bar: Math.round(n(l.bar, 0, 3, 1)), x: n(l.x, -15, 15, 0), y: n(l.y, .1, 12, 1.8), z: n(l.z, -15, 20, 3), tx: n(l.tx, -25, 25, 0), ty: +l.bar === 3 ? n(l.ty, -3, 12, 0) : n(l.ty, 0, 5, 0), tz: n(l.tz, -25, 25, 0), color: col(l.color, GELS[0][1]), angle: n(l.angle, g[2], g[3], g[4]), ch: CH.includes(l.ch) ? l.ch : '', cl: n(l.cl, 0, 90, 0), cr: n(l.cr, 0, 90, 0), ct: n(l.ct, 0, 90, 0), cb: n(l.cb, 0, 90, 0), gobo: Object.hasOwn(GOBOS, l.gobo) ? l.gobo : '' }; });
    scenes = raw.map(c => ({ id: uid(), was: c.id, name: str(c.name, '장면'), work: n(c.work, 0, 100, 15), fade: n(c.fade, 0, 20, 2), lv: Object.fromEntries(CH.filter(k => level(c.lv, k)).map(k => [k, level(c.lv, k)])), ...offOf(c.off) }));
  } else { // 첫 버전은 장면마다 조명이 따로 있었다: 같은 조명은 한 대로 합쳐 가까운 바튼에 달고, 켜짐과 밝기는 채널로 옮긴다
    rig = []; const seen = new Map(), G0 = plan(stage);
    scenes = raw.map(c => { const lv = {}; (Array.isArray(c.lights) ? c.lights : []).filter(Boolean).slice(0, 8).forEach(l => { const k = [l.x, l.y, l.z, l.tx, l.tz, l.color, l.angle].join(); if (!seen.has(k)) { if (rig.length >= CH.length) return; const z = n(l.z, -15, 20, 3), y = n(l.y, .1, 12, 3), bar = y > 2.5 ? BARS.findIndex(b => Math.abs(b[0] - G0.d / 2 - z) < .8) : -1, ch = CH[rig.length]; seen.set(k, ch); rig.push(lt('big', bar < 0 ? 3 : bar, n(l.x, -15, 15, 0), n(l.tx, -15, 15, 0), n(l.tz, -15, 15, 0), { name: str(l.name, '조명'), y, z, color: col(l.color, '#ffffff'), angle: n(l.angle, 10, 42, 30), ch })); } if (l.on !== false) lv[seen.get(k)] = n(l.power, 0, 100, 60); }); return { id: uid(), was: c.id, name: str(c.name, '장면'), work: n(c.work, 0, 100, 15), fade: 2, lv }; });
  }
  // 바튼 조명이 비추는 곳은 언제나 바닥이고, 스탠드는 벽이나 천장도 비춘다. 예전에 공중을 겨눈 조명은 같은 방향 그대로 바닥까지 늘린다
  { const D = plan(stage).d / 2; rig.forEach(l => { if (!l.ty || l.bar === 3) return; const [x, y, z] = l.bar < 3 ? [l.x, stage.lamp, BARS[l.bar][0] - D] : [l.x, l.y, l.z], drop = y - l.ty; if (drop > .05) { const len = Math.hypot(l.tx - x, l.tz - z), k = Math.min(y / drop, len > .01 ? 14 / len : 1e3); l.tx = clamp(+(x + (l.tx - x) * k).toFixed(3), -15, 15); l.tz = clamp(+(z + (l.tz - z) * k).toFixed(3), -15, 15); } l.ty = 0; }); }
  if (!scenes.length) scenes = b.scenes;
  const cur = scenes.find(c => c.was === o.scene) || scenes[0]; scenes.forEach(c => delete c.was);
  return { v: 3, stage, items, rig, scenes, scene: cur.id };
}
// 남는 공간, 지나갈 수 있는 바닥, 좁거나 겹친 곳 표시. true로 바꾸면 모두 다시 보인다
export const SHOW_SPACE = false;
hub.S = undefined, hub.sel = null, hub.selL = null, hub.tab = 'place', hub.imgs = {}, hub.showFloor = true, hub.showGuides = true, hub.gagOn = true, hub.pianoOn = true, hub.fx = true, hub.soft = true, hub.few = false, hub.quality = 'auto';
export const MAXITEMS = 120, KEY = 'hakmaeul-sogeukjang', store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
export const cue = () => hub.S.scenes.find(c => c.id === hub.S.scene) || hub.S.scenes[0], item = () => hub.S.items.find(i => i.id === hub.sel), light = () => hub.S.rig.find(l => l.id === hub.selL);
hub.sub = 'rig', hub.shown = null, hub.fading = 0; // shown: 지금 화면에 켜져 있는 밝기(장면이 바뀌는 동안에는 두 장면의 사이 값)
export const spotAt = l => l.bar < 3 ? [l.x, hub.S.stage.lamp, BARS[l.bar][0] - hub.G.d / 2] : [l.x, l.y, l.z];
export const watt = l => GEAR[l.type][1], onCh = c => hub.S.rig.filter(l => l.ch === c), chWatt = c => onCh(c).reduce((a, l) => a + watt(l), 0);
export const load = (c, k) => CH.filter(q => q[0] === k && outOf(c, q) > 0).reduce((a, q) => a + chWatt(q), 0);

/* 되돌리기 */
let past = []; let future = []; hub.last = ''; let saved = true;
export function commit() { hub.carry?.(); const now = JSON.stringify(hub.S); if (now === hub.last) return; past.push(hub.last); if (past.length > 60) past.shift(); future = []; hub.last = now; saved = store.set(KEY, hub.S); hist(); }
export function travel(a, b) { if (!a.length) return; b.push(hub.last); hub.last = a.pop(); hub.S = JSON.parse(hub.last); saved = store.set(KEY, hub.S); if (!item()) hub.sel = null; if (!light()) hub.selL = null; hist(); hub.rebuild(); hub.draw(); }
export function hist() { $('undo').disabled = !past.length; $('redo').disabled = !future.length; }
let tt; export const toast = m => { $('toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('toast').textContent = '', 3500); };

/* ---------- 간격 계산 ---------- */
const box2 = (cx, cz, w, d, r) => { const a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * w / 2, z = j * d / 2; return [cx + x * c + z * s, cz - x * s + z * c]; }); };
export const poly = i => box2(i.x, i.z, i.w, i.d, i.r);
export const inside = (p, P) => { let sgn = 0; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); if (Math.abs(c) < 1e-9) continue; if (sgn && Math.sign(c) !== sgn) return false; sgn = Math.sign(c); } return true; };
export const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), q = [a[0] + dx * t, a[1] + dz * t]; return [Math.hypot(p[0] - q[0], p[1] - q[1]), q]; };
export function overlap(A, B) { // 분리축 검사
  for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], l = Math.hypot(nx, nz), pr = Q => Q.map(p => (p[0] * nx + p[1] * nz) / l), a = pr(A), b = pr(B); if (Math.max(...a) <= Math.min(...b) + .005 || Math.max(...b) <= Math.min(...a) + .005) return false; }
  return true;
}
function nearest(A, B) { if (overlap(A, B)) return { d: -1 }; let m = { d: 1e9 }; for (const [P, Q, f] of [[A, B, 0], [B, A, 1]]) for (const p of P) for (let i = 0; i < 4; i++) { const [d, q] = segD(p, Q[i], Q[(i + 1) % 4]); if (d < m.d) m = f ? { d, a: q, b: p } : { d, a: p, b: q }; } return m; }
const sameHeight = (a, b) => a.y < b.y + b.h - .02 && b.y < a.y + a.h - .02;
function ray(p, dir, Q, exit) { let m = 1e9; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ex = b[0] - a[0], ez = b[1] - a[1], det = dir[0] * ez - dir[1] * ex; if (Math.abs(det) < 1e-9 || exit && det < 0) continue; const ax = a[0] - p[0], az = a[1] - p[1], t = (ax * ez - az * ex) / det, u = (ax * dir[1] - az * dir[0]) / det; if (t >= -1e-6 && u >= -1e-6 && u <= 1 + 1e-6) m = Math.min(m, Math.max(0, t)); } return m; }
const DIRS = [['왼쪽', -1, 0], ['오른쪽', 1, 0], ['뒤쪽', 0, -1], ['앞쪽(객석)', 0, 1]];
export function sides(it) { // 네 방향으로 곧장 갔을 때 처음 만나는 것까지의 거리
  const P = poly(it), out = !fits(P), sharp = [hub.G.pts[2], hub.G.pts[hub.G.pts.length - 2]];
  return DIRS.map(([name, dx, dz]) => {
    if (out) return { name, d: -1, to: '무대 끝' };
    const far = Math.max(...P.map(p => p[0] * dx + p[1] * dz)), flat = P.filter(p => p[0] * dx + p[1] * dz > far - .01), mid = [0, 1].map(k => flat.reduce((t, q) => t + q[k], 0) / flat.length);
    let r = { name, d: 1e9 };
    for (const p of [mid, ...P]) { const d = ray(p, [dx, dz], hub.G.pts, true); if (d < r.d - 1e-4) { const e = [p[0] + dx * d, p[1] + dz * d]; r = { name, d, a: p, to: wallEdges().some(q => segD(e, ...q)[0] < .01) ? '극장 벽' : [1, -1].some(s => { const q = sideOf(s); return Math.min(segD(e, q.B, q.C)[0], segD(e, q.C, q.D)[0]) < .01; }) ? '계단 쪽 끝' : '무대 앞 끝' }; } }
    for (const q of sharp) { const d = ray(q, [-dx, -dz], P); if (d < r.d - 1e-4) r = { name, d, a: [q[0] - dx * d, q[1] - dz * d], to: '계단 쪽 끝' }; }
    for (const o of hub.S.items) { if (o === it || !sameHeight(it, o)) continue; const Q = poly(o); if (overlap(P, Q)) continue;
      const tries = [mid, ...P].map(p => ({ a: p, d: ray(p, [dx, dz], Q) })).concat(Q.map(q => { const d = ray(q, [-dx, -dz], P); return { a: [q[0] - dx * d, q[1] - dz * d], d }; }));
      for (const c of tries) if (c.d < r.d - 1e-4) r = { name, d: c.d, a: c.a, to: o.name }; }
    r.b = [r.a[0] + dx * r.d, r.a[1] + dz * r.d]; return r; });
}
export function problems() {
  const out = [], P = hub.S.items.map(poly);
  hub.S.items.forEach((a, i) => {
    if (!fits(P[i])) out.push([`${a.name}: 무대 밖으로 나감`, '확인', a.id]);
    if (a.kind !== 'person' && a.y < 2 && [1, -1].some(s => overlap(P[i], stairFront(s)))) out.push([`${a.name}: 계단 앞을 막음`, '확인', a.id]);
    if (a.y + a.h > hub.S.stage.h + .005) out.push([`${a.name}: 천장보다 높음`, fmt(a.y + a.h), a.id]);
    for (let j = i + 1; j < hub.S.items.length; j++) { const b = hub.S.items[j]; if (!sameHeight(a, b) || a.kind === 'person' || b.kind === 'person') continue; const m = nearest(P[i], P[j]);
      if (m.d < 0) out.push([`${a.name} ↔ ${b.name}`, '겹침', a.id]); else if ([a, b].some(o => o.kind === 'chair') && [a, b].some(o => o.kind === 'table')) continue; else if (m.d >= .03 && m.d < hub.S.stage.pass) out.push([`${a.name} ↔ ${b.name}`, fmt(m.d), a.id]); } });
  return out;
}
function solids(i) { if (i.kind === 'person' || i.y > 1.9) return []; if (i.kind !== 'doorwall' || i.w < 1.2) return [poly(i)]; const sw = (i.w - .9) / 2, off = (i.w - sw) / 2, a = i.r * Math.PI / 180; return [-1, 1].map(s => box2(i.x + s * off * Math.cos(a), i.z - s * off * Math.sin(a), sw, i.d, i.r)); }
export const fc = document.createElement('canvas'); export let free = 0, narrow = 0;
export function floorMap() { // 바닥을 10cm 칸으로 나눠, 지나갈 폭의 원이 들어가는 곳을 찾는다
  const c = Math.max(.1, Math.sqrt(hub.G.w * hub.G.d / 20000)), nx = Math.round(hub.G.w / c), nz = Math.round(hub.G.d / c), sx = hub.G.w / nx, sz = hub.G.d / nz, r = hub.S.stage.pass / 2, R = hub.S.items.flatMap(solids), WE = wallEdges(), st = new Uint8Array(nx * nz), cov = new Uint8Array(nx * nz);
  const bb = R.map(Q => [Math.min(...Q.map(p => p[0])) - r, Math.max(...Q.map(p => p[0])) + r, Math.min(...Q.map(p => p[1])) - r, Math.max(...Q.map(p => p[1])) + r]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = [(i + .5) * sx - hub.G.w / 2, (j + .5) * sz - hub.G.d / 2]; if (!inStage(p)) continue; let v = Math.min(...WE.map(q => segD(p, ...q)[0])) >= r - c * .5 ? 2 : 1; for (let k = 0; k < R.length && v; k++) { const b = bb[k]; if (p[0] < b[0] || p[0] > b[1] || p[1] < b[2] || p[1] > b[3]) continue; if (inside(p, R[k])) v = 0; else if (v === 2) for (let e = 0; e < 4; e++) if (segD(p, R[k][e], R[k][(e + 1) % 4])[0] < r - c * .25) { v = 1; break; } } st[j * nx + i] = v; }
  const q = Math.ceil(r / c) + 1, off = []; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) if (Math.hypot(a, b) * c <= r + c * 1.2) off.push([a, b]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (st[j * nx + i] === 2) for (const [a, b] of off) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < nx && z < nz) cov[z * nx + x] = 1; }
  fc.width = nx; fc.height = nz; const g = fc.getContext('2d'), im = g.createImageData(nx, nz); free = narrow = 0;
  for (let k = 0; k < nx * nz; k++) if (st[k]) { free++; const o = k * 4; if (cov[k]) im.data.set([40, 200, 175, 26], o); else { narrow++; im.data.set([255, 70, 50, 170], o); } }
  g.putImageData(im, 0, 0); free *= sx * sz; narrow *= sx * sz;
}

export { past, future, saved };
