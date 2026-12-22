/* Cloudflare Pages(hakmaeul.pages.dev)용. 의견과 배치 목록 요청을 저장을 맡은 Worker(src/worker.js)로 넘긴다.
   Pages 설정의 Bindings에 SERVER라는 이름으로 hakmaeul Worker를 연결해야 한다 */
export const onRequest = ({ request, env }) => env.SERVER ? env.SERVER.fetch(request) : Response.json({ error: '저장 공간이 아직 연결되지 않았어요.' }, { status: 503 });
