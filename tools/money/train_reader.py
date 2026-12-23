"""usage: train_reader.py root out minutes real_fraction lr [init: detector or reader .pt]"""
import sys,time,torch,numpy as np,math,copy,random
import torch.nn.functional as F
from synth import Synth
from model import Reader
root,out,mins,real,lr=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]); torch.set_num_threads(1); BS=32
class DS(torch.utils.data.IterableDataset):
    def __iter__(s):
        g=Synth(root,int(time.time()),real); buf=[]
        while True:   # shuffle buffer: crops of one scene must not share a batch
            while len(buf)<200: buf+=g.crops(192)
            i=random.randrange(len(buf)); buf[i],buf[-1]=buf[-1],buf[i]; im,c=buf.pop(); yield torch.from_numpy(im[...,::-1].copy()).permute(2,0,1),c
m=Reader()
if len(sys.argv)>6:
    d=torch.load(sys.argv[6]); own=m.state_dict(); k={a:b for a,b in d.items() if a in own and own[a].shape==b.shape}; own.update(k); m.load_state_dict(own); print('init tensors',len(k),'of',len(own),flush=True)
m=m.to(memory_format=torch.channels_last); ema=copy.deepcopy(m).eval(); opt=torch.optim.AdamW([dict(params=m.b.parameters(),k=.6),dict(params=[*m.p.parameters(),*m.f.parameters()],k=1)],lr=lr,weight_decay=.02)
dl=iter(torch.utils.data.DataLoader(DS(),BS,num_workers=1,prefetch_factor=6)); t0=last=time.time(); L=[];it=0
while time.time()-t0<mins*60:
    u=(time.time()-t0)/(mins*60); f=min(1,(it+1)/100)*(.02+.98*.5*(1+math.cos(math.pi*u)))
    for g in opt.param_groups: g['lr']=lr*g['k']*f
    x,y=next(dl); z=m((x.float()/255).contiguous(memory_format=torch.channels_last)); l=F.cross_entropy(z,y,label_smoothing=.05); opt.zero_grad(); l.backward(); torch.nn.utils.clip_grad_norm_(m.parameters(),5); opt.step(); it+=1; L.append((l.item(),(z.argmax(1)==y).float().mean().item())); d=min(.998,(it+1)/(it+20))
    with torch.no_grad():
        for a,q in zip(ema.state_dict().values(),m.state_dict().values()): a.lerp_(q,1-d) if a.is_floating_point() else a.copy_(q)
    if it%50==0: print(it,round((time.time()-t0)/60,1),'min',np.round(np.mean(L[-50:],0),3),round(50*BS/(time.time()-last),1),'crop/s',flush=True); last=time.time()
    if it%200==0: torch.save(ema.state_dict(),out)
torch.save(ema.state_dict(),out); print('done',it)
