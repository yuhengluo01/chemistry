# 3D buoyant gas: coarse velocity grid (DCT projection) + passive particles -> volume -> lit ray-march. usage: fluid.py <scene> [f0 f1]
import numpy as np,sys,time,os,json,cv2
from numba import njit,prange
from scipy import fft as F
from scipy.ndimage import gaussian_filter
D='./ep/co2/'
@njit(parallel=True,fastmath=True,cache=True)
def samp(f,px,py,pz,out):
    a,b,c=f.shape
    for i0 in prange(a):
        for j0 in range(b):
            for k0 in range(c):
                x=min(max(px[i0,j0,k0],0.),a-1.001);y=min(max(py[i0,j0,k0],0.),b-1.001);z=min(max(pz[i0,j0,k0],0.),c-1.001);i=int(x);j=int(y);k=int(z);x-=i;y-=j;z-=k
                out[i0,j0,k0]=((f[i,j,k]*(1-z)+f[i,j,k+1]*z)*(1-y)+(f[i,j+1,k]*(1-z)+f[i,j+1,k+1]*z)*y)*(1-x)+((f[i+1,j,k]*(1-z)+f[i+1,j,k+1]*z)*(1-y)+(f[i+1,j+1,k]*(1-z)+f[i+1,j+1,k+1]*z)*y)*x
@njit(parallel=True,fastmath=True,cache=True)
def move(P,n0,u,o,h,dt,t,tb,sol,lo,hi):
    a,b,c=u.shape[1:]
    for n in prange(n0):
        if P[n,3]<=0: continue
        x=(P[n,0]-o[0])/h-.5;y=(P[n,1]-o[1])/h-.5;z=(P[n,2]-o[2])/h-.5
        x=min(max(x,0.),a-1.001);y=min(max(y,0.),b-1.001);z=min(max(z,0.),c-1.001);i=int(x);j=int(y);k=int(z);x-=i;y-=j;z-=k
        nv=(a,b,c);sp=0.;q0=P[n,0];q1=P[n,1];q2=P[n,2]
        for q in range(3):
            v=((u[q,i,j,k]*(1-z)+u[q,i,j,k+1]*z)*(1-y)+(u[q,i,j+1,k]*(1-z)+u[q,i,j+1,k+1]*z)*y)*(1-x)+((u[q,i+1,j,k]*(1-z)+u[q,i+1,j,k+1]*z)*(1-y)+(u[q,i+1,j+1,k]*(1-z)+u[q,i+1,j+1,k+1]*z)*y)*x
            gq=(P[n,q]-o[q])/h
            if gq<.5 and v<0: v*=max(gq,0.)*2
            if gq>nv[q]-.5 and v>0: v*=max(nv[q]-gq,0.)*2
            P[n,q]+=v*dt;sp+=v*v
        s=17.;X=q0*s;Y=q1*s;Z=q2*s;g=tb*dt*min(1.,.25+np.sqrt(sp))
        P[n,0]+=g*(np.sin(Y*1.3+Z+t*2.1)+.6*np.sin(2.3*Y-X*1.7+t*3.));P[n,2]+=g*(np.sin(X*1.2+Y-t*1.7)+.6*np.sin(2.1*X+Z*1.9+t*2.6));P[n,1]+=.7*g*(np.sin(Z*1.4+X+t*1.9)+.6*np.sin(2.2*Z-Y*1.6))
        X=q0*47.;Y=q1*47.;Z=q2*47.;g*=.62
        P[n,0]+=g*(np.sin(Y*1.1+Z*.7-t*7.)+.7*np.sin(2.1*Z-X*1.3+t*5.));P[n,2]+=g*(np.sin(X*1.2+Y*.8+t*6.)+.7*np.sin(1.9*Y+X*1.1-t*8.));P[n,1]+=g*(np.sin(X*1.4-Z*.9+t*6.5)+.7*np.sin(2.*X+Y*1.2+t*4.))
        # table / boxes / cylinders
        for m in range(len(sol)):
            S=sol[m]
            if S[0]==0:   # vertical cylinder x z r y1
                dx=P[n,0]-S[1];dz=P[n,2]-S[2];r=np.sqrt(dx*dx+dz*dz)
                if r<S[3] and P[n,1]<S[4]:
                    if q1>=S[4]: P[n,1]=S[4]+.002
                    else:
                        k_=S[3]/(r+1e-6);P[n,0]=S[1]+dx*k_;P[n,2]=S[2]+dz*k_
            else:         # box x0 x1 y0 y1 z0 z1
                if S[1]<P[n,0]<S[2] and S[3]<P[n,1]<S[4] and S[5]<P[n,2]<S[6]:
                    d=[P[n,0]-S[1],S[2]-P[n,0],P[n,1]-S[3],S[4]-P[n,1],P[n,2]-S[5],S[6]-P[n,2]];e=0
                    for w in range(6):
                        if d[w]<d[e]: e=w
                    if e==0:P[n,0]=S[1]
                    elif e==1:P[n,0]=S[2]
                    elif e==2:P[n,1]=S[3]
                    elif e==3:P[n,1]=S[4]
                    elif e==4:P[n,2]=S[5]
                    else:P[n,2]=S[6]
        for q in range(3): P[n,q]=min(max(P[n,q],lo[q]),hi[q])
