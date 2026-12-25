# Shared sound design. Usage in ep/<slug>/mix.py:
#   import sys;sys.path.insert(0,'kit')  (run from the project root: python3 ep/<slug>/mix.py)
#   from mixlib import *
#   m=Mix('<slug>'); m.add(whoosh(.4),2.1,.4); m.add(ding(1320),5.0,.35); ... ; m.done(bgm=[(0,0),(3,1),(60,1),(60.1,0),(62,1)])
# m.add(sound,time_seconds,gain). done() ducks sfx under the voice automatically and writes C.wav
import numpy as np,soundfile as sf,subprocess,json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from scipy.signal import butter,sosfilt
SR=44100;rng=np.random.default_rng(4)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'bandpass',fs=SR,output='sos'),x)
def lp(x,a): return sosfilt(butter(2,a,'low',fs=SR,output='sos'),x)
T=lambda d:np.arange(int(SR*d))/SR
nz=lambda d:rng.normal(0,1,int(SR*d))
def boom():
    t=T(1.6);return np.sin(2*np.pi*np.cumsum(38+95*np.exp(-t*16))/SR)*np.exp(-t*3.2)+lp(nz(1.6),500)*np.exp(-t*9)*2.2+bp(nz(1.6),1500,9000)*np.exp(-t*45)*1.2
def crack(f=700):
    o=np.zeros(int(SR*.35));t=T(.35)
    for k in range(4):
        i=int(rng.random()*.05*SR);q=t[:len(t)-i];o[i:]+=np.sin(2*np.pi*f*(1+k*.63+rng.random()*.2)*q)*np.exp(-q*(38+20*k))*.5
    return o+bp(nz(.35),900,6000)*np.exp(-t*50)
def splash(d=2.6):
    t=T(d);x=bp(nz(d),500,9000)*np.exp(-t*1.7)*(1-np.exp(-t*30));w=np.interp(t,np.arange(0,d+.02,.02),.5+rng.random(len(np.arange(0,d+.02,.02))));return x*w*1.3+lp(nz(d),900)*np.exp(-t*3)*1.0
def clat():
    o=np.zeros(int(SR*2));
    for k in range(9):
        c=crack(350+rng.random()*700)*(.25+.5*rng.random());i=int((.25+rng.random()*1.2)*SR);o[i:i+len(c)]+=c
    return o
def metal(f=520):
    t=T(1.2);return sum(np.sin(2*np.pi*f*m*t)*np.exp(-t*(5+3*i))*a for i,(m,a) in enumerate([(1,.5),(2.76,.35),(5.4,.2)]))
def pour(d=.55):
    t=T(d);x=bp(nz(d),500,3500)*.5
    for k in range(26):
        i=int(rng.random()*(d-.06)*SR);q=T(.05);x[i:i+len(q)]+=np.sin(2*np.pi*(500+900*rng.random()+4000*q)*q)*np.exp(-q*70)*.7
    return x*np.sin(np.pi*t/d)**.5
def creak(d,f0=180):
    t=T(d);r=np.cumsum(28+22*np.sin(t*3)+14*rng.random(len(t)))/SR;p=(np.diff(np.floor(r),prepend=0)>0).astype(float);q=T(.05);h=np.sin(2*np.pi*f0*2.7*q)*np.exp(-q*90)+.6*np.sin(2*np.pi*f0*6.1*q)*np.exp(-q*130);return np.convolve(p,h)[:len(t)]*np.linspace(.3,1,len(t))
def whoosh(d=.5,a=300,b=3500):
    t=T(d);return bp(nz(d),a,b)*np.sin(np.pi*t/d)**2
def riser(d):
    t=T(d);return bp(nz(d),400,7000)*(t/d)**3+np.sin(2*np.pi*np.cumsum(90+260*(t/d)**2)/SR)*(t/d)**2*.5
def thud():
    t=T(.6);return np.sin(2*np.pi*np.cumsum(55+80*np.exp(-t*30))/SR)*np.exp(-t*10)*1.2+metal(310)[:len(t)]*.35+lp(nz(.6),900)*np.exp(-t*35)*1.4
def quack(f=620,d=.22):
    t=T(d);f0=f*(1+.45*np.sin(np.pi*t/d));ph=np.cumsum(f0)/SR;x=np.tanh(3*np.sin(2*np.pi*ph)+1.2*np.sin(4*np.pi*ph));return bp(x,700,3600)*np.sin(np.pi*t/d)**.6
def bloop(f=420):
    t=T(.14);return np.sin(2*np.pi*np.cumsum(f+1500*t*4)/SR)*np.exp(-t*24)
