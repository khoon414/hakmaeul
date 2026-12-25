/* 누르고 끄는 동작을 모아 시작하는 곳 */
import * as THREE from 'three';
import { WEAR, WALLS, MAXCAST, PLAN, BARS, GEAR } from './settings.js';
import { hub, $, clamp, uid, mk, chName, flip, offOf, outOf, MAXL, outlet, lt, basicRig, mkScene, basicScenes, plan, hall, inStage, edgeD, fits, wallSet, first, fresh, clean, SHOW_SPACE, MAXITEMS, KEY, store, cue, item, light, spotAt, past, future, saved, commit, travel, hist, toast, poly, overlap, sides, problems, free, narrow, setTall } from './core.js';
import './kit.js';
import { openFiles, closeFiles, fileAct, guard } from './files.js';
import { groundAt, shelfSpot, buildItems } from './things.js';
import { buildStage, paintFloor } from './theater.js';
import { lamps, level, buildLights, goScene, buildGuides, steer } from './lights.js';
import { beam } from './haze.js';
import { markCam, rebuild, draw, setQuality, size, CAMS, gliding, halt, showLight, unlamp, lightMode, dressMode, look, snap, shotAct, shift, climb, init3d } from './view.js';
import { fill, renderPop } from './ui.js';
import { cast, team, dress, most, lineUp } from './cast.js';
import { opened, lampOrder, meter, watts, sheet, allText, allSwitch, paintBulbs } from './lamppanel.js';
import { gapInfo, renderPanel, choose, rename, saveName } from './panels.js';
import { toCode, fromCode, openCode, board, openBoard, renderShared, notes, putPlan, dropPlan } from './share.js';

