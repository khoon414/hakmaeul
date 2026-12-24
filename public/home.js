/* 메인 홈페이지: 연보에 공연이 있으면 연보 칸에 가장 최근 공연을 보여 준다 */
import { SHOWS } from './shows.js';

const last = [...SHOWS].sort((a, b) => b.year - a.year)[0];
if (last) document.getElementById('book-text').textContent = `최근 공연: ${last.title} (${last.year})`;
