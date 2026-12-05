"""Regenerate assets/social-preview.png (1200x630) from the site styles.

Run npm run build, then start the local server with npm start.
With Microsoft Edge or Chrome installed, run from the project root:
    python scripts/social-preview.py
Build again to copy the new image to dist. The front notebook page shows a Fieldbook original,
so the card never implies endorsement by a listed maintainer.
"""
import os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')
BROWSERS = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    shutil.which('chromium') or '',
    shutil.which('google-chrome') or '',
]
browser = next((b for b in BROWSERS if b and os.path.exists(b)), None)
if not browser: sys.exit('No Edge or Chrome found.')

home = open(os.path.join(DIST, 'index.html'), encoding='utf-8').read()
mark = re.search(r'<svg class="brand-mark".*?</svg>', home, re.S).group(0)
cover = re.search(r'<div class="book-cover".*?</div>', home, re.S).group(0)
stamp = re.search(r'<svg class="stamp-mark".*?</svg>', home, re.S).group(0)
page = f'''<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><link rel="stylesheet" href="/redesign.css"><style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden;background:var(--paper)}}
.og{{position:relative;box-sizing:border-box;width:1200px;height:630px;padding:48px 66px 84px;display:grid;grid-template-columns:1fr 435px;gap:44px;align-items:center}}
.og .brand{{font-size:28px;gap:10px}} .og .brand-mark{{width:28px;height:28px}}
.og .display{{margin-top:42px;font-size:76px;max-width:650px}} .og .hl::before{{animation:none}}
.og .lede{{margin-top:22px;font-size:22px}}
.og .book{{padding-right:48px;transform:rotate(-3deg)}}
.og .book-tabs{{right:10px}} .og .book-tab{{width:50px}}
.og .book .sheet{{min-height:340px;display:grid;align-content:center;gap:26px;padding-left:67px;background-image:repeating-linear-gradient(transparent 0 36px,var(--rule) 36px 37px)}}
.og .book .sheet::before{{left:52px}}
.og .stamp-mark{{top:18px;right:17px}}
.og .sheet h2{{font-size:40px}} .og .sheet p{{font-size:17px;color:var(--graphite)}}
.og .rule{{position:absolute;left:66px;right:66px;bottom:35px;padding-top:12px;border-top:1px solid var(--rule);font-size:17px;color:var(--pencil)}}
</style></head><body><div class="og"><div><span class="brand">{mark}<span>Fieldbook</span></span><h1 class="display">Reviewed skills for<br><mark class="hl">coding agents</mark>.</h1><p class="lede">Find a skill or start with an engineering checklist.</p></div>
<div class="book">{cover}<div class="book-tabs" aria-hidden="true"><span class="book-tab" data-st="plan"></span><span class="book-tab" data-st="build"></span><span class="book-tab" data-st="review"></span><span class="book-tab" data-st="security"></span><span class="book-tab" data-st="ship"></span></div><div class="sheet">{stamp}<h2 class="hand">Secure Launch</h2><p>Fieldbook original</p></div></div>
<div class="rule">fieldbook.tech</div></div></body></html>'''
tmp = os.path.join(DIST, '_og.html')
open(tmp, 'w', encoding='utf-8').write(page)
try:
    out = os.path.join(ROOT, 'assets', 'social-preview.png')
    with tempfile.TemporaryDirectory(prefix='fieldbook-chrome-') as profile:
        subprocess.run([browser, f'--user-data-dir={profile}', '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-prefers-reduced-motion', '--window-size=1200,630', '--virtual-time-budget=3000', f'--screenshot={out}', 'http://127.0.0.1:4173/_og.html'], check=True, capture_output=True)
    print(f'Wrote {out}.')
finally:
    os.remove(tmp)
