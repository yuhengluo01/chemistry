# python3 kit/align.py <slug> [...]  vo.mp3 + script.txt -> words.json (per-character times) + cp.json (caption lines)
# Precise mode: SenseVoice speech recognition (needs sherpa-onnx and SENSEVOICE_DIR with model.int8.onnx + tokens.txt); it also lists misreadings.
# Fallback: MiniMax sentence timings in sub.json, characters spread evenly between pauses (median error 0.1 s, worst case over 1 s: check key hits by ear).
import subprocess,numpy as np,sys,difflib,re,json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A=os.environ.get('SENSEVOICE_DIR','')
R=None
if A and os.path.exists(A+'/model.int8.onnx'):
    import sherpa_onnx
    R=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=A+'/model.int8.onnx',tokens=A+'/tokens.txt',use_itn=False,num_threads=2)
def load(f):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32)
def rec(f):
    a=load(f);n=len(a);e=np.sqrt(np.convolve(a**2,np.ones(3200)/3200,'same'));out=[];i=0
    while i<n:
        j=min(n,i+16000*17)
        if j<n:
            s=i+16000*9;j=s+int(np.argmin(e[s:j]))
        s=R.create_stream();s.accept_waveform(16000,a[i:j]);R.decode_stream(s);r=s.result
        out+=[(i/16000+t,k) for t,k in zip(r.timestamps,r.tokens) if re.match('[\u4e00-\u9fff]',k)]
        i=j
    return out,n/16000
def fallback(p,T):
    """per-character times from sub.json: voiced time inside each segment is shared evenly by its characters"""
    a=load(p+'vo.mp3');sr=16000;e=np.sqrt(np.convolve(a**2,np.ones(800)/800,'same'));v=e>max(.004,e.max()*.03);tm=[]
    for g in json.load(open(p+'sub.json')):
        s=[c for c in g['text'] if re.match('[\u4e00-\u9fff]',c)]
        if not s:continue
        i,j=int(g['time_begin']/1000*sr),int(g['time_end']/1000*sr);ix=np.where(v[i:j])[0]
        if len(ix)==0:ix=np.arange(max(1,j-i))
        tm+=[((i+ix[int(k*len(ix)/len(s))])/sr,c) for k,c in enumerate(s)]
    return tm,len(a)/sr
if __name__=='__main__':
    for d in sys.argv[1:]:
        p=f'{ROOT}/ep/{d}/';T=re.sub('<#.*?#>','\n',open(p+'script.txt').read().strip());o,D=rec(p+'vo.mp3') if R else fallback(p,T)
        X=[(i,c) for i,c in enumerate(T) if re.match('[\u4e00-\u9fff]',c)];x=''.join(c for _,c in X);y=''.join(k for _,k in o);tm=[None]*len(x);bad=[]
        for g,a1,a2,b1,b2 in difflib.SequenceMatcher(None,x,y,False).get_opcodes():
            if g=='equal':
                for k in range(a2-a1):tm[a1+k]=o[b1+k][0]
            else:
                bad.append((x[max(0,a1-3):a2+3],y[max(0,b1-3):b2+3]))
                if g=='replace' and a2-a1==b2-b1:
                    for k in range(a2-a1):tm[a1+k]=o[b1+k][0]
        ix=[i for i,t in enumerate(tm) if t is not None];tm=np.interp(range(len(x)),ix,[tm[i] for i in ix])
        json.dump([[round(float(t),2),c] for t,c in zip(tm,x)],open(p+'words.json','w'),ensure_ascii=False)
        at={X[k][0]:float(tm[k]) for k in range(len(x))}
        # caption lines: split on strong/weak punctuation, merge short bits up to 13 chars
        segs=[];s=0
        for i,c in enumerate(T):
            if c in '，。！？：；\n':
                if i>s:segs.append((s,i,c))
                s=i+1
        cps=[]
        for a,b,c in segs:
            tx=T[a:b].strip()
            if not tx:continue
            if '\n' in T[max(0,a-2):a] and cps:cps[-1]['p']='|'+cps[-1]['p']
            tt=[at[i] for i in range(a,b) if i in at]
            if not tt:continue
            if cps and cps[-1]['p']=='，' and len(cps[-1]['s'])+len(tx)<=12 and tt[0]-cps[-1]['e']<.75:
                cps[-1]['s']+='，'+tx;cps[-1]['e']=tt[-1]+.25;cps[-1]['p']=c
            else:cps.append({'a':tt[0],'e':tt[-1]+.25,'s':tx,'p':c})
        L=[]
        for i,c in enumerate(cps):
            e=min(c['e']+.45,cps[i+1]['a']-.06) if i+1<len(cps) else min(D,c['e']+.5)
            L.append([round(max(0,c['a']-.08),2),round(max(e,c['a']+.3),2),c['s']+(c['p'][-1] if c['p'][-1] in '！？' else '')])
        json.dump(L,open(p+'cp.json','w'),ensure_ascii=False,indent=0)
        print('==',d,round(D,2),'chars',len(x),'lines',len(L),'max',max(len(l[2]) for l in L));print('疑似误读（同音字可忽略）:' if R else '按句对时（未做误读检查，请人工听一遍）',bad if R else '')
