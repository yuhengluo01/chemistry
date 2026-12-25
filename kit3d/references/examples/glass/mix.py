import sys;sys.path.insert(0,'kit')
from mixlib import *
import mixlib
R=np.random.default_rng(11)
def hp(x,a): return sosfilt(butter(2,a,'high',fs=SR,output='sos'),x)
# ---- struck wine glass: inharmonic partials (n=2,3,4,5 bending modes ~ n^2), slow beating, long decay
def glass(f=660,d=3.2,br=1.,dec=1.):
    t=T(d);o=np.zeros(len(t))
    for i,(m,a,k) in enumerate([(1,.62,1.15),(1.0045,.30,1.3),(2.32,.30,2.4),(2.335,.14,2.6),(4.15,.17*br,4.6),(6.45,.10*br,8),(9.1,.06*br,13)]):
        if f*m<18000:o+=a*np.sin(2*np.pi*f*m*t+R.random()*6)*np.exp(-t*k*dec)
    n=int(.012*SR);c=np.zeros(len(t));c[:n]=hp(R.normal(0,1,n),3500)*np.exp(-np.arange(n)/SR*420)*.5*br
    o=(o+c)*np.clip(t/.0009,0,1);return o*np.clip((d-t)/.25,0,1)
def tick(f=2100):
    t=T(.12);return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*1.83*t)+.4*np.sin(2*np.pi*f*2.9*t))*np.exp(-t*70)*.5+hp(R.normal(0,1,len(t)),3000)*np.exp(-t*300)*.35
def shatter(d=2.6,n=230,low=1.,spread=.5):
    N=int(SR*d);o=np.zeros(N);t=np.arange(N)/SR
    o+=hp(R.normal(0,1,N),2600)*(np.exp(-t*26)*1.5+np.exp(-t*5.5)*.22)
    o+=bp(R.normal(0,1,N),900,5200)*np.exp(-t*34)*1.2
    b=boom();o[:min(N,len(b))]+=b[:N]*.95*low
    for k in range(n):
        u=R.random();i=int((R.exponential(spread)*.55+.004)*SR)
        if i>N-1500:continue
        f=1800*(2**(2.6*R.random()));L=min(N-i,int(SR*(.05+.22*R.random())));q=np.arange(L)/SR
        o[i:i+L]+=(np.sin(2*np.pi*f*q)+.5*np.sin(2*np.pi*f*2.41*q+1))*np.exp(-q*(22+60*R.random()))*(.05+.30*R.random()**3)*np.exp(-i/SR*.5)
    return o*np.clip((d-t)/.4,0,1)
def shards_air(d=1.8,g=1.):
    N=int(SR*d);o=np.zeros(N)
    for k in range(int(46*d)):
        i=int(R.random()*(d-.3)*SR);f=2600*(2**(2.0*R.random()));q=T(.28);o[i:i+len(q)]+=np.sin(2*np.pi*f*q)*np.exp(-q*(14+30*R.random()))*(.04+.16*R.random()**3)
    return fade(o*g,.05,.4)
def tone(d,f,env,vib=0,h=(1,.22,.08)):
    t=T(d);e=np.interp(t,*zip(*env));ph=2*np.pi*np.cumsum(f(t) if callable(f) else np.full(len(t),f))/SR;return sum(a*np.sin(ph*(i+1)) for i,a in enumerate(h))*e
def crackle(d=1.0):
    N=int(SR*d);o=np.zeros(N);tm=0
    while tm<d-.06:
        c=tick(2600+3800*R.random())*(.3+.9*R.random());i=int(tm*SR);L=min(len(c),N-i);o[i:i+L]+=c[:L];tm+=.012+.075*R.random()*(1-tm/d*.8)
    return o+hp(R.normal(0,1,N),4000)*np.linspace(0,.05,N)**1.2
def splosh(d=1.8): return splash(d)*.8+lp(R.normal(0,1,int(SR*d)),700)*np.exp(-T(d)*3)*.6
def shout(d=1.1,f0=330):
    # abstract roar, formant-filtered buzz (no words)
    t=T(d);f=f0*(1+.10*np.clip(t/.12,0,1)+.012*np.sin(2*np.pi*6.2*t));ph=np.cumsum(f)/SR;s=2*(ph%1)-1;s=s+.35*R.normal(0,1,len(t));s=np.tanh(2.2*s);o=bp(s,650,1050)*1.0+bp(s,1150,1700)*.7+bp(s,2500,3600)*.45;return np.tanh(1.6*o)*np.clip(t/.05,0,1)*np.clip((d-t)/.22,0,1)