def ding(f=1320):
    t=T(1.1);return sum(np.sin(2*np.pi*f*m*t)*np.exp(-t*(4+3*i))*a for i,(m,a) in enumerate([(1,.5),(2,.25),(3.01,.12)]))
def boing(d=.9):
    t=T(d);return np.sin(2*np.pi*np.cumsum(150+60*np.exp(-t*4)*np.cos(16*t))/SR)*np.exp(-t*4)+bp(nz(d),200,1500)*np.exp(-t*20)*.6
def fizz(d):
    x=bp(nz(d),2500,11000)*.10;n=int(d*70)
    for k in range(n):
        i=int(rng.random()*(d-.03)*SR);q=T(.02);x[i:i+len(q)]+=np.sin(2*np.pi*(900+3200*rng.random()+9000*q)*q)*np.exp(-q*230)*(.15+.5*rng.random()**3)
    return x
def fire(d,seed=0):
    t=T(d);r=np.random.default_rng(seed);k=np.arange(0,d+.12,.09);w=np.interp(t,k,.55+.45*r.random(len(k)));x=lp(nz(d),420)*2.6*w+bp(nz(d),400,2400)*.35*w**2
    for j in range(int(d*11)):
        i=int(r.random()*(d-.03)*SR);q=T(.022);x[i:i+len(q)]+=r.normal(0,1,len(q))*np.exp(-q*(250+400*r.random()))*(.3+1.1*r.random()**4)
    return x
def ign(d=1.3):
    t=T(d);return lp(nz(d),900)*np.exp(-((t-.16)/.20)**2)*4+bp(nz(d),300,4000)*np.exp(-t*4)*(1-np.exp(-t*40))*1.1+np.sin(2*np.pi*np.cumsum(50+60*np.exp(-t*9))/SR)*np.exp(-t*4)*.9
def fade(x,a=.05,b=.2):
    t=np.arange(len(x))/SR;return x*np.clip(t/a,0,1)*np.clip((len(x)/SR-t)/b,0,1)
def drip():
    t=T(.22);return np.sin(2*np.pi*np.cumsum(700+2600*t*3)/SR)*np.exp(-t*26)+bp(nz(.22),2000,9000)*np.exp(-t*70)*.3
def sonar():
    t=T(2.4);return (np.sin(2*np.pi*1180*t)+.3*np.sin(2*np.pi*1187*t))*np.exp(-t*2.1)*np.clip(t/.01,0,1)
def breath(d):
    t=T(d);return bp(nz(d),500,3200)*np.sin(np.pi*np.clip(t/d,0,1))**.7
def water(d): return lp(nz(d),320)*.9+bp(nz(d),200,700)*.15*(1+np.sin(2*np.pi*.6*T(d)))
def pop_(f=520): return bloop(f)
def heart():
    t=T(.35);return np.sin(2*np.pi*np.cumsum(48+40*np.exp(-t*30))/SR)*np.exp(-t*11)

class Mix:
    def __init__(self,slug):
        self.d=f'{ROOT}/ep/{slug}/';self.D=json.load(open(self.d+'meta.json'))['dur'];self.N=int(SR*self.D);self.s=np.zeros(self.N+SR*8)
    def add(self,x,t,g=1.):
        i=int(t*SR);x=np.asarray(x,float)
        if i<0 or i+len(x)>len(self.s):x=x[:max(0,len(self.s)-i)]
        self.s[i:i+len(x)]+=x*g
    def done(self,bgm=((0,0),(2,1)),bgm_gain=.17,sfx_gain=1.05):
        N,D=self.N,self.D;s=np.tanh(self.s[:N]*.75)*.72
        rd=lambda f,*o:np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error',*o,'-i',f,'-t',str(D),'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
        b=rd(ROOT+'/a/vibe_bgm.mp3','-stream_loop','3');b/=np.abs(b).max();bg=np.zeros(N);m=min(N,len(b));bg[:m]=b[:m]
        T_=np.arange(N)/SR;bg*=np.interp(T_,[p[0] for p in bgm],[p[1] for p in bgm])*np.clip((D-T_)/.6,0,1)
        y=rd(self.d+'vo.mp3');y/=np.abs(y).max();v=np.zeros(N);v[:min(N,len(y))]=y[:N]
        env=np.clip(lp(np.abs(v),6)/.09,0,1);duck=1-.72*env
        se=np.sqrt(np.maximum(lp((s*sfx_gain*duck)**2,9),1e-9));cap=np.interp(env,[0,.35,1],[.30,.065,.023]);s=s*np.minimum(1,cap/se)
        x=np.tanh((v*.95+s*sfx_gain*duck+bg*bgm_gain*duck)*1.05);x=x/np.abs(x).max()*.93;sf.write(self.d+'C.wav',np.stack([x,x],1),SR);print('C.wav ok',round(D,2))
