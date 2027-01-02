// 佳話 service worker（最小版，讓 Chrome/Edge 可安裝為應用程式）
// 只快取聊天頁本身的外殼檔案；聊天 API（workers.dev）完全不快取，永遠走網路。
const CACHE = "jia-hua-v86";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./xmas-top.webp", "./xmas-bottom.webp"];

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
    data = { title: "佳話", body: e.data ? e.data.text() : "有新訊息" };
  }
  const title = data.title || "佳話";
  // v62：超過 10 分鐘的舊推播靜默合併（不響不震），同 tag 只留最新一則
  const stale = data.ts && Date.now() - Number(data.ts) > 10 * 60 * 1000;
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || "有新訊息",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: data.tag || "family-chat",
    renotify: !stale,
    silent: !!stale,
    data: { url: data.url || "./", kind: data.kind || "", releaseVersion: data.releaseVersion || "" }, // v86 改版推播帶版本去重
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil((async () => {
    const url = new URL(target, self.registration.scope).href;
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const win of wins) {
      if (win.url.startsWith(self.registration.scope) && "focus" in win) {
        // 家裡警報推播：已開著佳話就直接通知頁面開警報頁（未登入會等登入後開）
        if (url.includes("view=alerts")) win.postMessage({ type: "open-alerts" });
        if (url.includes("view=notifications")) win.postMessage({ type: "open-notifications" });
        if (url.includes("view=tangyuan")) win.postMessage({ type: "open-tangyuan" });
        if (url.includes("view=points")) win.postMessage({ type: "open-points" });
        return win.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});

// 瀏覽器久未開啟會換發推播訂閱：立刻用舊訂閱的金鑰重新訂閱，
// 並把新 endpoint 交給後端換掉舊的（/resubscribe 以舊 endpoint 對應原家人），
// 不用等家人下次打開聊天室登入才恢復通知。
const PUSH_API = "https://snowy-darkness-7964.jasonwaidog.workers.dev";
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    try {
      const oldSub = e.oldSubscription;
      let newSub = e.newSubscription || null;
      if (!newSub) {
        const key = oldSub && oldSub.options && oldSub.options.applicationServerKey;
        if (!key) return;
        newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
      }
      if (oldSub && newSub) {
        await fetch(PUSH_API + "/resubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ oldEndpoint: oldSub.endpoint, subscription: newSub.toJSON() }),
        });
      }
    } catch (err) { /* 續訂失敗時，下次開聊天室登入會重新訂閱 */ }
  })());
});
