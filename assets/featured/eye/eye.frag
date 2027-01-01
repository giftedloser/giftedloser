#version 300 es
precision highp float;out vec4 o;
uniform vec2 R,C,G,L;uniform float E,I,P,T,A,D,asp,wide;uniform vec3 lid,ink;uniform int w;uniform sampler2D pic,logo;uniform float hasPic;
#define TAU 6.2831853
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
vec2 h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0,1);
 return mix(mix(mix(h1(i),h1(i+e.yxx),f.x),mix(h1(i+e.xyx),h1(i+e.yyx),f.x),f.y),mix(mix(h1(i+e.xxy),h1(i+e.yxy),f.x),mix(h1(i+e.xyy),h1(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+7.)*.27+n3(p*4.1+3.)*.15+n3(p*8.3+1.)*.08;}
float rg(float v){return 1.-abs(v*2.-1.);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float glow;vec3 emit;
// every world gives its colour and, in w, how high it stands
vec4 eye(vec2 p,float r,vec2 d,float t){float q=fb(vec3(d*2.2,t*1.1+4.));d*=rt((q-.48)*.42);
 float f=rg(n3(vec3(d*15.,t*.75))),g=rg(n3(vec3(d*38.,t*1.2+3.))),k=rg(n3(vec3(d*96.,t*1.7+1.))),j=n3(vec3(d*210.,t*3.));
 float cr=ss(.52,.86,n3(vec3(d*4.6,t*2.4+9.)))*ss(.20,.40,t)*ss(.95,.65,t),co=.26+.11*(n3(vec3(d*4.,2.))-.5)+.02*f,col=exp(-pow((t-co)/.050,2.));
 float cf=exp(-pow((fract(t*6.+(q-.5)*2.)-.5)/.13,2.))*ss(.55,.9,t)*.22;
 float h=pow(f,2.)*.42+pow(g,2.2)*.34+pow(k,2.)*.24+j*.06+col*.30-cr*.55-cf*.5;float v=clamp(h*1.15,0.,1.1);
 vec3 am=mix(vec3(.30,.07,.0),vec3(1.,.60,.12),pow(v,.9)),te=mix(vec3(.0,.045,.10),vec3(.10,.70,.74),pow(v,1.25)),pale=vec3(.82,1.,.94);
 vec3 c=mix(am,te,ss(.10,.44,t+(q-.5)*.5+(f-.5)*.10));c=mix(c,pale,pow(v,4.)*.60);c=mix(c,vec3(.0,.02,.04),cr*.75);
 float ru=ss(.50,.82,fb(vec3(d*3.3,t*.9+20.))+.14*(g-.5))*ss(.34,.55,t);c=mix(c,mix(vec3(.22,.06,.0),vec3(.95,.48,.10),v),ru*.75);
 return vec4(c*ss(1.03,.80,t)*ss(-.03,.09,t),h*.75);}
vec4 world(vec2 p){float r=length(p);vec2 d=p/max(r,1e-4);emit=vec3(0);return eye(p,r,d,(r-P)/(1.-P));}
void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
 // the lids: two flat shapes that meet along a curve
 float x=(f.x-C.x)/wide,x2=clamp(x*x,0.,1.2);float seam=E*.30*(1.-x2),up=mix(seam,-E*(1.-pow(min(abs(x),1.),2.25))*(1.-.10*x),A),dn=mix(seam,E*.86*(1.-x2),A);
 float y=f.y-C.y;up=mix(up,-R.y*1.5,D);dn=mix(dn,R.y*1.5,D);float a1=y-up,a2=dn-y,open=clamp(min(a1,a2)+.5,0.,1.);
 vec3 col=lid;float see=1.;
 if(open>0.){
  vec2 p=(f-C-G*I)/I;p.y=-p.y;vec2 gz=vec2(G.x,-G.y);p+=gz*dot(p,gz)*.16;float r=length(p);
  vec3 bg=w==0||w==10?vec3(.010,.011,.014):(w==8?vec3(.055,.006,.006):w==6?vec3(.012,.012,.10):ink*.30);
  float pr=P;vec2 pp=p;if(w==8){pp.x*=mix(2.35,1.,D);pp.y*=mix(.74,1.,D);}float prr=length(pp);
  vec3 ir=bg;
  if(r<1.05&&prr>pr*.9){vec4 a=world(p);vec3 em=emit;vec2 q=p-(p*.10+gz*.07)*(a.w-.4)*.28;a=world(q);em=emit;float e=.0045;float hx=world(q+vec2(e,0)).w,hy=world(q+vec2(0,e)).w;
   vec3 n=normalize(vec3((a.w-hx)/e*.085,(a.w-hy)/e*.085,1.)+vec3(-p*.28,0.));vec2 lp=vec2(L.x,-L.y);vec3 l=normalize(vec3(lp-p*.55,.80));
   float df=max(dot(n,l),0.),sp=pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),22.);
   float ca=ss(-.1,1.25,dot(p,-normalize(lp+.001)))*ss(.2,.9,r);                         // light gathers on the far side, as in a real eye
   vec3 lit=(a.rgb-em)*(.16+1.25*df+ca*1.15)+(a.rgb)*sp*.55+em*1.15;if(w==6)lit=a.rgb*(.86+.25*df);
   lit*=mix(1.,.34,ss(.84,1.01,r)*(w==9||w==6?.3:1.));ir=mix(ir,lit,ss(1.018,.985,r));}
  // the pupil, and what you find in it
  float pa=ss(pr*1.02,pr*.985,prr);vec3 pc=w==0||w==10?vec3(0):mix(vec3(.004),ink*.03,.5);
  ir=mix(ir,pc,pa);see=1.-pa*ss(.0,.22,D)*open;
  if(w!=6)ir*=1.-.5*ss(pr*1.45,pr*1.0,prr)*(1.-pa)*(w==4||w==8||w==3?0.:1.);
  // the wet front of the eye: a soft rim, and the light of a window
vec2 cl=p-vec2(L.x*.66-.02,-L.y*.60+.07);cl*=1.+dot(p,p)*.30;cl.x+=cl.y*cl.y*.55*sign(p.x);cl.y+=cl.x*cl.x*.5;vec2 bx=abs(cl)-vec2(.058,.118);float sd=length(max(bx,0.))+min(max(bx.x,bx.y),0.)-.016;float mk=ss(.012,-.010,sd)*(.58+.42*ss(-.13,.12,cl.y-cl.x*.5));
  vec2 c2=p-vec2(-L.x*.52,L.y*.58);mk+=.16*ss(.055,.0,length(c2*vec2(1.,1.5)));
  float k=1.-ss(.0,.4,D);ir=mix(ir,vec3(1.),clamp(mk,0.,1.)*.90*k);ir+=vec3(.55,.7,.9)*pow(ss(.55,1.,r),3.)*ss(1.02,.97,r)*ss(-.3,1.,dot(p,normalize(vec2(L.x,-L.y)+.001)))*.10*k;
  ir*=mix(.10,1.,ss(0.,E*.34,a1+E*.03))*mix(.55,1.,ss(0.,E*.12,a2));                     // the upper lid's shadow
  ir=mix(ir,ir,1.);ir=ir*(1.+ir*.16)/(1.+ir*.34);ir=pow(max(ir,0.),vec3(1./1.42));float gy=dot(ir,vec3(.3,.59,.11));ir=mix(ir,max(mix(vec3(gy),ir,1.16),0.),k);
  ir+=(h1(vec3(f,fract(T)*60.))-.5)*.022*k;col=mix(col,ir,open);}
 o=vec4(col*see,see);}
