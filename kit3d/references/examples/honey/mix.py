import sys;sys.path.insert(0,'kit')
from mixlib import *
R_=np.random.default_rng(11)
def clack(f=900,k=1.):            # solid wax/ceramic tile set down on wood
    t=T(.22);x=np.zeros_like(t)
    for m,d,a in((1,60,.6),(1.83,85,.4),(2.9,120,.3),(.34,34,.75)):x+=np.sin(2*np.pi*f*m*t)*np.exp(-t*d)*a
    return (x+bp(nz(.22),1200,7000)*np.exp(-t*190)*.7)*k
def snap(f=1500):                 # tight lock-in
    t=T(.3);return clack(f)[:len(t)].tolist()+[0]*(len(t)-len(clack(f))) if 0 else np.pad(clack(f),(0,len(t)-len(clack(f))))+np.sin(2*np.pi*f*1.5*t)*np.exp(-t*28)*.25
def gloop(f=170,d=.5):            # thick honey
    t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t*9)-.35*t/d))/SR)*np.exp(-t*7)*(1-np.exp(-t*60))+lp(nz(d),500)*np.exp(-t*12)*.5
def buzz(d,f=225,a=.25,b=.25):
    t=T(d);fr=f*(1+.03*np.sin(2*np.pi*5.1*t)+.02*np.sin(2*np.pi*11*t));ph=np.cumsum(fr)/SR;x=sum(np.sin(2*np.pi*ph*k)/k**.8 for k in range(1,9));x=bp(x,140,2600)*(1+.25*np.sin(2*np.pi*31*t));return fade(x*.35,a,b)
def coin(f=None):
    f=f or 2600+1500*R_.random();t=T(.5);return sum(np.sin(2*np.pi*f*m*t)*np.exp(-t*(12+6*i))*a for i,(m,a) in enumerate([(1,.4),(1.53,.35),(2.41,.25),(3.3,.12)]))
def paper(d=.4):
    t=T(d);w=np.interp(t,np.arange(0,d+.02,.012),R_.random(len(np.arange(0,d+.02,.012)))**2);return bp(nz(d),900,9000)*w*np.sin(np.pi*t/d)**.6
def pour2(d):
    t=T(d);w=np.interp(t,np.arange(0,d+.1,.07),.5+.5*R_.random(len(np.arange(0,d+.1,.07))));return fade(lp(nz(d),420)*1.1*w+bp(nz(d),300,900)*.35*w,.15,.4)
def rumble(d): return fade(lp(nz(d),110)*3,.2,.3)
def shine(d=1.2,f=1400):
    t=T(d);return sum(np.sin(2*np.pi*f*m*t+i)*np.exp(-t*(3+i))*np.clip((t-.05*i)/.01,0,1)*.22 for i,m in enumerate([1,1.26,1.5,2,2.52,3]))
def squeak(d=.8):
    t=T(d);return bp(np.sin(2*np.pi*np.cumsum(520+260*(t/d)+30*np.sin(2*np.pi*9*t))/SR),300,3000)*np.sin(np.pi*t/d)**2*.3
def swell(d,f=110):
    t=T(d);return sum(np.sin(2*np.pi*f*m*t*(1+.002*i))*a for i,(m,a) in enumerate([(1,.5),(1.5,.35),(2,.3),(3,.15)]))*(t/d)**2*np.clip((d-t)/.05,0,1)
def jet(d):
    t=T(d);return fade(bp(nz(d),120,1800)*.8+np.sin(2*np.pi*np.cumsum(620-160*t/d)/SR)*.05,.12,.3)
