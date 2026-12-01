# Trilha do vídeo: tensão (0–10,4 s), corte seco e impacto em "Chega." (10,55 s), batida animada (11,6 s até o fim).
import numpy as np
from scipy import signal
import soundfile as sf

SR = 48000
D = 30.0
N = int(SR * D)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)

def t_(dur): return np.arange(int(dur * SR)) / SR
def put(t0, x, gl=1.0, gr=None):
    gr = gl if gr is None else gr
    i = int(t0 * SR); j = min(N, i + len(x))
    if i >= N or j <= 0: return
    L[i:j] += x[:j - i] * gl; R[i:j] += x[:j - i] * gr
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f1, f2): b, a = signal.butter(2, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def nota(n): return 440 * 2 ** ((n - 69) / 12)
def env(n, a, d, s, r, dur):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    rel = np.clip((dur - t) / max(r, 1e-4), 0, 1)
    return e * rel

# ---------- instrumentos ----------
def kick(dur=.5, f0=150, f1=45, punch=1.0):
    t = t_(dur); f = f1 + (f0 - f1) * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 6.5)
    click = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t * 300) * .25 * punch
    return np.tanh((x + click) * 1.6) * .9
def clap(dur=.35):
    t = t_(dur); n = rng.standard_normal(len(t))
    e = np.zeros_like(t)
    for k, o in enumerate([0, .011, .022]):
        e += np.where(t >= o, np.exp(-(t - o) * (90 if k < 2 else 18)), 0)
    return bp(n, 900, 5000) * e * .55
def hat(dur=.06, open_=False):
    t = t_(.3 if open_ else dur); n = rng.standard_normal(len(t))
    return hp(n, 7000, 4) * np.exp(-t * (14 if open_ else 70)) * .22
def saw(f, dur, det=0.0):
    t = t_(dur)
    return 2 * ((t * f * (1 + det)) % 1) - 1
def pluck(n, dur=.45, vol=.18):
    f = nota(n); t = t_(dur)
    x = saw(f, dur) + saw(f, dur, .004) * .7
    # filtro que fecha rápido (pluck)
    out = np.zeros_like(x); cut = 300 + 4200 * np.exp(-t * 14)
    for s in range(0, len(x), 512):
        seg = x[s:s + 512]; c = float(cut[s])
        b, a = signal.butter(2, min(c, SR / 2.2) / (SR / 2), 'low'); out[s:s + 512] = signal.lfilter(b, a, seg)
    return out * np.exp(-t * 5) * vol
def pad(ns, dur, vol=.08, brilho=1600):
    t = t_(dur); x = np.zeros(len(t))
    for n in ns:
        for d in (-.006, 0, .007): x += saw(nota(n), dur, d)
    x = lp(x, brilho, 2) * env(len(t), .35, 1, 1, .5, dur)
    return x / len(ns) * vol
def baixo(n, dur, vol=.32):
    t = t_(dur); f = nota(n)
    x = np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)
    return np.tanh(x * 1.3) * env(len(t), .005, .2, .8, .05, dur) * vol
def piano(n, dur=2.0, vol=.16):
    t = t_(dur); f = nota(n)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2 + k * 1.5)) / k for k in (1, 2, 3, 4))
    return x * vol * (1 - np.exp(-t * 400))
def boom(dur=2.5, vol=1.0):
    t = t_(dur); f = 30 + 60 * np.exp(-t * 6)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    n = lp(rng.standard_normal(len(t)), 400) * np.exp(-t * 4) * .6
    return np.tanh((x + n) * 2) * vol
def riser(dur, vol=.25):
    t = t_(dur); n = rng.standard_normal(len(t)); k = t / dur
    out = np.zeros_like(n)
    for s in range(0, len(n), 1024):
        c = 300 + 9000 * k[s] ** 2
        b, a = signal.butter(2, min(c, SR / 2.2) / (SR / 2), 'low'); out[s:s + 1024] = signal.lfilter(b, a, n[s:s + 1024])
    return out * k ** 2 * vol
def whoosh(dur=.5, vol=.18):
    t = t_(dur); n = rng.standard_normal(len(t)); k = t / dur
    return bp(n, 500, 6000) * np.sin(np.pi * k) ** 2 * vol
def tick(vol=.12):
    t = t_(.05); return hp(rng.standard_normal(len(t)), 4000) * np.exp(-t * 120) * vol
def pop(vol=.14, f=900):
    t = t_(.12); fr = f + 900 * np.exp(-t * 60)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 35) * vol
def sino(f=1760, vol=.1):
    t = t_(1.2); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 4) * vol

# ---------- parte 1: tensão (0–11,3 s) ----------
put(0, boom(2.0, .5))
t = .1
while t < 10.6:
    k = t / 10.6; v = .35 + .4 * k
    put(t, kick(.35, 90, 40, .2) * v); put(t + .2, kick(.3, 80, 38, .1) * v * .7)
    t += 1.1 - .4 * k
