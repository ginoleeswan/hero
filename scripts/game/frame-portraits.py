# Frame a portrait like the rest of the catalogue: the head the usual size, in the
# usual place. Nothing is repainted. The painted background stays where it is and
# the figure moves in front of it; what was hidden behind the old outline is carried
# on from the same painting: rings as rings, rays as rays, brushwork as brushwork.
#
#   python3 scripts/game/frame-portraits.py <work> [id or name ...] [--plate]
#
# <work> holds plan.json ({id: {k, tx, ty, box}}: how much bigger, how far across and
# down as shares of the picture, and any white border to take off), before.json
# ([{id, name}]), orig/<id> (the portrait) and cut/<id>.png (the same size, with its
# background removed). It receives out/<id>.png, and geo/<id>.json: a point (x, y) of
# the old painting is at (ax*x + bx, ay*y + by) of the new one. --plate also saves the
# background alone. Needs numpy, scipy and Pillow.
#
# Kept as the record of how the 52 in portraits-framed.json were made. The names
# below are the ones whose background needed telling what it is.
import json, os, sys, numpy as np
from multiprocessing import Pool
from PIL import Image
from scipy import ndimage as nd
if len(sys.argv) < 2: sys.exit('Usage: python3 scripts/game/frame-portraits.py <work> [id or name ...] [--plate]')
D = sys.argv[1]; [os.makedirs(f'{D}/{d}', exist_ok=True) for d in ('out', 'geo')]
plan = json.load(open(D + '/plan.json')); names = {r['id']: r['name'] for r in json.load(open(D + '/before.json'))}; byname = {v: k for k, v in names.items()}
RINGS = ['Captain America', 'James Bond', 'Ned Leeds', 'Cyclops', 'Goofy', 'Sam Wilson', 'Jane Foster']; RAYS = ['Sinestro', 'Casper', 'Dr. Robotnik']
ZOOM = ['Angel', 'Beast', 'Invisible Woman', 'Quicksilver', 'Question (Sage)', 'Master Roshi', 'Maleficent', 'Kim Possible', 'Minnie Mouse']
HAND = {'Captain America': dict(k=.90, tx=-.005, ty=.10), 'Kamala Khan': dict(k=1.75, tx=-.17, ty=.0, cut=1), 'Jabba The Hutt': dict(k=1.15, tx=-.1, ty=.05, cut=1),
  'Marge Simpson': dict(k=1.3, tx=-.075, ty=.0, crop=0), 'Yondu': dict(tx=-.285), 'Pete': dict(ty=.02), 'Cruella De Vil': dict(box=[.008, .012, .008, .008]), 'Emperor Palpatine': dict(ty=.02)}
COLS = ['Obi-Wan Kenobi', 'Buzz Lightyear', 'Iron Fist', 'She-Hulk', 'Pete', 'Emperor Palpatine', 'Cruella De Vil']; TIGHT = ['Jane Foster', 'Cyclops']
TRAVEL = ['Goofy', 'Sam Wilson', 'James T. Kirk', 'Jason Bourne'] + COLS  # the ground moves with the figure and is carried on past its old edge
HINT = {'Captain America': (.5, .455), 'Dr. Robotnik': (.5, .47), 'Goofy': (.5, .31), 'Sam Wilson': (.5, .45)}
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def size(a, w, h, how=Image.LANCZOS):
    if a.ndim == 2: return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((w, h), how))
    return np.dstack([size(a[..., c], w, h, how) for c in range(a.shape[2])])
def low(I, M):  # the slow colour of the ground, carried smoothly behind the figure (quarter size)
    out = None
    for s in (90, 40, 16, 7):
        w = nd.gaussian_filter(M, s, mode='nearest'); v = np.dstack([nd.gaussian_filter(I[..., c] * M, s, mode='nearest') for c in range(3)]) / np.maximum(w, 1e-6)[..., None]
        out = v if out is None else out + (v - out) * np.clip(w * 2.5 - .25, 0, 1)[..., None]
    return out
