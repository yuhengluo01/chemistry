import sys;sys.path.insert(0,'kit')
from mixlib import *
m=Mix('fountain');A=m.add;R=np.random.default_rng(9)
def seq(fn,t0,t1,n,g=.2,p=1.):
    for k in range(n):
        u=(k+R.random()*.8)/n;A(fn(u),t0+(t1-t0)*u**p,g*(.5+.7*R.random()))
def spray(d,br=1.):  # pressurised jet hitting glass: hiss + patter + gurgle
    t=T(d);w=np.interp(t,np.arange(0,d+.05,.04),.7+.3*R.random(len(np.arange(0,d+.05,.04))));x=bp(nz(d),1100,8500)*.34*w*br+bp(nz(d),260,900)*.55*w
    for k in range(int(d*42)):
        i=int(R.random()*(d-.05)*SR);q=T(.045);x[i:i+len(q)]+=np.sin(2*np.pi*(700+2100*R.random()+5000*q)*q)*np.exp(-q*95)*(.08+.34*R.random()**2)
    return x
def ting(f,d=.9):
    t=T(d);return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(5+4*i))*a for i,(k,a) in enumerate([(1,.5),(2.76,.28),(5.4,.12)]))
def rise(d,f0=170,f1=900):   # water column climbing a tube
    t=T(d);u=t/d;f=f0*(f1/f0)**(u**1.4);return (np.sin(2*np.pi*np.cumsum(f)/SR)*.30+bp(nz(d),300,2600)*.35)*(.25+.75*u)*np.clip((d-t)/.03,0,1)*(1+.4*np.sin(2*np.pi*np.cumsum(9+16*u)/SR))
def buzzx():
    t=T(.34);return np.tanh(3*np.sin(2*np.pi*118*t))*.45*np.exp(-t*5)*np.clip(t/.006,0,1)
def tick(f=2600):
    t=T(.05);return np.sin(2*np.pi*f*t)*np.exp(-t*110)+bp(nz(.05),3000,12000)*np.exp(-t*160)*.5
def squeeze():
    t=T(.32);return np.sin(2*np.pi*np.cumsum(420+260*np.sin(np.pi*t/.32)+40*np.sin(2*np.pi*33*t))/SR)*np.sin(np.pi*t/.32)*.28+bp(nz(.32),1500,6000)*np.exp(-((t-.2)/.07)**2)*.6
def fly(d,die=0):
    t=T(d);f=208+22*np.sin(2*np.pi*.9*t)+12*np.sin(2*np.pi*3.1*t)
    if die:f=f+45*np.sin(2*np.pi*7*t);f=f*np.where(t>.75,np.exp(-(t-.75)*2.3),1)
    ph=np.cumsum(f)/SR;x=2*(ph%1)-1;am=.55+.45*np.sin(2*np.pi*(.5*t+.2))
    if die:am=.9*np.clip((d-t)/.1,0,1)
    return bp(x,350,3800)*am
def puff(d=.7):
    t=T(d);p=np.sin(2*np.pi*np.cumsum(72+34*np.exp(-t*5)+8*np.sin(2*np.pi*11*t))/SR);return lp(np.tanh(4*p),900)*np.sin(np.pi*t/d)**.6*.8+bp(nz(d),200,1600)*np.sin(np.pi*t/d)*.4
def grow(d):
    t=T(d);w=np.interp(t,np.arange(0,d+.03,.02),R.random(len(np.arange(0,d+.03,.02))));return bp(nz(d),1500,9000)*w*np.sin(np.pi*t/d)**.8*.9+riser(d)*.35
def sad():
    t=T(.75);return np.sin(2*np.pi*np.cumsum(330*2**(-t*1.4)+7*np.sin(2*np.pi*6*t))/SR)*np.sin(np.pi*np.clip(t/.75,0,1))**.5*.5
def shim(d=1.2):
    t=T(d);return sum(np.sin(2*np.pi*f*t+k)*(.5+.5*np.sin(2*np.pi*(3+k)*t)) for k,f in enumerate([1046,1318,1568,2093]))*.13*np.sin(np.pi*t/d)