def hiss(d): return fade(bp(nz(d),2500,9000)*.35+lp(nz(d),300)*.5,.4,.5)
m=Mix('honey');A=m.add
# hero
A(buzz(.9,235,.02,.6),0,.35);A(shine(1.6,1050),0,.30);A(gloop(150,.7),.5,.45);A(whoosh(.35),3.36,.3);A(shine(1.6,900),3.6,.22)
for k,t in enumerate([6.9,7.05,7.2,7.35,7.5,7.65]):A(ding(780*2**([0,2,4,7,9,12][k]/12)),t,.22)
A(whoosh(.35),8.36,.35);A(buzz(.5,240,.05,.3),8.6,.28);A(whoosh(.4,200,2000),9.72,.3)
for k in range(26):A(clack(600+500*R_.random()),10.0+k*.066+.02*R_.random(),.16)
# circles
A(thud(),12.10,.55);A(clack(520),12.10,.6);A(shine(.8,1000),12.95,.2)
for k in range(6):A(clack(560+40*k),13.55+k*.155,.5)
for k in range(16):A(clack(600+300*R_.random()),14.55+k*.055,.22)
A(swell(.9,82),15.2,.5);A(boom(),16.78,.55);A(np.tanh(3*buzz(.45,105,.01,.2)),16.78,.35)
# line-up, lock
for k in range(5):A(clack(480+90*k),17.56+.25*k,.55)
A(creak(.9,260),19.0,.07);A(snap(1300),19.93,.8);A(shine(.9,1500),19.95,.28)
for k,t in enumerate([20.30,20.46,20.62,20.76,20.90,21.02]):A(clack(700+60*k),t,.5)
# pentagon
for t in(21.46,22.06):A(clack(620),t,.6)
A(whoosh(.4),22.5,.3);A(clack(660),22.95,.6);A(metal(300)*.6,23.58,.5);A(np.tanh(2*buzz(.35,120,.01,.2)),23.95,.28)
# octagon crash
for t in(25.24,25.80):A(clack(430),t,.65)
A(clack(430),26.60,.55);A(creak(.6,200),26.7,.08);A(riser(.5),27.35,.22)
A(boom(),27.84,.85);A(crack(900),27.84,.9);A(crack(600),27.86,.7);A(clat(),27.9,.3);A(clack(420),28.55,.45)
# the corner
A(whoosh(.5,200,1800),28.85,.3);A(sonar()*.8,29.0,.22);A(shine(.9,1300),30.0,.26)
for k,t in enumerate([32.92,33.26,33.72,34.20]):A(clack(380+30*k),t,.7);A(gloop(180+20*k,.4),t+.08,.35)
A(pour2(1.1),34.3,.35);A(shine(1.4,1200),35.36,.35);A(thud(),35.36,.35);A(ding(1560),36.36,.25)
# 6x60, 4x90, 3x120
def seq(ts,go,b,lab):
    for k,t in enumerate(ts):A(clack(b+45*k),t,.62);A(ding(660*2**(k*2/12)),t+.14,.10)
    A(shine(.5,900),lab,.12);A(snap(b*2),go,.85);A(thud(),go,.5);A(shine(1.2,1320),go+.02,.4);A(ding(1760),go+.2,.2)
