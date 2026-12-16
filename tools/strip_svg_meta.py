"""Remove <metadata>...</metadata> (XMP) from SVG files and from base64 SVG data inside text files.
Only the metadata element is removed; paths, colours and geometry are left byte-for-byte as they were."""
import re, sys, base64
META = re.compile(rb'\s*<metadata\b[\s\S]*?</metadata\s*>', re.I)
B64 = re.compile(r'(?<![A-Za-z0-9+/])((?:PD94|PHN2)[A-Za-z0-9+/]{100,}={0,2})')
def clean_svg(raw: bytes) -> bytes:
    return META.sub(b'', raw)
for path in sys.argv[1:]:
    raw = open(path, 'rb').read()
    if path.endswith('.svg'):
        new = clean_svg(raw); n = int(new != raw)
    else:
        txt = raw.decode('utf-8'); n = 0
        def rep(m):
            global n
            b = m.group(1)
            try: svg = base64.b64decode(b + '=' * (-len(b) % 4))
            except Exception: return b
            c = clean_svg(svg)
            if c == svg: return b
            n += 1
            return base64.b64encode(c).decode()
        new = B64.sub(rep, txt).encode('utf-8')
    if new != raw: open(path, 'wb').write(new)
    print(f'{path}: {n} SVG(s) cleaned, {len(raw)-len(new)} bytes removed')
