/* Дві руки. Пальці тягнуться один до одного, між ними пробігає іскра, і від неї мармуром розходяться золоті тріщини,
   а на всі боки ростуть лози й розквітають троянди. Рух рахується з часу t, тож за LOOP секунд замикається. */
'use strict';
const LOOP = 22, PER = 18, REACH = 34, TOUCH = .24, MINE = 30; // MINE: троянди, які садить палець
const TINTS = [['Червоні', [.30, .002, .012], [.88, .020, .055], [1, .34, .38]], ['Рожеві', [.42, .02, .11], [.96, .24, .40], [1, .74, .80]], ['Білі', [.34, .22, .22], [.94, .82, .78], [1, .97, .93]], ['Сині', [.01, .02, .26], [.06, .16, .92], [.42, .62, 1]], ['Золоті', [.40, .08, .004], [1, .42, .05], [1, .80, .42]]];
const ARM = 33 * Math.PI / 180, ALONG = [[Math.cos(ARM), Math.sin(ARM), 0], [-Math.cos(ARM), -Math.sin(ARM), 0]];
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), turned = (v, a, g) => { const c = Math.cos(g), s = Math.sin(g), x = cross(a, v), d = dot(a, v) * (1 - c); return v.map((q, i) => q * c + x[i] * s + a[i] * d); };
let hands, vines, roses, leaves, pr, go, tint = 0, col = TINTS[0].slice(1).map(c => c.slice());

function unpack() { // руки: точки у млявій позі й у дотику, нормалі, затінення, трикутники
  const b = Uint8Array.from(atob(window.HANDS), c => c.charCodeAt(0)).buffer, [nv, nf, n0, S] = new Uint32Array(b, 0, 4); let o = 16;
  const A = new Int16Array(b, o, nv * 3), B = new Int16Array(b, o += nv * 6, nv * 3), NA = new Int8Array(b, o += nv * 6, nv * 3), NB = new Int8Array(b, o += nv * 3, nv * 3), ao = new Uint8Array(b, o += nv * 3, nv); o += nv; o += -o & 3;
  const F = nv < 65536 ? new Uint16Array(b, o, nf * 3) : new Uint32Array(b, o, nf * 3); window.HANDS = null; return { A, B, NA, NB, ao, F, nv, nf, n0, S: S / 32767 };
}
function growPaths(h) { // дороги, якими ростимуть лози: від іскри на всі боки та навколо рук
  const q = random(11), out = [];
  for (let i = 0; i < 30; i++) {
    let g = i * 2.39996 + q() * .5; const away = a => Math.abs(Math.atan2(Math.sin(g - a), Math.cos(g - a))); for (const a of [ARM, ARM + Math.PI]) if (away(a) < .42) g = a + (Math.sin(g - a) < 0 ? -1 : 1) * (.45 + .25 * q());
    let d = norm([Math.cos(g), Math.sin(g) * 1.15, Math.min(away(ARM), away(ARM + Math.PI)) < .85 ? -.35 - .5 * q() : (q() - .4) * .8]), x = [0, 0, 0]; const up = Math.abs(Math.sin(g)), L = lerp(9, 27, up * q() ** .45) + 2, P = [], bend = (q() - .5) * .22, f = 2 + 3 * q(), s = q() * 9, n = Math.ceil(L / .45);
    for (let j = 0; j <= n; j++) { const k = j / n; P.push(x); d = norm(turned(d, [0, 0, 1], bend * (.4 + 1.8 * k * k) + .13 * Math.sin(k * f * 4 + s))); d = norm(add(d, [0, -.012, .035 * Math.sin(k * 9 + s * 2) - x[2] * .004])); x = add(x, d, .45); }
    out.push({ P, hand: -1, a0: 0 });
  }
  for (const s of [0, 1]) { // лоза обвиває руку: шукаємо шкіру навколо осі
    const e = ALONG[s].map(v => -v), pts = []; for (let i = s ? h.n0 : 0; i < (s ? h.nv : h.n0); i++) { const v = [0, 1, 2].map(k => h.B[i * 3 + k] * h.S), l = dot(v, e); if (l > 9 && l < 40) pts.push([l, v]); }
    const slab = Array.from({ length: 32 }, (_, i) => { const near = pts.filter(p => Math.abs(p[0] - 9 - i) < .9).map(p => p[1]), c = near.reduce((a, b) => add(a, b), [0, 0, 0]).map(v => v / Math.max(1, near.length)); return { near, c }; });
    for (const [g0, w] of [[.5, .30], [2.9, .26], [4.6, -.24]]) { const P = [], sx = norm(cross(e, [0, 0, 1])), sy = cross(e, sx); let r = 0; for (let j = 0; j < 72; j++) { const i = Math.min(30, j * .44), S = slab[i | 0], S2 = slab[(i | 0) + 1], c = S.c.map((v, k) => lerp(v, S2.c[k], i % 1)), g = g0 + i * w, d = add(sx.map(v => v * Math.cos(g)), sy, Math.sin(g)); let m = 0; for (const v of S.near) { const u = add(v, S.c, -1), l = Math.hypot(...u), t = dot(u, d) / (l + 1e-6); if (t > .95 && l < 4.7) m = Math.max(m, l * t); } r = j ? lerp(r, m || r, .3) : m || 2.4; P.push(add(c, d, r + .22)); } out.push({ P, hand: s, a0: 9 }); }
  }
  return out;
}
function plant(paths) { // трубочки лоз, листя й троянди на них
  const q = random(5), pos = [], nor = [], inf = [], tri = [], bloom = [], leaf = [], SIDES = 5;
  for (const { P, hand, a0 } of paths) {
    const n = P.length, T = P.map((p, i) => norm(add(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)], -1))); let X = norm(cross(T[0], Math.abs(T[0][2]) < .9 ? [0, 0, 1] : [1, 0, 0])), a = a0, turnLeaf = q() * 6; const thick = .15 + .10 * q(), free = hand < 0;
    P.forEach((p, i) => { X = norm(add(X, T[i], -dot(X, T[i]))); const Y = cross(T[i], X), base = pos.length / 3, k = i / (n - 1); if (i) a += Math.hypot(...add(p, P[i - 1], -1)); const r = thick * (1 - .65 * k) * (free ? smooth(0, 5, a) * .8 + .2 : 1);
      for (let j = 0; j < SIDES; j++) { const g = j / SIDES * TAU, d = add(X.map(v => v * Math.cos(g)), Y, Math.sin(g)); pos.push(...p); nor.push(...d); inf.push(a, r, hand, k); if (i) { const b = base - SIDES, j2 = (j + 1) % SIDES; tri.push(b + j, b + j2, base + j, b + j2, base + j2, base + j); } }
      const out = () => { const g = q() * TAU, d = add(X.map(v => v * Math.cos(g)), Y, Math.sin(g)); return norm(free ? add(add(d, [0, 0, 1], 1.1 + q()), p, .03) : add(p, slabAxis(p, hand), -1)); };
      if (a > (free ? 3.8 : 10) && i % 3 === 1 && q() < .72) { turnLeaf += 2.4; const d = add(X.map(v => v * Math.cos(turnLeaf)), Y, Math.sin(turnLeaf)); leaf.push([...p, a, ...norm(add(d, T[i], .5)), .85 + 1.1 * q(), ...norm(add([0, 0, 1], d, .3 * q())), hand, q()]); }
      if (i === n - 1 || (a > (free ? 4.6 : 15) && i % (free ? 7 : 9) === 4 && q() < (free ? .80 : .62))) { const N = out(), size = (i === n - 1 ? 1.9 : 1.15) + 1.25 * q() * q(); bloom.push({ p: add(p, N, .25), n: N, size: size * (free ? 1 : .8), a, hand, seed: q(), pale: q() < .16 ? 1 : 0, late: q() }); } });
  }
  return { vines: { pos: new Float32Array(pos), nor: new Float32Array(nor), inf: new Float32Array(inf), tri: new Uint16Array(tri) }, bloom, leaf: new Float32Array(leaf.flat()), nLeaf: leaf.length };
}
const slabAxis = (p, s) => { const e = ALONG[s].map(v => -v), l = dot(p, e); return e.map(v => v * l); };
/* розклад: наближення, дотик, ріст, цвітіння, вітер */
const front = p => REACH * (1 - (1 - clamp((p - TOUCH) / .27)) ** 1.7), birth = a => TOUCH + .27 * (1 - (1 - clamp(a / REACH, 0, .995)) ** (1 / 1.7));
const story = t => { const p = (t / LOOP % 1 + 1) % 1, after = p - TOUCH; return { p, wake: smooth(.03, .20, p) * (1 - smooth(.89, .995, p)), gap: 3.6 * (1 - smooth(.05, .235, p) * (1 - smooth(.86, .985, p))), grown: front(p), fade: smooth(.80, .93, p), crack: 50 * smooth(TOUCH, .46, p), cool: smooth(.36, .60, p) * .72 + .28 * smooth(.82, .97, p),
  spark: (.10 * smooth(0, .05, p) + .75 * smooth(.10, .23, p) ** 2) * (p < TOUCH ? .6 + .4 * Math.sin(t * 41) * Math.sin(t * 23) : 1) * (1 - smooth(.80, .92, p)) + .35 * (after > 0 ? Math.sin(after * 3.2) ** 2 : 0) * (1 - smooth(.76, .9, p)) + (after > 0 ? 3.4 * Math.exp(-after * 42) : 0) }; };

