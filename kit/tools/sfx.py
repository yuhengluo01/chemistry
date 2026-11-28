import numpy as np, subprocess, sys, wave
from scipy.signal import lfilter
SR = 44100
D = 49.0
N = int(SR * D)
rng = np.random.default_rng(5)
BGM = "/home/claude/v2/bgm/vibe_bgm.mp3"

def lp(x, a): return lfilter([a], [1, -(1 - a)], x)
def hp(x, a): return x - lp(x, a)
def env(n, att, dec):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(att, 1e-4)) * np.exp(-t * dec)

def slam():
    n = int(SR * 0.6); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-t * 28)) / SR) * np.exp(-t * 7)
    nz = lp(rng.normal(0, 1, n), 0.35) * np.exp(-t * 30)
    clk = hp(rng.normal(0, 1, n), 0.5) * np.exp(-t * 120)
    return sub * 0.9 + nz * 0.5 + clk * 0.35

def boom():
    n = int(SR * 2.2); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(32 + 140 * np.exp(-t * 14)) / SR) * np.exp(-t * 2.2)
    nz = lp(rng.normal(0, 1, n), 0.25) * np.exp(-t * 5)
    crack = hp(rng.normal(0, 1, n), 0.4) * np.exp(-t * 40)
    return sub * 1.0 + nz * 0.6 + crack * 0.5

def pop():
    n = int(SR * 0.16); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(380 + 700 * np.exp(-t * 45)) / SR) * np.exp(-t * 26) * 0.5

def tick(f=2600, a=0.3):
    n = int(SR * 0.05); t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 110) * a

def typing(dur):
    out = np.zeros(int(SR * dur) + SR // 5)
    k = 0.0
    while k < dur:
        i = int(k * SR); c = hp(rng.normal(0, 1, 900), 0.45) * np.exp(-np.arange(900) / SR * 160) * 0.5
        out[i:i + 900] += c; k += 0.055 + rng.random() * 0.03
    return out

def whoosh(dur=0.7, a=0.9):
    n = int(SR * dur); t = np.arange(n) / SR
    x = rng.normal(0, 1, n); y = np.zeros(n); acc = 0.0
    co = 0.02 + 0.3 * np.sin(np.pi * t / dur) ** 2
    for i in range(n):
        acc += co[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.pi * t / dur) * a

def riser(dur=1.4):
    n = int(SR * dur); t = np.arange(n) / SR
    x = hp(rng.normal(0, 1, n), 0.2) * (t / dur) ** 3
    return lp(x, 0.6) * 0.5

def rustle(dur):
    n = int(SR * dur); t = np.arange(n) / SR
    x = hp(rng.normal(0, 1, n), 0.3) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 5 * t + rng.random(n) * 0.3)))
    return x * np.sin(np.pi * t / dur) * 0.35

def chime():
    n = int(SR * 1.0); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(1760, .5, 4), (2637, .3, 5), (3520, .1, 8)])
    return s * 0.45

EP = {
 "pool": dict(
   slam=[0.25, 13.0, 19.13, 27.9, 36.14, 38.7, 39.4],
   pop=[4.3, 7.4, 17.45, 22.1, 25.4, 30.9, 33.3, 36.9, 41.0, 42.4, 47.0, 47.4],
   type=[(10.9, 0.66)], whoosh=[10.5, 20.9, 38.3, 44.6], chime=[23.6, 27.2], ticks=[]),
 "rust": dict(
   slam=[0.25, 1.6, 13.2, 19.13, 25.1, 30.9, 36.14, 38.7],
   pop=[5.8, 11.8, 17.5, 21.8, 28.3, 36.9, 37.5, 40.0, 41.3, 42.6, 47.0, 47.4],
   type=[(10.9, 0.36)], whoosh=[19.1, 21.0, 38.4, 44.6], chime=[25.0, 25.6],
   ticks=[6.0 + k * 0.13 for k in range(34)] + [12.6 + k * 0.071 for k in range(39)]),
 "paper": dict(
   slam=[0.35, 14.4, 19.13, 19.6, 29.1, 31.6, 36.14, 38.7, 42.5],
   pop=[1.3, 3.8, 6.8, 17.5, 22.3, 24.6, 27.3, 39.9, 41.4, 47.0, 47.4] + [19.13 + k * 0.5314 for k in range(1, 5)],
   type=[(10.9, 0.36), (33.8, 0.42)], whoosh=[0.1, 44.6], chime=[8.6], rustle=[(11.8, 1.8)],
   ticks=[38.6 + i * 0.09 for i in range(16)]),
}

def build(name):
    e = EP[name]
    sfx = np.zeros(N + SR * 3)
    def add(sig, t, g=1.0):
        i = max(0, int(t * SR)); sfx[i:i + len(sig)] += sig[: len(sfx) - i] * g
    add(boom(), 17.0, 1.2)
    add(riser(1.5), 15.5, 0.5)
    for t in e["slam"]: add(slam(), t, 0.8)
    for t in e["pop"]: add(pop(), t, 0.5)
    for t, d in e["type"]: add(typing(d), t, 0.6)
    for t in e["whoosh"]: add(whoosh(), t - 0.2, 0.6)
    for t in e["chime"]: add(chime(), t, 0.5)
    for t in e["ticks"]: add(tick(2200 + rng.random() * 600, 0.25), t)
    for t, d in e.get("rustle", []): add(rustle(d), t, 0.8)
    sfx = sfx[:N]
    sfx = sfx / np.max(np.abs(sfx)) * 0.89
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", BGM, "-t", str(D), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    bgm = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)[:N]
    bgm = bgm / np.max(np.abs(bgm)) * 0.89
    t = np.arange(len(bgm)) / SR
    bgm *= np.clip((D - t) / 1.8, 0, 1)[:, None]
    mix = bgm * 0.8 + sfx[: len(bgm), None] * 0.42
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)
    mix = mix / np.max(np.abs(mix)) * 0.89
    with wave.open(f"/home/claude/v2/out/{name}.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())

for n in sys.argv[1:]:
    build(n); print("ok", n)
