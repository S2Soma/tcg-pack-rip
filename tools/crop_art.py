#!/usr/bin/env python3
"""Cắt ảnh lưới 2x2 từ Gemini thành ảnh từng nhân vật (webp) cho game.

Cách dùng:  python3 tools/crop_art.py   (chạy từ thư mục TCG-Game)
Chỉ dùng Pillow, không gọi mạng.
"""
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art_src')
OUT = os.path.join(ROOT, 'assets', 'cards')

# lưới -> id thẻ theo thứ tự TL, TR, BL, BR
GRIDS = {
    'A_grid1.png': ['a01', 'a02', 'a03', 'a04'],
    'A_grid2.png': ['a05', 'a06', 'a07', 'a08'],
    'A_grid3.png': ['a09', 'a10', 'a11', 'a12'],
    # B_grid1 ô dưới-trái (Rei bản đầu) bị bỏ vì robot giống thương hiệu có sẵn
    'B_grid1.png': ['b01', 'b02', None, 'b04'],
    'B_grid2.png': ['b03', 'b05', 'b06', 'b07'],
    'B_grid3.png': ['b08', 'b09', 'b10', 'b11'],
    # đợt 2 (art_src/new2)
    'new2/n06.png': ['a13', 'a14', 'a15', 'a16'],   # Celeste, Vera, Ember, Lumi
    'new2/n07.png': ['a17', 'a18', 'a19', 'a20'],   # Morgana, Sylph, Rhea, Oriana
    'new2/n08.png': ['b12', 'b13', 'b14', 'b15'],   # Vivi, Raven, Jade, Nami
    'new2/n09.png': ['b16', 'b17', 'b18', 'b19'],   # Scarlet, Aya, Lexi, Mei
    'new2/n10.png': ['c01', 'c02', 'c03', 'c04'],   # Marina, Sakura, Coral, Kiki
    'new2/n11.png': ['c05', 'c06', 'c07', 'c08'],   # Pearl, Lola, Nadia, Hoa
    'new2/n12.png': ['c09', 'c10', 'c11', 'c12'],   # Tia, Yuna, Sasha, Amara
    'new2/n22.png': ['ia1', 'ia2', 'ia3', 'ia4'],   # trang bị fantasy
    'new2/n20.png': ['ia5', 'ia6', 'ia7', 'ia8'],
    'new2/n16.png': ['ic1', 'ic2', 'ic3', 'ic4'],   # đồ biển
    'new2/n21.png': ['ic5', 'ic6', 'ic7', 'ic8'],
    'new2/n17.png': ['sa1', 'sa2', 'sa3', 'sa4'],   # bối cảnh fantasy
    'new2/n18.png': ['sc1', 'sc2', 'sc3', 'sc4'],   # bối cảnh mùa hè
    # đợt 3 – bộ Linh Thú (art_src/new3)
    'new3/m02.png': ['d01', 'd02', 'd03', 'id1'],   # dòng Lửa
    'new3/m03.png': ['d04', 'd05', 'd06', 'id2'],   # dòng Nước
    'new3/m01.png': ['d07', 'd08', 'd09', 'id3'],   # dòng Cỏ
    'new3/m04.png': ['d10', 'd11', 'd12', 'id4'],   # dòng Sấm
    'new3/m05.png': ['d13', 'd14', 'd15', 'id5'],   # dòng Băng
    'new3/m06.png': ['d16', 'd17', 'd18', 'id6'],   # dòng Bóng đêm
    'new3/m07.png': ['d19', 'd20', 'd21', 'd22'],   # linh thú đơn
    'new3/m08.png': ['sd1', 'sd2', 'sd3', 'sd4'],   # bối cảnh
}
SECRETS = {
    'SEC_lyra.png': 'as1', 'SEC_seraphine.png': 'as2',
    'SEC_akane.png': 'bs1', 'SEC_yuki.png': 'bs2',
    'new2/n13.png': 'as3', 'new2/n14.png': 'bs3', 'new2/n15.png': 'cs1', 'new2/n19.png': 'cs2',
    'new3/m09.png': 'ds1',
}
CARD_PX = 640


def is_white(px):
    return px[0] > 232 and px[1] > 232 and px[2] > 232


