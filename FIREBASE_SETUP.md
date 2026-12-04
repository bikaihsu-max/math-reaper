# 《死神數學》Firebase 雲端功能啟用指南（F10＋F11/F12 預留）

本專案採 **離線優先（Offline-First）＋ 選配雲端** 架構：
- **未填入 Firebase 設定前**：網站以純本機 `localStorage` 模式運作，完全不報錯、不影響教學使用。
- **填入 Firebase 設定後**：自動開啟 Google 登入、跨裝置無損合併進度、名冊自動歸班、作答即時顯示全體答對率、教師全班易錯統計後台，並自動預先累積未來 **F11 排行榜** 與 **F12／F13 對戰段位** 所需欄位。

---

## 一、5 分鐘建立 Firebase 專案（Spark 免費方案，0 元免綁卡）

> ⚠️ 依規範請務必使用**個人 Google 帳號**建立，不要使用學校教育帳號。

1. 前往 [Firebase Console](https://console.firebase.google.com/)，點擊「新增專案」（例如命名 `math-reaper`）。
2. Google Analytics 可直接關閉，點「建立專案」。確認方案為預設的 **Spark（免費）**，無需綁定信用卡。

### 步驟 1：啟用 Google 登入（Authentication）
1. 左側選單 → **Build → Authentication** → 點「Get started」。
2. 在 **Sign-in method** 啟用 **Google**，設定專案支援 Email 後按儲存。
3. 切到 **Settings → Authorized domains**，新增正式站網域：
   - `mathiff.github.io`
   - （`localhost` 預設已內建，方便本機開發測試）

### 步驟 2：建立 Firestore Database 並套用安全規則
1. 左側選單 → **Build → Firestore Database** → 點「Create database」。
2. 位置建議選 **`asia-east1`（台灣機房）**，啟動模式先選「Production mode」。
3. 建好後切到 **Rules** 分頁，複製本專案根目錄的 [`firestore.rules`](./firestore.rules) 全部內容貼上。
4. **重要**：將規則內的 `'your-teacher-email@gmail.com'` 改成老師本人要登入教師後台的 Google Email（**全部小寫**，多位教師可用逗號隔開），按 **Publish** 發佈。

### 步驟 3：取得 Web App 設定值（firebaseConfig）
1. 點左上角齒輪 → **Project settings（專案設定）** → 下方「Your apps」點 **`</>`（Web）** 新增應用程式（名稱填 `math-reaper-web`，不需勾 Firebase Hosting）。
2. 複製顯示出來的 6 個欄位：`apiKey`、`authDomain`、`projectId`、`storageBucket`、`messagingSenderId`、`appId`。

---

## 二、填入設定值（本機測試＋GitHub Pages 自動部署）

### A. 本機測試（`.env.local`，不會被 Git 追蹤）
在 `C:\Projects\math-reaper\` 新增 `.env.local`（可從 `.env.example` 複製）：

```env
VITE_FIREBASE_API_KEY=你的apiKey
VITE_FIREBASE_AUTH_DOMAIN=你的projectId.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=你的projectId
VITE_FIREBASE_STORAGE_BUCKET=你的projectId.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=你的senderId
VITE_FIREBASE_APP_ID=你的appId
VITE_TEACHER_EMAILS=老師的email@gmail.com
```

### B. 正式站 GitHub Pages（GitHub Actions Secrets）
前往 GitHub 儲存庫 `https://github.com/mathiff/math-reaper` → **Settings → Secrets and variables → Actions → New repository secret**，逐一建立以上 **7 個** 同名 Secret：
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_TEACHER_EMAILS`

建立完成後，於 GitHub **Actions** 手動觸發一次 `Deploy Math Reaper to GitHub Pages`（或推送任何 commit）即可上線啟用！

---

## 三、Firestore 資料結構與未來擴充欄位一覽（零遷移設計）

| Collection / Document | 用途 | 權限 | 涵蓋功能 |
| :--- | :--- | :--- | :--- |
| `users/{uid}` | 使用者主檔（歸班、暱稱、頭像、`stats`、`competitive`、`moderation`） | 本人／教師可讀；規則保護角色與審核欄 | F10、F07、F11–F13 |
| `users/{uid}/private/study_store` | 個人完整學習紀錄（731 則星號、熟悉度、個人筆記） | **嚴格僅本人讀寫** | F10 |
| `leaderboard_profiles/{uid}` | **零個資公開排行摘要**（僅暱稱、頭像、班級、週答對數、最高連斬、總斬獲、連勝、Elo 段位；不含 Email／座號／筆記） | 僅開放 `showOnLeaderboard == true` 給已登入者讀取；防單次灌水 | **F11 排行榜**、F12、F13 |
| `roster/{normalizedEmail}` | 班級名冊（`email`、`classId`、`seatNo`，**不存真實姓名**） | 教師讀寫；學生僅可 `get` 自己 Email 那一筆 | F10 自動歸班 |
| `roster_meta/classes` | 已匯入班級索引（供教師後台下拉選單快速切換） | 僅教師讀寫 | F10 教師後台 |
| `global_stats/{bookId}` | 每冊 1 份全站匿名答對率彙總（觀念 × 選擇／填空／是非），前端快取 24 小時 | 所有人可讀；登入者結算批次 `increment` | F10 作答即時答對率 |
| `class_stats/{classId}` | 每班 1 份全班答對率彙總（1 次讀取看全班跨 10 冊易錯排行） | 僅教師可讀；該班學生結算批次 `increment` | F10 教師後台 |
| `moderation_reports/{reportId}` | 不雅暱稱／異常刷分檢舉佇列（預留） | 登入者可送出；僅教師可處理 | F13 安全審核 |

---

## 四、Spark 免費額度防護機制
- **24 小時前端快取**：`global_stats/{bookId}` 載入後存於瀏覽器 `localStorage` 24 小時，學生刷題不會重複消耗讀取次數。
- **3 分鐘排行榜記憶體快取**：F11 排行榜查詢（全站限 Top 20、本班限 Top 50）於瀏覽器記憶體快取 3 分鐘，避免切換指標重複讀取。
- **結算批次寫入**：一場 10 題測驗僅於答完最後一題時以 `writeBatch`＋原子 `increment` 合併送出（每冊 1 次寫入＋班級 1 次寫入），不逐題打資料庫。
- **Debounce 進度同步**：勾星號、改熟悉度或寫筆記會合併等待約 2.8 秒後才寫入一次雲端。
- **社群內建瀏覽器偵測**：自動偵測 LINE／IG／FB／Threads WebView，提醒學生改用 Chrome／Safari 避免 Google OAuth 被封鎖。

---

## 五、F11 排行榜 Firestore 複合索引清單（8 組）

開啟 F11 班級／全站排行榜前，需於 Firebase Console → **Firestore Database → Indexes → Composite** 建立以下 8 組索引（集合名稱皆為 `leaderboard_profiles`，Query scope 選 **Collection**；亦可直接使用本專案根目錄的 [`firestore.indexes.json`](./firestore.indexes.json)，或在 App 以教師帳號切換榜單時點擊畫面自動出現的「一鍵前往 Firebase 建立此索引」連結）：

| 編號 | 對應榜單 | 欄位與排序（依序） |
| :-: | :--- | :--- |
| 1 | 全站・本週答對 | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`weekKey` (ASC)、`weeklyCorrect` (DESC) |
| 2 | 本班・本週答對 | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`classId` (ASC)、`weekKey` (ASC)、`weeklyCorrect` (DESC) |
| 3 | 全站・最高連斬 | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`maxCombo` (DESC) |
| 4 | 本班・最高連斬 | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`classId` (ASC)、`maxCombo` (DESC) |
| 5 | 全站・總斬獲數 | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`masteredCount` (DESC) |
| 6 | 本班・總斬獲數 | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`classId` (ASC)、`masteredCount` (DESC) |
| 7 | 全站・精準勝率（≥20 題） | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`qualifiedAccuracy` (DESC) |
| 8 | 本班・精準勝率（≥20 題） | `showOnLeaderboard` (ASC)、`isBannedFromLeaderboard` (ASC)、`classId` (ASC)、`qualifiedAccuracy` (DESC) |


---

## 7. F12 即時對戰系統開通（Firebase Realtime Database，Spark 免費方案 0 元）

1. 前往 Firebase Console → 專案 `math-reaper` → 左側選單 **Build → Realtime Database** → 點 **Create Database**。
2. 區域建議選 **Singapore (`asia-southeast1`)**（延遲最低），安全規則先選 **Start in locked mode**。
3. 建立完成後，複製頁面上方的資料庫網址（形如 `https://math-reaper-default-rtdb.asia-southeast1.firebasedatabase.app`）：
   - **本機開發**：加一行 `VITE_FIREBASE_DATABASE_URL=<該網址>` 到 `C:\Projects\math-reaper\.env.local`。
   - **GitHub Pages 正式站**：至 GitHub Repo → **Settings → Secrets and variables → Actions** → 新增 Secret：`VITE_FIREBASE_DATABASE_URL`。
4. **發佈 Realtime Database 安全規則**：
   - 於 Realtime Database → **Rules** 分頁，貼入專案根目錄 [`database.rules.json`](./database.rules.json) 的完整內容並點 **Publish**。
5. **更新 Firestore 安全規則（供教師後台一鍵切換防外流權限）**：
   - 於 Firestore Database → **Rules** 分頁，同步加入 [`firestore.rules`](./firestore.rules) 中新增的 `match /app_config/{docId}` 規則（保留老師白名單 Email），點 **Publish**。
