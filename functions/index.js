// 링크를 채팅에 보냈을 때 뜨는 그림은 전체 주소로 적어야 보인다
export async function onRequest({ request, env }) {
  const page = await env.ASSETS.fetch(request); if (!page.ok) return page;
  const origin = new URL(request.url).origin;
  return new HTMLRewriter().on('meta[property="og:image"]', { element(e) { e.setAttribute('content', origin + '/brand/stage.jpg'); } }).transform(page);
}
