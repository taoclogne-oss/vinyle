/* =====================================================================
   LA TERRE DE NUIT (WebGL) — un seul triangle plein écran, toute la Terre est calculée dans le shader :
   images NASA (Blue Marble, City Lights, masque des océans), terminateur jour/nuit, lumières dorées,
   halo atmosphérique bleu côté éclairé, reflet du soleil sur l'océan, fondu vers la carte vectorielle au zoom.
   ===================================================================== */
export const EARTH_VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export const EARTH_FS = `precision highp float;
uniform vec2 uC;uniform float uS;uniform vec2 uRot;uniform vec3 uSun;uniform float uFade;uniform float uHave;uniform float uTexW;
uniform sampler2D uDay;uniform sampler2D uNight;uniform sampler2D uOcean;
const float PI=3.14159265;const float TAU=6.2831853;
/* hasard stable par cellule (ne dépend que de la cellule : les points restent ancrés au sol) */
float h12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 h22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
/* LUMIÈRES DE VILLES NETTES AU ZOOM : la texture ne donne que la densité ; chaque cellule de la grille (D cellules
   par pixel de texture) porte au plus un foyer lumineux, placé au hasard, d'autant plus probable et brillant que la
   zone est dense. Chaque foyer est un petit point net (rayon ~1 px écran) + un léger halo. */
float cityDots(vec2 uv,float lat,float D,float pxPerTexel){
  vec2 G=vec2(uTexW*D,uTexW*D*.5);vec2 g=uv*G;vec2 c0=floor(g);float pc=pxPerTexel/D;float cl=max(cos(lat),.05);float s=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 c=c0+vec2(float(i),float(j));
    float dens=texture2D(uNight,(c+.5)/G).r;
    if(h12(c+17.)>smoothstep(.03,.55,dens))continue;
    vec2 pt=c+.15+.7*h22(c);vec2 dd=(g-pt)*pc;dd.x*=cl;float d2=dot(dd,dd);
    s+=(.45+.75*dens)*(exp(-d2*.9)+.12*exp(-sqrt(d2)*.45));
  }
  return s;
}
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uS;float r=length(p);float aa=1.6/uS;
  vec3 L=normalize(uSun);vec2 s2=normalize(L.xy+vec2(1e-5));
  float facing=dot(p/max(r,1e-4),s2)*.5+.5;float lit=smoothstep(.18,.98,facing);
  vec3 atm=vec3(.30,.56,1.);
  float h=max(r-1.,0.);
  float g=exp(-h*46.)*(.10+1.05*lit)+exp(-h*10.)*.07*lit;
  if(r>1.+aa){ if(g<.003)discard; gl_FragColor=vec4(atm*g,min(g,1.)); return; }
  float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);
  float cl=cos(uRot.y),sl=sin(uRot.y);
  float X=n.z*cl-n.y*sl;float Zg=n.z*sl+n.y*cl;
  float lat=asin(clamp(Zg,-1.,1.));float lon=atan(n.x,X)+uRot.x;
  float u=lon/TAU+.5;float uA=fract(u);float v=.5-lat/PI;
#ifdef HAVE_GRAD
  float q=max(X*X+n.x*n.x,1e-5);
  vec2 gx=vec2((X*dFdx(n.x)-n.x*dFdx(X))/q/TAU,dFdx(v));
  vec2 gy=vec2((X*dFdy(n.x)-n.x*dFdy(X))/q/TAU,dFdy(v));
  vec2 uv=vec2(uA,v);
#define S0(t) texture2DGradEXT(t,uv,gx,gy)
#define SB(t) texture2DGradEXT(t,uv,gx*4.6,gy*4.6)
#else
#ifdef HAVE_DER
  float uB=fract(u+.5)-.5;vec2 uv=vec2(fwidth(uA)<fwidth(uB)-.001?uA:uB,v);
#else
  vec2 uv=vec2(uA,v);
#endif
#define S0(t) texture2D(t,uv)
#define SB(t) texture2D(t,uv,2.2)
#endif
  float ndl=dot(n,L);
  float day=smoothstep(-.06,.22,ndl);
  vec3 dc=uHave>.5?S0(uDay).rgb:vec3(.05,.07,.1);
  float oc=uHave>.5?S0(uOcean).r:1.;
  float li=uHave>.5?S0(uNight).r:0.;
  float bl=uHave>.5?SB(uNight).r:0.;
  dc=pow(dc,vec3(1.22))*vec3(.84,.88,.96);
  vec3 H=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,H),0.),140.)*oc*.26;
  vec3 dayc=dc*(.05+1.08*max(ndl,0.))+sp*vec3(1.,.88,.7);
  vec3 gold=vec3(1.,.69,.33);
  vec3 lights=gold*(pow(li,1.35)*1.55+bl*.85)+vec3(1.,.93,.8)*pow(li,3.)*.6;
  /* au zoom : la texture s'étirerait en taches floues → on passe en fondu aux foyers lumineux nets */
  float ppt=uS*TAU/uTexW;float wP=uHave>.5?smoothstep(1.4,3.4,ppt):0.;
  if(wP>0.){
    float dots=cityDots(vec2(uA,v),lat,1.,ppt)+cityDots(vec2(uA,v),lat,4.,ppt)*smoothstep(10.,18.,ppt);
    vec3 sharp=gold*dots*1.35+vec3(1.,.93,.8)*pow(min(dots,1.6),3.)*.18+gold*bl*.3;
    lights=mix(lights,sharp,wP);
  }
  vec3 moon=dc*vec3(.07,.09,.15)*(1.-oc*.65);
  vec3 col=mix(moon+lights,dayc,day);
  float tw=exp(-pow((ndl-.02)/.085,2.));col+=vec3(1.,.48,.2)*tw*.075*(1.-oc*.4);
  float rim=pow(1.-z,2.6);
  col+=atm*rim*(.05+.95*smoothstep(-.25,.55,ndl+.15))*.9;
  col*=.86+.14*z;
  vec3 flt=mix(vec3(.068,.075,.092),vec3(.022,.027,.036),oc)+lights*.95;
  col=mix(col,flt,uFade);
  float a=1.-smoothstep(1.-aa,1.+aa,r);
  vec3 edge=atm*g;
  gl_FragColor=vec4(col*a+edge*(1.-a),max(a,min(g,1.)));
}`;

/** position du soleil (fixe : terminateur toujours visible à gauche du globe) */
export const SUN: [number, number, number] = [-.9, .32, -.16];
