# 家人聊天室（GitHub Pages + Cloudflare Workers）

公司電腦不能安裝軟體、只能用瀏覽器，也能跟家人聊天。家人手機瀏覽器開同一個網址即可。

架構：GitHub Pages 放聊天頁 `index.html`；Cloudflare Workers 後端 `worker.js` 存訊息到 KV；房間密碼保護，家人共用一個密碼。

## 設定（全程瀏覽器，約 15 分鐘）

### 1. Cloudflare Workers 後端
1. 到 dash.cloudflare.com 免費註冊/登入。
2. 左側 Workers & Pages → Create → Create Worker，取名例如 `family-chat`，Deploy。
3. Edit code，把 `worker.js` 全部貼上取代，Deploy。
4. 建 KV：Workers & Pages → KV → Create namespace，取名 `family-chat-kv`。
5. 回到 Worker → Settings → Bindings → Add → KV namespace：變數名填 `CHAT_KV`，選剛建的 namespace。
6. Settings → Variables and Secrets → Add：名稱 `ROOM_PASSWORD`，值填家人共用密碼（選 Secret）。
7. 記下 Worker 網址，例如 `https://family-chat.你的帳號.workers.dev`。

### 2. GitHub Pages 聊天頁
1. 到 github.com 登入 → New repository，取名例如 `family-chat`，Public。
2. Add file → Upload files，上傳 `index.html`，Commit。
3. Settings → Pages → Branch 選 `main`、資料夾 `/ (root)`，Save。
4. 等一兩分鐘，網址是 `https://你的帳號.github.io/family-chat/`。

### 3. 使用
家人和你都開 Pages 網址，第一次填後端網址（Workers 網址）、暱稱、房間密碼，進入後就能聊天。後端網址和暱稱會記在瀏覽器，下次只要打密碼。

## 免費額度與限制
- Cloudflare Workers 免費：每天 10 萬次請求；聊天頁每 3 秒輪詢一次，一人開著一天約 2.9 萬次，家人幾個人夠用（不用時關掉頁面）。
- KV 免費：每天讀 10 萬次、寫 1,000 次；送一則訊息寫 1 次，一般聊天夠用。
- GitHub Pages 免費。
- 無推播通知：要開著網頁才看得到新訊息；頁面開著但切到背景時，瀏覽器通知會跳（需允許通知）。
- 只存文字訊息，保留最近 200 則，超過自動刪舊的。
- 密碼是家人共用的，知道密碼的人都能進；不要用重要密碼。
- 訊息存在你自己的 Cloudflare KV，沒有第三方聊天平台。
