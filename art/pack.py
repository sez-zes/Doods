"""Crop the rendered parts, save them for the app and list where each one belongs. Parts that are not in the folder stay as they were."""
import glob, os, re, sys, json
from PIL import Image
src, web = sys.argv[1:3]; boxes = {}
os.makedirs(f'{web}/parts', exist_ok=True)
if os.path.exists(f'{web}/part-boxes.js'): boxes = {n: json.loads(b) for n, b in re.findall(r"'([\w-]+)': (\[.*?\])", open(f'{web}/part-boxes.js').read())}
for f in sorted(glob.glob(f'{src}/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); k = 800/im.width
    if im.width != 800: im = im.resize((800, 800))
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 4 else v)); x0, y0, x1, y1 = im.getbbox()
    if n.startswith('ears') or n == 'extra-earrings': x0 = min(x0, 800-x1); x1 = 800-x0
    im.crop((x0, y0, x1, y1)).save(f'{web}/parts/{n}.webp', lossless=True, quality=90, method=5); boxes[n] = [x0, y0, x1-x0, y1-y0]
open(f'{web}/part-boxes.js', 'w').write('/* Where each picture in parts/ belongs on the 800 x 800 sheet: x, y, width, height. Made by art/pack.py. */\nDoods.partBoxes = {\n' + ''.join(f"  '{n}': {json.dumps(b)},\n" for n, b in sorted(boxes.items())) + '};\n')
