# 送棒 Compliments（雲端版）

線上網址：https://elainechi-art.github.io/songbang/

把《Facebook 程式開發經典》（2009）全書範例「送棒 Compliments」做成 2026 年風格的網頁 App。這是純靜態網站，放在 GitHub Pages：沒有後端伺服器，不需要 Mac 開著，iPhone 可以「加入主畫面」當 App 用，也能離線使用。

> 這不是真的 Facebook，也連不到真的 Facebook。書中的 2009 Facebook 平台是用 JavaScript 在瀏覽器裡模擬的，所有資料只存在你這支手機或這台電腦的瀏覽器（localStorage），不會上傳到任何地方。登入只是選一個虛構的示範帳號，不需要也不收任何密碼。

## 功能

- 登入：選示範帳號 → 授權同意畫面（基本資料、朋友、發佈到塗鴉牆、email）→ 完成。同一台裝置可以登出、換帳號，看別人收到的通知和邀請。
- 首頁動態牆：朋友之間的棒卡片，可以按讚、留言，往下捲會自動載入更多。
- 送棒：選朋友（可搜尋）、6 個類別（好朋友、充滿活力、讓人放鬆、好廚藝、有魔力、有衝勁）、寫理由、預覽、送出動畫，並逐步顯示每一步呼叫的 API。
- 通知中心：未讀數字，點了標為已讀。
- 朋友與邀請：搜尋朋友、哪些朋友已在用送棒、邀請還沒用的朋友；被邀請者登入後可以接受。
- 分享：iPhone 上用系統分享選單（HTTPS 才有），也可以複製連結、分享到塗鴉牆。分享連結會帶上卡片內容，別人的手機打開也看得到公開卡片頁。
- 即時頁：全站最新的棒、留言與即時訊息。
- 排行榜：本週收到最多棒的人（FQL multiquery）。
- Insights：只有開發人員帳號（John Mercer、Casey Park）看得到，包含每日活躍、送出量、類別分佈、通知文案 A/B 卡方檢定、k 因素、安裝來源，並標出示範資料。
- 2009 平台檢視：在 App 裡直接看模擬平台上的塗鴉牆、送棒方塊、通知、email。
- 關於：每個功能對應書中哪一章、哪個 API；可以「重設示範資料」。
- 深色模式、手機底部分頁列、桌機側邊欄、iOS 主畫面全螢幕與瀏海安全區域。

## 和本機版（~/Projects/facebook-book/apps/app）的差別

| | 本機版 | 雲端版 |
|---|---|---|
| 後端 | PHP 產品伺服器 + 2009 模擬平台（8960） | 瀏覽器裡的 JavaScript 模擬（assets/platform.js、assets/server.js） |
| 資料 | SQLite，所有裝置共用 | 每台裝置各自一份，存在瀏覽器 |
| 開啟方式 | Mac 要開著，iPhone 要同一個 Wi-Fi | 任何地方都能開，可離線 |
| 2009 平台網站 | 電腦上可以開平台頁面 | 改成 App 內的「2009 平台」檢視 |
| 分享 | 只能複製連結 | HTTPS，iPhone 有系統分享選單 |
| 開發人員名字 | 書作者名 | 虛構人物 John Mercer、Casey Park |

本機 PHP 版仍是學習地圖（逐章對照書中程式）；雲端版是「拿來用」的版本。

## 檔案

- index.html、manifest.webmanifest、sw.js（離線快取）、robots.txt（不讓搜尋引擎收錄）
- assets/platform.js：瀏覽器內的 2009 平台（同名 REST 方法、每日上限、FQL）
- assets/server.js：產品層（對應本機版的 actions.php）
- assets/store.js：localStorage 儲存與重設
- assets/seed.json：示範資料（虛構帳號，約 30 天、130 個棒）
- assets/app.js、app.css：由 tools/build_app.py 從本機版產生
- tools/export_seed.py：從本機版資料庫匯出示範資料
- tests/e2e.py：端到端測試

## 測試

```
~/Projects/cv-book/.venv/bin/python tests/e2e.py                        # 測線上網址
~/Projects/cv-book/.venv/bin/python tests/e2e.py http://127.0.0.1:8977/ # 測本機預覽（python3 -m http.server 8977）
```

涵蓋 iPhone 13（Chromium）、iPhone 13（WebKit）、桌機三種組合，console 錯誤與 HTTP 4xx/5xx 都算失敗。截圖在 tests/_shots/（不上傳）。

最近一次結果（2026-12-13，線上網址）：**171/171 通過**，涵蓋登入同意、送棒全流程（並檢查瀏覽器內平台的塗鴉牆／通知／email／送棒方塊）、讚、留言、分享、通知已讀、邀請與接受、切換帳號、即時、排行榜、Insights 權限、2009 平台檢視、離線重開、別台裝置開分享連結、重設示範資料。
