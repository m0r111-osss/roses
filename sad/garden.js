/* garden.js: об'ємний сад на WebGL2.
 * Усе, що росте, це тисячі маленьких зображень (atlas.js, зроблені з rose.js), розставлених у справжньому
 * 3D-просторі й відсортованих за глибиною. Різкість падає вдалині та зовсім близько, як в об'єктиві.
 * Небо, місяць, хмари, земля й кам'яна стежка рахуються в шейдері.
 * Готовий кадр складається із символів: для кожної клітинки шукаємо знак, найближчий за формою до картинки,
 * а на початку сад проростає з власного коду. */
(function () {
'use strict';
const $ = i => document.getElementById(i), cv = $('c');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('hint').textContent = 'Цей браузер не підтримує WebGL2, тому сад не намалювати.'; return; }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };

/* ---------- атлас ---------- */
const HEAD = c => c * 8, SPRIG = 40, GRASS = 48, FX = { glow: 56, shaft: 57, shadow: 58, petal: 59, wing: 60, lantern: 61, bar: 62, mist: 63 }, LAYERS = 64;
const LANTERN = [0, 2.38, -5], PATH = 'float px(float z){return .55*sin((z+5.)*.42)*smoothstep(-5.,-2.,z)+.9*sin((z+5.)*.3)*smoothstep(-5.,-9.,z);}';
const pathX = z => .55 * Math.sin((z + 5) * .42) * smooth(-5, -2, z) + .9 * Math.sin((z + 5) * .3) * smooth(-5, -9, z);

