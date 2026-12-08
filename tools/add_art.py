"""Add portrait art for residents beyond the original sprite sheet.

Usage: python3 tools/add_art.py <id>=<image> [<id>=<image> ...]
Images may be transparent PNGs (e.g. renders from tools/portraits.html) or
photos on a flat chroma-green background, which is keyed out. Each becomes
dist/art/<id>.webp (244x244) and gets a 48x48 volume mask in dist/shapes.js.
"""
import base64, json, re, sys
from collections import deque
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'dist'


def key_green(im):
    rgba = im.convert('RGBA')
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = px[x, y]
            spill = g - max(r, b)
            if spill > 40:
                a = round(255 * max(0, min(1, (145 - spill) / 103)))
            if g >= 128 and spill > 30:
                g = min(g, max(r, b) + 30)
            px[x, y] = (r, g, b, min(a, px[x, y][3]))
    return rgba


def prepare(path):
    im = Image.open(path)
    has_alpha = im.mode in ('RGBA', 'LA') and im.getchannel('A').getextrema()[0] < 250
    rgba = im.convert('RGBA') if has_alpha else key_green(im)
    # Drop faint halo pixels before cropping.
    a = rgba.getchannel('A').point(lambda v: 0 if v < 10 else v)
    rgba.putalpha(a)
    box = rgba.getbbox()
    assert box, f'{path}: empty image'
    rgba = rgba.crop(box)
    rgba.thumbnail((224, 222), Image.Resampling.LANCZOS)
    square = Image.new('RGBA', (244, 244))
    square.alpha_composite(rgba, ((244 - rgba.width) // 2, (244 - rgba.height) // 2))
    return square


def mask(square):
    alpha = square.getchannel('A').resize((48, 48), Image.Resampling.LANCZOS)
    d = [999 if v >= 143 else 0 for v in alpha.getdata()]
    q = deque(i for i, v in enumerate(d) if not v)
    while q:
        j = q.popleft(); x, y = j % 48, j // 48
        for kx, ky in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            if 0 <= x + kx < 48 and 0 <= y + ky < 48:
                k = j + kx + 48 * ky
                if d[k] > d[j] + 1:
                    d[k] = d[j] + 1; q.append(k)
    return base64.b64encode(bytes(min(v, 255) for v in d)).decode()


shapes = root / 'shapes.js'
masks = json.loads(re.search(r'masks=(\[.*\]);', shapes.read_text()).group(1))
for arg in sys.argv[1:]:
    i, path = arg.split('=', 1)
    i = int(i)
    sq = prepare(path)
    sq.save(root / 'art' / f'{i}.webp', quality=90, method=6)
    while len(masks) <= i:
        masks.append('')
    masks[i] = mask(sq)
    print('art', i, '<-', path)
shapes.write_text('export const masks=' + json.dumps(masks, separators=(',', ':')) + ';\n')
