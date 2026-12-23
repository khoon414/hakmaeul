/* 배치 코드, 공유 목록, 의견 남기기 */
import { hub, $, esc, uid, basicRig, broadRig, ringRig, wideRig, midRig, olderRig, basicScenes, broadScenes, ringScenes, wideScenes, midScenes, olderScenes, clean, KEY, store, commit, toast } from './core.js';
import { phone } from './kit.js';
import { rebuild, CAMS, look } from './view.js';
import { btn } from './ui.js';

/* 배치 공유하기: 기본값과 다른 것만 골라 압축해서 짧은 코드로 만든다 */
const SHORT = { kind: 'k', type: 'k', name: 'n', color: 'c', auto: 'a', angle: 'a', sex: 's', pose: 'p', pants: 'q', team: 't', hold: 'o', bar: 'b', work: 'w', fade: 'f', lv: 'l', off: 'x' };
const tidy = v => typeof v === 'number' ? +v.toFixed(3) : v;
const slim = (o, base, keep, skip) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !skip.includes(k) && (k === keep || JSON.stringify(tidy(v)) !== JSON.stringify(base[k]))).map(([k, v]) => [SHORT[k] || k, tidy(v)]));
const wide = (o, names) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [names.find(q => SHORT[q] === k) || k, v]));
const ITEM = ['kind', 'name', 'color', 'auto', 'sex', 'pose', 'pants', 'team', 'hold'], LAMP = ['type', 'name', 'color', 'angle', 'bar'], CUE = ['name', 'work', 'fade', 'lv', 'off'];
const blank = (o = {}) => clean({ stage: {}, items: [], rig: [], scenes: [], ...o });
function pack(o) {
  const st = blank().stage, items = o.items.map(i => slim(i, blank({ items: [{ kind: i.kind }] }).items[0], 'kind', ['id', 'img'])), rig = l => l.map(q => slim(q, blank({ rig: [{ type: q.type }] }).rig[0], 'type', ['id'])), cues = l => l.map(q => slim(q, blank({ scenes: [{}] }).scenes[0], '', ['id']));
  const out = { v: 7, s: slim(o.stage, st, '', ['backImg', 'fun']), i: items }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), R = rig(o.rig), C = cues(o.scenes), at = o.scenes.findIndex(c => c.id === o.scene);
  if (!same(R, rig(basicRig()))) out.r = R; if (!same(C, cues(basicScenes()))) out.c = C; if (at > 0) out.a = at; return out;
}
// 두 배치가 같은지 견줄 때 쓰는 글자. 번호표(id)나 보고 있던 장면이 달라도 내용이 같으면 같다
export const print = o => { const { a, ...p } = pack(clean(o)); return JSON.stringify([p, o.stage.backImg || '', ...o.items.map(i => i.img || '')]); };
// 7번부터 조명실 불은 꺼진 것이 기본이다. 그 전 코드에 적혀 있지 않으면 켜져 있던 것이다
function unpack(o) {
  if (!o || typeof o !== 'object') return null; if (o.stage) return clean(o); // stage가 있으면 예전의 긴 코드
  if (!o.s || !Array.isArray(o.i)) return null; const [rig0, cues0] = o.v >= 6 ? [basicRig, basicScenes] : o.v === 5 ? [broadRig, broadScenes] : o.v === 4 ? [ringRig, ringScenes] : o.v === 3 ? [wideRig, wideScenes] : o.v === 2 ? [midRig, midScenes] : [olderRig, olderScenes], list = (a, names) => a.map(q => wide(q, names)), scenes = (Array.isArray(o.c) ? list(o.c, CUE) : cues0()).map((c, k) => ({ ...c, id: k }));
  return clean({ stage: { ...(o.v >= 7 ? {} : { booth: true }), ...wide(o.s, []) }, items: list(o.i, ITEM), rig: Array.isArray(o.r) ? list(o.r, LAMP) : rig0(), scenes, scene: o.a || 0 });
}
async function squeeze(bytes, Way, max = 4e6) { const rd = new Blob([bytes]).stream().pipeThrough(new Way('deflate-raw')).getReader(), out = []; let size = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; size += value.length; if (size > max) { rd.cancel(); throw Error('too big'); } out.push(value); } return new Uint8Array(await new Blob(out).arrayBuffer()); }
export async function toCode(o) { let b = new TextEncoder().encode(JSON.stringify(pack(o))), head = 'HM0-'; try { b = await squeeze(b, CompressionStream); head = 'HM1-'; } catch {} let t = ''; b.forEach(c => t += String.fromCharCode(c)); return head + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function fromCode(text) { // 앞뒤에 다른 말이 붙어 있어도 코드만 찾아 읽는다
  text = String(text).trim(); try { const m = text.match(/HM([01])-([\w-]+)/); if (!m || text[0] === '{') return unpack(JSON.parse(text)); let b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (m[1] === '1') b = await squeeze(b, DecompressionStream); return unpack(JSON.parse(new TextDecoder().decode(b))); } catch { return null; }
}
export async function openCode(text, name) { if (!String(text).trim()) return toast('받은 코드를 먼저 붙여넣어 주세요.'); const o = await fromCode(text); if (!o) return toast(name ? '이 배치는 열 수 없어요.' : '코드를 읽지 못했어요. 처음부터 끝까지 복사했는지 확인해 주세요.'); if (print(o) !== print(hub.S) && !await hub.guard(name ? `‘${name}’ 배치를 열까요?` : '받은 코드로 배치를 열까요?', '지금 배치가 이 배치로 바뀌어요.', '열기')) return; hub.S = o; hub.sel = hub.selL = null; commit(); rebuild(); look(CAMS[hub.camName] ? hub.camName : 'free'); toast(`${name ? `‘${name}’ 배치를` : '배치를'} 열었어요. ‘되돌리기’를 누르면 전 배치로 돌아가요.`); return true; }
/* 공유 목록: 사람마다 문서 하나(plans/자기 id)에만 쓸 수 있어서 남의 배치를 덮어쓰거나 지울 수 없다 */
export const board = { state: 'wait', list: [], me: null, can: false, ask: '', busy: false, name: '' }; let boardDb = null;
const plansOf = d => (Array.isArray(d?.list) ? d.list : []).filter(p => p && typeof p.i === 'string' && typeof p.n === 'string' && typeof p.c === 'string').slice(0, 30).map(p => ({ i: p.i, n: p.n.slice(0, 40), c: p.c, t: +p.t || 0 }));
/* Cloudflare에 올린 사이트는 로그인 없이 자기 서버(worker)의 /api에 저장한다. Claude 페이지에서는 API가 비어 있다 */
const API = document.documentElement.dataset.api || '';
const mineKeys = () => store.get(KEY + '-mine') || {};
async function call(path, method = 'GET', body) { const r = await fetch(API + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(12000) }), d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(d.error || 'fail'), { status: r.status, say: d.error }); return d; }
async function pullPlans() { try { const keys = mineKeys(), d = await call('/plans'); board.list = d.plans.map(p => ({ ...p, by: keys[p.i] ? 'me' : '' })); board.state = 'on'; } catch { if (board.state !== 'on') board.state = 'late'; } renderShared(); }
async function pullNotes() { try { const d = await call('/notes'); if (!d.notes) throw Error('empty'); notes.list = d.notes; notes.state = 'on'; } catch { if (notes.state !== 'on') notes.state = 'late'; } renderNotes(); }
export async function openBoard() {
  if (API) { board.me = 'me'; board.can = true; pullPlans(); pullNotes(); return; }
  const say = st => { board.state = st; renderShared(); }; let late = setTimeout(() => { if (board.state === 'wait') say('late'); }, 10000);
  try { const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db) return say('none');
    boardDb = db; board.me = await user?.id() || null; board.can = !!board.me && (await user.isOwner() || await user.canEdit() || await user.can('data.write') === true);
    db.collection('guest').onSnapshot(q => { notes.list = q.docs.flatMap(d => notesOf(d.data())).sort((a, b) => b.t - a.t).slice(0, 300); notes.state = 'on'; renderNotes(); }, e => console.warn(e));
    db.collection('plans').onSnapshot(q => { board.list = q.docs.flatMap(d => plansOf(d.data()).map(p => ({ ...p, by: d.id }))).sort((a, b) => b.t - a.t).slice(0, 200); if (!q.metadata.fromCache || board.list.length) { clearTimeout(late); say('on'); } }, () => { clearTimeout(late); say('none'); });
  } catch { say('none'); } finally { if (board.state === 'none') clearTimeout(late); }
}
export function renderShared() { const e = $('shared'); if (!e) return; const on = board.state === 'on', typing = document.activeElement?.id === 'plan-name', when = t => t ? new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '';
  const row = (p, k) => `<li><span><b>${esc(p.n)}</b><small>${esc(when(p.t))}${p.by === board.me ? ' · 내가 올림' : ''}</small></span>${board.ask === p.i && p.by === board.me ? btn('정말 지우기', 'planDrop', k, 'class="del"') + btn('취소', 'planKeep') : btn('열기', 'planOpen', k) + (p.by === board.me ? btn('지우기', 'planDel', k) : '')}</li>`;
  const html = board.state === 'none' ? '<p class="note">Claude에 로그인하고 열면 공유 목록이 여기에 보여요. 위의 코드는 로그인하지 않아도 쓸 수 있어요.</p>' : board.state === 'wait' ? '<p class="note">공유 목록을 불러오고 있어요…</p>' : !on ? '<p class="note">목록을 아직 불러오지 못했어요. 위의 코드로 주고받을 수 있어요.</p>'
    : (board.can ? `<label for="plan-name">위에서 고른 배치를 목록에 올리기</label><div class="put"><input id="plan-name" maxlength="40" autocomplete="off" placeholder="예: 1막 거실">${btn(board.busy ? '올리는 중' : '올리기', 'planPut', '', `class="main" ${board.busy ? 'disabled' : ''}`)}</div>` : '') + (board.list.length ? `<ul class="plans">${board.list.map(row).join('')}</ul>` : '<p class="note">아직 올린 배치가 없어요.</p>') + (API ? '<p class="note">이 사이트를 여는 사람은 누구나 이 목록을 보고 배치를 올릴 수 있어요. 지우기는 올린 기기에서만 돼요.</p>' : `<p class="note">이 페이지를 열 수 있고 Claude에 로그인한 사람은 목록을 모두 볼 수 있어요. ${board.can ? '지우기는 내가 올린 것만 돼요.' : '목록에 올리려면 이 페이지의 편집 권한이 필요해요. 대신 위의 코드로 보내세요.'}</p>`);
  if (e._html === html) return; e._html = html; const a = document.activeElement, pos = typing ? a.selectionStart : 0; e.innerHTML = html; const f = $('plan-name'); if (f) { f.value = board.name; f.oninput = () => board.name = f.value; f.onkeydown = q => { if (q.key === 'Enter' && !q.isComposing) putPlan(); }; if (typing) { f.focus(); f.setSelectionRange(pos, pos); } }
}
/* 의견 남기기: 방명록처럼 누구나 남기고 모두가 본다. 지우기는 내가 남긴 글만 된다. 글은 항상 글자로만 보여 준다 */
export const notes = { open: false, state: 'wait', list: [], busy: false, sent: false, name: '', text: '' };
const notesOf = d => (Array.isArray(d?.list) ? d.list : []).filter(m => m && typeof m.m === 'string' && typeof m.i === 'string').slice(0, 50).map(m => ({ i: m.i, n: String(m.n || '').slice(0, 20), m: m.m.slice(0, 500), t: +m.t || 0 }));
function renderNotes() { const b = $('note-btn'), e = $('note'); b.setAttribute('aria-expanded', notes.open); b.dataset.n = notes.list.length ? Math.min(99, notes.list.length) : ''; e.hidden = !notes.open; if (!notes.open) return; const f = document.activeElement?.id, at = document.activeElement?.selectionStart;
  const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '', can = !!API || !!boardDb && board.can;
  e.innerHTML = `<div class="nh"><b>의견 남기기</b>${btn('닫기', 'noteClose', '', 'class="quiet"')}</div>${notes.sent ? `<p>보냈어요. 고마워요!</p>${btn('하나 더 쓰기', 'noteMore')}` : `<label for="note-name">이름</label><input id="note-name" maxlength="20" autocomplete="off"><label for="note-text">내용</label><textarea id="note-text" maxlength="500" rows="4"></textarea>${can ? btn(notes.busy ? '보내는 중' : '보내기', 'noteSend', '', `class="main" ${notes.busy ? 'disabled' : ''}`) + '<p class="note">남긴 글과 이름은 모두에게 보이고, 직접 지울 수 없어요.</p>' : `${btn('복사하기', 'noteCopy', '', 'class="main"')}<p class="note">지금은 여기서 바로 보낼 수 없어요. 복사해서 단톡방에 붙여 넣어 주세요.</p>`}`}${notes.state === 'on' ? `<h2>남긴 의견 ${notes.list.length}개</h2>${notes.list.length ? `<ul>${notes.list.map(m => `<li><small>${esc(m.n || '이름 없음')} · ${esc(when(m.t))}</small><p>${esc(m.m)}</p></li>`).join('')}</ul>` : '<p class="note">아직 없어요. 첫 의견을 남겨 보세요.</p>'}` : ''}`;
  for (const [id, k] of [['note-name', 'name'], ['note-text', 'text']]) { const q = $(id); if (!q) continue; q.value = notes[k]; q.oninput = () => notes[k] = q.value; if (f === id) { q.focus(); q.setSelectionRange(at, at); } } }