def wob(d,f=5,c=660):
    t=T(d);return np.sin(2*np.pi*c*t)*(.55+.45*np.sin(2*np.pi*f*t))
F0=660
m=Mix('glass')
# hook: a pure tone at the glass's own pitch swells, cracks tick, hard stop, burst
m.add(tone(4.14,F0,[(0,.10),(1.5,.16),(3.2,.36),(4.05,.62),(4.14,0)])*(1+.0),0,.55)
m.add(tone(4.14,F0/4,[(0,.0),(2.5,.08),(4.05,.30),(4.14,0)],h=(1,.4)),0,.5)
m.add(crackle(1.75)*np.linspace(.2,1,int(SR*1.75)),2.35,.30)
m.add(shatter(2.8,260,1.),4.18,1.0);m.add(splosh(1.5),4.24,.35);m.add(shards_air(1.7),4.7,.55)
m.add(shout(.95,330),6.35,.22);m.add(whoosh(.35),5.95,.25)
# 硬邦邦: two dry taps
m.add(tick(2300),8.66,.75);m.add(glass(1500,.35,1,5),8.66,.15);m.add(tick(2100),8.98,.7);m.add(glass(1500,.35,1,5),8.98,.15)
m.add(whoosh(.9,200,1800),9.6,.35)
for k in range(3): m.add(boing(.9)*.5,11.72+k*1.163*.5*2,.20)
m.add(whoosh(.6,400,2600),16.15,.25)
# THE ding
m.add(glass(F0,5.6,1.,.55),18.55,1.0)
# five voices
for t0,k in [(26.50,0),(27.42,1),(28.38,2),(28.80,3),(29.20,4),(29.72,2),(29.98,3),(30.26,4)]:
    m.add(glass([880,540,610,520,410][k]*1.0,1.5,.9,1.6),t0,.62)
# sweep
def fq(t):
    T0=np.array([31.65,35.4,37.6,38.4,39.3,39.42]);return np.interp(t,T0,[320,320,480,560,628,636])
d=39.42-31.65;m.add(fade(tone(d,lambda t:fq(t+31.65),[(0,.0),(.12,.30),(d-.1,.30),(d,0)],h=(1,.35,.15)),.03,.03),31.65,.42)
m.add(tick(1200),30.95,.4)
for k in range(9): m.add(tick(1500+60*k),35.5+k*.26,.16)
# locked
m.add(ding(1320),40.12,.35);m.add(thud(),40.12,.5)
m.add(tone(4.6,F0,[(0,.05),(.5,.25),(2.4,.62),(4.4,.75),(4.6,0)]),40.12,.62);m.add(wob(4.5,5.2,F0*2.32)*np.linspace(.0,.22,int(SR*4.5)),40.12,.5)
m.add(tone(4.6,F0/8,[(0,.0),(2.4,.4),(4.4,.6),(4.6,0)],h=(1,.5,.3)),40.12,.45)
# swing
for k,tt in enumerate([44.9,45.5,46.1]): m.add(creak(.5,230)*.5,tt,.10)
for tt in [47.38,47.82,48.52,48.90]: m.add(thud()*.6,tt+.05,.40);m.add(creak(.35,300),tt+.1,.10)
for k,tt in enumerate([49.70,50.90,52.10,53.30,54.50]): m.add(ding(520*2**([0,2,4,7,9][k]/12)),tt,.32);m.add(whoosh(.75,180,1200+350*k),tt+.05,.16+.09*k)
# pushes on the beat
for k in range(9):
    tt=56.75+k/1.4
    if tt<62.6: m.add(np.sin(2*np.pi*np.cumsum(55+50*np.exp(-T(.4)*18))/SR)*np.exp(-T(.4)*8),tt,.30+.05*k)
