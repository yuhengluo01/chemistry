#!/bin/bash
# usage (run inside kit/remotion): ../tools/stills.sh CompId OUTDIR t1 t2 ...  -> OUTDIR/st_Comp_t.png + contact sheets
comp=$1; out=$2; shift 2; mkdir -p "$out"
npx remotion bundle --out-dir=build >/dev/null 2>&1 || { npx remotion bundle --out-dir=build 2>&1 | tail -20; exit 1; }
for t in "$@"; do
  f=$(python3 -c "print(round($t*30))")
  npx remotion still build $comp "$out/st_${comp}_$t.png" --frame=$f --browser-executable=/usr/bin/google-chrome --gl=angle >/dev/null 2>&1 || echo "fail $t"
done
python3 - "$out" "$comp" "$@" <<'PY'
import sys
from PIL import Image
out,comp=sys.argv[1],sys.argv[2]; ts=sys.argv[3:]
ims=[Image.open(f"{out}/st_{comp}_{t}.png").convert("RGB").resize((960,540)) for t in ts]
for k in range(0,len(ims),4):
    g=Image.new("RGB",(1920,1080),"white")
    for i,im in enumerate(ims[k:k+4]): g.paste(im,((i%2)*960,(i//2)*540))
    g.save(f"{out}/sheet_{comp}_{k//4}.png")
PY
