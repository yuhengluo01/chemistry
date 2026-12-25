# kit/cover.py <slug> <raw_frame.jpg> 学科 学段 "第一行" "第二行" [cropX 0-1920 centre=960] -> ep/<slug>/cover.jpg (1080x1440, 3:4)
import sys,os
from PIL import Image,ImageDraw,ImageFont
slug,f,sub,lv,l1,l2=sys.argv[1:7];cx=int(sys.argv[7]) if len(sys.argv)>7 else 960
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc';fo=lambda s:ImageFont.truetype(F,s,index=2)
a=Image.open(f).convert('RGB');s=1440/1080;a=a.resize((round(a.width*s),1440),Image.LANCZOS);x0=max(0,min(a.width-1080,round(cx*s)-540));im=a.crop((x0,0,x0+1080,1440))
g=Image.linear_gradient('L').resize((1080,820)).transpose(Image.FLIP_TOP_BOTTOM).point(lambda v:int(v*.82));im.paste(Image.new('RGB',(1080,820),(6,5,8)),(0,0),g)
D=ImageDraw.Draw(im)
def fit(t,mx,sz):
    while D.textlength(t,font=fo(sz))>mx:sz-=4
    return sz
def T(y,t,sz,c,sw):D.text((540,y),t,font=fo(sz),fill=c,anchor='mm',stroke_width=sw,stroke_fill=(10,8,12))
x=60
for t,c in((sub,(232,51,31)),(lv,(30,110,230)),('知识探索者',(28,28,36))):
    w=D.textlength(t,font=fo(50))+54;D.rounded_rectangle((x,56,x+w,144),24,fill=c);D.text((x+w/2,98),t,font=fo(50),fill='white',anchor='mm');x+=w+22
s1=fit(l1,930,230);s2=fit(l2,940,165);T(310,l1,s1,(255,210,31),20);T(310+s1*.5+s2*.5+50,l2,s2,(255,255,255),17)
im.save(f'{os.path.dirname(os.path.dirname(os.path.abspath(__file__)))}/ep/{slug}/cover.jpg',quality=94);print('cover ok')
