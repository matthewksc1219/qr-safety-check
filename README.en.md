# HoldTheScan

Pause after scanning: see the real main domain, full content and risk reasons in large text. Links never open automatically. A pure front-end PWA that works on-device — no account, tracking or backend (free edition has a local demo ad slot only).

## Features
- Camera QR scanning (BarcodeDetector first, local jsQR fallback for iPhone Safari), photo/screenshot decoding, paste-to-check
- Risk rules: short links, imitation subdomains, @ confusion, IP hosts, punycode, HTTP, odd ports, dangerous schemes, nested redirects, downloads, urgency wording. Safety is never guaranteed.
- Copy the URL for Hong Kong Scameter official checking, call 18222; high risk needs confirmation, dangerous schemes cannot be opened
- QR creation: website / text / Wi-Fi / phone / SMS / email / contact, PNG/SVG download, printable QR card
- General mode with large text and buttons; Advanced mode with URL breakdown, batch check/export, on-device history and generation options
- Traditional Chinese (Hong Kong, default) / Simplified Chinese / English; three text sizes, dark and high-contrast themes, reduced motion, read-aloud, keyboard and screen-reader support
- No AI Agent Key: untrusted QR content should not be sent to third parties; all core features work locally

## Run locally
Camera access needs HTTPS or localhost:
```bash
python3 -m http.server 8000
# open http://localhost:8000
```
First load needs a network connection; afterwards the PWA works offline.

## Test and package
```bash
node tests/run-tests.js
python3 tests/browser_test.py
python3 scripts/automate.py
```

Status: v1.0.2 public pilot build; the GitHub repository is public, but no website is deployed, no real ads are connected and no payment is taken. See docs/BRAND_NAME_ICON.md for the quick name check (not legal advice).

## Ads and paid edition (architecture)

The free edition reserves a fixed-height “Advertisement (demo slot)” after the help area only — never near scanning, results, the main domain, warnings or confirmation dialogs. It can be closed and remembered, and hides automatically in large-text, high-contrast, reduced-motion and focus/low-stimulation modes. No AdSense, publisher ID or tracking scripts are connected. The paid ad-free switch is a local demo entitlement only, with no payment connected; real ads and charging require Kenny’s application, approval and business/tax setup first.
