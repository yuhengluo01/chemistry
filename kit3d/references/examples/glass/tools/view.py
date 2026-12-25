import numpy as np,cv2
f=open('./ep/glass/wine.bin','rb').read();N,F=np.frombuffer(f[:8],np.int32);a=np.frombuffer(f[8:],np.int16).reshape(F,N,3)/8000.
out=[]
for k in [0,8,16,28,40,55,70,90,110]:
    im=np.zeros((360,560),np.uint8);p=a[k];x=(280+p[:,0]*130).astype(int);y=(330-p[:,1]*140).astype(int);ok=(x>=0)&(x<560)&(y>=0)&(y<360);im[y[ok],x[ok]]=255;cv2.putText(im,str(k),(5,20),0,.6,255);out.append(im)
cv2.imwrite('/tmp/gw.png',np.vstack([np.hstack(out[i:i+3]) for i in (0,3,6)]))
