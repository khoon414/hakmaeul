/* 배치, 무대, 설정 메뉴 */
import { KINDS, PLAN } from './settings.js';
import { phone } from './kit.js';
import { hub, $, esc, clamp, fmt, SOLID, PANTS, SHOW_SPACE, item, light, sides, problems, free, narrow, commit, setTall } from './core.js';
import { buildLights, buildGuides } from './lights.js';
import { draw } from './view.js';
import { buildItems } from './things.js';
import { num, colr, btn, sizeFields, poseButtons, sexButtons, sign, named, turnButtons, renderPop, folder, sizePanel } from './ui.js';
import { things, wearDots, castPanel } from './cast.js';
import { rigPanel, lampPanel, lampWho, dimPanel, cuePanel } from './lamppanel.js';

// 물건 메뉴: 종류별로 묶고, 그림은 icons.webp 한 장에 차례대로 들어 있다
const ICONS = ['person:m', 'person:f', 'wall', 'doorwall', 'windowwall', 'table', 'chair', 'stool', 'sofa', 'bed', 'shelf', 'bench', 'platform', 'stairs', 'box', 'tree', 'lamp', 'cube', 'cuboid', 'cylinder', 'ball'];
const SHELF = [['도형', ['cube', 'cuboid', 'cylinder', 'ball']], ['벽', ['wall', 'doorwall', 'windowwall']], ['가구', ['table', 'chair', 'stool', 'sofa', 'bed', 'shelf', 'bench']], ['무대 장치와 소품', ['platform', 'stairs', 'box']]]; // 스탠드 조명(lamp)과 나무(tree)는 메뉴에서만 뺐다. 전에 놓아 둔 배치에서는 그대로 보인다
const icon = k => `<i class="pic" style="background-position-x:${(ICONS.indexOf(k) / (ICONS.length - 1) * 100).toFixed(3)}%"></i>`, iconOf = i => icon(i.kind === 'person' ? `person:${i.sex === 'f' ? 'f' : 'm'}` : i.kind);
const thing = k => btn(`${icon(k)}<span>${{ 'person:m': '남자 배우', 'person:f': '여자 배우' }[k] || KINDS[k][0]}</span>`, 'add', k);
// 고른 물건의 이름표. 연필을 누르면(hub.naming) 그 자리에서 이름을, 배우는 키까지 고친다. 저장은 saveName, 엔터와 Esc는 app.js가 받는다
hub.naming = '';
const whoIs = i => iconOf(i) + (hub.naming === i.id ? `<div class="rename"><label>이름<input type="text" id="who-name" maxlength="40" autocomplete="off" value="${esc(i.name)}"></label>${i.kind === 'person' ? `<label>키 (cm)<input type="number" inputmode="numeric" id="who-cm" min="100" max="220" step="1" value="${Math.round(i.h * 100)}"></label>` : ''}</div>`
  : `<div><h2>${esc(i.name)}</h2><p>${i.kind === 'person' ? `키 ${Math.round(i.h * 100)}cm` : SOLID[i.kind] ? `${SOLID[i.kind]} ${fmt(i.w)}` : i.kind === 'cylinder' ? `지름 ${fmt(i.w)}, 높이 ${fmt(i.h)}` : `${fmt(i.w)} × ${fmt(i.d)} × ${fmt(i.h)}`}</p></div>${btn(sign('pen'), 'rename', '', named(i.kind === 'person' ? '이름과 키 고치기' : '이름 고치기'))}`);
export function rename(id) { hub.naming = id; renderPanel(); $('who-name')?.focus(); $('who-name')?.select(); }
// 조명 이름. own에는 고치기 전의 원래 이름을 남겨 두고, 칸을 비우면 그 이름으로 돌아간다
function saveLamp(l, keep) { const e = $('who-name'); hub.naming = ''; if (!e) return; const own = l.own || l.name, name = e.value.trim() || own;
  if (keep && name !== l.name) { l.name = name; if (name === own) delete l.own; else l.own = own; commit(); buildLights(); draw(true); }
  if (light() === l && e.isConnected) document.querySelector('#panel .who').innerHTML = lampWho(l); }
// 적은 이름과 키를 넣고 이름표만 다시 그린다. 메뉴 전체를 다시 그리면 바깥에서 누르던 버튼이 사라져 눌리지 않는다
export function saveName(keep = true) { const l = hub.S.rig.find(q => q.id === hub.naming); if (l) return saveLamp(l, keep); const i = hub.S.items.find(q => q.id === hub.naming), e = $('who-name'), c = $('who-cm'); hub.naming = ''; if (!e || !i) return;
  if (keep) { const name = e.value.trim() || KINDS[i.kind][0], cm = c && c.value !== '' && Number.isFinite(+c.value) ? clamp(Math.round(+c.value), 100, 220) : 0, tall = !!cm && cm !== Math.round(i.h * 100); if (name !== i.name || tall) { i.name = name; if (tall) setTall(i, cm); commit(); buildItems(); buildLights(); buildGuides(); draw(true); } }
  if (item() === i && e.isConnected) document.querySelector('#panel .who').innerHTML = whoIs(i); renderPop(); }