def polar(I, M, c, nt=3600):
    h, w = M.shape; R = int(np.hypot(max(c[0], w - c[0]), max(c[1], h - c[1]))) + 2; r, t = np.mgrid[0:R, 0:nt]; a = t * 2 * np.pi / nt; X, Y = c[0] + r * np.cos(a), c[1] + r * np.sin(a)
    ins = (X >= 0) & (Y >= 0) & (X <= w - 1) & (Y <= h - 1); return np.dstack([nd.map_coordinates(I[..., q], [Y, X], order=1, mode='nearest') for q in range(3)]), ins & (nd.map_coordinates(M, [Y, X], order=1, mode='nearest') > .99), R
def spread(I, M, c, axis):  # how uneven the ground is along a ring (1) or along a ray (0)
    P, K, _ = polar(I, M, c, 360); n = K.sum(axis); ok = n > 12; m = (P * K[..., None]).sum(axis) / np.maximum(n, 1)[:, None]; m2 = (P * P * K[..., None]).sum(axis) / np.maximum(n, 1)[:, None]; return float((np.maximum(m2 - m * m, 0).sum(1) * n)[ok].sum() / n[ok].sum())
def centre(I, M, axis, hint=None):
    I, M = size(I, I.shape[1] // 2, I.shape[0] // 2, Image.BILINEAR), (size(M, M.shape[1] // 2, M.shape[0] // 2, Image.BILINEAR) > .99).astype(float); h, w = M.shape; best = (1e9, w / 2, h / 2) if hint is None else (1e9, hint[0] / 2, hint[1] / 2)
    for step in ((12, 4, 1.5, .5) if hint is None else (1.5, .5, .2)):
        b = best; rng = np.arange(-4, 5) if step == 12 else np.arange(-3, 4)
        for dy in rng:
            for dx in rng:
                e = spread(I, M, (b[1] + dx * step, b[2] + dy * step), axis)
                if e < best[0]: best = (e, b[1] + dx * step, b[2] + dy * step)
    return best[1] * 2, best[2] * 2, best[0]
def carry(I, M, c, axis):  # continue each ring round, or each ray inward, from the nearest painted part of it
    P, K, R = polar(I, M.astype(float), c); nt = P.shape[1]; Q = P.copy()
    if axis == 1: P3, K3 = np.concatenate([P, P, P], 1), np.concatenate([K, K, K], 1)
    else: P3, K3 = P, K
    n = K3.shape[axis]; idx = np.arange(n).reshape((1, n) if axis == 1 else (n, 1)); lo = np.maximum.accumulate(np.where(K3, idx, -10**6), axis); hi = np.flip(np.minimum.accumulate(np.flip(np.where(K3, idx, 10**6), axis), axis), axis)
    a, b = idx - lo, hi - idx
    def tri(d, m): d = np.mod(d, 2 * m); return np.where(d < m, d, 2 * m - d)
    m = 60 if axis == 1 else 5; ia, ib = np.clip(lo - tri(a, m), 0, n - 1), np.clip(hi + tri(b, m), 0, n - 1)
    ia, ib = np.where(np.take_along_axis(K3, ia, axis), ia, np.clip(lo, 0, n - 1)), np.where(np.take_along_axis(K3, ib, axis), ib, np.clip(hi, 0, n - 1))
    wa = np.where(a > 10**5, 0, 1 / (a + 1.) ** 2) if axis == 1 else np.where((a < 10**5) & (b > 10**5), 1., 0.); wb = np.where(b > 10**5, 0, 1 / (b + 1.) ** 2); z = wa + wb
    va, vb = np.take_along_axis(P3, ia[..., None], axis), np.take_along_axis(P3, ib[..., None], axis); F = (va * wa[..., None] + vb * wb[..., None]) / np.maximum(z, 1e-12)[..., None]; good = z > 0
    if axis == 1:
        F, good = F[:, nt:2 * nt], good[:, nt:2 * nt]; r_ok = good.any(1)
        if not r_ok.all(): src = nd.distance_transform_edt(~r_ok, return_distances=False, return_indices=True)[0]; F = F[src]; good[:] = True
    h, w = M.shape; y, x = np.mgrid[0:h, 0:w]; dx, dy = x - c[0], y - c[1]; r = np.hypot(dx, dy); t = np.mod(np.arctan2(dy, dx), 2 * np.pi) * nt / (2 * np.pi)
    return np.dstack([nd.map_coordinates(F[..., q], [r, t], order=1, mode='grid-wrap') for q in range(3)]), nd.map_coordinates(good.astype(float), [r, t], order=0, mode='grid-wrap') > .5
def shifts(Dt, M, need, near):  # which whole pieces of the painted ground, moved across, continue what is around the gap (quarter size)
    h, w = M.shape; sh = (h * 2, w * 2); f = lambda a: np.fft.rfft2(a, sh); corr = lambda a, b: np.fft.irfft2(np.conj(a) * b, sh)
    Mf = M.astype(float); FM = f(Mf); left = need.copy(); got = []; lab = np.zeros((h, w), int)
    T = near.astype(float); FT = f(T); E = corr(f(T * (Dt ** 2).sum(2)), FM) + corr(FT, f(Mf * (Dt ** 2).sum(2)))
    for c in range(3): E -= 2 * corr(f(T * Dt[..., c]), f(Mf * Dt[..., c]))
    N = corr(FT, FM); base = float((T * (Dt ** 2).sum(2)).sum() / max(T.sum(), 1)); sy = np.fft.fftfreq(sh[0], 1 / sh[0]).astype(int)[:, None]; sx = np.fft.fftfreq(sh[1], 1 / sh[1]).astype(int)[None, :]
    for _ in range(10):
        L = left.sum()
        if L < need.sum() * .002 + 4: break
        C = corr(f(left.astype(float)), FM) / L; score = np.where((N > .12 * T.sum()) & (C > .05) & (sy ** 2 + sx ** 2 > 60), (np.maximum(E, 0) / np.maximum(N, 1) + base * .35) / np.clip(C, .05, 1) ** .8, np.inf); i = np.unravel_index(np.argmin(score), score.shape)
        if not np.isfinite(score[i]): break
        dy, dx = int(np.broadcast_to(sy, score.shape)[i]), int(np.broadcast_to(sx, score.shape)[i]); y, x = np.nonzero(left); Y, X = y + dy, x + dx; ok = (Y >= 0) & (X >= 0) & (Y < h) & (X < w); y, x, Y, X = y[ok], x[ok], Y[ok], X[ok]; ok = M[Y, X]; got.append((dy, dx)); lab[y[ok], x[ok]] = len(got); left[y[ok], x[ok]] = False
    return got, lab, left
def tiles(Dt, M, need):  # a repeating pattern: block by block from the painted side, each one the piece that lines up best with what is already there
    h, w = M.shape; sh = (h * 2, w * 2); f = lambda a: np.fft.rfft2(a, sh); corr = lambda a, b: np.fft.irfft2(np.conj(a) * b, sh); FM = f(M.astype(float)); FD = [f(M * Dt[..., c]) for c in range(3)]; FD2 = f(M * (Dt ** 2).sum(2))
    cur, know = Dt * M[..., None], M.copy(); lab = np.zeros((h, w), int); got = []; sy = np.fft.fftfreq(sh[0], 1 / sh[0]).astype(int)[:, None]; sx = np.fft.fftfreq(sh[1], 1 / sh[1]).astype(int)[None, :]; b = 26
    cells = [(y, x) for y in range(0, h, b) for x in range(0, w, b)]; cells = [c for c in cells if need[c[0]:c[0] + b, c[1]:c[1] + b].any()]
    while cells:
        kd = nd.uniform_filter(know.astype(float), 3 * b, mode='constant'); cells.sort(key=lambda c: -kd[min(h - 1, c[0] + b // 2), min(w - 1, c[1] + b // 2)]); y, x = cells.pop(0); blk = np.zeros((h, w), bool); blk[y:y + b, x:x + b] = True; blk &= need & (lab == 0)
        if not blk.any(): continue
        T = (know & (nd.distance_transform_edt(~blk) <= 26)).astype(float); E = corr(f(T * (cur ** 2).sum(2)), FM) + corr(f(T), FD2)
        for c in range(3): E -= 2 * corr(f(T * cur[..., c]), FD[c])
        N = corr(f(T), FM); C = corr(f(blk.astype(float)), FM) / blk.sum(); sc = np.where((C > .97) & (N > .35 * T.sum()) & (sy ** 2 + sx ** 2 > 60), np.maximum(E, 0) / np.maximum(N, 1), np.inf); i = np.unravel_index(np.argmin(sc), sc.shape)
        if not np.isfinite(sc[i]): sc = np.where((C > .6) & (sy ** 2 + sx ** 2 > 60), np.maximum(E, 0) / np.maximum(N, 1), np.inf); i = np.unravel_index(np.argmin(sc), sc.shape)
        if not np.isfinite(sc[i]): continue
        dy, dx = int(np.broadcast_to(sy, sc.shape)[i]), int(np.broadcast_to(sx, sc.shape)[i]); yy, xx = np.nonzero(blk); Y, X = yy + dy, xx + dx; ok = (Y >= 0) & (X >= 0) & (Y < h) & (X < w); yy, xx, Y, X = yy[ok], xx[ok], Y[ok], X[ok]; ok = M[Y, X]; yy, xx, Y, X = yy[ok], xx[ok], Y[ok], X[ok]; got.append((dy, dx)); lab[yy, xx] = len(got); cur[yy, xx] = Dt[Y, X]; know[yy, xx] = True
    return got, lab, need & (lab == 0)
def draw(pid):
    nm = names[pid]; p = dict(plan[pid]); p.update(HAND.get(nm, {})); src = Image.open(f'{D}/orig/{pid}').convert('RGB'); al = Image.open(f'{D}/cut/{pid}.png').convert('RGBA').getchannel('A')
    if src.width > 1536: src = src.resize((1536, round(1536 * src.height / src.width)), Image.LANCZOS)
    W, H = src.size; full = np.asarray(src, np.float32); fa = np.asarray(al.resize((W, H), Image.BICUBIC), np.float32) / 255; bl, bt, br, bb = p.get('box') or (0, 0, 0, 0); u = W / 896
    x0, y0, x1, y1 = round(bl * W), round(bt * H), W - round(br * W), H - round(bb * H); OW, OH = W, round(W * (y1 - y0) / (x1 - x0)) if not p.get('cut') else H
    if p.get('cut'): s = max(OW / (x1 - x0), OH / (y1 - y0)); cw, ch = OW / s, OH / s; x0 = int(x0 + (x1 - x0 - cw) / 2); y0 = int(y0 + (y1 - y0 - ch) / 2); x1, y1 = int(x0 + cw), int(y0 + ch)
    I = full[y0:y1, x0:x1]; A = fa[y0:y1, x0:x1]
    if (x1 - x0, y1 - y0) != (OW, OH): I, A = np.clip(size(I, OW, OH), 0, 255), np.clip(size(A, OW, OH, Image.BILINEAR), 0, 1)
    zoom = nm in ZOOM; F, FA = (full, fa) if p.get('cut') else (I, A)
    if nm == 'Kamala Khan': X = np.arange(F.shape[1])[None, :] < F.shape[1] * .34; FA = np.where(nd.binary_dilation((F.min(2) > 170) & X, iterations=2), 0, FA)
    if p.get('cut'): a = np.clip((nd.gaussian_filter(FA, 2.0 * u) - .55) / .35, 0, 1)
    else:
        soft = np.clip((nd.gaussian_filter(FA, 1.2 * u) - .35) / .5, 0, 1); d = nd.distance_transform_edt(FA < .5); a = np.maximum(soft, 0 if nm in TIGHT else 1 - smooth(d, 3 * u, 12 * u))
    fw, fh = round(F.shape[1] * p['k']), round(F.shape[0] * p['k']); lx, ty = round(p['tx'] * OW), max(OH - fh, round(p['ty'] * OH)) if not p.get('cut') else round(p['ty'] * OH)
    big, ba, bs = np.clip(size(F, fw, fh), 0, 255), np.clip(size(a, fw, fh, Image.BICUBIC), 0, 1), None
    def place(v, fill=0.): o = np.full((OH, OW) + v.shape[2:], fill, np.float32); sx, sy = max(0, -lx), max(0, -ty); dx, dy = max(0, lx), max(0, ty); hh, ww = min(fh - sy, OH - dy), min(fw - sx, OW - dx); o[dy:dy + hh, dx:dx + ww] = v[sy:sy + hh, sx:sx + ww]; return o
    note = ''
    if zoom: out = place(big); assert lx <= 0 and ty <= 0 and lx + fw >= OW and ty + fh >= OH, nm
    else:
        hole = nd.distance_transform_edt(A < .04) <= 15 * u; al2 = place(ba); move = nm in TRAVEL
        if nm == 'Cyclops': hole |= nd.binary_dilation(I[..., 2] > 62, iterations=6)
        M = ~hole; need = hole & (al2 < .97)
        if move:
            inside = place(np.ones((fh, fw), np.float32)) > .5; M = inside & (place(np.clip(size(hole.astype(np.float32), fw, fh, Image.BILINEAR), 0, 1)) < .02); I = place(big); hole = ~inside; need = hole
        q = lambda v: size(v, OW // 4, OH // 4, Image.BOX); I4 = q(I); M4 = (q(M.astype(np.float32)) > .99); L4 = low(I4, M4.astype(np.float32)); L = size(L4, OW, OH, Image.BICUBIC)
        if nm in COLS:  # a plain or split ground: every column carries on upwards from its own paint
            yy = np.arange(OH)[:, None]; first = np.where(M.any(0), M.argmax(0), 0); m = 46 * u; dd = np.mod(first[None, :] - yy, 2 * m); src_y = np.clip(first[None, :] + np.where(dd < m, dd, 2 * m - dd), 0, OH - 1).astype(int); xx = np.broadcast_to(np.arange(OW)[None, :], src_y.shape); ok = M[src_y, xx]; base = np.broadcast_to(np.minimum(first[None, :] + 1, OH - 1), src_y.shape); fill = np.where(ok[..., None], I[src_y, xx], I[base, xx]); good = M.any(0) & (first < ty + 70 * u); gi = np.nonzero(good)[0]; bad = np.nonzero(~good)[0]; fill = fill.astype(np.float32); j = np.clip(np.searchsorted(gi, bad), 1, len(gi) - 1); l0, r0 = gi[j - 1], gi[j]; wr = np.clip((bad - l0) / np.maximum(r0 - l0, 1), 0, 1)[None, :, None]; fill[:, bad] = fill[:, l0] * (1 - wr) + fill[:, r0] * wr; note = f'columns, {len(bad)} bridged'; shade = 0
        elif nm in RINGS or nm in RAYS:
            ax = 1 if nm in RINGS else 0; hint = HINT.get(nm); hint = hint and ((hint[0] * p['k'] + p['tx']) * OW / 4, hint[1] * p['k'] * OH / 4 + ty / 4) if move else hint and (hint[0] * OW / 4, hint[1] * OH / 4); cx, cy, e = centre(I4, M4.astype(np.float32), ax, hint); fill, good = carry(I, M, (cx * 4 + 1.5, cy * 4 + 1.5), ax); fill = np.where(good[..., None], fill, L); note = f'centre {cx * 4 / OW:.2f},{cy * 4 / OH:.2f} spread {e:.0f}'; shade = 0
        else:
            Dt = I4 - L4; n4 = q(need.astype(np.float32)) > .01; near = M4 & (nd.distance_transform_edt(~(n4)) <= (44 if move else 14)); got, lab, left = tiles(Dt, M4, n4) if move else shifts(Dt * M4[..., None], M4, n4, near); LAB = np.kron(lab, np.ones((4, 4), int)); LAB = np.pad(LAB, ((0, max(0, OH - LAB.shape[0])), (0, max(0, OW - LAB.shape[1]))), 'edge')[:OH, :OW]
            full_d = I - L; num, den = np.zeros_like(I), np.full((OH, OW), 1e-6, np.float32)
            for i, (dy, dx) in enumerate(got, 1):
                w = nd.gaussian_filter((LAB == i).astype(np.float32), (2.5 if move else 5) * u); sh = lambda v: nd.shift(v, (-dy * 4, -dx * 4) + ((0,) if v.ndim == 3 else ()), order=0, cval=0); w = w * (sh(M.astype(np.float32)) > .5); num += sh(full_d) * w[..., None]; den += w
            fill = L + num / den[..., None] * np.clip(den * 4, 0, 1)[..., None]; note = f'{len(got)} pieces, {left.sum() / max(1, n4.sum()) * 100:.0f}% plain'; shade = 1
        k = np.clip(nd.distance_transform_edt(~hole) / ((14 if move else 6) * u), 0, 1); k = (np.maximum(k, al2) if move else k)[..., None]; plate = np.where(hole[..., None], fill, I * k + fill * (1 - k))
        if move: al2 = al2 * 0
        out = plate * (1 - al2[..., None]); fg = place(big)
        if shade and not p.get('cut'):  # the thin rim of ground that travels with the figure takes the colour of where it lands
            tight = place(np.clip(size(soft, fw, fh, Image.BICUBIC), 0, 1)); Lm = place(size(L, fw, fh, Image.BILINEAR)); fg = fg + (L - Lm) * (1 - tight)[..., None]
        out = out + fg * al2[..., None]
        if '--plate' in sys.argv: Image.fromarray(np.clip(plate, 0, 255).astype(np.uint8)).save(f'{D}/out/{pid}.plate.png')
    # back to the painting's own proportions, and where every point of the old picture now sits
    want = min(OH, round(OW * H / W)); cut0 = round((OH - want) * p.get('crop', .5)); out = out[cut0:cut0 + want]
    fx0, fy0, fw0, fh0 = (0, 0, W, H) if p.get('cut') else (x0, y0, x1 - x0, y1 - y0); ax, ay = W / fw0 * fw / OW, H / fh0 * fh / want
    geo = dict(ax=ax, bx=lx / OW - fx0 / fw0 * fw / OW, ay=ay, by=(ty - cut0) / want - fy0 / fh0 * fh / want, w=OW, h=want); json.dump(geo, open(f'{D}/geo/{pid}.json', 'w'))
    Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8)).save(f'{D}/out/{pid}.png'); return f'{nm}: {note}'
def safe(i):
    try: return draw(i)
    except Exception as e: return f'FAILED {names[i]} {type(e).__name__} {e}'
if __name__ == '__main__':
    only = [a for a in sys.argv[2:] if not a.startswith('--')]; ids = [byname.get(a, a) for a in only] or [i for i in plan if names[i] != 'Tony Tony Chopper']
    with Pool(5) as pool:
        for r in pool.imap_unordered(safe, ids): print(r, flush=True)
