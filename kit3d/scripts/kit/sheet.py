# sheet.py <slug> t1 t2 ... -> ep/<slug>/sheet.jpg (3 per row, 640 wide)     sheet.py <slug> pv -> contact sheets pv0.jpg...
import sys,glob,os
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));d=f'{ROOT}/ep/{sys.argv[1]}/'
if sys.argv[2:]==['pv']:
    fs=sorted(glob.glob(d+'pv/*.jpg'));w,h=240,135;c=8;R=9
    for old in glob.glob(d+'pv?.jpg'):os.remove(old)
    for s in range(0,len(fs),c*R):
        g=fs[s:s+c*R];im=Image.new('RGB',(c*w,-(-len(g)//c)*h))
        for i,f in enumerate(g):
            a=Image.open(f).resize((w,h));ImageDraw.Draw(a).text((3,122),f'{int(os.path.basename(f)[:4])/30:.1f}',fill=(255,255,0));im.paste(a,(i%c*w,i//c*h))
        im.save(d+f'pv{s//(c*R)}.jpg',quality=88);print(d+f'pv{s//(c*R)}.jpg')
else:
    ts=sys.argv[2:];w,h=640,360;im=Image.new('RGB',(3*w,-(-len(ts)//3)*h))
    for i,t in enumerate(ts):
        a=Image.open(d+f's/{t}.jpg').resize((w,h),Image.LANCZOS);ImageDraw.Draw(a).text((6,344),t,fill=(255,255,0));im.paste(a,(i%3*w,i//3*h))
    im.save(d+'sheet.jpg',quality=92);print(d+'sheet.jpg')
