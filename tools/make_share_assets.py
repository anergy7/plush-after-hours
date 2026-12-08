"""Build PWA icons and the social link-preview image from the packaged plush art.

Usage: python3 tools/make_share_assets.py
Requires Pillow. Uses a system CJK font when available (macOS Hiragino / STHeiti).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ART = DIST / 'art'
(DIST / 'icons').mkdir(exist_ok=True)

FONTS = ['/System/Library/Fonts/Hiragino Sans GB.ttc', '/System/Library/Fonts/STHeiti Medium.ttc',
         '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/System/Library/Fonts/Supplemental/Arial Unicode.ttf']


def font(size):
    for f in FONTS:
        if Path(f).exists():
            try:
                return ImageFont.truetype(f, size)
            except OSError:
                pass
    return ImageFont.load_default()


def gradient(w, h, top, bottom):
    img = Image.new('RGB', (w, h), top)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def glow(img, cx, cy, r, color, alpha=120):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (alpha,))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(r * 0.45)))


def plush(i, size):
    p = Image.open(ART / f'{i}.webp').convert('RGBA')
    p.thumbnail((size, size), Image.LANCZOS)
    return p


def shadowed(base, p, x, y):
    sh = Image.new('RGBA', p.size, (0, 0, 0, 0))
    sh.putalpha(p.getchannel('A').point(lambda a: int(a * 0.45)))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)), (x + 6, y + 14))
    base.alpha_composite(p, (x, y))


def icon(size):
    img = gradient(size, size, (32, 26, 18), (10, 9, 8)).convert('RGBA')
    glow(img, size // 2, int(size * 0.46), int(size * 0.42), (217, 183, 122), 110)
    p = plush(0, int(size * 0.86))
    img.alpha_composite(p, ((size - p.width) // 2, int(size * 0.10)))
    return img


for s, name in [(192, 'icon-192.png'), (512, 'icon-512.png'), (180, 'apple-touch-icon.png')]:
    icon(s).convert('RGB').save(DIST / 'icons' / name, optimize=True)
# Maskable icon keeps content inside the safe 80% circle.
m = gradient(512, 512, (32, 26, 18), (10, 9, 8)).convert('RGBA')
glow(m, 256, 240, 190, (217, 183, 122), 110)
p = plush(0, 340)
m.alpha_composite(p, ((512 - p.width) // 2, 96))
m.convert('RGB').save(DIST / 'icons' / 'maskable-512.png', optimize=True)

# 1200x630 link preview: title on the left, a pile of residents on the right.
W, H = 1200, 630
og = gradient(W, H, (28, 23, 17), (10, 9, 8)).convert('RGBA')
glow(og, 860, 330, 300, (217, 183, 122), 90)
glow(og, 1000, 160, 160, (211, 182, 250), 70)
d = ImageDraw.Draw(og)
for k in range(70):
    x, y = (k * 197) % W, (k * 113) % H
    r = 1 + (k % 3)
    d.ellipse([x, y, x + r, y + r], fill=(255, 240, 210, 120))
pile = [(38, 640, 300, 280), (41, 890, 265, 275), (58, 770, 150, 235), (0, 560, 365, 230), (56, 1015, 375, 225), (34, 835, 400, 240)]
for i, x, y, s in sorted(pile, key=lambda v: v[2]):
    p = plush(i, s)
    shadowed(og, p, x - p.width // 2 + 40, y - 60)
d.rounded_rectangle([60, 70, 300, 116], 23, fill=(217, 183, 122))
d.text((180, 93), '残局摇人 · 一起补一爪', font=font(24), fill=(37, 24, 45), anchor='mm')
d.text((60, 150), '一起抓娃娃', font=font(96), fill=(255, 243, 238))
d.text((62, 272), '3D 抓娃娃 · 64 只原创与主题毛绒', font=font(38), fill=(230, 214, 240))
d.text((62, 330), '我推到洞口了，差你最后一爪！', font=font(32), fill=(200, 186, 214))
d.text((62, 520), 'CLAW TOGETHER · RELAY ARCADE', font=font(26), fill=(247, 189, 174))
og.convert('RGB').save(DIST / 'og-image.png', optimize=True)
print('wrote icons/ and og-image.png')
