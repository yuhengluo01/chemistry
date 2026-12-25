#!/bin/bash
# [RESUME=1] kit/preview.sh <slug> [step=9]  (RESUME=1 continues an interrupted pass)  low-res pass over the whole film -> ep/<slug>/pv/*.jpg and contact sheets ep/<slug>/pvN.jpg
cd "$(dirname "$(readlink -f "$0")")/.."; exec 8>/tmp/six_a 9>/tmp/six_b; while :; do flock -n 8 && break; flock -n 9 && break; sleep 2; done
[ -n "$RESUME" ] || rm -rf ep/$1/pv; S=.25 STEP=${2:-9} O=pv nice -n 5 node kit/render.mjs $1 0 1 | tail -1; python3 kit/sheet.py $1 pv
