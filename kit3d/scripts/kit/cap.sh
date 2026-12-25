#!/bin/bash
# kit/cap.sh <slug> t1 t2 ...  (max two browsers at once across all episodes; waits its turn)
cd "$(dirname "$(readlink -f "$0")")/.."; exec 8>/tmp/six_a 9>/tmp/six_b
while :; do flock -n 8 && break; flock -n 9 && break; sleep 2; done
nice -n 5 node kit/cap.mjs "$@"
