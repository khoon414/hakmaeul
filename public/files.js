/* 맨 위의 저장 버튼과 공유 버튼이 여는 창.
   저장: 이 브라우저(localStorage)에만 남는 저장한 데이터. 목록은 -slots에, 배치는 칸마다 -slot-번호에 따로 적는다
   공유: 지금 상태나 저장한 데이터을 골라 코드로 복사하거나 공유 목록에 올린다. 저장한 데이터 옆의 버튼으로도 바로 할 수 있다 */
import { hub, $, esc, uid, clean, first, KEY, store, commit, toast } from './core.js';
import { rebuild, CAMS, look } from './view.js';
import { btn } from './ui.js';
import { toCode, print, renderShared, board, putPlan } from './share.js';

const MAXSLOTS = 30, LIST = KEY + '-slots', SLOT = KEY + '-slot-', box = $('files'), body = $('files-body');
let view = '', name = '', typed = '', from = 'now', code = '', turn = 0;
// 다른 탭에서 저장한 것도 보이게 쓸 때마다 새로 읽는다
const slots = () => (Array.isArray(store.get(LIST)) ? store.get(LIST) : []).filter(s => s && /^[a-z0-9]{1,12}$/.test(s.i) && typeof s.n === 'string');
const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
const picture = s => /^data:image\/jpeg;base64,[\w+/=]+$/.test(s.p) ? `<img src="${s.p}" alt="">` : '<i></i>';
const nextName = l => { let k = 1; while (l.some(s => s.n === `저장 ${k}`)) k++; return `저장 ${k}`; };
const usedPics = o => [o.stage.backImg, ...o.items.map(i => i.img)].filter(Boolean);
// 칸에 붙일 작은 그림: 지금 보이는 화면을 줄인 것
function thumb() { try { const r = hub.renderer, c = document.createElement('canvas'), W = 176, H = 110, E = r.domElement, k = Math.max(W / E.width, H / E.height); c.width = W; c.height = H; hub.guideG.visible = false; r.render(hub.world, hub.cam); c.getContext('2d').drawImage(E, (W - E.width * k) / 2, (H - E.height * k) / 2, E.width * k, E.height * k); hub.guideG.visible = true; hub.draw(); return c.toDataURL('image/jpeg', .72); } catch { hub.guideG.visible = true; return ''; } }