async function sendNote() { const n = notes.name.trim(), m = notes.text.trim(); if (!n || !m) { $(n ? 'note-text' : 'note-name')?.focus(); return toast(n ? '내용을 적어 주세요.' : '이름을 적어 주세요.'); } if (notes.busy) return; notes.busy = true; renderNotes();
  if (API) { try { await call('/notes', 'POST', { n, m }); notes.text = ''; notes.sent = true; pullNotes(); } catch (e) { console.warn(e); toast(e.say || '보내지 못했어요. 적은 글은 그대로 있으니 잠시 뒤에 다시 눌러 주세요.'); } notes.busy = false; return renderNotes(); }
  try { const ref = boardDb.doc('guest/' + board.me), snap = await ref.get(); if (snap.metadata.fromCache) throw Error('offline'); const list = notesOf(snap.data()); if (list.length >= 50) toast('한 사람이 50개까지 남길 수 있어요.'); else { await ref.set({ list: [...list, { i: uid(), n, m, t: Date.now() }] }); notes.text = ''; notes.sent = true; } } catch (e) { console.warn(e); toast('보내지 못했어요. 적은 글은 그대로 있으니 잠시 뒤에 다시 눌러 주세요.'); } notes.busy = false; renderNotes(); }
function noteAct(a) { if (a === 'noteClose') { notes.open = false; $('note-btn').focus(); } else if (a === 'noteMore') notes.sent = false; else if (a === 'noteSend') return sendNote();
  else if (a === 'noteCopy') { if (!notes.text.trim()) return toast('내용을 적어 주세요.'); const t = `[학마을 소극장 의견] ${notes.name.trim() || '이름 없음'}: ${notes.text.trim()}`; navigator.clipboard?.writeText(t).then(() => toast('복사했어요. 단톡방에 붙여 넣어 주세요.'), () => { $('note-text').select(); toast('글을 골라 두었어요. 직접 복사해 주세요.'); }); return; } renderNotes(); }