seq([37.16,39.72,39.92,40.12,40.34,40.62],40.68,760,39.12);seq([41.96,43.62,43.94,44.70],44.76,640,43.02);seq([45.98,48.42,49.08],49.14,540,47.3)
for t in(50.08,50.42,50.78):A(clack(600),t,.6)
A(metal(260)*.6,52.3,.4);A(boom(),53.42,.6);A(crack(700),53.42,.6);A(clack(420),53.66,.4);A(np.tanh(2*buzz(.3,110,.01,.2)),53.72,.3)
# whole floor
for k in range(7):A(clack(520+40*k),54.95+k*.20,.42)
A(riser(.8),57.0,.25);A(swell(.75,98),57.05,.4)
for k in range(120):A(clack(420+700*R_.random()),57.6+1.75*(k/120)**.9+.02*R_.random(),.12)
A(rumble(1.9),57.6,.5);A(whoosh(1.9,150,1600),57.7,.45);A(boom(),59.3,.5)
for k,t in enumerate([60.44,60.76,61.10]):A(ding([880,1109,1319][k]),t,.4);A(thud(),t,.3)
A(whoosh(1.4,150,1500),62.2,.35);A(boom()*.7,63.28,.5);A(shine(1.4,1320),63.28,.4)
# the pick
for k in range(3):A(clack(520+70*k),64.66+.14*k,.6)
A(buzz(2.6,228,.4,.06),65.06,.5);A(clack(720),67.62,.45);A(shine(1,1500),67.64,.32)
# balance
A(metal(880)*.4,68.5,.25);A(creak(1.8,300),68.6,.06)
for k in range(28):A(coin(),69.0+k/28*1.36,.34)
A(thud(),70.34,.6);A(metal(440),70.34,.4)
# rooms, unrolled
for k in range(3):A(clack(560+60*k),71.20+.12*k,.55)
A(creak(1.0,180),73.0,.12);A(whoosh(.9,200,1800),73.05,.3);A(clack(400),74.02,.6)
A(creak(.75,220),74.73,.12);A(whoosh(.7,200,2000),74.75,.3);A(clack(480),75.50,.6)
A(creak(.68,260),76.35,.12);A(whoosh(.6,200,2400),76.38,.3);A(clack(580),77.03,.65);A(shine(1,1500),77.08,.38)
A(gloop(140,.6),78.02,.6);A(pour2(2.3),78.05,.55)
for k in range(6):A(gloop(180+20*k,.4),78.75+.27*k,.26)
# paper
for k,t in enumerate([80.5,81.05,81.75,82.15,82.45,82.66,82.9,83.08,83.24,83.42]):A(paper(.42),t-.32,.55);A(thud()*.4,t,.35)
A(paper(.5),83.65,.7);A(whoosh(.35),83.72,.4);A(boom(),84.05,.55);A(shine(1.3,1100),84.36,.35)
A(whoosh(.3),86.9,.3);A(boom(),87.35,.95);A(thud(),87.35,.9);A(gloop(110,.4),87.38,.4);A(shine(1,1250),87.95,.28)
# the bee thinks, then does not
A(buzz(.4,235,.05,.2),88.9,.28);A(squeak(.4),89.1,.12);A(squeak(.4),90.45,.12);A(ding(620),90.05,.25)
A(buzz(2.0,215,.5,.25),93.1,.55);A(riser(.6),93.62,.2)
for k in range(6):A(paper(.6),94.2+.05*k,.6)
A(whoosh(.9,200,5000),94.18,.75);A(boom(),94.62,.35)
# fresh cells
for k in range(5):A(creak(.2,340),95.9+.45*k,.05)
A(whoosh(.8,150,1500),98.1,.3)
for k in range(7):A(ding(700*2**([0,2,4,7,9,12,14][k]/12)),98.95+.05*k,.14)
A(buzz(2.2,205,.7,.4),100.25,.45);A(hiss(2.4),100.3,.35);A(swell(1.7,65),100.5,.45)
for k,t in enumerate([102.66,102.86,103.08]):A(gloop(200+30*k,.3),t,.32)
A(sonar()*.7,103.2,.2);A(squeak(1.4),104.35,.30);A(gloop(95,1.0),104.5,.6);A(creak(1.2,90),104.5,.10);A(snap(1100),105.62,.6);A(shine(1,1320),105.62,.36)
A(riser(.9),105.85,.18)
for k in range(46):A(snap(500+700*R_.random()),106.95+1.15*(k/46)+.03*R_.random(),.14)
A(gloop(80,1.4),106.8,.7);A(rumble(1.3),106.8,.45);A(boom(),108.2,.85);A(shine(1.8,1180),108.2,.5)
# bubbles
for k in range(16):A(bloop(380+500*R_.random()),109.05+k*.13+.05*R_.random(),.22)
A(squeak(1.6),111.9,.22);A(shine(1.2,1700),113.45,.3)
# repair
for k in range(14):A(creak(.12,420+60*(k%3)),114.6+k*.19,.10)
A(gloop(120,.7),117.9,.35);A(buzz(.5,230,.1,.3),118.45,.3)
# strength -> metal
A(whoosh(.45,120,1500),121.0,.5);A(boom(),121.44,1.);A(metal(210),121.44,.8);A(thud(),121.44,.8)
for k in range(10):A(metal(900+90*k)*.5,122.6+k*.085,.22)
A(shine(1.2,1600),123.4,.3)
A(jet(1.0),123.95,.65);A(whoosh(.4),124.70,.35);A(sonar(),124.8,.22);A(whoosh(.7,150,1800),125.5,.4)
A(metal(330),126.3,.6);A(whoosh(.9,300,5000),126.35,.45);A(shine(1.5,1450),127.2,.36)
for k in range(8):A(gloop(190+15*k,.3),128.35+k*.08,.2)
A(shine(1.8,1050),129.12,.34);A(buzz(1.2,232,.3,.6),130.2,.25);A(gloop(150,.6),131.5,.3)
m.done(bgm=[(0,0),(2.2,0),(4.5,1),(16.6,1),(16.75,.15),(17.5,1),(27.6,1),(27.8,0),(28.8,.2),(30.5,1),(53.3,1),(53.4,.2),(55,1),(68.3,1),(68.5,.4),(70.3,1),(83.6,1),(83.9,.25),(85.5,1),(93.9,.9),(94.2,0),(95.5,0),(98.2,.8),(100.2,.6),(104.2,.35),(106.0,.12),(106.9,1.1),(108.9,1.1),(121.3,1),(121.45,.3),(122.6,1),(131.5,1),(133.2,.6)])
