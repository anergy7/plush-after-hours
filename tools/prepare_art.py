"""Convert the original AI sprite sheet into transparent WebP and volume masks."""
from PIL import Image
from collections import deque
import sys,json,base64
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'dist'
out=root/'art';out.mkdir(exist_ok=True)
sheet=Image.open(sys.argv[1]).convert('RGB')
# Manually inspected seams in the art sheet keep ears/wings inside cells.
xs=[0,209,420,625,832,1047,1254];ys=[0,255,509,775,1005,1254]
masks=[]
for row in range(5):
 for col in range(6):
  crop=sheet.crop((xs[col],ys[row],xs[col+1],ys[row+1]))
  rgba=Image.new('RGBA',crop.size)
  for y in range(crop.height):
   for x in range(crop.width):
    r,g,b=crop.getpixel((x,y));spill=g-max(r,b)
    a=255 if spill<42 else round(255*max(0,min(1,(145-spill)/103)))
    if g>=128 and spill>40:g=min(g,max(r,b)+40)
    rgba.putpixel((x,y),(r,g,b,a))
  box=rgba.getbbox(); assert box
  rgba=rgba.crop(box)
  rgba.thumbnail((224,222),Image.Resampling.LANCZOS)
  square=Image.new('RGBA',(244,244))
  square.alpha_composite(rgba,((244-rgba.width)//2,(244-rgba.height)//2))
  i=row*6+col
  square.save(out/f'{i}.webp',quality=88,method=6)
  alpha=square.getchannel('A').resize((48,48),Image.Resampling.LANCZOS)
  pts=list(alpha.getdata())
  # Eight-neighbor distance field. Each sampled point inflates more toward center.
  d=[999 if v>=143 else 0 for v in pts];q=deque(i for i,v in enumerate(d) if not v)
  while q:
   j=q.popleft();x,y=j%48,j//48
   for kx,ky in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
    if 0<=x+kx<48 and 0<=y+ky<48:
     k=j+kx+48*ky
     if d[k]>d[j]+1:d[k]=d[j]+1;q.append(k)
  masks.append(base64.b64encode(bytes(d)).decode())
(root/'shapes.js').write_text('export const masks='+json.dumps(masks,separators=(',',':'))+';\n')
