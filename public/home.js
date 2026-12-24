/* 메인 홈페이지: 첫 화면의 조명 바꾸기와, 연보에서 가져온 최근 공연 */
import { SHOWS } from './shows.js';

const hero = document.querySelector('.hero'), buttons = [...hero.querySelectorAll('.cues button')];
for (const b of buttons) b.addEventListener('click', async () => {
  const cue = b.dataset.cue, img = hero.querySelector('.' + cue);
  buttons.forEach(q => q.setAttribute('aria-pressed', q === b));
  if (img?.dataset.src) { // 낮 말고 다른 그림은 처음 누를 때 받는다
    const src = img.previousElementSibling; src.srcset = src.dataset.src; img.src = img.dataset.src; delete img.dataset.src;
  }
  await img?.decode().catch(() => {});
  if (b.getAttribute('aria-pressed') === 'true') hero.dataset.cue = cue;
});

const recent = [...SHOWS].sort((a, b) => b.year - a.year).slice(0, 3);
if (recent.length) {
  const list = document.createElement('ul');
  for (const s of recent) { const li = document.createElement('li'), y = document.createElement('b'), t = document.createElement('span'); y.textContent = s.year; t.textContent = s.title; li.append(y, t); list.append(li); }
  document.getElementById('book-text').replaceWith(list);
}
