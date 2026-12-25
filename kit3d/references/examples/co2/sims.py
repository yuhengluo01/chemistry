import sys;sys.path.insert(0,'./ep/co2')
from fluid import *
name=sys.argv[1];F0=int(sys.argv[2]) if len(sys.argv)>2 else 0;F1=int(sys.argv[3]) if len(sys.argv)>3 else 10**6;ST=int(sys.argv[4]) if len(sys.argv)>4 else 1
HH=[.50,.62,.45,.58,.50];CZ=[0,-.05,.03,-.04,.02];CX=[(i-2)*.72 for i in range(5)]
if name=='pour':     # signature shot, video time 19.15 .. 27.7
    sol=[(0,CX[i],CZ[i],.165,HH[i]) for i in range(5)]
    s=Sim([-2.5,0,-1.1],[2.5,1.75,1.3],.031,.0140,2600000,sol,g=4.3,conf=.6,turb=.050);t0=19.15;N=257;w0=1.35e-7
    cams={'A':camera([.45,1.25,6.4],[0,.90,0],20.8),'B':camera([.35,.55,3.4],[-.25,.36,0],24)}
    K=POSE['cup3'];T=time.time()
    for f in range(min(N,F1)):
        for q in range(2):
            t=t0+(f+q/2)/30;lip=kf(t,K['lip']);a=float(kf(t,K['tilt']));rate=np.clip((t-22.15)/.5,0,1)*np.clip((27.3-t)/1.2,0,1)
            n=int(7600*rate)
            if n:
                r=s.rng;zz=(r.random(n)+r.random(n)-1)*.27+.0;edge=np.sqrt(np.maximum(0,1-(zz/.35)**2));x=lip[0]-(1-edge)*.36*np.cos(a)+r.normal(0,.018,n)+.01;y=lip[1]+.02+(1-edge)*.36*np.sin(a)*.25+r.random(n)*.085
                st=(np.sin(zz*31+t*9+2*np.sin(t*4))*np.sin(zz*53-t*13+1)+.55*np.sin(zz*97+t*21)*np.sin(t*17+zz*20));s.emit(np.stack([x-.10,y,zz],1),w0*2.4*np.clip(.75+1.25*st,.04,3))
            def push(s,dt,t):
                m=np.exp(-((s.X-lip[0]+.08)/.09)**2-((s.Y-lip[1]-.04)/.08)**2-(s.Z/.26)**4)*rate;s.u[0]+=m*(.55-s.u[0])*.5
            if s.nP:s.step(1/60,t,push)
        if f>=F0 and f%ST==0:
            fill=None;den=float(np.clip((t-19.75)/.9,0,1));org,c,sn=cupframe(lip,a);lv=lip[1]+.02 if t>21.2 else org[1]+.1+1.2*den**1.2
            V=s.volume(cupgas(lip,a,0,lv,t,.5,min(1,den*3)*(1 if t<26 else max(0,1-(t-26)/.8))));render(s,V,{k:c for k,c in cams.items() if (k=='A' and t<26.1) or (k=='B' and t>25.8)},1200,675,15,'pour',f)
            if f%15==0:print(f,round(time.time()-T),'vm',round(s.vm,2),'n',s.nP,flush=True)
def streak(zz,t,k=1.):return np.clip(.75+1.25*(np.sin(zz*31*k+t*9+2*np.sin(t*4))*np.sin(zz*53*k-t*13+1)+.55*np.sin(zz*97*k+t*21)*np.sin(t*17+zz*20)),.04,3)
def run(s,N,emit,rend,sub=2,pre=0,dt=1/60):
    T=time.time()
    for f in range(-pre,min(N,F1)):
        for q in range(sub):
            t=(f+q/sub)/30;fo=emit(s,t)
            if s.nP:s.step(dt,t,fo)
        if f>=F0 and f%ST==0:rend(s,f)
        if f%20==0:print(name,f,round(time.time()-T),'vm',round(s.vm,2),'n',s.nP,flush=True)
