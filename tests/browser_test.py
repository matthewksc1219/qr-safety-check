#!/usr/bin/env python3
"""Playwright browser tests: interaction, screenshots, overflow, console, offline."""
import base64, functools, http.server, json, os, socketserver, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'docs' / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def free_port():
    import socket
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

def main():
    port = free_port()
    handler = functools.partial(Handler, directory=str(ROOT))
    server = socketserver.TCPServer(('127.0.0.1', port), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/index.html'
    results, errors, requests = [], [], []
    def check(name, cond):
        results.append((name, bool(cond)))
        print(('✓ ' if cond else '✗ ') + name)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
        for label, width, height in [('mobile',390,844),('tablet',834,1112),('desktop',1440,1000)]:
            page = browser.new_page(viewport={'width':width,'height':height})
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: requests.append(r.url))
            page.goto(url, wait_until='networkidle')
            check(f'{label} title', 'HoldTheScan' in page.title())
            overflow = page.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth + 1')
            check(f'{label} no horizontal overflow', not overflow)
            page.screenshot(path=str(SHOTS / f'{label}-general.png'), full_page=True)
            if label == 'mobile':
                page.click('#exampleBtn')
                page.wait_for_selector('#resultCard:not(.hidden)')
                check('suspicious example danger', 'example.xyz' in page.inner_text('#realDomain'))
                check('danger banner', page.locator('#levelBanner.level-danger').count() == 1)
                page.screenshot(path=str(SHOTS / 'mobile-result.png'), full_page=True)
                # language switch
                page.select_option('#langSelect', 'en')
                check('english switch', 'HoldTheScan' in page.inner_text('h1'))
                page.select_option('#langSelect', 'zh-Hans')
                check('simplified switch', '扫前停一停 HoldTheScan' in page.inner_text('h1'))
                page.select_option('#langSelect', 'zh-Hant')
                # advanced + batch
                page.click('#modeAdvanced')
                page.fill('#batchInput', 'https://www.gov.hk/\nhttps://bit.ly/x\njavascript:alert(1)')
                page.click('#batchRunBtn')
                check('batch 3 results', page.locator('.batch-item').count() == 3)
                # generate QR + download PNG
                page.select_option('#payloadType', 'url')
                page.fill('#field_url', 'https://www.gov.hk/tc/')
                page.click('#generateBtn')
                page.wait_for_selector('#qrOutput:not(.hidden)')
                check('QR generated svg', page.locator('#qrPreview svg').count() == 1)
                with page.expect_download() as dl:
                    page.click('#downloadPngBtn')
                download = dl.value
                tmp = Path('/tmp/qr-safety-generated.png')
                download.save_as(str(tmp))
                check('PNG download exists', tmp.exists() and tmp.stat().st_size > 1000)
                # upload generated PNG back for decode roundtrip in browser
                page.set_input_files('#imageInput', str(tmp))
                page.wait_for_selector("#realDomain:text-is('gov.hk')", timeout=10000)
                check('image decode roundtrip gov.hk', True)
                # ad slot boundaries
                check('ad slot visible in free general', page.locator('#adSlot').is_visible())
                check('ad not inside result/camera', page.locator('#resultCard #adSlot').count() == 0 and page.locator('#cameraBox #adSlot').count() == 0)
                page.click('#adCloseBtn')
                check('ad close hides', not page.locator('#adSlot').is_visible())
                page.reload(wait_until='networkidle')
                check('ad close remembered', not page.locator('#adSlot').is_visible())
                page.evaluate("localStorage.removeItem('qrSafetyPrefs.v1')")
                page.reload(wait_until='networkidle')
                check('ad back after prefs reset', page.locator('#adSlot').is_visible())
                page.locator('details.settings summary').click()
                page.select_option('#entitlementSelect', 'paid-demo')
                check('paid-demo hides ad', not page.locator('#adSlot').is_visible())
                page.select_option('#entitlementSelect', 'free')
                page.check('#focusToggle')
                check('focus mode hides ad', not page.locator('#adSlot').is_visible())
                page.uncheck('#focusToggle')
                # settings: xlarge + contrast, overflow again
                page.select_option('#fontSelect', 'xlarge')
                page.select_option('#themeSelect', 'contrast')
                overflow2 = page.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth + 1')
                check('xlarge contrast no overflow', not overflow2)
                page.screenshot(path=str(SHOTS / 'mobile-advanced-contrast.png'), full_page=True)
                # service worker / offline
                import time
                sw_ready = False
                for _ in range(50):
                    if page.context.service_workers:
                        sw_ready = True; break
                    time.sleep(0.2)
                check('service worker ready', sw_ready)
                ctx = page.context
                ctx.set_offline(True)
                page.reload(wait_until='domcontentloaded')
                check('offline reload renders', '掃前停一停' in page.inner_text('h1'))
                ctx.set_offline(False)
            page.close()
        browser.close()
    server.shutdown()
    check('no console/page errors', not errors)
    external = [u for u in requests if not u.startswith('http://127.0.0.1') and not u.startswith('data:') and not u.startswith('blob:')]
    check('no external/ad requests', not external)
    if external: print('EXTERNAL:', external)
    if errors: print('ERRORS:', errors)
    passed = sum(1 for _, ok in results if ok)
    print(f'\n{passed}/{len(results)} browser checks passed')
    (ROOT / 'docs' / 'browser-test-results.json').write_text(json.dumps({'passed':passed,'total':len(results),'checks':results,'errors':errors}, ensure_ascii=False, indent=2), encoding='utf-8')
    raise SystemExit(0 if passed == len(results) else 1)

if __name__ == '__main__':
    main()
