// Gladiator Tablet - internetsiz calisma (service worker)
// CRT Otomasyon · 07.12.2026 · v18
// Sayfa dosyalari tablete kaydedilir. Internet yokken kayitli kopya acilir.
// Internet varken arka planda yeni surum indirilir (bir sonraki acilista gelir).
// v14: tablette kayitli olmayan yeni bir sayfa (or. ar_test.html) internet varsa dogrudan indirilir;
//      ana sayfaya sadece internet yoksa dusulur.
// Yeni surum yuklerken asagidaki numarayi 1 artir.
const SURUM = "gladiator-v18";
const DOSYALAR = ["./", "./index.html", "./manifest.json", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(adlar => Promise.all(adlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const istek = e.request;
  if (istek.method !== "GET" || new URL(istek.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const depo = await caches.open(SURUM);
    const kayitli = await depo.match(istek, { ignoreSearch: true });
    const yeni = fetch(istek).then(c => { if (c.ok) depo.put(istek, c.clone()); return c; });
    if (kayitli) { e.waitUntil(yeni.catch(() => {})); return kayitli; }   // once kayitli kopya (hizli, internetsiz)
    try {
      return await yeni;                                                   // kayitli degil: internetten indir
    } catch (hata) {
      if (istek.mode === "navigate") {                                     // internet yok: ana sayfayi ac
        const ana = await depo.match("./index.html");
        if (ana) return ana;
      }
      throw hata;
    }
  })());
});
