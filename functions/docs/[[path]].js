/*
 * docs/（ロードマップなどの作業用の文書）は Web では見せない。
 * /docs/ 以下へのアクセスには、静的ファイルを返さずに 404 を返す（Cloudflare Pages Functions）。
 */
export function onRequest() {
  return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
