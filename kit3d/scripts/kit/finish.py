# python3 kit/finish.py <slug>   fr/*.jpg + C.wav -> ep/<slug>/final.mp4 (<95MB) and a QA report
import sys,os,json,glob,subprocess,re,numpy as np
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));slug=sys.argv[1];d=f'{ROOT}/ep/{slug}/'
D=json.load(open(d+'meta.json'))['dur'];N=round(D*30);fs=sorted(glob.glob(d+'fr/*.jpg'))
miss=[i for i in range(N) if not os.path.exists(d+f'fr/{i:04d}.jpg')]
if miss: sys.exit(f'缺 {len(miss)} 帧，先补渲: {miss[:10]}')
kb=min(9000,int(90*8*1024/D-200))
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','30','-i',d+'fr/%04d.jpg','-i',d+'C.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=11','-c:v','libx264','-preset','veryfast','-crf','19','-maxrate',f'{kb}k','-bufsize',f'{2*kb}k','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709','-c:a','aac','-b:a','192k','-ar','44100','-frames:v',str(N),'-shortest','-movflags','+faststart',d+'final.mp4'],check=True)
print('final.mp4',round(os.path.getsize(d+'final.mp4')/1e6,1),'MB')
a=np.stack([np.asarray(Image.open(f).convert('L').resize((96,54))).astype(np.float32) for f in fs[:N]])
df=np.abs(np.diff(a,axis=0)).mean((1,2))
cuts=[i+1 for i in range(len(df)) if df[i]>4*np.median(df[max(0,i-8):i+9])+6]
print('切镜时间:',[round(c/30,2) for c in cuts]);print('可疑闪帧（两次切换相隔 4 帧以内，逐帧看）:',[(round(p/30,2),round(q/30,2)) for p,q in zip(cuts,cuts[1:]) if q-p<=4])
print('近黑帧:',[round(i/30,2) for i in range(N) if a[i].mean()<6][:20]);print('首尾帧差（<3 为循环无痕）:',round(float(np.abs(a[0]-a[-1]).mean()),2))
o=subprocess.run(['ffmpeg','-hide_banner','-i',d+'final.mp4','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;print('响度:',re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1],'LUFS（目标 -15）')
