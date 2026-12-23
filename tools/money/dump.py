"""Build evaluation sets once, run a model, dump raw outputs for evaluate.mjs. usage: dump.py root model.onnx outdir"""
import sys,os,glob,json,cv2,numpy as np,onnxruntime as ort,time
from synth import Synth,RFN,rd,CLASSES
root,mod,out=sys.argv[1:4]; E=root+'/eval'; os.makedirs(out,exist_ok=True)
if not os.path.exists(E+'/sets.json'):
    os.makedirs(E,exist_ok=True); sets={}
    def add(n,im,gt): p=f'{E}/{n}_{len(sets.setdefault(n,[]))}.png'; cv2.imwrite(p,im); sets[n].append(dict(img=p,gt=gt,width=im.shape[1],height=im.shape[0]))
    for sp in('valid','test'):
        R=glob.glob(f'{root}/src/rf/**/{sp}/_annotations.coco.json',recursive=True)[0]; d=json.load(open(R)); N={c['id']:c['name'] for c in d['categories']}; A={}
        for a in d['annotations']: A.setdefault(a['image_id'],[]).append(a)
        for i in d['images']:
            im=rd(os.path.dirname(R)+'/'+i['file_name']); g=[(RFN[N[a['category_id']]],(a['bbox'][0]+a['bbox'][2]/2)/i['width'],(a['bbox'][1]+a['bbox'][3]/2)/i['height'],max(a['bbox'][2:])) for a in A.get(i['id'],[]) if N[a['category_id']] in RFN]
            if not g: continue
            note=any(x[0]<11 for x in g)
            if note: add('real_usd_notes',im,[x[:3] for x in g if x[0]<11])
            elif len(g)<=8: add('real_usd_coins_close',im,[x[:3] for x in g])
            else: add('real_usd_coins_many',im,[x[:3] for x in g])
    cm=root+'/src/cm/'; pc=lambda L,c=None:[(c if c is not None else l[2],l[0]/100,l[1]/100) for l in L]
    add('real_ils_coins',rd(cm+'Scattered_coins_-_Israeli_currency_New_Israeli_Shekel.JPG'),pc([(36.5,13,13),(25,20,13),(46,20,13),(14.5,36,13),(33,33,15),(27,46,14),(17,56,11),(71,21,11),(81,37,11),(47.5,36,11),(57,38,11),(58,28,11),(70,47,12),(75,60,11),(57.5,64,11),(44.5,55,14),(29,71,16),(43.7,74,13),(48,80,13),(37,91,13),(72.5,79,13),(91,74,13)]))
    add('real_ils_coins',rd(cm+'Ten_Agorot_Israeli_Coins_עשר_אגורות.jpg'),pc([(10,30),(29,20),(51,22),(71,22),(84,32),(28,43),(45,55),(10,63),(33,80),(62,66),(87,72),(60,92),(93,10)],11))
    for f,g in[('PikiWiki_Israel_49987_israeli_coins.jpg',[(28,50,12)]),('PikiWiki_Israel_49989_israeli_coins.jpg',[(45,50,13),(79,46,11)]),('PikiWiki_Israel_50000_israeli_coins.jpg',[(66,45,13)]),('Israeli_2_New-Shekel_coins.jpg',[(40,53,14),(73,53,14)]),('10-shekel_coin_standing_on_edge.jpg',[(51,71,16)]),('10_coin_shekel.jpg',[(27,50,16),(74,50,16)]),('5_coin_shekel.jpg',[(27,48,15),(72,48,15)])]: add('real_ils_coins',rd(cm+f),pc(g))
    m=rd(root+'/src/big/1098.jpg'); H,W=m.shape[:2]; X=lambda x:int((.33+.42*x/1000)*W); Y=lambda y:int((.38+.6*y/1208)*H)
    Q=[(280,250,524,381),(264,418,526,551),(253,588,524,722),(240,758,525,893)]
    fr=m[Y(200):Y(1060),X(130):X(680)]; add('real_ils_notes_photo',cv2.resize(fr,None,fx=.6,fy=.6,interpolation=3),[(k,((q[0]+q[2])/2-130)/550,((q[1]+q[3])/2-200)/860) for k,q in enumerate(Q)])
    for k,(a,b,c,d) in enumerate(Q):
        for pad in(12,34): add('real_ils_notes_photo',m[Y(b-pad):Y(d+pad),X(a-pad):X(c+pad)].copy(),[(k,.5,.5)])
    # held-out ILS note scans (different specimens/scans than the training references) in synthetic scenes
    s=Synth(root,12345); s.bg=sorted(glob.glob(root+'/bg/*.jpg'))[-500:-250]
    for v,f in enumerate(['20_New_Sheqalim2017','50_New_Sheqalim2014','100_New_Sheqalim2017','200_New_Sheqalim2015']):
        i=rd(f'{cm}{f}_Obverse_&_Reverse.png'); nz=i.min(2)<250; h=i.shape[0]; L=[]
        for a in(i[:h//2],i[h//2:]): g=(a.min(2)<248); r=np.where(g.mean(1)>.3)[0]; c=np.where(g.mean(0)>.3)[0]; a=a[r[0]:r[-1]+1,c[0]:c[-1]+1]; L.append(cv2.resize(a,(640,round(640*a.shape[0]/a.shape[1])),interpolation=cv2.INTER_AREA))
        s.notes[v]=L; [cv2.imwrite(f'{E}/ref_{v}{j}.png',x) for j,x in enumerate(L)]
    s.notes={k:s.notes[k] for k in range(4)}; s.coins={k:v for k,v in s.coins.items() if k in range(11,17)}; n=0
    while n<240:
        try: im,b=s.compose()
        except ValueError: continue   # drew USD, which this set leaves out
        b=[x for x in b if x[0]<4]
        if not b: continue
        n+=1; add('heldout_scan_ils_notes',s.degrade(im),[(int(c),(x0+x1)/768,(y0+y1)/768) for c,x0,y0,x1,y1 in b])
    # low light: exposure x0.08-0.2 with sensor noise, of the real photos
    r=np.random.default_rng(5)
    for n in('real_usd_notes','real_ils_notes_photo','real_ils_coins'):
        for q in list(sets[n]): im=rd(q['img']).astype('f4'); im=cv2.GaussianBlur(im,(0,0),1)*float(r.uniform(.08,.2))+r.normal(0,3,im.shape); add('lowlight_'+n,np.clip(im,0,255).astype('u1'),q['gt'])
    for p in sorted(glob.glob(root+'/bg/*.jpg'))[-500:]: add('negative_photos',rd(p),[])
    s.other=[]; import pandas as pd
    for n in range(150): im=s.back(); own=np.zeros((384,384),'i4'); t,a=s.fakepaper(); w=s.U(250,420); s.paste(im,t,a,s.quad(192,192,w,w*t.shape[0]/t.shape[1],s.U(0,6.3),.3),own,0); add('negative_papers',s.degrade(im),[])
    d=pd.read_parquet(root+'/src/rich_train.parquet').groupby('Values').tail(5)
    for x in d.itertuples(): add('negative_other_currency',cv2.imdecode(np.frombuffer(x.Bills['bytes'],'u1'),1),[])
    json.dump(sets,open(E+'/sets.json','w'))
sets=json.load(open(E+'/sets.json')); o=ort.SessionOptions(); o.intra_op_num_threads=1; se=ort.InferenceSession(mod,o); T=[]
for n,L in sets.items():
    for k,q in enumerate(L):
        im=rd(q['img']); h,w=im.shape[:2]; z=640/max(h,w); nw,nh=round(w*z),round(h*z); c=np.zeros((640,640,3),'u1'); x,y=(640-nw)//2,(640-nh)//2; c[y:y+nh,x:x+nw]=cv2.resize(im,(nw,nh),interpolation=cv2.INTER_AREA if z<1 else 1)
        t=time.time(); r=se.run(None,{'input':c[...,::-1].transpose(2,0,1)[None].astype('f4')}); T.append(time.time()-t); q['raw']=f'{out}/{n}_{k}.f32'; np.concatenate([a.ravel() for a in r]).astype('f4').tofile(q['raw'])
json.dump(sets,open(out+'/dump.json','w')); print({n:len(L) for n,L in sets.items()},'median ms',round(1000*np.median(T),1),flush=True)
