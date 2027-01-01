"""The four link buttons, link-<name>.png."""
import sys, pathlib
HERE=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(HERE)); S=str(HERE.parent); W_=HERE/'work'; W_.mkdir(exist_ok=True)
from kit import *
from PIL import ImageDraw,ImageFont
FONT=S+'/src/fonts/Geist-SemiBold.ttf'; M,N,K=130,32,4; W,H=M*K,N*K
IC={'email':["###########","##.......##","#.#.....#.#","#..#...#..#","#...#.#...#","#....#....#","#.........#","###########"],
'x':["###.....##.","#.##...##..",".#.##.##...","..#.###....","...#.##....","..##.#.#...",".##.##..#..","##...##..#.","#.....####."],
'linkedin':["##.........","##.........","...........","##.##.###..","##.#######.","##.##...##.","##.##...##.","##.##...##.","##.##...##."]}
IC['site']=["....#####....","...#######...","..#########..",".............","#############",".............","..#########..","...#######...","....#####...."]
LN={'site':('LOSERLABS.DEV',GOLD,ORANGE),'email':('EMAIL',ORANGE,ROSE),'x':('MARSHJARV',ROSE,PERI),'linkedin':('LINKEDIN',PERI,TEAL)}
for k,(lab,a,b) in LN.items():
    yy,xx=np.mgrid[:N,:M]; seed=sum(map(ord,lab)); s=stars(N,M,34,seed)
    d=np.hypot((xx-M*.5),(yy+.5-N-150)); R=157.; t=np.where(d<R+1,np.clip(1-(R-d)/7,0,1)*.95,np.exp(-(d-R)/2.6)*.42); t*=1-.75*sm(.15,1,np.abs(xx/M-.5)*2)
    c=ramp(xx/M,[(0,a),(1,b)]); far=t<.03; t=np.where(far,s,t); c=np.where(far[...,None],np.ones_like(c)*CREAM,c); im=dots(t,c,K,halo=0)
    f=ImageFont.truetype(FONT,33); g=Image.new('L',(W,H)); dr=ImageDraw.Draw(g); gap=2.2; tw=sum(f.getlength(ch)+gap for ch in lab)-gap; iw=len(IC[k][0])*K; x0=int((W-(iw+26+tw))/2); ih=len(IC[k])*K; y0=(H-ih)//2-8; y0-=y0%2
    for r,row in enumerate(IC[k]):
        for q,ch in enumerate(row):
            if ch=='#': dr.rectangle((x0+q*K,y0+r*K,x0+q*K+K-1,y0+r*K+K-1),fill=255)
    x=x0+iw+26; cy=y0+ih/2
    for ch in lab: dr.text((x,cy+11.5),ch,font=f,fill=255,anchor='ls'); x+=f.getlength(ch)+gap
    A=np.asarray(g)/255.; sh=np.zeros_like(A)
    for z in range(1,6): w=np.zeros_like(A); w[z:,z:]=A[:-z,:-z]; sh=np.maximum(sh,w)
    Y,X=np.mgrid[:H,:W]; from scipy import ndimage as nd; ha=nd.grey_dilation(np.maximum(A,sh),size=(9,9))[...,None]; im=im*(1-ha)+INK*ha
    col=ramp(X/W,[(.05,a),(.95,b)]); ck=(((X//2)+(Y//2))%2==0)*.72+.28; im=im*(1-sh[...,None])+col*(ck*1.)[...,None]*sh[...,None]; im=im*(1-A[...,None])+np.array(CREAM)*A[...,None]
    def rr(ins,out=None):
        m=Image.new('L',(W*4,H*4)); ImageDraw.Draw(m).rounded_rectangle((ins,ins,W*4-1-ins,H*4-1-ins),112-ins,fill=None if out else 255,outline=255 if out else None,width=8); return m.resize((W,H),Image.LANCZOS)
    ln=np.asarray(rr(2,1))/255.; im=im+(255-im)*(ln*.17)[...,None]; o=Image.fromarray(im.clip(0,255).astype(np.uint8)).convert('RGBA'); o.putalpha(rr(0)); o.save(f'{S}/link-{k}.png',optimize=True)
