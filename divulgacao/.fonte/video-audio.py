import math, random, struct, wave
SR=44100; D=36.0; N=int(SR*D); random.seed(7)
buf=[0.0]*N
def add(t0,dur,fn,vol=1.0):
    i0=int(t0*SR); n=int(dur*SR)
    for i in range(n):
        j=i0+i
        if 0<=j<N: buf[j]+=fn(i/SR, i/n)*vol
# batimento (lub-dub) 0-9.2s, cada vez mais rápido e forte
t=0.3
while t<9.2:
    k=t/9.2; vol=.35+.5*k
    add(t,.22,lambda x,p:math.sin(2*math.pi*52*x)*math.exp(-x*16),vol)
    add(t+.17,.2,lambda x,p:math.sin(2*math.pi*46*x)*math.exp(-x*18),vol*.8)
    t+=1.0-.35*k
# riser 8.3-9.3 (ruído filtrado crescendo) + impacto 9.3
for i in range(int(8.3*SR),int(9.3*SR)):
    p=(i-8.3*SR)/SR; buf[i]+= (random.random()*2-1)*.18*p*p + math.sin(2*math.pi*(200+900*p)*i/SR)*.08*p
add(9.3,1.2,lambda x,p:math.sin(2*math.pi*42*x)*math.exp(-x*3.2),1.0)
add(9.3,.4,lambda x,p:(random.random()*2-1)*math.exp(-x*14),.35)
# trilha quente de 9.5 a 36: acorde C-E-G-C + pulso suave
def pad(x,p):
    f=[130.81,164.81,196.0,261.63]
    return sum(math.sin(2*math.pi*fr*x)*(.5 if fr<200 else .35) for fr in f)/4
for s in range(0,int(26.5/0.5)):
    t0=9.5+s*0.5
    add(t0,.7,lambda x,p:pad(x,p)*(math.sin(math.pi*min(1,p*1.6))**1.5)*.55,.55)
# batida leve e brilhos nos momentos de destaque
for tb in [x*0.5 for x in range(int(12.6/.5),int(36/.5))]:
    add(tb,.12,lambda x,p:math.sin(2*math.pi*70*x)*math.exp(-x*30),.45)
for ts in [14.4,15.2,17.5,18.3,19.1,21.4,22.8,24.2,28.9,29.7,32.2,34.3]:
    add(ts,.5,lambda x,p:(math.sin(2*math.pi*1320*x)+math.sin(2*math.pi*1980*x)*.6)*math.exp(-x*9),.22)
# final: acorde brilhante em 32.2
for fr in [261.63,329.63,392.0,523.25]:
    add(32.2,3.8,lambda x,p,fr=fr:math.sin(2*math.pi*fr*x)*math.exp(-x*.9)*(1-math.exp(-x*20)),.16)
# fade in/out e normalização
m=max(abs(v) for v in buf) or 1
for i in range(N):
    f=min(1,i/(SR*.4))*min(1,(N-i)/(SR*1.2)); buf[i]=buf[i]/m*.82*f
with wave.open('vid/audio.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,v))*32767)) for v in buf))
print('audio ok')
