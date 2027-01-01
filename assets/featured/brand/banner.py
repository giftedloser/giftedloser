"""The header's frames: LOSER LABS over a black hole. Saves them for pack.py.
With frame numbers, saves just those as pictures: banner.py 0 20"""
import sys, pathlib
HERE=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(HERE)); S=str(HERE.parent); W_=HERE/'work'; W_.mkdir(exist_ok=True)
from kit import *
from PIL import ImageDraw; from scipy import ndimage as nd
FR=60; ONLY=[int(a) for a in sys.argv[1:]]
M,N,K=400,130,4; SS=2; H,W=N*SS,M*SS
RIN,ROUT=2.6,15.
def trace(scale,cx,cy,tilt,roll,dist=34,steps=800):
    yy,xx=np.mgrid[:H,:W]; X=(xx-W/2+.5)/scale-cx; Y=-(yy-H/2+.5)/scale-cy; a=np.radians(roll); X,Y=X*np.cos(a)+Y*np.sin(a),-X*np.sin(a)+Y*np.cos(a)
    i=np.radians(tilt); f=np.array([0,-np.sin(i),-np.cos(i)]); up=np.array([0,np.cos(i),-np.sin(i)]); rt=np.array([1,0,0.])
    p=(-f*dist)[None]+X.reshape(-1,1)*rt+Y.reshape(-1,1)*up; v=np.repeat(f[None],len(p),0); h2=(np.cross(p,v)**2).sum(1); live=np.ones(len(p),bool); hits=[]; n=np.zeros(len(p),int)
    for _ in range(steps):
        r=np.sqrt((p**2).sum(1)); dt=np.where(live,np.clip(r*.055,.03,.8),0); v=v-(1.5*h2/np.maximum(r,.5)**5*dt)[:,None]*p; q=p+v*dt[:,None]
        hit=np.flatnonzero(live&(p[:,1]*q[:,1]<0))
        if len(hit):
            k=(p[hit,1]/(p[hit,1]-q[hit,1]))[:,None]; c=p[hit]+(q[hit]-p[hit])*k; R=np.hypot(c[:,0],c[:,2]); ok=(R>RIN)&(R<ROUT)
            hits.append((hit[ok],R[ok],np.arctan2(c[ok,2],c[ok,0])))
        p=np.where(live[:,None],q,p); live&=(r>1.02)&(r<dist*1.6)
        if not live.any(): break
    return hits,np.sqrt((p**2).sum(1)).reshape(H,W)<1.2
HITS,SH=trace(29,0,.1,9,-12)
def disc(spin):
    t=np.zeros(H*W); c=np.zeros((H*W,3)); tr=np.ones(H*W)
    for idx,R,ph in HITS:
        u=(R-RIN)/(ROUT-RIN); turn=ph+2.3*np.log(R)-spin; band=.72+.28*np.sin(R*3.7+1.3*np.sin(2*turn))*np.sin(2*turn+R*.9)
        e=sm(0,.04,u)*(1-u)**.8*band*1.2*np.clip(1+.4*np.cos(ph),.4,2); o=np.clip(e*1.5,0,1)*tr[idx]; t[idx]+=e*tr[idx]; c[idx]+=ramp(np.round(u*22)/22,HUES)*o[:,None]; tr[idx]-=o*.8
    c=c/np.maximum(c.max(1),1e-6)[:,None]*255; w=cells(t.reshape(H,W,1),N,M)[...,0]; cc=cells((c*t[:,None]).reshape(H,W,3),N,M)/np.maximum(w,1e-6)[...,None]; return w,cc
# the logo's nine letters, each its own piece
A=np.asarray(Image.open(f'{S}/src/logo.png').split()[3]); lab,k=nd.label(A>120); sz=nd.sum(A>120,lab,range(1,k+1)); keep=[i+1 for i in np.argsort(-sz)[:9]]; keep.sort(key=lambda i:nd.center_of_mass(lab==i)[1]); print('letters',k,len(keep),[int(s) for s in sorted(sz)[-10:]])
lw=int(M*.42); lh=round(lw*A.shape[0]/A.shape[1]); big=[Image.fromarray(((lab==i)*255).astype(np.uint8)).resize((lw,lh),Image.BOX) for i in keep]
big=[np.asarray(b)>127 for b in big]; ox,oy=(M-lw)//2-3,(N-lh)//2-1
STAR=[stars(N,M,1,s) for s in range(0)]; rs=np.random.default_rng(21); sx,sy,sb,sp,sf=rs.integers(0,M,230),rs.integers(0,N,230),.2+.8*rs.random(230)**3,rs.random(230)*6.28,rs.integers(1,4,230)
yy,xx=np.mgrid[:N,:M]; DEP=7
side=ramp(np.clip((np.arange(M)-ox)/lw,0,1),[(0,GOLD),(.3,ORANGE),(.58,ROSE),(.82,PERI),(1,TEAL)])
mask=Image.new('L',(M*K*2,N*K*2)); ImageDraw.Draw(mask).rounded_rectangle((0,0,M*K*2-1,N*K*2-1),58,fill=255); mask=mask.resize((M*K,N*K),Image.LANCZOS)
line=Image.new('L',(M*K*2,N*K*2)); ImageDraw.Draw(line).rounded_rectangle((1,1,M*K*2-2,N*K*2-2),57,outline=255,width=3); line=np.asarray(line.resize((M*K,N*K),Image.LANCZOS))/255.
def frame(i):
    th=2*np.pi*i/FR; t,c=disc(np.pi*i/FR)
    s=np.zeros((N,M)); s[sy,sx]=sb*(.6+.4*np.sin(th*sf+sp)); far=t<.02; shd=cells(SH[...,None]*1.,N,M)[...,0]>.3
    t=np.where(far&~shd,s,t); c=np.where(far[...,None],np.ones_like(c)*CREAM,c)
    face=np.zeros((N,M),bool)
    for j,b in enumerate(big):
        dy=round(1.9*np.sin(th+j*.85)); face[oy+dy:oy+dy+lh,ox:ox+lw]|=b
    sid=np.zeros_like(face)
    for d in range(1,DEP+1): z=np.zeros_like(face); z[d:,d:]=face[:-d,:-d]; sid|=z
    halo=nd.binary_dilation(face|sid,iterations=2); near=nd.gaussian_filter((face|sid)*1.,9); t=t*(1-.25*np.clip(near*1.6,0,1)); t=np.where(halo,0,t)
    chk=((xx+yy)%2==0); t=np.where(sid,np.where(chk,1,.28),t); c=np.where(sid[...,None],np.repeat(side[None],N,0),c)
    t=np.where(face,1,t); c=np.where(face[...,None],np.ones_like(c)*CREAM,c)
    im=dots(t,c,K,gap=1,levels=3,halo=.0); f=np.repeat(np.repeat(face,K,0),K,1); im[f]=(im[f]*.0+np.array(CREAM)).astype(np.uint8)
    im=(im+(np.array([255,255,255])-im)*(line*.14)[...,None]).astype(np.uint8); return im
if ONLY:
    for i in ONLY: m=Image.fromarray(frame(i)).convert('RGBA'); m.putalpha(mask); m.save(f'{W_}/frame-{i}.png')
else:
    import pickle; fs=[frame(i) for i in range(FR)]; np.save(f'{W_}/frames.npy',np.stack(fs)); mask.save(f'{W_}/mask.png')
