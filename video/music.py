"""Musique originale, composée et synthétisée ici : aucun échantillon ni morceau tiers."""
import json, re, sys, os
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR = 48000
here = os.path.dirname(os.path.abspath(__file__))
name = sys.argv[1]
T = json.loads(open(f'{here}/build/timing-{name}.js').read().split('=', 1)[1])
at = {s['id']: s['at'] for s in T}
END = T[-1]['at'] + T[-1]['dur']
BEAT = 60 / 92; BAR = 4 * BEAT
n = int((END + 1) * SR)
bus = {k: np.zeros((n, 2)) for k in ('piano', 'pad', 'bass', 'drum', 'bell', 'fx')}
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(b, t, x, pan=0.0, g=1.0):
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, n - i)]
    if len(x): bus[b][i:i + len(x)] += np.outer(x, [np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * g
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def piano(m, v=0.6, d=2.6):
    f = hz(m); t = np.arange(int(d * SR)) / SR; x = 0
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000: break
        x = x + np.sin(2 * np.pi * fk * t + k) * (v ** (0.55 * k)) / k ** 1.1 * np.exp(-t * (1.1 + 0.75 * k) * (f / 262) ** 0.35)
    th = lp(rng.normal(size=1400), 900) * np.exp(-np.arange(1400) / 260) * 0.22
    x[:1400] += th
    a = int(0.004 * SR); x[:a] *= np.linspace(0, 1, a); x[-4800:] *= np.linspace(1, 0, 4800)
    return x * v
def pad(ms, d):
    t = np.arange(int((d + 1.4) * SR)) / SR; L = 0
    for m in ms:
        for c in (-0.06, 0.05):
            f = hz(m + c); L = L + sum(np.sin(2 * np.pi * f * k * t + rng.random() * 6) / k ** 1.9 for k in range(1, 6))
    e = np.minimum(1, t / 0.9) * np.minimum(1, (d + 1.4 - t) / 1.4)
    return L * e * 0.05
def bass(m, d):
    t = np.arange(int(d * SR)) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.32 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)) * np.minimum(1, t / 0.012) * np.exp(-t * 1.5) * np.minimum(1, (d - t) / 0.06)
def bell(m, v=0.5):
    t = np.arange(int(2.2 * SR)) / SR; f = hz(m)
    return np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 7) * np.sin(2 * np.pi * f * 3.01 * t)) * np.exp(-t * 2.6) * np.minimum(1, t / 0.003) * v
def kick():
    t = np.arange(int(0.34 * SR)) / SR
    return np.sin(2 * np.pi * (48 * t + 5.2 * (1 - np.exp(-t * 32)))) * np.exp(-t * 11)
def snap():
    t = np.arange(int(0.2 * SR)) / SR
    return hp(lp(rng.normal(size=len(t)), 5200), 900) * (np.exp(-t * 42) + 0.5 * np.exp(-np.abs(t - 0.012) * 260))
def shaker(v):
    t = np.arange(int(0.07 * SR)) / SR
    return hp(rng.normal(size=len(t)), 6500) * np.sin(np.pi * np.minimum(1, t / 0.07)) ** 2 * v

