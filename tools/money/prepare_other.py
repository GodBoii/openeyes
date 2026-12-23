"""Look-alike negatives: withdrawn shekel series, lira, other currencies, obsolete coins. usage: prepare_other.py srcdir root"""
import sys,os,io,cv2,numpy as np,pandas as pd
s,o=sys.argv[1:3]; os.makedirs(o+'/other',exist_ok=True); os.makedirs(o+'/othercoins',exist_ok=True); rd=lambda p: cv2.imdecode(np.fromfile(p,'u1'),1)
for i,f in enumerate(['100_NIS_Bill_Obverse_&_Reverse.jpg','200_NIS_Bill_Obverse_&_Reverse.jpg','50_NIS_Bill_Obverse_&_Reverse.jpg','20_NIS_Bill_(polypropylene)_Obverse_&_Reverse.jpg','שטר_20.jpg']):
    m=rd(f'{s}/cm/{f}'); w=m.shape[1]//2
    for k,q in enumerate((m[:,:w],m[:,w:])): q=cv2.rotate(q,cv2.ROTATE_90_CLOCKWISE); cv2.imwrite(f'{o}/other/b{i}{k}.png',cv2.resize(q,(640,int(640*q.shape[0]/q.shape[1])),interpolation=cv2.INTER_AREA))
for f in('Einstein_paper_money.jpg','10_Israeli_new_shekel_in_1992_Obverse.jpg'): q=rd(f'{s}/cm/{f}'); cv2.imwrite(f'{o}/other/{f[:6]}.png',cv2.resize(q,(640,int(640*q.shape[0]/q.shape[1])),interpolation=cv2.INTER_AREA))
d=pd.read_parquet(s+'/rich_train.parquet').groupby('Values').head(2)
for i,r in enumerate(d.itertuples()): m=cv2.imdecode(np.frombuffer(r.Bills['bytes'],'u1'),1); cv2.imwrite(f'{o}/other/p{i}.png',m)
print(m.shape,len(d))
m=rd(f'{s}/cm/Israeli_Coins.jpg'); g=cv2.GaussianBlur(cv2.cvtColor(m,6),(0,0),1.5); H=cv2.HoughCircles(g,cv2.HOUGH_GRADIENT,1,40,param1=120,param2=32,minRadius=20,maxRadius=60)
for i,(x,y,r) in enumerate(H[0][:40]):
    x,y,r=int(x),int(y),int(r)-1
    if min(x-r,y-r)<0 or x+r>m.shape[1] or y+r>m.shape[0]: continue
    t=m[y-r:y+r,x-r:x+r]; a=np.zeros(t.shape[:2],'u1'); cv2.circle(a,(r,r),r-1,255,-1); cv2.imwrite(f'{o}/othercoins/{i}.png',np.dstack([t,a]))
print(len(H[0]))
