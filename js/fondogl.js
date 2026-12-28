/* MiCentro · movimiento real de las fotos de cabecera, con la tarjeta gráfica (WebGL).
   No se pintan puntos encima: se mueven los píxeles de la propia foto (la lava cae, el agua ondula, las nubes corren)
   y lo que flota —copos, gotas de lava, arena, niebla— se calcula con volumen, luz, sombra y desenfoque por distancia. */
(function (G) {
  'use strict';
  const VS = 'attribute vec2 p;varying vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HEAD = `precision highp float;varying vec2 q;uniform sampler2D F;uniform float T;uniform vec2 R;uniform vec4 C;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n+17.3));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 ph(vec2 u){return texture2D(F,clamp(u,.002,.998)).rgb;}
/* la foto avanza en la dirección v: dos copias desfasadas que se relevan, así no se nota el salto */
vec3 fl(vec2 u,vec2 v,float per){float k=T/per+vn(u*7.)*.35,a=fract(k),b=fract(k+.5);return mix(ph(u-v*(a-.5)),ph(u-v*(b-.5)),abs(1.-2.*a));}
float box(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
`;
  const S = {
    /* dunas de grafito: pasan sombras de nube, el viento peina la arena y la suelta por la cresta */
    grafito: `float lt(vec2 u){return smoothstep(.22,.55,lum(ph(u)));}
vec3 sc(vec2 u,vec2 s){float m=lt(u),d=clamp((u.y-.2)*1.25,0.,1.);
vec2 w=vec2(vn(vec2(u.x*24.-T*1.4,u.y*60.))-.5,vn(vec2(u.x*22.-T*1.2,u.y*52.+9.))-.5)*.0024*m;vec3 c=ph(u+w);
float cl=smoothstep(.4,.72,fbm(vec2(u.x*1.9-T*.075,u.y*2.6+T*.012)));c*=mix(1.,mix(1.03,.58,cl),m);
c+=vec3(.055,.042,.026)*m*(1.-cl)*smoothstep(.35,.75,vn(vec2(u.x*2.4-T*.16,u.y*2.)));
float y=u.y*mix(46.,20.,d)+u.x*3.,n=fbm(vec2(u.x*mix(8.,3.6,d)-T*mix(.6,1.25,d),y+sin(u.x*6.-T*.6)*.45));
float v=smoothstep(.47,.8,n)*m,sh=smoothstep(.47,.8,fbm(vec2((u.x+.018)*mix(8.,3.6,d)-T*mix(.6,1.25,d),y-.6+sin(u.x*6.-T*.6)*.45)))*m;
float gn=vn(vec2(u.x*mix(480.,240.,d)-T*mix(30.,56.,d),u.y*620.));
c*=1.-sh*.22;c=mix(c,c*1.06+vec3(.075,.06,.04),v*(.35+.5*gn));
float a=lt(u-vec2(.006,.012))*.5+lt(u-vec2(.022,.03))*.32+lt(u-vec2(.045,.055))*.18;
float p=smoothstep(.4,.78,fbm(vec2(u.x*11.-T*1.05,(u.y-u.x*.12)*26.-T*.55)))*a*(1.-m);
c+=vec3(.95,.72,.4)*p*(.2+.34*gn);
c+=vec3(1.,.86,.58)*m*pow(gn,9.)*(1.-cl)*.1;return c;}`,
    /* ola: el agua sube por la pared y se riza; destellos en la cresta */
    blanco: `vec3 sc(vec2 u,vec2 s){float ln=.12+.55*pow(u.x,1.18),w=smoothstep(ln-.005,ln+.05,u.y),d=clamp((u.y-ln)*1.6,0.,1.);
vec2 r=vec2(vn(vec2(u.x*16.+T*.9,u.y*34.-T*1.3)),vn(vec2(u.x*20.-T*.7,u.y*28.+T*1.1)))-.5;
vec2 v=mix(vec2(-.05,-.034),vec2(-.075,.006),d);
vec3 sky=fl(u,vec2(.035,.004),17.),sea=fl(u+r*vec2(.007,.011)*(.35+d),v,3.4);
sea*=1.+(vn(vec2(u.x*9.-T*.55,u.y*22.+T*.8))-.5)*.34*(.3+d);
float g=smoothstep(.62,.95,fbm(vec2(u.x*46.+T*.8,u.y*150.-T*2.2)))*smoothstep(.26,.6,lum(sea))*smoothstep(.45,.7,vn(vec2(u.x*7.-T*.4,u.y*11.)));sea+=vec3(.75,.88,1.)*g*.75;
float cr=exp(-abs(u.y-ln-.012)*60.)*pow(fbm(vec2(u.x*30.+T*1.6,u.y*24.-T*2.)),2.6);
return mix(sky,sea,w)+vec3(.8,.9,1.)*cr*.85;}`,
    /* bosque: la niebla sube entre los árboles, en dos planos */
    moca: `vec3 sc(vec2 u,vec2 s){float a=lum(ph(u)),m=smoothstep(.2,.55,a);
vec3 c=mix(ph(u+vec2(vn(u*60.+T*.8)-.5,0.)*.0016),fl(u,vec2(.06,-.035),9.),m);
float n1=fbm(vec2(u.x*3.2-T*.07,u.y*5.+T*.045)),n2=fbm(vec2(u.x*5.5-T*.12,u.y*8.+T*.07)+n1*1.4);
float f=smoothstep(.45,.82,n1*.55+n2*.55)*box(u.y,.24,.78,.16);
vec3 lt=mix(vec3(.62,.6,.46),vec3(.98,.95,.8),smoothstep(.35,.75,n2+(n2-fbm(vec2(u.x*5.5-T*.12-.12,u.y*8.+T*.07-.16)+n1*1.4))*2.2));
c=mix(c,lt,f*.62);
float ry=pow(max(0.,vn(vec2((u.x-.55)/(u.y+.25)*7.+T*.05,2.))),3.)*(1.-smoothstep(.1,.75,u.y));return c+vec3(1.,.93,.7)*ry*.22;}`,
    esmeralda: `vec3 sc(vec2 u,vec2 s){float a=lum(ph(u)),tr=1.-smoothstep(.12,.42,a);
vec3 c=mix(fl(u,vec2(.05,-.012),12.),ph(u+vec2(vn(vec2(u.x*40.,u.y*12.)+T*.7)-.5,0.)*.002),tr);
float n1=fbm(vec2(u.x*2.6-T*.06,u.y*6.+T*.02)),n2=fbm(vec2(u.x*4.8-T*.13,u.y*9.-T*.03)+n1*1.7);
float e=n2-fbm(vec2(u.x*4.8-T*.13-.12,u.y*9.-T*.03-.2)+n1*1.7);
float f=smoothstep(.42,.8,n1*.5+n2*.62)*smoothstep(.12,.4,u.y)*(1.-smoothstep(.82,1.05,u.y));
c=mix(c,mix(vec3(.2,.44,.36),vec3(.78,.96,.88),clamp(.45+e*2.6,0.,1.)),f*mix(.42,.66,tr));
float ry=pow(vn(vec2((u.x+u.y*.55)*9.+T*.05,4.)),3.)*(1.-smoothstep(.2,.85,u.y));return c+vec3(.75,1.,.88)*ry*.16;}`,
    /* duna: el viento arrastra velos de arena a ras de suelo, el aire tiembla en el horizonte */
    arena: `vec3 sc(vec2 u,vec2 s){float gr=smoothstep(.5,.545,u.y),hz=exp(-abs(u.y-.52)*24.);
vec2 w=vec2(vn(vec2(u.x*30.,u.y*70.-T*2.6))-.5,vn(vec2(u.x*26.+5.,u.y*60.-T*2.2))-.5)*hz*.007;
vec3 c=mix(fl(u+w,vec2(.055,-.008),14.),ph(u+w),gr);float d=clamp((u.y-.5)*2.,0.,1.);
float y=pow(d+.02,.62)*26.,n=fbm(vec2(u.x*mix(9.,3.4,d)-T*mix(.55,1.5,d),y+sin(u.x*7.-T*.7)*.5));
float vl=smoothstep(.46,.8,n)*gr,gn=vn(vec2(u.x*mix(520.,230.,d)-T*mix(30.,62.,d),u.y*640.));
float sh=smoothstep(.46,.8,fbm(vec2((u.x+.02)*mix(9.,3.4,d)-T*mix(.55,1.5,d),y-.7+sin(u.x*7.-T*.7)*.5)))*gr;
c*=1.-sh*.26;c=mix(c,c*1.18+vec3(.2,.115,.045),vl*(.4+.5*gn));
c+=vec3(1.,.8,.5)*exp(-length((u-vec2(.35,.4))*vec2(1.,1.2))*5.)*(.09+.05*sin(T*.5));return c;}`,
    /* cumbre: las nubes corren detrás y la bruma se enrosca en la cima */
    burdeos: `vec3 sc(vec2 u,vec2 s){float e=u.x<.45?mix(.32,.6,(.45-u.x)/.27):mix(.32,.68,(u.x-.45)/.34);e=min(e,.67);
float mt=smoothstep(e-.035,e+.012,u.y);vec3 k=fl(u,vec2(.11,-.04),11.),r=ph(u);vec3 c=mix(k,r,mt);
vec2 p=(u-vec2(.47,.5));float n1=fbm(vec2(u.x*5.-T*.17,u.y*9.+T*.05)),n2=fbm(vec2(u.x*9.-T*.27,u.y*13.+T*.09)+n1*2.);
float l=n2-fbm(vec2(u.x*9.-T*.27-.2,u.y*13.+T*.09-.28)+n1*2.);
float f=smoothstep(.44,.78,n1*.42+n2*.66)*exp(-dot(p*vec2(1.7,3.8),p*vec2(1.7,3.8)));
c=mix(c,mix(vec3(.46,.24,.36),vec3(1.,.74,.72),clamp(.42+l*2.6,0.,1.)),f*.78);
float sp=smoothstep(.5,.85,fbm(vec2(u.x*14.-T*1.5,u.y*34.+T*.25+u.x*9.)))*mt*box(u.y,.62,.95,.07)*smoothstep(.25,.6,lum(r));return c+vec3(1.,.82,.84)*sp*.2;}`,
    /* nieve: seis planos de copos con volumen, desenfoque por distancia y ventisca en las crestas */
    invierno: `vec4 fk(vec2 s,float z,float sd){
float g=mix(22.,120.,z*z);vec2 v=vec2(-9.-26.*z,24.+72.*z);vec2 p=s-v*T;p.x+=sin(T*.5+sd+s.y*.012+floor(p.y/g)*2.)*(5.+13.*z);p/=g;vec2 i=floor(p),f=fract(p);vec2 r=h22(i+sd*7.);
if(h2(i+sd*3.1)<.36)return vec4(0.);float a=T*(.4+r.x)*(r.y>.5?1.:-1.)+r.x*6.28;
float q3=h2(i+sd*5.7),sz=mix(.028,.1,q3*q3)*mix(1.,.82,z);vec2 o=f-(.2+.6*r)-vec2(sin(T*(.7+r.x)+r.y*9.),0.)*.06;
vec2 dn=normalize(v);float pr=dot(o,dn);o-=dn*pr*mix(.06,.34,z);vec2 d=mat2(cos(a),-sin(a),sin(a),cos(a))*o;d.y/=.7+.3*abs(cos(T*(.5+r.y)+r.x*5.));
float l=length(d)/sz;vec2 nd=d/max(length(d),1e-4);float foc=abs(z-.52)*2.,bl=mix(.42,1.,smoothstep(.1,.95,foc));
float ir=1.+(vn(nd*1.9+r*31.)-.5)*.75*(1.-bl*.6),m=1.-smoothstep(max(0.,1.-bl),1.+bl*.55,l/ir);m*=mix(.66+.5*vn(d/sz*2.6+r*20.),1.,bl*.7);
float li=clamp(.64-dot(o/sz,vec2(.35,.62))*.42,0.,1.);
vec3 c=mix(vec3(.55,.69,.84),vec3(1.),li);float al=clamp(m,0.,1.)*mix(.92,.4,smoothstep(.55,1.,z))*mix(.5,1.,smoothstep(0.,.3,z));return vec4(c*al,al);}
vec3 sc(vec2 u,vec2 s){vec3 b=ph(u);float a=lum(b),rk=smoothstep(.18,.26,u.y);
float n1=fbm(vec2(u.x*3.-T*.1,u.y*5.+T*.03)),n2=fbm(vec2(u.x*7.-T*.34,u.y*9.+T*.1)+n1*1.8);
float l=n2-fbm(vec2(u.x*7.-T*.34-.16,u.y*9.+T*.1-.24)+n1*1.8);
float rg=u.x<.55?.45:mix(.45,.19,clamp((u.x-.55)/.3,0.,1.));float f=smoothstep(.46,.82,n1*.4+n2*.66)*(exp(-abs(u.y-rg)*6.5)*.85+.24);
vec3 c=mix(b,mix(vec3(.2,.32,.42),vec3(.93,.98,1.),clamp(.45+l*2.4,0.,1.)),f*.72);
for(int k=0;k<6;k++){float z=(float(k)+.35)/6.;if(k>2){vec4 w=fk(s-vec2(5.,9.)*z,z,float(k));c*=1.-w.a*.2;}vec4 w=fk(s,z,float(k));c=c*(1.-w.a)+w.rgb;}
return c;}`,
    /* volcán: la cortina cae, la colada corre, sube humo y saltan gotas de roca fundida */
    volcan: `vec3 ht(float k){return k>.66?mix(vec3(1.,.62,.12),vec3(1.,.95,.7),(k-.66)*2.94):k>.3?mix(vec3(.86,.17,.02),vec3(1.,.62,.12),(k-.3)*2.78):mix(vec3(.05,.01,.01),vec3(.86,.17,.02),k*3.33);}
vec3 sc(vec2 u,vec2 s){float x0=mix(.655,.565,smoothstep(.2,.75,u.y)),x1=mix(.83,.885,smoothstep(.2,.75,u.y));
float cu=box(u.x,x0,x1,.03)*box(u.y,.17,.765,.04),pl=box(u.x,.66,.8,.05)*(1.-smoothstep(.18,.26,u.y));
float rl=.79+(.6-u.x)*.17,rv=smoothstep(rl-.012,rl+.02,u.y)*(1.-smoothstep(.6,.66,u.x))*(1.-smoothstep(.985,1.,u.y+.0));
float md=(u.x-.73)/.16,fa=clamp((u.y-.18)/.55,0.,1.);
vec3 b=ph(u),c=b;
vec3 fc=fl(u+vec2((vn(vec2(u.x*40.,u.y*14.-T*4.))-.5)*.006,0.),vec2(md*.018,.075+.11*fa),1.05);
float st=fbm(vec2(u.x*58.+md*fa*4.,u.y*9.-T*(2.6+fa*2.))),sf=vn(vec2(u.x*170.,u.y*30.-T*13.)),cl=fbm(vec2(u.x*22.,u.y*7.-T*2.3)+st);
float hh=lum(fc)*(.62+.85*st)+.34*pow(sf,3.)*(1.-fa*.4)-.2*smoothstep(.55,.8,1.-cl);
vec3 lv=mix(fc*(.55+.95*cl),ht(clamp(hh,0.,1.)),.55);c=mix(c,lv,cu);
c=mix(c,fl(u,vec2(0.,-.07),1.5)*(.8+.5*vn(vec2(u.x*30.,u.y*16.+T*4.))),pl);
vec2 dr=normalize(vec2(-.93,.24));float al=dot(u,dr),ac=dot(u,vec2(.24,.93));
vec3 r1=fl(u+(vn(vec2(al*24.-T*.9,ac*60.))-.5)*.004,dr*.085,3.);
float cr=fbm(vec2(al*20.-T*.75,ac*74.)),rh=lum(r1)*(.7+.8*cr)+.22*pow(cr,3.);
c=mix(c,mix(r1*(.6+.9*cr),ht(clamp(rh*1.15,0.,1.)),.45)*(1.-.45*smoothstep(.56,.72,1.-cr)),rv);
float n1=fbm(vec2(u.x*4.+T*.05,u.y*4.+T*.17)),n2=fbm(vec2(u.x*7.+T*.08,u.y*6.+T*.3)+n1*2.),e=n2-fbm(vec2(u.x*7.+T*.08-.25,u.y*6.+T*.3)+n1*2.);
float sm=smoothstep(.36,.8,n1*.4+n2*.68)*(1.-smoothstep(.35,.78,u.y))*exp(-pow((u.x-.5)*2.5,2.))*(1.-cu*.9);
float gl=exp(-length((u-vec2(.72,.42))*vec2(1.5,1.))*3.2),fk=.86+.14*vn(vec2(T*3.1,1.))+.07*vn(vec2(T*9.,4.));
c=mix(c,vec3(.36,.1,.035)*(.35+1.5*gl+clamp(e*3.,-.3,.9)),sm*.72);
c+=vec3(1.,.3,.05)*gl*.17*fk;c*=mix(1.,fk*1.08,max(cu,gl*.6));
for(int k=0;k<30;k++){float i=float(k),lf=1.7+h1(i+.3)*1.6,t0=T/lf+h1(i),n=floor(t0),t=fract(t0)*lf,a=h1(i*3.7+n),b2=h1(i*5.1+n*1.7),sz=mix(.9,3.6,pow(h1(i*1.9+n),3.));
vec2 v=vec2((a-.5)*mix(70.,190.,h1(i*7.7+n)),-(30.+130.*b2)),o=vec2((.735+(a-.5)*.1-C.x)/C.z,(.2+.12*b2-C.y)/C.w)*R;float gv=125.;
vec2 p=o+v*t+vec2(0.,.5*gv*t*t),w=v+vec2(0.,gv*t),dn=normalize(w);vec2 d=s-p;float bb=dot(d,d);if(bb<2600.){float ln=min(length(w)*.045,9.)+sz*.4,pr=clamp(dot(d,dn),-ln,ln*.35);
vec2 od=d-dn*pr;float ds=length(od),rr=sz*mix(1.,.35,clamp(-pr/ln,0.,1.)),cool=t/lf,k2=clamp(1.08-cool*1.02,0.,1.);
float m=1.-smoothstep(rr-.8,rr+.7,ds);float vo=clamp(1.-ds/max(rr,.1)*.55-od.y/max(rr,.1)*.2,0.,1.),cs=vn(d*.9+i*9.);
vec3 hc=ht(clamp(k2*(.55+.6*vo)-.3*cool*cs,0.,1.));float fd=smoothstep(0.,.08,t)*(1.-smoothstep(.82,1.,cool));
c=mix(c,max(hc,c*mix(.35,1.,cu)),m*fd);c+=vec3(1.,.36,.06)*exp(-ds/(sz*2.1+1.))*.42*k2*fd;}}
return c;}`,
    /* mar al atardecer: olas en perspectiva, camino de sol que centellea, nubes que pasan */
    atardecer: `vec3 sc(vec2 u,vec2 s){float w=smoothstep(.695,.704,u.y),d=clamp((u.y-.7)/.3,0.,1.),y=1./(d+.09);
float a=fbm(vec2(u.x*(8.+14.*(1.-d))+T*.3,y*4.6+T*1.1)),b=fbm(vec2(u.x*(20.+30.*(1.-d))-T*.45,y*11.+T*1.7)),h=a*.65+b*.35;
vec3 k=fl(u,vec2(.055,-.006),15.);vec3 e=ph(vec2(u.x+(b-.5)*.012*(.25+d),max(.703,u.y+(h-.5)*.017*(.25+d))));
e*=.62+.8*h;float sx=abs(u.x-.897),pa=exp(-sx*sx/(.0009+.0052*d*d+.0006));
float gl=smoothstep(.42,.66,fbm(vec2(u.x*(70.-34.*d)+T*.6,y*15.+T*3.))*.65+h*.35);
e+=vec3(1.,.72,.34)*pa*gl*1.15;e+=vec3(1.,.58,.36)*smoothstep(.52,.78,h)*.13*(.3+d);
vec3 c=mix(k,e,w);float su=length((u-vec2(.897,.617))*vec2(1.,1.15));c+=vec3(1.,.55,.2)*(exp(-su*9.)*.26+exp(-su*3.2)*.09)*(.9+.1*sin(T*.7));return c;}`,
    /* noche: las estrellas titilan de verdad, la Vía Láctea respira, bruma en el valle y una fugaz */
    noche: `vec3 sc(vec2 u,vec2 s){vec3 b=ph(u);float e=.0022;vec3 m=(ph(u+vec2(e,0.))+ph(u-vec2(e,0.))+ph(u+vec2(0.,e))+ph(u-vec2(0.,e)))*.25;
float sk=1.-smoothstep(.5,.58,u.y),st=max(0.,lum(b)-lum(m)),tw=vn(floor(u*95.)*3.7+T*1.7);
vec3 c=b+(b-m)*sk*(tw*1.7-.85);c+=vec3(.75,.85,1.)*smoothstep(.16,.38,st)*sk*pow(tw,3.)*.8;
float mw=smoothstep(.16,.42,lum(m))*sk;c+=m*mw*(fbm(vec2(u.x*6.-T*.05,u.y*7.+T*.03))-.42)*.95;
float n1=fbm(vec2(u.x*3.-T*.05,u.y*8.)),n2=fbm(vec2(u.x*6.-T*.1,u.y*13.+T*.02)+n1*1.6),f=smoothstep(.45,.82,n1*.45+n2*.62)*box(u.y,.55,.86,.07);
c=mix(c,mix(vec3(.1,.13,.24),vec3(.5,.56,.78),smoothstep(.4,.75,n2)),f*.42);
float cy=11.,n=floor(T/cy),t=fract(T/cy)*cy/1.1;if(t<1.){vec2 o=R*vec2(.55+.4*h1(n),.06+.14*h1(n+5.)),dn=normalize(vec2(-1.,.4+.25*h1(n+2.))),d=s-(o+dn*t*190.);
float pr=clamp(dot(d,dn),-74.,0.),ds=length(d-dn*pr),ta=1.+pr/74.;float br=sin(3.14159*t);
c+=(vec3(.85,.93,1.)*exp(-ds*ds/(.25+1.1*ta*ta))*ta*ta+vec3(.4,.6,1.)*exp(-length(d)*.2)*.45)*br;}
return c;}`,
  };
  const TAIL = `
void main(){vec2 s=vec2(q.x,1.-q.y)*R;float z=1.035+.03*sin(T*.075);vec2 u=C.xy+(((s/R)-.5)/z+.5+vec2(sin(T*.06),cos(T*.047))*.012)*C.zw;
vec3 c=sc(u,s);c+=(h2(gl_FragCoord.xy+fract(T)*61.)-.5)*.014;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;

  let cv = null, gl = null, buf = null, key = '', cur = null, img = null, dead = false, D = 2;
  const progs = {}, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  function start() {
    if (dead) return false; if (gl) return !gl.isContextLost();
    if (!cv) { cv = document.createElement('canvas'); cv.style.opacity = 0;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); wipe(); }); cv.addEventListener('webglcontextrestored', () => { gl = null; const k = key, i = img; key = ''; if (k) load(k, i); }); }
    gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) { dead = true; return false; }
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); return true;
  }
  function wipe() { for (const k in progs) delete progs[k]; cur = null; cv.style.opacity = 0; }
  /* prepara la paleta k con su foto ya cargada; devuelve false si aquí no se puede y queda la versión sencilla */
  function load(k, im) {
    if (!S[k] || !im || !start()) return false; if (key === k && cur) return true;
    try {
      if (!progs[k]) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + S[k] + TAIL)); gl.linkProgram(p);
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
        progs[k] = { p, t, a: im.naturalWidth / im.naturalHeight, u: n => gl.getUniformLocation(p, n) }; }
    } catch (e) { dead = true; G.console && console.warn('Fondo sencillo:', e.message); return false; }
    key = k; img = im; cur = progs[k]; if (!cur.ok) cv.style.opacity = 0; return true;
  }
  /* la escena se prepara en segundo plano; mientras, se ve la foto quieta. 1 lista, 0 aún no, -1 aquí no se puede */
  function ready(o) {
    if (o.ok) return 1; const x = gl.getExtension('KHR_parallel_shader_compile'); if (x && !gl.getProgramParameter(o.p, x.COMPLETION_STATUS_KHR)) return 0;
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { if (gl.isContextLost()) return 0; dead = true; G.console && console.warn('Fondo sencillo:', gl.getAttachedShaders(o.p).map(a => gl.getShaderInfoLog(a)).join(' ') || gl.getProgramInfoLog(o.p)); return -1; }
    for (const n of ['T', 'R', 'C']) o[n] = o.u(n); o.at = gl.getAttribLocation(o.p, 'p'); o.ok = 1; return 1;
  }
  /* mismo encuadre que background: 50% 62% / cover */
  function cover(w, h, a) { const b = w / h; return b > a ? [0, (1 - a / b) * .62, 1, a / b] : [(1 - b / a) / 2, 0, b / a, 1]; }
  function draw(t) {
    if (dead || !cur || !gl) return false; if (gl.isContextLost()) return true; const st = ready(cur); if (st < 1) { cv.style.opacity = 0; return st === 0; } const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return true;
    const d = Math.min(D, G.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H); gl.useProgram(cur.p); gl.bindTexture(gl.TEXTURE_2D, cur.t); gl.enableVertexAttribArray(cur.at); gl.vertexAttribPointer(cur.at, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(cur.T, t % 3600); gl.uniform2f(cur.R, w, h); gl.uniform4f(cur.C, ...cover(w, h, cur.a)); gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.opacity = 1; return true;
  }
  /* si el móvil va justo, se baja la nitidez del fondo antes que la fluidez; si ni así, false y queda la versión sencilla */
  let tries = 0; const ease = () => { if (D > 1) { D = Math.max(1, D - .5); return true; } return ++tries < 3; };
  G.FondoGL = { load, draw, cover, ease, el: () => cv, scenes: Object.keys(S), quality: () => D };
})(typeof window !== 'undefined' ? window : globalThis);
