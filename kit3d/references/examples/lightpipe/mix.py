import sys;sys.path.insert(0,'kit')
from mixlib import *
m=Mix('lightpipe');A=m.add
def zap(d=.5,f=90):   # laser switching on: hum + bright edge
    t=T(d);h=sum(np.sin(2*np.pi*f*k*t+k)*a for k,a in((1,.6),(2,.4),(3,.25),(5,.14),(8,.08)));return h*np.exp(-t*3.2)*(1-np.exp(-t*90))+np.sin(2*np.pi*np.cumsum(3200*np.exp(-t*16)+420)/SR)*np.exp(-t*14)*.5+bp(nz(d),3000,11000)*np.exp(-t*34)*.35
def hum(d,f=74,g=1):  # beam bed
    t=T(d);w=1+.12*np.sin(2*np.pi*5.3*t);return fade(sum(np.sin(2*np.pi*f*k*t+k*k)*a for k,a in((1,.5),(2,.35),(3,.16),(4,.1)))*w,.12,.25)*g
def ting(f=1760):     # light bouncing off the wall
    t=T(.75);return (np.sin(2*np.pi*f*t)*.55+np.sin(2*np.pi*f*2.01*t)*.22*np.exp(-t*6)+np.sin(2*np.pi*f*3.02*t)*.10*np.exp(-t*12))*np.exp(-t*7)*(1-np.exp(-t*700))+bp(nz(.75),5000,13000)*np.exp(-t*95)*.35
def stream(d,g=1):    # water jet falling into a bowl
    x=bp(nz(d),350,2600)*.33+bp(nz(d),2600,8000)*.13;t=T(d);k=np.arange(0,d+.1,.05);x*=np.interp(t,k,.72+.45*rng.random(len(k)))
    for j in range(int(d*19)):
        i=int(rng.random()*(d-.07)*SR);q=T(.06);x[i:i+len(q)]+=np.sin(2*np.pi*(420+850*rng.random()+3600*q)*q)*np.exp(-q*62)*(.10+.34*rng.random()**2)
    return fade(x*g,.05,.22)
def tear(d=.45):      # "唰": refracted beam vanishes
    t=T(d);x=bp(nz(d),900,12000)*np.exp(-((t-.05)/.075)**2)*1.6;return x+np.sin(2*np.pi*np.cumsum(5200*np.exp(-t*19)+180)/SR)*np.exp(-t*11)*.7
def shim(d,f=2100,n=26,up=1):  # glassy sparkle cloud
    x=np.zeros(int(SR*(d+.5)))
    for k in range(n):
        i=int((k/n if up else rng.random())*d*SR);q=T(.4);a=f*2**(rng.integers(0,13)/12+(k/n*.8 if up else 0));x[i:i+len(q)]+=np.sin(2*np.pi*a*q)*np.exp(-q*16)*(.10+.16*rng.random())
    return x
def tick(f=2600):
    t=T(.05);return np.sin(2*np.pi*f*t)*np.exp(-t*120)*.6+bp(nz(.05),2500,9000)*np.exp(-t*200)*.4
