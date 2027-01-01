"""Shared: the print (Bayer dither, square dots with a gap) and the black hole."""
import numpy as np
from PIL import Image
CREAM=(242,242,236); GOLD=(255,214,92); ORANGE=(240,126,60); ROSE=(255,92,112); PERI=(150,164,255); TEAL=(150,206,194)
INK=np.array([5,5,8.])
B=np.array([[0]]);
for _ in range(3): B=np.block([[4*B,4*B+2],[4*B+3,4*B+1]])
BAYER=(B+.5)/64
def sm(a,b,x): t=np.clip((x-a)/(b-a+1e-9),0,1); return t*t*(3-2*t)
def ramp(t,stops):
    """colour at t from [(pos,rgb)...]"""
    p=[s[0] for s in stops]; return np.stack([np.interp(t,p,[s[1][k] for s in stops]) for k in range(3)],-1)
def cells(img,n,m):  # average down to n x m cells
    h,w=img.shape[:2]; return img.reshape(n,h//n,m,w//m,-1).mean((1,3))
def dots(tone,rgb,cell,gap=1,levels=3,halo=0.10,off=(0,0)):
    """tone 0..1 and colour per cell -> printed picture"""
    n,m=tone.shape; b=np.tile(BAYER,(n//8+2,m//8+2))[off[0]:off[0]+n,off[1]:off[1]+m]
    t=np.clip(tone,0,1)*levels; q=np.floor(t)+((t-np.floor(t))>b); q=np.clip(q/levels,0,1)
    lit=INK+(rgb-INK)*(q**.85)[...,None]; base=INK+(rgb-INK)*(np.clip(tone,0,1)*halo)[...,None]
    out=np.repeat(np.repeat(base,cell,0),cell,1); k=np.repeat(np.repeat(lit,cell,0),cell,1); on=np.repeat(np.repeat(q>0,cell,0),cell,1)
    yy,xx=np.mgrid[:n*cell,:m*cell]; face=(yy%cell<cell-gap)&(xx%cell<cell-gap)
    out=np.where((on&face)[...,None],k,out); return np.clip(out,0,255).astype(np.uint8)
def stars(n,m,count,seed,lo=.25,hi=1):
    r=np.random.default_rng(seed); t=np.zeros((n,m)); y=r.integers(0,n,count); x=r.integers(0,m,count); t[y,x]=lo+(hi-lo)*r.random(count)**3; return t
HUES=[(0,(255,250,232)),(.14,GOLD),(.34,ORANGE),(.55,ROSE),(.78,PERI),(1,TEAL)]
def hole(h,w,scale,cx=0,cy=0,tilt=9,roll=-16,spin=0.,rin=2.6,rout=9.5,dist=26,steps=620):
    """Rays bent round a black hole of radius 1, seen from `dist`; returns tone, colour."""
    yy,xx=np.mgrid[:h,:w]; X=(xx-w/2+.5)/scale-cx; Y=-(yy-h/2+.5)/scale-cy
    a=np.radians(roll); X,Y=X*np.cos(a)+Y*np.sin(a),-X*np.sin(a)+Y*np.cos(a)
    i=np.radians(tilt); f=np.array([0,-np.sin(i),-np.cos(i)]); up=np.array([0,np.cos(i),-np.sin(i)]); rt=np.array([1,0,0.])
    p=(-f*dist)[None]+X.reshape(-1,1)*rt+Y.reshape(-1,1)*up; v=np.repeat(f[None],p.shape[0],0)
    h2=(np.cross(p,v)**2).sum(1); tone=np.zeros(len(p)); col=np.zeros((len(p),3)); trans=np.ones(len(p)); live=np.ones(len(p),bool)
    for _ in range(steps):
        r=np.sqrt((p**2).sum(1)); dt=np.where(live,np.clip(r*.055,.03,.6),0)
        v=v-(1.5*h2/np.maximum(r,.5)**5*dt)[:,None]*p; q=p+v*dt[:,None]
        hit=live&(p[:,1]*q[:,1]<0)
        if hit.any():
            k=(p[hit,1]/(p[hit,1]-q[hit,1]))[:,None]; c=p[hit]+(q[hit]-p[hit])*k; R=np.hypot(c[:,0],c[:,2]); ph=np.arctan2(c[:,2],c[:,0])
            u=(R-rin)/(rout-rin); ok=(u>0)&(u<1)
            turn=ph+2.3*np.log(np.maximum(R,1))-spin
            band=.74+.26*np.sin(R*5.1+1.3*np.sin(2*turn))*np.sin(2*turn+R*1.1)
            e=np.where(ok,sm(0,.05,u)*(1-u)**.75*band*1.25,0)
            e*=np.clip(1+.42*(-np.sin(ph+np.pi/2)),.35,2)   # the side turning towards you is brighter
            o=np.clip(e*1.5,0,1)*trans[hit]; tone[hit]+=e*trans[hit]; col[hit]+=ramp(np.clip(u,0,1),HUES)*o[:,None]; trans[hit]-=o*.8
        p=np.where(live[:,None],q,p); live&=(r>1.02)&(r<dist*1.6)
        if not live.any(): break
    shadow=(np.sqrt((p**2).sum(1))<1.2)
    wt=np.maximum(col.max(1),1e-6); col=col/wt[:,None]*255
    return np.clip(tone,0,1.4).reshape(h,w),col.reshape(h,w,3),shadow.reshape(h,w)
