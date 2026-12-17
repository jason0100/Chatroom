// 家人聊天室 service worker（最小版，讓 Chrome/Edge 可安裝為應用程式）
// 只快取聊天頁本身的外殼檔案；聊天 API（workers.dev）完全不快取，永遠走網路。
const CACHE = "family-chat-v2";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // 跨網域（聊天 API 在 workers.dev）與非 GET：一律直接走網路，不快取
  if (url.origin !== self.location.origin || e.request.method !== "GET") return;
  // 頁面導覽：網路優先（拿到最新版聊天頁），離線時用快取外殼
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("./index.html")));
    return;
  }
  // 同網域靜態檔（圖示、manifest）：快取優先，背景更新
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

// ---------- Web Push 背景推播 ----------
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) {
    data = { title: "家人聊天室", body: e.data ? e.data.text() : "有新訊息" };
  }
  const title = data.title || "家人聊天室";
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || "有新訊息",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: data.tag || "family-chat",
    renotify: true,
    data: { url: data.url || "./" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil((async () => {
    const url = new URL(target, self.registration.scope).href;
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const win of wins) {
      if (win.url.startsWith(self.registration.scope) && "focus" in win) return win.focus();
    }
    return self.clients.openWindow(url);
  })());
});