# ---- 0-10 hero
A(stream(10.45,.62),0,.30);A(hum(10.4),0,.13);A(zap(.8),0,.62);A(boom(),0,.35);A(shim(.9,1900,18),.1,.35)
A(whoosh(.55,500,6000),4.42,.42);A(ting(1320),4.5,.32);A(splash(1.2),4.95,.16)
A(whoosh(.5,250,2200),5.75,.32);A(splash(.9),6.25,.20);A(whoosh(.6,300,3200),6.85,.36);A(splash(1.),7.45,.22)
A(whoosh(.35),8.38,.25);[A(drip(),8.6+k*.31+.1*hsh_,.22) for k,hsh_ in enumerate(rng.random(6))]
# ---- build
A(whoosh(.35,200,1500),10.62,.35);A(thud(),10.98,.62);A(lp(splash(.7),1500),11.0,.22);A(whoosh(.4,300,2500),11.36,.3);A(metal(880),11.86,.20);A(metal(1310),11.88,.12)
A(whoosh(.6,700,5000),12.35,.32);A(crack(520),13.18,.70);A(pop_(300),13.2,.55);A(whoosh(.4,600,4000),13.68,.22);A(pop_(230),14.12,.45)
A(pour(.8),14.15,.55);A(splash(1.0),15.18,.40);A(stream(5.1,.55),14.4,.30)
A(whoosh(.7,250,2500),15.66,.40);A(metal(410),16.42,.20);A(tick(1900),17.0,.35);A(tick(2300),17.3,.3);A(ding(1480),17.62,.28)
A(riser(.5),17.62,.20);A(zap(.9,82),18.14,.95);A(boom(),18.16,.34);A(shim(.55,1700,16),18.2,.40);A(hum(15.0),18.2,.10);A(splash(.9),18.62,.2)
# ---- inside the water
A(whoosh(1.0,180,2600),19.1,.55);A(water(18.8),19.9,.10)
A(tick(1500),20.1,.2);A(shim(.5,1500,10),20.15,.22)
B=[(25.12,1760,.62),(27.87,1976,.62),(30.1,2093,.5),(30.8,2349,.46),(31.35,2637,.42),(31.8,2793,.40),(32.2,3136,.38),(32.55,3520,.34),(32.9,3951,.30)]
for t,f,g in B:A(ting(f),t,g)
A(whoosh(3.2,250,2200),30.0,.22)
# ---- mirror gag
for k in range(4):
    if 33.7+k*1.2<38.5:A(ting(1568),33.72+k*1.19,.22)
A(whoosh(.5,400,3500),35.8,.38);A(metal(700),36.38,.42);A(crack(420),36.5,.40);A(whoosh(.6,300,3500),36.6,.42);A(boing(.6),37.9,.22)
# ---- interface
A(water(28.),38.8,.13);A(whoosh(.9,150,1200),38.8,.38);[A(bloop(300+240*rng.random()),39.0+k*.23,.16) for k in range(6)]
A(zap(.7),40.6,.70);A(ting(1318),41.22,.34);A(hum(20.3),40.7,.11);A(whoosh(.6,500,5000),41.25,.22);A(ding(1175),43.66,.26)
def swing(d,f0,f1):
    t=T(d);return np.sin(2*np.pi*np.cumsum(np.interp(t,[0,d],[f0,f1]))/SR)*np.sin(np.pi*t/d)*.35+bp(nz(d),400,2400)*np.sin(np.pi*t/d)**2*.4
