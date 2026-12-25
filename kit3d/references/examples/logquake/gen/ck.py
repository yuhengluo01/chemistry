import numpy as np
a=np.fromfile('../sim.bin',np.uint8).reshape(-1,1000,10);p=np.frombuffer(a[...,:6].tobytes(),np.int16).reshape(-1,1000,3)/600.
for t in(9.4,12.4,14.2,16.5,17.5,18.5,20):
    f=int((t-7.6)*30);q=p[f];m=q[:,0]<54;q=q[m];print(t,m.sum(),'z>8',(q[:,2]>8).sum(),'z>14',(q[:,2]>14).sum(),'r>9',(np.hypot(q[:,0],q[:,2])>9).sum(),'ymax',q[:,1].max(),'b0',q[0], 'rmax33',np.hypot(q[1:33,0],q[1:33,2]).max() if len(q)>32 else 0)
