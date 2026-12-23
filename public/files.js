/* 맨 위의 저장 버튼과 공유 버튼이 여는 창.
   저장: 이 브라우저(localStorage)에만 남는 저장 칸. 목록은 -slots에, 배치는 칸마다 -slot-번호에 따로 적는다
   공유: 지금 상태나 저장한 칸을 골라 코드로 복사하거나 함께 쓰는 목록에 올린다 */
import { hub, $, esc, uid, clean, KEY, store, commit, toast } from './core.js';
import { rebuild, CAMS, look } from './view.js';
import { btn } from './ui.js';
import { toCode, renderShared } from './share.js';

const MAXSLOTS = 30, LIST = KEY + '-slots', SLOT = KEY + '-slot-', box = $('files'), body = $('files-body');
let view = '', name = '', ask = '', from = 'now', code = '', turn = 0;
// 다른 탭에서 저장한 것도 보이게 쓸 때마다 새로 읽는다
const slots = () => (Array.isArray(store.get(LIST)) ? store.get(LIST) : []).filter(s => s && /^[a-z0-9]{1,12}$/.test(s.i) && typeof s.n === 'string');
const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
const picture = s => /^data:image\/jpeg;base64,[\w+/=]+$/.test(s.p) ? `<img src="${s.p}" alt="">` : '<i></i>';
const nextName = l => { let k = 1; while (l.some(s => s.n === `저장 ${k}`)) k++; return `저장 ${k}`; };
const usedPics = o => [o.stage.backImg, ...o.items.map(i => i.img)].filter(Boolean);
// 칸에 붙일 작은 그림: 지금 보이는 화면을 줄인 것
function thumb() { try { const r = hub.renderer, c = document.createElement('canvas'), W = 176, H = 110, E = r.domElement, k = Math.max(W / E.width, H / E.height); c.width = W; c.height = H; hub.guideG.visible = false; r.render(hub.world, hub.cam); c.getContext('2d').drawImage(E, (W - E.width * k) / 2, (H - E.height * k) / 2, E.width * k, E.height * k); hub.guideG.visible = true; hub.draw(); return c.toDataURL('image/jpeg', .72); } catch { hub.guideG.visible = true; return ''; } }

function put(old) {
  const l = slots(); if (!old && l.length >= MAXSLOTS) return toast(`${MAXSLOTS}칸까지 저장할 수 있어요. 안 쓰는 칸을 지워 주세요.`);
  const n = old ? old.n : name.trim().slice(0, 40) || nextName(l), i = old ? old.i : uid(), before = store.get(SLOT + i), img = Object.fromEntries(usedPics(hub.S).filter(k => hub.imgs[k]).map(k => [k, hub.imgs[k]])), s = { i, n, t: Date.now(), p: thumb() };
  const ok = store.set(SLOT + i, { s: hub.S, img }) && store.set(LIST, old ? l.map(q => q.i === i ? s : q) : [s, ...l]);
  if (!ok) { if (before) store.set(SLOT + i, before); else localStorage.removeItem(SLOT + i); return toast('이 브라우저의 저장 공간이 모자라서 저장하지 못했어요. 안 쓰는 칸을 지우거나 공유 버튼에서 코드를 복사해 두세요.'); }
  name = ''; ask = ''; draw(); toast(old ? `‘${n}’에 덮어썼어요.` : `‘${n}’에 저장했어요.`);
}
const read = i => { const d = store.get(SLOT + i); if (!d?.s) return null; for (const [k, v] of Object.entries(d.img || {})) if (/^[a-z0-9]{1,12}$/.test(k) && /^data:image\/jpeg;base64,/.test(v)) hub.imgs[k] = v; return clean(d.s); };
function load(s) {
  const o = read(s.i); if (!o) return toast('이 칸은 열 수 없어요.'); hub.S = o; hub.sel = hub.selL = null; hub.pop = false; const used = usedPics(o); if (used.length) store.set(KEY + '-img', { ...store.get(KEY + '-img'), ...Object.fromEntries(used.filter(k => hub.imgs[k]).map(k => [k, hub.imgs[k]])) });
  commit(); rebuild(); box.close(); look(CAMS[hub.camName] ? hub.camName : 'free'); toast(`‘${s.n}’을(를) 불러왔어요. ‘되돌리기’를 누르면 전 배치로 돌아가요.`);
}
function drop(s) { if (!store.set(LIST, slots().filter(q => q.i !== s.i))) return toast('지우지 못했어요.'); localStorage.removeItem(SLOT + s.i); ask = ''; if (from === s.i) from = 'now'; draw(); toast(`‘${s.n}’을(를) 삭제했어요.`); }

// 공유할 배치. 저장한 칸이 사라졌으면 지금 상태를 쓴다
hub.toShare = () => from !== 'now' && read(from) || hub.S;
async function makeCode() { const me = ++turn; code = ''; const c = await toCode(hub.toShare()); if (me !== turn || view !== 'share') return; code = c; const e = $('my-code'); if (e) e.value = c; }

