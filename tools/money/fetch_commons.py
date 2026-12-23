"""Politely fetch Wikimedia Commons files (one filename per line) as standard-size thumbnails.
usage: fetch_commons.py list.txt outdir   (one request at a time, honours Retry-After)"""
import sys,os,time,hashlib,urllib.parse as u,urllib.request as r,urllib.error
UA="OpenEyesBuild/0.1 (open source accessibility project)"
names=[l.strip().replace(' ','_') for l in open(sys.argv[1]) if l.strip()]; out=sys.argv[2]
def get(url): return r.urlopen(r.Request(url,headers={'User-Agent':UA}),timeout=40).read()
for n in names:
    if os.path.exists(f'{out}/{n}'): continue
    h=hashlib.md5(n.encode()).hexdigest(); p=f'{h[0]}/{h[:2]}/{u.quote(n)}'
    for w in (960,500,330,250):
        try:
            d=get(f'https://thumb.wikimedia.org/wikipedia/commons/thumb/{p}/{w}px-{u.quote(n)}')
            open(f'{out}/{n}','wb').write(d); print('ok',w,len(d),n,flush=True); time.sleep(1.5); break
        except urllib.error.HTTPError as e:
            ra=e.headers.get('Retry-After'); print(e.code,ra,w,n,flush=True)
            if e.code==429: time.sleep(min(int(ra) if ra and ra.isdigit() else 5,30))
            else: time.sleep(1.5)
        except Exception as e: print('err',e,n,flush=True); time.sleep(3)
