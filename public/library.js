/* 연극 자료: 위쪽 항목에서 고른 자료만 보여 준다. ‘처음부터 읽기’나 카드를 누르면 화면 가득 띄우고 옆으로 넘겨 본다 */
const $ = id => document.getElementById(id);
const items = [...document.querySelectorAll('#items a')], books = [...document.querySelectorAll('.lib')];
const box = $('viewer'), strip = $('strip');
let links = [], at = 0;

function pick() {
  const now = books.find(b => '#' + b.id === location.hash) || books[0];
  for (const b of books) b.hidden = b !== now;
  for (const a of items) a.setAttribute('aria-current', a.hash === '#' + now.id);
}
items.forEach(a => a.onclick = e => { e.preventDefault(); history.replaceState(null, '', a.hash); pick(); });
addEventListener('hashchange', pick); pick();

const show = n => {
  at = n;
  for (const i of [n, n + 1, n - 1]) { const g = strip.children[i]; if (g && !g.src) g.src = g.dataset.src; } // 앞뒤 한 장까지만 미리 받는다
  $('count').textContent = `${n + 1} / ${links.length}`; $('prev').disabled = !n; $('next').disabled = n === links.length - 1;
};
const go = (n, behavior = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth') => {
  if (n < 0 || n >= links.length) return;
  show(n); strip.scrollTo({ left: n * strip.clientWidth, behavior });
};
function open(book, n) {
  links = [...book.querySelectorAll('.cards a')];
  strip.replaceChildren(...links.map(a => { const i = new Image(1440, 1800); i.dataset.src = a.href; i.alt = a.firstElementChild.alt; return i; }));
  box.showModal(); document.documentElement.style.overflow = 'hidden';
  go(n, 'instant'); strip.focus({ preventScroll: true }); history.pushState({ card: 1 }, '');
}
for (const b of books) {
  b.querySelector('.go').onclick = () => open(b, 0);
  b.querySelectorAll('.cards a').forEach((a, n) => a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(b, n); });
}

let still; strip.onscroll = () => { clearTimeout(still); still = setTimeout(() => { if (box.open) show(Math.round(strip.scrollLeft / strip.clientWidth)); }, 90); };
$('prev').onclick = () => go(at - 1); $('next').onclick = () => go(at + 1);
box.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } };
addEventListener('resize', () => box.open && go(at, 'instant'));

// 휴대폰의 뒤로 가기로도 닫힌다
$('close').onclick = () => box.close();
box.onclose = () => { document.documentElement.style.overflow = ''; links[at].focus(); if (history.state?.card) history.back(); };
addEventListener('popstate', () => box.open && box.close());