const LIGHT = `uniform vec3 dark,mid,pale,key,eye,S,D;uniform float fire,hot;vec3 tone(vec3 c){c=max(c,0.);c=c*(1.+c*.30)/(1.+c*.92);return pow(c,vec3(1./2.05));}
vec3 gold(vec3 p,vec3 n,float wrap){vec3 l=S-p,m=D-p;float a=dot(l,l),b=dot(m,m);return vec3(1.,.55,.20)*(fire*34./(5.+a)*max((dot(n,l)/sqrt(a)+wrap)/(1.+wrap),0.)+hot*24./(4.+b)*max((dot(n,m)/sqrt(b)+wrap)/(1.+wrap),0.));}
float shade(highp sampler2DShadow Z,vec3 q){float s=0.;for(int i=0;i<4;i++)s+=texture(Z,q+vec3((vec2(i&1,i>>1)-.5)*.0020,-.0020));return s*.25;}
`;
const VS_HAND = GLSL + `layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec3 na;layout(location=3) in vec3 nb;layout(location=4) in float ao;uniform mat4 cam,sun,H[2];uniform float wake;uniform int n0;out vec3 wp,nn,rp,sp;out float occ;
void main(){int h=gl_VertexID<n0?0:1;vec3 p=mix(a,b,wake)*64.;wp=(H[h]*vec4(p,1)).xyz;nn=mat3(H[h])*mix(na,nb,wake);rp=b*64.+float(h)*90.;occ=ao;sp=(sun*vec4(wp+normalize(nn)*.10,1)).xyz*.5+.5;gl_Position=cam*vec4(wp,1);
#ifdef DARK
gl_Position=sun*vec4(wp,1);
#endif
}`;
const FS_HAND = GLSL + NOISE + LIGHT + `uniform highp sampler2DShadow Z;uniform float crack,cool;in vec3 wp,nn,rp,sp;in float occ;out vec4 o;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float seam(vec3 x){vec3 p=floor(x-.5),f=x-p;float a=9.,b=9.;for(int i=0;i<27;i++){vec3 g=vec3(i%3,(i/3)%3,i/9)-.0,r=g+h3(p+g)*.9-f;float d=dot(r,r);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
float n3(vec3 p){return (ns(p.xy+p.z*.7)+ns(p.yz+3.+p.x*.6)+ns(p.zx+7.-p.y*.5))/3.;}
void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;float sh=shade(Z,sp),ao=pow(occ,1.35),s=length(rp-(rp.x>45.?vec3(90.):vec3(0.)));
  float w=n3(rp*.55),v=ns(vec2(dot(rp,vec3(.10,.26,.08))+w*2.2,dot(rp,vec3(.21,-.07,.12))+w*1.4)),vein=(smoothstep(.030,.0,abs(v-.5))*.26+smoothstep(.2,.0,abs(v-.5))*.08)*smoothstep(.3,.6,w);vec3 stone=mix(vec3(.90,.87,.83),vec3(.50,.48,.52),vein)*(.93+.12*w);
  float e=seam(rp*vec3(.40,.46,.43)+.9*w),line=smoothstep(.075+.05*exp(-s*.1),.012,e)*smoothstep(.47,.57,n3(rp*.27+4.)+.20*exp(-s*.13)),run=smoothstep(0.,1.5,crack-s),edge=exp(-abs(crack-s)*.30)*step(.01,crack)*step(crack,49.);
  float dl=dot(n,key);vec3 H=normalize(key+V),c=stone*vec3(.95,.96,1.)*.62*pow(clamp(dl*.98+.02,0.,1.),1.25)*mix(sh,1.,.03)*(.25+.75*ao);
  c+=stone*mix(vec3(.016,.020,.050),vec3(.034,.042,.080),n.y*.5+.5)*1.1*ao*ao;c+=stone*mid*1.15*pow(max(dot(n,normalize(vec3(.55,-.50,-.62))),0.),1.35)*ao;c+=stone*vec3(.22,.32,.62)*.80*pow(max(dot(n,normalize(vec3(-.70,.35,-.62))),0.),1.5)*ao;
  c+=vec3(1.,.97,.92)*(.30*pow(max(dot(n,H),0.),42.)+.05*pow(max(dot(n,H),0.),8.))*sh;c+=stone*gold(wp,n,.25)*.95*(.35+.65*ao)+stone*vec3(1.,.30,.12)*fire*3.2*exp(-dot(wp-S,wp-S)*.22);   // пальці просвічують біля іскри
  vec3 metal=vec3(1.,.62,.22)*(.10+.55*max(dl,0.)*sh+.5*pow(max(dot(n,H),0.),12.));c=mix(c,metal,line*run*.9*smoothstep(1.,.72,cool));c+=vec3(1.,.46,.12)*line*run*(1.9*(1.-smoothstep(0.,.72,cool))+2.6*edge)+vec3(1.,.40,.10)*edge*.10;
  c*=smoothstep(47.,30.,s);o=vec4(tone(c),1);}`;