/* ---------- шейдери ---------- */
const AIR = `
uniform vec3 uZen,uHor,uFog,uGlow,uOrb;uniform float uDay;
vec3 haze(vec3 d){float o=max(dot(d,uOrb),0.);return uFog+uGlow*(pow(o,5.)*.3+pow(o,28.)*.45);}
vec3 grade(vec3 c){c=max(c,0.);c=(c*(2.45*c+.05))/(c*(2.2*c+.64)+.12);return pow(c,vec3(.92));}`;
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const VS_BACK = `#version 300 es
out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,0,1);}`;
const FS_BACK = `#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform vec3 uEye,uX,uY,uZ,uMoon,uSun;uniform vec2 uTan;uniform float uTime,uOrbR,uStars;${AIR}${NOISE}${PATH}
// каміння: висота й шов між плитами
vec3 slab(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=g+.18+.64*h2(i+g)-f;float d=max(abs(c.x)*.92,abs(c.y))*.55+length(c)*.45;if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return vec3(smoothstep(.03,.16,b-a),h1(id+3.),b-a);}
float height(vec2 p){vec3 s=slab(p*2.1);return s.x*(.055+.02*s.y)+.02*fbm(p*3.7)*s.x;}
void main(){
  vec3 d=normalize(uX*q.x*uTan.x+uY*q.y*uTan.y-uZ);vec3 c;
  float t=d.y<-.001?-uEye.y/d.y:1e4;
  if(t<60.){
    vec2 p=uEye.xz+d.xz*t;float far=smoothstep(4.,15.,t);
    float w=.62+.13*ns(vec2(p.y*1.7,3.))+.1*ns(p*5.),e=abs(p.x-px(p.y)),on=1.-smoothstep(w-.07,w+.03,e);
    float n=fbm(p*2.3),fine=ns(p*38.)*(1.-far);
    vec3 grassN=mix(vec3(.018,.040,.036),vec3(.040,.082,.062),n)*(.7+.6*fine),grassD=mix(vec3(.08,.13,.035),vec3(.20,.27,.08),n)*(.7+.6*fine);
    c=mix(grassN,grassD,uDay);
    if(on>.001){
      vec3 s=slab(p*2.1);float hh=height(p),E=.012;vec3 nn=normalize(vec3(hh-height(p+vec2(E,0)),E*mix(1.4,5.,far),hh-height(p+vec2(0,E))));
      float dif=max(dot(nn,normalize(uOrb+vec3(0,.35,0))),0.),sp=pow(max(dot(reflect(d,nn),normalize(uOrb+vec3(0,.12,0))),0.),18.);
      vec3 stN=vec3(.075,.085,.125)*(.55+.7*s.y)*(.25+1.1*dif)+vec3(.42,.5,.72)*sp*.26,stD=vec3(.50,.43,.33)*(.6+.55*s.y)*(.35+.9*dif)+vec3(1.,.85,.6)*sp*.25;
      vec3 st=mix(stN,stD,uDay)*(.6+.55*n)*(.86+.28*ns(p*31.)*(1.-far));
      vec3 moss=c*.8;c=mix(c,mix(moss,st,s.x),on);
    }
    c*=1.-.55*exp(-abs(e-w)*5.)*step(w,e)*.6;
    // світло ліхтаря на землі
    float L=length(vec3(p.x-${LANTERN[0].toFixed(2)},${LANTERN[1].toFixed(2)},p.y-(${LANTERN[2].toFixed(2)})));
    c+=c*vec3(9.,4.6,1.5)*(1.-uDay)/(1.+L*L*.32)*1.5;
    c=mix(c,haze(d),1.-exp((-t*t*.0032-t*.012)*mix(1.,.42,uDay)));
  }else{
    float y=max(d.y,0.);c=mix(uHor,uZen,pow(smoothstep(0.,.75,y),.62));
    float od=max(dot(d,uOrb),0.);c+=uGlow*(pow(od,7.)*.28+pow(od,60.)*.5+pow(od,700.)*.5)*mix(1.,.5,uDay);
    // зорі
    if(uStars>.01){vec2 g=vec2(atan(d.x,-d.z),asin(d.y))*46.;for(int k=0;k<2;k++){vec2 i=floor(g),r=h2(i+float(k)*9.);float z=h1(i+4.4+float(k)),s=smoothstep(.09,.0,length(fract(g)-.2-.6*r))*smoothstep(.72,1.,z);c+=s*uStars*(.55+.45*sin(uTime*(1.+z*2.)+z*40.))*mix(vec3(.7,.8,1.),vec3(1.,.86,.75),r.x)*1.1;g*=1.9;}}
    // місяць
    vec3 mx=normalize(cross(vec3(0,1,0),uMoon)),my=cross(uMoon,mx);vec2 m=vec2(dot(d,mx),dot(d,my))/uOrbR;float r=length(m);
    if(dot(d,uMoon)>0.&&r<1.05){float sea=fbm(m*1.7+vec2(3.1,1.7)),cr=ns(m*9.+4.);vec3 mc=mix(vec3(1.,.98,.92),vec3(.1,.13,.22),smoothstep(.34,.68,sea)*.66)*(.84+.26*cr)*(1.-.4*r*r);c=mix(c,mc*1.5,smoothstep(1.02,.97,r));}
    float sd=acos(clamp(dot(d,uSun),-1.,1.))/uOrbR;c+=uDay*vec3(1.,.62,.2)*exp(-sd*1.5)*.7;c=mix(c,mix(vec3(1.5,1.05,.36),vec3(1.2,.62,.12),sd*sd),uDay*smoothstep(1.03,.93,sd));
    // хмари
    vec2 cp=d.xz/(y+.16);float f=fbm(cp*.8+vec2(uTime*.008,0.)),k=smoothstep(.46,.82,f)*smoothstep(.02,.2,y);
    vec3 cc=mix(uHor*.9+uGlow*.06,uHor*1.15+vec3(.12),uDay)+uGlow*pow(od,6.)*mix(.55,.25,uDay)*(1.2-k);c=mix(c,cc,k*mix(.6,.75,uDay));
    // далекі дерева, що тонуть у серпанку
    float a=atan(d.x,-d.z);
    for(int j=0;j<3;j++){float jf=float(j),H=.085-.018*jf+.055*fbm(vec2(a*(5.+jf*3.)+jf*7.,jf))+.02*ns(vec2(a*(40.+jf*20.),jf+2.));
      c=mix(c,mix(haze(d),mix(vec3(.012,.024,.045),vec3(.12,.19,.11),uDay),.2+.2*jf),smoothstep(H+.004,H-.004,d.y));}
    c=mix(c,haze(d),smoothstep(.07,-.01,d.y)*.7);
  }
  float v=dot(q,q);o=vec4(grade(c)*(1.-.2*v*mix(1.,.45,uDay))+(h1(gl_FragCoord.xy)-.5)/200.,1);
}`;
const VS = `#version 300 es
precision highp float;
layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in vec4 C;layout(location=3)in vec4 D;layout(location=4)in vec4 E;
uniform mat4 cam;uniform vec3 uEye,uX,uZ;uniform float uTime,uRes,uFocus;${AIR}
out vec2 uv;flat out vec3 lay;flat out float lod;flat out float fx;out vec4 lum;out vec3 fog;out float fogk;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;
  float kind=mod(D.w,10.),when=floor(D.w/10.);
  float g=D.y>0.?clamp((uTime-D.x)/D.y,0.,1.):1.,s=1.-pow(1.-min(g*2.2,1.),3.);if(D.z>0.)s*=1.-smoothstep(0.,.8,uTime-D.z);
  float vis=when<.5?1.:when<1.5?1.-uDay:uDay;
  vec2 q=c;q.y+=E.w;q*=B.xy*s;float sn=sin(A.w),cs=cos(A.w);q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);
  vec3 p=A.xyz;
  if(kind>1.5)p+=vec3(q.x,0.,q.y);
  else{vec3 r=normalize(vec3(uX.x,0.,uX.z));p+=r*q.x+vec3(0,1,0)*q.y;
    p.x+=(sin(uTime*1.05+C.w+p.x*.7)+.5*sin(uTime*2.3+C.w*1.7))*C.z*(.6+c.y);p.y+=sin(uTime*1.4+C.w)*C.z*.3;}
  gl_Position=cam*vec4(p,1);float d=max(gl_Position.w,.1);
  uv=vec2(c.x+.5,.5-c.y);float o=s<=0.||vis<.004?0.:1.;gl_Position*=o;
  float f=B.w*smoothstep(.3,1.,g);lay=vec3(B.z+floor(f),B.z+min(floor(f)+1.,max(B.w,0.)),fract(f));
  // різкість: фокус на середині саду
  float px=max(B.y,B.x)*uRes/d,tx=256./max(px,1.),coc=min(abs(1./d-1./uFocus)*uRes*.034,uRes*.04);
  lod=clamp(.5*log2(tx*tx+pow(coc*tx,2.)*.5),0.,5.2);
  vec3 v=normalize(p-uEye);fog=haze(v);fogk=1.-exp((-d*d*.0032-d*.012)*mix(1.,.42,uDay));if(kind>1.5)fogk*=.8;
  float nearf=smoothstep(.55,1.3,d);
  if(kind>.5&&kind<1.5&&B.x>3.)nearf=smoothstep(1.,4.5,d);
  lum=vec4(E.rgb*C.x,nearf);fx=kind;
  if(kind<.5||kind>1.5){vec3 l=A.xyz-vec3(${LANTERN.map(x => x.toFixed(2))});float w=1./(1.+dot(l,l)*1.5);lum.rgb*=mix(vec3(1.)+vec3(3.2,1.75,.62)*w*(1.-uDay)*2.2,vec3(1),uDay);}
  else lum.rgb*=vis;
  if(kind>.5&&kind<1.5)lum.a*=vis;
}`;
const FS = `#version 300 es
precision highp float;precision mediump sampler2DArray;
in vec2 uv;flat in vec3 lay;flat in float lod;flat in float fx;in vec4 lum;in vec3 fog;in float fogk;out vec4 o;
uniform sampler2DArray night,day;${AIR}
vec4 tap(vec2 p,float l){vec4 c;
  if(uDay<.999){c=textureLod(night,vec3(p,l),lod);}else c=vec4(0);
  if(uDay>.001){vec4 k=textureLod(day,vec3(p,l),lod);c=mix(c,k,uDay);}return c;}
vec4 pick(vec2 p){vec4 c=tap(p,lay.x);if(lay.z>.01)c=mix(c,tap(p,lay.y),lay.z);return c;}
void main(){
  vec4 c=pick(uv);
  if(lod>1.6){float e=exp2(lod)/256.*.75;c=c*.28+.18*(pick(uv+vec2(e,e*.4))+pick(uv+vec2(-e*.4,e))+pick(uv+vec2(-e,-e*.4))+pick(uv+vec2(e*.4,-e)));}
  if(c.a<.004&&dot(c.rgb,vec3(1))<.004)discard;
  if(fx>.5&&fx<1.5){o=vec4(c.rgb*lum.rgb*lum.a*(1.-fogk*.6),0.);return;}   // світіння додається
  vec3 k=c.rgb/max(c.a,.004);k=pow(k,vec3(1.9));
  k*=lum.rgb*mix(vec3(.8,.86,1.05),vec3(1.3,1.18,.98),uDay);
  k=mix(vec3(dot(k,vec3(.3,.6,.1))),k,1.+.18*uDay);k=max(k,0.);
  k=mix(k,fog,fogk);
  o=vec4(grade(k),1.)*c.a*lum.a;
}`;
const FS_PICK = `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D T,V,O;uniform vec2 grid;uniform int NG;out vec4 o;${NOISE}
void main(){vec2 c=floor(gl_FragCoord.xy);vec4 p[6];float mx=0.;
  for(int j=0;j<6;j++)for(int i=0;i<4;i++){vec3 s=texture(T,(c+vec2((float(i)+.5)/4.,1.-(float(j)+.5)/6.))/grid).rgb;float l=mix(dot(s,vec3(.42,.42,.2)),max(s.r,max(s.g,s.b)),.75);p[j][i]=l;mx=max(mx,l);}
  float lv=pow(clamp(mx*1.05,0.,1.),.85),be=1e9,k=lv*.87/(mx+1e-4);int last=int(texelFetch(O,ivec2(c),0).r*255.+.5),best=0;
  if(mx>.035)for(int g=0;g<NG;g++){float e=0.;for(int j=0;j<6;j++){vec4 d=p[j]*k-texelFetch(V,ivec2(j,g),0);e+=dot(d,d);}e+=h1(c+vec2(float(g)*17.3,float(g)*5.7))*(.45+1.5*lv);if(g==last)e-=.16;if(e<be){be=e;best=g;}}
  o=vec4(float(best)/255.,0,0,1);}`;
