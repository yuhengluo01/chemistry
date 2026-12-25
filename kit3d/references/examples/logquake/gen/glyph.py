import json
from fontTools.ttLib import TTCollection
from fontTools.pens.recordingPen import RecordingPen
f=TTCollection('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc').fonts[2]
gs=f.getGlyphSet();cm=f.getBestCmap();o={}
for c in '0123456789+×=.lgM级对数倍乘加':
    n=cm[ord(c)];p=RecordingPen();gs[n].draw(p);L=[]
    for op,a in p.value:
        L.append([{'moveTo':'m','lineTo':'l','curveTo':'c','qCurveTo':'q','closePath':'z','endPath':'z'}[op],*[round(v/1000,4) for q in a for v in q]])
    o[c]=[gs[n].width/1000,L]
json.dump(o,open('../glyph.json','w'),separators=(',',':'),ensure_ascii=False);print({k:v[0] for k,v in o.items()})