const MOVE = `uniform mat4 H[2];uniform float t,grown,fade;const float W=${(TAU / LOOP).toFixed(8)};
vec3 sway(vec3 p,float h){if(h>-.5)return (H[int(h+.5)]*vec4(p,1)).xyz;float r=length(p);return p+vec3(sin(W*3.*t+p.y*.22),cos(W*2.*t+p.x*.2)*.6,sin(W*4.*t+p.x*.3))*r*r*.0011;}
`;
const VS_VINE = GLSL + MOVE + `layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec4 f;uniform mat4 cam,sun;out vec3 wp,nn,sp;out vec2 g;
void main(){float r=f.y*smoothstep(0.,4.5,grown-f.x)*(1.-smoothstep(.0,.35,fade*1.35-(1.-f.x/40.)));vec3 c=sway(a,f.z);wp=c+n*r;nn=n;g=vec2(grown-f.x,f.x);sp=(sun*vec4(wp+n*.1,1)).xyz*.5+.5;gl_Position=cam*vec4(wp,1);if(r<.004)gl_Position=vec4(2,2,2,1);}`;
const FS_VINE = GLSL + LIGHT + `uniform highp sampler2DShadow Z;in vec3 wp,nn,sp;in vec2 g;out vec4 o;void main(){vec3 V=normalize(eye-wp),n=normalize(nn),base=mix(vec3(.05,.10,.035),vec3(.16,.09,.05),.5+.5*sin(g.y*2.));float sh=shade(Z,sp);vec3 c=base*(max(dot(n,key),0.)*sh*1.3+.10)+base*gold(wp,n,.4)*1.3+base*vec3(.3,.4,.8)*.5*pow(1.-max(dot(n,V),0.),2.);
  c+=vec3(1.,.50,.14)*(2.2*exp(-g.x*.55)+.40*exp(-g.y*.42)*min(fire,1.5));o=vec4(tone(c),1);}`;