const FS_GLYPH = `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D T,I,A,K;uniform vec2 cell,grid;uniform float H,rev,dark;out vec4 o;${NOISE}
vec3 syn(float k){return k<.5?vec3(.62,.70,.86):k<1.5?vec3(1.,.42,.55):k<2.5?vec3(1.,.70,.32):k<3.5?vec3(.52,.86,.52):k<4.5?vec3(.45,.50,.62):vec3(.42,.78,1.);}
void main(){vec2 p=vec2(gl_FragCoord.x,H-gl_FragCoord.y),cf=floor(p/cell),fc=vec2(cf.x,grid.y-1.-cf.y);ivec2 q=ivec2(p-cf*cell);
  int g=int(texelFetch(I,ivec2(fc),0).r*255.+.5);vec4 k=texelFetch(K,ivec2(cf),0);int kg=int(k.r*255.+.5),cw=int(cell.x);
  float a=texelFetch(A,ivec2(g*cw+q.x,q.y),0).r,b=texelFetch(A,ivec2(kg*cw+q.x,q.y),0).r;
  vec3 s=texture(T,vec2(p.x/cell.x/grid.x,1.-p.y/cell.y/grid.y)).rgb,m=vec3(0);for(int i=0;i<4;i++)m+=texture(T,(fc+.25+.5*vec2(i&1,i>>1))/grid).rgb;m*=.25;
  float l=max(m.r,max(m.g,m.b));vec3 v=mix(s,m,.25);v=v*(1.85-.68*l)+.05*v/(l+.05);vec3 c=mix(s*.4,min(v,vec3(1.15)),a);
  vec3 cc=syn(k.g*255.);c+=mix(cc,m/(l+.02),.45)*b*(.17+.34*dark)*(1.-smoothstep(.05,.17,l));   // у темряві проступає сам код
  // сад розкривається з-під арки назовні
  float d=length((cf+.5-grid*vec2(.56,.47))*vec2(1.,1.5))/length(grid*vec2(.5,.8)),th=d*.72+h1(cf+3.)*.28,on=smoothstep(th-.035,th+.035,rev*1.08-.04),fl=on*(1.-on)*4.;
  c=mix(cc*b*(.62+.25*h1(cf*.7+9.)),c,on)+fl*max(a,b)*vec3(1.,.55,.45)*.8;o=vec4(c,1);}`;
function program(v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const back = program(VS_BACK, FS_BACK), spr = program(VS, FS), pick = program(VS_BACK, FS_PICK), glyph = program(VS_BACK, FS_GLYPH), F = 20, CAP = 9000;
const empty = gl.createVertexArray(), vao = gl.createVertexArray(), buf = gl.createBuffer();
gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, CAP * F * 4, gl.DYNAMIC_DRAW);
for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); }

