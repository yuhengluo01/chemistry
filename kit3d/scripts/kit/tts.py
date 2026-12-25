# python3 kit/tts.py <slug> [...]   ep/<slug>/script.txt -> vo.mp3 + sub.json (one continuous take) + meta.json
# Key: env MINIMAX_API_KEY, or a file named by MINIMAX_KEY_FILE. Never write the key into code, a repo, a prompt or a log.
import json,urllib.request,sys,os,subprocess
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K=os.environ.get('MINIMAX_API_KEY') or (open(os.environ['MINIMAX_KEY_FILE']).read().strip() if os.environ.get('MINIMAX_KEY_FILE') else '')
if not K: sys.exit('没有 MiniMax 密钥：请先设置环境变量 MINIMAX_API_KEY')
VOICE=os.environ.get('VOICE','Chinese (Mandarin)_Sincere_Adult')
for e in sys.argv[1:]:
    d=f'{ROOT}/ep/{e}/';T=open(d+'script.txt').read().strip()
    b={"model":"speech-2.8-hd","text":T,"stream":False,"language_boost":"Chinese","subtitle_enable":True,"voice_setting":{"voice_id":VOICE,"speed":1.0,"vol":1.0,"pitch":0},"audio_setting":{"sample_rate":44100,"format":"mp3","bitrate":256000,"channel":1}}
    r=json.load(urllib.request.urlopen(urllib.request.Request(os.environ.get('MINIMAX_HOST','https://api.minimaxi.com')+'/v1/t2a_v2',data=json.dumps(b).encode(),headers={'Authorization':'Bearer '+K,'Content-Type':'application/json'}),timeout=280));s=r['base_resp']
    if s['status_code']: print(e,'失败',s);continue
    open(d+'vo.mp3','wb').write(bytes.fromhex(r['data']['audio']));u=r['data'].get('subtitle_file')
    if u: open(d+'sub.json','wb').write(urllib.request.urlopen(u,timeout=30).read())
    x=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',d+'vo.mp3'],capture_output=True,text=True).stdout)
    json.dump({'dur':round((x+.5)*30)/30},open(d+'meta.json','w'));print(e,round(x,1),'秒，计费字符',r['extra_info'].get('usage_characters'))