/* троянди: стан кожної лежить у текстурі, пелюстка сама знає своє місце в спіралі */
const TURN = `mat3 turn(vec3 k,float a){k=normalize(k);float c=cos(a),s=sin(a),o=1.-c;return mat3(c+k.x*k.x*o,k.y*k.x*o+k.z*s,k.z*k.x*o-k.y*s,k.x*k.y*o-k.z*s,c+k.y*k.y*o,k.z*k.y*o+k.x*s,k.x*k.z*o+k.y*s,k.y*k.z*o-k.x*s,c+k.z*k.z*o);}
`;
const VS_ROSE = GLSL + MOVE + TURN + `layout(location=0) in vec2 a;uniform sampler2D R;uniform mat4 cam,sun;out vec3 wp,nn,sp;out vec4 q,id;const float TAU=6.2831853;
void main(){int r=gl_InstanceID/${PER};float i=float(gl_InstanceID%${PER});vec4 A=texelFetch(R,ivec2(r,0),0),B=texelFetch(R,ivec2(r,1),0),C=texelFetch(R,ivec2(r,2),0);float o=B.w,s1=C.y*TAU,k=(i+.5)/${PER}.,w=a.x,h=a.y;
  if(o<.004){gl_Position=vec4(2,2,2,1);return;}
  float rnd=fract(sin(i*12.9898+C.y*78.233)*43758.5453),rn2=fract(rnd*57.31),u=clamp((C.x-(1.-k)*.42-.08*rnd)/.50,0.,1.);                  // u: пелюстка відлітає, зовнішні першими
  float out_=pow(sin(3.14159*pow(h,.72)*.93+.10),.62),ang=i*2.39996+s1,open=mix(.10,1.28,pow(k,1.2))*(.16+.90*o),L=mix(.46,.92,pow(k,.7)),wd=mix(.62,1.10,k)*(.75+.25*o),hb=h*L,bend=open*(.35+.95*h)+.55*h*h*h*k*o;
  float rr=(.05+.12*k)+hb*sin(bend)*.90,y=hb*cos(bend*.86)-.10*k,g=ang+w*wd*mix(1.15,.74,k)*out_;vec3 p=vec3(cos(g)*(rr+.03*w*w),sin(g)*(rr+.03*w*w),y),rad=vec3(cos(g),sin(g),0),e1=vec3(-sin(g),cos(g),0)*(rr+.1),e2=vec3(rad.xy*sin(bend+.4),cos(bend+.4)),nl=normalize(cross(e1,e2));
  vec3 N=normalize(B.xyz),X=normalize(cross(abs(N.y)<.9?vec3(0,1,0):vec3(1,0,0),N));mat3 M=mat3(X,cross(N,X),N);float size=A.w*mix(.30,1.,smoothstep(0.,.8,o));vec3 c=sway(A.xyz,C.z),l=M*(p*size);nl=M*nl;
  if(u>0.){vec3 m=M*vec3(cos(ang)*rr*.6,sin(ang)*rr*.6,.25)*size;mat3 F=turn(vec3(rnd-.5,rn2-.5,.3),u*(5.+9.*rnd));l=F*(l-m)*(1.-smoothstep(.62,1.,u))+m;nl=F*nl;float e=u*u;vec3 away=normalize(c+vec3(0,0,3.));
    c+=away*(7.+9.*rn2)*(e*.4+u*.6)+vec3(9.*rnd-2.,-13.*e+5.*u*rn2,6.*rn2-1.)*u+vec3(sin(u*9.+s1+i),cos(u*7.+i),sin(u*8.+i*2.))*1.1*u;}
  wp=c+l;nn=nl;q=vec4(w,h,k,C.w);id=vec4(C.y,rnd,u,o);sp=(sun*vec4(wp+nl*.1,1)).xyz*.5+.5;gl_Position=cam*vec4(wp,1);}`;
const FS_ROSE = GLSL + LIGHT + `uniform highp sampler2DShadow Z;in vec3 wp,nn,sp;in vec4 q,id;out vec4 o;void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;float sh=shade(Z,sp),h=q.y,ao=mix(mix(.10,1.,smoothstep(.12,.98,h)*mix(.50,1.,q.z)),1.,id.z);
  vec3 b=mix(dark,mid,smoothstep(.05,.85,h)*.88+.12*id.y);b=mix(b,pale,.30*pow(h,5.)+q.w*.72);b*=.80+.36*id.y;
  float dl=dot(n,key);vec3 H=normalize(key+V),K=vec3(.95,.95,1.)*1.75,c=b*K*clamp(dl*.70+.30,0.,1.)*mix(sh,1.,.12)*ao+pow(b,vec3(1.3))*K*max(-dl,0.)*.7*ao;
  c+=b*vec3(.050,.055,.10)*1.4*ao;c+=b*vec3(.30,.38,.70)*.6*pow(1.-max(dot(n,V),0.),2.5)*ao;c+=b*gold(wp,n,.55)*1.25*mix(.35,1.,ao);c+=pow(b,vec3(1.2))*gold(wp,-n,.2)*.7;c+=vec3(1.,.85,.8)*.18*pow(max(dot(n,H),0.),18.)*sh;
  c+=vec3(1.,.45,.12)*.9*(1.-smoothstep(.0,.35,id.w))*(1.-id.z);c=tone(c);o=vec4(max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.2),0.),1);}`;
