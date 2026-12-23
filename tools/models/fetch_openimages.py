"""Fetch Open Images (CC BY 2.0 images, CC BY 4.0 boxes) with doors, stairs and
handles plus random negatives. Doors of cars, fridges and lockers are dropped.
  python fetch_openimages.py WORK_DIR"""
import sys, os, subprocess, pandas as pd, numpy as np, concurrent.futures as cf, urllib.request
W = sys.argv[1]; os.makedirs(W + '/train', exist_ok=True)
CSV = W + '/train.csv'
if not os.path.exists(CSV):
    subprocess.check_call(['curl', '-sSf', '--retry', '3', '-o', CSV, 'https://storage.googleapis.com/openimages/v6/oidv6-train-annotations-bbox.csv'])
MID = {'/m/02dgv': 0, '/m/01lynh': 1, '/m/03c7gz': 2}
names = dict(pd.read_csv(W + '/classes.csv', header=None).values)
BAD = {k for k, v in names.items() if v in ('Car', 'Vehicle', 'Land vehicle', 'Van', 'Truck', 'Bus', 'Taxi', 'Limousine', 'Train', 'Refrigerator', 'Cupboard', 'Cabinetry', 'Closet', 'Filing cabinet', 'Airplane', 'Oven', 'Wardrobe', 'Home appliance', 'Ambulance')}
keep, seen = [], {}
for ch in pd.read_csv(CSV, usecols=['ImageID', 'LabelName', 'XMin', 'XMax', 'YMin', 'YMax', 'IsGroupOf', 'IsDepiction'], chunksize=2_000_000):
    keep.append(ch[ch.LabelName.isin(MID) | ch.LabelName.isin(BAD)])
    for i in ch.ImageID.drop_duplicates().iloc[::700]: seen[i] = 1
b = pd.concat(keep); pos = b[b.LabelName.isin(MID)]; ids = set(pos.ImageID)
rows = []
for i, g in b[b.ImageID.isin(ids)].groupby('ImageID'):
    bad = g[g.LabelName.isin(BAD)][['XMin', 'YMin', 'XMax', 'YMax']].values
    for r in g[g.LabelName.isin(MID)].itertuples():
        x0, y0, x1, y1 = r.XMin, r.YMin, r.XMax, r.YMax; a = max((x1 - x0) * (y1 - y0), 1e-6)
        inside = any(max(0, min(x1, q[2]) - max(x0, q[0])) * max(0, min(y1, q[3]) - max(y0, q[1])) / a > .7 for q in bad)
        rows.append((i, MID[r.LabelName], x0, y0, x1, y1, int(inside or r.IsGroupOf == 1 or r.IsDepiction == 1)))
d = pd.DataFrame(rows, columns=['id', 'cls', 'x0', 'y0', 'x1', 'y1', 'ignore'])
use = []
for c, n in ((0, 7000), (1, 3500), (2, 1500)):
    u = d[(d.cls == c) & (d.ignore == 0)].id.drop_duplicates(); use += list(u.sample(min(n, len(u)), random_state=0)); print(c, len(u), flush=True)
neg = [i for i in seen if i not in ids][:4500]
use = list(dict.fromkeys(use + neg)); d[d.id.isin(use)].to_csv(W + '/boxes.csv', index=False)
import cv2
def g(i):
    p = f'{W}/train/{i}.jpg'
    if os.path.exists(p): return 1
    try:
        q = urllib.request.urlopen(f'https://open-images-dataset.s3.amazonaws.com/train/{i}.jpg', timeout=30).read()
        im = cv2.imdecode(np.frombuffer(q, 'u1'), 1); cv2.imwrite(p, cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA), [1, 92]); return 1
    except Exception: return 0
with cf.ThreadPoolExecutor(32) as e: print('images', sum(e.map(g, use)), 'neg', len(neg))
open(W + '/ids.txt', 'w').write('\n'.join(use))
