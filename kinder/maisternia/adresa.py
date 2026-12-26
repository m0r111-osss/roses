"""adresa.py: гарна адреса .../roses/skoro-razom/ для тієї самої сторінки. Файли лежать у kinder, тут лише вхід.
Запускати щоразу, коли міняється kinder/index.html."""
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); s = open(os.path.join(R, 'kinder', 'index.html'), encoding='utf8').read(); a = '<meta charset="utf-8">\n'
assert s.count(a) == 1 and '<base' not in s; os.makedirs(os.path.join(R, 'skoro-razom'), exist_ok=True)
open(os.path.join(R, 'skoro-razom', 'index.html'), 'w', encoding='utf8').write(s.replace(a, a + '<base href="../kinder/">\n'))
