/* 메인 홈페이지: 연보 칸에 가장 최근 공연을 보여 준다 */
import { LISTS } from './shows.js';

const last = LISTS.flatMap(l => l.shows).reduce((a, b) => b[0] > a[0] ? b : a);
document.getElementById('book-text').textContent = `최근 공연: ${last[2]} (${last[0].slice(0, 4)})`;