const VS_LEAF = GLSL + MOVE + `layout(location=0) in vec2 a;layout(location=1) in vec4 b;layout(location=2) in vec4 d;layout(location=3) in vec4 e;layout(location=4) in float s;uniform mat4 cam,sun;out vec3 wp,nn,sp;out vec4 q;
void main(){float o=smoothstep(.5,5.5,grown-b.w)*(1.-smoothstep(.0,.3,fade*1.3-s));if(o<.01){gl_Position=vec4(2,2,2,1);return;}vec3 T=normalize(d.xyz),N=normalize(e.xyz-T*dot(e.xyz,T)),X=cross(T,N);float w=a.x*sin(3.1416*pow(a.y,.75)*.98)*.42,z=.30*abs(a.x)*sin(3.1416*a.y)*.35-.28*a.y*a.y+.05*sin(W*5.*t+s*40.)*a.y;
  vec3 c=sway(b.xyz,e.w);wp=c+(X*w+T*a.y+N*z)*d.w*o;nn=normalize(N-X*a.x*.5+T*a.y*.5);q=vec4(a,s,o);sp=(sun*vec4(wp+nn*.1,1)).xyz*.5+.5;gl_Position=cam*vec4(wp,1);}`;
const FS_LEAF = GLSL + LIGHT + `uniform highp sampler2DShadow Z;in vec3 wp,nn,sp;in vec4 q;out vec4 o;void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;float sh=shade(Z,sp);vec3 b=mix(vec3(.020,.075,.030),vec3(.075,.17,.055),q.z)*(1.-.35*smoothstep(.12,.0,abs(q.x)))*1.25;float dl=dot(n,key);
  vec3 c=b*(clamp(dl,0.,1.)*sh*2.1+.10+max(-dl,0.)*.5)+b*gold(wp,n,.5)*1.4+vec3(.5,.7,.9)*.05*pow(max(dot(n,normalize(key+V)),0.),10.)*sh;c+=vec3(1.,.5,.12)*.8*(1.-smoothstep(0.,.6,q.w));o=vec4(tone(c),1);}`;
const FS_BACK = GLSL + NOISE + LIGHT + `in vec2 uv;uniform mat4 cam;uniform float ratio,t,roll;out vec4 o;const float W=${(TAU / LOOP).toFixed(8)};
void main(){vec4 q=cam*vec4(S,1);vec2 p=(uv*2.-1.-q.xy/q.w)*vec2(ratio,1.)/min(1.,ratio*1.35);float d=length(p),a=atan(p.y,p.x);float f=fbm(p*1.6+vec2(sin(W*t),cos(W*t))*.22),g=fbm(p*3.1+f*1.7+vec2(cos(W*t),sin(W*t))*.2);
  vec3 c=mix(vec3(.0014,.0024,.0085),vec3(.0008,.0011,.0042),smoothstep(.2,1.7,d));c+=vec3(.008,.014,.046)*f*g*g*2.6*exp(-d*.7)+mid*.030*g*g*exp(-d*1.3);
  float r=ns(vec2(a*5.+sin(W*t)*.8,3.))*ns(vec2(a*11.-cos(W*t)*.9,8.));r=mix(r,ns(vec2(abs(a)*5.,1.)),smoothstep(2.9,3.14,abs(a)));c+=vec3(1.,.48,.16)*fire*(.030*exp(-d*2.4)+.10*r*exp(-d*2.0)+.10*exp(-d*9.));
  vec2 G=(uv*vec2(ratio,1.))*34.,i=floor(G);float s=h1(i+4.);vec2 z=fract(G)-.5-(vec2(h1(i+9.),h1(i+2.))-.5)*.6;c+=step(.93,s)*smoothstep(.10,.0,length(z))*(.3+.7*h1(i+1.))*(.6+.4*sin(W*floor(3.+s*90.-81.)*t+s*99.))*vec3(.6,.75,1.)*.7*smoothstep(.25,.9,d);o=vec4(tone(c),1);}`;
const VS_BOLT = GLSL + `layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform mat4 cam;uniform float ratio;out vec2 p;out float f;void main(){float s=float(gl_VertexID&1)*2.-1.,e=float(gl_VertexID>>1);vec4 A=cam*vec4(a.xyz,1),B=cam*vec4(b.xyz,1);vec2 d=normalize((B.xy/B.w-A.xy/A.w)*vec2(ratio,1.)+1e-5),n=vec2(-d.y,d.x);vec4 c=mix(A,B,e);float w=a.w;c.xy+=(n*s+d*(e*2.-1.)*.5)*w*cam[1][1]*vec2(1./ratio,1.);p=vec2(s,e);f=b.w;gl_Position=c;}`;
const FS_BOLT = GLSL + `in vec2 p;in float f;out vec4 o;void main(){float d=abs(p.x);o=vec4((vec3(1.,.50,.16)*exp(-d*3.2)*.55+vec3(1.,.90,.68)*smoothstep(.34,.10,d))*f*smoothstep(1.,.7,d),0);}`;
const VS_GLOW = GLSL + `layout(location=0) in vec4 a;layout(location=1) in vec4 c;uniform mat4 cam;uniform float ratio;out vec2 p;out vec4 k;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;k=c;gl_Position=cam*vec4(a.xyz,1);gl_Position.xy+=p*a.w*cam[1][1]*vec2(1./ratio,1.);}`;
const FS_GLOW = GLSL + `in vec2 p;in vec4 k;out vec4 o;void main(){float d=length(p),star=k.w>.5?exp(-abs(p.x)*22.)*exp(-abs(p.y)*2.6)+exp(-abs(p.y)*22.)*exp(-abs(p.x)*2.6):0.;o=vec4(k.rgb*(exp(-d*4.6)*.75+smoothstep(.22,.05,d)+star*1.3)*smoothstep(1.,.55,d),0);}`;

