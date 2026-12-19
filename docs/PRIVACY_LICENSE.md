# 私隱、授權與第三方聲明

## 私隱
- 無帳號、無分析追蹤（免費版只有本機廣告示範位，未接真廣告）、無後端。
- 相機畫面、相片、QR 內容、批量內容只喺用戶裝置本機處理；唔自動外傳、唔跟隨轉址、唔抓取目標網站。
- 只有用戶主動按掣，先會複製內容、開啟官方防騙視伏器頁面、致電 18222 或開啟已檢查連結；複製去防騙視伏器唔會自動填入或傳送網址。
- 語言、模式、字體、主題等偏好只存 localStorage。檢查歷史預設不保存；進階模式主動開啟後只存本機，可一按清除。Wi-Fi 密碼等敏感內容喺結果同歷史預設遮蔽。
- 不加入 AI Agent Key，避免不可信 QR 內容送去第三方。

## 本程式授權
MIT License，見根目錄 LICENSE。產品名「掃前停一停 HoldTheScan」已做快速網上查核（非法律意見，見 docs/BRAND_NAME_ICON.md）；英文名 HoldTheScan 快速搜尋未見同名同類產品，正式商業推廣前仍須再做正式商標查核。「QR Code」為 DENSO WAVE INCORPORATED 註冊商標。

## 第三方庫（本機打包，不靠 CDN）
- jsQR 1.4.0（解碼後備）— Apache License 2.0，授權全文見 js/vendor/jsQR-LICENSE.txt。來源：npm jsqr@1.4.0，integrity sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A==。已檢查打包檔無 fetch/XMLHttpRequest/WebSocket 網絡呼叫。
- qrcode-generator 2.0.4（生成）— MIT License，Copyright (c) 2009 Kazuhiko Arase，授權聲明保留喺 js/vendor/qrcode.js 及 qrcode_UTF8.js 檔頭。來源：npm qrcode-generator@2.0.4，integrity sha512-mZSiP6RnbHl4xL2Ap5HfkjLnmxfKcPWpWe/c+5XxCuetEenqmNFf1FH/ftXPCtFG5/TDobjsjz6sSNL0Sr8Z9g==。已檢查無網絡呼叫。
- 原生 BarcodeDetector 為瀏覽器內置 API，支援有限，所以必須有 jsQR 後備；jsQR 維護較舊但體積細、可離線、授權清晰，屬合理取捨。未來可評估 ZXing WASM，但檔案較大且二進制上載/離線快取成本較高。

## 免責
風險結論只係輔助提示，唔保證網站安全或危險。涉及金錢、帳戶或個人資料時，請用已知官方渠道核實，或致電 18222。

## 廣告與付費架構

現階段只有本機示範位：不載入 AdSense 或任何廣告／追蹤腳本、不填發布商編號、不收集廣告識別碼。廣告絕不放在掃描、結果、主域名、警告、安全下一步或二次確認附近；可關閉並記住，大字／高對比／減少動畫／專注低刺激自動隱藏。付費去廣告 entitlement 只存裝置 localStorage，預設免費；示範切換未接付款。日後接真廣告前須重新評估私隱、Cookie／同意、廣告內容審核與平台政策，並經 Kenny 逐次批准；正式收款前處理商業登記／稅務。
