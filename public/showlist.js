/* 공연 연보: shows.js의 목록을 연도별로 보여 준다. 글은 항상 글자로만 넣는다 */
import { LISTS } from './shows.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const flat = t => t.toLowerCase().replace(/\s+/g, ''); // 띄어쓰기가 달라도 찾아진다
let now = LISTS.find(l => '#' + l.id === location.hash) || LISTS[0], old = false;

const yearOf = s => s[0].slice(0, 4);
const month = s => s[0].slice(5).split(',').map(m => +m + '월').join(', ');
const found = list => { const q = flat($('find').value); return list.shows.filter(s => flat(s.join(' ')).includes(q)); };
const row = s => el('li', '', el('span', 'no', s[1]), el('b', '', s[2]), el('span', 'by', s[3]), el('span', 'mon', month(s)));

function draw() {
  const typed = $('find').value.trim();
  if (typed && !found(now).length) now = LISTS.find(l => found(l).length) || now; // 이 묶음에 없으면 찾은 묶음을 보여 준다
  for (const l of LISTS) { const b = $('tab-' + l.id); b.setAttribute('aria-pressed', l === now); b.lastChild.textContent = found(l).length; }
  const shows = found(now), years = [...new Set(shows.map(yearOf))]; if (!old) { shows.reverse(); years.reverse(); }
  $('list').replaceChildren(...years.map(y => { const e = el('section', 'year', el('h2', '', y), el('ol', '', ...shows.filter(s => yearOf(s) === y).map(row))); e.id = 'y' + y; return e; }));
  if (!years.length) $('list').append(el('p', 'none', '찾는 공연이 없어요. 제목이나 이름, 연도를 다르게 적어 보세요.'));
  const ten = y => y.slice(0, 3) + '0년대', tens = [...new Set(years.map(ten))];
  $('tens').replaceChildren(...(tens.length > 2 ? tens.map(t => { const a = el('a', '', t); a.href = '#y' + years.find(y => ten(y) === t); return a; }) : []));
  $('order').textContent = old ? '최근 공연부터 보기' : '첫 공연부터 보기';
}

$('tabs').append(...LISTS.map(l => {
  const b = el('button', '', l.name, el('span')); b.type = 'button'; b.id = 'tab-' + l.id;
  b.onclick = () => { now = l; if (!found(l).length) $('find').value = ''; history.replaceState(null, '', l === LISTS[0] ? location.pathname : '#' + l.id); draw(); };
  return b;
}));
$('find').oninput = draw;
$('order').onclick = () => { old = !old; draw(); };
draw();
