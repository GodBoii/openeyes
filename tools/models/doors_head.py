"""The small door / stairs / handle head that shares the segmentation backbone."""
import torch.nn as nn, torch.nn.functional as F
G = 56  # output cells per side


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
