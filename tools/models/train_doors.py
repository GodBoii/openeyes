"""Door / stairs / door-handle head on the frozen EfficientViT-Seg-B1 features.

ADE20K labels most exterior doors "building", so segmentation alone misses the
door a blind person is looking for on a street. This small centre-heatmap head
shares the backbone, so it costs almost nothing at run time.

  python train_doors.py WORK_DIR EFFVIT_CKPT EFFVIT_REPO OUT.pt
"""
import sys, os, time, math, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, cv2, pandas as pd
from unittest.mock import MagicMock
W, CK, EV, OUT = sys.argv[1:5]
torch.set_num_threads(2); cv2.setNumThreads(1)
sys.path.insert(0, EV)
for k in ('onnxsim', 'torchpack', 'wandb'):
    try: __import__(k)
    except Exception: sys.modules[k] = MagicMock()
sys.modules['efficientvit.models.nn.triton_rms_norm'] = MagicMock()
sys.modules['efficientvit.models.efficientvit.sam'] = MagicMock(__all__=[])
from efficientvit.seg_model_zoo import create_efficientvit_seg_model
S = 448; G = 56


def base():
    n = create_efficientvit_seg_model('efficientvit-seg-b1-ade20k', pretrained=False)
    d = torch.load(CK, map_location='cpu', weights_only=True); n.load_state_dict(d.get('state_dict', d)); return n.eval()


def feats(n, x):
    f = n.backbone(x); return f['stage2'], f['stage3'], f['stage4']


class Head(nn.Module):
    def __init__(s, c=80, k=3):
        super().__init__()
        s.a, s.b, s.c = nn.Conv2d(64, c, 1), nn.Conv2d(128, c, 1), nn.Conv2d(256, c, 1)
        def blk(d=1): return nn.Sequential(nn.Conv2d(c, c, 5, padding=2 * d, groups=c, dilation=d, bias=False), nn.BatchNorm2d(c), nn.Conv2d(c, 2 * c, 1), nn.ReLU(), nn.Conv2d(2 * c, c, 1, bias=False), nn.BatchNorm2d(c))
        s.m = nn.ModuleList([blk(), blk(2), blk()]); s.bn = nn.BatchNorm2d(c)
        s.h, s.r = nn.Conv2d(c, k, 1), nn.Conv2d(c, 4, 1)
        nn.init.constant_(s.h.bias, -4.6)
    def forward(s, p3, p4, p5):
        up = lambda t: F.interpolate(t, size=(G, G), mode='bilinear', align_corners=False)
        x = s.bn(s.a(p3) + up(s.b(p4)) + up(s.c(p5)))
        for m in s.m: x = F.relu(x + m(x))
        return s.h(x), F.softplus(s.r(x)) / 10


def targets(bx):
    hm = np.zeros((3, G, G), 'f4'); wt = np.ones((3, G, G), 'f4'); rg = np.zeros((4, G, G), 'f4'); mk = np.zeros((G, G), 'f4')
    yy, xx = np.mgrid[0:G, 0:G]
    for c, x0, y0, x1, y1, ig in sorted(bx, key=lambda r: -(r[3] - r[1]) * (r[4] - r[2])):
        c = int(c); w, h = (x1 - x0) * G, (y1 - y0) * G
        if w < .7 or h < .7: ig = 1
        if ig: wt[c, int(y0 * G):math.ceil(y1 * G), int(x0 * G):math.ceil(x1 * G)] = 0; continue
        cx, cy = min((x0 + x1) / 2 * G, G - .01), min((y0 + y1) / 2 * G, G - .01); ix, iy = int(cx), int(cy)
        g = np.exp(-(((xx - ix) / max(w * .12, .6)) ** 2 + ((yy - iy) / max(h * .12, .6)) ** 2) / 2)
        hm[c] = np.maximum(hm[c], g); hm[c, iy, ix] = 1
        core = g > .5
        for i, v in enumerate((( xx + .5) / G - x0, (yy + .5) / G - y0, x1 - (xx + .5) / G, y1 - (yy + .5) / G)): rg[i][core] = v[core]
        mk[core] = 1
    return hm, wt, rg, mk


def aug(im, bx, r):
    if r.random() < .5: im = im[:, ::-1]; bx = [(c, 1 - x1, y0, 1 - x0, y1, g) for c, x0, y0, x1, y1, g in bx]
    s = r.uniform(.55, 1) if r.random() < .6 else 1
    ox, oy = r.uniform(0, 1 - s), r.uniform(0, 1 - s); q = []
    for c, x0, y0, x1, y1, g in bx:
        n = [(x0 - ox) / s, (y0 - oy) / s, (x1 - ox) / s, (y1 - oy) / s]; k = np.clip(n, 0, 1)
        v = (k[2] - k[0]) * (k[3] - k[1]) / max((n[2] - n[0]) * (n[3] - n[1]), 1e-6)
        if v > .05: q.append((c, *k, int(g or v < .4)))
    H = im.shape[0]; im = im[int(oy * H):int((oy + s) * H), int(ox * H):int((ox + s) * H)]
    im = cv2.resize(im, (S, S), interpolation=cv2.INTER_AREA).astype('f4')
    im = (im - 128) * r.uniform(.6, 1.3) + 128 * r.uniform(.45, 1.35)
    if r.random() < .15: im = cv2.GaussianBlur(im, (0, 0), r.uniform(.6, 2))
    return np.clip(im + r.normal(0, r.uniform(0, 8), im.shape), 0, 255).astype('f4'), q