/* ---------- дрібні зображення: світіння, тіні, ліхтар ---------- */
function effects() {
  const make = f => { const c = document.createElement('canvas'); c.width = c.height = 256; f(c.getContext('2d')); return c; };
  const soft = (g, stops, x = 128, y = 128, r = 126) => { const l = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, 256, 256); };
  return {
    glow: make(g => soft(g, [[0, '#fff'], [.06, 'rgba(255,255,255,.75)'], [.16, 'rgba(255,255,255,.26)'], [.45, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']])),
    shaft: make(g => { const i = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 128 - 1, v = y / 255, a = Math.max(0, 1 - u * u) ** 2 * Math.sin(Math.PI * v) ** 1.2 * 255; i.data.set([255, 255, 255, a], (y * 256 + x) * 4); } g.putImageData(i, 0, 0); }),
    shadow: make(g => soft(g, [[0, 'rgba(0,0,0,.92)'], [.45, 'rgba(0,0,0,.66)'], [1, 'rgba(0,0,0,0)']])),
    petal: make(g => { g.translate(128, 128); const l = g.createLinearGradient(-70, -80, 60, 90); l.addColorStop(0, '#fff'); l.addColorStop(1, '#8f8f8f'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 104); g.bezierCurveTo(-150, 30, -96, -112, -8, -84); g.bezierCurveTo(84, -120, 150, 26, 0, 104); g.fill(); }),
    wing: make(g => { const l = g.createRadialGradient(20, 128, 10, 20, 128, 230); l.addColorStop(0, '#6a6a6a'); l.addColorStop(.3, '#fff'); l.addColorStop(.75, '#e8e8e8'); l.addColorStop(.92, '#2a2a2a'); g.fillStyle = l; g.beginPath(); g.moveTo(8, 132); g.bezierCurveTo(40, 0, 230, 0, 236, 60); g.bezierCurveTo(238, 116, 150, 130, 90, 132); g.bezierCurveTo(170, 140, 190, 190, 150, 226); g.bezierCurveTo(110, 256, 30, 220, 8, 132); g.fill(); }),
    lantern: make(g => { g.strokeStyle = g.fillStyle = '#17161c'; g.lineCap = 'round'; g.lineJoin = 'round'; const l = g.createRadialGradient(128, 158, 4, 128, 158, 62); l.addColorStop(0, '#fffbe6'); l.addColorStop(.35, '#ffdc92'); l.addColorStop(1, '#c4702a'); g.fillStyle = l; g.beginPath(); g.moveTo(86, 104); g.lineTo(170, 104); g.lineTo(158, 212); g.lineTo(98, 212); g.fill(); g.fillStyle = '#17161c';
      g.beginPath(); g.moveTo(74, 106); g.lineTo(108, 66); g.lineTo(148, 66); g.lineTo(182, 106); g.fill(); g.fillRect(92, 208, 72, 14); g.fillRect(114, 222, 28, 8); g.lineWidth = 6; g.beginPath(); for (const [a, b] of [[88, 100], [128, 128], [168, 156]]) { g.moveTo(a, 104); g.lineTo(b, 210); } g.stroke(); g.beginPath(); g.arc(128, 50, 15, 0, TAU); g.moveTo(128, 34); g.lineTo(128, 0); g.stroke(); }),
    bar: make(g => { const l = g.createLinearGradient(0, 0, 256, 0); l.addColorStop(0, '#22262e'); l.addColorStop(.55, '#3c434f'); l.addColorStop(.85, '#aab4c8'); l.addColorStop(1, '#5a6272'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); }),
    mist: make(g => { const q = random(4); for (let i = 0; i < 46; i++) { const x = 128 + (q() + q() - 1) * 84, y = 128 + (q() + q() - 1) * 34, r = 22 + q() * 26, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, 'rgba(255,255,255,.12)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); } }),
  };
}
async function textures() {
  const fx = effects(), cell = document.createElement('canvas'); cell.width = cell.height = 256; const g = cell.getContext('2d', { willReadFrequently: false });
  const load = async (src, unit) => {
    const im = new Image(); im.src = src; await im.decode();
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 7, gl.RGBA8, 256, 256, LAYERS); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const put = (i, c) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (let i = 0; i < 54; i++) { g.clearRect(0, 0, 256, 256); g.drawImage(im, i % 8 * 256, (i / 8 | 0) * 256, 256, 256, 0, 0, 256, 256); put(i, cell); }
    for (const k in fx) put(FX[k], fx[k]);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  };
  await Promise.all([load(ATLAS.night, 0), load(ATLAS.day, 1)]);
}

/* ---------- рослини ---------- */
const KINDS = [['Червона', '#b5122b'], ['Рожева', '#ea8aa2'], ['Кремова', '#f3e2c8'], ['Коралова', '#ee6a4c'], ['Лілова', '#9c68b6']];
const PETAL = [[.5, .02, .05], [.85, .34, .45], [.9, .8, .68], [.85, .26, .14], [.42, .2, .6]];
const KEY = norm([.62, .74, .1]);
let time = 0, items = [], solids = [], mine = [], past = [], kind = -1; // solids: куди можна натиснути на кущ
// один запис для відеокарти
const sprite = (x, y, z, w, h, cell, o = {}) => {
  const a = new Float32Array(F); a.set([x, y, z, o.rot || 0, w, h, cell, o.frames || 0, o.shade ?? 1, 0, o.sway || 0, o.ph || 0, o.t0 ?? -99, o.dur || 0, 0, (o.kind || 0) + (o.when || 0) * 10, ...(o.tint || [1, 1, 1]), o.anchor || 0]); return a;
};
const T1 = 14; // комірка з часом зникнення
function bloom(q, x, y, z, color, size, t0, shade, n) {
  const live = t0 > -50, pick = q(), side = n ? clamp(n[0], -1, 1) : 0, cell = HEAD(color) + (live ? 0 : pick < .1 ? 1 : pick < .24 ? 2 : pick < .4 ? 7 : pick < .6 ? 4 : pick < .8 ? 5 : 6);
  return sprite(x, y, z, size, size, cell, { frames: live ? (q() < .8 ? 4 : 3) : 0, t0, dur: live ? 4.2 + q() * 1.4 : 0, shade, sway: .012, ph: x * 2 + q() * 2, rot: -side * .35 + (q() - .5) * .35, anchor: .12 });
}
function bush(b, t0 = -99) { // кущ: листя шарами від тіні всередині до світла зовні + квіти
  const q = random(b.seed), out = [], live = t0 > -50, { x, z, r, h } = b, cy = h * .52, N = Math.round((b.leaves || 1) * 66 * clamp(r * h, .16, 1.6) + 16);
  const at = k => { const a = q() * TAU, v = q() * 1.75 - .75, s = Math.sqrt(Math.max(0, 1 - v * v)), n = [Math.cos(a) * s, v, Math.sin(a) * s], j = .86 + .28 * Math.sin(a * 3 + b.seed) * Math.sin(v * 4 + b.seed); return [n, x + n[0] * r * k * j, Math.max(.06, cy + n[1] * h * .52 * k * j), z + n[2] * r * k * j]; };
  const light = (n, k, y) => ((b.mine ? .5 : .26) + 1.15 * Math.max(0, n[0] * KEY[0] + n[1] * KEY[1] + n[2] * KEY[2])) * lerp(.3, 1, smooth(.35, 1, k)) * lerp(.4, 1, smooth(0, h * .75, y));
  out.push(sprite(x - .18 * r, .012, z + .22 * r, r * 3.1, r * 2.7, FX.shadow, { kind: 2, tint: [0, 0, 0], t0, dur: live ? 2.6 : 0 }));
  for (let i = 0; i < N; i++) {
    const k = Math.pow(q(), .45) * .98, [n, X, Y, Z] = at(k), s = (.44 + q() * .24) * (b.leafSize || 1) * clamp(.62 + r * .4, .6, 1.1), t = .85 + q() * .3;
    out.push(sprite(X, Y, Z, s, s, SPRIG + (q() * 8 | 0), { shade: light(n, k, Y) * 1.1, tint: [t * (.9 + q() * .25), t, t * (.8 + q() * .25)], sway: .01 + .012 * Y, ph: X * 1.7 + Z, rot: (q() - .5) * 1.1, t0: t0 + (live ? k * .9 + Y * .5 : 0), dur: live ? 2.6 : 0 }));
  }
  for (let i = 0, M = b.blooms; i < M; i++) {
    let p; for (let j = 0; j < 7; j++) { p = at(1.02); if (p[0][1] > -.25 && p[0][2] > (b.mine ? .05 : -.35)) break; }
    const [n, X, Y, Z] = p, c = b.mix != null && q() < .28 ? b.mix : b.color;
    out.push(bloom(q, X, Y, Z, c, (.3 + q() * .13) * (b.head || 1), live ? t0 + 1.3 + q() * 1.6 : t0, clamp(light(n, 1, Y) * 1.05 + .28, .4, 1.35), n));
  }
  return out;
}
const solid = b => ({ c: [b.x, b.h * .52, b.z], r: [b.r, b.h * .55, b.r], color: b.color });
const archPoint = (v, z) => { const W = 1.12, H = 2.05; const s = v * (2 * H + Math.PI * W); return s < H ? [-W, s, z, -1, .1] : s < H + Math.PI * W ? [-W * Math.cos((s - H) / W), H + W * .72 * Math.sin((s - H) / W), z, -Math.cos((s - H) / W), Math.sin((s - H) / W)] : [W, 2 * H + Math.PI * W - s, z, 1, .1]; };

function world() { // постійна частина саду
  const q = random(77), S = [], add = b => { S.push(...bush(b)); solids.push(solid(b)); };
  // живоплоти обабіч стежки, що сходяться вглиб
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const z = 2.7 - i * 1.18 - q() * .3, r = .62 + q() * .3 + i * .022, x = pathX(z) + s * (1.72 + r * .55 + q() * .3 + (i < 2 ? .35 : 0) - (i > 4 ? .15 : 0));
    const color = [[0, 1, 0, 4, 0, 2, 1, 0, 2, 1], [1, 0, 2, 0, 3, 0, 1, 2, 0, 1]][s > 0 ? 1 : 0][i];
    add({ seed: 300 + i * 2 + (s > 0), x, z, r, h: .95 + q() * .5 + i * .05, color, mix: q() < .5 ? 2 : null, blooms: 9 + q() * 7 | 0, head: 1 });
    add({ seed: 400 + i * 2 + (s > 0), x: x + s * (1.3 + q() * .4), z: z - .5, r: .95 + q() * .3, h: 1.6 + q() * .8, color: [2, 1, 0, 4][q() * 4 | 0], blooms: 6 + q() * 5 | 0, head: 1.02, leaves: .5, leafSize: 1.25 });
  }
  // темні дерева позаду
  for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 1.7, d = 13.5 + q() * 4, x = Math.sin(a) * d, z = 5 - Math.cos(a) * d - 3, tall = Math.abs(a) < .42 ? 1.5 + Math.abs(a) * 2 : 3 + q() * 2.6;
    S.push(...bush({ seed: 600 + i, x, z, r: 1.3 + q() * .9, h: tall, color: 2, blooms: 0, leafSize: 2.3, leaves: .36 }).map(a => { a[8] *= .55; return a; })); }
  // арка з плетистими трояндами
  const bars = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); S.push(sprite((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], w, L * 1.04, FX.bar, { rot: Math.atan2(-(b[0] - a[0]), b[1] - a[1]), shade: .5 })); };
  for (const z of [-4.75, -5.35]) for (let i = 0; i < 34; i++) bars(archPoint(i / 34, z), archPoint((i + 1) / 34, z), .042);
  for (let i = 0; i < 200; i++) { const v = q(), z = -4.7 - q() * .75, p = archPoint(v, z), o = (q() - .35) * .34, y = p[1] + p[4] * o + (q() - .5) * .16, n = norm([p[3], p[4], .5]), l = .36 + .8 * Math.max(0, n[0] * KEY[0] + n[1] * KEY[1]) + (z + 5.4) * .25, s = .4 + q() * .2;
    S.push(sprite(p[0] + p[3] * o + (q() - .5) * .14, Math.max(.1, y), z, s, s, SPRIG + (q() * 8 | 0), { shade: l * .95, sway: .013, ph: v * 9, rot: q() * 6 })); }
  for (let i = 0; i < 84; i++) { const v = .04 + q() * .92, z = -4.62 - q() * .3, p = archPoint(v, z), o = (q() - .3) * .36;
    S.push(bloom(q, p[0] + p[3] * o, Math.max(.2, p[1] + p[4] * o), z, q() < .72 ? 2 : 1, .27 + q() * .13, -99, .75 + .45 * Math.max(0, p[3] * KEY[0] + p[4] * KEY[1]), [p[3], 0, 0])); }
  for (let i = 0; i <= 12; i++) { const p = archPoint(i / 12, -5); solids.push({ c: [p[0], p[1], -5], r: [.28, .3, .4], color: 2 }); }
  // ліхтар під аркою
  S.push(sprite(LANTERN[0], LANTERN[1] - .02, LANTERN[2], .36, .36, FX.lantern, { kind: 0, shade: .5, sway: .006 }), sprite(LANTERN[0], LANTERN[1] - .06, LANTERN[2] + .05, 2.6, 2.6, FX.glow, { kind: 1, when: 1, tint: [1, .6, .26], sway: .006 }));
  // трава
  for (let i = 0; i < 900; i++) { const z = 4.7 - Math.pow(q(), .8) * 15, x = pathX(z) + (q() < .5 ? -1 : 1) * (.7 + Math.pow(q(), 1.4) * 4.2), s = (.24 + q() * .3) * (Math.abs(x - pathX(z)) < .95 ? .62 : 1), t = .8 + q() * .5;
    S.push(sprite(x, -.02, z, s * 1.25, s, GRASS + (q() * 6 | 0), { shade: .72 + q() * .5, tint: [t, t, t * .9], sway: .018, ph: x + z * 1.3, anchor: .42 })); }
  // опалі пелюстки на стежці
  for (let i = 0; i < 190; i++) { const z = 4.4 - q() * 11, x = pathX(z) + (q() + q() - 1) * 1.35, c = PETAL[[0, 1, 2, 0, 1][q() * 5 | 0]], s = .05 + q() * .035; S.push(sprite(x, .03, z, s, s * .8, FX.petal, { kind: 2, tint: c, rot: q() * 6, shade: 1 })); }
  // передній план: великі розмиті троянди по кутах
  for (const [x, z, r, h, c] of [[-1.62, 4.15, .5, .82, 0], [1.72, 3.95, .5, .74, 1]]) add({ seed: 900 + c, x, z, r, h, color: c, blooms: 7, head: .95 });
  // серпанок і промені
  for (let i = 0; i < 16; i++) { const z = 1 - i * .95; S.push(sprite((q() - .5) * 5, .35 + q() * .45, z, 5.5 + q() * 3, 1.5 + q() * .8, FX.mist, { kind: 1, tint: [.2, .25, .4], when: 1, sway: .16, ph: q() * 6 }), sprite((q() - .5) * 6, .5 + q() * .8, z, 6, 2, FX.mist, { kind: 1, tint: [.09, .075, .045], when: 2, sway: .16, ph: q() * 6 })); }
  for (let i = 0; i < 7; i++) for (const w of [1, 2]) S.push(sprite(-1.9 + i * .72 + q() * .3, 1.75, -5.7 + q() * 1.6, .34 + q() * .5, 5.4, FX.shaft, { kind: 1, when: w, rot: -.42 - i * .012, tint: w === 1 ? [.075, .1, .17] : [.085, .062, .028] }));
  return S;
}