for i in range(int(10.6 / .5)): put(.25 + i * .5, tick(.05 + .04 * i / 21), .7, 1.0)
put(0, pad([38, 45, 50], 11.3, .10, 450))
for tn, n in [(0, 62), (1.1, 65), (2.2, 69), (3.3, 68), (4.4, 62), (5.5, 65), (6.6, 70), (7.7, 69), (8.8, 74), (9.6, 73)]:
    put(tn, piano(n, 2.4, .12), .9, 1.1)
for ta in (1.1, 1.6, 2.1, 2.6): put(ta, sino(1046.5, .07)); put(ta, pop(.08, 600))
put(3.4, whoosh(.5, .16))
put(5.2, riser(.8, .2)); put(5.95, whoosh(.5, .22)); put(6.4, boom(1.6, .5))
put(9.5, boom(2.0, .45))
put(10.1, riser(1.2, .35))
put(11.3, boom(2.5, 1.0)); put(11.3, kick(.6, 160, 40, 1.5)); put(11.3, sino(1174.7, .12))
# ---------- parte 2: batida (11,3–25,3 s) e final ----------
B = .5; ini = 11.3; fim = 25.3
prog = [(50, [62, 66, 69]), (47, [59, 62, 66]), (43, [59, 62, 67]), (45, [61, 64, 69])]
compasso = 0; tb = ini
while tb < fim - .01:
    raiz, acorde = prog[compasso % 4]
    put(tb, pad([n - 12 for n in acorde] + [raiz + 12], 4 * B + .3, .085, 2200), .85, 1.0)
    for k in range(4):
        tk = tb + k * B
        if tk >= fim: break
        it = 1.0 if tk > 13.2 else .6
        put(tk, kick() * .85 * it)
        if k in (1, 3): put(tk, clap() * it, .95, .85)
        put(tk + B / 2, hat(open_=(k == 3)) * it, .7, 1.0)
        put(tk + B / 4, hat() * .5 * it, 1.0, .7); put(tk + 3 * B / 4, hat() * .5 * it, 1.0, .7)
        put(tk + B / 2, baixo(raiz - 12, B / 2 - .02, .3)); put(tk, baixo(raiz - 12, B / 2 - .02, .16))
        if tk > 13.2:
            arp = acorde + [acorde[0] + 12]
            put(tk, pluck(arp[k % 4] + 12, .4, .12), 1.0, .6); put(tk + B / 2, pluck(arp[(k + 2) % 4] + 12, .4, .09), .6, 1.0)
    compasso += 1; tb += 4 * B
put(13.0, whoosh(.6, .2))
for ts in (15.2, 23.0): put(ts, whoosh(.4, .14)); put(ts + .3, sino(1568, .08))
for ts in (17.3, 21.3): put(ts, whoosh(.6, .18))
for ts in (18.3, 20.3): put(ts, pop(.14, 700))
for ts in (18.9, 19.2, 19.6, 20.8): put(ts, sino(1318.5, .05))
put(24.9, riser(.4, .2)); put(25.3, boom(2.2, .7)); put(25.3, kick(.6, 150, 40, 1.2) * .8)
# final: acorde aberto e pulso suave
for n in (62, 66, 69, 74, 78): put(25.3, piano(n, 4.5, .08))
put(25.3, pad([50, 57, 62, 66, 69], 4.5, .09, 2600))
for i in range(8): put(25.8 + i * .5, kick(.4, 110, 40, .3) * .35)
put(26.8, sino(2349, .09))
# ---------- mixagem: compressão lateral do bumbo, reverb, limitador ----------
# duck: reduz pad/baixo nas batidas (aplicado no total, suave)
duck = np.ones(N)
tb = 11.3
while tb < 25.3:
    i = int(tb * SR); n = int(.22 * SR)
    if i + n < N: duck[i:i + n] = np.minimum(duck[i:i + n], 1 - .35 * np.exp(-np.arange(n) / SR * 18))
    tb += B
L *= duck; R *= duck
# reverb (impulso de ruído com decaimento, diferente em cada lado)
def ir(seed):
    g = np.random.default_rng(seed); n = int(2.2 * SR); t = np.arange(n) / SR
    return lp(g.standard_normal(n), 5000) * np.exp(-t * 2.6) * .012
L = L + signal.fftconvolve(L, ir(1))[:N] * .9
R = R + signal.fftconvolve(R, ir(2))[:N] * .9
# filtro de faixa e limitador
L = hp(L, 28); R = hp(R, 28)
m = max(np.max(np.abs(L)), np.max(np.abs(R)))
L /= m; R /= m
L = np.tanh(L * 1.6) / np.tanh(1.6); R = np.tanh(R * 1.6) / np.tanh(1.6)
fade = np.minimum(1, np.minimum(np.arange(N) / (.05 * SR), (N - np.arange(N)) / (1.0 * SR)))
L *= fade * .89; R *= fade * .89
sf.write('trilha4.wav', np.stack([L, R], 1).astype(np.float32), SR, subtype='PCM_16')
print('trilha ok', D)
