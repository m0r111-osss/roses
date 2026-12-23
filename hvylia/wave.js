/* Хвиля з троянд. Форма гребеня це крива prof(u), протягнута вздовж z; пелюстки біжать нею вгору й зриваються з краю.
   Усе рахується з часу t, тож за LOOP секунд рух повертається точно в початок. */
'use strict';
const LOOP = 16, NU = 192, NC = 24, N_FACE = 10400, N_ROSE = 120, PER = 24, N_SPRAY = 2200, N_SEA = 1700;
const TINTS = [['Червона', [.46, .004, .020], [.92, .020, .055], [1, .52, .54]], ['Рожева', [.52, .03, .16], [.98, .22, .42], [1, .84, .86]], ['Біла', [.34, .20, .24], [.92, .74, .72], [1, .97, .92]], ['Синя', [.02, .05, .34], [.10, .26, .95], [.72, .86, 1]], ['Золота', [.46, .10, .01], [1, .46, .07], [1, .90, .62]]];

/* форма: [спокійний горб, гребінь перед падінням] */
const SHAPE = [
  [[13, 0], [9, 0]], [[9.5, 0], [6.2, -.05]], [[7, .05], [3.9, -.02]], [[5, .2], [2.1, .18]], [[3.6, .6], [.75, .72]], [[2.5, 1.2], [-.12, 1.72]], [[1.6, 1.9], [-.42, 2.95]], [[1, 2.4], [-.18, 4.15]],
  [[.6, 2.72], [.50, 5.16]], [[.3, 2.86], [1.55, 5.66]], [[.12, 2.93], [2.62, 5.52]], [[0, 2.95], [3.48, 4.82]], [[-.05, 2.96], [3.92, 3.80]],
  [[-.1, 2.96], [4.08, 4.74]], [[-.3, 2.92], [3.56, 5.78]], [[-.6, 2.8], [2.45, 6.46]], [[-1.1, 2.5], [1.0, 6.52]], [[-1.9, 1.95], [-.50, 5.82]], [[-2.9, 1.3], [-1.75, 4.55]], [[-4.1, .7], [-3.0, 2.85]], [[-5.6, .28], [-4.7, 1.25]], [[-7.4, .06], [-7.2, .5]], [[-10, 0], [-10, 0]]];
