"""Pixel-Art des Wurzelwerk-Logos: kleine Alocasia im Terrakotta-Topf (32x32)."""
import math
from PIL import Image
def H(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))+(255,)
OL='#25503f'; LD='#2f7a55'; LM='#4a9a52'; LL='#82c455'; VEIN='#d2ec8c'
T=['#6e3430','#a4553a','#cf7a4c','#eba374','#f7c9a0']
BG='#f3ead8'; BG2='#e6d6b8'
def arrow(img, base, ang_deg, L, W, notch=0.18):
    a=math.radians(ang_deg); ca,sa=math.cos(a),math.sin(a)
    S={}
    for y in range(32):
        for x in range(32):
            dx,dy=x+0.5-base[0],y+0.5-base[1]
            u=dx*ca+dy*sa; v=-dx*sa+dy*ca
            if u<-1.5 or u>L: continue
            t=max(u,0)/L
            if u<0: hw=W*0.55*(1+u/1.5)
            else: hw=W*((t**0.45)*((1-t)**0.85))/0.52
            if u<L*0.22 and abs(v)<notch*W*(1-u/(L*0.22)) : continue
            if abs(v)<=hw: S[(x,y)]=(u/L,v,hw)
    SS=set(S)
    for (x,y) in SS:
        for d in ((1,0),(-1,0),(0,1),(0,-1)):
            q=(x+d[0],y+d[1])
            if q not in SS and 0<=q[0]<32 and 0<=q[1]<32: img[q]=H(OL)
    for (x,y),(t,v,hw) in S.items():
        edge=any((x+d[0],y+d[1]) not in SS for d in ((1,0),(-1,0),(0,1),(0,-1)))
        # Licht: Seite "oben-links" im Weltkoordinatensystem
        lit = v<0
        col = LM
        if lit: col = LL if (edge or t>0.5 or abs(v)<1.6) else LM
        else: col = LD
        img[(x,y)]=H(col)
    # Mittelrippe + Seitenadern
    for i in range(int(L)):
        u=i+0.5
        x=int(base[0]+ca*u); y=int(base[1]+sa*u)
        if (x,y) in SS: img[(x,y)]=H(VEIN)
    for k in (0.3,0.55):
        u=k*L
        for s in (-1,1):
            for j in range(1,3):
                vv=s*j*0.9; uu=u+j*0.8
                x=int(base[0]+ca*uu-sa*vv); y=int(base[1]+sa*uu+ca*vv)
                if (x,y) in SS and not (abs(vv)>0 and False): img[(x,y)]=H(VEIN)
def alocasia32(bg=True):
    img={}
    for y in range(32):
        for x in range(32): img[(x,y)]=H(BG2 if (bg and y>=26) else BG) if bg else (0,0,0,0)
    # Stiele
    def line(p,q,c):
        n=max(abs(q[0]-p[0]),abs(q[1]-p[1]),1)
        for i in range(n+1):
            t=i/n; img[(round(p[0]+(q[0]-p[0])*t),round(p[1]+(q[1]-p[1])*t))]=H(c)
    line((16,21),(16,14),'#2f6a4a'); line((15,21),(12,17),'#2f6a4a'); line((17,21),(20,16),'#2f6a4a')
    arrow(img,(16,14),-90,13,5.4)
    arrow(img,(12,17),-128,10,4.5)
    arrow(img,(20,16),-52,10,4.5)
    # Topf
    pot=set()
    for x in range(8,24):
        for y in (21,22): pot.add((x,y))
    for y in range(23,28):
        ins=1+(y-23)//2
        for x in range(8+ins,24-ins): pot.add((x,y))
    for (x,y) in pot:
        for d in ((1,0),(-1,0),(0,1),(0,-1)):
            q=(x+d[0],y+d[1])
            if q not in pot: img[q]=H(T[0])
    for (x,y) in pot:
        tone=2
        if (x-1,y) not in pot or (x,y-1) not in pot: tone=3
        elif x>=21 or y>=26: tone=1
        img[(x,y)]=H(T[tone])
    for x in range(9,23): img[(x,21)]=H('#3e2a22' if x%3 else '#563a2c')
    for x in range(9,23): img[(x,22)]=H(T[3] if x<13 else T[2])
    img[(9,22)]=H(T[4]); img[(10,22)]=H(T[4])
    for x in range(10,22): img[(x,24)]=H(T[1]) if False else img[(x,24)]
    for x in range(9,24): 
        if (x,28) in img and bg: img[(x,28)]=H('#cdbb97')
    im=Image.new('RGBA',(32,32))
    for (x,y),c in img.items(): im.putpixel((x,y),c)
    return im
