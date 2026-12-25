import sys,json;sys.path.insert(0,'kit')
from mixlib import *
m=Mix('logquake');R=np.random.default_rng(9)
P2=2*np.pi
# ---- extra voices
def rumble(d,f=95,s=1.): t=T(d);return (lp(nz(d),f)*3.2+bp(nz(d),40,220)*.9)*(.75+.25*np.sin(P2*3.1*t+np.sin(t*5)))*s
def marble(f=2600,d=.12):
    t=T(d);return sum(np.sin(P2*f*k*t+j)*np.exp(-t*(55+30*j))*a for j,(k,a) in enumerate([(1,.5),(1.83,.3),(2.71,.18)]))+bp(nz(d),2500,9000)*np.exp(-t*260)*.35
def stone(f=170,d=.5):
    t=T(d);return np.sin(P2*np.cumsum(f*.5+f*np.exp(-t*40))/SR)*np.exp(-t*13)*1.1+bp(nz(d),350,2600)*np.exp(-t*38)*1.0+lp(nz(d),260)*np.exp(-t*12)*.8
def clank(f=300,d=1.1):
    t=T(d);return sum(np.sin(P2*f*k*t)*np.exp(-t*(6+3.2*i))*a for i,(k,a) in enumerate([(1,.5),(1.51,.28),(2.76,.30),(4.1,.16),(5.4,.12)]))+bp(nz(d),800,6000)*np.exp(-t*70)*.8+np.sin(P2*np.cumsum(60+90*np.exp(-t*30))/SR)*np.exp(-t*12)*.8
def flap(n=5,d=.2):
    o=np.zeros(int(SR*(d+.08)))
    for k in range(n):
        i=int(k/n*d*SR);q=T(.05);c=bp(nz(.05),900,5200)*np.exp(-q*150)*(.6+.5*(k==n-1));o[i:i+len(c)]+=c
    return o+np.pad(np.sin(P2*240*T(.08))*np.exp(-T(.08)*45),(int(d*SR),0))[:len(o)]*.5
def braam(d=2.6,f=55):
    t=T(d);x=sum(((t*f*k*(1+.003*j))%1-.5) for j,k in enumerate([1,1.005,2,.5,1.5]));return lp(x,900)*np.exp(-t*1.25)*(1-np.exp(-t*60))*.9
def slide(d,a=900,b=4200): t=T(d);return bp(nz(d),a,b)*np.sin(np.pi*t/d)**.6*(.7+.3*np.sin(P2*38*t))
def knock(f=420): t=T(.18);return np.sin(P2*f*t)*np.exp(-t*42)+.5*np.sin(P2*f*2.4*t)*np.exp(-t*70)+bp(nz(.18),600,3000)*np.exp(-t*140)*.6
def glass(f=2100): t=T(.9);return sum(np.sin(P2*f*k*t)*np.exp(-t*(6+5*i))*a for i,(k,a) in enumerate([(1,.4),(2.32,.25),(4.25,.12)]))
def steam(d): t=T(d);return bp(nz(d),2200,11000)*np.exp(-t*2.6)*(1-np.exp(-t*50))
def pen(d,a): t=T(d);return bp(nz(d),1800,6500)*np.abs(np.sin(P2*4.3*t))**.6*a
# ---- 0 hook
m.add(boom(),0.0,.55);m.add(fade(rumble(7.5),.02,.4),0,.16);m.add(fade(fire(7.3,2),.1,.5),.1,.10)
m.add(riser(1.5),5.12,.35);m.add(boom(),6.6,1.0);m.add(braam(2.0,49),6.6,.5);m.add(ign(1.2),6.6,.5)
# ---- balls: real contact list from the rigid body run  [t,count,energy]
H=json.load(open(m.d+'hits.json'));cache=[marble(f) for f in R.uniform(1500,3600,24)];low=[marble(f)for f in R.uniform(500,1000,8)]
for t,n,e in H:
    if t<12.3:
        if e>4:m.add(stone(260,.3),t,min(1.,e/22)*.8);m.add(low[0],t,min(1,e/20)*.6)
        continue
    k=min(n,5 if t<14.3 else 4);g=min(1.,(e/max(n,1))/18)
    for j in range(k):m.add(cache[R.integers(24)] if t<14.3 or R.random()<.6 else low[R.integers(8)],t+R.random()*.008,g*(.42 if t<14.3 else .26))