if name=='edge':     # gas creeps over the table top and pours over its front edge. t=0 -> video 27.55
    sol=[(1,-3,3,-.12,0,-3,.30,1)]+[(0,x,-.35,.165,h) for x,h in((-.95,.5),(0,.6),(.95,.46))]
    s=Sim([-1.95,-1.5,-1.0],[1.95,.8,1.25],.034,.0185,2400000,sol,g=3.6,conf=.6,turb=.05);cams={'':camera([.55,.42,4.6],[0,-.22,0],27)}
    def em(s,t):
        n=9000;r=s.rng;x=(r.random(n)*2-1)*1.5;s.emit(np.stack([x,.01+r.random(n)*.13,-.75+r.random(n)*.1],1),1.9e-6*streak(x*.45,t)*(.55+.45*np.cos(x*1.2)))
        def fo(s,dt,t):m=np.exp(-((s.Z+.7)/.12)**2-((s.Y-.07)/.09)**2)*(abs(s.X)<1.55);s.u[2]+=m*(.9-s.u[2])*.35
        return fo
    run(s,86,em,lambda s,f:render(s,s.volume(),cams,960,540,13,'edge',f),pre=62)
if name=='ring':     # gas sinks and surrounds one candle. t=0 -> video 56.85
    sol=[(0,0,0,.21,.62)]
    s=Sim([-1.6,0,-.95],[1.6,1.9,.95],.032,.0165,2600000,sol,g=2.6,conf=.6,turb=.045);cams={'':camera([0,1.12,5.0],[0,.98,0],21.5)}
    def em(s,t):
        k=np.clip(t/.4,0,1)*np.clip((5.2-t)/.6,0,1);n=int(8200*k);r=s.rng
        if n:
            a=r.random(n)*6.283;sd=np.where(np.cos(a)>0,1,-1);x=1.18*np.cos(a)*(.92+.2*r.random(n));z=.70*np.sin(a)*(.9+.2*r.random(n));s.emit(np.stack([x,1.80+r.random(n)*.05,z],1),2.6e-6*streak(a*.17,t))
        def fo(s,dt,t):
            lit=np.clip((4.9-t)/.4,0,1);m=np.exp(-(s.X**2+s.Z**2)/.10**2)*np.clip((s.Y-.62)/.1,0,1)*lit;s.u[1]+=m*(1.5*np.exp(-np.maximum(0,s.Y-1.2)/.6)-s.u[1])*.12
        return fo
    run(s,172,em,lambda s,f:render(s,s.volume(),cams,960,540,10,'ring',f))
if name=='bag':      # stream into a paper bag. t=0 -> video 44.4 ; mirrored in x
    x0,x1,y0,y1,z0,z1=-1.29,-.71,-.45,.34,-.20,.20;w=.05
    sol=[(1,x0-w,x0,y0,y1,z0-w,z1+w,1),(1,x1,x1+w,y0,y1,z0-w,z1+w,1),(1,x0-w,x1+w,y0,y1,z0-w,z0,1),(1,x0-w,x1+w,y0,y1,z1,z1+w,1),(1,x0-w,x1+w,y0-w,y0,z0-w,z1+w,1)]
    s=Sim([-2.2,-1.0,-.75],[.1,1.45,.75],.028,.0155,1800000,sol,g=4.0,conf=.6,turb=.04);cams={'':camera([0,.75,6.6],[0,.35,0],24)};K=POSE['cupb']
    def em(s,t):
        T=t+44.4;lip=kf(T,K['lip']);a=float(kf(T,K['tilt']));k=np.clip((T-45.0)/.3,0,1)*np.clip((47.0-T)/.35,0,1);n=int(7000*k);r=s.rng;s.lp=(lip,a,T)
        if n:zz=(r.random(n)+r.random(n)-1)*.17;s.emit(np.stack([lip[0]-.06+r.normal(0,.014,n),lip[1]+.01+r.random(n)*.06,zz],1),2.2e-7*1.1*streak(zz*1.4,t))
        def fo(s,dt,t):m=np.exp(-((s.X-lip[0]+.04)/.08)**2-((s.Y-lip[1]-.03)/.07)**2-(s.Z/.2)**4)*k;s.u[0]+=m*(.42-s.u[0])*.5
        return fo
    def rd(s,f):
        lip,a,T=s.lp;V=s.volume(cupgas(lip,a,0,None,T,.5,float(np.clip((47.2-T)/.7,0,1))));render(s,V,cams,960,540,15,'bag',f)
    run(s,108,em,rd)
HT=[.24,.42,.60,.78,.96];XT=[-.86,-.34,.18,.70,1.22]
if name in('tank','bell'):
    sol=[(0,x,0,.125,h) for x,h in zip(XT,HT)];lo,hi=[-1.55,0,-.42],[1.55,1.78,.42];cams={'':camera([0,1.0,6.4],[0,.86,0],21)};lev=[]
