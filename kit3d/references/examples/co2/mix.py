import sys;sys.path.insert(0,'kit')
from mixlib import *
from scipy.signal import fftconvolve
m=Mix('co2');R=np.random.default_rng(7)
def puff(d=.55):            # a flame dying: soft pop of air + tiny sizzle
    t=T(d);return lp(nz(d),700)*np.exp(-((t-.05)/.05)**2)*4+bp(nz(d),900,5200)*np.exp(-t*13)*(1-np.exp(-t*120))*.9+np.sin(2*np.pi*np.cumsum(70+120*np.exp(-t*22))/SR)*np.exp(-t*14)*.7
def flutter(d):             # flame struggling
    t=T(d);return lp(nz(d),380)*2.6*(.5+.5*np.sin(2*np.pi*np.cumsum(9+9*t/d)/SR))**2*np.clip(t/.1,0,1)
def gas(d):                 # heavy gas pouring: low breathy rush, slowly moving
    t=T(d);w=np.interp(t,np.arange(0,d+.3,.25),.55+.45*R.random(len(np.arange(0,d+.3,.25))));return fade((lp(nz(d),520)*2.2+bp(nz(d),700,2600)*.35*w)*w,.25,.5)
def glass(f=2100,d=1.6,k=3.2):
    t=T(d);return sum(np.sin(2*np.pi*f*r*t+i)*np.exp(-t*(k+2.2*i))*a for i,(r,a) in enumerate([(1,.5),(1.52,.28),(2.71,.22),(4.1,.10)]))*np.clip(t/.002,0,1)
def tick(f=1500):
    t=T(.10);return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.4*t))*np.exp(-t*70)+bp(nz(.10),1500,7000)*np.exp(-t*160)*.6
def rev(x,d=1.8,w=.5,c=2600):
    t=T(d);h=lp(nz(d),c)*np.exp(-t*3.6);h/=np.sqrt((h**2).sum());y=fftconvolve(np.pad(x,(0,len(h))),h)[:len(x)+len(h)];return np.pad(x,(0,len(h)))+y*w
def jet(d):
    t=T(d);x=bp(nz(d),900,9500)*1.1+lp(nz(d),600)*1.6;w=1+.15*np.sin(2*np.pi*31*t);return x*w*np.clip(t/.03,0,1)*np.where(t<d-.25,1,np.exp(-(t-d+.25)*14))
def drone(d,f=46):
    t=T(d);return fade(sum(np.sin(2*np.pi*f*r*t+np.sin(t*.7*r))*a for r,a in((1,.6),(1.498,.35),(2.02,.22),(2.97,.10)))*(.7+.3*np.sin(t*.9))+lp(nz(d),160)*1.6,1.,1.2)
def chain(n=9,d=.6):
    o=np.zeros(int(SR*(d+.3)))
    for k in range(n):
        i=int(R.random()*d*SR);q=metal(1500+1800*R.random())[:int(SR*.25)]*(.2+.5*R.random());o[i:i+len(q)]+=q
    return o