const TIP = 12 / (SHAPE.length - 1);
function profile() { // крива для кожної міри закрученості + затінення всередині труби
  const out = new Float32Array(NU * NC * 4), L = norm([.55, .62]);
  for (let c = 0; c < NC; c++) {
    const k = c / (NC - 1), P = SHAPE.map(([a, b]) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]), pts = [];
    for (let i = 0; i < NU; i++) {
      const f = i / (NU - 1) * (P.length - 1), j = Math.min(P.length - 2, f | 0), t = f - j, q = o => P[clamp(j + o, 0, P.length - 1)];
      pts.push([0, 1].map(a => { const [p0, p1, p2, p3] = [q(-1)[a], q(0)[a], q(1)[a], q(2)[a]]; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); }));
    }
    const wall = pts.slice(1).map((p, i) => [pts[i], p]), blocked = (o, d) => wall.some(([a, b]) => { const ex = b[0] - a[0], ey = b[1] - a[1], D = d[0] * ey - d[1] * ex; if (Math.abs(D) < 1e-9) return false; const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / D, s = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / D; return t > .02 && s >= 0 && s <= 1; });
    for (let i = 0; i < NU; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(NU - 1, i + 1)], T = norm([b[0] - a[0], b[1] - a[1]]), n = [T[1], -T[0]], o = [pts[i][0] + n[0] * .06, pts[i][1] + n[1] * .06];
      let open = 0, lit = 0; if (!(i % 3)) { for (let r = 1; r < 12; r++) { const g = r / 12 * Math.PI, d = [Math.cos(g) * n[1] + Math.sin(g) * n[0], -Math.cos(g) * n[0] + Math.sin(g) * n[1]]; if (d[1] > -.35 && !blocked(o, d)) open += Math.sin(g); } for (let r = -2; r < 3; r++) { const g = r * .09, d = [L[0] * Math.cos(g) - L[1] * Math.sin(g), L[1] * Math.cos(g) + L[0] * Math.sin(g)]; if (!blocked(o, d)) lit += .2; } }
      out.set([...pts[i], open / 7.6, lit], (c * NU + i) * 4);
    }
    for (let i = 0; i < NU; i++) if (i % 3) { const a = i - i % 3, b = Math.min(NU - 1 - (NU - 1) % 3, a + 3), t = (i % 3) / 3; for (const e of [2, 3]) out[(c * NU + i) * 4 + e] = lerp(out[(c * NU + a) * 4 + e], out[(c * NU + b) * 4 + e], t); }
  }
  return out;
}
function petal() { // одна пелюстка: сітка 4 x 5, x упоперек, y від основи до краю
  const v = [], f = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) v.push(i / 1.5 - 1, j / 4);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; f.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } return [new Float32Array(v), new Uint16Array(f)];
}
function crowd() { // по 8 чисел на пелюстку: місце на хвилі, глибина, випадкові числа, рід, номер у квітці
  const q = random(24), a = [];
  for (let i = 0; i < N_FACE; i++) { const s = q(), near = q() < .42, z = near ? lerp(-.3, 2.7, q()) : lerp(-16, 6, Math.pow(q(), .58)); a.push(q(), z, s, q(), q() < (near ? .42 : .58) ? 0 : 1, 0, q(), q()); }
  for (let r = 0; r < N_ROSE; r++) { const p = (r + q() * .7) / N_ROSE, z = lerp(-9, 5, Math.pow(q(), .7)), s = q(), side = q() < .8 ? 2 : 3, w = q(); for (let i = 0; i < PER; i++) a.push(p, z, s, w, side, i, q(), q()); }
  for (let i = 0; i < N_SPRAY; i++) a.push(q(), lerp(-10, 4.4, Math.pow(q(), .65)), q(), q(), 4, 0, q(), q());
  for (let i = 0; i < N_SEA; i++) a.push(q(), Math.pow(q(), 1.4), q(), q(), 5, 0, q(), q());
  const n = a.length / 8, out = new Float32Array(a.length), order = [...Array(n).keys()]; // перемішати: слабкий телефон малює менше, але рівномірно
  for (let i = n - 1; i > 0; i--) { const j = q() * (i + 1) | 0;[order[i], order[j]] = [order[j], order[i]]; } order.forEach((from, i) => { for (let k = 0; k < 8; k++) out[i * 8 + k] = a[from * 8 + k]; }); return out;
}