F=fade
# 0 hook, rewind
A(F(spray(2.0),.01,.1),0,.85);A(boom(),0,.30);A(splash(2.0)[::-1][-int(.62*SR):],1.86,.55);A(whoosh(.6,400,5000)[::-1],1.85,.6)
# dropper
A(squeeze(),2.86,.9);seq(lambda u:drip(),3.08,3.95,9,.5);A(rise(1.85),4.18,.95);A(riser(1.3),4.75,.45)
# burst
A(boom(),6.04,.85);A(splash(2.2),6.05,.95);A(F(spray(2.8),.02,.2),6.06,.9);A(whoosh(.35),7.2,.35)
A(lp(spray(2.6),900),8.84,.55);seq(lambda u:drip(),9.0,11.3,7,.28);A(pop_(520),10.36,.35)
A(rise(1.45,200,1100),11.58,.9);A(whoosh(.5,200,1400),13.0,.8);A(lp(splash(1.8),2600),13.05,.8);A(shim(1.1),13.45,.9);A(ding(1175),13.64,.45)
# the flask
A(whoosh(.5),14.65,.4);A(ting(2300,1.2),17.95,.22);seq(lambda u:bloop(330+520*u),19.28,20.15,26,.26);A(ding(988),21.08,.35)
A(whoosh(.45),22.15,.4);seq(lambda u:drip() if R.random()<.5 else bloop(500+700*R.random()),24.1,25.95,46,.30,.8);A(whoosh(.4),25.85,.35)
# 700 cups
A(ting(1500),26.1,.40);A(whoosh(1.5,150,1500),26.85,.7);seq(lambda u:ting(900*2**(int(u*14)/7),.5),27.4,28.65,34,.20);A(boom(),28.62,.55);A(shim(2.2),28.6,.4);A(whoosh(2.2,120,900),29.4,.45)
A(riser(1.35),32.2,.95);A(whoosh(1.7,250,6000),32.5,1.0);A(splash(1.5),33.2,.8);A(F(fizz(1.2)),33.25,1.2);A(boom(),33.32,.55);A(bloop(260),34.32,.7)
seq(lambda u:drip() if u<.7 else bloop(700),34.75,36.45,30,.28);A(ting(1318,1.6),36.94,.42);A(sonar()*.6,36.95,.16)
# pressure
A(whoosh(.35),38.0,.35);seq(lambda u:bloop(350+400*u),38.32,38.95,16,.24);seq(lambda u:bloop(260+200*u),40.66,41.4,16,.26);A(whoosh(.4),41.8,.4)
seq(lambda u:tick(2200+2600*R.random()),42.0,46.1,95,.34);seq(lambda u:tick(1700+900*R.random()),46.1,47.6,34,.42);seq(lambda u:drip(),46.1,47.05,18,.34)
seq(lambda u:tick(1100+900*R.random()),47.7,50.1,60,.26);A(whoosh(.35),47.95,.5);A(thud(),48.3,.75);A(creak(.55,120),50.15,.35);A(boom(),50.2,.8);A(rise(.68,220,1300),50.16,.9)
A(boom(),50.8,.8);A(splash(2.0),50.8,.9);A(F(spray(6.8),.02,.3),50.8,.42);A(whoosh(.4,300,1600)[::-1],52.9,.45);A(buzzx(),53.32,.8);A(whoosh(.4),55.1,.45);A(thud(),56.48,.95);A(ding(1175),56.62,.5)
# red
A(F(spray(2.7),.05,.15),57.7,.5);A(whoosh(.35),60.3,.3)
for t in(61.42,61.98,62.54):A(drip(),t,.95)
seq(lambda u:ting(2500+900*R.random(),.3),64.0,65.4,9,.13);A(drip(),66.27,1.1);A(shim(1.4),66.3,1.1);A(whoosh(1.0,150,1200),66.3,.6);A(ding(1318),67.05,.45)
A(whoosh(.45),67.6,.45);A(bloop(340),70.02,.8);A(tick(1500),70.05,.7);A(whoosh(.7,200,1500),71.15,.5);A(crack(1500),72.5,.35);A(ding(1568),72.55,.45);A(shim(1.6),72.6,.6)
A(whoosh(.4),75.45,.4);seq(lambda u:bloop(500+300*R.random()),75.9,77.2,20,.22);A(lp(riser(1.3),2500),76.15,.7);A(ding(1175),77.5,.45)
A(F(spray(8.2),.1,.3),77.95,.34);A(pop_(520),81.47,.5);seq(lambda u:drip(),82.1,83.4,22,.26);A(pop_(620),84.87,.5);A(shim(1.2),84.9,.7);A(ding(1318),85.38,.4)
# traps
A(whoosh(.35),86.15,.4);A(F(lp(spray(2.7),1500)),86.25,.45)
for k,t in enumerate((87.73,87.97,88.17)):A(pop_(420+130*k),t,.6)
for a,x,o in((88.92,89.48,89.83),(90.5,91.04,91.39),(92.12,92.72,93.07)):A(whoosh(.28),a-.08,.4);A(buzzx(),x,.65);A(ding(1318),o,.45)
A(F(bp(nz(1.8),3000,11000)*.45),92.2,.55);A(F(lp(spray(1.5),1800)),88.95,.4);A(whoosh(.35),93.98,.4);A(F(lp(spray(1.4),1100)),94.05,.4);A(sad(),95.35,.8);A(drip(),96.1,.4)
# toilet
A(creak(.7,230),96.45,.55);A(fly(3.5),96.7,.34);A(F(fizz(1.6)),97.4,.6);A(creak(.25,300),99.05,.5);A(metal(420),99.28,.45);A(puff(),99.2,.95);A(puff(.9),100.08,.8);A(fly(1.26,1),100.2,.48);A(tick(900),101.46,1.1);A(ting(1760,.8),101.5,.35)
# fertiliser, wheat, rice
seq(lambda u:tick(1400+2600*R.random()),102.64,104.4,120,.34);A(F(bp(nz(1.9),1800,8000)*.3),102.6,.6);seq(lambda u:bloop(500+600*u),104.42,105.0,9,.22)
A(grow(1.25),105.08,1.0);A(shim(1.2),105.95,.7);A(ding(988),106.45,.45);A(whoosh(.4),107.1,.4);seq(lambda u:ting(1100+900*R.random(),.45),107.25,108.9,22,.17)
# bottle
A(whoosh(.35),109.05,.4);A(ting(1250,1.4),109.42,.75);A(ting(1330,.8),109.6,.3);A(thud(),109.42,.3);seq(lambda u:bloop(300+700*u),112.42,114.2,36,.24,.75);A(ding(1175),114.2,.4)
A(splash(1.6),114.9,.5);A(boom(),114.9,.35);A(F(spray(5.6),.05,.01),114.9,.62);A(whoosh(1.4,150,1200),116.6,.4)
# duck effects under the voice with look-ahead, so sentence onsets are never masked
from scipy.ndimage import maximum_filter1d,uniform_filter1d
v=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',m.d+'vo.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
v=np.abs(v)/np.abs(v).max();e=np.zeros(len(m.s));n=min(len(v),len(e));e[:n]=uniform_filter1d(v[:n],int(.03*SR));e=uniform_filter1d(maximum_filter1d(e,int(.26*SR)),int(.12*SR));m.s*=1-.70*np.clip(e/.10,0,1)
m.done(bgm_gain=.12,sfx_gain=.95,bgm=[(0,0),(5.95,0),(6.1,1),(32.0,1),(32.5,.55),(34.2,.9),(36.35,.9),(36.6,0),(38.0,0),(38.4,.9),(50.0,.75),(50.8,1),(57.5,.8),(94.0,.95),(95.3,.95),(96.4,.45),(102.4,.5),(103.0,1),(112.2,.9),(113.4,.35),(114.9,1),(119.6,.9),(120.4,.2)])