const look = { yaw: 0, pitch: 0 }, want = { yaw: 0, pitch: 0 }, finger = { at: [0, 0, 0], heat: 0, on: false }; let clock = 0, cam, shadow, state, mine = [], bolts = new Float32Array(8 * 700), motes = new Float32Array(8 * 260), dust;
function build(K) {
  const { gl } = K, h = hands = unpack(), g = plant(growPaths(h)); roses = g.bloom; leaves = g.nLeaf; vines = g.vines;
  const def = s => s.replace('precision highp float;', '#define DARK\nprecision highp float;'), none = GLSL + 'void main(){}';
  pr = { hand: K.program(VS_HAND, FS_HAND), handDark: K.program(def(VS_HAND), none), vine: K.program(VS_VINE, FS_VINE), rose: K.program(VS_ROSE, FS_ROSE), leaf: K.program(VS_LEAF, FS_LEAF), back: K.program(VS_FULL, FS_BACK), bolt: K.program(VS_BOLT, FS_BOLT), glow: K.program(VS_GLOW, FS_GLOW) };
  const buf = (d, i, n, type = gl.FLOAT, unit = false, stride = 0, off = 0, each = 0) => { if (d) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, each && d.live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); buf.last = b; } gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, unit, stride, off); if (each) gl.vertexAttribDivisor(i, 1); return buf.last; };
  const array = f => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }, index = d => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); };
  const pv = [], pi = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) pv.push(i / 1.5 - 1, j / 4); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; pi.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } const P = new Float32Array(pv), I = new Uint16Array(pi);
  go = { hand: array(() => { buf(h.A, 0, 3, gl.SHORT, true); buf(h.B, 1, 3, gl.SHORT, true); buf(h.NA, 2, 3, gl.BYTE, true); buf(h.NB, 3, 3, gl.BYTE, true); buf(h.ao, 4, 1, gl.UNSIGNED_BYTE, true); index(h.F); }), vine: array(() => { buf(vines.pos, 0, 3); buf(vines.nor, 1, 3); buf(vines.inf, 2, 4); index(vines.tri); }), rose: array(() => { buf(P, 0, 2); index(I); }),
    leaf: array(() => { buf(P, 0, 2); buf(g.leaf, 1, 4, gl.FLOAT, false, 52, 0, 1); buf(null, 2, 4, gl.FLOAT, false, 52, 16, 1); buf(null, 3, 4, gl.FLOAT, false, 52, 32, 1); buf(null, 4, 1, gl.FLOAT, false, 52, 48, 1); index(I); }), bolt: array(() => { bolts.buf = buf(bolts, 0, 4, gl.FLOAT, false, 32, 0, 1); buf(null, 1, 4, gl.FLOAT, false, 32, 16, 1); }), glow: array(() => { motes.buf = buf(motes, 0, 4, gl.FLOAT, false, 32, 0, 1); buf(null, 1, 4, gl.FLOAT, false, 32, 16, 1); }) };
  for (const s of roses) s.born = birth(s.a); state = { n: roses.length + MINE, d: new Float32Array((roses.length + MINE) * 12) }; state.t = K.texture(state.n, 3, state.d, { f: gl.RGBA32F });
  const q = random(3); dust = Array.from({ length: 230 }, () => ({ g: q() * TAU, r: 2 + 26 * q() ** .7, z: (q() - .35) * 24, w: 1 + (q() * 3 | 0), s: q() * TAU, k: q() }));
  const t = gl.createTexture(), S = K.film ? 2048 : 1024; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); shadow = { t, b, S };
}
const matrix = (X, Y, Z, eye, a, b, c, d, w) => { const tr = [X, Y, Z].map(v => -dot(v, eye)), M = []; for (let i = 0; i < 4; i++) { const g = i < 3 ? [X[i], Y[i], Z[i]] : tr; M.push(g[0] * a, g[1] * b, g[2] * c + (i === 3 ? d : 0), w ? -g[2] : +(i === 3)); } return M; };
function camera(K, t) {
  const w = TAU / LOOP * t, wide = K.aspect > 1, yaw = look.yaw + .10 * Math.sin(w), pitch = .05 + look.pitch + .03 * Math.sin(w * 2), at = wide ? [0, 0, 0] : [0, 1.5, 0], fov = .42, ty = Math.tan(fov / 2), tx = ty * K.aspect, R = wide ? 14.5 / ty : Math.min(14.2 / tx, 190), roll = wide ? 0 : -.17;
  const eye = [at[0] + Math.sin(yaw) * Math.cos(pitch) * R, at[1] + Math.sin(pitch) * R, at[2] + Math.cos(yaw) * Math.cos(pitch) * R], Z = norm(eye.map((e, i) => e - at[i])); let X = norm(cross([0, 1, 0], Z)), Y = cross(Z, X); X = turned(X, Z, roll); Y = turned(Y, Z, roll); const zn = 20, zf = 320;
  return { eye, X, Y, Z, tn: [tx, ty], M: matrix(X, Y, Z, eye, 1 / tx, 1 / ty, (zf + zn) / (zn - zf), 2 * zn * zf / (zn - zf), true) };
}
const place = (s, gap, t) => { // рука відступає вздовж передпліччя й ледь дихає
  const w = TAU / LOOP * t, d = ALONG[s], k = gap / 3.6, g = (s ? -1 : 1) * (.012 * Math.sin(w * 2 + s * 2) + k * .05), c = Math.cos(g), n = Math.sin(g), o = add([0, .10 * Math.sin(w * 3 + s * 2) * (.3 + k), .15 * Math.sin(w * 2 + s) * k], d, -gap); return [c, n, 0, 0, -n, c, 0, 0, 0, 0, 1, 0, ...o, 1]; };
