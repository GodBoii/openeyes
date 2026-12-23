"""Synthetic money scenes. All randomness from numpy Generator so runs are reproducible."""
import glob,os,json,cv2,numpy as np
cv2.setNumThreads(1)
CLASSES=[('ILS',20,'note'),('ILS',50,'note'),('ILS',100,'note'),('ILS',200,'note'),('USD',1,'note'),('USD',2,'note'),('USD',5,'note'),('USD',10,'note'),('USD',20,'note'),('USD',50,'note'),('USD',100,'note'),
 ('ILS',.1,'coin'),('ILS',.5,'coin'),('ILS',1,'coin'),('ILS',2,'coin'),('ILS',5,'coin'),('ILS',10,'coin'),('USD',.01,'coin'),('USD',.05,'coin'),('USD',.1,'coin'),('USD',.25,'coin')]
IDX={(c,float(v),k):i for i,(c,v,k) in enumerate(CLASSES)}
DIAM={('ILS',.1):22,('ILS',.5):26,('ILS',1):18,('ILS',2):21.6,('ILS',5):24,('ILS',10):23,('USD',.01):19,('USD',.05):21.2,('USD',.1):17.9,('USD',.25):24.3}
RFN=dict(Penny=17,Nickel=18,Dime=19,Quarter=20,one=4,five=6,ten=7,twenty=8,fifty=9,hundred=10)
S=384
def rd(p,f=1): return cv2.imdecode(np.fromfile(p,'u1'),f)
class Synth:
    def __init__(s,root,seed,real=0.0):
        s.r=np.random.default_rng(seed); s.real=real; s.root=root
        s.notes={}; s.coins={}; s.negb=[]
        for p in sorted(glob.glob(root+'/refs/notes/*.png')):
            c,v,_,_=os.path.basename(p)[:-4].split('_'); s.notes.setdefault(IDX[c,float(v),'note'],[]).append(rd(p))
        for p in sorted(glob.glob(root+'/refs/coins/*.png')):
            c,v,_=os.path.basename(p)[:-4].split('_'); s.coins.setdefault(IDX[c,float(v),'coin'],[]).append(rd(p,-1))
        s.bg=sorted(glob.glob(root+'/bg/*.jpg'))[:-500]   # last 500 are held out for false-positive tests
        s.other=[rd(p) for p in sorted(glob.glob(root+'/other/*.png'))]
        s.oldc=[rd(p,-1) for p in sorted(glob.glob(root+'/othercoins/*.png'))]
        s.rf=[]
        if real:
            R=glob.glob(root+'/src/rf/**/train/_annotations.coco.json',recursive=True)[0]; d=json.load(open(R)); N={c['id']:c['name'] for c in d['categories']}; A={}
            for a in d['annotations']:
                if N[a['category_id']] in RFN: A.setdefault(a['image_id'],[]).append((RFN[N[a['category_id']]],*a['bbox']))
            L=[(os.path.dirname(R)+'/'+i['file_name'],np.array(A[i['id']],float)) for i in d['images'] if i['id'] in A]
            s.rfn=[x for x in L if (x[1][:,0]<11).any()]; s.rfc=[x for x in L if not (x[1][:,0]<11).any()]
    def U(s,a,b): return float(s.r.uniform(a,b))
    def back(s):
        r=s.r
        if r.random()<.2:
            c=r.integers(0,256,3); g=np.linspace(-1,1,S)[:,None]*r.uniform(-40,40)+np.linspace(-1,1,S)[None]*r.uniform(-40,40); return np.clip(c+g[...,None]+r.normal(0,4,(S,S,3)),0,255).astype('u1')
        m=rd(s.bg[r.integers(len(s.bg))]); h,w=m.shape[:2]; k=int(min(h,w)*s.U(.35,1)); y=r.integers(h-k+1);x=r.integers(w-k+1); m=cv2.resize(m[y:y+k,x:x+k],(S,S),interpolation=cv2.INTER_AREA if k>S else 1)
        if r.random()<.4: m=cv2.GaussianBlur(m,(0,0),s.U(1,6))
        return m if r.random()<.5 else m[:,::-1].copy()
    def paste(s,img,tex,al,quad,own,idn):
        h,w=tex.shape[:2]; big=max(np.ptp(quad[:,0]),np.ptp(quad[:,1])); f=big/max(h,w)
        if f<.5: q=max(f*1.4,.05); tex=cv2.resize(tex,None,fx=q,fy=q,interpolation=cv2.INTER_AREA); al=cv2.resize(al,(tex.shape[1],tex.shape[0]),interpolation=cv2.INTER_AREA); h,w=tex.shape[:2]
        M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(quad))
        t=cv2.warpPerspective(tex,M,(S,S),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); a=cv2.warpPerspective(al,M,(S,S),flags=cv2.INTER_LINEAR).astype('f4')/255
        if s.r.random()<.6:  # contact shadow
            sh=np.roll(cv2.GaussianBlur(a,(0,0),s.U(2,9)),(s.r.integers(-6,7),s.r.integers(-6,7)),(0,1))*s.U(.1,.6); img[:]=(img*(1-sh*(1-a))[...,None]).astype('u1')
        img[:]=(img*(1-a[...,None])+t*a[...,None]).astype('u1'); m=a>.5; own[m]=idn
        if idn==0: s.negb.append((*quad.min(0),*quad.max(0)))
        return m.sum()
    def quad(s,cx,cy,w,h,ang,persp):
        q=np.array([[-w,-h],[w,-h],[w,h],[-w,h]],float)/2; z=1+(q@s.r.uniform(-persp,persp,2))/max(w,h); q=q/z[:,None]
        if s.r.random()<.5: q[:,1]*=s.U(.6,1)
        c,n=np.cos(ang),np.sin(ang); return q@np.array([[c,n],[-n,c]])+[cx,cy]
    def notetex(s,t):
        r=s.r; t=t.copy(); h,w=t.shape[:2]; x=np.arange(w)/w; y=np.arange(h)/h
        if r.random()<.75:   # bend: displacement + shading, folds
            k=s.U(1,4);p=s.U(0,6.3);A=s.U(0,.03)*h; X,Y=np.meshgrid(np.arange(w,dtype='f4'),np.arange(h,dtype='f4')); Y=Y+(A*np.sin(k*np.pi*x+p)).astype('f4')[None]; X=X+(A*.6*np.cos(k*np.pi*y+p)).astype('f4')[:,None]
            t=cv2.remap(t,X,Y,1,borderMode=cv2.BORDER_REPLICATE); sh=1+s.U(0,.3)*np.cos(k*np.pi*x+p)[None]
            for _ in range(r.integers(0,3)): c=r.choice([.5,.25,.75,s.U(.1,.9)]); sh=sh*(1-s.U(.1,.45)*np.exp(-((x-c)/s.U(.004,.02))**2))[None]*np.where(x<c,1,s.U(.75,1.1))[None]
            t=np.clip(t*(sh if sh.ndim==2 else sh)[...,None],0,255).astype('u1')
        al=np.full((h,w),255,'u1'); f=r.random()
        if f<.13: c=int(w*s.U(.42,.75)); t,al=(t[:,:c],al[:,:c]) if r.random()<.5 else (t[:,-c:],al[:,-c:])  # folded in half
        elif f<.18: c=int(h*s.U(.5,.8)); t,al=(t[:c],al[:c]) if r.random()<.5 else (t[-c:],al[-c:])
        if r.random()<.5: t=np.clip((t.astype('f4')-128)*s.U(.55,1.05)+128+r.uniform(-25,15)+r.uniform(-10,10,3),0,255).astype('u1')  # worn print
        return np.ascontiguousarray(t),np.ascontiguousarray(al)
    def cointex(s,c):
        r=s.r; t=c[...,:3].astype('f4'); a=c[...,3]; n=t.shape[0]
        g=t.mean(2,keepdims=True); t=g+(t-g)*s.U(.5,1.25)+r.uniform(-8,8,3)
        if r.random()<.7: m=t[a>0].mean(); t=(t-m)*s.U(.5,1.5)+m*s.U(.5,1.35)
        if r.random()<.6: # directional metal sheen
            Y,X=np.mgrid[-1:1:n*1j,-1:1:n*1j]; th=np.arctan2(Y,X); q=s.U(0,6.3); t=t*(1+s.U(0,.6)*np.cos(2*(th-q))[...,None])+s.U(0,70)*np.exp(-(((X-s.U(-.7,.7))**2+(Y-s.U(-.7,.7))**2)/s.U(.02,.4)))[...,None]
        return np.clip(t,0,255).astype('u1'),a
    def fingers(s,img,own,box):
        r=s.r; x,y,w,h=box; tone=np.array([[180,205,235],[140,175,220],[100,135,185],[60,90,140],[40,60,100]],float)[r.integers(5)]*s.U(.75,1.1)
        for _ in range(r.integers(1,5)):
            e=r.integers(4); p=np.array([[x+s.U(0,w),y+h],[x+s.U(0,w),y],[x,y+s.U(0,h)],[x+w,y+s.U(0,h)]][e]); d=[[0,-1],[0,1],[1,0],[-1,0]][e]; L=s.U(.08,.45)*min(w,h)+8; R=max(4,int(s.U(.05,.12)*max(w,h)))
            q=p+np.array(d)*L+r.normal(0,8,2); m=np.zeros((S,S),'u1'); b=p-np.array(d)*250; cv2.line(m,tuple(int(v) for v in b),tuple(int(v) for v in q),255,2*R,cv2.LINE_AA)
            dst=cv2.distanceTransform(m,cv2.DIST_L2,3)/R; a=cv2.GaussianBlur(m,(3,3),0)[...,None]/255.; col=tone*(.65+.4*np.clip(dst,0,1))[...,None]; img[:]=np.clip(img*(1-a)+col*a,0,255).astype('u1'); own[m>127]=0
    def fakepaper(s):
        r=s.r; w=r.integers(200,420);h=int(w*s.U(.35,1.4)); base=np.array([r.integers(150,256) for _ in range(3)]) if r.random()<.5 else r.integers(0,256,3)
        t=np.full((h,w,3),base,'u1'); ink=(255-base if r.random()<.5 else r.integers(0,120,3)).tolist(); y=20
        for _ in range(r.integers(0,3)): cv2.rectangle(t,(int(r.integers(w)),int(r.integers(h))),(int(r.integers(w)),int(r.integers(h))),r.integers(0,256,3).tolist(),-1)
        while y<h-8:
            k=s.U(.3,.6) if r.random()<.8 else s.U(.9,2.6); txt=str(r.choice([1,2,5,10,20,50,100,200,500])) if k>.8 else ''.join(chr(r.integers(97,122)) if r.random()<.84 else ' ' for _ in range(int(w/(k*19))))
            y+=int(24*k)+4; cv2.putText(t,('$' if k>.8 and r.random()<.3 else '')+txt,(int(r.integers(5,25)),y),int(r.integers(0,5)),k,ink,1+int(k>1)*2,cv2.LINE_AA)
        return t,np.full((h,w),255,'u1')
    def distract(s,img,own):
        r=s.r
        for _ in range(r.integers(1,5)):
            k=r.random(); cx,cy=r.uniform(20,S-20,2)
            if k<.4: t,a=s.fakepaper(); w=s.U(90,420); q=s.quad(cx,cy,w,w*t.shape[0]/t.shape[1],s.U(0,6.3),.35)
            elif k<.62 and s.other: t,a=s.notetex(s.other[r.integers(len(s.other))]); w=s.U(110,440); q=s.quad(cx,cy,w,w*t.shape[0]/t.shape[1],s.U(0,6.3),.35)
            else:
                n=128
                if s.oldc and r.random()<.35: c=s.oldc[r.integers(len(s.oldc))]; t,a=s.cointex(c)
                else:
                    b=s.back(); o=r.integers(0,S-n); t=np.ascontiguousarray(b[o:o+n,o:o+n]); t=np.clip(t*s.U(.2,.9)+r.integers(0,150,3)*(1 if r.random()<.5 else 0),0,255).astype('u1'); a=np.zeros((n,n),'u1'); cv2.circle(a,(n//2,n//2),n//2-1,255,-1,cv2.LINE_AA)
                    if r.random()<.5: cv2.putText(t,str(r.integers(1,99)),(25,85),1,3.5,r.integers(0,255,3).tolist(),4)
                w=s.U(16,170) if r.random()<.8 else s.U(170,360); q=s.quad(cx,cy,w,w,s.U(0,6.3),.3)
            s.paste(img,t,a,q,own,0)
    def compose(s):
        r=s.r; img=s.back(); own=np.zeros((S,S),'i4'); items=[]
        if r.random()<.5: s.distract(img,own)
        u=r.random(); idn=0
        def add_note(c,w,cx,cy):
            nonlocal idn; t,a=s.notetex(s.notes[c][r.integers(len(s.notes[c]))]); ang=r.choice([0,np.pi,np.pi/2,-np.pi/2])+r.normal(0,.25) if r.random()<.7 else s.U(0,6.3)
            k=w*t.shape[1]/640; q=s.quad(cx,cy,k,k*t.shape[0]/t.shape[1],ang,.4); idn+=1; items.append((c,s.paste(img,t,a,q,own,idn)))
        def add_coin(c,d,cx,cy):
            nonlocal idn; L=s.coins[c]; t,a=s.cointex(L[r.integers(len(L))]); idn+=1; items.append((c,s.paste(img,t,a,s.quad(cx,cy,d,d,s.U(0,6.3),.3),own,idn)))
        cur='ILS' if r.random()<.6 else 'USD'
        N=[c for c in s.notes if CLASSES[c][0]==cur]; C=[c for c in s.coins if CLASSES[c][0]==cur]
        if u<.40: add_note(r.choice(N),s.U(.35,1.0)*S if r.random()<.7 else s.U(1.0,1.9)*S,*(S/2+r.normal(0,S*.13,2)))
        elif u<.55:
            w=s.U(.35,.75)*S
            for _ in range(r.integers(2,5)): add_note(r.choice(N),w*s.U(.9,1.1),*r.uniform(.1*S,.9*S,2))
        elif u<.72: c=r.choice(C); add_coin(c,s.U(60,360),*(S/2+r.normal(0,S*.1,2)))
        elif u<.95:
            mm=s.U(1.3,4.5)
            for _ in range(r.integers(2,14)): c=r.choice(C); add_coin(c,mm*DIAM[CLASSES[c][0],CLASSES[c][1]],*r.uniform(.05*S,.95*S,2))
        else:
            w=s.U(.45,.8)*S; mm=w/138
            for _ in range(2): add_note(r.choice(N),w,*r.uniform(.1*S,.9*S,2))
            for _ in range(r.integers(1,6)): c=r.choice(C); add_coin(c,mm*DIAM[CLASSES[c][0],CLASSES[c][1]]*s.U(.95,1.2),*r.uniform(.05*S,.95*S,2))
        ys,xs=np.nonzero(own)
        if len(xs) and r.random()<.4: s.fingers(img,own,(xs.min(),ys.min(),np.ptp(xs)+1,np.ptp(ys)+1))
        B=[]
        for k,(c,area) in enumerate(items,1):
            ys,xs=np.nonzero(own==k)
            if len(xs)<90 or len(xs)<.35*area: continue
            B.append((c,xs.min(),ys.min(),xs.max()+1,ys.max()+1))
        return img,np.array(B,float).reshape(-1,5)
    def realimg(s):
        r=s.r; L=s.rfn if r.random()<.6 else s.rfc; p,A=L[r.integers(len(L))]; m=rd(p); h,w=m.shape[:2]; A=A.copy(); A[:,3]+=A[:,1]; A[:,4]+=A[:,2]
        a=A[r.integers(len(A))]; cx,cy=(a[1]+a[3])/2,(a[2]+a[4])/2; side=np.clip(max(a[3]-a[1],a[4]-a[2])*s.U(1.0,6 if a[0]>10 else 3),90,1.1*max(h,w)); ang=s.r.choice([0,90,180,270]); z=S/side
        M=cv2.getRotationMatrix2D((cx,cy),float(ang),z); M[:,2]+=np.array([S/2-cx,S/2-cy])+r.normal(0,30,2); asp=s.U(.85,1.18); M[0]*=asp
        img=cv2.warpAffine(m,M,(S,S),flags=1 if z>.7 else cv2.INTER_AREA,borderMode=cv2.BORDER_REFLECT if r.random()<0 else cv2.BORDER_CONSTANT,borderValue=[int(v) for v in r.integers(0,256,3)])
        B=[]
        for c,x0,y0,x1,y1 in A:
            q=np.array([[x0,y0,1],[x1,y0,1],[x1,y1,1],[x0,y1,1]])@M.T; b=np.array([*q.min(0),*q.max(0)]); k=np.clip(b,0,S); ar=(k[2]-k[0])*(k[3]-k[1])
            if ar>.35*(b[2]-b[0])*(b[3]-b[1]) and ar>90: B.append((c,*k))
        return img,np.array(B,float).reshape(-1,5)
    def neg(s):
        img=s.back(); own=np.zeros((S,S),'i4')
        if s.r.random()<.7: s.distract(img,own)
        return img,np.zeros((0,5))
    def degrade(s,m):
        r=s.r; f=m.astype('f4')
        if r.random()<.6: f*=r.uniform(.8,1.2,3)
        if r.random()<.5: a=s.U(0,6.3); Y,X=np.mgrid[-1:1:S*1j,-1:1:S*1j]; f*=(1+s.U(0,.6)*(np.cos(a)*X+np.sin(a)*Y))[...,None].astype('f4')
        if r.random()<.25: Y,X=np.mgrid[:S,:S]; f+=(s.U(60,220)*np.exp(-(((X-s.U(0,S))/s.U(15,90))**2+((Y-s.U(0,S))/s.U(15,90))**2)))[...,None].astype('f4')
        if r.random()<.15: # hard cast shadow
            Y,X=np.mgrid[:S,:S]; a=s.U(0,6.3); f*=np.where((X-S/2)*np.cos(a)+(Y-S/2)*np.sin(a)>s.U(-120,120),1,s.U(.35,.8))[...,None].astype('f4')
        k=r.random()
        if k<.35: f=cv2.GaussianBlur(f,(0,0),s.U(.4,2.2))
        elif k<.5: n=int(r.integers(3,13)); K=np.zeros((n,n),'f4'); a=s.U(0,3.2); c=n//2; cv2.line(K,(int(c-c*np.cos(a)),int(c-c*np.sin(a))),(int(c+c*np.cos(a)),int(c+c*np.sin(a))),1); f=cv2.filter2D(f,-1,K/K.sum())
        u=r.random(); g=s.U(.05,.35) if u<.22 else s.U(.4,1.35); f=np.clip(f*g,0,255)
        f+=r.normal(0,s.U(1,7) if r.random()<.6 else 1,f.shape).astype('f4'); f=np.clip(f,0,255).astype('u1')
        if r.random()<.5: f=cv2.imdecode(cv2.imencode('.jpg',f,[1,int(r.integers(35,92))])[1],1)
        return f
    def sample(s):
        s.negb=[]; u=s.r.random(); im,b=s.neg() if u<.22 else s.realimg() if u<.22+s.real else s.compose(); return s.degrade(im),b
    def crops(s,size,per=6):
        """Classifier samples: (crop, class) with class len(CLASSES) = not money"""
        im,b=s.sample(); r=s.r; out=[]; o=r.permutation(len(b)); o=sorted(o,key=lambda i:b[i][0]>10)[:per]
        jobs=[(int(b[i][0]),b[i][1:]) for i in o]
        for q in s.negb[:3]+([(*(p:=r.uniform(0,S*.7,2)),*(p+r.uniform(30,S*.8,2)))] if r.random()<.6 else []):
            q=np.clip(np.array(q,float),0,S)
            if min(q[2]-q[0],q[3]-q[1])<14: continue
            A=(q[2]-q[0])*(q[3]-q[1]); I=[max(0,min(q[2],k[3])-max(q[0],k[1]))*max(0,min(q[3],k[4])-max(q[1],k[2]))/min(A,(k[3]-k[1])*(k[4]-k[2])) for k in b]
            if not I or max(I)<.12: jobs.append((len(CLASSES),q))
        for c,q in jobs:
            w,h=q[2]-q[0],q[3]-q[1]; q=q+np.array([w,h,w,h])*r.uniform(-.07,.07,4); m=1.12*max(q[2]-q[0],q[3]-q[1]); cx,cy=(q[0]+q[2])/2,(q[1]+q[3])/2; z=size/m
            M=np.array([[z,0,size/2-cx*z],[0,z,size/2-cy*z]]); src=im
            if z<.6: src=cv2.GaussianBlur(im,(0,0),.4/z)
            out.append((cv2.warpAffine(src,M,(size,size),flags=1),c))
        return out