const PANELS = {
  place() { const i = item(); return i ? `<div class="top">${btn(i.kind === 'person' ? '배우 목록' : '물건 목록', 'none', '', 'class="back"')}</div><div class="who">${whoIs(i)}</div>${SHOW_SPACE ? '<div id="gaps"></div>' : ''}${sexButtons(i)}${poseButtons(i)}${i.kind === 'person' ? `<h2>옷 색</h2>${wearDots(i)}` : ''}
    <div class="acts">${turnButtons()}${btn('복제', 'copy')}${btn('삭제', 'del')}</div>
    <div class="f">${colr(i.kind === 'person' ? '윗옷 색' : '색', 'item.color', i.color)}${i.kind === 'person' ? colr('바지 색', 'item.pants', i.pants || PANTS) : ''}</div>${i.set ? `<div class="row">${btn('이어 세운 벽 모두 같은 색', 'setAll', '', `class="tick" aria-pressed="${!hub.alone}"`)}</div>` : ''}${i.kind === 'wall' ? `<div class="row">${btn('그림 붙이기', 'pic', 'item')}${i.img ? btn('그림 제거', 'unpic', 'item') : ''}</div>` : ''}
    ${folder(hub.exact ? '숫자 접기' : i.kind === 'person' ? '위치를 숫자로 고치기' : '크기와 위치를 숫자로 고치기', 'exact', hub.exact)}${hub.exact ? `<h2>${i.kind === 'person' ? '위치' : '크기와 위치'} (미터)</h2><div class="f">${i.kind === 'person' ? '' : sizeFields(i)}${num('각도(°)', 'item.r', -360, 360, 5, i.r)}${num('좌우 (가운데 0)', 'item.x', -20, 20, .05, i.x)}${num('앞뒤 (객석 쪽 +)', 'item.z', -20, 20, .05, i.z)}${i.kind === 'person' ? '' : num('바닥에서 높이', 'item.y', 0, 12, .1, i.y)}</div>` : ''}`
    : `<div class="pair">${btn('물건', 'shelf', 'things', `aria-pressed="${hub.shelf === 'things'}"`)}${btn('배우', 'shelf', 'cast', `aria-pressed="${hub.shelf === 'cast'}"`)}</div>` + (hub.shelf === 'cast' ? castPanel() : `${SHELF.map(([t, l]) => `<h2>${t}</h2><div class="things">${l.map(thing).join('')}${t === '벽' ? btn('<i class="pic walls"></i><span>벽 기본 세팅</span>', 'wallSet') : ''}</div>`).join('')}${SHOW_SPACE ? '<h2>남는 공간</h2><div id="gaps"></div>' : ''}<div class="foot"><p class="note">${things().length ? `놓은 물건 ${things().length}개` : '누르면 무대에 놓여요.'}</p>${btn('도구 모두 삭제', 'clearThings', '', things().length ? '' : 'disabled')}</div>`); },
  stage() { const s = hub.S.stage, tint = (label, k, a) => `<div class="tint">${colr(label, 'stage.' + k, s[k])}${btn('기본값으로', a, '', s[k] === PLAN[k] ? 'disabled' : '')}</div>`; return `<h2>뒷벽</h2><div class="pair">${btn('원목 벽', 'cloth', '', `aria-pressed="${!s.cloth}"`)}${btn('천', 'cloth', '1', `aria-pressed="${s.cloth}"`)}</div>${s.cloth ? tint('천 색', 'clothC', 'plainWall') : tint('벽 색', 'back', 'plainWall')}
    <h2>무대 바닥</h2><div class="pair">${btn('나무 바닥', 'floorDark', '', `aria-pressed="${!s.dark}"`)}${btn('한 가지 색', 'floorDark', '1', `aria-pressed="${s.dark}"`)}</div>${s.dark ? tint('칠할 색', 'paint', 'plainFloor') : tint('나무 색', 'floor', 'plainFloor')}${s.dark ? '<p class="note">나무 무늬 없이 고른 색으로만 칠해요.</p>' : ''}
    <h2>무대 앞면</h2><div class="pair">${btn('나무 앞면', 'front', '', `aria-pressed="${!s.front}"`)}${btn('천', 'front', '1', `aria-pressed="${s.front}"`)}</div>${s.front ? tint('천 색', 'frontC', 'plainFront') : ''}`; },
  light() { return hub.sub === 'cue' ? cuePanel() : hub.sub === 'dim' ? dimPanel() : light() ? lampPanel(light()) : rigPanel(); },
  dim: () => dimPanel(),
  save() { return `<div class="top">${btn('닫기', 'gear', '', 'class="back"')}</div>`+`<h2>저장</h2><p>바꾼 내용은 이 기기의 브라우저에 자동으로 저장돼요. 다른 사람에게는 보이지 않아요.</p>
    <h2>공연팀과 공유하기</h2><div id="shared"></div>
    <div class="row">${btn('내 배치 코드 복사', 'export', '', 'class="main"')}</div><label for="code">받은 코드로 열기</label><div class="put"><input id="code" autocomplete="off" spellcheck="false" placeholder="HM1-…">${btn('열기', 'import')}</div><p class="note">코드를 채팅으로 보내면 받은 사람이 여기에 붙여넣어 열 수 있어요. 직접 올린 그림은 함께 가지 않아요.</p>
    <h2>화면 속도</h2><div class="pair">${[['auto', '자동'], ['lite', '가볍게'], ['high', '선명하게']].map(([k, t]) => btn(t, 'quality', k, `aria-pressed="${hub.quality === k}"`)).join('')}</div><p class="note">느리면 ‘가볍게’를 고르세요. 그림자와 빛 효과를 끄고 해상도를 낮춰요.</p>
    <h2>빛과 그림자</h2><label class="chk"><input type="checkbox" id="c-fx" data-c="fx" ${hub.fx ? 'checked' : ''}>빛 효과</label><p class="note">켜진 렌즈가 은은하게 번져 보이고, 엘립과 소파는 옅은 빛줄기도 보여요. 실제 무대에서는 공기에 따라 거의 안 보일 수도 있어요.</p>
    ${phone ? '' : `<label class="chk"><input type="checkbox" id="c-soft" data-c="soft" ${hub.soft ? 'checked' : ''}>실제 같은 그림자</label><p class="note">켜진 조명이 모두 그림자를 만들고, 물체에서 멀수록 흐려져요. 끄면 가장 밝은 조명 4대만 그림자를 만들어요.</p>`}
    ${SHOW_SPACE ? `<label class="chk"><input type="checkbox" id="c-floor" data-c="floor" ${hub.showFloor ? 'checked' : ''}>바닥에 지나갈 수 있는 곳 표시</label>` : ''}
    <h2>극장 치수</h2>${folder(hub.sizes ? '치수 숫자 접기' : '치수를 숫자로 고치기', 'sizes', hub.sizes)}${hub.sizes ? sizePanel() : ''}
    <h2>처음으로</h2><div class="row">${btn('무대 비우기', 'clear')}${btn('초기화하기', 'reset')}</div><p class="note">무대 비우기는 물건과 배우만 치워요. 초기화하기는 조명, 색, 치수까지 모두 처음 상태로 돌려요. 둘 다 ‘되돌리기’로 돌아올 수 있어요. 극장 입구에 누운 사람을 숨겼다면 초기화할 때 다시 나와요.</p><p class="note">배우 모델: MakeHuman(CC0, 누구나 자유롭게 쓸 수 있는 모델)을 고쳐서 썼어요.</p>`; } };
