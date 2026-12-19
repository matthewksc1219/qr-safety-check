#!/usr/bin/env python3
"""一鍵流水線：測試 → 三語/密鑰掃描 → ZIP + SHA-256 + manifest + 合併報告。"""
import argparse, hashlib, json, re, subprocess, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSION = '1.0.3'
SECRET_PATTERNS = [
    r'-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
    r'\bsk-[A-Za-z0-9]{20,}\b', r'\bghp_[A-Za-z0-9]{20,}\b', r'\bgithub_pat_[A-Za-z0-9_]{20,}\b',
    r'\bAKIA[0-9A-Z]{16}\b', r"(?i)(api[_-]?key|secret|password)\s*[:=]\s*[\"'][A-Za-z0-9_\-]{16,}[\"']",
]
EXCLUDE_DIRS = {'dist', 'node_modules', '__pycache__', '.git'}
EXCLUDE_SUFFIX = {'.pyc'}

def run(cmd):
    print('+', ' '.join(cmd))
    r = subprocess.run(cmd, cwd=ROOT, text=True, capture_output=True)
    print(r.stdout)
    if r.returncode:
        print(r.stderr, file=sys.stderr)
        raise SystemExit(r.returncode)
    return r.stdout

def collect():
    files = []
    for p in sorted(ROOT.rglob('*')):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        if any(part in EXCLUDE_DIRS for part in rel.parts):
            continue
        if p.suffix in EXCLUDE_SUFFIX or p.name.endswith('.muse-github-snapshot-sync.json'):
            continue
        files.append(rel)
    return files

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--skip-browser', action='store_true', help='skip Playwright browser test')
    args = ap.parse_args()
    node_out = run(['node', 'tests/run-tests.js'])
    browser_out = ''
    if not args.skip_browser:
        browser_out = run([sys.executable, 'tests/browser_test.py'])
    files = collect()
    # secret / privacy scan (text files only)
    hits = []
    for rel in files:
        p = ROOT / rel
        try:
            text = p.read_text(encoding='utf-8')
        except (UnicodeDecodeError, ValueError):
            continue
        for pat in SECRET_PATTERNS:
            if re.search(pat, text):
                hits.append(f'{rel}: {pat}')
    if hits:
        print('SECRET SCAN FAILED:', hits, file=sys.stderr)
        raise SystemExit(1)
    print(f'✓ secret scan clean ({len(files)} files)')
    dist = ROOT / 'dist'
    dist.mkdir(exist_ok=True)
    zip_path = dist / f'HoldTheScan-v{VERSION}.zip'
    manifest_files = []
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel in files:
            data = (ROOT / rel).read_bytes()
            z.writestr(f'HoldTheScan-v{VERSION}/' + rel.as_posix(), data)
            manifest_files.append({'path': rel.as_posix(), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
    zip_sha = hashlib.sha256(zip_path.read_bytes()).hexdigest()
    (dist / (zip_path.name + '.sha256')).write_text(f'{zip_sha}  {zip_path.name}\n', encoding='utf-8')
    manifest = {'name': '掃前停一停 HoldTheScan', 'version': VERSION, 'zip': zip_path.name, 'zip_sha256': zip_sha,
                'zip_bytes': zip_path.stat().st_size, 'files': manifest_files}
    (dist / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    report = f"""# 掃前停一停 HoldTheScan v{VERSION} 合併報告

- Node 測試：{node_out.strip().splitlines()[-1] if node_out.strip() else 'n/a'}
- 瀏覽器測試：{browser_out.strip().splitlines()[-1] if browser_out.strip() else 'skipped'}
- 密鑰掃描：乾淨（{len(files)} 檔）
- ZIP：dist/{zip_path.name}（{zip_path.stat().st_size} bytes）
- ZIP SHA-256：{zip_sha}
- 未驗：真機相機（iPhone Safari / Android Chrome）、朗讀質素、PWA 安裝真機、正式商標查核。
- 狀態：公開試點版（GitHub 倉庫公開）；網站未部署；冇廣告版，任何人免費使用全部功能，未收款。
"""
    (dist / 'automate-report.md').write_text(report, encoding='utf-8')
    print(report)

if __name__ == '__main__':
    main()