@njit(fastmath=True,cache=True)
def splat(V,P,n0,o,h):
    a,b,c=V.shape
    for n in range(n0):
        w=P[n,3]
        if w<=0: continue
        x=(P[n,0]-o[0])/h-.5;y=(P[n,1]-o[1])/h-.5;z=(P[n,2]-o[2])/h-.5
        x=min(max(x,0.),a-1.001);y=min(max(y,0.),b-1.001);z=min(max(z,0.),c-1.001);i=int(x);j=int(y);k=int(z);x-=i;y-=j;z-=k
        V[i,j,k]+=w*(1-x)*(1-y)*(1-z);V[i+1,j,k]+=w*x*(1-y)*(1-z);V[i,j+1,k]+=w*(1-x)*y*(1-z);V[i+1,j+1,k]+=w*x*y*(1-z)
        V[i,j,k+1]+=w*(1-x)*(1-y)*z;V[i+1,j,k+1]+=w*x*(1-y)*z;V[i,j+1,k+1]+=w*(1-x)*y*z;V[i+1,j+1,k+1]+=w*x*y*z
@njit(parallel=True,fastmath=True,cache=True)
def shade(V,h,k,sx,sz):   # transmittance from above with a slanted light, and from the +x side
    a,b,c=V.shape;L=np.ones((a,b,c),np.float32);M=np.ones((a,b,c),np.float32)
    for j in range(b-2,-1,-1):
        for i in prange(a):
            x=min(max(i+sx,0.),a-1.001);i0=int(x);fx=x-i0
            for l in range(c):
                z=min(max(l+sz,0.),c-1.001);l0=int(z);fz=z-l0
                q=(L[i0,j+1,l0]*(1-fx)+L[i0+1,j+1,l0]*fx)*(1-fz)+(L[i0,j+1,l0+1]*(1-fx)+L[i0+1,j+1,l0+1]*fx)*fz
                L[i,j,l]=q*np.exp(-k*h*V[i,j,l])
    for j in prange(b):
        for l in range(c):
            q=1.
            for i in range(a-1,-1,-1):
                q*=np.exp(-k*h*V[i,j,l]);M[i,j,l]=q
    return L,M