const SWELL = GLSL + NOISE + `uniform sampler2D P;uniform float t,surge;uniform mat4 cam;uniform vec3 eye;
const float NEAR=2.2,SHO=9.;const float TAU=6.2831853,W=${(TAU / LOOP).toFixed(8)},TIP=${TIP.toFixed(6)};
float amp(float z){float a=z<0.?exp(-z*z/150.):exp(-z*z/SHO);return a*(.955+.045*sin(W*t))+.035*sin(z*.8-W*2.*t);}
float curl(float z){return clamp((z<0.?smoothstep(.18,.9,amp(z)):1.-smoothstep(.1,NEAR,z))*(.93+.035*sin(W*t+z*.35))+surge*.1,0.,1.);}
float claw(float z){float a=abs(sin(z*2.3+.35*sin(W*t+z)))*.55+abs(sin(z*5.1+1.+.3*sin(W*2.*t+z*2.)))*.45;return a*a*a;}
vec4 prof(float u,float c){vec2 q=vec2(u*${NU - 1}.,c*${NC - 1}.);ivec2 i=ivec2(floor(q));vec2 f=q-vec2(i);ivec2 m=ivec2(${NU - 1},${NC - 1});
  return mix(mix(texelFetch(P,min(i,m),0),texelFetch(P,min(i+ivec2(1,0),m),0),f.x),mix(texelFetch(P,min(i+ivec2(0,1),m),0),texelFetch(P,min(i+ivec2(1,1),m),0),f.x),f.y);}
float sea(vec2 p){return .10*sin(p.x*.9-W*3.*t+p.y*.5)+.07*sin(p.y*1.3+W*2.*t-p.x*.4)+.05*sin(p.x*2.1+p.y*1.7-W*5.*t);}
vec3 at(float u,float z,out vec2 sh){float a=amp(z);vec4 p=prof(u,curl(z));sh=p.zw;float k=mix(.42,1.,a),h=mix(.22,1.,a);float flat_=1.-smoothstep(.0,.9,p.y*h);
  float tip=(u-TIP)/.030,fing=exp(-tip*tip)*claw(z)*a*a;p.xy+=vec2(.62,-.95)*fing*(.9+.12*sin(W*3.*t+z*4.));
  return vec3(p.x*k-.055*z*z*(z<0.?.75:1.7)+.10*sin(z*1.7+W*t)*smoothstep(1.,4.,p.y),p.y*h*(1.+surge*.05)+sea(vec2(p.x,z))*flat_+.10*sin(u*34.+z*2.1-W*4.*t)*(1.-flat_)*.6,z);}
`;
const LIGHT = `uniform vec3 moon,orb,dark,mid,pale,lamp;
vec3 tone(vec3 c){c=max(c,0.);c=c*(1.+c*.30)/(1.+c*.92);return pow(c,vec3(1./2.05));}
vec3 haze(vec3 c,float d){return mix(c,vec3(.012,.006,.020),1.-exp(-pow(max(d-9.,0.)*.042,1.5)));}`;
const VS_PETAL = SWELL + `layout(location=0) in vec2 a;layout(location=1) in vec4 b;layout(location=2) in vec4 d;
uniform vec4 wind[8];uniform vec3 lamp;uniform float ratio;out vec3 wp,nn;out vec4 q;out vec3 sh;flat out vec4 id;
mat3 turn(vec3 k,float a){k=normalize(k);float c=cos(a),s=sin(a),o=1.-c;return mat3(c+k.x*k.x*o,k.y*k.x*o+k.z*s,k.z*k.x*o-k.y*s,k.x*k.y*o-k.z*s,c+k.y*k.y*o,k.z*k.y*o+k.x*s,k.x*k.z*o+k.y*s,k.y*k.z*o-k.x*s,c+k.z*k.z*o);}
void main(){
  float kind=d.x,z=b.y,rose=step(1.5,kind)*step(kind,3.5),size=mix(.22,.43,b.w*b.w),life=1.,foam=0.;vec2 s2=vec2(1.);vec3 c;mat3 R;vec3 T,Z,N;float s1=b.z*TAU,cup=.34+.3*d.z;
  if(kind<3.5){                                    // біжить поверхнею хвилі до гребеня
    bool front=kind<.5||(kind>1.5&&kind<2.5);float ph=fract(b.x+t/${LOOP}.),len=pow(ph,.74);
    z+=.35*sin(W*t+s1)*ph;float u=front?mix(.10,TIP+.004,len):mix(.955,TIP-.004,len),e=front?.006:-.006;
    vec2 s3;c=at(u,z,s2);T=normalize(at(u+e,z,s3)-c);Z=normalize(at(u,z+.06,s3)-c);N=normalize(cross(Z,T))*(front?-1.:1.);
    life=smoothstep(0.,.05,ph);foam=smoothstep(.80,1.,ph+.10*(d.w-.5))*smoothstep(.25,.75,amp(z));size*=mix(1.,.80,foam);
    float lift=foam*(.10+.5*d.z*d.z)*claw(z)*1.5;c+=N*(.03+.05*d.w+lift*.35)+T*lift*1.1-vec3(0,lift*lift*.9,0);
    R=mat3(Z,T,N)*turn(vec3(0,0,1),(b.w-.5)*2.2+.25*sin(W*3.*t+s1))*turn(vec3(1,0,0),.42+.35*(d.z-.5)+.16*sin(W*(3.+floor(d.w*3.))*t+s1)+foam*.5*d.w);
  }else if(kind<4.5){                              // бризки: зірвались із краю й летять
    float n=2.+floor(b.w*2.99),ph=fract(b.x+t*n/${LOOP}.),T0=${LOOP}./n,tm=ph*T0,far=step(.86,d.w);vec2 s3;c=at(TIP,z,s2);vec3 v=vec3(1.1+1.9*d.z,.9*d.w-.15+far*1.5,.7*(d.z-.5)+far*(1.6*d.z));
    float drag=(1.-exp(-tm*.55))/.55;c+=v*drag+vec3(.25*sin(tm*1.7+s1),-.17*tm*tm*(1.-.72*far),.25*cos(tm*1.3+s1))*smoothstep(0.,1.,tm)+vec3(0,.12*claw(z),0);
    life=smoothstep(0.,.04,ph)*smoothstep(1.,.86,ph)*smoothstep(.35,.7,amp(z));if(c.y<.05)life*=smoothstep(-.25,.05,c.y);foam=1.-.55*smoothstep(0.,.5,ph)*step(.35,d.z);size*=mix(.42,.85,d.z*d.z);s2=vec2(1.);
    R=turn(vec3(sin(s1),cos(s1*3.),sin(s1*2.)),s1+W*(4.+floor(d.w*7.))*n*.5*t*2.);T=R[1];Z=R[0];N=R[2];
  }else{                                           // розсипані на воді
    float far=b.y;z=mix(8.5,-26.,far);float x=mix(-3.,3.,b.x)*(3.+far*5.)+3.2;c=vec3(x,0,z);c.y=sea(c.xz)+.03;c.x+=.12*sin(W*t+s1);c.z+=.1*cos(W*t+s1);life=smoothstep(.9,2.4,x+.055*z*z*.9*step(z,0.)-1.*step(0.,-z)*0.+(1.-amp(z))*4.);
    R=mat3(vec3(1,0,0),vec3(0,0,-1),vec3(0,1,0))*turn(vec3(0,0,1),s1+.3*sin(W*t+s1))*turn(vec3(1,0,0),.12+.1*sin(W*2.*t+s1));size*=.8+far*.8;life*=smoothstep(.7,1.3,length(c.xz-lamp.xz));s2=vec2(1.);T=R[1];Z=R[0];N=R[2];
  }
  float w=a.x,h=a.y,out_=pow(sin(3.14159*pow(h,.72)*.93+.10),.62);vec3 p=vec3(w*.50*out_,h-.45+.07*(1.-abs(w))*step(.99,h)*-1.,cup*(w*w*out_*.42+h*h*.32)-.06*sin(h*3.1));vec3 e1=vec3(out_*.5,0,cup*w*out_*.84),e2=vec3(.02,1,cup*h*.64);
  if(rose>.5){                                     // пелюстка квітки: спіраль від бутона до краю
    float i=d.y,k=(i+.5)/${PER}.,ang=i*2.39996+s1,open=mix(.10,1.24,pow(k,1.25)),L=mix(.42,.86,pow(k,.7)),wd=mix(.62,1.12,k);float hb=h*L;float bend=open*(.35+.95*h)+.55*h*h*h*k;
    float r=.05+.10*k+hb*sin(bend)*.86,y=hb*cos(bend*.86)-.10*k;float g=ang+w*wd*mix(1.15,.72,k)*out_;p=vec3(cos(g)*(r+.03*w*w),sin(g)*(r+.03*w*w),y);vec3 rad=vec3(cos(g),sin(g),0);e1=vec3(-sin(g),cos(g),0)*(r+.1);e2=vec3(rad.xy*sin(bend+.4),cos(bend+.4));
    float ph=fract(b.x+t/${LOOP}.);R=mat3(Z,T,N)*turn(vec3(sin(s1),cos(s1),0),.35+.12*sin(W*2.*t+s1));size=mix(.40,.62,b.w)*mix(.7,1.,smoothstep(0.,.3,ph));foam*=.7;cup=1.-k;life*=smoothstep(1.,.965,ph);
  }
  // вітер від пальця: піднімає й перевертає пелюстки
  vec4 clip=cam*vec4(c,1.);vec2 scr=clip.xy/clip.w;float push=0.;vec3 go=vec3(0);for(int i=0;i<8;i++){vec2 r=(scr-wind[i].xy)*vec2(ratio,1.);float g=wind[i].w*exp(-dot(r,r)/(wind[i].z*wind[i].z));push+=g;go+=vec3(normalize(r+1e-4),0)*g;}
  if(push>.004&&rose<.5){push=min(push,1.4);R=turn(vec3(sin(s1),cos(s1),.4),push*(3.+4.*d.z))*R;c+=N*push*(.5+1.5*d.z)+go*(.5+.7*d.w)+vec3(0,.25,.5)*push;}else if(rose>.5)c+=N*min(push,1.)*.35;
  p*=size*life;wp=c+R*p;nn=normalize(R*cross(e1,e2));q=vec4(w,h,foam,cup);id=vec4(b.z,d.z,d.w,kind+rose*10.);sh=vec3(s2,push);
  gl_Position=cam*vec4(wp,1.);if(life<.01)gl_Position=vec4(2,2,2,1);
}`;
const FS_PETAL = GLSL + NOISE + LIGHT + `uniform vec3 eye;uniform float t;in vec3 wp,nn;in vec4 q;in vec3 sh;flat in vec4 id;out vec4 o;
void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;float d=length(eye-wp),ao=clamp(sh.x,0.,1.),lit=sh.y;bool rose=id.w>9.;float stripe=id.w<.5?smoothstep(.45,.8,sin(wp.z*4.2+.5*sin(wp.z*1.3))*.5+.5):0.;
  float hue=id.x*.5+id.y*.5,foam=q.z;vec3 base=mix(dark,mid,.10+.62*q.y*q.y+.38*hue);base=mix(base,pale,clamp(foam*(.30+.62*id.z)*(.35+.65*max(lit,ao))+stripe*.42+.16*pow(q.y,6.)+step(.965,id.y)*.7,0.,1.));
  if(rose)base=mix(mix(dark*.8,mid,pow(q.y,1.5)*.85+.15*hue),pale,.16*pow(q.y,5.)+.75*foam+step(.84,id.x)*.55);
  base*=(.90+.10*sin(q.x*17.+q.y*3.))*mix(.30,1.12,smoothstep(0.,.75,q.y))*(.62+.55*fract(id.x*7.3+id.z));
  float dl=dot(n,moon),front=max(dl,0.),through=max(-dl,0.);vec3 H=normalize(moon+V);
  vec3 M=vec3(1.,.90,.80)*2.2,c=base*(vec3(.030,.036,.085)*(.45+.55*n.y)*(.10+.90*ao)+.020*vec3(.9,.2,.3)*ao);
  c+=base*M*front*lit*(.25+.75*ao);c+=pow(base,vec3(1.35))*M*1.05*(through*.9+.16)*mix(lit,1.,foam*.55+.10)*(.30+.70*ao);
  vec3 K=normalize(vec3(.55,.35,.75));c+=base*vec3(.62,.62,.95)*.26*pow(max(dot(n,K),0.),1.5)*(.08+.92*ao*ao);                       // м'яке світло збоку, щоб читалась форма
  c+=pow(max(dot(n,H),0.),26.)*vec3(1.,.92,.9)*.42*lit*ao;float rim=pow(1.-max(dot(n,V),0.),3.);c+=mix(base,vec3(1.,.8,.85),.35)*rim*.50*(.15+.85*lit)*ao;
  vec3 l=lamp-wp;float r2=dot(l,l);c+=base*vec3(1.,.50,.16)*7.*(.35+.65*max(dot(n,normalize(l)),0.))/(1.+r2*2.2);
  c+=sh.z*base*.5;c=tone(haze(c,d));o=vec4(max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.12),0.),1);}`;
