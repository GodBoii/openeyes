"""Background/negative photos: Open Images V7 validation (images CC BY 2.0). Skips money-like labels.
usage: fetch_openimages.py N outdir metadir"""
import sys,csv,io,random,os,urllib.request as r
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
n,out,meta=int(sys.argv[1]),sys.argv[2],sys.argv[3]; os.makedirs(out,exist_ok=True)
name={a:b for a,b in csv.reader(open(meta+'/classes.csv'))}
bad=set(); pref=set(); W={'Coin'}; H={'Book','Plate','Clock','Poster','Bottle','Tin can','Box','Envelope','Table','Desk','Wheel','Person','Human hand','Playing card','Paper towel','Traffic sign','Doughnut','Cookie','Medal'}
for x in csv.DictReader(open(meta+'/val-box.csv')):
    c=name.get(x['LabelName'])
    if c in W: bad.add(x['ImageID'])
    if c in H: pref.add(x['ImageID'])
rows=[x for x in csv.DictReader(open(meta+'/val-img.csv')) if x['ImageID'] not in bad]
random.seed(7); random.shuffle(rows); rows.sort(key=lambda x:x['ImageID'] not in pref and random.random()<.75)
def g(x):
    i=x['ImageID']; p=f'{out}/{i}.jpg'
    if os.path.exists(p): return x
    try:
        m=Image.open(io.BytesIO(r.urlopen(f'https://open-images-dataset.s3.amazonaws.com/validation/{i}.jpg',timeout=30).read())).convert('RGB'); m.thumbnail((640,640)); m.save(p,quality=88); return x
    except Exception: return None
with ThreadPoolExecutor(16) as e: ok=[x for x in e.map(g,rows[:n]) if x]
with open(out+'.csv','w') as f:
    w=csv.writer(f); w.writerow(['id','author','license','landing']); [w.writerow([x['ImageID'],x['Author'],x['License'],x['OriginalLandingURL']]) for x in ok]
print(len(ok))
