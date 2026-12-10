import json, re
levels = json.load(open('levels.json'))
def q(s): return "'" + s.replace("\\","\\\\").replace("'","\\'") + "'"
arr = "[\n"
for L in levels:
    arr += "  { name:%s, par:%d, map:[\n" % (q(L['name']), L['par'])
    for row in L['map']:
        arr += "    %s,\n" % q(row)
    arr += "  ]},\n"
arr += "]"
p2 = open('src/p2.js').read()
p2 = re.sub(r"const LEVELS = \[.*?\n\];", "const LEVELS = " + arr + ";", p2, flags=re.S)
out = open('src/p1.html').read() + p2 + open('src/p3.js').read() + open('src/p4.js').read() + open('src/p5.js').read()
open('index.html','w').write(out)
print('built index.html', len(out), 'bytes')