// 사이트 안에서 띄우는 확인 창. 누른 대답을 돌려준다
function ask(title, text, yes, no) { return new Promise(done => { const d = $('ask'); if (d.open) d.close(); d.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="row"><button value="" autofocus>${no}</button><button value="yes" class="main">${yes}</button></div>`; d.returnValue = ''; d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); else if (e.target === d) d.close(''); }; d.onclose = () => done(d.returnValue === 'yes'); held.clear(); d.showModal(); }); }
// 벽 기본 세팅: 색을 먼저 묻고 세운다. 이미 그 자리에 선 벽은 새로 세우지 않고 자리와 색만 맞춘다. 다른 물건은 건드리지 않는다
function askWall(now, all) { return new Promise(done => { const d = $('ask'); if (d.open) d.close(); const known = WALLS.some(w => w[1] === now);
  d.innerHTML = `<h2>${all ? '벽 색을 무엇으로 바꿀까요?' : '어떤 색 벽을 세울까요?'}</h2><div class="gels">${WALLS.map(([t, c]) => `<button data-c="${c}" aria-label="${t}" title="${t}" aria-pressed="${c === now}" style="--c:${c}"></button>`).join('')}</div><label class="own"><input type="color" value="${now}"><span>직접 고르기</span></label><div class="row"><button value="">그만두기</button><button value="yes" class="main">${all ? '색 바꾸기' : '벽 세우기'}</button></div>`;
  let color = now; const own = d.querySelector('.own'), mark = () => { d.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color)); own.classList.toggle('on', !WALLS.some(w => w[1] === color)); own.firstChild.value = color; }; own.classList.toggle('on', !known); own.firstChild.oninput = e => { color = e.target.value; mark(); };
  d.returnValue = ''; d.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.c) { color = b.dataset.c; mark(); } else if (b) d.close(b.value); else if (e.target === d) d.close(''); }; d.onclose = () => done(d.returnValue === 'yes' ? color : ''); held.clear(); d.showModal(); }); }
async function raiseWalls() {
  const spots = wallSet(), at = w => hub.S.items.find(q => q.kind === 'wall' && Math.hypot(q.x - w.x, q.z - w.z) < .15 && Math.abs(q.r - w.r) < 3), all = spots.every(at), color = await askWall(hub.S.items.find(q => q.set)?.color || WALLS[0][1], all); if (!color) return;
  const add = spots.filter(w => { const q = at(w); if (q) Object.assign(q, { x: w.x, z: w.z, r: w.r, w: w.w, d: w.d, set: true }); return !q; }); if (hub.S.items.length + add.length > MAXITEMS) return toast('물건과 배우는 모두 120개까지 놓을 수 있어요.');
  hub.S.items.push(...add); hub.S.items.forEach(q => { if (q.set) q.color = color; }); hub.sel = null; hub.pop = false; commit(); rebuild('items'); toast(add.length ? `벽 ${add.length}장을 세웠어요. ‘되돌리기’를 누르면 없어져요.` : '벽 색을 모두 바꿨어요.');
}
async function resetAll() {
  if (!await guard('모두 처음 상태로 돌릴까요?', '놓은 물건과 배우, 조명과 디머, 장면, 벽과 바닥 색, 극장 치수가 모두 처음 값으로 돌아가요. 저장한 데이터와 의견, 공유 목록은 지워지지 않아요.', '초기화하기', true)) return;
  hub.S = first(); hub.sel = hub.selL = null; hub.pop = hub.solo = false; hub.follow = hub.showGuides = hub.gagOn = hub.pianoOn = true; store.set(KEY + '-gag', true); store.set(KEY + '-piano', true); commit(); rebuild(); look('free'); toast('처음 상태로 돌렸어요. ‘되돌리기’를 누르면 전으로 돌아가요.');
}
function setCast(n) { const t = team()[0]?.team; cast.n = clamp(n, 1, t ? most(t) : MAXCAST); if (t) lineUp(t, false, true); else renderPanel(); }
// 조명을 한꺼번에 떼거나 바꾸는 버튼. 저장하지 않은 배치이면 먼저 묻는다. 도구와 배우를 지우는 버튼은 묻지 않는다(되돌리기로 한 번에 돌아온다): [묻는 말, 무엇이 사라지는지, 버튼 글자]
const WIPES = { rigBasic: ['기본 조명으로 바꿀까요?', '지금 단 조명과 장면이 모두 기본값으로 바뀌어요.', '바꾸기'], rigClear: ['조명을 모두 뗄까요?', '지금 단 조명이 모두 사라져요.', '떼기'] };
function act(a, v, sure) {
  if (Object.hasOwn(WIPES, a) && !sure) return void guard(...WIPES[a]).then(ok => ok && act(a, v, true));
  const i = item(), c = cue(), s = hub.S.stage, g = hub.G; let what = 'items';
  if (a === 'add') { if (hub.S.items.length >= MAXITEMS) return toast('물건과 배우는 모두 120개까지 놓을 수 있어요.'); const [kind, sex] = v.split(':'), o = mk(kind, 0, 0, 0, sex ? { ...dress(sex === 'f' ? 5 : 0, sex), id: uid() } : {}); // 빈자리를 앞쪽부터 찾는다
    let best = kind === 'soju' ? shelfSpot(i) : null; if (best) o.r = best.r; for (let z = g.d / 2 - 1.4; z > -g.d / 2 && !best; z -= .3) for (let k = 0; k * .3 < g.w / 2; k++) { for (const sg of [1, -1]) { const t = { ...o, x: k * .3 * sg, z }; if (fits(poly(t)) && !hub.S.items.some(q => overlap(poly(t), poly(q)))) { best = best || t; break; } } if (best) break; }
    if (best) { o.x = +best.x.toFixed(2); o.z = +best.z.toFixed(2); } hub.S.items.push(o); hub.sel = o.id; hub.pop = false; }
  else if (a === 'turn' && i) i.r = ((i.r + +v + 540) % 360) - 180;
  else if (a === 'sex' && i) i.sex = v;
  else if (a === 'pose' && i) i.pose = v;
  else if (a === 'wallSet') return void raiseWalls();
  else if (a === 'setAll' && i) { hub.alone = !hub.alone; if (!hub.alone) hub.S.items.forEach(q => { if (q.set) q.color = i.color; }); }
  else if (a === 'copy' && i) { if (hub.S.items.length >= MAXITEMS) return; const o = { ...i, id: uid(), x: +(i.x + (i.kind === 'soju' ? .1 : .3)).toFixed(2), z: +(i.z + (i.kind === 'soju' ? 0 : .3)).toFixed(2) }; delete o.set; hub.S.items.push(o); hub.sel = o.id; hub.pop = false; }
  else if (a === 'del' && i) { hub.S.items = hub.S.items.filter(o => o !== i); hub.sel = null; }
  else if (a === 'pic') { picFor = v; $('pic').value = ''; return $('pic').click(); }
  else if (a === 'unpic') { if (i) i.img = ''; }
  else if (a === 'cloth') { s.cloth = !!v; what = 'all'; }
  else if (a === 'front') { s.front = !!v; what = 'all'; }
  else if (a === 'booth') { s.booth = !!v; what = 'all'; }
  else if (a === 'floorDark') { s.dark = !!v; what = 'all'; }
  else if (a === 'plainWall') { const k = s.cloth ? 'clothC' : 'back'; s[k] = PLAN[k]; what = 'all'; } // 지금 고른 재료의 처음 색으로: 천은 검은색, 원목은 원목 색
  else if (a === 'plainFloor') { const k = s.dark ? 'paint' : 'floor'; s[k] = PLAN[k]; what = 'all'; }
  else if (a === 'plainFront') { s.frontC = PLAN.frontC; what = 'all'; }
  else if (a === 'none') { hub.shelf = item()?.kind === 'person' ? 'cast' : 'things'; choose(null); $('panel').scrollTop = 0; return; }
  else if (a === 'shelf') { hub.shelf = v; $('panel').scrollTop = 0; return renderPanel(); }
  else if (a === 'castN') return setCast(cast.n + +v);
  else if (a === 'castMix') { cast.mix = v; const t = team()[0]?.team; return t ? lineUp(t, true, true) : renderPanel(); }
  else if (a === 'form') return lineUp(v);
  else if (a === 'castClear') { hub.S.items = hub.S.items.filter(q => q.kind !== 'person'); hub.sel = null; }
  else if (a === 'wear' && i) { [, i.color, i.pants] = WEAR[v]; }
  else if (a === 'sub') { hub.sub = v; $('panel').scrollTop = 0; } // 고른 조명과 보던 시점은 그대로 둔다. 장면과 디머를 오가며 그 자리에서 확인할 수 있게
  else if (a === 'addBar') { hub.addBar = +v; return renderPanel(); } // 새 조명을 달 바튼
  else if (a === 'adding' || a === 'editing') { if (a === 'adding') hub.adding = !!v; else hub.editing = !!v; return renderPanel(); }
  else if (a === 'lampStep') { const l = lampOrder(), k = l.findIndex(q => q.id === hub.selL); hub.selL = l[(k + +v + l.length) % l.length]?.id || null; a = 'light'; }
  else if (a === 'sceneMove') { const k = hub.S.scenes.indexOf(c), to = k + +v; if (!hub.S.scenes[to]) return; hub.S.scenes.splice(k, 1); hub.S.scenes.splice(to, 0, c); }
  else if (a === 'sceneNew') { if (hub.S.scenes.length >= 30) return toast('장면은 30개까지 만들 수 있어요.'); const o = mkScene(`새 장면 ${hub.S.scenes.length + 1}`, 10, {}); hub.S.scenes.push(o); hub.S.scene = o.id; hub.editing = true; }
  else if (a === 'scene' || a === 'step') { const k = hub.S.scenes.indexOf(c), to = a === 'step' ? hub.S.scenes[k + +v]?.id : v; if (!to || to === c.id) return; goScene(to); commit(); renderPanel(); draw(); return; }
  else if (a === 'sceneAdd') { if (hub.S.scenes.length >= 30) return toast('장면은 30개까지 만들 수 있어요.'); const o = { ...c, id: uid(), name: (c.name + ' 복사').slice(0, 40), lv: { ...c.lv }, ...offOf(c.off) }; hub.S.scenes.splice(hub.S.scenes.indexOf(c) + 1, 0, o); hub.S.scene = o.id; }
  else if (a === 'sceneDel') { hub.S.scenes = hub.S.scenes.filter(x => x !== c); hub.S.scene = hub.S.scenes[0].id; }
  else if (a === 'gear') return toggleGear();
  else if (a === 'dark') allSwitch(c);
  else if (a === 'dim') flip(c, v);
  else if (a === 'light') { hub.selL = hub.selL === v || !v ? null : v; $('panel').scrollTop = 0; }
  else if (a === 'lightAdd' || a === 'lightCopy' && light()) { if (hub.S.rig.length >= MAXL) return toast(`조명은 ${MAXL}대까지 달 수 있어요.`); const o = light(), bar = hub.addBar, taken = hub.S.rig.filter(q => q.bar === bar).map(q => q.x); let x = 0; for (let k = 0; k < 40; k++) { x = Math.ceil(k / 2) * .45 * (k % 2 ? -1 : 1); if (Math.abs(x) < (bar < 3 ? BARS[bar][1] : 9) / 2 && taken.every(q => Math.abs(q - x) > .4)) break; } const l = a === 'lightCopy' ? { ...o, id: uid(), x: +clamp(o.x + (o.x > 3.5 ? -.5 : .5), -9, 9).toFixed(2) } : lt(v, bar, +x.toFixed(2), +(x * .7).toFixed(2), bar ? .8 : -.6); hub.S.rig.push(l); hub.selL = l.id; if (l.ch && !outOf(c, l.ch)) { flip(c, l.ch, true); c.lv[l.ch] ||= 80; toast(`${chName(l.ch)}을 ${Math.round(c.lv[l.ch])}%로 켰어요.`); } $('panel').scrollTop = 0; }
  else if (a === 'lightSee') return showLight(true);
  else if (a === 'lightDel') { hub.S.rig = hub.S.rig.filter(l => l.id !== hub.selL); hub.selL = null; }
  else if (a === 'gel' && light()) light().color = v;
  else if (a === 'rigBasic') { hub.S.rig = basicRig(); hub.S.scenes = basicScenes(); hub.S.scene = hub.S.scenes[0].id; hub.selL = null; }
  else if (a === 'rigClear') { hub.S.rig = []; hub.selL = null; }
  else if (a === 'rigList') { const e = $('sheet'); e.hidden = false; e.value = sheet(); e.select(); navigator.clipboard?.writeText(e.value).then(() => toast('설치 목록을 복사했어요.'), () => toast('목록을 골라 두었어요. 직접 복사해 주세요.')); return; }
  else if (a === 'sizes' || a === 'exact') { if (a === 'sizes') hub.sizes = !!v; else hub.exact = !!v; renderPanel(); if (a === 'exact' && v) $('panel').scrollTop = 1e6; return; }
  else if (a === 'rename') { const o = hub.tab === 'light' ? light() : i; return o && rename(o.id); }
  else if (a === 'quality') { hub.quality = v; hub.few = hub.thin = false; if (v === 'auto') { hub.lite = false; hub.slow = 0; } store.set(KEY + '-q', v); setQuality(); return renderPanel(); }
  else if (a === 'clear') { hub.S.items = []; hub.sel = null; }
  else if (a === 'clearThings') { hub.S.items = hub.S.items.filter(q => q.kind === 'person'); hub.sel = null; }
  else if (a === 'reset') return resetAll();
  else if (a === 'gagKeep') { hub.pop = false; return renderPop(); }
  // 숨긴 것은 이 브라우저에만 따로 적어 둔다. 배치(hub.S)에 넣지 않아서 되돌리기나 공유와는 상관없고, 초기화하기로만 돌아온다
  else if (a === 'pianoHide') { hub.pianoOn = hub.pop = false; store.set(KEY + '-piano', false); renderPop(); buildStage(); draw(true); return toast('피아노를 치웠어요. 설정에서 ‘초기화하기’를 했을 때만 다시 나와요.'); }
  else if (a === 'gagHide') { hub.gagOn = hub.pop = false; store.set(KEY + '-gag', false); renderPop(); buildStage(); draw(true); return toast('숨겼어요. 설정에서 ‘초기화하기’를 했을 때만 다시 나와요.'); }
  else if (a === 'import') return openCode($('code').value).then(ok => ok && closeFiles());
  else if (a === 'planPut') return putPlan();
  else if (a === 'planOpen') { const p = board.list[v]; return p && openCode(p.c, p.n).then(ok => ok && closeFiles()); }
  else if (a === 'planDel') { board.ask = board.list[v]?.i || ''; return renderShared(); }
  else if (a === 'planKeep') { board.ask = ''; return renderShared(); }
  else if (a === 'planDrop') return dropPlan(board.list[v]);
  commit(); rebuild(what); if (a === 'dim') $('sw-' + v)?.focus({ preventScroll: true }); if (['light', 'lightAdd', 'lightCopy', 'lightDel', 'rigBasic'].includes(a)) showLight();
}
let picFor = '';
$('pic').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f);
  try { const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const id = uid(); hub.imgs[id] = c.toDataURL('image/jpeg', .82);
    if (item()) item().img = id;
    const used = new Set([hub.S.stage.backImg, ...hub.S.items.map(i => i.img)]), keep = Object.fromEntries(Object.entries(hub.imgs).filter(([k]) => used.has(k))); if (!store.set(KEY + '-img', keep)) toast('그림이 커서 저장은 못 했어요. 새로 열면 다시 올려 주세요.'); commit(); rebuild(); }
  catch { toast('이 그림은 열 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.'); } finally { URL.revokeObjectURL(url); } });
const target = p => p === 'stage' ? hub.S.stage : p === 'item' ? item() : p === 'cue' ? cue() : p === 'lv' ? cue().lv : light();
function setField(e, done) { const p = e.dataset.p; if (!p) return; const [o, k] = p.split('.'), t = target(o); if (!t) return;
  if (e.type === 'number' || e.type === 'range') { if (e.value === '' || !Number.isFinite(+e.value)) { if (done) e.value = k === 'cm' ? Math.round(t.h * 100) : k === 'all' || k === 'dia' ? t.w : Math.round((t[k] ?? 0) * 100) / 100; return; } let v = +e.value; if (!done && (v < +e.min || v > +e.max)) return; v = clamp(v, +e.min, +e.max); if (k === 'rows' || k === 'treads') v = Math.round(v); if (done) { e.value = v; document.querySelectorAll(`[data-p="${p}"]`).forEach(q => { if (q !== e) { q.value = v; if (q.type === 'range') q.style.setProperty('--v', fill(v, +q.min, +q.max)); } }); } if (k === 'cm') setTall(t, v); else if (k === 'all') t.w = t.h = t.d = v; else if (k === 'dia') t.w = t.d = v; else if (k === 'pan' || k === 'tilt') steer(t, { [k]: v }); else t[k] = v; if (o === 'item' && k === 'y') t.auto = false; if (o === 'lv' && !v) delete t[k]; if (e.type === 'range') { e.style.setProperty('--v', fill(v, +e.min, +e.max)); const w = e.parentNode.querySelector('output'), q = e.parentNode.querySelector('.pct input'); if (w) w.textContent = Math.round(v * 10) / 10 + e.dataset.u; if (q) q.value = Math.round(v); } }
  else if (e.type === 'text') { if (e.value.trim()) t[k] = e.value; else if (done) e.value = t[k]; } else if (k === 'bar') { t.bar = +e.value; if (t.bar < 3) t.x = clamp(t.x, -BARS[t.bar][1] / 2, BARS[t.bar][1] / 2); t.ch = outlet(t.bar, t.x); } else { t[k] = e.value; if (k === 'type') { const g = GEAR[t.type]; t.angle = g[4]; for (const n of ['name', 'own']) if (Object.values(GEAR).some(q => q[0] === t[n])) t[n] = g[0]; } }
  if (o === 'item' && k === 'color' && t.set && !hub.alone) hub.S.items.forEach(q => { if (q.set) q.color = t.color; }); // 이어 세운 벽은 한꺼번에 칠한다
  if (o === 'stage') { buildStage(); buildItems(); if (SHOW_SPACE) paintFloor(); } else if (o === 'item') { buildItems(); if (done && SHOW_SPACE) paintFloor(); }
  buildLights(); buildGuides(); gapInfo(); if ($('meter')) { $('meter').innerHTML = meter(cue()); $('watts').innerHTML = watts(cue()); } if (o === 'lv' || o === 'cue') { paintBulbs(); const q = document.querySelector('#panel [data-a=dark]'); if (q) q.textContent = allText(cue()); } draw(true); if (done) { commit(); if (e.tagName === 'SELECT' || k === 'color' && o === 'light' || o === 'stage' && e.type === 'color') renderPanel(); if (o === 'light' && (k === 'bar' || k === 'type')) showLight(); if (o === 'stage' && e.type === 'number' && k !== 'pass') { look(CAMS[hub.camName] ? hub.camName : 'free'); renderPanel(); } if (e.type === 'text') renderPanel(); } }
$('panel').addEventListener('input', e => { if (e.target.id === 'cast-range') $('cast-n').textContent = e.target.value; else if (!e.target.closest('.pct')) setField(e.target, false); });
$('panel').addEventListener('focusin', e => { if (e.target.closest('.pct')) e.target.select(); }); $('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.pct')) e.target.blur(); });
$('panel').addEventListener('change', e => { if (e.target.id === 'cast-range') return setCast(+e.target.value); const c = e.target.dataset.c, v = e.target.checked; if (!c) return setField(e.target, true); if (c === 'measured') { hub.S.stage.temp = !v; commit(); renderPanel(); } else if (c === 'floor') { hub.showFloor = v; draw(); } else if (c === 'follow') { hub.follow = v; showLight(); } else if (c === 'solo') { hub.solo = v; buildLights(); renderPanel(); draw(true); } else if (c === 'fx') { hub.fx = v; hub.thin = false; hub.slow = 0; store.set(KEY + '-fx', v); buildLights(); draw(true); } else if (c === 'soft') { hub.soft = v; hub.few = false; hub.slow = 0; store.set(KEY + '-soft', v); buildLights(); draw(true); } else if (c === 'guides') { hub.showGuides = v; buildLights(); draw(true); } });
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
// 이름표 고치기: 엔터와 바깥 누르기는 저장, Esc는 취소. 한글을 조합하는 중의 엔터는 글자를 마치는 것이라 넘긴다
$('panel').addEventListener('keydown', e => { if (!e.target.closest('.rename') || e.isComposing || e.key !== 'Enter' && e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); saveName(e.key === 'Enter'); document.querySelector('.who .sign')?.focus(); });
$('panel').addEventListener('focusout', e => { const r = e.target.closest('.rename'); if (r && hub.naming && !r.contains(e.relatedTarget) && document.hasFocus()) saveName(); });
$('pop').addEventListener('input', e => setField(e.target, false));
$('pop').addEventListener('change', e => setField(e.target, true));
// 휴대폰에서 물건을 눌러 작은 메뉴가 손가락 바로 밑에 뜨면 같은 손짓이 메뉴 버튼까지 누른다. 메뉴 안에서 시작한 누름만 받는다(e.detail이 0이면 키보드)
let popDown = false; addEventListener('pointerdown', e => popDown = $('pop').contains(e.target), true);
$('pop').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && (popDown || !e.detail)) act(b.dataset.a, b.dataset.v); });
addEventListener('keydown', e => { if (e.key === 'Escape' && hub.pop) { hub.pop = false; renderPop(); } });
/* 브라우저의 뒤로, 앞으로 가기는 오른쪽 메뉴에서 열었던 화면 사이를 오간다. 맨 앞의 '문턱'(edge)까지 돌아오면 나갈지 물어본다.
   Claude 안의 페이지는 바깥 창의 기록을 건드리지 않도록 쓰지 않는다 */
const SITE = !window.claude; let armed = false, going = false, leaving = false;
const here = () => hub.tab === 'light' ? { tab: hub.tab, sub: hub.sub, selL: hub.selL } : hub.tab === 'place' ? { tab: hub.tab, shelf: hub.shelf, sel: hub.sel } : { tab: hub.tab }, face = v => [v.tab, v.sub, v.shelf && !v.sel ? v.shelf : '', !!v.sel, !!v.selL].join();
const dirty = () => past.length + future.length > 0 || !!notes.text.trim();
function trail() { if (!SITE || !armed || going || !hub.cam) return; const v = here(), old = history.state?.hm; if (old && old !== 'edge' && face(old) === face(v)) history.replaceState({ hm: v }, ''); else if (!old || face(old) !== face(v)) { leaving = false; history.pushState({ hm: v }, ''); } }
// 브라우저는 사람이 누르기 전에 만든 기록을 건너뛰므로, 처음 누를 때 문턱을 만든다
function arm() { if (armed || !SITE || !hub.S) return; armed = true; if (!history.state?.hm) { history.replaceState({ hm: 'edge' }, ''); history.pushState({ hm: here() }, ''); } else trail(); }
function openView(v) {
  going = true; if ((v.tab === 'light') !== (hub.tab === 'light')) lightMode(v.tab === 'light');
  if (v.tab === 'light') { const id = hub.S.rig.some(l => l.id === v.selL) ? v.selL : null, moved = id !== hub.selL; hub.sub = v.sub; hub.selL = id; buildLights(); renderPanel(); if (moved) showLight(); draw(true); }
  else { goTab(v.tab); if (v.tab === 'place') { hub.shelf = v.shelf; hub.sel = hub.S.items.some(i => i.id === v.sel) ? v.sel : null; hub.pop = false; buildGuides(); renderPanel(); draw(true); } }
  going = false;
}
async function leave() {
  if (leaving) return; if (dirty()) { const text = !saved ? '이 브라우저에 저장하지 못해서, 나가면 지금 배치가 사라져요. 먼저 위의 공유 버튼에서 코드를 복사해 두세요.' : `지금 배치는 이 기기에 저장돼 있어서 다시 열면 그대로 보여요. 하지만 되돌리기 기록${notes.text.trim() ? '과 아직 보내지 않은 의견' : ''}은 사라져요.`; if (!await ask('사이트에서 나갈까요?', text, '나가기', '계속 작업하기')) { history.pushState({ hm: here() }, ''); return; } }
  leaving = true; history.back(); setTimeout(() => { if (document.visibilityState === 'visible') toast('뒤로 갈 페이지가 없어요. 탭을 닫으면 나갈 수 있어요.'); }, 900);
}
if (SITE) {
  for (const t of ['pointerup', 'keydown']) addEventListener(t, arm, true);
  addEventListener('popstate', e => { const v = e.state?.hm; if (!v || !hub.S) return; if ($('ask').open) $('ask').close(''); closeFiles(); if (v === 'edge') leave(); else openView(v); });
  addEventListener('beforeunload', e => { if (!leaving && dirty()) { e.preventDefault(); e.returnValue = ''; } }); // 이 창의 문구는 브라우저가 정한다
}
let beforeGear = 'place'; const toggleGear = () => { if (hub.tab === 'light') lightMode(false); if (hub.tab === 'save') goTab(beforeGear); else { beforeGear = hub.tab; goTab('save'); } };
$('gear').onclick = toggleGear;
const goTab = t => { hub.tab = t; if (hub.tab !== 'place') hub.sel = null; else hub.selL = null; $('panel').scrollTop = 0; buildLights(); buildGuides(); renderPanel(); draw(true); };
$('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; if (hub.tab !== 'light') goTab(b.dataset.tab); else if (b.dataset.tab !== hub.sub) act('sub', b.dataset.tab); });
// 시점 메뉴: 마우스는 올리면 펼쳐지고 벗어나면 조금 뒤 접힌다. 손가락과 키보드는 눌러서 펼친다
{
  const nav = $('cams'), b = $('cams-btn'), list = $('cams-list'); let timer = 0, by = '';
  list.innerHTML = Object.entries(CAMS).map(([k, v]) => `<button data-cam="${k}" aria-pressed="false">${v}</button>`).join('');
  const open = on => { clearTimeout(timer); list.hidden = !on; b.setAttribute('aria-expanded', on); }, soon = (on, ms) => { clearTimeout(timer); timer = setTimeout(open, ms, on); };
  nav.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !e.buttons) soon(true, 90); }); // 화면을 끌면서 지나갈 때는 펼치지 않는다
  nav.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') soon(false, 320); });
  nav.addEventListener('pointerdown', e => { by = e.pointerType; });
  b.addEventListener('click', e => { const keyed = !e.detail; open(!keyed && by === 'mouse' ? true : list.hidden); if (keyed && !list.hidden) (list.querySelector('[aria-pressed=true]') || list.firstChild).focus(); });
  list.addEventListener('click', e => { const q = e.target.closest('[data-cam]'); if (!q || !hub.cam) return; look(q.dataset.cam); open(false); if (!e.detail) b.focus(); });
  nav.addEventListener('keydown', e => { const all = [...list.children], at = all.indexOf(document.activeElement), go = { ArrowDown: at + 1, ArrowUp: at < 0 ? all.length - 1 : at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (e.key === 'Escape' && !list.hidden) { open(false); b.focus(); } else if (go !== undefined) { open(true); all[(go + all.length) % all.length].focus(); } else return; e.preventDefault(); e.stopPropagation(); });
  nav.addEventListener('focusout', e => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) open(false); });
  document.addEventListener('pointerdown', e => { if (!nav.contains(e.target)) open(false); }, true);
}
$('mode').onclick = () => lightMode(hub.tab !== 'light');
$('panel').addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d) e.target.open ? opened.add(d) : opened.delete(d); }, true);
$('snap').onclick = snap; $('shot').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) shotAct(b.dataset.a); }); $('shot').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shotAct('shotClose'); });
for (const k of ['save', 'share']) $(k).onclick = () => { if (!hub.S || !hub.cam) return; held.clear(); openFiles(k); };
$('files').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && !fileAct(b.dataset.a, b.dataset.v)) act(b.dataset.a, b.dataset.v); });
$('unlamp').onclick = unlamp; $('undo').onclick = () => travel(past, future); $('redo').onclick = () => travel(future, past);
/* WASD로 걷듯이 움직이기. e.code는 키의 자리라서 한글 입력 상태(ㅈㅁㄴㅇ)에서도 같다 */
const STROLL = .5; // Shift로 뛸 때와 견준 평소 걸음 빠르기. 작을수록 천천히 걷는다
const WALK = { KeyW: [0, 0, 1], KeyS: [0, 0, -1], KeyA: [-1, 0, 0], KeyD: [1, 0, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0] }, held = new Set(); let walking = false, fast = false;
const isTyping = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
function walk() {
  if (walking || !hub.cam) return; walking = true; halt(); let before = performance.now(); markCam('');
  const step = now => { if (!held.size) { walking = false; climb(new THREE.Vector3(), 0); return; } const dt = clamp((now - before) / 1000, 0, .1); before = now; const m = [0, 1, 2].map(k => [...held].reduce((a, c) => a + WALK[c][k], 0)), f = hub.cam.getWorldDirection(new THREE.Vector3()); f.y = 0;
    if (f.lengthSq() < .001) f.set(0, 0, -1); f.normalize(); const v = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(m[0]).addScaledVector(f, m[2]); v.y = m[1]; if (v.lengthSq()) v.normalize().multiplyScalar(dt * Math.max(2.5, hub.cam.position.distanceTo(hub.ctl.target) * .35) * (fast ? 1 : STROLL));
    shift(climb(v, dt)); requestAnimationFrame(step); }; requestAnimationFrame(step); }
addEventListener('keydown', e => { fast = e.shiftKey; if (!Object.hasOwn(WALK, e.code) || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return; e.preventDefault(); held.add(e.code); walk(); });
addEventListener('keyup', e => { fast = e.shiftKey; held.delete(e.code); if (e.key === 'Meta' || e.key === 'Control') held.clear(); });
addEventListener('blur', () => held.clear()); document.addEventListener('focusin', e => { if (isTyping(e)) held.clear(); });
addEventListener('keydown', e => { const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox'; if (typing) return; const k = e.key.toLowerCase(), i = item();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); travel(future, past); }
  else if (k === 'escape' && hub.tab === 'light') hub.selL ? act('light', '') : lightMode(false); else if (!i || e.target.type === 'range' || e.ctrlKey || e.metaKey) return; else if (k === 'delete' || k === 'backspace') { e.preventDefault(); act('del'); } else if (k === 'escape') choose(null); else if (k === 'r') act('turn', e.shiftKey ? -15 : 15);
  else if (k.startsWith('arrow')) { e.preventDefault(); const g = e.shiftKey ? .5 : .05; i.x = +(i.x + (k === 'arrowright' ? g : k === 'arrowleft' ? -g : 0)).toFixed(2); i.z = +(i.z + (k === 'arrowdown' ? g : k === 'arrowup' ? -g : 0)).toFixed(2); commit(); rebuild('items'); } });

// 조명실 불의 기본값이 꺼짐으로 바뀌어서, 쓰던 배치도 한 번만 새 기본값으로 맞춘다(-booth)
function start(d) {
  hub.imgs = store.get(KEY + '-img') || {}; for (const k in hub.imgs) if (!/^data:image\/jpeg;base64,/.test(hub.imgs[k])) delete hub.imgs[k];
  Object.assign(hub.imgs, d?.imgs); hub.G = plan(PLAN); hub.S = clean(d?.S) || fresh(clean(store.get(KEY))) || first(); const newcomer = !d?.S && !store.get(KEY) && !store.get(KEY + '-booth'); if (!store.get(KEY + '-booth')) { hub.S.stage.booth = PLAN.booth; store.set(KEY + '-booth', 1); } hub.quality = store.get(KEY + '-q') || 'auto'; hub.gagOn = store.get(KEY + '-gag') !== false; hub.pianoOn = store.get(KEY + '-piano') !== false; hub.fx = store.get(KEY + '-fx') !== false; hub.soft = store.get(KEY + '-soft') !== false; if (d?.tab && d.tab !== 'light') hub.tab = d.tab; hub.G = plan(hub.S.stage); hub.last = JSON.stringify(hub.S); hist();
  try { init3d(); } catch (e) { console.error(e); $('loading').textContent = '이 브라우저에서는 3D를 켤 수 없어요. 크롬이나 엣지 최신 버전으로 열거나, 설정에서 하드웨어 가속을 켜 주세요.'; $('panel').textContent = ''; return; }
  dressMode();
  size(); rebuild(); setQuality(); look(newcomer ? 'door' : 'free');
  openBoard();
  window.stageDebug = () => ({ beam, spotAt, clean, relight: () => { buildLights(); draw(true); }, tall: () => hub.itemsG.children.filter(g => hub.S.items.find(i => i.id === g.userData.id)?.kind === 'person').map(g => { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), i = hub.S.items.find(i => i.id === g.userData.id); return [i.sex, i.pose, +i.h.toFixed(3), +(b.max.y - b.min.y).toFixed(4), +(b.min.y - i.y).toFixed(4), i.y]; }), redo: () => { rebuild('items'); draw(true); }, pickup: k => choose(hub.S.items.find(i => i.kind === k)?.id), halls: () => [hall(1), hall(-1)], pts: hub.G.pts, most, groundAt, inStage, edgeD, toCode, fromCode, cam: hub.cam, draw, hall, eye: hub.cam.position.toArray().map(v => +v.toFixed(2)), lightMode, selL: hub.selL, gliding, level: hub.S.rig.map(l => +level(l).toFixed(1)), see: (a, b) => { halt(); hub.cam.position.set(...a); hub.ctl.target.set(...b); hub.ctl.update(); draw(true); }, lamps: lamps.map(([l, s]) => [l.ch, +s.intensity.toFixed(1), s.castShadow, !!s.map]), at: spotAt, sides: item() && sides(item()), problems: problems(), area: hub.G.area, ...hub.renderer.info.render, lite: hub.lite, sel: hub.sel, free, narrow, S: hub.S, project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(hub.cam), b = hub.renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) * b.width / 2, b.top + (1 - v.y) * b.height / 2]; } });
}
Object.assign(hub, { trail });
const hot = window.claude?.hot; hot?.snapshot(() => ({ S: hub.S, tab: hub.tab, imgs: hub.imgs })); hot?.ready ? hot.ready(start) : start(hot?.data);
