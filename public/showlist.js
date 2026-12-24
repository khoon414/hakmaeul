/* 공연 연보: shows.js의 목록을 연도별로 보여 준다. 글은 항상 글자로만 넣는다 */
import { SHOWS } from './shows.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const ROWS = [['writer', '작'], ['director', '연출'], ['date', '날짜'], ['place', '장소'], ['cast', '출연'], ['staff', '스태프']];
const words = s => [s.year, s.no, s.title, ...ROWS.map(([k]) => s[k]), s.about].filter(Boolean).join(' ').toLowerCase();

function poster(s) {
  const crane = () => { const i = el('img'); i.src = 'brand/crane.webp'; i.alt = ''; return el('div', 'poster', i); };
  if (!s.poster) return crane();
  const i = el('img', 'poster'); i.loading = 'lazy'; i.alt = `${s.title} 포스터`; i.onerror = () => i.replaceWith(crane()); i.src = 'posters/' + encodeURIComponent(s.poster); return i;
}
function show(s) {
  const title = el('h3', '', ...(s.no ? [el('small', '', s.no)] : []), s.title), rows = ROWS.filter(([k]) => s[k]);
  const body = el('div', '', title);
  if (rows.length) body.append(el('dl', '', ...rows.flatMap(([k, t]) => [el('dt', '', t), el('dd', '', s[k])])));
  if (s.about) body.append(el('p', 'about', s.about));
  return el('article', 'show', poster(s), body);
}
function draw() {
  const q = $('find').value.trim().toLowerCase(), hit = SHOWS.filter(s => words(s).includes(q)), years = [...new Set(hit.map(s => s.year))].sort((a, b) => b - a);
  $('list').replaceChildren(...years.map(y => { const e = el('section', 'year wrap', el('h2', '', String(y)), el('div', '', ...hit.filter(s => s.year === y).map(show))); e.id = 'y' + y; return e; }));
  if (!years.length) $('list').append(el('p', 'none wrap', '찾는 공연이 없어요. 제목이나 연도를 다르게 적어 보세요.'));
  const tens = [...new Set(years.map(y => Math.floor(y / 10) * 10))];
  $('tens').replaceChildren(...(tens.length > 1 ? tens.map(t => { const a = el('a', '', t + '년대'); a.href = '#y' + years.find(y => Math.floor(y / 10) * 10 === t); return a; }) : []));
}
if (SHOWS.length) { $('empty').hidden = true; $('tools').hidden = false; $('find').addEventListener('input', draw); draw(); }