def prof(V):return V.mean(axis=(0,2)).round(4).tolist()
def surf(V,s,up=1):   # gas concentration around each flame, and surface height at each candle
    o=[]
    for x,h in zip(XT,HT):
        i=int((x-s.o[0])/s.hv);c=V[i-9:i+10,:,14:-14].mean(axis=(0,2));o.append([round(float(v),3) for v in (c[int((h+.10)/s.hv)],c[int((h+.25)/s.hv)])]+[round(float((c>.22).sum()*s.hv),2)])
    return o
if name in('tank','bell'):FULL=1.
if name=='tank':     # cold gas poured down the left wall
    s=Sim(lo,hi,.034,.0175,3000000,sol,g=3.0,conf=.5,turb=.018,damp=float(os.environ.get('DP','.2')));s.full=.8;s.settle=.45
    def em(s,t):
        k=.45+.55*np.clip((t-1.5)/2.6,0,1);k*=np.clip((t-.55)/.2,0,1);n=int(4100*k);r=s.rng;s.t=t
        if n:zz=(r.random(n)*2-1)*.36;s.emit(np.stack([-1.52+min(3.03,.35+1.5*max(0,t-.55))*r.random(n)**1.35,.01+r.random(n)*.09,zz],1),4.6e-7*2.6*streak(zz,t))
        def fo(s,dt,t):
            s.u*=float(np.exp(-dt*1.1));w=.22*dt*np.exp(-((s.X+1.25)/.5)**2)*(s.Y<1.4);s.u[1]+=w*np.sin(s.Z*9+t*2.2)*np.sin(t*1.7+s.X*5);s.u[0]+=.10*dt*np.sin(s.Y*7+t*1.3+s.Z*4)
        return fo
    def sheet(s,V):   # thin curtain running down the wall until it meets the layer
        t=s.t;ny,nz=V.shape[1:];y=(np.arange(ny)+.5)*s.hv;z=(np.arange(nz)+.5)*s.hv+s.o[2];Y,Z=np.meshgrid(y,z,indexing='ij');lv=s.lv;d=np.maximum(0,1.70-Y);tf=np.sqrt(2*d/2.6+.02)-.14;ts=t-tf
        q=np.clip(.55+.75*np.sin(Z*31+ts*7+2*np.sin(ts*3))*np.sin(Z*47-ts*11)+.5*np.sin(Z*83+ts*17),.05,2)*np.clip(ts/.12,0,1)*np.clip(1-(abs(Z)/(.20+.07*d))**4,0,1)*(Y<1.71)*np.clip((Y-lv+.10)/.1,0,1)/(1+.5*d)
        x=(np.arange(12)+.5)*s.hv;c=.045+.022*np.sin(Z*9+ts*5)+.018*d*np.sin(Y*13+t*6+Z*5)
        for i in range(12):V[i]+=(1.25*q*np.exp(-((x[i]-c)/(.028+.022*d))**2)).astype(np.float32)
    def rd(s,f):W=s.volume();s.lv=float((W[8:30].mean(axis=(0,2))>.2).sum()*s.hv);V=s.volume(sheet);lev.append(surf(W,s));render(s,V,cams,960,540,4.8,'tank',f//2);json.dump(lev,open(D+'tank.json','w'))
    ST=2;run(s,440,em,rd)
if name=='bell':     # hot gas rises from the flames and collects under the roof
    s=Sim(lo,hi,.034,.0175,3000000,sol,g=-2.6,conf=.8,turb=.04);s.full=.9;s.settle=.32;out=[1e9]*5
    def em(s,t):
        r=s.rng;P=[];nn=int(760*np.clip(t/.5,0,1)*(1+.18*sum(q<1e8 for q in out)))
        L=lev[-1] if lev else None
        for i in range(5):
            if L is not None and out[i]>1e8:
                if L[i][1]>.34 and (i==4 or t-out[i+1]>.6):out[i]=t;print('out',i,round(t,2),flush=True)
            k=1 if t<out[i] else 0;n=int(nn*k)
            if n:a=r.random(n)*6.283;q=.055*np.sqrt(r.random(n));P.append(np.stack([XT[i]+q*np.cos(a),HT[i]+.42+r.random(n)*.06,q*np.sin(a)],1))
        if P:P=np.concatenate(P);s.emit(P,1.15e-6*2.0*np.clip(.8+.6*np.sin(P[:,0]*90+t*11)*np.sin(P[:,2]*80-t*9),.1,2))
        def fo(s,dt,t):
            for i in range(5):
                if t<out[i]:m=np.exp(-((s.X-XT[i])**2+s.Z**2)/.07**2)*np.exp(-((s.Y-HT[i]-.4)/.2)**2);s.u[1]+=m*(1.3-s.u[1])*.35
            s.u*=float(np.exp(-dt*1.2))
        return fo
    def rd(s,f):V=s.volume();lev.append(surf(V,s));render(s,V,cams,960,540,6.5,'bell',f//2);json.dump({'lev':lev,'out':out},open(D+'bell.json','w'))
    ST=2;run(s,440,em,rd)
if name=='ext':      # extinguisher jet. t=0 -> video 109.0
    sol=[(1,-3,3,-.2,0,-3,3,1)]
    s=Sim([-2.4,0,-.9],[2.4,2.0,1.0],.034,.0185,2600000,sol,g=1.3,conf=.8,turb=.07,damp=.1);cams={'':camera([.2,1.05,6.2],[0,.88,0],20.5)};n0=np.array([-1.22,1.10,.05]);d=np.array([.93,-.36,0]);d/=np.linalg.norm(d)
    def em(s,t):
        k=np.clip((t-.15)/.1,0,1)*np.clip((1.75-t)/.15,0,1);n=int(17000*k);r=s.rng
        if n:
            a=r.random(n)*6.283;q=.07*np.sqrt(r.random(n));e1=np.array([-d[1],d[0],0]);l=r.random(n)[:,None]*.12;s.emit(n0+l*d+(q*np.cos(a))[:,None]*e1+(q*np.sin(a))[:,None]*np.array([0,0,1.]),1.0e-6*(.5+1.0*r.random(n))*np.clip(.9+.8*np.sin(t*57)*np.sin(t*23+1),.15,2))
        s.P[:,3]*=.996 if t<1.9 else .972
        def fo(s,dt,t):
            Q=s.P[:s.nP];rel=Q[:,:3]-n0;ll=rel@d;pr_=rel-ll[:,None]*d;on=(ll>0)&(ll<2.1)&(Q[:,3]>0)&(np.linalg.norm(pr_,axis=1)<.16+.34*np.maximum(ll,0));g=np.zeros(len(Q));g[on]=1-ll[on]/2.1
            kk=max(k,.0);Q[:,:3]+=(pr_*(.85*g*kk*dt/.35)[:,None]+r.normal(0,1,(len(Q),3))*(.013*np.sqrt(np.maximum(ll,0))*g*kk)[:,None]).astype(np.float32)
            X,Y,Z=s.X-n0[0],s.Y-n0[1],s.Z-n0[2];l=X*d[0]+Y*d[1];q2=(X-l*d[0])**2+(Y-l*d[1])**2+Z**2;w=.085+.20*np.maximum(l,0);m=np.exp(-q2/w**2)*(l>-.05)*(l<.9)*k*np.clip(1.1-l,0,1);vj=4.2*(.85+.3*np.sin(t*40)*.3)
            for q in range(3):s.u[q]+=m*(vj*d[q]-s.u[q])*.5
        return fo
    def rough(s,V):    # turbulent puffs carried along by the jet
        from scipy.ndimage import map_coordinates as mc
        t=s.tt;X,Y,Z=np.meshgrid(*[(np.arange(V.shape[q])+.5)*s.hv+s.o[q] for q in range(3)],indexing='ij');m=V>0;X,Y,Z=X[m]-n0[0],Y[m]-n0[1],Z[m];l=X*d[0]+Y*d[1];p=-X*d[1]+Y*d[0];g=1+1.6*np.clip(l,0,2);a=l-3.0*min(t,1.9);N=noise()
        w=mc(N,[a*42/g**.5,p*60/g,Z*60/g+t*4],order=1,mode='grid-wrap');w2=mc(N,[a*110/g**.5+9,p*130/g+w*4,Z*130/g],order=1,mode='grid-wrap');k=np.clip(1.6-(t-1.8)*2,0,1)
        V[m]*=(1-k)+k*np.clip(.62+.62*w+.42*w2,.03,2.4)
    def rd(s,f):s.tt=f/30;V=s.volume(rough,blur=.9);V=1.1*(1-np.exp(-V/1.1));render(s,V,cams,960,540,9,'ext',f,kl=1.5)
    run(s,130,em,rd,sub=3,dt=1/90)
if name=='cellar':   # gas creeps down old stairs and pools on the floor
    sol=[(1,-3,-1.75+.42*(i+1),-.2,1.44-.24*i,-2,2,1) for i in range(6)]
    s=Sim([-2.6,0,-1.0],[2.4,2.0,1.0],.040,.022,2600000,sol,g=2.4,conf=.5,turb=.03);s.full=.9;s.settle=.15;cams={'':camera([2.9,1.75,5.2],[-.15,.80,0],23)}
    s0=s.rng;n=1500000;y=s0.random(n)*.42;x=.72+s0.random(n)*1.66;z=(s0.random(n)*2-1)*.98;s.emit(np.stack([x,y,z],1),1.66*1.96*.42/n*.75*np.clip(.9+.8*np.sin(x*5+z*4)*np.sin(z*7-x*3),.1,2))
    def em(s,t):
        n=1500;r=s.rng;z=(r.random(n)*2-1)*.9;s.emit(np.stack([-1.6+r.random(n)*.2,1.45+r.random(n)*.08,z],1),1.0e-6*2.2*streak(z*.4,t))
        def fo(s,dt,t):
            m=np.exp(-((s.X+1.5)/.2)**2-((s.Y-1.5)/.08)**2);s.u[0]+=m*(.5-s.u[0])*.3;w=.35*dt*np.exp(-s.Y/.5);s.u[0]+=w*np.sin(s.Z*3+t*.8);s.u[2]+=w*np.sin(s.X*2.5-t*.7)
        return fo
    ST=2;run(s,236,em,lambda s,f:render(s,s.volume(),cams,960,540,5.5,'cellar',f//2),pre=70)
if name=='well':     # a lantern is lowered into a settled layer. t=0 -> video 118.9
    s=Sim([-1.5,0,-1.0],[1.5,1.9,1.0],.036,.0195,2600000,[],g=2.6,conf=.5,turb=.03);s.full=.9;s.settle=.15;cams={'':camera([0,1.05,5.6],[0,.93,0],20.5)}
    r=s.rng;n=2300000;x=(r.random(n)*2-1)*1.48;y=r.random(n)*.80+.05*0;z=(r.random(n)*2-1)*.98;y=y*(1+.09*np.sin(x*4+z*3)+.05*np.sin(z*9-x*6));s.emit(np.stack([x,y,z],1),3*2*.8/n*.8*np.clip(.9+.7*np.sin(x*6+y*7)*np.sin(z*7-y*5+x*2),.1,2))
    K=POSE['lantern']
    def em(s,t):
        T=118.9+t;y=float(kf(T,K)[0]);vy=(float(kf(T+.03,K)[0])-y)/.03
        def fo(s,dt,t):
            m=np.exp(-((s.X/.26)**4+(s.Z/.26)**4))*np.exp(-((s.Y-y-.3)/.34)**4);s.u[1]+=m*(vy-s.u[1])*.35;w=.30*dt;s.u[0]+=w*np.sin(s.Z*3+t*.9)*np.exp(-s.Y);s.u[2]+=w*np.sin(s.X*2.5-t*.7)*np.exp(-s.Y)
        return fo
    ST=2;run(s,204,em,lambda s,f:render(s,s.volume(),cams,960,540,5.5,'well',f//2),pre=30)
if name=='endc':     # the cup is full after all. t=0 -> video 130.4
    s=Sim([-.5,0,-.5],[.5,1.1,.5],.05,.0085,10,[],g=1);cams={'':camera([0,.80,3.4],[0,.53,0],21)}
    for f in range(0,84):
        t=f/30
        if f%ST:continue
        k=np.clip((t-.3)/2.2,0,1);k=k*k*(3-2*k);N=noise();V=np.zeros(s.nv,np.float32)
        X,Y,Z=np.meshgrid(*[(np.arange(s.nv[q])+.5)*s.hv+s.o[q] for q in range(3)],indexing='ij');R=np.hypot(X,Z);th=t*.55+1.1*Y+.5*np.sin(Y*6+t);X2=X*np.cos(th)-Z*np.sin(th);Z2=X*np.sin(th)+Z*np.cos(th)
        from scipy.ndimage import map_coordinates as mc
        w1=mc(N,[X2*48+3,Y*34-t*5,Z2*48],order=1,mode='grid-wrap');w2=mc(N,[X2*120+w1*7,Y*85-t*11+w1*7,Z2*120],order=1,mode='grid-wrap')
        ri=(RB_+(RT_-RB_)*np.clip(Y/HC,0,1))-.024;top=.12+.90*k+.10*w1+.03*w2
        V=(np.clip((ri-R)/.012,0,1)*np.clip((Y-.088)/.012,0,1)*np.clip((HC+.015-Y)/.05,0,1)*np.clip((top-Y)/.16,0,1)*np.clip(.10+.42*w1+.42*w2,.03,2)*np.clip(t/.8,0,1)).astype(np.float32)
        V=gaussian_filter(V,.7);render(s,V,cams,960,540,10,"endc",f,slant=(.5,-.3))
        if f%20==0:print(f,flush=True)
