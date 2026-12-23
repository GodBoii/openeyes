"""Tiny anchor-free money detector. Detector input: RGB float 0..1 NCHW 384x384; exposure gain
and ImageNet normalisation are inside. Outputs on a 48x48 grid (stride 8): obj logits note/coin centre, cls (helper task
in training only), box l,t,r,b in 0..1. Reader: one crop -> value. Export joins both; see its docstring for the shipped contract."""
import torch,torch.nn as nn,torch.nn.functional as F,timm
class DW(nn.Sequential):
    def __init__(s,i,o,k=5): super().__init__(nn.Conv2d(i,i,k,1,k//2,groups=i,bias=False),nn.BatchNorm2d(i),nn.Conv2d(i,o,1,bias=False),nn.BatchNorm2d(o),nn.ReLU())
class Money(nn.Module):
    def __init__(s,pre=True,ch=96,nc=21):
        super().__init__(); s.b=timm.create_model('mobilenetv4_conv_small.e2400_r224_in1k',pretrained=pre,features_only=True,out_indices=(2,3,4)); c=s.b.feature_info.channels()
        s.l=nn.ModuleList(nn.Sequential(nn.Conv2d(i,ch,1,bias=False),nn.BatchNorm2d(ch)) for i in c); s.f5=DW(ch,ch); s.f4=DW(ch,ch); s.f3=DW(ch,ch)
        s.ctx=nn.Sequential(nn.Linear(ch,ch),nn.Hardsigmoid()); s.hc=nn.Sequential(DW(ch,ch),DW(ch,ch)); s.hb=nn.Sequential(DW(ch,ch),DW(ch,ch))
        s.cls=nn.Conv2d(ch,nc,1); s.obj=nn.Conv2d(ch,2,1); s.box=nn.Conv2d(ch,4,1); nn.init.constant_(s.obj.bias,-4.6)
        s.register_buffer('m',torch.tensor([.485,.456,.406])[None,:,None,None]); s.register_buffer('d',torch.tensor([.229,.224,.225])[None,:,None,None])
    def forward(s,x):
        lit=(x.amax(1,keepdim=True)>.004).float(); g=(.45/((x*lit).sum((1,2,3),keepdim=True)/(3*lit.sum((1,2,3),keepdim=True).clamp(min=1))).clamp(min=1e-3)).clamp(1,8); x=((x*g).clamp(0,1)-s.m)/s.d
        a,b,c=s.b(x); c=s.f5(F.relu(s.l[2](c))); c=c*s.ctx(c.mean((2,3)))[...,None,None]
        b=s.f4(F.relu(s.l[1](b)+F.interpolate(c,scale_factor=2.,mode='nearest'))); a=s.f3(F.relu(s.l[0](a)+F.interpolate(b,scale_factor=2.,mode='nearest')))
        h=s.hc(a); return s.obj(h),s.cls(h),s.box(s.hb(a)).clamp(-6,2).exp()*.5
class Reader(nn.Module):
    """Reads the value of one 192x192 crop: 21 classes + "not money"."""
    def __init__(s,pre=True,nc=22):
        super().__init__(); s.b=timm.create_model('mobilenetv4_conv_small.e2400_r224_in1k',pretrained=pre,features_only=True,out_indices=(3,4)); c=s.b.feature_info.channels()
        s.p=nn.Sequential(nn.Conv2d(sum(c),384,1,bias=False),nn.BatchNorm2d(384),nn.Hardswish()); s.f=nn.Linear(768,nc); s.do=nn.Dropout(.2)
        s.register_buffer('m',torch.tensor([.485,.456,.406])[None,:,None,None]); s.register_buffer('d',torch.tensor([.229,.224,.225])[None,:,None,None])
    def forward(s,x):
        g=(.45/x.mean((1,2,3),keepdim=True).clamp(min=1e-3)).clamp(1,8); a,b=s.b(((x*g).clamp(0,1)-s.m)/s.d); y=s.p(torch.cat([a,F.interpolate(b,scale_factor=2.,mode='nearest')],1))
        return s.f(s.do(torch.cat([y.mean((2,3)),y.amax((2,3))],1)))
class Export(nn.Module):
    """640x640 letterboxed RGB 0..255, black padding -> dets [12,6] (x0,y0,x1,y1 in 0..1 of the input, P(object), kind 0 note / 1 coin), probs [12,22]"""
    K=12
    def __init__(s,det,rdr): super().__init__(); s.det,s.rdr=det,rdr
    def forward(s,x):
        from torchvision.ops import roi_align
        x=x/255
        o,_,b=s.det(F.interpolate(x,size=(384,384),mode='bilinear',align_corners=False,antialias=False)); o=o.sigmoid(); o=o*(F.max_pool2d(o,3,1,1)==o).float()
        v,i=o.reshape(-1).topk(s.K); k=(i>=2304).long(); c=i-k*2304; gx=(c%48).float()/48+.5/48; gy=torch.div(c,48,rounding_mode='floor').float()/48+.5/48; t=b.reshape(4,-1)[:,c]
        x0,y0,x1,y1=(gx-t[0]).clamp(0,1),(gy-t[1]).clamp(0,1),(gx+t[2]).clamp(0,1),(gy+t[3]).clamp(0,1); m=.56*torch.maximum(x1-x0,y1-y0).clamp(min=.02); cx,cy=(x0+x1)/2,(y0+y1)/2
        r=torch.stack([torch.zeros_like(cx),(cx-m)*640,(cy-m)*640,(cx+m)*640,(cy+m)*640],1); q=roi_align(x,r,(192,192),1.0,-1,aligned=True)
        return torch.stack([x0,y0,x1,y1,v,k.float()],1),s.rdr(q).softmax(1)