def main():
    ids = [i for i in open(W + '/ids.txt').read().split() if os.path.exists(f'{W}/train/{i}.jpg')]
    B = {i: list(g[['cls', 'x0', 'y0', 'x1', 'y1', 'ignore']].itertuples(index=False, name=None)) for i, g in pd.read_csv(W + '/boxes.csv').groupby('id')}
    n = base(); r = np.random.default_rng(0); r.shuffle(ids)
    M, D = torch.tensor([123.675, 116.28, 103.53]).view(1, 3, 1, 1), torch.tensor([58.395, 57.12, 57.375]).view(1, 3, 1, 1)
    PASS = 2; N = len(ids) * PASS; fp = W + '/feat'; sh = [(64, 56, 56), (128, 28, 28), (256, 14, 14)]
    done = os.path.exists(fp + '.done')
    mm = [np.lib.format.open_memmap(f'{fp}{k}.npy', 'r' if done else 'w+', None if done else 'f2', None if done else (N, *s)) for k, s in enumerate(sh)]
    if not done:
        T = []; t = time.time()
        for a in range(0, N, 16):
            X = []
            for j in range(a, min(a + 16, N)):
                i = ids[j % len(ids)]; im, q = aug(cv2.imread(f'{W}/train/{i}.jpg')[:, :, ::-1], B.get(i, []), r); X.append(im); T.append(q)
            with torch.inference_mode(): f = feats(n, (torch.from_numpy(np.stack(X)).permute(0, 3, 1, 2) - M) / D)
            for k in range(3): mm[k][a:a + len(X)] = f[k].numpy().astype('f2')
            if a % 3200 == 0: print('feat', a, N, round(time.time() - t), flush=True)
        import pickle; pickle.dump(T, open(fp + '.pkl', 'wb')); open(fp + '.done', 'w').close()
    import pickle; T = pickle.load(open(fp + '.pkl', 'rb'))
    h = Head(); print('params', sum(p.numel() for p in h.parameters())); EP = 9; bs = 32; it = 0
    o = torch.optim.AdamW(h.parameters(), 2e-3, weight_decay=.02); tot = EP * (N // bs)
    sc = torch.optim.lr_scheduler.OneCycleLR(o, 2.5e-3, total_steps=tot, pct_start=.1); t = time.time(); L = [0, 0]
    for e in range(EP):
        st = r.permutation(N // bs) * bs
        for a in st:
            f = [torch.from_numpy(np.array(m[a:a + bs])).float() for m in mm]
            tg = [torch.from_numpy(np.stack(v)) for v in zip(*[targets(q) for q in T[a:a + bs]])]
            p, g = h(*f); hm, wt, rg, mk = tg; s = p.sigmoid().clamp(1e-4, 1 - 1e-4); pos = (hm == 1).float()
            lh = -(wt * (pos * (1 - s) ** 2 * s.log() + (1 - pos) * (1 - hm) ** 4 * s ** 2 * (1 - s).log())).sum() / pos.sum().clamp(min=1)
            w_ = mk[:, None]; pl, tl = g, rg
            iw = (torch.minimum(pl[:, 0], tl[:, 0]) + torch.minimum(pl[:, 2], tl[:, 2])).clamp(min=0); ih = (torch.minimum(pl[:, 1], tl[:, 1]) + torch.minimum(pl[:, 3], tl[:, 3])).clamp(min=0)
            ar = lambda b: (b[:, 0] + b[:, 2]) * (b[:, 1] + b[:, 3])
            iou = iw * ih / (ar(pl) + ar(tl) - iw * ih + 1e-6)
            lb = (((1 - iou) + 3 * (pl - tl).abs().sum(1)) * mk).sum() / mk.sum().clamp(min=1)
            (lh + 1.5 * lb).backward(); nn.utils.clip_grad_norm_(h.parameters(), 5); o.step(); o.zero_grad(); sc.step(); it += 1; L[0] += lh.item(); L[1] += lb.item()
            if it % 200 == 0: print(e, it, tot, [round(x / 200, 3) for x in L], round(time.time() - t), flush=True); L = [0, 0]
        torch.save(h.state_dict(), OUT)
    print('DONE')


if __name__ == '__main__': main()