m.add(whoosh(1.3,120,900),14.35,.2);m.add(riser(.95),14.72,.13)
m.add(boom(),15.76,1.5);t=T(3.4);m.add(rumble(3.4,130)*np.clip(t/.15,0,1)*np.exp(-np.clip(t-1.9,0,9)*2.2),15.7,.55);m.add(bp(nz(3.2),700,5000)*np.clip(T(3.2)/.3,0,1)*np.exp(-np.clip(T(3.2)-1.6,0,9)*2.),15.75,.16)
# ---- stairs vs columns
for i,a in enumerate([20.34,21.74,22.16,22.94,23.36]):m.add(stone(150+22*i),a,.75);m.add(bloop(380+70*i),a+.30,.22)
m.add(whoosh(.7),24.3,.25);m.add(stone(220),24.92,.8);m.add(boom(),25.34,.75);m.add(stone(120),25.36,.6);m.add(whoosh(.45,200,2500),25.2,.4)
m.add(boom(),26.12,1.05);m.add(rumble(1.3,160)*np.linspace(1,.2,int(SR*1.3)),26.12,.6);m.add(whoosh(1.2,200,5000),26.1,.6)
m.add(rumble(1.7,140),27.7,.22);m.add(boom(),29.43,.7)
for i in range(32):m.add(knock(260+15*i),29.45+1.05*(1-(1-i/32)**.5),.32)
m.add(stone(110),30.55,.7);m.add(boom(),31.95,.9)
d=4.05;t=T(d);m.add((rumble(d,170)*.8+np.sin(P2*np.cumsum(60+240*(t/d)**1.6)/SR)*.22+bp(nz(d),300,2600)*.35)*np.sin(np.pi*np.clip(t/d,0,1))**.5,31.95,.42)
for i in range(32):m.add(metal(300+16*i)[:int(.25*SR)],32.1+3.7*(i/32)**.8,.10)
m.add(clank(170),36.0,.7);m.add(ding(660),37.47,.35)
# ---- planet
m.add(whoosh(2.3,80,900),39.0,.3);t=T(2.5);m.add((lp(nz(2.5),160)*2+np.sin(P2*np.cumsum(36+30*(t/2.5)**2)/SR))*(t/2.5)**1.6*np.clip((2.38-t)/.1,0,1),38.95,.26);m.add(boom(),41.4,1.6);m.add(braam(1.9,41),41.4,.75)
# ---- zeros
ZT=[42.95]+[43.5+2.05*((i-1)/17)**.72 for i in range(1,19)]
for i,a in enumerate(ZT):m.add(clank(430-14*i,.7),a,.62-.018*i)
m.add(creak(2.6,120),43.7,.35);m.add(creak(.9,90),46.4,.4)
# ---- telescope
for i in range(7):m.add(clank(330+25*i,.5),47.68+.06*i,.30)
m.add(whoosh(.35),49.2,.3);m.add(knock(300),49.5,.5)
for i,a in enumerate([50.32,50.62,50.86,51.10,51.32,51.56]):m.add(clank(380+45*i,.45),a,.5);m.add(flap(3,.12),a,.4)
m.add(whoosh(.55,400,4000),53.45,.4);m.add(clank(210),54.02,.75);m.add(ding(1180),54.04,.3)
# ---- shelves
for n,T0,F in((3,54.52,57.10),(4,58.18,59.24),(7,59.98,61.16)):
    for j in range(n):m.add(clank(400-18*j,.45),T0+.24+.05*j,.36)
    m.add(slide(.4,1500,6000),F-.45,.10);m.add(flap(6,.2),F,.65);m.add(ding(880*(1+.12*n/3)),F+.2,.32)