A(swing(1.1,220,330),45.0,.34);A(swing(.7,330,440),47.25,.34);A(swing(.95,440,560),48.9,.34);A(swing(.8,560,640),50.25,.30)
for k in range(12):A(tick(1700+k*90),53.35+k*.115*(1.02**k),.17+.012*k)
A(riser(1.7),53.7,.42)
A(tear(.6),55.41,1.25);A(boom(),55.43,.62);A(ting(1760),55.44,.55);A(shim(.8,1800,20,0),55.5,.32)
A(whoosh(.5,300,3000),58.6,.28);A(ding(1320),60.33,.50);A(ding(1980),60.36,.25);A(boom(),60.33,.22)
# fan of rays
for k in range(12):A(ting(880*2**(k/12)),60.9+k*.155,.15)
A(hum(6.6,98),61.1,.13);A(ding(1568),63.27,.45);A(shim(1.2,2300,18),64.4,.28);A(boom(),66.81,.28);A(ding(1175),66.81,.42)
# fish
A(water(4.),67.8,.42);A(whoosh(.6,150,1300),67.7,.42);[A(bloop(260+320*rng.random()),68.0+k*.33+.1*rng.random(),.24) for k in range(10)];A(shim(1.3,2000,16,0),69.7,.26)
# conditions
A(whoosh(.35),71.7,.28);A(hum(14.2),71.8,.09);A(ding(1175),72.62,.36);A(whoosh(.35,300,2500),73.82,.3)
A(zap(.6),74.84,.55);A(ting(1760),75.5,.45);A(ding(1568),77.15,.42);A(zap(.55,70),77.4,.45);A(whoosh(.45,300,2600),77.8,.28);A(thud(),78.15,.42);A(tick(),78.86,.32);A(tick(2100),80.18,.32)
A(whoosh(.35,300,2500),81.42,.3);A(swing(.75,420,250),82.3,.42);A(ding(1568),83.42,.42);A(thud(),83.95,.42);A(thud(),84.98,.62);A(metal(300),84.98,.2)
# fibre
A(stream(1.6,.6),86.0,.36);A(whoosh(1.1,300,6000),87.3,.62);A(shim(1.2,2000,26),87.5,.50);A(ting(2637),88.45,.35)
A(hum(3.8,110),89.45,.10);[A(whoosh(.45,900,6500),89.6+k*.67,.17) for k in range(5)];A(whoosh(.4),89.4,.28)
A(riser(.45),92.8,.2);A(shim(1.5,2300,44),93.2,.60);A(boom(),93.24,.36);A(ding(1760),93.95,.3)
A(whoosh(.4,300,3000),95.05,.32);[A(ting(2093*2**(k*2/12)),95.3+k*.30,.26) for k in range(6)]
A(whoosh(.5,150,1500),97.0,.46);A(thud(),97.45,.34);A(ting(2793),98.15,.42)
# network
A(whoosh(.4),99.35,.28);A(tick(1400),99.5,.3);A(whoosh(1.05,500,8000),100.75,.62);A(shim(1.0,2100,46,0),100.8,.42);A(zap(.6),101.55,.42)
A(water(1.5),101.75,.42);A(whoosh(.7,180,1800),101.8,.4);A(sonar(),102.1,.12)
A(whoosh(.9,400,5000),103.2,.5);A(hum(1.05,120),103.2,.18);A(whoosh(.5,500,6000),104.25,.42);A(zap(.5),104.8,.5);A(ding(1760),104.82,.5);A(ding(2217),104.92,.32)
# stomach
A(lp(water(4.3),500),105.9,.36);A(whoosh(.9,120,900),105.9,.46);[A(heart(),106.2+k*.86,.40) for k in range(5)];A(whoosh(1.6,400,3800),107.3,.24);A(zap(.45,120),108.94,.42);A(ding(988),108.95,.42)
# diamond
A(whoosh(.4),110.05,.24);A(shim(1.9,2400,40,0),110.1,.52);A(ding(2093),110.2,.35);A(ding(2637),111.21,.3)
A(zap(.7),112.32,.62)
for t,f in((112.64,1760),(113.38,2093),(114.44,2349),(114.98,2793)):A(ting(f),t,.42)
A(boom(),115.9,.55);A(shim(1.2,2000,46),115.88,.68);A(ding(1568),115.9,.42);A(whoosh(.7,700,9000),115.85,.46)
# ---- end
A(stream(8.3,.60),116.95,.26);A(hum(8.3),116.95,.12);A(whoosh(.45),116.9,.28)
for k,t in enumerate((118.05,118.35,118.65,118.95,119.2)):A(ting(1568*2**(k*2/12)),t,.30)
A(whoosh(.55,250,2500),119.55,.32);A(zap(.7),120.93,.50);A(boom(),120.95,.32)
for k in range(2):A(tick(900),121.97+k*.16,.6);A(metal(760),121.97+k*.16,.26)
A(thud(),123.4,.42);A(whoosh(.45,500,6000),124.85,.24)

m.done(bgm=[(0,0),(2.4,0),(5.2,1),(33.0,1),(33.5,.45),(38.6,.55),(41,1),(53.2,1),(54.4,.15),(55.35,0),(56.6,0),(59.7,1),(105.9,1),(109.9,.8),(116.9,1),(121.8,.8),(125.3,.25)])
