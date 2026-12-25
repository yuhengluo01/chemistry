# lava volume: 128^3 RGBA8 tileable. RGB=gradient of crust height, A=distance to crack(F2-F1); vol2 64^3 RGBA smooth noise
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf
r=np.random.default_rng(5)
def pn(n,sig):
    x=gf(r.normal(size=(n,n,n)),sig,mode='wrap');return x/x.std()
N=128;g=(np.indices((N,N,N)).reshape(3,-1).T+.5)/N
w=np.stack([pn(N,7).ravel() for _ in range(3)],1)*.022+np.stack([pn(N,2.5).ravel() for _ in range(3)],1)*.005
K=6;c=np.stack(np.meshgrid(*[np.arange(K)]*3,indexing='ij'),-1).reshape(-1,3)
p=((c+.5+(r.random(c.shape)-.5)*.95)/K)%1
d,_=cKDTree(p,boxsize=1).query((g+w)%1,k=2,workers=2)
e=((d[:,1]-d[:,0])*K).reshape(N,N,N)
fb=pn(N,3)*.5+pn(N,1.3)*.3
h=1-np.exp(-e*4.5)+fb*.10
G=np.stack([(np.roll(h,-1,a)-np.roll(h,1,a))/2 for a in range(3)],-1)
print(e.min(),e.max(),np.abs(G).max(),np.percentile(np.abs(G),99))
A=np.clip(e/1.2,0,1)
o=np.concatenate([np.clip(G/.2*.5+.5,0,1),A[...,None]],-1)
# index order: three Data3DTexture x fastest -> transpose so axis0=x
o=(o.transpose(2,1,0,3)*255).round().astype(np.uint8)
M=64;q=np.stack([pn(M,4)*.17+pn(M,1.6)*.06+.5 for _ in range(3)]+[pn(M,1.2)*.17+.5],-1);q=(np.clip(q,0,1).transpose(2,1,0,3)*255).astype(np.uint8)
o.tofile('./ep/logquake/vol1.bin');q.tofile('./ep/logquake/vol2.bin')
