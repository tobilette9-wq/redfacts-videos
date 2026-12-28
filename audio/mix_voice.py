"""Lay the narrator over the intro. Usage: python3 mix_voice.py beat.wav out.wav   (needs ffmpeg)"""
import sys,wave,subprocess,os
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;here=os.path.dirname(os.path.abspath(__file__))
w=wave.open(sys.argv[1]);b=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',here+'/voice_spartan.mp3','-af','highpass=f=70,acompressor=threshold=-22dB:ratio=3.5:attack=4:release=90:makeup=2,equalizer=f=3200:t=q:w=1:g=3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
# (source start, source end, position in video): pauses tightened to the bar grid
SEG=[(0,1.30,.10),(1.64,4.10,1.40),(4.74,7.00,3.83),(7.42,9.35,6.17)]
o=np.zeros(len(b))
for a,e,p in SEG:
    x=v[int(a*SR):int(e*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f);i=int(p*SR);o[i:i+len(x)]+=x
o*=.80/np.abs(o).max();o=np.tanh(1.5*o)/np.tanh(1.5)*.86
t=np.arange(len(b))/SR;duck=np.interp(t,[0,7.85,8.25],[.30,.30,1.])
y=b*duck[:,None]+o[:,None];y=np.where(np.abs(y)>.8,np.sign(y)*(.8+.15*np.tanh((np.abs(y)-.8)/.15)),y)
q=wave.open(sys.argv[2],'wb');q.setnchannels(2);q.setsampwidth(2);q.setframerate(SR);q.writeframes((y*32767).astype('<i2').tobytes())