# Une mesure commence exactement quand le logo apparaît.
drop = at['reveal'] + 0.15
first = drop - np.ceil(drop / BAR) * BAR
CH = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 59, 62, 69], [45, 52, 57, 61, 64]]      # Ré, Sim, Sol, La
CH2 = [[43, 50, 59, 62, 66], [45, 52, 57, 61, 64], [47, 54, 59, 62, 66], [50, 57, 62, 66, 69]]
INTRO = [[47, 54, 59, 62, 66], [43, 50, 59, 62, 66]]
MEL = [[(0, 78), (1.5, 76), (2.5, 74)], [(0, 74), (2, 73), (3, 74)], [(0, 71), (1.5, 74), (2.5, 76)], [(0, 76), (2, 73), (3, 69)]]
q0 = at.get('qualiopi', 1e9); q1 = q0 + 4.2
cta = at['cta']
b = 0; t0 = first
while t0 < END - 1.2:
    intro = t0 < drop - 0.05; rel = round((t0 - drop) / BAR)
    quiet = q0 - 0.6 <= t0 < q1 - 0.4
    last = t0 + BAR > END - 1.6
    full = not intro and not quiet and not last
    sect = (rel // 8) % 2 if not intro else 0
    ch = INTRO[b % 2] if intro else (CH2 if sect else CH)[rel % 4]
    if last: ch = CH[0]
    put('pad', t0, pad(ch[1:4], BAR), 0, 0.55 if intro or quiet else 0.85)
    if last:
        for i, m in enumerate(ch + [74, 78]): put('piano', t0 + i * 0.07, piano(m, 0.6, 5), -0.3 + i * 0.1, 0.5)
        put('bass', t0, bass(ch[0] - 12, 3), 0, 0.5); break
    pat = [0, 2, 3, 4, 2, 3, 4, 3] if not intro else [0, 2, 4, 3]
    st = BEAT / 2 if not intro else BEAT
    for i, j in enumerate(pat):
        if quiet and i % 2: continue
        sw = 0.018 if i % 2 else 0
        put('piano', t0 + i * st + sw + rng.normal() * 0.004, piano(ch[j] + (12 if j == 4 and i == 6 else 0), 0.5 + 0.12 * (i == 0) + rng.normal() * 0.03), -0.25 + 0.12 * j, 0.42 if full else 0.5)
    if full:
        for bt, l in ((0, 1.4), (1.5, 0.5), (2.5, 1.4)): put('bass', t0 + bt * BEAT, bass(ch[0] - 12, l * BEAT), 0, 0.62)
        for bt in (0, 2, 2.5) if rel % 4 == 3 else (0, 2): put('drum', t0 + bt * BEAT, kick(), 0, 0.62)
        if rel >= 1:
            for bt in (1, 3): put('drum', t0 + bt * BEAT, snap(), 0.08, 0.2)
        for i in range(8): put('drum', t0 + i * BEAT / 2 + (0.018 if i % 2 else 0), shaker(0.05 + 0.05 * (i % 2)), 0.3, 1)
        if (rel // 4) % 2 == 1 or t0 > cta - 1:
            for bt, m in MEL[rel % 4]: put('bell', t0 + bt * BEAT, bell(m, 0.5), -0.2 + 0.2 * (m % 3), 0.2)
    b += 1; t0 += BAR

# Transitions : souffle avant chaque scène, montée avant les deux moments forts.
def whoosh(d, top):
    m = int(d * SR); x = rng.normal(size=m); t = np.linspace(0, 1, m); o = np.zeros(m); lo = lp(x, 500); mid = lp(x, top)
    return (lo * (1 - t) + hp(mid, 300) * t) * np.sin(np.pi * t ** 1.6) ** 2
for s in T[1:]:
    big = s['id'] in ('reveal', 'qualiopi', 'cta')
    put('fx', s['at'] - 0.35 - (0.35 if big else 0), whoosh(1.1 if big else 0.65, 5000), 0, 0.11 if big else 0.05)
for s in T:
    if s['id'] == 'emargement':
        for i, m in enumerate((81, 86)): put('bell', s['at'] + s['lines'][2]['start'] + 0.5 + i * 0.09, bell(m, 0.6), 0.3, 0.22)
    if s['id'] == 'qualiopi':
        g = s['at'] + s['lines'][1]['start'] - 0.25
        for i in range(13): put('bell', g + i * 0.06, bell([62, 64, 66, 69, 71][i % 5] + 12 * (i // 5), 0.35), -0.5 + i / 13, 0.1)
        for i, m in enumerate((78, 81, 86)): put('bell', s['at'] + s['lines'][3]['start'] + 0.45 + i * 0.08, bell(m, 0.6), 0.3, 0.2)

ir_t = np.arange(int(2.2 * SR)) / SR
ir = np.stack([lp(rng.normal(size=len(ir_t)), 4200) * np.exp(-ir_t * 3.1) for _ in 'LR'], 1); ir[:int(0.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
def rev(x): return np.stack([fftconvolve(x[:, c], ir[:, c])[:n] for c in (0, 1)], 1)
m = bus['piano'] + lp(bus['pad'], 1800) + bus['bass'] + bus['drum'] + bus['bell'] + bus['fx']
m += 0.28 * rev(hp(bus['piano'] + 0.7 * bus['pad'] + 2.2 * bus['bell'] + 0.4 * bus['drum'] + bus['fx'], 180))
m = hp(m, 32); m = np.tanh(m / np.percentile(np.abs(m), 99.9) * 0.9)
t = np.arange(n) / SR
m *= (np.minimum(1, t / 0.5) * np.clip((END - t) / 1.6, 0, 1))[:, None]
wavfile.write(f'{here}/build/music-{name}.wav', SR, (m * 0.8 * 32767).astype(np.int16))
print(name, round(END, 1))
