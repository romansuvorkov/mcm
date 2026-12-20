"""Read alpha silhouettes and emit SVG clipping metadata; source PNG is unchanged."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects

ROOT = Path(__file__).resolve().parent.parent
source = ROOT / 'assets' / 'metal-atlas.png'
im = Image.open(source)
alpha = np.array(im)[:, :, 3].copy()
alpha[:, :1045] = 0
labels, _ = label(alpha > 100)
groups = {name: [] for name in ['pallet', 'sheet', 'wire', 'rod', 'hex', 'tube', 'ingot']}
for index, bounds in enumerate(find_objects(labels)):
    if bounds is None:
        continue
    mask = labels[bounds] == index + 1
    if mask.sum() < 900:
        continue
    y, x = bounds
    width, height = x.stop - x.start, y.stop - y.start
    left, right = [], []
    for row in range(height):
        xs = np.flatnonzero(mask[row])
        if xs.size:
            left.append([max(0, int(xs[0]) - 1), row])
            right.append([min(width, int(xs[-1]) + 2), row])
    polygon = ' '.join(f'{px},{py}' for px, py in left + right[::-1])
    group = 'pallet' if y.start < 100 else 'sheet' if y.start < 300 else 'wire' if y.start < 400 else 'rod' if y.start < 550 else 'hex' if y.start < 650 else 'tube' if y.start < 750 else 'ingot'
    groups[group].append({'x': x.start, 'y': y.start, 'width': width, 'height': height, 'polygon': polygon})
sprites = {}
for group, objects in groups.items():
    objects.sort(key=lambda obj: obj['x'])
    metals = ['brass', 'bronze', 'aluminum'] if group == 'ingot' else ['brass', 'bronze', 'copper', 'aluminum']
    for index, obj in enumerate(objects):
        sprites['pallet' if group == 'pallet' else f'{metals[index]}-{group}'] = obj
assert len(sprites) == 24, f'Expected 24 independent objects, found {len(sprites)}'
output = {'image': 'assets/metal-atlas.png', 'width': im.width, 'height': im.height, 'sprites': sprites}
(ROOT / 'assets' / 'atlas.json').write_text(json.dumps(output, separators=(',', ':')), encoding='utf-8')
print(f'Prepared {len(sprites)} separate SVG silhouettes; original raster preserved.')
