import sys, os, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull
INK = (0xe0, 0x45, 0x2b)
EP = float(os.environ.get("EP", "85"))

def mask_small(a):
    """Coin mask on a ~300px copy: the coin has a hard rim, the photo shadow is soft."""
    border = np.concatenate([a[:4].reshape(-1,3), a[-4:].reshape(-1,3), a[:,:4].reshape(-1,3), a[:,-4:].reshape(-1,3)])
    bg = np.median(border, 0)
    lum = a.mean(-1)
    chroma = a / (a.sum(-1, keepdims=True) + 1)
    cd = np.sqrt(((chroma - bg / bg.sum()) ** 2).sum(-1))
    g = ndi.gaussian_filter(lum, 0.8)
    grad = np.hypot(ndi.sobel(g, 0), ndi.sobel(g, 1))
    edge = grad > np.percentile(grad, EP)
    core = (cd > 0.03) | (lum < bg.mean() * 0.7)
    lab, n = ndi.label(edge)
    sizes = ndi.sum(edge, lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.nonzero(sizes >= 25)[0])
    keep[:6] = keep[-6:] = False; keep[:, :6] = keep[:, -6:] = False
    m = keep
    # hull of the filled rim
    ys, xs = np.nonzero(m)
    pts = np.c_[xs, ys]
    hv = pts[ConvexHull(pts).vertices]
    img = Image.new("L", (m.shape[1], m.shape[0]), 0)
    ImageDraw.Draw(img).polygon([tuple(p) for p in hv], fill=255)
    return img

def treat(src, size=900):
    im = Image.open(src).convert("RGB")
    W, H = im.size
    k = 300 / max(W, H)
    small = np.asarray(im.resize((round(W * k), round(H * k)), Image.LANCZOS)).astype(float)
    msk = mask_small(small).resize((W, H), Image.BILINEAR)
    soft = ndi.gaussian_filter(np.asarray(msk).astype(float) / 255, 1.5)
    soft = np.clip((soft - 0.5) * 2.2 + 0.5, 0, 1)
    m = soft > 0.5
    L = np.asarray(im.convert("L")).astype(float) / 255
    blur = ndi.gaussian_filter(L, 18)
    detail = L + 1.6 * (L - blur)
    lo, hi = np.percentile(detail[m], 3), np.percentile(detail[m], 97)
    t = np.clip((detail - lo) / (hi - lo), 0, 1) ** 1.15
    ink = np.clip((1 - t) * 1.25 - 0.05, 0, 1) ** 0.85
    rng = np.random.default_rng(7)
    ink = np.clip(ink + ndi.gaussian_filter(rng.normal(0, 0.06, ink.shape), 0.6), 0, 1)
    alpha = ink * soft
    ys, xs = np.where(m)
    crop = alpha[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    hh, ww = crop.shape; s = max(hh, ww)
    pad = np.zeros((s, s)); pad[(s - hh)//2:(s - hh)//2 + hh, (s - ww)//2:(s - ww)//2 + ww] = crop
    A = Image.fromarray((pad * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), INK + (0,)); out.putalpha(A)
    return out

if __name__ == "__main__":
    root = sys.argv[1]; cell = 240
    sheet = Image.new("RGBA", (cell * 5, cell * 4), (0xe6, 0xe5, 0xe1, 255))
    for i, (cid, acc) in enumerate(json.load(open(f"{root}/map.json"))):
        o = treat(f"{root}/raw/{acc}.jpg")
        o.save(f"{root}/out/{cid}.png")
        sheet.alpha_composite(o.resize((cell - 20, cell - 20)), ((i % 5) * cell + 10, (i // 5) * cell + 10))
    sheet.convert("RGB").save(f"{root}/out/sheet.png")
