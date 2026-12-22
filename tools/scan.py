import re, subprocess, sys, os
pats = sys.argv[2]
rx = re.compile(pats, re.I)
repo = sys.argv[1]
files = subprocess.run(['git','-C',repo,'ls-files'],capture_output=True,text=True).stdout.split('\n')
for f in files:
    p=os.path.join(repo,f)
    if not f or not os.path.isfile(p) or f.endswith('package-lock.json'): continue
    try: data=open(p,encoding='utf-8',errors='ignore').read()
    except: continue
    for m in rx.finditer(data):
        s=max(0,m.start()-70); e=min(len(data),m.end()+70)
        ctx=data[s:e]
        # skip base64-ish context
        a=m.start()
        while a>0 and re.match(r'[A-Za-z0-9+/=]',data[a-1]): a-=1
        b=m.end()
        while b<len(data) and re.match(r'[A-Za-z0-9+/=]',data[b]): b+=1
        if b-a>40: continue
        if len(data)-data.rfind(chr(10),0,m.start())>0 and (data.find(chr(10),m.end()) - data.rfind(chr(10),0,m.start()))>2000 and f.endswith(('.html','.js')) and os.environ.get('NOMIN'): continue
        line=data.count('\n',0,m.start())+1
        print(f"{f}:{line}: ...{ctx.replace(chr(10),' ')}...")