function lightning(put, a, b, wide, force, rnd, deep = 5) { // ламана блискавка між двома точками
  let P = [a, b], j = Math.hypot(...add(b, a, -1)) * .17; for (let i = 0; i < deep; i++, j *= .55) P = P.flatMap((p, k) => k ? [P[k - 1].map((v, m) => (v + p[m]) / 2 + (rnd() - .5) * 2 * j), p] : [p]); for (let i = 1; i < P.length; i++) put(P[i - 1], P[i], wide * (1 - .5 * i / P.length), force);
}
function frame(K, t, dt) {
  const { gl } = K, k = 1 - Math.exp(-dt * 5), s = story(t); clock += dt; for (const i in want) look[i] += (want[i] - look[i]) * k; if (!K.held) for (const i in want) want[i] *= Math.exp(-dt * .4);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) col[i][j] += (TINTS[tint][i + 1][j] - col[i][j]) * (1 - Math.exp(-dt * 2.5)); finger.heat += ((finger.on ? 1 : 0) - finger.heat) * (1 - Math.exp(-dt * (finger.on ? 9 : 4)));
  cam = camera(K, t); const H = [0, 1].map(i => place(i, s.gap, t)), D = state.d, n = state.n, key = norm([-.50, .84, .24]), sX = norm(cross([0, 1, 0], key)), sY = cross(key, sX), sun = matrix(sX, sY, key, [0, 0, 0], 1 / 34, 1 / 34, -1 / 70, 0, false);
  // троянди: коли розпускаються й коли їх зриває вітер
  const put = (i, p, size, nr, open, shed, seed, hand, pale) => { D.set([...p, size], i * 4); D.set([...nr, open], (n + i) * 4); D.set([shed, seed, hand, pale], (n * 2 + i) * 4); };
  roses.forEach((r, i) => { const o = smooth(0, 1, (s.p - r.born) / (.10 + .05 * r.seed)), off = .735 + .10 * r.late; put(i, r.p, r.size, r.n, s.p > .985 ? 0 : o * (.92 + .08 * Math.sin(TAU / LOOP * 4 * t + r.seed * 9)), clamp((s.p - off) / .145), r.seed, r.hand, r.pale); });
  for (let i = 0; i < MINE; i++) { const r = mine[i], age = r ? clock - r.at : 99; put(roses.length + i, r ? r.p : [0, 0, 0], r ? r.size : 0, r ? r.n : [0, 0, 1], age > 9 ? 0 : smooth(0, 1.5, age), clamp((age - 5) / 3.6), r ? r.seed : 0, -1, r ? r.pale : 0); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, state.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, 3, gl.RGBA, gl.FLOAT, D);
  // блискавки
  const rnd = random(1 + (Math.floor((t % LOOP + LOOP) % LOOP * 15) | 0) * 7), tips = ALONG.map((d, i) => add([H[i][12], H[i][13], H[i][14]], d, -.14)); let nb = 0; const seg = (a, b, w, f) => { if (nb < 700) bolts.set([...a, w, ...b, f], nb++ * 8); }, near = 1 - clamp(s.gap / 3.6);
  if (s.p < TOUCH + .02 && rnd() < near * 1.5 - .15) for (let i = 0; i < 1 + near * 3; i++) lightning(seg, tips[0], tips[1], .10 + .10 * near, .35 + .75 * near, rnd, 4);
  const flash = s.p > TOUCH - .004 ? Math.exp(-(s.p - TOUCH) * 34) : 0; if (flash > .06) for (let i = 0; i < 15; i++) if (rnd() < .35 + flash) { const g = rnd() * TAU, l = 5 + 17 * rnd() * flash; lightning(seg, [0, 0, 0], [Math.cos(g) * l, Math.sin(g) * l, (rnd() - .4) * 7], .12 + .16 * flash, .35 + flash, rnd, 5); }
  else if (s.p > TOUCH && s.fade < .5 && rnd() < .30) { const g = rnd() * TAU, l = 1.6 + 2.2 * rnd(); lightning(seg, [0, 0, 0], [Math.cos(g) * l, Math.sin(g) * l, .6], .06, .5, rnd, 4); }
  if (finger.heat > .05) for (const a of tips) for (let i = 0; i < 2; i++) lightning(seg, a, finger.at, .13 * finger.heat + .03, .85 * finger.heat, rnd, 5);
  // сяйво іскри й золотий пил
  const w = TAU / LOOP * t, mid = tips[0].map((v, i) => (v + tips[1][i]) / 2); let nm = 0; const glow = (p, r, c, f, star) => { if (nm < 260) motes.set([...p, r, c[0] * f, c[1] * f, c[2] * f, star], nm++ * 8); }; glow(mid, 2.2 + 1.6 * Math.min(2.5, s.spark), [1, .60, .26], Math.min(1.5, s.spark * .95), 1); if (finger.heat > .02) glow(finger.at, 3.6, [1, .60, .26], finger.heat, 1);
  const lift = smooth(TOUCH, TOUCH + .1, s.p) * (1 - s.fade); for (const d of dust) { const g = d.g + w * d.w, r = d.r * (1 + .12 * Math.sin(w * 2 + d.s)), y = Math.sin(g) * r * .9 + 1.5 * Math.sin(w * d.w + d.s * 2); glow([Math.cos(g) * r, y, d.z + 2 * Math.sin(w + d.s)], .13 + .20 * d.k * d.k, [1, .58, .24], (.10 + .75 * lift + .5 * flash) * (.45 + .55 * Math.sin(w * (5 + d.w) + d.s * 5)) * (1 - .5 * d.r / 30), 0); }
  const use = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.cam, false, cam.M); gl.uniformMatrix4fv(u.sun, false, sun); gl.uniformMatrix4fv(u.H, false, H.flat()); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.key, key); gl.uniform3fv(u.S, mid); gl.uniform3fv(u.D, finger.at); gl.uniform1f(u.fire, s.spark); gl.uniform1f(u.hot, finger.heat); gl.uniform1f(u.t, t); gl.uniform1f(u.wake, s.wake); gl.uniform1i(u.n0, hands.n0); gl.uniform1f(u.grown, s.grown); gl.uniform1f(u.fade, s.p > .985 ? 1 : s.fade); gl.uniform1f(u.crack, s.crack); gl.uniform1f(u.cool, s.cool); gl.uniform1f(u.ratio, K.aspect);
    gl.uniform3fv(u.dark, col[0]); gl.uniform3fv(u.mid, col[1]); gl.uniform3fv(u.pale, col[2]); K.bind(p, 'R', 1, state.t); K.bind(p, 'Z', 3, shadow.t); return u; };
  const drawHands = p => { use(p); gl.bindVertexArray(go.hand); gl.drawElements(gl.TRIANGLES, hands.nf * 3, hands.nv < 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, 0); }, drawRoses = p => { use(p); gl.bindVertexArray(go.rose); gl.drawElementsInstanced(gl.TRIANGLES, 72, gl.UNSIGNED_SHORT, 0, n * PER); };
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.b); gl.viewport(0, 0, shadow.S, shadow.S); gl.clear(gl.DEPTH_BUFFER_BIT); drawHands(pr.handDark);
  K.scene(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); use(pr.back); K.full(); gl.enable(gl.DEPTH_TEST); drawHands(pr.hand);
  use(pr.vine); gl.bindVertexArray(go.vine); gl.drawElements(gl.TRIANGLES, vines.tri.length, gl.UNSIGNED_SHORT, 0); use(pr.leaf); gl.bindVertexArray(go.leaf); gl.drawElementsInstanced(gl.TRIANGLES, 72, gl.UNSIGNED_SHORT, 0, leaves); drawRoses(pr.rose);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); for (const [p, v, d, c] of [[pr.bolt, go.bolt, bolts, nb], [pr.glow, go.glow, motes, nm]]) { use(p); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, d.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, c * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c); } gl.depthMask(true); gl.bindVertexArray(null);
}
const world = p => { const { eye, X, Y, Z, tn } = cam, d = [0, 1, 2].map(i => X[i] * p[0] * tn[0] + Y[i] * p[1] * tn[1] - Z[i]), l = (2.5 - eye[2]) / d[2]; return add(eye, d, l); };
function seed(p, big) { // троянда виростає там, де торкнувся палець
  const q = Math.random, at = world(p); mine[mine.next = ((mine.next ?? -1) + 1) % MINE] = { p: add(at, [q() - .5, q() - .5, q() * 1.5], big ? 1.2 : 2), n: norm([q() - .5, q() - .4, 1.1]), size: big || 1.3 + 1.3 * q(), at: clock, seed: q(), pale: q() < .2 ? 1 : 0 };
}
const scene = {
  code: [growPaths, plant, lightning, camera, frame, seed], focus: [.5, .5], glow: .24, file: 'ruky.png', init: build, frame,
  down(K, p) { if (!cam) return; finger.at = world(p); finger.on = true; seed(p, 2.6); scene.last = p; }, up(K, p) { finger.on = false; if (cam) for (let i = 0; i < 4; i++) seed([p[0] + (Math.random() - .5) * .3, p[1] + (Math.random() - .5) * .16]); },
  move(K, p, dx, dy) { if (!cam) return; finger.at = world(p); want.yaw = clamp(want.yaw - dx * .7, -.6, .6); want.pitch = clamp(want.pitch + dy * .4, -.3, .35); const l = scene.last; if (!l || Math.hypot((p[0] - l[0]) * K.aspect, p[1] - l[1]) > .11) { seed(p); scene.last = p; } },
  key(K, k) { if (k === 'ArrowLeft') want.yaw = clamp(want.yaw - .15, -.6, .6); else if (k === 'ArrowRight') want.yaw = clamp(want.yaw + .15, -.6, .6); else if (k === ' ' || k === 'Enter') for (let i = 0; i < 6; i++) seed([Math.random() * 1.6 - .8, Math.random() * 1.4 - .7]); else return false; return true; },
  color(K) { tint = (tint + 1) % TINTS.length; K.say(TINTS[tint][0] + ' троянди'); show(); try { localStorage['ruky-color'] = tint; } catch {} }
};
const show = () => { document.getElementById('dot').style.background = `rgb(${TINTS[tint][2].map(x => Math.sqrt(x) * 255 | 0)})`; };
const asked = +(new URLSearchParams(location.search).get('kolir') ?? (() => { try { return localStorage['ruky-color'] || 0; } catch { return 0; } })()); if (TINTS[asked]) { tint = asked; col = TINTS[asked].slice(1).map(c => c.slice()); }
show(); Kod(scene);
