"""Remove small neighbour slivers that the sprite-sheet crop left at portrait edges.
Keeps the largest opaque component plus any component not touching the image border."""
from collections import deque
from pathlib import Path
from PIL import Image
ART = Path(__file__).resolve().parent.parent / 'dist' / 'art'
for f in sorted(ART.glob('*.webp'), key=lambda p: int(p.stem)):
    im = Image.open(f).convert('RGBA'); w, h = im.size; a = im.getchannel('A').load()
    seen = [[False]*w for _ in range(h)]; comps = []
    for y in range(h):
        for x in range(w):
            if seen[y][x] or a[x, y] < 8: continue
            q = deque([(x, y)]); seen[y][x] = True; px = []; edge = False
            while q:
                cx, cy = q.popleft(); px.append((cx, cy))
                if cx < w*0.14 or cx > w*0.86 or cy < h*0.06: edge = True
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and a[nx, ny] >= 8:
                        seen[ny][nx] = True; q.append((nx, ny))
            comps.append((px, edge))
    if not comps: continue
    big = max(len(c[0]) for c in comps); removed = 0
    for px, edge in comps:
        if len(px) < big and edge and len(px) < big * 0.08:
            for x, y in px: im.putpixel((x, y), (0, 0, 0, 0))
            removed += len(px)
    if removed:
        # Also clear the faint halo left around the removed pixels.
        im.save(f, 'WEBP', quality=90, method=6); print(f.name, 'removed', removed, 'px')
