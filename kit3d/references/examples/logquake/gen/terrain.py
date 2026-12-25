import numpy as np,numba as nb
from PIL import Image
r=np.random.default_rng(3)
# ---- mountain 256x256 with droplet erosion
N=256
def fb(n,o,seed,per=0.55):
    q=np.random.default_rng(seed);out=np.zeros((n,n));am=1
    from scipy.ndimage import zoom
    for k in range(o):
        m=4*2**k+3;a=q.random((m,m));z=zoom(a,(n+0.)/(m-3),order=3)[:n,:n];out+=am*(1-np.abs(z*2-1)) if k<4 else am*z;am*=per
    return out/out.max()
y,x=np.mgrid[0:N,0:N]/(N-1)*2-1
d=np.hypot(x*1.02,y*1.02);base=np.clip(1-d,0,1)
sp=(np.abs(np.sin(np.arctan2(y,x)*2.5+.6+2.2*(fb(N,3,8)-.5)+1.2*d)));R=(1-sp**1.0)
h=base**1.05*(.30+.55*R+.55*fb(N,4,12,.5))+.05*base*fb(N,6,5)
h=np.maximum(h,.93*np.clip(1-d*2.6,0,1)**.9)
h=h/h.max()*90
@nb.njit
def erode(h,n,seed):
    np.random.seed(seed);S=h.shape[0]
    for _ in range(n):
        px=np.random.random()*(S-3)+1;py=np.random.random()*(S-3)+1;dx=dy=0.;v=1.;w=1.;s=0.
        for it in range(60):
            i=int(px);j=int(py);u=px-i;q=py-j
            gx=(h[j,i+1]-h[j,i])*(1-q)+(h[j+1,i+1]-h[j+1,i])*q;gy=(h[j+1,i]-h[j,i])*(1-u)+(h[j+1,i+1]-h[j,i+1])*u
            H=h[j,i]*(1-u)*(1-q)+h[j,i+1]*u*(1-q)+h[j+1,i]*(1-u)*q+h[j+1,i+1]*u*q
            dx=dx*.1-gx*.9;dy=dy*.1-gy*.9;L=(dx*dx+dy*dy)**.5
            if L<1e-6:break
            dx/=L;dy/=L;nx=px+dx;ny=py+dy
            if nx<1 or ny<1 or nx>S-2.01 or ny>S-2.01:break
            a=int(nx);b=int(ny);uu=nx-a;qq=ny-b
            H2=h[b,a]*(1-uu)*(1-qq)+h[b,a+1]*uu*(1-qq)+h[b+1,a]*(1-uu)*qq+h[b+1,a+1]*uu*qq
            dh=H2-H;c=max(-dh,.01)*v*w*5
            if s>c or dh>0:
                de=min(dh,s) if dh>0 else (s-c)*.3
                s-=de;e=de
            else:
                e=-min((c-s)*.3,-dh);s-=e
            h[j,i]+=e*(1-u)*(1-q);h[j,i+1]+=e*u*(1-q);h[j+1,i]+=e*(1-u)*q;h[j+1,i+1]+=e*u*q
            v=max(0.,v*v-dh*2)**.5+.01;v=min(v,4.);w*=.985;px=nx;py=ny
    return h
h=erode(h.copy(),45000,4)
from scipy.ndimage import gaussian_filter as gf
h=gf(h,1.5);edge=np.clip((1-d)*8,0,1);h=np.clip(h,0,None)*edge;h/=h.max();(h*65535).astype(np.uint16).tofile('../mt.bin')
gy,gx=np.gradient(h*60);sh=np.clip((1-.7*gx-.5*gy)/np.sqrt(1+gx**2+gy**2)*.6,0,1);Image.fromarray((sh*255).astype(np.uint8)).resize((512,512)).save('mt.png')
# ---- clouds 2048x1024 equirect, 3D noise so it wraps
from scipy.ndimage import map_coordinates
M=64;W=2048;Hh=1024
lat=np.pi/2-(np.arange(Hh)+.5)/Hh*np.pi;lon=(np.arange(W)+.5)/W*2*np.pi-np.pi
X=np.cos(lat)[:,None]*np.cos(lon);Y=np.repeat(np.sin(lat)[:,None],W,1);Z=np.cos(lat)[:,None]*np.sin(lon)
vols=[r.random((M,M,M)).astype(np.float32) for _ in range(3)]
def n3(v,x,y,z,f):return map_coordinates(v,[(x*f+31.3)%M,(y*f+17.1)%M,(z*f+9.7)%M],order=1,mode='grid-wrap')
wx=n3(vols[1],X,Y*1.6,Z,2.2)-.5;wy=n3(vols[2],X,Y*1.6,Z,2.2)-.5;wz=n3(vols[1],X,Y,Z,3.1)-.5
a=.55*0;am=.5;f=2.6;o=0
for k in range(8):
    o=o+am*n3(vols[k%3],X+wx*.7,Y*1.9+wy*.45,Z+wz*.7,f);am*=.56;f*=2.03
o=(o-o.min())/(o.max()-o.min())
L=np.degrees(lat)[:,None];belt=.10*np.exp(-(L/9)**2)+.13*np.exp(-((np.abs(L)-52)/13)**2)-.07*np.exp(-((np.abs(L)-24)/9)**2)
c=np.clip((o+belt-.53)/.24,0,1);c=c*c*(3-2*c)
Image.fromarray((c*255).astype(np.uint8)).save('../clouds.jpg',quality=88)
Image.fromarray((c*255).astype(np.uint8)).resize((512,256)).save('cl.png');print(c.mean())