/* 사라지기 전에 물어보기 */
// 묻는 창 하나. list는 [값, 글자, 모양]의 버튼들, field가 있으면 글자 칸도 보여 주고 적은 글은 typed에 남긴다. 고른 값을 돌려주고, 그냥 닫으면 ''
function choose(title, text, list, field) { return new Promise(done => { const d = $('ask'); if (d.open) d.close('');
  d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p>${field ? `<label for="ask-name">${esc(field.label)}</label><input id="ask-name" ${field.code ? 'readonly' : 'maxlength="40"'} autocomplete="off" spellcheck="false" placeholder="${esc(field.hint || '')}" value="${esc(field.value || '')}">` : ''}<div class="stack">${list.map(([v, t, c]) => `<button value="${v}" class="${c || ''}">${esc(t)}</button>`).join('')}</div>`;
  const at = $('ask-name'); if (at) at.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); d.close(list[0][0]); } };
  d.returnValue = ''; d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); else if (e.target === d) d.close(''); }; d.onclose = () => { typed = at ? at.value : ''; done(d.returnValue); }; d.showModal(); if (field) { d.querySelector('.stack button').focus(); if (field.code) at.select(); } }); }
// 지금 배치를 잃어도 되는지: 저장한 데이터 가운데 똑같은 것이 있거나, 손대지 않은 처음 상태
function kept() { const now = print(hub.S); return now === print(first()) || slots().some(s => { const d = store.get(SLOT + s.i); try { return !!d?.s && print(d.s) === now; } catch { return false; } }); }
// 지금 배치가 바뀌거나 지워지기 전에 부른다. 계속해도 되면 true. 저장을 골랐는데 저장하지 못했으면 멈춘다. always면 잃을 것이 없어도 한 번은 확인한다
export async function guard(title, text, go, always) {
  if (kept()) return !always || await choose(title, text, [['go', go, 'main'], ['', '취소']]) === 'go';
  const v = await choose(title, `${text} 지금 배치는 아직 저장하지 않았어요. 먼저 저장할까요?`, [['save', `저장하고 ${go}`, 'main'], ['go', `저장 안 하고 ${go}`], ['', '취소']], { label: '저장할 이름', hint: nextName(slots()) });
  return v === 'go' || v === 'save' && !!put(null, typed);
}
hub.guard = guard;

// 새 칸에 저장하거나(old가 없을 때) 있던 칸에 덮어쓴다. 저장했으면 true
function put(old, want = name) {
  const l = slots(); if (!old && l.length >= MAXSLOTS) return void toast(`${MAXSLOTS}개까지 저장할 수 있어요. 안 쓰는 데이터를 삭제해 주세요.`);
  const n = old ? old.n : want.trim().slice(0, 40) || nextName(l), i = old ? old.i : uid(), before = store.get(SLOT + i), img = Object.fromEntries(usedPics(hub.S).filter(k => hub.imgs[k]).map(k => [k, hub.imgs[k]])), s = { i, n, t: Date.now(), p: thumb() };
  const ok = store.set(SLOT + i, { s: hub.S, img }) && store.set(LIST, old ? l.map(q => q.i === i ? s : q) : [s, ...l]);
  if (!ok) { if (before) store.set(SLOT + i, before); else localStorage.removeItem(SLOT + i); return void toast('이 브라우저의 저장 공간이 모자라서 저장하지 못했어요. 안 쓰는 데이터를 삭제하거나 공유 버튼에서 코드를 복사해 두세요.'); }
  name = ''; if (view) draw(); toast(old ? `‘${n}’에 덮어썼어요.` : `‘${n}’에 저장했어요.`); return true;
}
const read = i => { const d = store.get(SLOT + i); if (!d?.s) return null; for (const [k, v] of Object.entries(d.img || {})) if (/^[a-z0-9]{1,12}$/.test(k) && /^data:image\/jpeg;base64,/.test(v)) hub.imgs[k] = v; return clean(d.s); };
async function load(s) {
  const o = read(s.i); if (!o) return toast('이 데이터는 열 수 없어요.'); if (print(o) !== print(hub.S) && !await guard(`‘${s.n}’을(를) 불러올까요?`, '지금 배치가 저장해 둔 배치로 바뀌어요.', '불러오기')) return; hub.S = o; hub.sel = hub.selL = null; hub.pop = false; const used = usedPics(o); if (used.length) store.set(KEY + '-img', { ...store.get(KEY + '-img'), ...Object.fromEntries(used.filter(k => hub.imgs[k]).map(k => [k, hub.imgs[k]])) });
  commit(); rebuild(); box.close(); look(CAMS[hub.camName] ? hub.camName : 'free'); toast(`‘${s.n}’을(를) 불러왔어요. ‘되돌리기’를 누르면 전 배치로 돌아가요.`);
}
function drop(s) { if (!store.set(LIST, slots().filter(q => q.i !== s.i))) return toast('지우지 못했어요.'); localStorage.removeItem(SLOT + s.i); if (from === s.i) from = 'now'; draw(); toast(`‘${s.n}’을(를) 삭제했어요.`); }

async function over(s) { const d = store.get(SLOT + s.i); if (d?.s && print(d.s) === print(hub.S)) return toast('이 데이터는 이미 지금 배치와 똑같아요.'); const v = await choose(`‘${s.n}’에 덮어쓸까요?`, '저장해 둔 배치는 사라지고 지금 배치로 바뀌어요. 되돌릴 수 없어요.', [['over', '덮어쓰기', 'main'], ['new', '따로 새로 저장'], ['', '취소']]); if (v === 'over') put(s); else if (v === 'new') put(); }
async function askDrop(s) { if (await choose(`‘${s.n}’을(를) 삭제할까요?`, '저장해 둔 배치가 사라져요. 되돌릴 수 없어요.', [['del', '삭제', 'del'], ['', '취소']]) === 'del') drop(s); }

// 공유할 배치. 저장한 데이터이 사라졌으면 지금 상태를 쓴다
hub.toShare = () => from !== 'now' && read(from) || hub.S;
async function makeCode() { const me = ++turn; code = ''; const c = await toCode(hub.toShare()); if (me !== turn || view !== 'share') return; code = c; const e = $('my-code'); if (e) e.value = c; }

function savePage() {
  const l = slots(), row = s => `<li>${picture(s)}<span><b>${esc(s.n)}</b><small>${esc(when(s.t))}</small></span><div>${btn('불러오기', 'slotLoad', s.i, 'class="main"')}${btn('덮어쓰기', 'slotOver', s.i)}${btn('삭제', 'slotDrop', s.i)}</div><div>${btn('코드 복사', 'slotCopy', s.i)}${btn('공유 목록에 올리기', 'slotPost', s.i)}</div></li>`;
  return `<p class="local"><b>이 기기에만 저장돼요.</b> 지금 쓰는 브라우저 안에 남아서 다른 사람이나 다른 기기에서는 보이지 않아요. 인터넷 사용 기록이나 사이트 데이터를 지우면 함께 사라져요.</p>
    <label for="slot-name">지금 배치를 새로 저장</label><div class="put"><input id="slot-name" maxlength="40" autocomplete="off" placeholder="${esc(nextName(l))}">${btn('저장', 'slotNew', '', 'class="main"')}</div>
    <h2>저장한 데이터 <small>${l.length}/${MAXSLOTS}</small></h2>${l.length ? `<ul class="slots">${l.map(row).join('')}</ul>` : '<p class="note">아직 저장한 데이터가 없어요.</p>'}
    <p class="note">작업하던 배치는 저장을 누르지 않아도 이 기기에 자동으로 남아서, 다시 열면 이어서 할 수 있어요.</p>`;
}
function sharePage() {
  const l = slots(), pick = (k, pic, t, sub) => `<label><input type="radio" name="from" value="${k}" ${from === k ? 'checked' : ''}>${pic}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span></label>`;
  return `<h2>무엇을 공유할까요?</h2><div class="from">${pick('now', '<i class="now"></i>', '지금 상태', '화면에 보이는 배치')}${l.map(s => pick(s.i, picture(s), s.n, when(s.t))).join('')}</div>
    <label for="my-code">공유 코드</label><div class="put"><input id="my-code" readonly spellcheck="false" value="${esc(code)}">${btn('코드 복사', 'shareCopy', '', 'class="main"')}</div><p class="note">코드를 채팅으로 보내면 받은 사람이 아래 칸에 붙여넣어 열 수 있어요. 직접 올린 그림은 함께 가지 않아요.</p>
    <h2>받은 코드로 열기</h2><div class="put"><input id="code" aria-label="받은 코드" autocomplete="off" spellcheck="false" placeholder="HM1-…">${btn('열기', 'import')}</div>
    <h2>공유 목록</h2><div id="shared"></div>`;
}
function draw() { const top = body.scrollTop; body.innerHTML = view === 'save' ? savePage() : sharePage(); body.scrollTop = top; if (view === 'share') { renderShared(); makeCode(); } const e = $('slot-name'); if (e) { e.value = name; e.oninput = () => name = e.value; } }
export function openFiles(v) { view = v; if (from !== 'now' && !slots().some(s => s.i === from)) from = 'now'; $('files-title').textContent = v === 'save' ? '저장' : '공유'; draw(); body.scrollTop = 0; if (!box.open) { box.showModal(); box.append($('toast')); } }
export const closeFiles = () => box.open && box.close();
box.addEventListener('close', () => { view = ''; turn++; document.body.append($('toast')); }); // 창이 떠 있는 동안에는 알림도 창 위에 보여야 한다

const clip = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }, COPIED = '코드를 복사했어요. 채팅에 붙여넣어 보내세요.';
async function copy() { const t = code || await toCode(hub.toShare()), e = $('my-code'); if (await clip(t)) return toast(COPIED); if (e) { e.value = t; e.focus(); e.select(); } toast('코드를 골라 두었어요. 직접 복사해 주세요.'); }
// 저장한 데이터 하나의 코드를 복사한다. 브라우저가 바로 복사하지 못하게 하면 코드를 보여 주고 한 번 더 누르게 한다
async function copySlot(s) {
  const o = read(s.i); if (!o) return toast('이 데이터는 열 수 없어요.'); const t = await toCode(o), pics = usedPics(o).length ? ' 직접 올린 그림은 함께 가지 않아요.' : '';
  if (await clip(t)) return toast(`‘${s.n}’ ${COPIED}${pics}`);
  if (await choose(`‘${s.n}’ 공유 코드`, `아래 코드를 복사해서 채팅으로 보내세요.${pics}`, [['copy', '복사', 'main'], ['', '닫기']], { label: '공유 코드', value: t, code: true }) === 'copy') toast(await clip(t) ? COPIED : '복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요.');
}
// 저장한 데이터 하나를 모두가 보는 공유 목록에 올린다. 실수로 올라가지 않게 한 번 확인한다
async function post(s) {
  const o = read(s.i); if (!o) return toast('이 데이터는 열 수 없어요.'); if (board.state !== 'on' || !board.can) return toast('지금은 공유 목록에 올릴 수 없어요. 대신 ‘코드 복사’로 보내세요.');
  if (await choose('공유 목록에 올릴까요?', `이 사이트를 여는 사람은 누구나 보고 열 수 있어요. 지우기는 이 기기에서만 돼요.${usedPics(o).length ? ' 직접 올린 그림은 함께 가지 않아요.' : ''}`, [['post', '올리기', 'main'], ['', '취소']], { label: '목록에 보일 이름', value: s.n, hint: s.n }) === 'post') putPlan(typed.trim() || s.n, o);
}
// 이 창의 버튼이면 처리하고 true를 돌려준다. 나머지(코드 열기, 공유 목록)는 app.js의 act가 맡는다
export function fileAct(a, v) {
  const s = slots().find(q => q.i === v);
  if (a === 'filesClose') box.close(); else if (a === 'slotNew') put(); else if (a === 'shareCopy') copy();
  else if (!/^slot/.test(a)) return false; else if (!s) draw(); else if (a === 'slotLoad') load(s); else if (a === 'slotOver') over(s); else if (a === 'slotDrop') askDrop(s); else if (a === 'slotCopy') copySlot(s); else if (a === 'slotPost') post(s);
  return true;
}
box.addEventListener('change', e => { if (e.target.name === 'from') { from = e.target.value; const c = $('my-code'); if (c) c.value = ''; makeCode(); } });
box.addEventListener('pointerdown', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.target.id === 'slot-name') put(); }); // 글자를 칠 때 화면이 움직이거나 물건이 지워지지 않게 한다