/* ---------- живність: світлячки, метелики, пелюстки ---------- */
const fire = Array.from({ length: 46 }, (_, i) => { const q = random(i + 9); return { x: (q() - .5) * 6, y: .25 + q() * 1.7, z: 3.4 - q() * 11, p: q() * TAU, s: .4 + q() * .7 }; });
const bugs = [[1, .45, .12], [.95, .95, .9], [.35, .55, 1], [1, .8, .25], [1, .45, .6], [.95, .95, .9]].map((c, i) => ({ c, p: [(i % 3 - 1) * 1.2, 1 + i * .12, 1.5 - i], to: null, wait: i * .7, ph: i * 2 }));
let fall = [], nextFall = 1;
const spare = Array.from({ length: 200 }, () => new Float32Array(F)); let used = 0;
const temp = (...a) => { const s = spare[used++ % 200]; s.set(sprite(...a)); return s; };
function alive(dt) {
  const out = []; used = 0; const t = time;
  if (day < .98) for (const f of fire) { const b = clamp(.35 + .9 * Math.sin(t * f.s * 1.5 + f.p * 3)); if (b > .02) out.push(temp(f.x + Math.sin(t * .33 * f.s + f.p) * .8, f.y + Math.sin(t * .5 * f.s + f.p * 2) * .3, f.z + Math.cos(t * .27 * f.s + f.p) * .7, .34, .34, FX.glow, { kind: 1, when: 1, tint: [.8 * b, 1 * b, .32 * b] })); }
  if (day > .02) for (const b of bugs) {
    if (!b.to && (b.wait -= dt) < 0) { const s = solids[Math.random() * solids.length | 0]; if (s.c[2] < 3 && s.c[2] > -6) b.to = [s.c[0] + (Math.random() - .5) * s.r[0], s.c[1] + s.r[1] * .9, s.c[2] + s.r[2] * .8]; }
    if (b.to) { const d = b.to.map((v, i) => v - b.p[i]), l = Math.hypot(...d); if (l < .05) { b.to = null; b.wait = 1 + Math.random() * 3; } else b.p = b.p.map((v, i) => v + d[i] / l * Math.min(l, dt * .75)); }
    const fly = !!b.to, fl = calm ? .7 : .2 + .8 * Math.abs(Math.sin(t * (fly ? 13 : 2.2) + b.ph)), y = b.p[1] + (fly ? Math.sin(t * 6 + b.ph) * .06 : 0);
    if (day > .5) for (const s of [-1, 1]) out.push(temp(b.p[0] + s * .035 * fl, y, b.p[2], s * .07 * fl, .085, FX.wing, { tint: b.c, shade: 1.2, rot: s * .25 }));
  }
  if (!calm && (nextFall -= dt) < 0) { nextFall = .5 + Math.random() * 1.2; const s = solids[Math.random() * solids.length | 0]; if (s && fall.length < 40) drop(s); }
  fall = fall.filter(p => p.a > 0);
  for (const p of fall) {
    if (p.y > .03) { p.y -= dt * p.v; p.x += Math.sin(t * 1.9 + p.ph) * dt * .22 + dt * .05; p.r += dt * p.w; } else p.a -= dt * .08;
    const s = .07 * clamp(p.a * 3); out.push(temp(p.x, Math.max(p.y, .035), p.z, s, s * (p.y > .035 ? .35 + .6 * Math.abs(Math.sin(t * 2.2 + p.ph)) : .75), FX.petal, { tint: p.c, rot: p.r, kind: p.y > .035 ? 0 : 2, shade: 1.15 }));
  }
  if (hold && hold.t > .18) { const k = clamp(hold.t / 1.6), [x, y, z] = hold.hit.p; out.push(temp(x, y + .1, z, .4 + k * 1.3, .4 + k * 1.3, FX.glow, { kind: 1, tint: [1, .55, .62] })); }
  return out;
}
const drop = s => fall.push({ x: s.c[0] + (Math.random() - .5) * s.r[0] * 1.6, y: s.c[1] + Math.random() * s.r[1], z: s.c[2] + s.r[2] * (.5 + Math.random() * .6), c: PETAL[s.color], v: .22 + Math.random() * .2, w: (Math.random() - .5) * 2, r: Math.random() * 6, ph: Math.random() * 6, a: 1 });

