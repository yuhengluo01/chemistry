# 知识探索者 · 初高全科 3D 科普 — 制作工具包

参考成片：`chemistry/videos/2026-11-28-what-is-valence.mp4`（化合价 v3）。新一期必须对齐它的风格和标准。
参考代码：`remotion/src/ep/Valence3.tsx`（完整一期，先通读再写新一期），`remotion/src/lib.tsx`（工具函数）。

## 风格铁律（用户反复确认过）
- 横屏 1920×1080，30fps，时长 173 秒，整首 `bgm/vibe_bgm.mp3` 从头用到尾，最后 1.8 秒淡出。
- 深色宇宙背景 + 静态彩色星云 + 星空拉丝，高饱和配色，每个对象/元素一种颜色，发光（Halo 精灵、辉光后期）。
- **冲击感来自对象本身的动作**：蓄力→加速冲刺→撞击压扁回弹（SBall 挤压拉伸）、被撞方后坐+弹簧颤动、弹性出场（elastic）、抛物线抛掷落地、爆散粒子、冲击环。
- **禁止**：整屏晃动/震屏、跟节拍的整屏缩放、背景颜色闪烁/彩光脉冲、甩镜头模糊、文字 RGB 错位抖动。镜头只做平稳推拉环绕；全屏白闪只允许在 17.0s 高潮一次（弱）。
- 结尾**不要**知识点总结卡、**不要**下一期预告。可以留一句评论区互动问题。
- 左上角角标：`学科色块｜知识探索者｜年级 · 知识点`（Valence3.tsx 末尾 series bug 那段，改学科和知识点）。
- 文字：Noto Sans CJK 900 粗体 + 发光描边；数字/公式用 Poppins。每屏一句，不堆字。

## 质量底线（用户对「第一宇宙速度」样片的反馈：建模简陋、知识点讲得少、冲击力不够——每期都要避免）
- **建模要精细**：不要只用光秃秃的球/锥/盒子拼。主体模型要有细节层次（多部件组合、倒角/分段、材质区分：金属 metalness/粗糙度、玻璃透明、发光条纹、贴图纹理不要卡通色块），关键模型配轮廓光/发光边缘。地球、器材、建筑等要做到“一眼像真东西”的程度。
- **知识密度要够**：173 秒里至少讲清 4–5 个层次：现象钩子 → 核心概念 → 原理/推导（公式要一步步出现）→ 至少 1 个反直觉的转折 → 2–3 个应用/变式 → 例题或「考考你」。每个层次都要有专门的可视化，不能只出字。
- **冲击力要强**：每个知识点的揭晓都要配一次对象级的“大动作”（模型爆开重组、高速撞击、巨大尺度变化、成群对象同步变形、粒子洪流），17.0 秒高潮必须是全片最震撼的画面；镜头可以快速推近/拉远/环绕（平稳，不晃屏）。
- 每个画面都要有主体在动，不允许长时间只有文字或空旷背景。

## BGM 结构（已实测，全曲唯一高潮在 17.0s）
- 0–10.6 前奏：抛出反常识问题（钩子）
- 10.6–17.0 安静蓄力（15.4–17 最静）：悬念，画面收缩/对象压缩
- **17.0 全片唯一高潮**：揭晓核心概念，最大的动作爆发（对象爆开+粒子+冲击环+一次弱白闪+标题砸下）
- 17–46.8 全曲最高能段，节拍点 19.13 / 36.14 / 44.64：快速、密集的模型演示，撞击落在拍点上（拍长 0.53159s，第 n 拍 = n×0.53159）
- 46.8–76.5 中等律动：讲原理/机制（可视化模型）
- 76.5–93.5 回落，87–93 最安静：「但是——」转折/矛盾
- 93.5 音乐重新进入（不是高潮，力度明显小于 17.0）：揭晓第二个要点
- 93.5–157 稳定律动：应用、例题、口诀、「考考你」倒计时
- 157–173 尾奏：慢镜头收尾 + 一句评论区互动

## 制作流程
1. `cd kit/remotion && npm ci`（依赖已锁定；three 0.187 + @react-three/fiber 9.8）
2. 新建 `src/ep/<Slug>.tsx`（复制 Valence3.tsx 结构改内容），在 `src/Root.tsx` 注册 `<Composition id="<Slug>" … durationInFrames={5190} />`。
   - React hooks 不能写在条件 return 之后；动画只用 useCurrentFrame 推导（不要 useFrame）。
3. 关键帧检查：`../tools/stills.sh <Slug> /tmp/st 3 10 14 16.8 17.15 25 40 55 70 85 94 110 130 145 165`，看 contact sheet 修排版重叠/元素出框。
4. 分段渲染（每段 ≤1500 帧，单条命令 10 分钟内）：
   `npx remotion bundle --out-dir=build`
   `npx remotion render build <Slug> /tmp/<slug>/c0.mp4 --frames=0-1499 --browser-executable=/usr/bin/google-chrome --gl=angle --concurrency=2 --muted --crf=17`（再 1500-2999、3000-4499、4500-5189）
5. 音效+BGM：参考 `tools/mix_example_valence.py`（复制后改事件时间表：撞击 slam、出场 pop、打字 typing、转场 whoosh、17.0 的 boom、15.5 riser），运行 `python3 mix.py ../bgm/vibe_bgm.mp3 /tmp/<slug>/audio.wav`。
6. 拼接 + 辉光后期 + 混音（**辉光必须先 format=gbrp，否则整片发紫**）：
   ```
   ffmpeg -f concat -safe 0 -i list.txt -c copy joined.mp4
   ffmpeg -i joined.mp4 -i audio.wav -filter_complex "[0:v]format=gbrp,split[a][b];[b]colorlevels=rimin=0.5:gimin=0.5:bimin=0.5,gblur=sigma=22[g];[a][g]blend=all_mode=screen:all_opacity=0.55,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -preset veryfast -crf 23 -c:a aac -b:a 192k -shortest -movflags +faststart final.mp4
   ```
   成片必须 < 100MB（crf 23 约 40–60MB）。抽 4 帧检查颜色正常。
7. 封面：1080×1440（3:4），取片中最好看的模型帧裁成竖版、压暗 35%，正中放大标题（Noto Sans CJK Black，发光），左上角「学科色块 + 知识探索者」，底部小字年级·章节。
8. 推送到对应学科仓库（physic / chemistry / math / history）main 分支：
   - `videos/YYYY-MM-DD-short-english-slug.mp4`、`covers/同名.jpg`
   - 根目录 `videos.json` 的 `videos` 数组追加（保留旧条目）：`id`（文件名去 .mp4）、`file`、`cover`、`title`（抖音标题）、`caption`（抖音文案）、`tags`（恰好 3 个，不带 #）、`date`
