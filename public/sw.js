// Service worker simples: deixa o app abrir rápido e funcionar sem rede, mas NUNCA segura uma versão velha.
// Páginas, ícones e logos: sempre a rede primeiro (a cópia guardada só serve se estiver sem internet).
// Arquivos com hash em /assets/ e as fontes em /fonts/ nunca mudam de conteúdo, então esses vêm direto da cópia. NUNCA mexe em /api.
const VERSAO = 'gs-v7';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(['/'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
        // pedaço de uma versão antiga que já não existe (a página aberta é velha): em vez de erro,
        // devolve um script que recarrega a página na versão nova (no máximo uma vez a cada 20 s)
        if (res.status === 404 && url.pathname.endsWith('.js')) return recarregaPagina();
        return res;
      }))
    );
    return;
  }
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok && req.mode !== 'navigate' && /\.(png|svg|ico|webmanifest)$/.test(url.pathname)) { const copia = res.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('/')))
  );
});

function recarregaPagina() {
  const js = "try{var k='gs-recarregou-em',u=+(sessionStorage.getItem(k)||0);if(Date.now()-u>20000){sessionStorage.setItem(k,String(Date.now()));location.reload();}}catch(e){location.reload();}export default undefined;";
  return new Response(js, { status: 200, headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
}