/* ---------- камера ---------- */
let W, H, day = 0, goal = 0, lit = null;
const look = { yaw: 0, pitch: 0, walk: 0 }, want = { yaw: 0, pitch: 0, walk: 0 };
let eye, X, Y, Z, tan, orbDir, orbR, hold = null, touches = new Map();
const PAL = { // небо, обрій, туман, сяйво
  night: [[.012, .02, .062], [.06, .085, .19], [.042, .062, .125], [.33, .4, .66]],
  dusk: [[.1, .09, .27], [.8, .33, .27], [.42, .23, .27], [1, .5, .3]],
  day: [[.03, .15, .52], [.20, .42, .66], [.36, .46, .42], [.80, .50, .20]],
};
function camera() {
  const tall = H > W, half = (tall ? 27 : 21) * Math.PI / 180; tan = [Math.tan(half) * W / H * (GC * cw / cv.width), Math.tan(half) * (GR * ch / cv.height)];
  const t = calm ? 0 : time, z = 6.1 - look.walk, x = pathX(z) * .6 + look.yaw * -1.15 + Math.sin(t * .17) * .07, y = 1.52 + look.pitch * .5 + Math.sin(t * .23) * .02;
  eye = [x, y, z]; const yaw = look.yaw * .62 + Math.atan2(-x * .75, 11 - look.walk) * -1, p = (tall ? -.045 : -.05) - look.pitch * .35;
  Z = norm([-Math.sin(yaw) * Math.cos(p), -Math.sin(p), Math.cos(yaw) * Math.cos(p)]); X = norm([Z[2], 0, -Z[0]]); Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
  // місяць і сонце стоять праворуч над аркою
  const az = Math.atan(tan[0]) * .46, el = (tall ? .3 : .235); orbR = tall ? .052 : .05;
  const dir = e => norm([Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)]);
  const up = v => el - (1 - v) * (1 - v) * .55;
  orbDir = { moon: dir(up(clamp((.52 - day) / .52))), sun: dir(up(clamp((day - .48) / .52))), rest: dir(el) }; orbDir.now = day < .5 ? orbDir.moon : orbDir.sun;
}
const project = d => { const z = -(d[0] * Z[0] + d[1] * Z[1] + d[2] * Z[2]); return [(d[0] * X[0] + d[1] * X[1] + d[2] * X[2]) / z / tan[0], (d[0] * Y[0] + d[1] * Y[1] + d[2] * Y[2]) / z / tan[1], z]; };
const over = () => [cv.width / (GC * cw), cv.height / (GR * ch)]; // сітка трохи більша за екран
const ray = (px, py) => { const [ox, oy] = over(), a = (px / W * ox * 2 - 1) * tan[0], b = (1 - py / H * oy * 2) * tan[1]; return norm([0, 1, 2].map(i => X[i] * a + Y[i] * b - Z[i])); };
function hit(px, py) { // найближче: кущ або земля
  const d = ray(px, py); let best = null, T = 1e9;
  for (const s of [...solids, ...mine.filter(m => m.solid && !m.gone).map(m => m.solid)]) {
    const o = eye.map((v, i) => (v - s.c[i]) / s.r[i]), e = d.map((v, i) => v / s.r[i]), a = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, b = o[0] * e[0] + o[1] * e[1] + o[2] * e[2], c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - 1, D = b * b - a * c;
    if (c <= 0 || D < 0) continue; const t = (-b - Math.sqrt(D)) / a; if (t > .9 && t < T) { T = t; const p = eye.map((v, i) => v + d[i] * t); best = { on: 'bush', p, n: norm(p.map((v, i) => (v - s.c[i]) / s.r[i])) }; }
  }
  if (d[1] < 0) { const t = -eye[1] / d[1]; if (t < T && t < 16) { const p = eye.map((v, i) => v + d[i] * t); best = { on: 'ground', p }; } }
  return best;
}

