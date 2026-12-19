# 扫前停一停 HoldTheScan

扫描后先停一停：特大显示真正主域名、完整内容和风险原因，绝不自动打开链接。纯前端 PWA，本机处理，无账号、无广告、无追踪、无后端；任何人都可以免费使用全部功能。

## 功能
- 相机扫 QR（BarcodeDetector 优先，本机 jsQR 后备，照顾 iPhone Safari）、选择照片／截图解码、粘贴网址／内容检查
- 风险规则：短网址、仿冒子域名、@ 混淆、IP、punycode、HTTP、异常端口、危险 scheme、参数藏跳转、下载文件、迫切字眼等；永不保证安全
- 复制网址去香港防骗视伏器官方核查、致电 18222；高风险二次确认，危险 scheme 不提供打开
- QR 生成：网址／文字／Wi-Fi／电话／短信／电邮／联系人，PNG／SVG 下载、打印 QR 卡
- 一般模式大字大按钮；进阶模式 URL 拆解、批量检查导出、本机历史、生成选项
- 繁体（香港，默认）／简体／英文即时切换；字体三档、深色、高对比、减少动画、朗读、键盘与屏幕阅读器支援
- 不加入 AI Agent Key：不可信 QR 内容不应送去第三方，核心功能本机完整可用

## 本机运行
相机需要 HTTPS 或 localhost：
```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```
首次打开需要网络载入，之后 PWA 可离线使用。

## 测试与打包
```bash
node tests/run-tests.js
python3 tests/browser_test.py
python3 scripts/automate.py
```

## 无广告版

无广告版、免费、任何人都可以用。

本程式是无广告版：没有广告位、不载入任何广告或追踪脚本、没有付费墙；一般模式和进阶模式全部功能，任何人都可以免费使用。

状态：v1.0.3 公开试点版，GitHub 仓库已公开；网站未部署、未收款。名称快速查核见 docs/BRAND_NAME_ICON.md（非法律意见）。

## 授权

MIT License 开源，免费、任何人都可以用。见 [LICENSE](LICENSE)。