const VS_BASE = SWELL + `layout(location=0) in vec2 a;out vec3 wp;out vec3 sh;void main(){vec2 s;vec3 c=at(a.x,a.y,s),x;vec2 r;vec3 T=at(a.x+.006,a.y,r)-c,Z=at(a.x,a.y+.06,r)-c;x=normalize(cross(Z,T));c+=x*.05;wp=c;sh=vec3(s,a.x);gl_Position=cam*vec4(c,1);}`;
const FS_BASE = GLSL + NOISE + LIGHT + `const float TIP=${TIP.toFixed(6)};uniform float t;uniform vec3 eye;in vec3 wp;in vec3 sh;out vec4 o;void main(){float d=length(eye-wp);vec3 c=vec3(0);float side=sh.z<TIP?1.:-1.;vec2 g=vec2(wp.z*3.1,sh.z*56.-side*t/${LOOP}.*28.);float row=floor(g.y);g.x+=.5*mod(row,2.)+h1(vec2(row,3.))*.3;vec2 f=fract(g)-vec2(.5,0.);f.y=side>0.?f.y:1.-f.y;float hu=h1(vec2(floor(g.x),mod(row,56.))),e=smoothstep(1.05,.25,length(f*vec2(1.9,.95)));if(wp.y<.16+.12*hu)discard;
  c=mid*.020*smoothstep(1.,4.5,wp.y)+mix(dark*.25,mix(dark,mid,.25+.5*hu),e*(.35+.65*f.y))*(.02+.10*sh.x+.55*sh.y*sh.x);c+=mid*.10*sh.y*smoothstep(.40,.545,sh.z)*smoothstep(.70,.545,sh.z);o=vec4(tone(haze(c,d)),1);}`;
