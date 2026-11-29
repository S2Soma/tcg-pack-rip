#!/usr/bin/env python3
"""Nhúng ảnh bìa pack/hộp vào js/covers.js dạng data URL.

WebGL không được dùng ảnh tải từ file:// làm texture (bị coi là khác nguồn),
nên ảnh bìa được nhúng thẳng vào JS. Chạy lại khi đổi ảnh bìa:
    python3 tools/build_covers.py
"""
import base64
import io
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COVERS = ['a01', 'a02', 'b01', 'b02', 'c01', 'c08', 'd03', 'd18', 'e12', 'e37']
SIZE = 384


def main():
    parts = []
    for cid in COVERS:
        im = Image.open(os.path.join(ROOT, 'assets', 'cards', cid + '.webp')).convert('RGB')
        im = im.resize((SIZE, SIZE), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, 'JPEG', quality=84, optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode('ascii')
        parts.append(f"  {cid}: 'data:image/jpeg;base64,{b64}'")
    out = "// Tự sinh bởi tools/build_covers.py – không sửa tay\n'use strict';\nconst COVER_DATA = {\n" + ",\n".join(parts) + "\n};\n"
    with open(os.path.join(ROOT, 'js', 'covers.js'), 'w', encoding='utf-8') as f:
        f.write(out)
    print('js/covers.js', len(out) // 1024, 'KB')


if __name__ == '__main__':
    main()