def find_gutter(img, axis):
    """Tìm dải trắng gần giữa ảnh (axis 0 = cột dọc, 1 = hàng ngang)."""
    w, h = img.size
    n = w if axis == 0 else h
    other = h if axis == 0 else w
    px = img.load()
    best = None
    lo, hi = int(n * 0.38), int(n * 0.62)
    run = []
    runs = []
    for i in range(lo, hi):
        white = 0
        samples = 0
        for j in range(int(other * 0.05), int(other * 0.95), 7):
            p = px[i, j] if axis == 0 else px[j, i]
            samples += 1
            if is_white(p):
                white += 1
        if white / samples > 0.9:
            run.append(i)
        else:
            if run:
                runs.append(run)
            run = []
    if run:
        runs.append(run)
    if runs:
        best = max(runs, key=len)
        return best[0], best[-1]
    return n // 2, n // 2


def trim_white(im):
    """Cắt viền trắng còn sót ở mép."""
    rgb = im.convert('RGB')
    w, h = rgb.size
    px = rgb.load()

    def col_white(x):
        return sum(is_white(px[x, y]) for y in range(0, h, 5)) / len(range(0, h, 5)) > 0.6

    def row_white(y):
        return sum(is_white(px[x, y]) for x in range(0, w, 5)) / len(range(0, w, 5)) > 0.6

    l, r, t, b = 0, w - 1, 0, h - 1
    while l < w // 4 and col_white(l):
        l += 1
    while r > w * 3 // 4 and col_white(r):
        r -= 1
    while t < h // 4 and row_white(t):
        t += 1
    while b > h * 3 // 4 and row_white(b):
        b -= 1
    pad = 4  # bỏ thêm vài px để sạch viền
    return im.crop((l + pad, t + pad, r - pad + 1, b - pad + 1))


def square(im):
    w, h = im.size
    s = min(w, h)
    return im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))


def main():
    os.makedirs(OUT, exist_ok=True)
    done = []
    for fn, ids in GRIDS.items():
        p = os.path.join(SRC, fn)
        if not os.path.exists(p):
            print('bỏ qua (chưa có):', fn)
            continue
        img = Image.open(p).convert('RGB')
        w, h = img.size
        gx0, gx1 = find_gutter(img, 0)
        gy0, gy1 = find_gutter(img, 1)
        boxes = [
            (0, 0, gx0, gy0), (gx1 + 1, 0, w, gy0),
            (0, gy1 + 1, gx0, h), (gx1 + 1, gy1 + 1, w, h),
        ]
        for k, (cid, box) in enumerate(zip(ids, boxes)):
            if cid is None:
                continue
            t = trim_white(img.crop(box))
            m = int(min(t.size) * 0.03)
            # ô dưới-phải có logo ngôi sao của Gemini ở góc: cắt sâu hơn
            t = t.crop((m, m, t.width - m - (int(t.width * 0.05) if k == 3 else 0), t.height - m - (int(t.height * 0.05) if k == 3 else 0)))
            tile = square(t).resize((CARD_PX, CARD_PX), Image.LANCZOS)
            tile.save(os.path.join(OUT, cid + '.webp'), 'WEBP', quality=86, method=6)
            done.append(cid)
        print(fn, 'gutter x', (gx0, gx1), 'y', (gy0, gy1))
    for fn, cid in SECRETS.items():
        p = os.path.join(SRC, fn)
        if not os.path.exists(p):
            print('bỏ qua (chưa có):', fn)
            continue
        img = Image.open(p).convert('RGB')
        w, h = img.size
        # đưa về tỉ lệ thẻ 5:7
        tw = w
        th = int(w * 1.4)
        if th > h:
            th = h
            tw = int(h / 1.4)
        top = max(0, (h - th) // 3)
        img = img.crop(((w - tw) // 2, top, (w - tw) // 2 + tw, top + th)).resize((640, 896), Image.LANCZOS)
        img.save(os.path.join(OUT, cid + '.webp'), 'WEBP', quality=86, method=6)
        done.append(cid)
    print('xong:', ' '.join(done))


if __name__ == '__main__':
    sys.exit(main())
