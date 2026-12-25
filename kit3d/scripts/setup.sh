#!/bin/bash
# scripts/setup.sh <project_dir>   create a ready-to-use project: kit/, a/ (assets), ep/, node + python deps
set -e
HERE="$(dirname "$(dirname "$(readlink -f "$0")")")"; P=${1:?project dir}; mkdir -p "$P"/{a,ep}; cp -r "$HERE/scripts/kit" "$P/"; [ -f "$P/a/vibe_bgm.mp3" ] || cp "$HERE/assets/vibe_bgm.mp3" "$P/a/" 2>/dev/null || cp "$HERE/../kit/bgm/vibe_bgm.mp3" "$P/a/"
cd "$P"; [ -f package.json ] || echo '{"name":"explorer-video","private":true}' > package.json
npm i --silent --no-fund --no-audit three@0.180.0 esbuild@0.25.0
node -e "require('playwright')" 2>/dev/null || node -e "require(require('path').join(process.execPath,'../../lib/node_modules/playwright'))" 2>/dev/null || { npm i --silent playwright && npx playwright install chromium; }
python3 -c "import numpy,scipy,soundfile,PIL" 2>/dev/null || pip install -q --break-system-packages numpy scipy soundfile pillow
command -v ffmpeg >/dev/null || echo "!! 需要 ffmpeg"
fc-list | grep -q "Noto Sans CJK SC" || echo "!! 需要字体 Noto Sans CJK SC（字幕、封面都用它）：apt install fonts-noto-cjk"
B=https://dl.polyhaven.org/file/ph-assets; g(){ [ -s "a/$2" ] || curl -sfL -o "a/$2" "$1" || echo "!! 没下到 $2"; }
for h in studio_small_09 brown_photostudio_02 small_empty_room_3 kloppenheim_02; do g $B/HDRIs/hdr/1k/${h}_1k.hdr $h.hdr; done
for t in wood_table_worn concrete_floor_worn_001 oak_wood_planks; do g $B/Textures/jpg/2k/$t/${t}_diff_2k.jpg ${t}_Diffuse.jpg; g $B/Textures/jpg/2k/$t/${t}_nor_gl_2k.jpg ${t}_nor_gl.jpg; g $B/Textures/jpg/2k/$t/${t}_arm_2k.jpg ${t}_arm.jpg; done
echo "项目就绪: $P"; ls a
