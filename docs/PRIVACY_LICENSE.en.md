# Privacy, Licence and Third-Party Notices

## Privacy
- No account or analytics tracking (free edition has a local demo ad slot only; no real ads connected) or backend.
- Camera frames, photos, QR content and batch content are processed only on the user's device. Nothing is sent automatically, redirects are not followed, and target websites are not fetched.
- Copying, opening the official Scameter page, calling 18222 or opening a checked link happens only after the user taps. Copying for Scameter does not auto-fill or transmit the URL.
- Language, mode, text size and theme preferences use localStorage only. History is off by default; if enabled in Advanced mode it stays on-device and can be cleared. Sensitive content such as Wi-Fi passwords is masked by default.
- No AI Agent Key is included, so untrusted QR content is never sent to a third party.

## Licence
MIT License; see LICENSE in the repository root. The name “HoldTheScan” has had a quick web check only (not legal advice; see docs/BRAND_NAME_ICON.md). A quick search found no same-named QR-safety product, but a formal trademark check is still needed before commercial promotion. “QR Code” is a registered trademark of DENSO WAVE INCORPORATED.

## Third-party libraries (bundled locally, no CDN)
- jsQR 1.4.0 — Apache License 2.0; full text in js/vendor/jsQR-LICENSE.txt. Checked: no network calls.
- qrcode-generator 2.0.4 — MIT License, Copyright (c) 2009 Kazuhiko Arase; notice retained in vendor file headers. Checked: no network calls.
- BarcodeDetector is a built-in browser API with limited support, hence the jsQR fallback. jsQR is older but small, offline-capable and clearly licensed.

## Disclaimer
Risk verdicts are advisory only and do not guarantee that a site is safe or dangerous. For money, accounts or personal data, verify through known official channels or call 18222.

## Ads and paid architecture

Only a local demo slot exists today: no AdSense or ad/tracking scripts, no publisher ID, no advertising identifiers. Ads never appear near scanning, results, the main domain, warnings, safe-next-step actions or confirmation dialogs. The slot can be closed and remembered, and hides in large-text, high-contrast, reduced-motion and focus modes. Paid ad-free entitlement is stored on-device only and defaults to free; the demo switch has no payment connected. Real ads require a fresh privacy/policy review and Kenny’s approval; charging requires business registration and tax setup first.
