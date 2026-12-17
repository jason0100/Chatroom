# 家人聊天室（GitHub Pages + Cloudflare Workers）

公司電腦不能安裝軟體、只能用瀏覽器，也能跟家人聊天。家人手機瀏覽器開同一個網址即可。
入口頁是全家福插圖（已壓縮嵌入 `index.html`，單檔約 80KB，不用另外上傳圖片），暖色配色；
聊天室有訊息泡泡、自己/家人分邊、時間與日期分隔，輸入區旁 😊 可送大圖貼圖。
收到家人新訊息會響提示音（頂欄 🔔 可開關，會記住設定；自己送的不響）。
頂欄 🔍 可搜尋聊天記錄：打關鍵字（或家人名字）會高亮符合的訊息，用 ↑↓ 在結果間跳轉，搜尋範圍是後端保留的全部訊息（最近 10,000 則）。
支援 Web Push 背景推播：手機切到背景或鎖屏，家人傳訊息會跳通知，點通知直接開聊天室（頂欄 📲 可開關）。

架構：GitHub Pages 放聊天頁 `index.html`；Cloudflare Workers 後端 `worker.js` 存訊息到 D1 資料庫（一列一則，保留最近 10,000 則，捲到頂自動載更早的）；每位家人一組專屬密碼，輸入不同密碼自動顯示不同名字（名字由後端依密碼決定，不能偽造）。背景推播的金鑰（VAPID）由 Worker 首次啟動自動產生並存進 D1，前端登入後向 Worker 取得公鑰訂閱——不用自己產生或設定任何金鑰，零設定。
後端網址已預設填好（`index.html` 裡的 `DEFAULT_API`），家人打開只要填自己的專屬密碼；
要換後端改那一行，或在登入頁「進階設定」裡改。

## 設定（全程瀏覽器，約 15 分鐘）

### 1. Cloudflare Workers 後端
1. 到 dash.cloudflare.com 免費註冊/登入。
2. 左側 Workers & Pages → Create → Create Worker，取名例如 `family-chat`，Deploy。
3. Edit code，把 `worker.js` 全部貼上取代，Deploy。
4. 建 D1：左側 Storage & Databases → D1 SQL Database → Create，取名 `family-chat-db`。
5. 回到 Worker → Settings → Bindings → Add → D1 database：變數名填 `CHAT_DB`（一字不差），選剛建的資料庫。資料表會自動建立，不用手動建。
6. Settings → Variables and Secrets → Add（選 Secret）：名稱 `MEMBER_PASSWORDS`，值填密碼對應名字的 JSON，一人一組，例如：
   `{"老公的密碼":"老公","老婆的密碼":"老婆","女兒的密碼":"女兒"}`
   密碼自己換掉、名字自己改，要加家人就多加一組 `"密碼":"名字"`（逗號分隔）。
   注意：密碼只放這裡，不要寫進 `index.html`（GitHub repo 是公開的）。
   舊版共用 `ROOM_PASSWORD` 仍可用，名字顯示「家人」；都設好專屬密碼後可刪掉它。
7. 記下 Worker 網址，例如 `https://family-chat.你的帳號.workers.dev`。
   若不是預設那個，把 `index.html` 裡 `DEFAULT_API` 改成你的網址再上傳。

> 已部署過後端的人：這次專屬密碼功能 `worker.js` 和 `index.html` 都要更新（worker 重貼 Deploy、index 重新上傳），並新增 `MEMBER_PASSWORDS` 變數。
> D1 版：`worker.js` 重貼 Deploy、`index.html` 重新上傳，並照上面步驟建 D1、綁 `CHAT_DB`。舊 KV 裡的訊息不會自動搬過來（聊天室從空的開始，舊 KV 可留著或刪掉）；`MEMBER_PASSWORDS` 變數不用重設。
> 背景推播版（本次）：`worker.js` 重貼 Deploy，`index.html` 和 `sw.js` 重新上傳 GitHub。金鑰自動產生、不用設定；每位家人重新登入一次並允許通知，就會自動訂閱推播。

