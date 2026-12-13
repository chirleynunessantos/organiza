/* Guarda os arquivos do app no iPhone para funcionar sem internet.
   Ao publicar uma nova versão, aumente o número em VERSAO. */
const VERSAO = 'organiza-v20';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Tenta a internet primeiro (para pegar atualizações); sem internet, usa a cópia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const mesmoSite = new URL(e.request.url).origin === location.origin;
  // "no-cache" pede sempre a versão mais nova ao site, em vez de uma cópia guardada pelo navegador
  e.respondWith(
    (mesmoSite ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request)).then(r => {
      if (r.ok && mesmoSite) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