$('note-btn').onclick = () => { notes.open = !notes.open; notes.sent = false; renderNotes(); if (notes.open && !phone) $('note-name')?.focus(); };
$('note').addEventListener('click', e => { const q = e.target.closest('[data-a]'); if (q && !q.disabled) noteAct(q.dataset.a, q.dataset.v); }); $('note').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') noteAct('noteClose'); });
async function mine(change) { // 내 문서만 새로 읽어서 고쳐 쓴다
  const ref = boardDb.doc('plans/' + board.me), snap = await ref.get(); if (snap.metadata.fromCache) throw Error('offline'); const list = change(plansOf(snap.data())); if (list) await ref.set({ list }); return !!list; }
// 공유 창에서는 적은 이름과 고른 배치를, 저장 창에서는 넘겨받은 이름과 배치를 올린다
export async function putPlan(n = board.name.trim(), o) { const own = !o; if (!n) { $('plan-name')?.focus(); return toast('배치 이름을 먼저 적어 주세요.'); } if (board.busy || !boardDb && !API) return; board.busy = true; renderShared();
  try { const c = await toCode(o || hub.toShare()); if (API) { const d = await call('/plans', 'POST', { n, c }); store.set(KEY + '-mine', { ...mineKeys(), [d.i]: d.key }); if (own) board.name = ''; toast(`‘${n}’ 배치를 공유 목록에 올렸어요.`); await pullPlans(); } else if (await mine(l => l.length >= 30 ? null : [...l, { i: uid(), n, c, t: Date.now() }])) { if (own) board.name = ''; toast(`‘${n}’ 배치를 공유 목록에 올렸어요.`); } else toast('한 사람이 30개까지 올릴 수 있어요. 안 쓰는 배치를 지워 주세요.'); } catch (e) { console.warn(e); toast(e.say || '목록에 올리지 못했어요. 잠시 뒤에 다시 하거나 코드로 보내세요.'); } board.busy = false; const e = $('shared'); if (e) e._html = null; renderShared(); }
export async function dropPlan(p) { if (!p || p.by !== board.me || board.busy) return; board.busy = true; board.ask = ''; try { if (API) { await call('/plans/' + p.i, 'DELETE', { key: mineKeys()[p.i] || '' }); const k = mineKeys(); delete k[p.i]; store.set(KEY + '-mine', k); await pullPlans(); } else await mine(l => l.filter(q => q.i !== p.i)); toast('목록에서 지웠어요.'); } catch (e) { console.warn(e); toast('지우지 못했어요. 잠시 뒤에 다시 해 주세요.'); } board.busy = false; renderShared(); }

Object.assign(hub, { renderShared });
