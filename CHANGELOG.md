# Changelog

## 1.0.3 — 2026-12-19
- Kenny 定案改為**冇廣告版**、任何人都可以用：移除廣告示範位 UI／CSS／三語字串、付費去廣告 entitlement 切換同相關偏好；進階模式同全部功能免費開放、冇付費牆。專注／低刺激模式保留，改為停動畫同卡片陰影。README／私隱／手冊三語同產品文件同步改冇廣告版聲明；測試改為斷言冇廣告位／AdSense／去廣告開關。

## 1.0.2 — 2026-12-19
- Kenny 決定中文名「掃前停一停」保留、英文名改定 **HoldTheScan**（原 QR Shield 已有同類產品、撞名風險高）：介面三語、title/meta、manifest、列印卡、README／手冊／私隱／品牌文件、圖示標題、打包 ZIP 名全面更新；Service Worker 快取版本更新。
- 6 個英文候選快速撞名查核（HoldTheScan／PausePoint／ScanPause／BeforeYouTap／PauseBeforeTap／LookBeforeYouScan）記錄於 docs/BRAND_NAME_ICON.md（非法律意見）；未註冊域名／社交帳號，正式推廣前須正式商標查核。
- 平台定案：只上 GitHub、唔放 Cloudflare、唔部署住本地試用。

## 1.0.1 — 2026-12-19
- Kenny 正式定名「掃前停一停 QR Shield」（簡體：扫前停一停 QR Shield；英文：QR Shield），全面取代 QR安心掃／QR Safety Check 工作名：介面三語、title/meta、manifest、列印卡、README／手冊／私隱／品牌文件、打包報告。
- 快速撞名查核：中文短語未見同名產品；英文「QR Shield」已有同類產品及域名使用，風險已記錄於 docs/BRAND_NAME_ICON.md（非法律意見），未註冊域名／社交帳號。
- Footer 改為誠實狀態：公開試點版（GitHub 倉庫公開、網站未部署）；Service Worker 快取版本更新。

## 1.0.0 — 2026-12-19
- 首個完整 WebApp 版：相機掃描、相片解碼、貼上檢查、QR 生成（PNG/SVG/列印）。
- 本機風險規則 v1.0.0：短網址、仿冒子域名、@ 混淆、IP、punycode、HTTP、異常端口、危險 scheme、參數藏轉址、下載檔、迫切字眼、深子域名、長網址/編碼。
- 一般／進階雙模式；繁簡英三語 194 字串；字體三檔、深色/高對比、減少動畫、朗讀、無障礙。
- PWA 離線、批量檢查匯出、本機歷史（預設關閉）、產品比較/平台建議/三語文件。
- 不加入 AI Agent Key（已評估不合適）；未公開部署。

- 廣告變現架構：免費版非關鍵位置固定高度示範位（可關閉記住、大字／高對比／專注自動隱藏、永不接近掃描／結果／警告），付費去廣告本機 entitlement 示範切換；未接 AdSense／付款／追蹤。
