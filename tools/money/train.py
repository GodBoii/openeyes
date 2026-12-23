"""usage: train.py root out minutes real_fraction lr [resume.pt] ; 1 loader process + 1 compute thread by default"""
import sys,time,torch,numpy as np,math,copy,os
import torch.nn.functional as F
from synth import Synth,S,CLASSES
from model import Money
root,out,mins,real,lr=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]); torch.set_num_threads(int(os.environ.get('TT','1'))); BS=16;G=S//8
class DS(torch.utils.data.IterableDataset):
    def __iter__(s):
        i=torch.utils.data.get_worker_info(); g=Synth(root,int(time.time())+i.id*977,real); yy,xx=np.mgrid[:G,:G]+.5
        while True:
            im,B=g.sample(); hm=np.zeros((2,G,G),'f4'); pos=np.full((G,G),-1,'i8'); bx=np.zeros((4,G,G),'f4'); wt=np.zeros((G,G),'f4')
            for c,x0,y0,x1,y1 in sorted(B.tolist(),key=lambda b:-(b[3]-b[1])*(b[4]-b[2])):
                cx,cy=(x0+x1)/16,(y0+y1)/16; w,h=(x1-x0)/8,(y1-y0)/8; ix,iy=min(int(cx),G-1),min(int(cy),G-1)
                q=np.exp(-(((xx-ix-.5)/max(w*.09,.6))**2+((yy-iy-.5)/max(h*.09,.6))**2)/2); k=0 if CLASSES[int(c)][2]=='note' else 1; hm[k]=np.maximum(hm[k],q); hm[k,iy,ix]=1
                p=q>.45; pos[p]=int(c); wt[p]=q[p]; bx[:,p]=np.stack([xx-x0/8,yy-y0/8,x1/8-xx,y1/8-yy])[:,p]/G
            yield torch.from_numpy(im[...,::-1].copy()).permute(2,0,1),torch.from_numpy(hm),torch.from_numpy(pos),torch.from_numpy(bx),torch.from_numpy(wt)
m=Money(); 
if len(sys.argv)>6: m.load_state_dict(torch.load(sys.argv[6])); print('resumed')
m=m.to(memory_format=torch.channels_last); ema=copy.deepcopy(m).eval(); bb=[p for n,p in m.named_parameters() if n.startswith('b.')]; hd=[p for n,p in m.named_parameters() if not n.startswith('b.')]
opt=torch.optim.AdamW([dict(params=bb,lr=lr*.5,k=.5),dict(params=hd,lr=lr,k=1)],weight_decay=.02); dl=iter(torch.utils.data.DataLoader(DS(),BS,num_workers=1,prefetch_factor=4)); t0=time.time(); L=[];it=0;last=t0
while time.time()-t0<mins*60:
    u=(time.time()-t0)/(mins*60); f=min(1,(it+1)/150)*(.02+.98*.5*(1+math.cos(math.pi*u)))
    for g in opt.param_groups: g['lr']=lr*g['k']*f
    x,hm,pos,bx,wt=next(dl); o,c,b=m((x.float()/255).contiguous(memory_format=torch.channels_last)); P=o.sigmoid().clamp(1e-4,1-1e-4); e=hm==1; n=max(1,e.sum().item())
    lo=-(torch.where(e,(1-P)**2*P.log(),(1-hm)**4*P**2*(1-P).log())).sum()/n; k=pos>=0
    if k.any():
        w=wt[k]; lc=(F.cross_entropy(c.permute(0,2,3,1)[k],pos[k],reduction='none',label_smoothing=.03)*w).sum()/w.sum(); p,q=b.permute(0,2,3,1)[k],bx.permute(0,2,3,1)[k].clamp(min=1e-4); mn=torch.minimum(p,q); mx=torch.maximum(p,q)
        I=(mn[:,0]+mn[:,2])*(mn[:,1]+mn[:,3]); Un=(p[:,0]+p[:,2])*(p[:,1]+p[:,3])+(q[:,0]+q[:,2])*(q[:,1]+q[:,3])-I; C=(mx[:,0]+mx[:,2])*(mx[:,1]+mx[:,3]); lb=((1-I/Un+(C-Un)/C)*w).sum()/w.sum()
    else: lc=lb=o.sum()*0
    l=lo+1.5*lc+2*lb; opt.zero_grad(); l.backward(); torch.nn.utils.clip_grad_norm_(m.parameters(),5); opt.step(); it+=1; L.append((lo.item(),lc.item(),lb.item())); d=min(.998,(it+1)/(it+20))
    with torch.no_grad():
        for a,q in zip(ema.state_dict().values(),m.state_dict().values()): a.lerp_(q,1-d) if a.is_floating_point() else a.copy_(q)
    if it%50==0: print(it,round((time.time()-t0)/60,1),'min',np.round(np.mean(L[-50:],0),3),round(50*BS/(time.time()-last),1),'img/s',flush=True); last=time.time()
    if it%200==0: torch.save(ema.state_dict(),out)
torch.save(ema.state_dict(),out); print('done',it)
