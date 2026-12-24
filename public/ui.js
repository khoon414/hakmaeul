/* 메뉴에 쓰는 칸과 버튼 조각 */
import * as THREE from 'three';
import { hub, $, esc, clamp, SOLID, POSES, SHOW_SPACE, item } from './core.js';
import { view } from './kit.js';

/* ---------- 패널 ---------- */
export const num = (label, path, min, max, step, val) => `<label>${label}<input type="number" inputmode="decimal" id="${path.replace('.', '-')}" data-p="${path}" min="${min}" max="${max}" step="${step}" value="${+(+val).toFixed(2)}"></label>`;
export const fill = (v, a, b) => clamp((v - a) / (b - a) * 100, 0, 100).toFixed(1) + '%';
export const rng = (label, path, min, max, val, unit = '') => `<label><span>${label}</span> <output>${Math.round(val * 10) / 10}${unit}</output><input type="range" id="${path.replace('.', '-')}" data-p="${path}" data-u="${unit}" min="${min}" max="${max}" step="${max - min > 40 ? 1 : .1}" value="${val}" style="--v:${fill(val, min, max)}"></label>`;
export const colr = (label, path, val) => `<label>${label}<input type="color" id="${path.replace('.', '-')}" data-p="${path}" value="${val}"></label>`;
export const txt = (label, path, val) => `<label>${label}<input type="text" maxlength="40" id="${path.replace('.', '-')}" data-p="${path}" value="${esc(val)}"></label>`;
export const btn = (t, act, arg = '', o = '') => `<button data-a="${act}" data-v="${arg}" ${o}>${t}</button>`;
// 크기 칸: 배우는 키와 성별, 나머지는 가로 세로 높이. pre로 오른쪽 메뉴와 작은 메뉴의 칸을 구분한다
const field = (h, pre) => pre ? h.replace(/id="item-/g, `id="${pre}-`) : h;
export const sizeFields = (i, pre = '') => i.kind === 'soju' ? '' : field(i.kind === 'person' ? num('키 (cm)', 'item.cm', 100, 220, 1, i.h * 100) : SOLID[i.kind] ? num(SOLID[i.kind], 'item.all', .05, 12, .1, i.w) : i.kind === 'cylinder' ? num('지름', 'item.dia', .05, 20, .1, i.w) + num('높이', 'item.h', .05, 12, .1, i.h) : num('가로', 'item.w', .05, 20, .1, i.w) + num('세로', 'item.d', .05, 20, .1, i.d) + num('높이', 'item.h', .05, 12, .1, i.h), pre);
export const poseButtons = i => i.kind === 'person' ? `<h2>동작</h2><div class="poses">${Object.entries(POSES).map(([k, v]) => btn(v, 'pose', k, `aria-pressed="${(i.pose || 'stand') === k}"`)).join('')}</div>` : '';
export const sexButtons = i => i.kind === 'person' ? `<div class="pair">${btn('남자', 'sex', 'm', `aria-pressed="${i.sex !== 'f'}"`)}${btn('여자', 'sex', 'f', `aria-pressed="${i.sex === 'f'}"`)}</div>` : '';
const SIGN = { left: '<path d="M4 5v5h5M4.6 10a8 8 0 1 1-.4 4.6"/>', right: '<path d="M20 5v5h-5M19.4 10a8 8 0 1 0 .4 4.6"/>', del: '<path d="M6 6l12 12M18 6L6 18"/>', pen: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5"/>' }; export const sign = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGN[k]}</svg>`; export const named = t => `class="sign" title="${t}" aria-label="${t}"`;
export const turnButtons = () => btn(sign('left'), 'turn', 15, named('왼쪽으로 돌리기')) + btn(sign('right'), 'turn', -15, named('오른쪽으로 돌리기'));
hub.pop = false; // 물건을 눌렀을 때 옆에 뜨는 작은 메뉴
// 문밖 계단에 누운 사람(hub.pop이 'gag')이나 피아노('piano')를 눌렀을 때는 두 버튼만 보여 준다
export function renderPop() { const e = $('pop'), i = item(), gag = hub.pop === 'gag', piano = hub.pop === 'piano'; if (gag ? !hub.gagOn : piano ? !hub.pianoOn : !i) hub.pop = false; e.hidden = !hub.pop; if (!hub.pop) return;
  if (gag) { e.innerHTML = `<div class="bar1"><b>누워 있는 사람</b></div><div class="who2">${btn('그냥 두기', 'gagKeep')}${btn('안 보이게 숨기기', 'gagHide')}</div>`; return placePop(); }
  if (piano) { e.innerHTML = `<div class="bar1"><b>피아노</b></div><div class="who2">${btn('그대로 두기', 'gagKeep')}${btn('치우기', 'pianoHide')}</div>`; return placePop(); }
  e.innerHTML = `<div class="bar1"><b>${esc(i.name)}</b>${turnButtons()}${btn(sign('del'), 'del', '', 'class="sign del" title="삭제" aria-label="삭제"')}</div><div class="f">${sizeFields(i, 'pop')}</div>${i.kind === 'person' ? `<div class="who2">${sexButtons(i)}<select id="pop-pose" data-p="item.pose" aria-label="동작">${Object.entries(POSES).map(([k, v]) => `<option value="${k}" ${i.pose === k ? 'selected' : ''}>${v}</option>`).join('')}</select>${hub.wearDots(i)}</div>` : ''}`; placePop(); }
const popAt = () => { if (hub.pop === 'piano') { if (!hub.piano) return null; const b = new THREE.Box3().setFromObject(hub.piano), v = b.getCenter(new THREE.Vector3()); v.y = b.max.y; return v; } if (hub.pop !== 'gag') { const i = item(); return i && new THREE.Vector3(i.x, i.y + i.h, i.z); } const m = hub.gag; if (!m) return null; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, v = b.getCenter(new THREE.Vector3()); v.y = b.max.y; return m.localToWorld(v); };
function placePop() { const e = $('pop'), v = hub.pop && hub.cam && popAt(); if (!v) return; v.project(hub.cam); const W = view.clientWidth, H = view.clientHeight, w = e.offsetWidth, h = e.offsetHeight, x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2, up = y - h - 14; e.style.visibility = v.z > 1 ? 'hidden' : ''; e.style.transform = up >= 60 ? `translate(${clamp(x - w / 2, 8, Math.max(8, W - w - 8))}px,${up}px)` : `translate(${clamp(x + 50 + w > W ? x - w - 50 : x + 50, 8, Math.max(8, W - w - 8))}px,${clamp(y, 8, Math.max(8, H - h - 8))}px)`; }
hub.sizes = false, hub.exact = false; // 숫자 칸은 평소에 접어 둔다: 극장 치수, 고른 물건의 위치
export const folder = (label, act, on) => `<div class="row">${btn(label, act, on ? '' : '1', `aria-expanded="${on}"`)}</div>`;
export const sizePanel = () => { const s = hub.S.stage, f = (l, k, a, b, st = .05) => num(l, 'stage.' + k, a, b, st, s[k]); return `<h2>도면의 치수 (미터)</h2><p class="temp">앞 폭 <b>${hub.G.w.toFixed(2)}</b> · 전체 깊이 <b>${hub.G.d.toFixed(2)}</b> · 앞 직선까지 <b>${hub.G.line.toFixed(2)}</b> · 바닥 <b>${hub.G.area.toFixed(1)}㎡</b></p>
    <div class="f">${f('뒷벽 한 면', 'wall', 1, 20)}${f('무대각(°)', 'ang', 60, 170, 1)}${f('옆 꺾인 폭', 'notch', 0, 3)}${f('옆날개 길이', 'wing', .1, 5)}${f('둥근 앞부분', 'arc', .05, 4)}</div>
    <h2>SketchUp 파일의 높이 (미터)</h2><div class="f">${f('벽 높이', 'h', .5, 12)}${f('무대 단 높이', 'rise', 0, 2)}</div>
    <h2>사진을 보고 어림한 임시값</h2><p class="note">실제로 재서 맞춰 주세요.</p><div class="f">${f('조명 거는 높이', 'lamp', 2, 12, .1)}${f('첫 줄까지 거리', 'gap', .5, 10, .1)}${f('객석 줄 수', 'rows', 1, 20, 1)}${f('줄마다 높아지는 높이', 'step', 0, .6)}${f('왼쪽 가벽 높이', 'ph', 0, 6, .1)}${f('가벽 뒤 공간 폭', 'pw', .6, 3)}${f('뒤 모서리에서 나가는 문까지', 'exit', 0, 5)}${f('메인 문이 들어간 깊이', 'deep', 1.4, 5, .1)}${f('계단 디딤판 수', 'treads', 0, 8, 1)}</div>
    ${SHOW_SPACE ? `<h2>지나갈 폭</h2>${num('이보다 좁으면 빨간색', 'stage.pass', .3, 2, .05, s.pass)}<p class="note">0.6m는 한 사람이 지나가는 정도로 잡은 값이에요. 의상이 크거나 소품을 들고 지나가면 늘려 주세요.</p>` : ''}`; };

Object.assign(hub, { btn, renderPop, placePop });
