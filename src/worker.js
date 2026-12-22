/* 의견(방명록)과 배치 목록을 저장하는 작은 서버. 누구나 보고 남길 수 있다. 배치는 남긴 기기에서 지울 수 있고,
   방명록 글은 사이트에서 지울 수 없고 src/removed.js에 번호를 적어 배포할 때만 지워진다. */
import { DurableObject } from 'cloudflare:workers';
import { REMOVED } from './removed.js';

const MIN = 60e3, DAY = 864e5;
const LIMIT = {
  note: [20, 10 * MIN], plan: [15, 10 * MIN], // 한 인터넷 주소에서 10분 동안. 학교 와이파이는 여럿이 주소 하나를 같이 써서 조금 넉넉하게 둔다
  noteDay: 300, planDay: 100, // 사이트 전체에서 하루 동안
  notes: 2000, plans: 200, code: 12000,
};
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const no = (status, error) => json({ error }, status);
const enc = new TextEncoder();
const sha = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const same = async (a, b) => crypto.subtle.timingSafeEqual(await sha(a), await sha(b));
const line = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '';
const text = (v, max) => typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) { // 링크를 채팅에 보냈을 때 뜨는 그림은 전체 주소로 적어야 보인다
      const page = await env.ASSETS.fetch(req); if (url.pathname !== '/' || !page.ok) return page;
      return new HTMLRewriter().on('meta[property="og:image"]', { element(e) { e.setAttribute('content', url.origin + '/brand/stage.jpg'); } }).transform(page);
    }
    if (req.method !== 'GET') { // 다른 사이트가 몰래 보내는 요청은 받지 않는다
      if (req.headers.get('origin') !== url.origin) return no(403, '이 사이트 안에서만 쓸 수 있어요.');
      if (+(req.headers.get('content-length') || 0) > 20000) return no(413, '내용이 너무 길어요.');
    }
    try { return await env.STORE.get(env.STORE.idFromName('main')).fetch(req); }
    catch (e) { console.error(e); return no(500, '잠시 문제가 생겼어요. 조금 뒤에 다시 해 주세요.'); }
  },
};

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS notes (i TEXT PRIMARY KEY, n TEXT, m TEXT, t INTEGER, k TEXT);
      CREATE TABLE IF NOT EXISTS plans (i TEXT PRIMARY KEY, n TEXT, c TEXT, t INTEGER, k TEXT);
      CREATE TABLE IF NOT EXISTS salt (v TEXT, t INTEGER);
      CREATE TABLE IF NOT EXISTS hits (who TEXT, what TEXT, t INTEGER);
      CREATE INDEX IF NOT EXISTS hits_t ON hits (what, t)`);
    for (const i of REMOVED) this.sql.exec('DELETE FROM notes WHERE i = ?', String(i)); // 새로 배포되면 여기부터 다시 실행된다
  }
  /* 인터넷 주소는 그대로 저장하지 않는다. 날마다 바뀌는 임의의 값과 섞어 알아볼 수 없게 만든 것만 하루 동안 둔다 */
  salt() {
    const old = this.sql.exec('SELECT v, t FROM salt').toArray()[0]; if (old && old.t > Date.now() - DAY) return old.v;
    const v = crypto.randomUUID(); this.sql.exec('DELETE FROM salt'); this.sql.exec('INSERT INTO salt VALUES (?, ?)', v, Date.now()); return v;
  }
  count(q, ...a) { return this.sql.exec(`SELECT COUNT(*) AS c FROM ${q}`, ...a).one().c; }
  async who(req) { return [...(await sha(this.salt() + (req.headers.get('cf-connecting-ip') || '')))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join(''); }
  over(who, what) { const [max, ms] = LIMIT[what]; return this.count('hits WHERE what = ? AND t > ? AND who = ?', what, Date.now() - ms, who) >= max; }
  hit(who, what) { this.sql.exec('DELETE FROM hits WHERE t < ?', Date.now() - DAY); this.sql.exec('INSERT INTO hits VALUES (?, ?, ?)', who, what, Date.now()); }
  today(what) { return this.count('hits WHERE what = ? AND t > ?', what, Date.now() - DAY); }
  /* 배치는 남길 때 받은 key를 가진 기기에서만 지울 수 있다 */
  async drop(id, key) {
    const row = this.sql.exec('SELECT k FROM plans WHERE i = ?', id).toArray()[0]; if (!row) return json({ ok: true });
    if (typeof key !== 'string' || !key || !(await same(key, row.k))) return no(403, '남긴 기기에서만 지울 수 있어요.');
    this.sql.exec('DELETE FROM plans WHERE i = ?', id); return json({ ok: true });
  }
  async fetch(req) {
    const [, , what, id] = new URL(req.url).pathname.split('/'), way = req.method, who = await this.who(req);
    let body = {};
    if (way !== 'GET' && req.body) { const raw = await req.text(); if (raw.length > 20000) return no(413, '내용이 너무 길어요.'); try { body = JSON.parse(raw || '{}') || {}; } catch { return no(400, '내용을 읽지 못했어요.'); } }

    if (what === 'notes') {
      if (way === 'POST' && !id) {
        const m = text(body.m, 500), n = line(body.n, 20); if (!m) return no(400, '내용을 먼저 적어 주세요.');
        if (this.over(who, 'note')) return no(429, '짧은 시간에 의견이 너무 많이 왔어요. 10분 뒤에 다시 보내 주세요.');
        if (this.count('notes') >= LIMIT.notes) return no(429, '의견이 가득 찼어요. 오래된 의견을 먼저 지워야 해요.');
        if (this.today('note') >= LIMIT.noteDay) return no(429, '오늘은 의견을 더 받을 수 없어요. 내일 다시 보내 주세요.');
        const i = crypto.randomUUID();
        this.hit(who, 'note'); this.sql.exec('INSERT INTO notes VALUES (?, ?, ?, ?, ?)', i, n, m, Date.now(), ''); return json({ i }, 201);
      }
      if (way === 'GET' && !id) return json({ notes: this.sql.exec('SELECT i, n, m, t FROM notes ORDER BY t DESC LIMIT 300').toArray() });
      if (way === 'DELETE') return no(403, '방명록 글은 사이트에서 지울 수 없어요.');
    }

    if (what === 'plans') {
      if (way === 'GET' && !id) return json({ plans: this.sql.exec('SELECT i, n, c, t FROM plans ORDER BY t DESC LIMIT 200').toArray() });
      if (way === 'POST' && !id) {
        const n = line(body.n, 40), c = body.c; if (!n) return no(400, '배치 이름을 적어 주세요.');
        if (typeof c !== 'string' || c.length > LIMIT.code || !/^HM[01]-[\w-]+$/.test(c)) return no(400, '이 배치는 올릴 수 없어요.');
        if (this.over(who, 'plan')) return no(429, '짧은 시간에 너무 많이 올렸어요. 10분 뒤에 다시 해 주세요.');
        if (this.count('plans') >= LIMIT.plans) return no(429, '목록이 가득 찼어요. 오래된 배치를 지워 주세요.');
        if (this.today('plan') >= LIMIT.planDay) return no(429, '오늘은 배치를 더 올릴 수 없어요. 내일 다시 해 주세요.');
        const i = crypto.randomUUID(), key = crypto.randomUUID(), t = Date.now();
        this.hit(who, 'plan'); this.sql.exec('INSERT INTO plans VALUES (?, ?, ?, ?, ?)', i, n, c, t, key); return json({ i, key }, 201);
      }
      if (way === 'DELETE' && id) return this.drop(id, body.key);
    }
    return no(404, '없는 주소예요.');
  }
}