@njit(parallel=True,fastmath=True,cache=True)
def march(V,Lt,Mt,o,h,cam,W,H,k,sol,tz,occ,ob,OUT,rs):
    # cam: pos(3) right(3) up(3) fwd(3) tanx tany
    a,b,c=V.shape;hi0=o[0]+a*h;hi1=o[1]+b*h;hi2=o[2]+c*h;st=h*rs
    for v in prange(H):
        for u in range(W):
            sx=((u+.5)/W*2-1)*cam[12];sy=(1-(v+.5)/H*2)*cam[13]
            dx=cam[9]+cam[3]*sx+cam[6]*sy;dy=cam[10]+cam[4]*sx+cam[7]*sy;dz=cam[11]+cam[5]*sx+cam[8]*sy
            l=1/np.sqrt(dx*dx+dy*dy+dz*dz);dx*=l;dy*=l;dz*=l;t0=0.;t1=1e9
            for p,d,lo,hi in ((cam[0],dx,o[0],hi0),(cam[1],dy,o[1],hi1),(cam[2],dz,o[2],hi2)):
                if abs(d)<1e-9:d=1e-9
                A=(lo-p)/d;B=(hi-p)/d
                if A>B:A,B=B,A
                t0=max(t0,A);t1=min(t1,B)
            for m in range(len(sol)):
                S=sol[m]
                if S[0]==0:
                    X=cam[0]-S[1];Z=cam[2]-S[2];qa=dx*dx+dz*dz;qb=X*dx+Z*dz;qc=X*X+Z*Z-(S[3]*1.07)**2;dd=qb*qb-qa*qc
                    if dd>0:
                        tt=(-qb-np.sqrt(dd))/qa;yy=cam[1]+dy*tt
                        if yy<S[4] and tt>0:t1=min(t1,tt)
                        elif dy<0:
                            te=(S[4]-cam[1])/dy
                            if tt<te<(-qb+np.sqrt(dd))/qa:t1=min(t1,te)
                elif S[7]>0:
                    A0=0.;B0=1e9
                    for p,d,lo,hi in ((cam[0],dx,S[1],S[2]),(cam[1],dy,S[3],S[4]),(cam[2],dz,S[5],S[6])):
                        if abs(d)<1e-9:d=1e-9
                        A=(lo-p)/d;B=(hi-p)/d
                        if A>B:A,B=B,A
                        A0=max(A0,A);B0=min(B0,B)
                    if A0<B0 and A0>0:t1=min(t1,A0)
            T=1.;R=0.;G=0.
            t=t0+st*((np.sin(u*12.9898+v*78.233)*43758.5453)%1.)
            while t<t1 and T>.012:
                x=(cam[0]+dx*t-o[0])/h-.5;y=(cam[1]+dy*t-o[1])/h-.5;z=(cam[2]+dz*t-o[2])/h-.5
                x=min(max(x,0.),a-1.001);y=min(max(y,0.),b-1.001);z=min(max(z,0.),c-1.001);i=int(x);j=int(y);q=int(z)
                if not occ[i>>ob,j>>ob,q>>ob]:
                    t+=st*3;continue
                x-=i;y-=j;z-=q
                w0=(1-x)*(1-y);w1=x*(1-y);w2=(1-x)*y;w3=x*y
                rho=(V[i,j,q]*(1-z)+V[i,j,q+1]*z)*w0+(V[i+1,j,q]*(1-z)+V[i+1,j,q+1]*z)*w1+(V[i,j+1,q]*(1-z)+V[i,j+1,q+1]*z)*w2+(V[i+1,j+1,q]*(1-z)+V[i+1,j+1,q+1]*z)*w3
                if rho>.004:
                    f=1-np.exp(-k*rho*st)
                    li=Lt[i,j,q]*w0+Lt[i+1,j,q]*w1+Lt[i,j+1,q]*w2+Lt[i+1,j+1,q]*w3;mi=Mt[i,j,q]*w0+Mt[i+1,j,q]*w1+Mt[i,j+1,q]*w2+Mt[i+1,j+1,q]*w3
                    R+=T*f*li;G+=T*f*mi;T*=1-f
                t+=st
            OUT[v,u,2]=R;OUT[v,u,1]=G;OUT[v,u,0]=1-T
def camera(p,l,fov,asp=16/9):
    p=np.array(p,float);f=np.array(l,float)-p;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);t=np.tan(np.radians(fov/2));return np.concatenate([p,r,u,f,[t*asp,t]])
def kf(t,k,e=lambda x:x*x*(3-2*x)):
    if t<=k[0][0]:return np.array(k[0][1],float)
    for a,b in zip(k,k[1:]):
        if t<=b[0]:return np.array(a[1],float)+(np.array(b[1],float)-np.array(a[1],float))*e((t-a[0])/(b[0]-a[0]))
    return np.array(k[-1][1],float)
