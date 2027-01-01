"""Packs banner.py's frames into banner.png, an animated PNG with one palette."""
import sys, pathlib
HERE=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(HERE)); S=str(HERE.parent); W_=HERE/'work'; W_.mkdir(exist_ok=True)
from kit import *
F=np.load(f'{W_}/frames.npy'); mask=np.asarray(Image.open(f'{W_}/mask.png')); n=len(F)
m=Image.fromarray(np.concatenate(F[::6])).quantize(236,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE); pal=m.getpalette()[:236*3]; P=Image.new('P',(1,1)); P.putpalette(pal+[0]*(768-len(pal)))
al=[0,32,64,96,128,160,192,224]; full=pal+[0]*((240-236)*3)+[24,24,28]*8+[0]*((256-248)*3); tr=bytes([255]*240+al+[255]*8)
fr=[]
for f in F:
    q=np.asarray(Image.fromarray(f).quantize(palette=P,dither=Image.Dither.NONE)).copy(); edge=mask<250; q[edge]=240+np.minimum(mask[edge]//32,7); i=Image.fromarray(q,'P') if False else Image.fromarray(q); i=i.convert('P') if i.mode!='P' else i; i.putpalette(full); i.info['transparency']=tr; fr.append(i)
fr[0].save(f'{S}/banner.png',save_all=True,append_images=fr[1:],duration=100,loop=0,transparency=tr,optimize=True,disposal=0,blend=0)
b=Image.open(f'{S}/banner.png'); import os; print(b.size,b.n_frames,b.mode,os.path.getsize(f'{S}/banner.png')//1024,'KB'); err=[]
for i in(0,17,41):
    b.seek(i); a=np.asarray(b.convert('RGBA')).astype(int); err.append(round(np.abs(a[30:-30,30:-30,:3]-F[i][30:-30,30:-30]).mean(),2)); print('corner alpha',a[0,0,3],'mid alpha',a[200,200,3])
print('error',err)