const FS_SKY = GLSL + NOISE + LIGHT + `in vec2 uv;uniform mat3 view;uniform vec2 tn;uniform vec3 eye;uniform float t;out vec4 o;const float W=${(TAU / LOOP).toFixed(8)};
float sea(vec2 p){return .10*sin(p.x*.9-W*3.*t+p.y*.5)+.07*sin(p.y*1.3+W*2.*t-p.x*.4)+.05*sin(p.x*2.1+p.y*1.7-W*5.*t);}
vec3 sky(vec3 r,float stars){float h=max(r.y,0.);vec3 c=mix(vec3(.040,.013,.030),vec3(.0032,.0045,.017),1.-exp(-h*6.));c=mix(c,vec3(.0010,.0016,.0065),smoothstep(.12,.55,h));float m=acos(clamp(dot(r,orb),-1.,1.));
  c+=vec3(1.,.40,.42)*.024*exp(-m*7.)+vec3(1.,.72,.52)*.15*exp(-m*24.);
  vec2 cl=r.xz/(h+.16)*1.1;float f=fbm(cl*vec2(.8,1.5)+vec2(sin(W*t)*.10,3.));c=mix(c,c*.45+vec3(.10,.050,.075)*(.06+1.5*exp(-m*6.)),smoothstep(.50,.86,f)*smoothstep(.02,.16,h)*.8);
  const float R=.082;if(m<R*1.06){vec3 X=normalize(cross(vec3(0,1,0),orb)),Y=cross(orb,X);vec2 p=vec2(dot(r,X),dot(r,Y))/R;float k=smoothstep(R*1.02,R*.97,m),b=fbm(p*1.7+7.),z=sqrt(max(1.-dot(p,p),0.));c=mix(c,vec3(.92,.70,.50)*(.70+.30*z)*(1.-.55*smoothstep(.36,.66,b)),k);}
  if(stars>0.){vec2 g=vec2(atan(r.x,-r.z),r.y)*70.,i=floor(g);float s=h1(i+4.);vec2 q=fract(g)-.5-(vec2(h1(i+9.),h1(i+2.))-.5)*.6;c+=step(.90,s)*smoothstep(.20,.0,length(q))*(.35+.65*h1(i+1.))*(.65+.35*sin(W*floor(3.+s*90.-81.)*t+s*99.))*vec3(.85,.9,1.)*1.1*smoothstep(.12,.4,h)*smoothstep(.13,.25,m);}
  return c;}
void main(){vec3 r=normalize(view*vec3((uv*2.-1.)*tn,-1.)),c;if(r.y>-.004)c=sky(r,1.);else{float d=-eye.y/r.y;vec2 p=eye.xz+r.xz*d;float e=.05+d*.004,f=exp(-d*.018);vec3 n=normalize(vec3(-(sea(p+vec2(e,0))-sea(p-vec2(e,0)))/e*.5,1.,-(sea(p+vec2(0,e))-sea(p-vec2(0,e)))/e*.5));
    vec2 w=p*vec2(2.6,4.2);float a=fbm(w+vec2(W*0.,0.)+.6*vec2(sin(W*2.*t+p.y),cos(W*2.*t+p.x)));n=normalize(n+vec3((a-.5)*.55,0,(fbm(w.yx*1.1+5.)-.5)*.55)*f);vec3 R=reflect(r,n);R.y=abs(R.y)+.02;float F=.05+.95*pow(1.-max(dot(-r,n),0.),4.);c=sky(normalize(R),0.)*F*1.15+dark*.006+vec3(.0010,.0016,.0050);
    float g=pow(max(dot(normalize(R),orb),0.),150.);c+=vec3(1.,.70,.48)*g*.75;c=haze(c,min(d,40.));vec3 l=lamp-vec3(p.x,0,p.y);c+=vec3(1.,.48,.15)*.55/(1.+dot(l,l)*3.);}
  o=vec4(tone(c),1);}`;
