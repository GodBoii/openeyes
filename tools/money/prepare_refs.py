"""Turn downloaded references into training textures: notes -> refs/notes/<CUR>_<val>_<side>_<n>.png,
coins -> RGBA discs refs/coins/<CUR>_<val>_<n>.png. usage: prepare_refs.py srcdir refsdir"""
import sys,os,glob,json,cv2,numpy as np
src,out=sys.argv[1],sys.argv[2]
os.makedirs(out+'/notes',exist_ok=True); os.makedirs(out+'/coins',exist_ok=True)
rd=lambda p: cv2.imdecode(np.fromfile(p,'u1'),1)
def fit(i,w): h=round(i.shape[0]*w/i.shape[1]); return cv2.resize(i,(w,h),interpolation=cv2.INTER_AREA if i.shape[1]>w else cv2.INTER_CUBIC)
for d,c in(('ils','ILS'),('usd','USD')):
    for p in sorted(glob.glob(f'{src}/{d}/n*.jpg')):
        v,s=os.path.basename(p)[1:-4].split('_'); cv2.imwrite(f'{out}/notes/{c}_{v}_{s}_0.png',fit(rd(p),640))
n={}
def save(img,c,v,e,shrink=.985):
    (cx,cy),(a,b),t=e; a*=shrink;b*=shrink; r=max(a,b)/2+1
    # undo the ellipse so that discs are round
    S=256; M=cv2.getAffineTransform(np.float32([[S/2,S/2],[S,S/2],[S/2,S]]),np.float32([[cx,cy],[cx+a/2,cy],[cx,cy+b/2]]) if abs(a-b)<.04*a else np.float32([[cx,cy],[cx+a/2*np.cos(np.radians(t)),cy+a/2*np.sin(np.radians(t))],[cx-b/2*np.sin(np.radians(t)),cy+b/2*np.cos(np.radians(t))]]))
    d=cv2.warpAffine(img,M,(S,S),flags=cv2.WARP_INVERSE_MAP|cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
    if abs(a-b)>=.04*a: d=cv2.warpAffine(d,cv2.getRotationMatrix2D((S/2,S/2),-t,1),(S,S),borderMode=cv2.BORDER_REPLICATE)
    A=np.zeros((S,S),'u1'); cv2.circle(A,(S//2,S//2),S//2-2,255,-1,cv2.LINE_AA)
    k=f'{c}_{v}'; n[k]=n.get(k,0)+1; cv2.imwrite(f'{out}/coins/{k}_{n[k]:03d}.png',np.dstack([d,A]))
def blobs(img,thr=18,minfrac=.01):
    b=np.median(np.concatenate([img[:4].reshape(-1,3),img[-4:].reshape(-1,3)]),0); m=(np.abs(img.astype(int)-b).max(2)>thr).astype('u1')*255
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))); C,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    C=[c for c in C if cv2.contourArea(c)>minfrac*m.size]; E=[cv2.fitEllipse(cv2.convexHull(c)) for c in C]; return sorted(E,key=lambda e:(round(e[0][1]/(img.shape[0]/3)),e[0][0]))
L=[('Israel_10_Agorot_1985_Edge,_Obverse_&_Reverse.jpg','0.1',1),('Israel_10_New_Sheqels_2011_Edge,_Obverse_&_Reverse.jpg','10',1),('Israel_1_New_Sheqel_1985_Edge,_Obverse_&_Reverse.jpg','1',1),('Israel_2_New_Sheqels_2010_Edge,_Obverse_&_Reverse.jpg','2',1),('Israel_5_New_Sheqels_2012_Edge,_Obverse_&_Reverse.jpg','5',1),('Israel_Half_New_Sheqel_1985_Edge,_Obverse_&_Reverse.jpg','0.5',1),
 ('1_NIS_coin.png','1',0),('5_NIS_coin.jpg','5',0),('One_NIS_SE_HANUKKA.JPG','1',0),('Half_NIS_SE_HANUKKA.JPG','0.5',0),('10_agurot_hannukah.jpg','0.1',0),('Five_NIS_SE_Levi_Eshkol.JPG','5',0)]
for f,v,skip in L:
    im=rd(f'{src}/cm/{f}')
    if im.shape[0]>40 and skip==0: im=cv2.copyMakeBorder(im,6,6,6,6,cv2.BORDER_CONSTANT,value=[int(x) for x in np.median(im[:6].reshape(-1,3),0)])
    E=blobs(im,25 if 'Edge' not in f else 14)[skip:]; print(f[:40],v,[tuple(round(x) for x in e[1]) for e in E])
    for e in E: save(im,'ILS',v,e)
for f,v,c in(('1_new_shekel.jpg','1',.76),('2_Shekel_coin.jpg','2',1)):
    im=rd(f'{src}/cm/{f}'); im=im[:int(im.shape[0]*c)]; w=im.shape[1]//2
    for q in(im[:,:w],im[:,w:]):
        q=cv2.copyMakeBorder(q.copy(),8,8,8,8,cv2.BORDER_CONSTANT,value=(255,255,255)); E=blobs(q,40,.2); print(f,[tuple(map(round,e[1])) for e in E]); [save(q,'ILS',v,e) for e in E[:1]]
im=rd(f'{src}/cm/Israel_coins_of_a_new_sample_2021-2022.png'); E=[e for e in blobs(im,40,.004) if min(e[1])/max(e[1])>.85]; print('sample',len(E)); h=im.shape[1]
for e in E: save(im,'ILS',['10','5','0.5','0.1'][min(3,int(e[0][0]/h*4))],e)
# real US coins from the CC BY 4.0 Roboflow-100 "currency" TRAIN split only
R=glob.glob(f'{src}/rf/**/train/_annotations.coco.json',recursive=True)[0]; d=json.load(open(R)); I={i['id']:i for i in d['images']}; N={c['id']:c['name'] for c in d['categories']}; V=dict(Penny='0.01',Nickel='0.05',Dime='0.1',Quarter='0.25'); K={}
for a in sorted(d['annotations'],key=lambda a:-a['bbox'][2]):
    v=V.get(N[a['category_id']]); x,y,w,hh=a['bbox']; i=I[a['image_id']]
    if not v or w<42 or min(w,hh)/max(w,hh)<.8 or x<2 or y<2 or x+w>i['width']-2 or y+hh>i['height']-2: continue
    if K.get(v,0)>=130: continue
    K[v]=K.get(v,0)+1; save(rd(os.path.dirname(R)+'/'+i['file_name']),'USD',v,((x+w/2,y+hh/2),(w,hh),0),.96)
print(K,n)
