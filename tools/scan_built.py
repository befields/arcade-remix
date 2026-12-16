# Decode base64 data: URIs and gzip/H4sI blobs inside built HTML files; grep the decoded text.
import re, sys, base64, gzip, zlib
rx = re.compile(sys.argv[1], re.I)
total = 0
for path in sys.argv[2:]:
    data = open(path, encoding='utf-8', errors='ignore').read()
    blobs = [('plain', data)]
    for m in re.finditer(r'(?:data:[\w/+.-]+;base64,|")((?:H4sI|PD94|PHN2|[A-Za-z0-9+/]{4})[A-Za-z0-9+/=]{200,})', data):
        b = m.group(1)
        try: raw = base64.b64decode(b + '=' * (-len(b) % 4))
        except Exception: continue
        if raw[:2] == b'\x1f\x8b':
            try: raw = gzip.decompress(raw)
            except Exception: pass
        blobs.append((f'b64@{m.start()}', raw.decode('latin-1')))
    hits = {}
    for name, txt in blobs:
        for h in rx.finditer(txt):
            ctx = txt[max(0, h.start()-50):h.end()+50]
            if re.search(r'[A-Za-z0-9+/]{50,}', ctx) and name == 'plain': continue
            key = re.sub(r'\s+', ' ', ctx)
            hits.setdefault(key, name)
    total += len(hits)
    print(f'== {path}: {len(blobs)-1} blobs, {len(hits)} hits')
    for k, n in list(hits.items())[:25]:
        print(f'  [{n}] ...{k}...'.encode('ascii', 'replace').decode()[:240])
sys.exit(1 if total else 0)  # non-zero when anything matched, so CI fails on a hit
