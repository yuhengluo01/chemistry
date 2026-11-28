import sys, wave, subprocess
import numpy as np
_argv = sys.argv; sys.argv = ["x"]
sys.path.insert(0, __import__("os").path.dirname(__file__))
import sfx as M
sys.argv = _argv

SR = M.SR
D = 173.0
N = int(SR * D)
BGM = sys.argv[1]

slam = [0.3, 5.2, 13.7, 19.13, 22.5, 29.6, 36.14, 44.64, 46.9, 53.6, 58.6, 65.0, 68.3, 76.8, 97.7, 104.2, 118.3, 122.6, 126.2, 139.2, 139.8, 145.5, 149.6]
pop = [2.4, 5.6, 5.9, 19.4, 25.0, 26.6, 41.7, 47.6, 47.9, 48.6, 51.8, 55.3, 55.6, 56.8, 60.7, 61.0, 70.3, 73.2, 78.0, 78.4, 80.4, 82.6,
       94.1, 99.6, 108.0, 113.0, 120.4, 122.8, 146.3, 160.0] + [41.8 + k * 0.15 for k in range(4)]
ticks = [127.8 + i * 0.12 for i in range(5)] + [132.1 + i * 0.12 for i in range(5)] + [136.3 + i * 0.12 for i in range(3)]
typing = [(10.9, 0.77), (87.3, 1.6)]
whoosh = [28.6, 35.2, 41.0, 43.9, 46.8, 60.5, 68.0, 76.5, 104.0, 112.0, 115.0, 118.0, 126.0, 149.6]
B = 0.53159
bond = [B*48, B*49, B*60, B*61, B*62, B*71, B*72, B*73, B*74, B*80] + [B*(283+k) for k in range(8)]
chime = [54.1, 62.45, 62.95, 107.1, 114.1, 117.1, 94.0]
whoosh += []
impact = [0.53, 1.06, 1.59, 5.6, 13.7, 19.4, 29.3, 35.9, 41.7, 44.6, 58.85, 69.0, 69.53, 81.22, 83.82, 81.6, 85.0, 104.0, 112.0, 115.0]
count = [142.5, 143.5, 144.5]

sfx = np.zeros(N + SR * 3)
def add(sig, t, g=1.0):
    i = max(0, int(t * SR)); sfx[i:i + len(sig)] += sig[: len(sfx) - i] * g
add(M.boom(), 17.0, 1.3)
add(M.riser(1.5), 15.5, 0.55)
add(M.riser(1.5), 92.0, 0.4)
add(M.boom(), 93.5, 0.7)
add(M.boom(), 149.6, 0.6)
add(M.whoosh(1.2, 1.0)[::-1], 15.8, 0.7)
for t in slam: add(M.slam(), t, 0.75)
for t in pop: add(M.pop(), t, 0.45)
for t, d in typing: add(M.typing(d), t, 0.6)
for t in whoosh: add(M.whoosh(), t - 0.2, 0.55)
for t in chime: add(M.chime(), t, 0.35)
for t in ticks: add(M.tick(2400, 0.3), t)
for t in bond: add(M.slam(), t, 0.55); add(M.chime(), t, 0.25)
for t in [53.6, 62.0, 62.5]: add(M.whoosh(0.5, 1.2), t, 0.6); add(M.slam(), t + 0.45, 0.6)
for t in [93.5 + k * 0.133 for k in range(5)]: add(M.slam(), t, 0.5)
for t in impact: add(M.slam(), t, 0.65)
for t in [5.25, 13.0]: add(M.whoosh(0.4, 1.0), t, 0.5)
for t in count: add(M.tick(1500, 0.9), t); add(M.pop(), t, 0.6)
sfx = sfx[:N]
sfx = sfx / np.max(np.abs(sfx)) * 0.89
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", BGM, "-t", str(D), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
bgm = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
if len(bgm) < N:
    bgm = np.vstack([bgm, np.zeros((N - len(bgm), 2))])
bgm = bgm[:N] / np.max(np.abs(bgm)) * 0.89
t = np.arange(N) / SR
bgm *= np.clip((D - t) / 1.8, 0, 1)[:, None]
mixd = bgm * 0.8 + sfx[:, None] * 0.42
mixd = np.tanh(mixd * 1.2) / np.tanh(1.2)
mixd = mixd / np.max(np.abs(mixd)) * 0.89
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mixd * 32767).astype(np.int16).tobytes())
print("ok")
