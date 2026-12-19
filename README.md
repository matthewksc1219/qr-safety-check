# 掃前停一停 HoldTheScan

掃描後先停一停：特大顯示真正主域名、完整內容同風險原因，絕不自動開啟連結。純前端 PWA，本機處理，無帳號、無追蹤（免費版只有本機廣告示範位）、無後端。

## 功能
- 相機掃 QR（BarcodeDetector 優先，本機 jsQR 後備，照顧 iPhone Safari）、揀相片／截圖解碼、貼上網址／內容檢查
- 風險規則：短網址、仿冒子域名、@ 混淆、IP、punycode、HTTP、異常端口、危險 scheme、參數藏轉址、下載檔、迫切字眼等；永不保證安全
- 複製網址去香港防騙視伏器官方核查、致電 18222；高風險二次確認，危險 scheme 不提供開啟
- QR 生成：網址／文字／Wi-Fi／電話／SMS／電郵／聯絡人，PNG／SVG 下載、列印 QR 卡
- 一般模式大字大掣；進階模式 URL 拆解、批量檢查匯出、本機歷史、生成選項
- 繁體（香港，預設）／簡體／英文即時切換；字體三檔、深色、高對比、減少動畫、朗讀、鍵盤與螢幕閱讀器支援
- 不加入 AI Agent Key：不可信 QR 內容不應送去第三方，核心功能本機完整可用

## 本機運行
相機需要 HTTPS 或 localhost：
```bash
python3 -m http.server 8000
# 開 http://localhost:8000
```
首次開啟需要網絡載入，之後 PWA 可離線使用。

## 測試與打包
```bash
node tests/run-tests.js
python3 tests/browser_test.py
python3 scripts/automate.py
```

## 私隱
相機、相片、QR 內容只喺裝置本機處理，不自動外傳、不跟隨轉址。歷史預設不保存；偏好只存 localStorage。詳見 docs/PRIVACY_LICENSE.md。

## 文件
- 用戶手冊：docs/USER_MANUAL.md
- 產品比較：docs/PRODUCT_COMPARISON.md
- 平台建議：docs/PLATFORM_RECOMMENDATION.md
- 研究計劃：docs/RESEARCH_AND_BUILD_PLAN.md

狀態：v1.0.2 公開試點版，GitHub 倉庫已公開；網站未部署、未接真廣告、未收款。名稱快速查核見 docs/BRAND_NAME_ICON.md（非法律意見）。

## 廣告與付費版（架構）

免費版預留固定高度「廣告（示範位）」，只放在說明區之後，絕不接近掃描、結果、主域名、警告或二次確認；可關閉並記住，大字／高對比／減少動畫／專注低刺激模式自動隱藏。現階段未接 AdSense、無發布商編號、無追蹤腳本。付費去廣告為本機示範切換（entitlement 只存裝置），未接付款、不代表已購買；真廣告與收款須 Kenny 申請審核、逐次批准，並先處理商業登記／稅務。

狀態：v1.0.2 公開試點版，GitHub 倉庫已公開；網站未部署、未接真廣告、未收款。名稱快速查核見 docs/BRAND_NAME_ICON.md（非法律意見）。
