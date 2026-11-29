"""Gắn ?v=<phiên bản> vào css/js trong index.html để trình duyệt luôn tải bản mới sau mỗi lần cập nhật."""
import re, sys, time
p = 'index.html'
v = sys.argv[1] if len(sys.argv) > 1 else time.strftime('%Y%m%d%H%M')
s = open(p, encoding='utf-8').read()
s = re.sub(r'((?:href|src)="(?:css|js)/[^"?]+\.(?:css|js))(?:\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', s)
open(p, 'w', encoding='utf-8').write(s)
print('version', v)
