"""Makes rendered pages look photographed: perspective, desk, uneven light, blur, noise.
  python photograph.py PAGES_DIR BACKGROUNDS_DIR OUT_DIR"""
import cv2, numpy as np, glob, os, sys
P, B, O = sys.argv[1:4]; bgs = sorted(glob.glob(B + '/*.jpg'))
def shoot(name, out, seed, rot=0, dark=1.0, W=1080, H=1440, fill=.86):
    r = np.random.default_rng(seed); im = cv2.imread(f'{P}/{name}.png'); h, w = im.shape[:2]
    bg = cv2.GaussianBlur(cv2.resize(cv2.imread(bgs[seed % len(bgs)]), (W, H)), (0, 0), 14)
    s = min(W * fill / w, H * fill / h); q = np.float32([[-w, -h], [w, -h], [w, h], [-w, h]]) * s / 2
    a = np.deg2rad(rot + r.uniform(-5, 5)); R = np.float32([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    q = q @ R.T + [W / 2, H / 2] + r.uniform(-1, 1, (4, 2)) * W * .022
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(q))
    f = cv2.warpPerspective(im, M, (W, H), flags=cv2.INTER_AREA); m = cv2.warpPerspective(np.full((h, w), 255, 'u1'), M, (W, H))
    x = np.where(m[..., None] > 127, f, bg).astype('f4'); yy, xx = np.mgrid[0:H, 0:W]
    x *= (1 - .32 * ((xx / W) * r.uniform(.3, 1) + (yy / H) * r.uniform(.2, .8)))[..., None] * dark * np.float32([.93, .98, 1.02])
    x = cv2.GaussianBlur(x, (0, 0), .9) + r.normal(0, 5, x.shape); cv2.imwrite(f'{O}/{out}.jpg', np.clip(x, 0, 255), [1, 88])
shoot('letter-he', 'letter-he', 1); shoot('letter-en', 'letter-en', 2); shoot('letter-en', 'letter-en-upside-down', 5, rot=180)
shoot('letter-he', 'letter-he-sideways-dim', 6, rot=90, dark=.5, fill=.8); shoot('menu-he', 'menu-he', 3); shoot('label-he', 'label-he', 4); shoot('label-en', 'label-en', 7)
shoot('sign-he', 'sign-exit-he', 8, W=1280, H=960, fill=.6)