export function gapInfo() {
  const g = $('gaps'); if (!g) return; const i = item(), pass = hub.S.stage.pass;
  if (i) { const bad = problems().filter(p => p[2] === i.id && !/m$/.test(p[1]) || p[0].endsWith('↔ ' + i.name) && p[1] === '겹침'); g.innerHTML = `<ul>${sides(i).map(s => `<li><span>${s.name} · ${esc(s.to)}까지</span><b class="${s.d >= pass ? 'ok' : 'bad'}">${s.d < 0 ? '밖으로 나감' : s.d < .03 ? '붙어 있음' : fmt(s.d)}</b></li>`).join('')}${bad.map(p => `<li class="bad"><span>${esc(p[0])}</span><b>${p[1]}</b></li>`).join('')}</ul><p class="note"><b class="ok">초록</b>은 지나갈 수 있고, <b class="bad">빨강</b>은 ${fmt(pass)}보다 좁아요.</p>`; return; }
  const p = problems(), all = hub.G.area; g.innerHTML = `<p class="big">${free.toFixed(1)}㎡</p><p>무대 바닥 ${all.toFixed(1)}㎡ 가운데 비어 있는 넓이예요. ${narrow >= .1 ? `이 중 약 ${narrow.toFixed(1)}㎡는 좁아서 사람이 들어가기 어려워요(바닥의 빨간 부분).` : ''}</p>${p.length ? `<h2>좁거나 겹친 곳</h2><ul>${p.slice(0, 12).map(q => `<li><span>${esc(q[0])}</span><b class="bad">${q[1]}</b></li>`).join('')}</ul>${p.length > 12 ? `<p class="note">외 ${p.length - 12}곳</p>` : ''}` : '<p class="ok">좁거나 겹친 곳이 없어요.</p>'}`;
}
export function renderPanel() { if ($('who-name')) saveName(); document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === (hub.tab === 'light' ? hub.sub : hub.tab))); $('gear').setAttribute('aria-pressed', hub.tab === 'save'); $('panel').classList.toggle('desk', hub.tab === 'light' || hub.tab === 'dim'); const top = $('panel').scrollTop; $('panel').innerHTML = PANELS[hub.tab](); $('panel').scrollTop = top; if (hub.tab === 'save') hub.renderShared(); gapInfo(); renderPop(); hub.trail(); }
export function choose(id) { if (id === hub.sel && (!id || hub.tab === 'place')) return; hub.sel = id; hub.pop = false; if (id && hub.tab !== 'place') hub.tab = 'place'; buildLights(); buildGuides(); renderPanel(); if (id) $('panel').scrollTop = 0; draw(true); }

Object.assign(hub, { thing, gapInfo, renderPanel, choose });
