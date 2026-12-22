# Contact sheet: python3 tools/sheet.py out.jpg cols cellw file1.png file2.png ...
import sys
from PIL import Image
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = [Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims = [im.resize((cw, int(im.height * cw / im.width))) for im in ims]
rows = [ims[i:i+cols] for i in range(0, len(ims), cols)]
H = sum(max(i.height for i in r) for r in rows) + 8 * len(rows)
S = Image.new('RGB', (cols * cw + 8 * (cols - 1), H), 'white'); y = 0
for r in rows:
    for k, im in enumerate(r): S.paste(im, (k * (cw + 8), y))
    y += max(i.height for i in r) + 8
S.save(out, quality=82)