POSE=json.load(open(D+'pose.json'))
class Sim:
    def __init__(s,lo,hi,h,hv,NP,sol=(),g=3.2,conf=.35,turb=.02,seed=1,damp=.15):
        s.o=np.array(lo,float);n=np.round((np.array(hi)-lo)/h).astype(int);s.n=n;s.h=h;s.g=g;s.conf=conf;s.tb=turb;s.damp=damp;s.rng=np.random.default_rng(seed)
        s.u=np.zeros((3,*n),np.float32);s.C=np.zeros(n,np.float32);s.X,s.Y,s.Z=np.meshgrid(*[(np.arange(n[q])+.5)*h+lo[q] for q in range(3)],indexing='ij');s.I=np.meshgrid(*[np.arange(n[q]).astype(np.float32) for q in range(3)],indexing='ij')
        l=[(2-2*np.cos(np.pi*np.arange(n[q])/n[q]))/h**2 for q in range(3)];s.k2=l[0][:,None,None]+l[1][None,:,None]+l[2][None,None,:];s.k2[0,0,0]=1
        s.P=np.zeros((NP,4),np.float32);s.ptr=0;s.sol=np.array([list(q)+[0]*(8-len(q)) for q in sol] or np.zeros((0,8)),float);s.mask=np.ones(n,np.float32)
        for S in s.sol:
            if S[0]==0:s.mask[(np.hypot(s.X-S[1],s.Z-S[2])<S[3]*.96)&(s.Y<S[4])]=0
            else:s.mask[(s.X>S[1])&(s.X<S[2])&(s.Y>S[3])&(s.Y<S[4])&(s.Z>S[5])&(s.Z<S[6])]=0
        s.hv=hv;s.nv=np.round((np.array(hi)-lo)/hv).astype(int);s.lo=s.o+1e-3;s.hi=np.array(hi,float)-1e-3;s.nP=0;s.vm=0.;s.full=99.;s.settle=0.;s.push=9.
    def emit(s,pos,w):
        n=len(pos);i=(s.ptr+np.arange(n))%len(s.P);s.P[i,:3]=pos;s.P[i,3]=w;s.ptr=(s.ptr+n)%len(s.P);s.nP=min(len(s.P),s.nP+n)
    def step(s,dt,t,force=None):
        h=s.h;C=np.zeros(s.n,np.float32);splat(C,s.P,s.nP,s.o,h);C=C/h**3;s.over=gaussian_filter(np.clip(C-s.full,0,3).astype(np.float32),.7);s.C=np.minimum(C,1.6);s.dt=dt
        s.u[1]-=s.g*s.C*dt
        if force is not None:force(s,dt,t)
        u=s.u
        if s.conf:
            G=lambda q,a:np.gradient(q,h,axis=a)
            wx=G(u[2],1)-G(u[1],2);wy=G(u[0],2)-G(u[2],0);wz=G(u[1],0)-G(u[0],1);m=np.sqrt(wx*wx+wy*wy+wz*wz);nx,ny,nz=G(m,0),G(m,1),G(m,2);l=np.sqrt(nx*nx+ny*ny+nz*nz)+1e-2;e=s.conf*h*dt*9*np.minimum(1,s.C*8+.1)/l
            u[0]+=e*(ny*wz-nz*wy);u[1]+=e*(nz*wx-nx*wz);u[2]+=e*(nx*wy-ny*wx)
        for _ in range(2):
            u*=s.mask;s.proj()
        u=s.u;vm=float(np.abs(u).max());s.vm=vm;u=np.clip(u,-5,5);s.u=u*s.mask
        up=s.u
        if s.settle:up=s.u.copy();up[1]-=np.sign(s.g)*s.settle*np.clip(1-s.C/.6,0,1)*s.mask
        move(s.P,s.nP,up,s.o,h,dt,t,s.tb,s.sol,s.lo,s.hi)
        o=np.empty_like(s.u);b=[(s.I[q]-u[q]*dt/h).astype(np.float32) for q in range(3)]
        for q in range(3):samp(s.u[q],*b,o[q])
        s.u=o*(1-s.damp*dt)
    def proj(s):  # collocated Neumann projection
        u=s.u;h=s.h;d=np.zeros(s.n,np.float32)
        for a in range(3):
            q=np.moveaxis(u[a],a,0);f=np.zeros((q.shape[0]+1,*q.shape[1:]),np.float32);f[1:-1]=(q[1:]+q[:-1])*.5;d+=np.moveaxis((f[1:]-f[:-1])/h,0,a)
        if s.full<50:d-=s.over*s.push
        p=F.dctn(d,type=2,workers=2);p=p/-s.k2;p[0,0,0]=0;p=F.idctn(p,type=2,workers=2).astype(np.float32)
        for a in range(3):
            q=np.moveaxis(p,a,0);g=np.zeros((q.shape[0]+1,*q.shape[1:]),np.float32);g[1:-1]=(q[1:]-q[:-1])/h;u[a]-=np.moveaxis((g[1:]+g[:-1])*.5,0,a)
    def volume(s,extra=None,blur=.65):
        V=np.zeros(s.nv,np.float32);splat(V,s.P,s.nP,s.o,s.hv);V/=s.hv**3
        if extra is not None:extra(s,V)
        V=gaussian_filter(V,blur) if blur else V;return V*.88+gaussian_filter(V,2.6)*.12