const VS_BOAT = GLSL + `layout(location=0) in vec3 a;layout(location=1) in vec3 b;uniform mat4 cam;uniform mat3 rock;uniform vec3 lamp;out vec3 wp,nn;void main(){wp=lamp-vec3(0,.33,0)+rock*a*.95;nn=rock*b;gl_Position=cam*vec4(wp,1);}`;
const FS_BOAT = GLSL + LIGHT + `uniform vec3 eye;in vec3 wp,nn;out vec4 o;void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;vec3 l=lamp-wp;vec3 c=vec3(.95,.93,.90)*(.10+.42*max(dot(n,normalize(vec3(.5,.5,.7))),0.)+1.2*max(dot(n,moon),0.)+.5*max(dot(-n,moon),0.))+vec3(1.,.55,.20)*.55/(.6+dot(l,l)*4.);o=vec4(tone(c),1);}`;
const VS_GLOW = GLSL + `uniform mat4 cam;uniform vec3 lamp;uniform float ratio,r;out vec2 p;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=cam*vec4(lamp,1);gl_Position.xy+=p*r*vec2(1./ratio,1.);}`;
const FS_GLOW = GLSL + `in vec2 p;uniform float f;out vec4 o;void main(){float d=length(p);o=vec4((vec3(1.,.55,.2)*exp(-d*4.5)*.55+vec3(1.,.85,.55)*smoothstep(.10,.03,d))*f*smoothstep(1.,.6,d),0);}`;

