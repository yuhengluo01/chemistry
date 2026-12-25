#!/bin/bash
# kit/renderall.sh <slug> [workers=2]   full-resolution render of the whole film, resumable (existing frames are kept)
cd "$(dirname "$(readlink -f "$0")")/.."; N=${2:-2}
if [ -n "$FRESH" ]; then rm -rf ep/$1/fr; fi
for k in $(seq 0 $((N-1))); do node kit/render.mjs $1 $k $N > ep/$1/r$k.log 2>&1 & done; wait; echo "rendered $(ls ep/$1/fr | wc -l) frames"