def render(s,V,cams,W,H,k,name,f,kl=None,slant=(.35,-.5),q=93,rs=.9,sol=None):
    if os.environ.get('NR'):return
    L,M=shade(V,s.hv,kl or k*.42,*slant);ob=3;n=(np.array(V.shape)+7)//8;pad=np.zeros(n*8,np.float32);pad[:V.shape[0],:V.shape[1],:V.shape[2]]=V;oc=pad.reshape(n[0],8,n[1],8,n[2],8).max(axis=(1,3,5))>.004
    from scipy.ndimage import binary_dilation;oc=binary_dilation(oc)
    for nm,c in cams.items():
        O=np.zeros((H,W,3),np.float32);march(V,L,M,s.o,s.hv,c,W,H,k,s.sol if sol is None else sol,0.,oc,ob,O,rs)
        O=np.sqrt(np.clip(O,0,1))*255+s.rng.random(O.shape)-.5;d=f'{D}seq/{name}{nm}/';os.makedirs(d,exist_ok=True);cv2.imwrite(d+f'{f:03d}.jpg',np.clip(O,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
# cup helpers (same maths as core.js Cup.pose)
RT_,RB_,HC=.36,.285,.98
def cupframe(lip,a):
    c,sn=np.cos(a),np.sin(a);org=np.array([lip[0]-(RT_*c+HC*sn),lip[1]-(-RT_*sn+HC*c)]);return org,c,sn
_ns=None
def noise():
    global _ns
    if _ns is None:
        r=np.random.default_rng(5);_ns=sum(gaussian_filter(r.normal(0,1,(64,64,64)).astype(np.float32),q,mode='wrap')*a for q,a in((1.2,2.6),(2.5,9),(5,30)));_ns/=_ns.std()
    return _ns
def cupgas(lip,a,z,fill,t,rho=.55,dens=1.):
    org,c,sn=cupframe(lip,a);N=noise()
    def f(s,V):
        x=(np.arange(V.shape[0])+.5)*s.hv+s.o[0];y=(np.arange(V.shape[1])+.5)*s.hv+s.o[1];zz=(np.arange(V.shape[2])+.5)*s.hv+s.o[2]
        i=np.where(abs(x-org[0])<1.5)[0];j=np.where(abs(y-org[1])<1.5)[0];k=np.where(abs(zz-z)<.40)[0]
        X,Y,Z=np.meshgrid(x[i]-org[0],y[j]-org[1],zz[k]-z,indexing='ij');lx=X*c-Y*sn;ly=X*sn+Y*c;r=np.hypot(lx,Z);ri=(RB_+(RT_-RB_)*np.clip(ly/HC,0,1))-.020
        n=N[(np.floor(X*24+t*3)%64).astype(int),(np.floor(Y*24-t*5)%64).astype(int),(np.floor(Z*24+t*2)%64).astype(int)]
        top=min(fill if fill is not None else 9,lip[1]+.015)+.022*n
        m=np.clip((ri-r)/s.hv,0,1)*np.clip((ly-.085)/s.hv,0,1)*np.clip((HC+.0-ly)/s.hv,0,1)*np.clip((top-(Y+org[1]))/.05,0,1)*np.clip(.75+.42*n,.15,2)*rho*dens
        V[np.ix_(i,j,k)]+=m.astype(np.float32)
    return f
