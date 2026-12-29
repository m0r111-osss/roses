#!/bin/bash
# vse.sh <дні…>: тваринки для стола від початку до кінця; STIL_TMP: робоча тека, BP: python з bpy та usd-core
N=(olenyk begemotyk zhabka kotyk yashchirka mavpochka papuha murakhoid kapibara kurchatko myshenyatko pinhvinchyk panda koala khmarynka sovenyatko drakonchyk); H=$(cd "$(dirname "$0")" && pwd)
for d in "$@"; do ( set -e; "$BP" $H/zbir.py $d; "$BP" $H/tini.py $d | tail -1; node $H/holos.js $d; ffmpeg -v error -y -i $STIL_TMP/out$d/zvuk.wav -c:a aac -b:a 96k $STIL_TMP/out$d/zvuk.m4a; "$BP" $H/usd.py $d ${N[$d]} 2>&1 | grep -v "Failed to resolve\|^$" ) > $STIL_TMP/v$d.log 2>&1 && echo "$d ${N[$d]} готово $(tail -2 $STIL_TMP/v$d.log | tr '\n' ' ' | cut -c1-160)" || echo "$d НЕ ВИЙШЛО $(tail -3 $STIL_TMP/v$d.log)"; done
