import math, random, struct, wave
SR=44100; D=32.5; N=int(SR*D); random.seed(11)
buf=[0.0]*N
def add(t0,dur,fn,vol=1.0):
    i0=int(t0*SR); n=int(dur*SR)
    for i in range(n):
        j=i0+i
        if 0<=j<N: buf[j]+=fn(i/SR,i/n)*vol
def whoosh(t0,dur,vol=.3):
    for i in range(int(dur*SR)):
        p=i/(dur*SR); j=int(t0*SR)+i
        if j<N: buf[j]+=(random.random()*2-1)*vol*math.sin(math.pi*p)**2*(0.4+0.6*p)
def ding(t0,f=1320,vol=.3): add(t0,.6,lambda x,p:(math.sin(2*math.pi*f*x)+.5*math.sin(2*math.pi*f*2*x))*math.exp(-x*8),vol)
def pop(t0,vol=.35): add(t0,.12,lambda x,p:math.sin(2*math.pi*(520+700*x*8)*x)*math.exp(-x*40),vol)
t=.2
while t<4.3:
    k=t/4.3; vol=.4+.5*k
    add(t,.22,lambda x,p:math.sin(2*math.pi*52*x)*math.exp(-x*16),vol)
    add(t+.17,.2,lambda x,p:math.sin(2*math.pi*46*x)*math.exp(-x*18),vol*.8)
    t+=.85-.3*k
for ta in (1.3,2.2,3.1): ding(ta,880,.38); add(ta,.25,lambda x,p:math.sin(2*math.pi*60*x)*math.exp(-x*14),.7)
for tb in (4.55,5.75,6.6): whoosh(tb,.45,.18)
for i in range(int(6.5*SR),int(7.3*SR)):
    p=(i-6.5*SR)/(.8*SR); buf[i]+=(random.random()*2-1)*.16*p*p+math.sin(2*math.pi*(200+1000*p)*i/SR)*.07*p
add(7.3,1.4,lambda x,p:math.sin(2*math.pi*44*x)*math.exp(-x*3),1.0)
add(7.3,.5,lambda x,p:(random.random()*2-1)*math.exp(-x*12),.4)
def pad(x):
    return sum(math.sin(2*math.pi*fr*x)*(.5 if fr<200 else .35) for fr in (130.81,164.81,196.0,261.63))/4
for s in range(int(25/.5)):
    t0=7.5+s*.5
    add(t0,.7,lambda x,p:pad(x)*(math.sin(math.pi*min(1,p*1.6))**1.5),.5)
for tb in [x*.5 for x in range(int(9.6/.5),int(32/.5))]: add(tb,.12,lambda x,p:math.sin(2*math.pi*70*x)*math.exp(-x*30),.4)
whoosh(9.4,.6,.3)
add(14.0,.1,lambda x,p:math.sin(2*math.pi*200*x)*math.exp(-x*50),.4); ding(14.45,1568,.4)
whoosh(16.0,.4,.2)
for tm in (17.2,20.4): pop(tm)
for tm in (19.0,21.3): ding(tm,1175,.25)
ding(23.2,1760,.4); ding(24.0,1175,.25)
whoosh(26.6,.5,.3)
add(27.45,1.2,lambda x,p:math.sin(2*math.pi*55*x)*math.exp(-x*4),.9); ding(27.5,1320,.3)
for tt in (28.0,28.7,29.3): pop(tt,.25)
ding(30.0,1568,.4)
for fr in (261.63,329.63,392.0,523.25): add(30.0,2.5,lambda x,p,fr=fr:math.sin(2*math.pi*fr*x)*math.exp(-x*1.2)*(1-math.exp(-x*20)),.16)
m=max(abs(v) for v in buf) or 1
for i in range(N):
    f=min(1,i/(SR*.3))*min(1,(N-i)/(SR*1.2)); buf[i]=buf[i]/m*.85*f
with wave.open('vid/audio2.wav','wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,v))*32767)) for v in buf))
print('ok')
