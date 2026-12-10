import json, re

levels = json.load(open('levels.json'))


def q(s):
    return "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"


arr = "[\n"
for L in levels:
    arr += "  { chapter:%s, name:%s, par:%d, tip:%s, map:[\n" % (
        q(L['chapter']), q(L['name']), L['par'], q(L.get('tip', '')))
    for row in L['map']:
        arr += "    %s,\n" % q(row)
    arr += "  ]},\n"
arr += "]"

p2 = open('src/p2.js').read()
start_tag = '/*LEVELS_START*/'
end_tag = '/*LEVELS_END*/'
i = p2.index(start_tag) + len(start_tag)
j = p2.index(end_tag)
p2 = p2[:i] + '\n' + arr + '\n' + p2[j:]

out = (open('src/p1.html').read() + p2 + open('src/p3.js').read()
       + open('src/p4.js').read() + open('src/p5.js').read())
open('index.html', 'w').write(out)
print('built index.html', len(out), 'bytes,', len(levels), 'levels')