# ---- press
m.add(whoosh(.6,80,800),61.72,.6);m.add(boom(),62.26,1.0);m.add(clat(),62.28,.5);m.add(clank(120),62.3,.7);m.add(steam(1.1),62.7,.16);m.add(whoosh(.5,150,1500),63.25,.45);m.add(steam(1.2),63.4,.22);m.add(boom(),64.05,.6);m.add(braam(1.3,65),64.08,.35)
# ---- rulers
m.add(stone(200),65.25,.6);m.add(knock(260),65.25,.5)
for i,a in enumerate([66.62,67.28,68.12,68.72]):m.add(knock(330+55*i),a,.75)
for i,a in enumerate([69.55,69.95,70.45]):m.add(bloop(500+60*i),a,.28)
m.add(slide(.5),71.55,.35);m.add(clank(240),72.05,.45)
for i,a in enumerate([73.64,74.12,75.02,75.62]):m.add(clank(330*1.5**i,.7),a,.5);m.add(ding(660*1.335**i),a,.22)
for i,a in enumerate([76.5,76.98,77.5]):m.add(whoosh(.3,300,3000),a,.25);m.add(ding(700*1.5**i),a+.22,.26)
# ---- sand to Earth
m.add(pour(.4),79.95,.12);m.add(whoosh(1.7,150,3500),80.2,.8);m.add(boom(),81.7,.6);m.add(braam(1.6,49),81.72,.35);m.add(whoosh(1.7,100,1800),82.35,.5);m.add(ding(990),84.2,.22)
# ---- quake
m.add(crack(300),85.90,.8);m.add(boom(),85.92,1.0);t=T(2.7);m.add(rumble(2.7,110)*np.exp(-t*.9),85.92,.75)
for k in range(16):m.add(knock(500+500*R.random()),86.35+1.3*R.random(),.14)
m.add(pen(1.0,.6),88.1,.18);m.add(pen(2.8,1.)*np.exp(-T(2.8)*.8),89.45,.55);m.add(boom(),89.45,.55);m.add(ding(740),90.74,.22);m.add(ding(1110),91.7,.35)
t=T(1.85);m.add((lp(nz(1.85),500)*1.4+bp(nz(1.85),200,900)*.6)*np.sin(np.pi*t/1.85)**.5,93.06,.30)
for a in(94.66,):m.add(knock(500),94.9,.5)
m.add(ding(880),94.95,.3);m.add(ding(1320),96.18,.35)
# ---- slide rule
m.add(slide(1.1,700,3000),97.1,.10);m.add(slide(.9,700,3000),98.55,.10);m.add(knock(700),99.5,.35)
m.add(slide(.52),100.55,.45);m.add(clank(420,.5),101.06,.7);m.add(knock(600),101.07,.5);m.add(slide(.6),101.68,.4);m.add(clank(560,.5),102.28,.6);m.add(ding(1320),102.3,.35)
# ---- speaker, tubes
for a in[103.2,103.72,104.24,104.77,105.07,105.37,105.61,106.0]:
    t=T(.5);m.add(np.sin(P2*np.cumsum(46+110*np.exp(-t*26))/SR)*np.exp(-t*8),a,.8)
    for k in range(9):m.add(marble(2400+2200*R.random(),.06),a+.18+.3*R.random(),.09)
for i in range(14):m.add(glass(1300*2**(i/12)),106.23+.04*i,.17)
m.add(whoosh(.8,300,2500),109.6,.3);m.add(glass(1500),110.5,.2)
for k in range(10):m.add(bloop(420+50*k),110.25+.05*k,.16)
m.add(ding(1320),112.33,.35)
# ---- finale
m.add(clank(200),113.74,.7);m.add(clank(240),114.15,.7);m.add(whoosh(.4,100,1200),115.75,.5);m.add(boom(),116.13,1.05);m.add(clank(110,1.4),116.13,.8)
for a in(117.6,118.3,119.0):m.add(crack(240),a,.28)
t=T(3.0);m.add(fade(fire(3.0,5),.3,.2)*(t/3)**1.0,117.7,.30);m.add(riser(1.5),119.05,.55)
m.add(boom(),120.8,1.2);m.add(braam(1.4,49),120.8,.6)
for k in range(150):m.add(cache[R.integers(24)],120.82+.62*R.random()**1.3,.16)
m.add(whoosh(.55,150,3000),120.95,.5);m.add(boom(),121.42,.8);m.add(fade(rumble(.8),.05,.1),121.42,.16)
m.done(bgm=[(0,0),(2.6,0),(4.2,.8),(5.2,.8),(6.5,.25),(7.6,.9),(13.9,.9),(14.4,0),(15.75,0),(15.9,1),(20,1),(25.9,.8),(26.1,.4),(27.3,.9),(38.4,.9),(39,.25),(41.3,.25),(41.5,1),(46,.7),(47.4,.9),(61.6,.9),(62.2,.2),(64.0,.2),(64.2,1),(85.6,.9),(85.9,.15),(87.2,.8),(100.4,.8),(103,1),(113.6,.8),(116,.5),(119.8,.5),(120.2,0),(120.78,0),(120.85,1),(122.2,.9)])