/* ---------- сітка символів ---------- */
const DRAWN = ` .,:;'"^~-_=+*<>/\\|()[]{}!?1iltfjrxvczsouneaywkhbdpqmgCJLTYUXZO0QDGSRPAKHNEFBMW23456789%#&$@`, CH = DRAWN + 'іабвгґдеєжзиїйклмнопрстуфхцчшщьюяАБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯV`→';
const TIERS = [[6, 9], [5, 7], [4, 6], [3, 5]]; let tier = matchMedia('(pointer:coarse)').matches ? 1 : 0;
let cw, ch, GC, GR, SW, SH, fb = {}, flip = 0, rev = 0, clock = 0;
const lines = (() => { // код саду, розкладений на рядки й пофарбований
  const RE = /(\/\/.*|\/\*.*?\*\/)|("[^"]*"|'[^']*'|`[^`]*`)|(\d*\.?\d+)|([A-Za-z_$][\w$]*)(\s*\()?|(\s+)|([^\w\s])/g, WORD = /^(const|let|for|if|else|return|function|new|of|continue|break|while)$/;
  const src = [bush, bloom, world, alive, camera, plant, grow].map(f => f.toString()).join('\n\n').replace(/([;{]) (?=\S)/g, '$1\n').replace(/(\S) }/g, '$1\n}');
  let deep = 0; return src.split('\n').map(x => { const l = x.trim(), up = (l.match(/[{([]/g) || []).length, dn = (l.match(/[})\]]/g) || []).length; const pad = Math.max(0, deep - (/^[})\]]/.test(l) ? 1 : 0)); deep = Math.max(0, deep + up - dn);
    const out = [[' '.repeat(Math.min(6, pad)), 0]]; for (const m of l.matchAll(RE)) { if (m[1]) out.push([m[1], 4]); else if (m[2]) out.push([m[2], 3]); else if (m[3]) out.push([m[3], 2]); else if (m[4]) { out.push([m[4], WORD.test(m[4]) ? 1 : m[5] ? 5 : 0]); if (m[5]) out.push([m[5], 0]); } else out.push([m[0], 0]); } return out; });
})();
function texture(unit, w, h, data, smoothly) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); const f = smoothly ? gl.LINEAR : gl.NEAREST;
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}
function target(w, h, smoothly) { const t = texture(2, w, h, null, smoothly), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, b }; }
function layout() {
  const d = clamp(devicePixelRatio || 1, 2, 3); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  cw = Math.max(6, Math.round(Math.min(cv.width / 2.04, cv.height / 3.15) / (W > H ? 74 : 60)), Math.ceil(cv.width / 380)); ch = Math.round(cw * 1.5); GC = Math.ceil(cv.width / cw); GR = Math.ceil(cv.height / ch);
  const a = document.createElement('canvas'), x = a.getContext('2d', { willReadFrequently: true }); a.width = cw * CH.length; a.height = ch;
  x.fillStyle = '#000'; x.fillRect(0, 0, a.width, ch); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `bold ${(cw * 1.8).toFixed(1)}px Menlo,"SF Mono","DejaVu Sans Mono",Consolas,monospace`;
  [...CH].forEach((s, i) => { x.save(); x.beginPath(); x.rect(i * cw, 0, cw, ch); x.clip(); x.fillText(s, (i + .5) * cw, ch * .865, cw * 1.04); x.restore(); });
  const px = x.getImageData(0, 0, a.width, ch).data, N = DRAWN.length, cov = new Uint8Array(24 * N); // скільки чорнила в кожній частині знака
  for (let g = 0; g < N; g++) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { let s = 0, n = 0; for (let y = Math.floor(j * ch / 6); y < Math.ceil((j + 1) * ch / 6); y++) for (let q = Math.floor(i * cw / 4); q < Math.ceil((i + 1) * cw / 4); q++) { s += px[(y * a.width + g * cw + q) * 4]; n++; } cov[(g * 6 + j) * 4 + i] = Math.min(255, s / n * 1.3); }
  const code = new Uint8Array(GC * GR * 4), cols = GC > 80 ? 2 : 1, w = Math.floor(GC / cols); let n = 0;
  for (let k = 0; k < cols; k++) for (let y = 0; y < GR; y++) { let u = 0; for (const [s, c] of lines[n++ % lines.length]) for (const z of s) { if (u >= w - 2) { u = 2; if (++y >= GR) break; } if (y < GR) code.set([Math.max(0, CH.indexOf(z)), c, 0, 255], (y * GC + k * w + u + 1) * 4); u++; } }
  for (const k in fb) { gl.deleteTexture(fb[k].t || fb[k]); if (fb[k].b) gl.deleteFramebuffer(fb[k].b); }
  SW = GC * TIERS[tier][0]; SH = GR * TIERS[tier][1];
  fb = { scene: target(SW, SH, true), g0: target(GC, GR), g1: target(GC, GR), A: texture(2, a.width, ch, new Uint8Array(px.buffer)), V: texture(2, 6, N, cov), K: texture(2, GC, GR, code) };
}
function symbols() {
  const from = flip ? fb.g0 : fb.g1, to = flip ? fb.g1 : fb.g0, bind = (u, name, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); }; flip ^= 1;
  gl.disable(gl.BLEND); gl.bindVertexArray(empty);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to.b); gl.viewport(0, 0, GC, GR); gl.useProgram(pick.p); let u = pick.u; bind(u, 'T', 2, fb.scene.t); bind(u, 'V', 3, fb.V); bind(u, 'O', 4, from.t); gl.uniform2f(u.grid, GC, GR); gl.uniform1i(u.NG, DRAWN.length); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(glyph.p); u = glyph.u; bind(u, 'T', 2, fb.scene.t); bind(u, 'I', 3, to.t); bind(u, 'A', 4, fb.A); bind(u, 'K', 5, fb.K);
  gl.uniform2f(u.cell, cw, ch); gl.uniform2f(u.grid, GC, GR); gl.uniform1f(u.H, cv.height); gl.uniform1f(u.rev, rev); gl.uniform1f(u.dark, .55 * (1 - day)); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- кадр ---------- */
let order = [], data = new Float32Array(CAP * F), slow = 0;
function set(pr) {
  const u = pr.u, k = day < .5 ? day * 2 : day * 2 - 1, pal = [0, 1, 2, 3].map(i => day < .5 ? mix3(PAL.night[i], PAL.dusk[i], k) : mix3(PAL.dusk[i], PAL.day[i], k));
  gl.uniform3fv(u.uZen, pal[0]); gl.uniform3fv(u.uHor, pal[1]); gl.uniform3fv(u.uFog, pal[2]); gl.uniform3fv(u.uGlow, pal[3]); gl.uniform3fv(u.uOrb, orbDir.now); gl.uniform1f(u.uDay, day);
  gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uX, X); gl.uniform3fv(u.uZ, Z); gl.uniform1f(u.uTime, time);
}
function render(dt) {
  camera(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.scene.b); gl.viewport(0, 0, SW, SH); gl.disable(gl.BLEND);
  gl.useProgram(back.p); gl.bindVertexArray(empty); set(back); gl.uniform3fv(back.u.uY, Y); gl.uniform2fv(back.u.uTan, tan); gl.uniform3fv(back.u.uMoon, orbDir.moon); gl.uniform3fv(back.u.uSun, orbDir.sun); gl.uniform1f(back.u.uOrbR, orbR); gl.uniform1f(back.u.uStars, clamp(1 - day * 2.2));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const list = items.concat(alive(dt)), n = Math.min(list.length, CAP), key = new Float32Array(list.length);
  // від далекого до близького; усе, що лежить на землі, йде першим
  let m = 0; const idx = [];
  for (let i = 0; i < list.length; i++) { const a = list[i], d = -((a[0] - eye[0]) * Z[0] + (a[1] - eye[1]) * Z[1] + (a[2] - eye[2]) * Z[2]); if (d < .35) continue; key[i] = a[15] % 10 === 2 ? d + 100 : d; idx.push(i); }
  idx.sort((a, b) => key[b] - key[a]);
  for (const i of idx) { if (m >= n) break; data.set(list[i], m++ * F); }
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, m * F);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(spr.p); gl.bindVertexArray(vao); set(spr);
  const f = [1 / tan[0], 1 / tan[1]], zn = .1, zf = 60, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tr = [-dot(X, eye), -dot(Y, eye), -dot(Z, eye)], M = [];
  for (let i = 0; i < 4; i++) { const g = i < 3 ? [X[i], Y[i], Z[i]] : tr; M.push(g[0] * f[0], g[1] * f[1], g[2] * (zf + zn) / (zn - zf) + (i === 3 ? 2 * zn * zf / (zn - zf) : 0), -g[2]); }
  gl.uniformMatrix4fv(spr.u.cam, false, M); gl.uniform1f(spr.u.uRes, SH / 2 / tan[1]); gl.uniform1f(spr.u.uFocus, 6.6 - look.walk * .35); gl.uniform1i(spr.u.night, 0); gl.uniform1i(spr.u.day, 1);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); symbols();
}

