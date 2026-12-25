
import json
d='./ep/co2/'
t=json.load(open(d+'tank.json'));o=[]
for i in range(5):
    f=next(k for k in range(len(t)) if t[k][i][0]>.30)
    o.append(max(f,(o[-1]+4) if o else 0))
b=json.load(open(d+'bell.json'));json.dump({'tout':o,'bout':[round(q*15,1) for q in b['out']]},open(d+'lvl.json','w'));print(open(d+'lvl.json').read())