let pr, vaoP, vaoB, vaoS, nB, nS, count, tex, tint = 0, col = TINTS[0].slice(1).map(c => c.slice());
const look = { yaw: 0, pitch: 0 }, want = { yaw: 0, pitch: 0 }, wind = Array.from({ length: 8 }, () => [9, 9, .1, 0]); let wi = 0, surge = 0, hold = 0;
function build(K) {
  const { gl } = K, buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  pr = { petal: K.program(VS_PETAL, FS_PETAL), base: K.program(VS_BASE, FS_BASE), sky: K.program(VS_FULL, FS_SKY), boat: K.program(VS_BOAT, FS_BOAT), glow: K.program(VS_GLOW, FS_GLOW) };
  tex = K.texture(NU, NC, profile(), { f: gl.RGBA32F });
  const [v, f] = petal(), c = crowd(); count = c.length / 8; vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP); buf(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(f, gl.ELEMENT_ARRAY_BUFFER); buf(c);
  for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
  const g = [], gi = [], nx = 110, nz = 64; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) g.push(i / nx * .99, lerp(-21, 7, j / nz)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; gi.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  vaoB = gl.createVertexArray(); gl.bindVertexArray(vaoB); buf(new Float32Array(g)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(new Uint16Array(gi), gl.ELEMENT_ARRAY_BUFFER); nB = gi.length;
  // паперовий човник
  const A = [-.62, .34, 0], B = [.62, .34, 0], C = [-.30, 0, 0], D = [.30, 0, 0], T = [0, .62, 0], m = s => [[-.02, .20, .20 * s], [-.34, .02, .02 * s], [.34, .02, .02 * s]], tri = [];
  for (const s of [-1, 1]) { const [, , ] = m(s), P = [-.26, .20, .17 * s], Q = [.26, .20, .17 * s]; tri.push([A, C, P], [C, D, P], [D, Q, P], [D, B, Q]); } tri.push([[-.26, .16, .02], [.26, .16, .02], T], [[0, .16, -.12], [0, .16, .12], T]);
  const bo = []; for (const [p, q, r] of tri) { const n = norm(cross(q.map((x, i) => x - p[i]), r.map((x, i) => x - p[i]))); for (const x of [p, q, r]) bo.push(...x, ...n); }
  vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS); buf(new Float32Array(bo)); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } nS = bo.length / 6; gl.bindVertexArray(null);
}
function camera(K, t) {
  const w = TAU / LOOP * t, wide = K.aspect > 1, yaw = .42 + look.yaw + .025 * Math.sin(w), pitch = .015 + look.pitch, R = wide ? 16 : 19, at = wide ? [2.0, 3.0, 0] : [1.95, 4.0, 0], fov = wide ? .60 : .74;
  const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch) - .17, Math.cos(yaw) * Math.cos(pitch)], eye = at.map((a, i) => a + dir[i] * R); eye[1] = Math.max(.55, eye[1] + .06 * Math.sin(w * 2));
  const Z = norm(eye.map((e, i) => e - at[i])), X = norm(cross([0, 1, 0], Z)), Y = cross(Z, X), ty = Math.tan(fov / 2), tx = ty * K.aspect, zn = .3, zf = 90, tr = [X, Y, Z].map(a => -dot(a, eye)), M = [];
  for (let i = 0; i < 4; i++) { const g = i < 3 ? [X[i], Y[i], Z[i]] : tr; M.push(g[0] / tx, g[1] / ty, g[2] * (zf + zn) / (zn - zf) + (i === 3 ? 2 * zn * zf / (zn - zf) : 0), -g[2]); }
  return { eye, M, view: [...X, ...Y, ...Z], tn: [tx, ty] };
}
function frame(K, t, dt) {
  const { gl } = K, k = 1 - Math.exp(-dt * 5), w = TAU / LOOP * t; for (const i in want) look[i] += (want[i] - look[i]) * k; if (!K.held) for (const i in want) want[i] *= Math.exp(-dt * .5);
  surge += ((K.held && hold > .35 ? 1 : 0) - surge) * (1 - Math.exp(-dt * (K.held ? 1.2 : 3))); if (K.held) hold += dt; for (const a of wind) a[3] *= Math.exp(-dt * 1.5), a[2] += dt * .10;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) col[i][j] += (TINTS[tint][i + 1][j] - col[i][j]) * (1 - Math.exp(-dt * 2.5));
  const c = camera(K, t), moon = norm([.42, .52, -.75]), orb = norm(K.aspect > 1 ? [-.15, .215, -1] : [-.33, .235, -1]), lamp = [4.5 + .10 * Math.sin(w), .36 + .10 * Math.sin(w * 2 + 1), 3.0 + .08 * Math.cos(w)], ra = .10 * Math.sin(w * 2 + .5), rb = .5 + .08 * Math.sin(w), cs = Math.cos, sn = Math.sin;
  const use = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.cam, false, c.M); gl.uniform3fv(u.eye, c.eye); gl.uniform1f(u.t, t); gl.uniform1f(u.surge, surge); gl.uniform3fv(u.moon, moon); gl.uniform3fv(u.orb, orb); gl.uniform3fv(u.lamp, lamp); gl.uniform3fv(u.dark, col[0]); gl.uniform3fv(u.mid, col[1]); gl.uniform3fv(u.pale, col[2]); gl.uniform1f(u.ratio, K.aspect); K.bind(p, 'P', 1, tex); return u; };
  K.scene(); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); let u = use(pr.sky); gl.uniformMatrix3fv(u.view, false, c.view); gl.uniform2fv(u.tn, c.tn); K.full(); gl.enable(gl.DEPTH_TEST);
  use(pr.base); gl.bindVertexArray(vaoB); gl.drawElements(gl.TRIANGLES, nB, gl.UNSIGNED_SHORT, 0);
  u = use(pr.boat); gl.uniformMatrix3fv(u.rock, false, [cs(rb), sn(ra), -sn(rb), -sn(ra), cs(ra), 0, sn(rb), 0, cs(rb)]); gl.bindVertexArray(vaoS); gl.drawArrays(gl.TRIANGLES, 0, nS);
  u = use(pr.petal); gl.uniform4fv(u.wind, wind.flat()); gl.bindVertexArray(vaoP); gl.drawElementsInstanced(gl.TRIANGLES, 72, gl.UNSIGNED_SHORT, 0, count * (1 - .14 * K.tier) | 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); u = use(pr.glow); gl.uniform1f(u.r, .13); gl.uniform1f(u.f, .9 + .1 * sn(w * 7) * cs(w * 5)); gl.bindVertexArray(K.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.bindVertexArray(null);
}
const gust = (p, f, r = .16) => { wind[wi++ % 8] = [...p, r, f]; };
const scene = {
  code: [profile, petal, crowd, camera, frame], focus: [.55, .42], glow: .20, file: 'hvylia.png', init: build, frame,
  down(K, p) { hold = 0; gust(p, .9); }, up(K, p, d) { if (hold > .8) { for (let i = 0; i < 5; i++) gust([p[0] + (i - 2) * .32, p[1] + .18 * Math.cos(i * 2)], 1.1, .26); } hold = 0; },
  move(K, p, dx, dy) { want.yaw = clamp(want.yaw - dx * .9, -.55, .42); want.pitch = clamp(want.pitch + dy * .5, -.02, .3); const l = scene.last; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > .09) { gust(p, .7, .13); scene.last = p; } },
  key(K, k) { if (k === 'ArrowLeft') want.yaw = clamp(want.yaw + .12, -.55, .42); else if (k === 'ArrowRight') want.yaw = clamp(want.yaw - .12, -.55, .42); else if (k === ' ' || k === 'Enter') gust([Math.random() - .5, Math.random() * .8 - .2], 1, .25); else return false; return true; },
  color(K) { tint = (tint + 1) % TINTS.length; K.say(TINTS[tint][0] + ' хвиля'); show(); try { localStorage['hvylia-color'] = tint; } catch {} }
};
const show = () => { document.getElementById('dot').style.background = `rgb(${TINTS[tint][2].map(x => Math.sqrt(x) * 255 | 0)})`; };
const asked = +(new URLSearchParams(location.search).get('kolir') ?? (() => { try { return localStorage['hvylia-color'] || 0; } catch { return 0; } })()); if (TINTS[asked]) { tint = asked; col = TINTS[asked].slice(1).map(c => c.slice()); }
show(); Kod(scene);