const sure = (s, what, label) => btn(label, what, s.i, 'class="del"') + btn('취소', 'slotKeep');
function savePage() {
  const l = slots(), row = s => `<li>${picture(s)}<span><b>${esc(s.n)}</b><small>${esc(when(s.t))}</small></span><div>${ask === 'del:' + s.i ? sure(s, 'slotDrop', '정말 삭제') : ask === 'over:' + s.i ? sure(s, 'slotOver', '정말 덮어쓰기') : btn('불러오기', 'slotLoad', s.i, 'class="main"') + btn('덮어쓰기', 'slotAskOver', s.i) + btn('삭제', 'slotAskDel', s.i)}</div></li>`;
  return `<p class="local"><b>이 기기에만 저장돼요.</b> 지금 쓰는 브라우저 안에 남아서 다른 사람이나 다른 기기에서는 보이지 않아요. 인터넷 사용 기록이나 사이트 데이터를 지우면 함께 사라져요.</p>
    <label for="slot-name">지금 배치를 새 칸에 저장</label><div class="put"><input id="slot-name" maxlength="40" autocomplete="off" placeholder="${esc(nextName(l))}">${btn('저장', 'slotNew', '', 'class="main"')}</div>
    <h2>저장한 칸 <small>${l.length}/${MAXSLOTS}</small></h2>${l.length ? `<ul class="slots">${l.map(row).join('')}</ul>` : '<p class="note">아직 저장한 칸이 없어요.</p>'}
    <p class="note">작업하던 배치는 저장을 누르지 않아도 이 기기에 자동으로 남아서, 다시 열면 이어서 할 수 있어요.</p>`;
}
function sharePage() {
  const l = slots(), pick = (k, pic, t, sub) => `<label><input type="radio" name="from" value="${k}" ${from === k ? 'checked' : ''}>${pic}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span></label>`;
  return `<h2>무엇을 공유할까요?</h2><div class="from">${pick('now', '<i class="now"></i>', '지금 상태', '화면에 보이는 배치')}${l.map(s => pick(s.i, picture(s), s.n, when(s.t))).join('')}</div>
    <label for="my-code">공유 코드</label><div class="put"><input id="my-code" readonly spellcheck="false" value="${esc(code)}">${btn('코드 복사', 'shareCopy', '', 'class="main"')}</div><p class="note">코드를 채팅으로 보내면 받은 사람이 아래 칸에 붙여넣어 열 수 있어요. 직접 올린 그림은 함께 가지 않아요.</p>
    <h2>받은 코드로 열기</h2><div class="put"><input id="code" aria-label="받은 코드" autocomplete="off" spellcheck="false" placeholder="HM1-…">${btn('열기', 'import')}</div>
    <h2>함께 쓰는 목록</h2><div id="shared"></div>`;
}
function draw() { const top = body.scrollTop; body.innerHTML = view === 'save' ? savePage() : sharePage(); body.scrollTop = top; if (view === 'share') { renderShared(); makeCode(); } const e = $('slot-name'); if (e) { e.value = name; e.oninput = () => name = e.value; } }
export function openFiles(v) { view = v; ask = ''; if (from !== 'now' && !slots().some(s => s.i === from)) from = 'now'; $('files-title').textContent = v === 'save' ? '저장' : '공유'; draw(); body.scrollTop = 0; if (!box.open) { box.showModal(); box.append($('toast')); } }
export const closeFiles = () => box.open && box.close();
box.addEventListener('close', () => { view = ''; turn++; document.body.append($('toast')); }); // 창이 떠 있는 동안에는 알림도 창 위에 보여야 한다

async function copy() { const t = code || await toCode(hub.toShare()), e = $('my-code'); try { await navigator.clipboard.writeText(t); toast('코드를 복사했어요. 채팅에 붙여넣어 보내세요.'); } catch { if (e) { e.value = t; e.focus(); e.select(); } toast('코드를 골라 두었어요. 직접 복사해 주세요.'); } }
// 이 창의 버튼이면 처리하고 true를 돌려준다. 나머지(코드 열기, 함께 쓰는 목록)는 app.js의 act가 맡는다
export function fileAct(a, v) {
  const s = slots().find(q => q.i === v);
  if (a === 'filesClose') box.close(); else if (a === 'slotNew') put(); else if (a === 'slotKeep') { ask = ''; draw(); } else if (a === 'shareCopy') copy();
  else if (!/^slot/.test(a)) return false; else if (!s) draw(); else if (a === 'slotAskDel') { ask = 'del:' + v; draw(); } else if (a === 'slotAskOver') { ask = 'over:' + v; draw(); }
  else if (a === 'slotLoad') load(s); else if (a === 'slotOver') put(s); else if (a === 'slotDrop') drop(s);
  if (/^slot(Ask|Keep)/.test(a)) body.querySelector(`[data-v="${v}"]`)?.focus(); return true;
}
box.addEventListener('change', e => { if (e.target.name === 'from') { from = e.target.value; const c = $('my-code'); if (c) c.value = ''; makeCode(); } });
box.addEventListener('pointerdown', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.target.id === 'slot-name') put(); }); // 글자를 칠 때 화면이 움직이거나 물건이 지워지지 않게 한다