m.add(tone(6.1,F0,[(0,.02),(3,.18),(5.9,.50),(6.1,0)]),56.7,.45)
m.add(boom(),63.47,.42);m.add(glass(F0,2.4,.8,1),63.47,.45)
m.add(tone(5.4,F0,[(0,.10),(3.6,.30),(5.2,.55),(5.4,.0)]),64.9,.42)
m.add(tone(1.9,F0/8,[(0,.1),(1.7,.8),(1.9,0)],h=(1,.6,.4)),68.4,.55)
# scratch, crack, silence, burst
m.add(metal(3400)[:int(SR*.5)]*.6,71.80,.22)
m.add(crackle(.95)*np.linspace(.35,1.2,int(SR*.95)),72.56,.85)
m.add(crack(1900),72.56,.6);m.add(crack(1500),73.22,.7)
m.add(shatter(3.3,420,1.25,.7),73.80,1.35);m.add(boom(),73.80,.9);m.add(splosh(2.0),73.86,.5);m.add(shards_air(2.6),74.5,.8);m.add(whoosh(1.1,120,900),75.85,.35);m.add(whoosh(.7,200,1500),74.85,.35)
# stage
m.add(whoosh(.35),78.55,.25);m.add(thud(),80.05,.25);m.add(shout(1.05,330),80.22,.40)
for i in range(11): m.add(shout(.17,300+9*i),81.55+i*.205,.16);m.add(glass(640+(i%4)*22,.5,.5,3),81.58+i*.205,.20)
m.add(shout(.55,F0/2),83.42,.34);m.add(shatter(2.0,220,.9),83.86,1.0);m.add(shards_air(1.3),84.2,.5)
m.add(boom(),86.74,.55);m.add(shout(1.2,330),85.55,.22)
# both conditions
m.add(fade(tone(1.3,F0,[(0,.2),(1.3,.2)]),.05,.2),88.7,.12);m.add(fade(tone(1.0,190,[(0,.7),(1,.7)],h=(1,.7,.5,.3)),.03,.2),90.18,.34)
m.add(tick(700),90.0,.3);m.add(tick(700),90.7,.3);m.add(ding(1320),89.35,.22);m.add(ding(1320),91.1,.22)
# rewind
x=shatter(1.55,240,.5)[::-1];m.add(x*np.linspace(.2,1,len(x)),93.45,.62);m.add(glass(F0,1.6,.8,1.4),95.0,.5)
# radio: static -> lock
t_=T(2.5);st=bp(R.normal(0,1,len(t_)),700,5200)*np.interp(t_,[0,.06,1.0,1.12,2.5],[0,.55,.45,.02,.0]);sq=np.sin(2*np.pi*np.cumsum(2400-1900*np.clip(t_/1.05,0,1))/SR)*np.interp(t_,[0,.1,.95,1.08],[0,.10,.16,0]);m.add(st+sq,95.4,.42)
for k,n in enumerate([0,4,7,12,7,4]): m.add(ding(392*2**(n/12))*.8,96.55+k*.24,.24)
# MRI knocking
for k in range(20): m.add(np.sign(np.sin(2*np.pi*(190 if k%2 else 210)*T(.09)))*np.exp(-T(.09)*26)*.4,98.2+k*.14,.16)
m.add(fade(lp(R.normal(0,1,int(SR*2.6)),180)*2,.2,.4),98.1,.22)
# wind + structure
m.add(fade(bp(R.normal(0,1,int(SR*2)),160,620)*(1+.4*np.sin(2*np.pi*1.05*T(2))),.3,.4),101.05,.42);m.add(creak(1.4,90),101.4,.28)
m.add(np.sin(2*np.pi*46*T(1.6))*np.sin(np.pi*T(1.6)/1.6),103.0,.35);m.add(metal(120),103.4,.18)
# swings
m.add(ding(780),106.70,.35);m.add(whoosh(.8,200,2400),106.75,.35);m.add(ding(1040),107.9,.32);m.add(whoosh(.9,200,2800),107.95,.42)
m.add(thud(),108.36,.75);m.add(creak(.5,170),108.45,.2)
m.add(shards_air(1.5),109.95,.5);m.add(tick(3000),110.4,.25)
m.add(tone(1.95,F0,[(0,0),(1.6,.10),(1.95,.10)]),111.75,.55)
m.done(bgm=[(0,0),(4.9,0),(6.4,.9),(17.6,.9),(18.3,.0),(20.6,.0),(23.0,.8),(25.9,.8),(26.4,.35),(30.8,.45),(37.6,.6),(39.3,.0),(40.12,.0),(41.0,1),(61,1),(69,.9),(70.2,.35),(72.5,.0),(76.2,.0),(77.4,1),(93.3,.95),(95.2,.8),(105,1),(112.6,.9),(113.7,.0)],bgm_gain=.17,sfx_gain=1.05)