def light(f=1): t=T(.5);return bp(nz(.5),1200,9000)*np.exp(-t*16)*(1-np.exp(-t*90))*.8+lp(nz(.5),700)*np.exp(-((t-.09)/.05)**2)*3
def bubble(f): return bloop(f)*.8
# --- hook
m.add(fade(fire(5.2,1)*.5,.02,.6),0,.22);m.add(glass(2300,1.4),.12,.16);m.add(whoosh(1.1,250,1800),.5,.18);m.add(glass(2900,1.2),1.35,.10)
m.add(whoosh(.75,180,1500),3.95,.55);m.add(gas(1.6),4.45,.35);m.add(flutter(1.05),5.05,.55);m.add(puff(),6.09,1.5);m.add(fizz(.9),6.2,.35)
m.add(whoosh(.55,200,1700),7.0,.45);m.add(gas(.9),7.55,.3);m.add(flutter(.65),7.6,.5);m.add(puff(),8.21,1.35);m.add(fizz(.6),8.3,.25)
m.add(ding(880),10.5,.22);m.add(thud()*.5,11.53,.35);m.add(glass(1900,1.2),11.55,.25)
for i in range(16):m.add(bubble(380+45*i),12.2+i*.062,.16)
m.add(bubble(300),14.0,.5);m.add(ding(1320),14.46,.22)
m.add(glass(2000,.9),15.72,.2);m.add(glass(2250,.9),15.84,.2);m.add(tick(1200),16.2,.3);m.add(tick(1200),17.2,.3);m.add(whoosh(1.4,900,5000),16.8,.10)
# --- dyed pour
m.add(riser(1.2)*.5,19.75,.22);m.add(glass(2600,1.6),20.95,.2);m.add(gas(5.6),22.2,.75);m.add(puff(),23.93,1.0);m.add(puff(),25.73,1.0);m.add(puff(),27.13,.9)
m.add(gas(3.0),27.45,.9);m.add(boom()*.5,27.6,.45)
# --- 44 vs 29
for t0 in(30.77,31.17):m.add(thud(),t0,.55);m.add(glass(1700,.8),t0,.22)
m.add(bubble(500),34.6,.4);m.add(bubble(340),34.85,.5);m.add(ding(1560),36.56,.35)
# --- balance
m.add(creak(1.4,220),38.0,.16);m.add(whoosh(.5),41.05,.3);m.add(tick(700),41.5,.4);m.add(tick(640),41.86,.4);m.add(ding(1180),43.4,.2)
m.add(whoosh(.6,200,1500),44.3,.3);m.add(gas(2.3),44.95,.7);m.add(creak(1.6,150),46.95,.45);m.add(whoosh(.9,90,600),47.3,.8);m.add(thud()*.5,48.0,.4)
# --- fire principle
m.add(fade(fire(5.2,3)*.6,.3,.5),50.5,.2)
for i in range(10):m.add(bubble(620+60*(i%5)),50.9+i*.24,.10)
m.add(whoosh(.5,300,1800),54.6,.22);m.add(tick(420),55.05,.5);m.add(whoosh(.5,300,1800),56.0,.2);m.add(tick(420),56.05,.45)
m.add(gas(4.6),56.95,.65)
for i in range(12):m.add(bubble(260+18*i),57.2+i*.14,.13)
for i in range(6):m.add(tick(900+90*(i%3)),59.9+i*.27,.16)
m.add(flutter(1.5),60.45,.55);m.add(puff(),61.93,1.3)
# --- quiz
for i in range(5):m.add(light(),62.62+i*.22,.35)
for i in range(5):m.add(tick(900+110*i),65.2+i*.16,.25)
m.add(gas(10.8),67.3,.55)
for k,(t0,f) in enumerate(((69.95,1200),(70.45,1200),(70.95,1200))):m.add(rev(tick(f),.6,.3),t0,.95)
m.add(puff(),71.53,1.5);m.add(ding(1760),71.62,.4)
for i,t0 in enumerate((74.6,75.7,76.9,78.05)):m.add(puff(),t0-.02,1.1);m.add(ding([1320,1175,1047,880][i]),t0+.02,.12)
# --- reversal
m.add(whoosh(.8,150,1200),79.1,.4)
for i in range(5):m.add(light(),80.27+i*.10,.5)
m.add(boom(),80.3,.75);m.add(whoosh(.6),83.2,.25);m.add(tick(420),83.32,.5)
m.add(whoosh(1.4,120,900),84.45,.45);m.add(thud()*1.2+0,85.86,1.3);m.add(glass(1250,2.0,2.2),85.87,.75)
m.add(fade(fire(4.5,5)*.5,.3,.5),86.0,.2);m.add(riser(3.9)*.4,86.5,.22);m.add(flutter(1.0),89.5,.45);m.add(puff(),90.53,1.5);m.add(ding(1760),90.62,.3)
m.add(fade(fire(4.8,6)*.6,.2,.4),91.6,.2);m.add(whoosh(1.6,200,2200),94.9,.3);m.add(gas(3.0),96.4,.3);m.add(flutter(1.2),98.75,.5);m.add(puff(),100.0,1.4)
m.add(whoosh(.6,120,900),102.3,.5);m.add(whoosh(.6,600,4500),103.5,.35);m.add(tick(500),105.1,.5);m.add(tick(900),105.85,.5)
# --- extinguisher
m.add(fade(fire(2.7,8),.05,.4),107.65,.45);m.add(tick(700),108.95,.6);m.add(jet(1.85),109.13,1.0);m.add(fizz(1.0),110.3,.35);m.add(ding(1560),111.75,.28);m.add(whoosh(.4,1500,7000),112.6,.12)
# --- cellar / shaft
m.add(drone(14.6),115.0,.55)
for t0,g in((115.7,.6),(117.5,.4),(119.4,.5),(121.2,.35),(126.1,.45),(128.9,.4)):m.add(rev(drip(),2.2,.9),t0,g)
m.add(rev(creak(1.6,120),1.8,.6),116.6,.22);m.add(rev(chain(5,.9),1.5,.5),119.0,.18);m.add(rev(creak(1.2,260),1.5,.5),122.5,.16)
for i in range(6):m.add(heart(),122.6+i*.42-.012*i*i,.7+.06*i)
m.add(flutter(1.4),123.3,.55);m.add(rev(puff(),2.2,.8),124.7,1.5);m.add(rev(boom()*.5,2.,.5),124.75,.5)
m.add(chain(16,.5),127.35,.5);m.add(rev(thud(),1.4,.5),127.86,1.1);m.add(rev(creak(1.0,190),1.2,.4),128.1,.25)
# --- end
m.add(glass(2100,1.8),129.55,.28);m.add(gas(2.2),130.7,.35);m.add(ding(988),132.35,.25)
for i in range(4):m.add(light(),133.15+i*.1,.2)
m.add(whoosh(1.0,200,1500),135.9,.18)
m.done(bgm=[(0,0),(6.9,0),(7.4,.9),(18.9,.8),(19.6,.3),(21.9,.3),(22.2,1.1),(69.2,1),(69.6,.05),(71.45,.05),(71.6,1),(78.7,1),(78.95,0),(80.25,0),(80.35,1.2),(114.9,1),(115.3,.12),(129.2,.12),(129.8,.85),(136.4,.8),(137.2,0)])
