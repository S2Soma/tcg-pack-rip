#!/usr/bin/env python3
"""Ghép nhân vật đã tách nền (PNG trong suốt) lên phông bối cảnh làm ảnh thẻ.

python3 tools/compose_cutouts.py   (chạy từ thư mục TCG-Game, sau crop_art.py)
"""
import os
from PIL import Image, ImageFilter, ImageDraw, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art_src', 'new2')
OUT = os.path.join(ROOT, 'assets', 'cards')

# id thẻ: (file nhân vật, ảnh nền đã cắt trong assets/cards, màu ám, kiểu) – full = ảnh dọc 5:7 toàn thân
JOBS = {
    'a21': ('n01.png', 'sa4', (120, 170, 230), 'bust'),   # nữ kỵ sĩ – hồ băng
    'a22': ('n02.png', 'sa3', (200, 40, 60), 'bust'),     # roi gai – núi lửa
    'a23': ('n05.png', 'sa1', (150, 40, 70), 'bust'),     # ma cà rồng tóc vàng – lâu đài
    'b20': ('n03.png', None, (90, 50, 140), 'bust'),      # Selene – phòng tối tím
    'bs4': ('n04.png', None, (110, 40, 120), 'full'),     # Selene – full-art
}


def backdrop(bg_id, tint, size):
    w, h = size
    if bg_id:
        bg = Image.open(os.path.join(OUT, bg_id + '.webp')).convert('RGB')
        s = max(w / bg.width, h / bg.height)
        bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1), Image.LANCZOS)
        bg = bg.crop(((bg.width - w) // 2, (bg.height - h) // 2, (bg.width - w) // 2 + w, (bg.height - h) // 2 + h))
        bg = bg.filter(ImageFilter.GaussianBlur(3))
        bg = ImageEnhance.Brightness(bg).enhance(0.78)
    else:
        # phông đêm: gradient + đốm sáng bokeh
        bg = Image.new('RGB', (w, h))
        px = bg.load()
        for y in range(h):
            for x in range(w):
                d = ((x - w * 0.5) ** 2 + (y - h * 0.35) ** 2) ** 0.5 / (0.8 * max(w, h))
                k = max(0.0, 1 - d)
                px[x, y] = tuple(int(10 + c * 0.55 * k) for c in tint)
        dr = ImageDraw.Draw(bg, 'RGBA')
        import random
        rnd = random.Random(7)
        for _ in range(38):
            r = rnd.randint(6, 34)
            x, y = rnd.randint(0, w), rnd.randint(0, int(h * 0.8))
            col = (min(255, tint[0] + 120), min(255, tint[1] + 90), min(255, tint[2] + 120), rnd.randint(25, 70))
            dr.ellipse([x - r, y - r, x + r, y + r], fill=col)
        bg = bg.filter(ImageFilter.GaussianBlur(2))
    # ám màu + vignette
    ov = Image.new('RGB', (w, h), tint)
    bg = Image.blend(bg, ov, 0.18)
    vig = Image.new('L', (w, h), 0)
    ImageDraw.Draw(vig).ellipse([-w * 0.25, -h * 0.2, w * 1.25, h * 1.2], fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(w // 6))
    dark = Image.new('RGB', (w, h), (8, 6, 12))
    return Image.composite(bg, dark, vig)


def main():
    for cid, (fn, bg_id, tint, mode) in JOBS.items():
        fig = Image.open(os.path.join(SRC, fn)).convert('RGBA')
        fig = fig.crop(fig.split()[3].point(lambda v: 255 if v > 90 else 0).getbbox())
        if mode == 'full':
            W, H = 640, 896
            canvas = backdrop(bg_id, tint, (W, H)).convert('RGBA')
            s = min((H * 0.97) / fig.height, (W * 0.98) / fig.width)
            f = fig.resize((int(fig.width * s), int(fig.height * s)), Image.LANCZOS)
            x, y = (W - f.width) // 2, H - f.height
        else:
            W = H = 640
            canvas = backdrop(bg_id, tint, (W, H)).convert('RGBA')
            # lấy phần đầu → hông (khoảng 55% chiều cao nhân vật)
            top = fig.crop((0, 0, fig.width, int(fig.height * 0.56)))
            s = (H * 1.0) / top.height  # theo chiều cao; phần thừa hai bên (roi, áo choàng) được cắt bớt
            f = top.resize((int(top.width * s), int(top.height * s)), Image.LANCZOS)
            x, y = (W - f.width) // 2, H - f.height + int(H * 0.02)
        # viền sáng nhẹ quanh nhân vật
        glow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        a = f.split()[3].filter(ImageFilter.GaussianBlur(10))
        g = Image.new('RGBA', f.size, tint + (0,))
        g.putalpha(a.point(lambda v: int(v * 0.55)))
        glow.alpha_composite(g, (x, y))
        canvas.alpha_composite(glow)
        canvas.alpha_composite(f, (x, y))
        canvas.convert('RGB').save(os.path.join(OUT, cid + '.webp'), 'WEBP', quality=86, method=6)
        print(cid, mode)


if __name__ == '__main__':
    main()