/* ---------- садіння ---------- */
const STORE = 'rose-garden-v2';
const colorNow = () => kind < 0 ? Math.random() * 5 | 0 : kind;
function grow(e, t0) { // e: { on, p, n, color, size, seed }
  if (e.on === 'bush') { const q = random(e.seed), n = e.n; e.sprites = [bloom(q, e.p[0] + n[0] * .05, e.p[1] + n[1] * .05, e.p[2] + n[2] * .06 + .03, e.color, .36 * e.size, t0, clamp(.8 + .45 * Math.max(0, n[0] * KEY[0] + n[1] * KEY[1]), .7, 1.3), n)]; if (t0 < -50) { e.sprites[0][6] = HEAD(e.color) + 4; } }
  else { const b = { seed: e.seed, x: e.p[0], z: e.p[2], r: .38 * e.size, h: .8 * e.size, color: e.color, blooms: Math.round(7 * e.size), leaves: 1.5, head: .95, mine: 1 }; e.sprites = bush(b, t0); e.solid = solid(b); }
  items.push(...e.sprites); mine.push(e); return e;
}
function plant(h, size) {
  if (mine.length >= 120) { say('Сад уже повний'); return; }
  const e = grow({ on: h.on, p: h.p, n: h.n, color: colorNow(), size, seed: Math.random() * 1e9 | 0 }, calm ? -99 : time);
  past.push({ add: e }); step = Math.max(step, 1); ui(); keep();
}
function remove(list) { for (const e of list) { e.gone = 1; for (const s of e.sprites) s[T1] = time; } setTimeout(() => { items = items.filter(s => !(s[T1] > 0 && time - s[T1] > .8)); }, 1500); mine = mine.filter(e => !e.gone); }
function keep() { try { localStorage.setItem(STORE, JSON.stringify({ day: goal, kind, mine: mine.map(({ on, p, n, color, size, seed }) => ({ on, p, n, color, size, seed })) })); } catch {} }
function restore() { try { const s = JSON.parse(localStorage.getItem(STORE)); if (s) { day = goal = s.day ? 1 : 0; kind = s.kind ?? -1; (s.mine || []).slice(0, 120).forEach(e => grow(e, -99)); } } catch {} }

/* ---------- керування ---------- */
let sayT; const say = t => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 2600); };
const SAY = ['Торкнись землі або куща, і розквітнуть троянди. Проведи, щоб пройтися.', ['Натисни на місяць, і настане день.', 'Натисни на сонце, і настане ніч.']]; let step = 0;
function ui() {
  const d = lit = day > .62; $('sky').setAttribute('aria-label', d ? 'Увімкнути ніч' : 'Увімкнути день'); $('hint').textContent = step > 1 ? '' : step ? SAY[1][+d] : SAY[0];
  $('undo').hidden = !past.length; $('dot').style.background = kind < 0 ? 'conic-gradient(#b5122b,#ea8aa2,#f3e2c8,#ee6a4c,#9c68b6,#b5122b)' : KINDS[kind][1]; $('color').setAttribute('aria-label', 'Колір троянд: ' + (kind < 0 ? 'різні' : KINDS[kind][0].toLowerCase()));
}
$('color').onclick = () => { kind = kind > 3 ? -1 : kind + 1; ui(); say(kind < 0 ? 'Різні троянди' : KINDS[kind][0] + ' троянда'); keep(); };
$('sky').onclick = () => { goal = goal ? 0 : 1; step = 2; if (calm) day = goal; ui(); keep(); };
$('undo').onclick = () => { const e = past.pop(); if (!e) return; if (e.add) remove([e.add]); else for (const o of e.clear) { o.gone = 0; grow(o, calm ? -99 : time); } ui(); keep(); };
$('re').onclick = () => { // сад розпадається на код і проростає знову, без посаджених троянд
  if (mine.length) { const a = mine.slice(); remove(a); past = [{ clear: a }]; say('Твої троянди прибрано. Стрілка їх поверне'); } clock = 0; want.yaw = want.walk = 0; ui(); keep(); };
const span = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const walk = d => { want.walk = clamp(want.walk + d, 0, 6.2); };
let pinch = 0;
cv.addEventListener('pointerdown', e => {
  if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch {}
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
  if (touches.size === 2) { hold = null; pinch = span(); for (const t of touches.values()) t.moved = true; }
  else if (touches.size === 1) { const h = hit(e.clientX, e.clientY); hold = h && { hit: h, t: 0 }; }
});
cv.addEventListener('pointermove', e => {
  const t = touches.get(e.pointerId); if (!t) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
  if (touches.size === 2) { const s = span(); walk((s - pinch) * .012); pinch = s; return; }
  if (!t.moved && Math.hypot(e.clientX - t.sx, e.clientY - t.sy) > 9) { t.moved = true; hold = null; }
  if (t.moved) { want.yaw = clamp(want.yaw + dx / Math.max(W, 500) * 1.7, -.85, .85); walk(dy * .012); }
});
const end = e => { const t = touches.get(e.pointerId); touches.delete(e.pointerId); if (t && !t.moved && hold && e.type === 'pointerup') plant(hold.hit, .85 + clamp(hold.t / 1.6) * .95); hold = null; };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); walk(-e.deltaY * .003); }, { passive: false });
cv.addEventListener('keydown', e => {
  const k = e.key; if (k === 'ArrowLeft') want.yaw = clamp(want.yaw + .12, -.85, .85); else if (k === 'ArrowRight') want.yaw = clamp(want.yaw - .12, -.85, .85); else if (k === 'ArrowUp') walk(.5); else if (k === 'ArrowDown') walk(-.5);
  else if (k === ' ' || k === 'Enter') { for (let i = 0; i < 12; i++) { const h = hit(W * (.1 + Math.random() * .8), H * (.45 + Math.random() * .35)); if (h) { plant(h, 1); break; } } } else return; e.preventDefault();
});
// збереження картинки
let dl = null;
if (!window.claude) { dl = { save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } }; $('save').hidden = false; }
else window.claude.use?.('downloads').then(d => { if (d) { dl = d; $('save').hidden = false; } }).catch(() => {});
$('save').onclick = () => { render(0); cv.toBlob(async b => { try { await dl.save({ filename: 'sad-troyand.png', data: b }); } catch { say('Картинку не збережено'); } }, 'image/png'); };

function fit() { W = innerWidth; H = innerHeight; if (W && H) layout(); }
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 120); });
let last = 0, seen = 0;
function tick(now) {
  requestAnimationFrame(tick); if (!W || !H) return fit();
  const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; time += dt; clock += dt; rev = calm ? 1 : clamp((clock - .9) / 2.6);
  for (const k in want) look[k] += (want[k] - look[k]) * (1 - Math.exp(-dt * 6));
  if (day !== goal) day = goal > day ? Math.min(goal, day + dt / 4) : Math.max(goal, day - dt / 4);
  if (hold) hold.t += dt; if (lit !== day > .62) ui();
  render(dt);
  const o = project(orbDir.rest), r = orbR / tan[1] * H * 1.25, s = $('sky').style; s.width = s.height = Math.max(56, r) + 'px'; s.left = (o[0] + 1) / 2 * W / over()[0] + 'px'; s.top = (1 - o[1]) / 2 * H / over()[1] + 'px';
  // якщо пристрій не встигає, картинка під символами стає грубішою, а самі символи ні
  if (raw < .4 && seen++ > 40) { slow = slow ? slow * .95 + raw * .05 : raw; if (slow > .036 && tier < TIERS.length - 1) { tier++; slow = 0; seen = 0; layout(); } }
}
window.garden = { look, want, advance(s) { time += s; clock += s; day = goal; Object.assign(look, want); }, get info() { return [items.length, mine.length, tier, GC + 'x' + GR].join(' '); } };
fit(); ui();
textures().then(() => { items = world(); restore(); ui(); document.body.classList.add('ready'); requestAnimationFrame(t => { last = t; tick(t); }); }).catch(e => { console.error(e); $('hint').textContent = 'Сад не завантажився. Спробуйте оновити сторінку.'; });
})();