### 2. GitHub Pages 聊天頁
1. 到 github.com 登入 → New repository，取名例如 `family-chat`，Public。
2. Add file → Upload files，上傳以下 7 個檔案（都要在 repo 根目錄，檔名不要改），Commit：
   - `index.html`（聊天頁，全家福圖已內嵌）
   - `manifest.json`（PWA 設定，讓瀏覽器可安裝為應用程式）
   - `sw.js`（service worker，PWA 安裝條件；只快取聊天頁外殼，聊天訊息不快取）
   - `icon-192.png`、`icon-512.png`、`icon-maskable-512.png`（全家福圖示）
   - `apple-touch-icon.png`（iPhone 加到主畫面的圖示）
   更新版本時重新上傳有改的檔案覆蓋即可（一般只換 `index.html`）。
3. Settings → Pages → Branch 選 `main`、資料夾 `/ (root)`，Save。
4. 等一兩分鐘，網址是 `https://你的帳號.github.io/family-chat/`。

### 2.5 安裝為應用程式（PWA，免安裝軟體）
- 公司電腦 Chrome/Edge：開聊天頁網址 → 網址列右邊的安裝圖示（或 ⋮ 選單 → 儲存並分享 → 安裝此網站為應用程式）。
  裝好桌面/工作列有全家福圖示，點開是獨立視窗、沒有網址列，像 app 一樣；不用管理員權限、不算安裝軟體。
- Android 手機 Chrome：開網址 → ⋮ 選單 → 安裝應用程式（或加到主畫面）。
- iPhone Safari：開網址 → 分享按鈕 → 加入主畫面。
- 注意：安裝後開啟的還是同一個網頁，訊息照樣即時更新；離線時只能看到聊天頁外殼，看不到新訊息。

### 3. 使用
家人和你都開 Pages 網址，填自己的專屬密碼就能聊天，名字自動帶入（後端網址已預設，不用填）。按輸入框旁的 😊 選貼圖，點一下就以大圖送出；
貼圖清單在 `index.html` 裡的 `STICKERS`，自己加減 emoji 即可。
頂欄 🔔 開關新訊息提示音（預設開，登入後才會啟用，符合瀏覽器自動播放限制）；
頂欄 🔍 搜尋記錄，打關鍵字即時高亮，Enter 或 ↓ 跳下一筆、↑ 跳上一筆，✕ 或 Esc 關閉。
背景推播：登入後瀏覽器會問是否允許通知，按允許就自動訂閱；之後手機切背景或鎖屏，家人傳訊息會跳通知，點通知開聊天室。頂欄 📲 可開關推播（🚫 表示已關）。每台裝置各自訂閱，換手機重新登入一次即可；失效的訂閱後端會自動清除。
- Android Chrome：直接支援，建議先「安裝應用程式」加到主畫面，通知更穩定。
- iPhone：需 iOS 16.4 以上，且必須先用 Safari「加入主畫面」，再從主畫面圖示開啟聊天室登入，才會跳通知允許（直接在 Safari 分頁裡不支援推播）。
- 電腦 Chrome/Edge：允許通知後，瀏覽器開著（可最小化）就收得到。

## 免費額度與限制
- Cloudflare Workers 免費：每天 10 萬次請求；聊天頁每 3 秒輪詢一次，一人開著一天約 2.9 萬次，家人幾個人夠用（不用時關掉頁面）。
- D1 免費：每天讀 500 萬列、寫 10 萬列，容量 5GB；家人聊天量完全不用擔心。
- GitHub Pages 免費。
- 背景推播免費（Web Push）：登入允許通知後自動訂閱，手機鎖屏也收得到；自己送的訊息不會推給自己。推播金鑰由 Worker 自動產生存 D1，不要刪 D1 裡的 settings 資料（刪了金鑰會重產，家人要重新登入訂閱）。iPhone 需 iOS 16.4+ 並加到主畫面；通知被系統省電或瀏覽器限制時可能延遲。
- 只存文字訊息（貼圖是 emoji 代碼），保留最近 10,000 則，超過自動刪最舊的；捲到頂自動載更早訊息，搜尋搜全部保留訊息。
- 每人一組專屬密碼，名字由後端依密碼決定，前端改不了；密碼不要用重要密碼，也不要共用同一組給兩個人（名字會一樣）。
- 訊息存在你自己的 Cloudflare D1，沒有第三方聊天平台。
