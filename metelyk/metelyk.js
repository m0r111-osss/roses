/* Метелик. Величезний, повільно складає й розкриває крила над трояндами. Крила складені з клітинок, і кожна клітинка вміє злетіти
   маленьким метеликом: зграя кружляє, сідає на троянди й збирається назад в одного. Рух рахується з часу t, тож за LOOP секунд замикається. */
'use strict';
const LOOP = 24, W = TAU / LOOP, PER = 27, GO = .40, HOME = .73, TEX = 256;
const TINTS = [ // крила: глибина, колір, світло, відблиск; троянди: тінь, колір, світло
  ['Синій', [.004, .012, .20], [.015, .15, .95], [.22, .72, 1], [.30, .12, 1], [.26, .002, .012], [.86, .020, .06], [1, .36, .40]], ['Червоний', [.16, .002, .012], [.92, .015, .05], [1, .36, .22], [1, .05, .42], [.34, .24, .24], [.92, .82, .80], [1, .97, .94]],
  ['Золотий', [.22, .035, .002], [1, .30, .015], [1, .74, .20], [1, .12, .05], [.22, .002, .02], [.72, .012, .08], [1, .30, .38]], ['Фіолетовий', [.055, .004, .20], [.36, .05, .95], [.86, .42, 1], [.05, .35, 1], [.40, .02, .13], [.95, .22, .42], [1, .74, .82]], ['Білий', [.16, .15, .22], [.74, .74, .88], [1, .97, .92], [.55, .70, 1], [.26, .002, .012], [.86, .020, .06], [1, .36, .40]]];
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), wrap = x => (x % 1 + 1) % 1;
/* креслення крил: контур, жилки, цятки по краю. Одиниця: десята частина розмаху одного крила */
const WINGS = [
  { lo: [-.2, -.4], size: [11.2, 11.6], root: [.5, 1.5], line: [[.2, 2.3], [1.9, 4.9], [4.4, 7.7], [7.2, 9.9], [9.1, 10.75], [10.15, 10.4], [10.45, 9.2], [10.0, 7.9], [9.85, 6.9], [9.3, 5.9], [9.15, 4.95], [8.55, 4.1], [8.3, 3.2], [7.7, 2.35], [6.9, 1.5], [5.0, .85], [2.6, .45], [.2, .2]],
    vein: [[[.5, 1.8], [2.3, 4.4], [5.0, 6.7]], [[.5, 1.5], [2.4, 2.6], [4.7, 3.8]], [[5.0, 6.7], [5.6, 5.2], [4.7, 3.8]], [[5.0, 6.7], [7.0, 8.7], [9.4, 10.4]], [[5.15, 6.4], [7.6, 8.0], [10.3, 9.0]], [[5.35, 5.7], [7.6, 6.8], [9.9, 7.0]], [[5.3, 5.0], [7.2, 5.5], [9.2, 5.0]], [[4.7, 3.8], [6.6, 3.9], [8.35, 3.2]], [[3.2, 2.9], [5.2, 2.6], [7.2, 1.7]], [[.5, 1.3], [2.8, 1.5], [5.2, 1.0]]],
    spot: [[9.35, 9.55, .34], [9.35, 8.15, .34], [9.0, 6.55, .36], [8.35, 5.0, .36], [7.6, 3.65, .34], [6.9, 2.6, .30], [8.1, 9.35, .26], [8.0, 7.95, .20], [7.6, 6.5, .22], [7.0, 5.2, .22]] },
  { lo: [-.2, -12.6], size: [9.6, 14.6], root: [.5, .5], line: [[.2, .9], [2.6, 1.35], [5.4, 1.55], [7.5, .95], [8.65, -.4], [8.45, -1.6], [8.6, -2.6], [7.95, -3.6], [7.75, -4.7], [6.95, -5.5], [6.55, -6.6], [6.75, -8.2], [7.35, -9.9], [7.65, -11.3], [7.0, -12.1], [6.15, -11.4], [5.75, -9.6], [5.35, -7.6], [4.7, -6.7], [3.9, -6.75], [3.2, -5.9], [2.3, -5.6], [1.5, -4.3], [.75, -2.4], [.2, -.6]],
    vein: [[[.5, .7], [2.5, .6], [4.6, -.3]], [[.5, .3], [1.9, -1.0], [3.4, -2.5]], [[4.6, -.3], [4.6, -1.7], [3.4, -2.5]], [[4.6, -.3], [6.6, .3], [8.5, -.4]], [[4.6, -.9], [6.6, -1.6], [8.4, -2.6]], [[4.4, -1.6], [6.3, -3.0], [7.7, -4.7]], [[4.0, -2.1], [6.2, -5.4], [7.0, -11.4]], [[3.4, -2.5], [4.6, -4.6], [4.8, -6.6]], [[2.5, -1.7], [3.2, -3.9], [3.2, -5.8]], [[.5, .1], [1.1, -2.0], [1.6, -4.2]]],
    spot: [[7.75, -.65, .34], [7.65, -2.25, .36], [7.05, -3.85, .36], [6.2, -5.4, .34], [4.95, -5.75, .32], [3.65, -5.2, .30], [2.4, -4.6, .26], [6.95, -11.2, .30]] }];
let wing, body, cells = [], bed = [], leaves, pr, go, tex, inst, state, motes = new Float32Array(8 * 200), tint = 0, col = TINTS[0].slice(1).map(c => c.slice());

function curve(P, n = 8) { const o = [], m = P.length; for (let i = 0; i < m; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => P[(i + k + m) % m]); for (let j = 0; j < n; j++) { const t = j / n; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } return o; }
function segs(P, x, y, closed) { let d = 1e9, inside = false; for (let i = closed ? 0 : 1; i < P.length; i++) { const a = P[(i || P.length) - 1], b = P[i], ex = b[0] - a[0], ey = b[1] - a[1], px = x - a[0], py = y - a[1], k = clamp((px * ex + py * ey) / (ex * ex + ey * ey + 1e-9)); d = Math.min(d, (px - ex * k) ** 2 + (py - ey * k) ** 2); if (closed && (a[1] > y) !== (b[1] > y) && x < ex * (y - a[1]) / ey + a[0]) inside = !inside; } return closed ? (inside ? -1 : 1) * Math.sqrt(d) : Math.sqrt(d); }
function drawWings() { // поля відстаней до краю, жилок і цяток та поділ на клітинки
  const F = new Float32Array(TEX * TEX * 8), I = new Float32Array(TEX * TEX * 8), q = random(21), HALF = [];
  WINGS.forEach((w, k) => {
    const line = curve(w.line), vein = w.vein.map(([a, b, c]) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [0, 1].map(j => a[j] * (1 - t) ** 2 + 2 * b[j] * t * (1 - t) + c[j] * t * t); })), at = (i, j) => [w.lo[0] + (i + .5) / TEX * w.size[0], w.lo[1] + (j + .5) / TEX * w.size[1]], put = (i, j) => (j * TEX * 2 + k * TEX + i) * 4, sd = new Float32Array(TEX * TEX), inside = [];
    for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) { const [x, y] = at(i, j), o = put(i, j), s = sd[j * TEX + i] = segs(line, x, y, true); F[o] = s; F[o + 1] = s < .8 ? Math.min(...vein.map(v => segs(v, x, y))) : 9; F[o + 2] = Math.min(...w.spot.map(v => Math.hypot(x - v[0], y - v[1]) - v[2])); if (s < 0 && !(i % 3) && !(j % 3)) inside.push([x, y]); }
    let S = []; for (let tries = 0; tries < 4000; tries++) { const p = inside[q() * inside.length | 0]; if (S.every(s => Math.hypot(s[0] - p[0], s[1] - p[1]) > 1.02)) S.push(p); }
    for (let n = 0; n < 5; n++) { const sum = S.map(() => [0, 0, 0]); for (const p of inside) { let b = 1e9, m = 0; S.forEach((s, i) => { const d = (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2; if (d < b) { b = d; m = i; } }); sum[m][0] += p[0]; sum[m][1] += p[1]; sum[m][2]++; } S = S.map((s, i) => sum[i][2] ? [sum[i][0] / sum[i][2], sum[i][1] / sum[i][2]] : s); }
    const first = HALF.length; S.forEach(p => HALF.push({ p, wing: k }));
    for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) { if (sd[j * TEX + i] > .5) { F[put(i, j) + 3] = 1; continue; } const [x, y] = at(i, j); let a = 1e9, b = 1e9, m = 0; for (let s = 0; s < S.length; s++) { const d = Math.hypot(S[s][0] - x, S[s][1] - y); if (d < a) { b = a; a = d; m = s; } else if (d < b) b = d; } F[put(i, j) + 3] = b - a; I[put(i, j)] = first + m; }
  });
  for (const side of [1, -1]) for (const h of HALF) cells.push({ ...h, side }); return { F, I, half: HALF.length };
}
function wingMesh(n) { const v = [], t = []; for (const side of [1, -1]) for (const k of [1, 0]) { const o = v.length / 4; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(i / n, j / n, k, side); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; t.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } } return { v: new Float32Array(v), t: new Uint16Array(t) }; }
function bodyMesh(m) { // тільце: груди, черевце, голова, вусики
  const v = [], t = [], P = [[-4.4, .02], [-4.2, .17], [-3.4, .31], [-2.4, .41], [-1.3, .45], [-.3, .39], [.2, .36], [.7, .56], [1.4, .72], [2.1, .68], [2.6, .46], [2.85, .36], [3.1, .45], [3.45, .48], [3.8, .34], [3.98, .02]];
  const ring = (c, r, X, Y, kind, link, slope = 0, T = [0, 1, 0]) => { const o = v.length / 7; for (let i = 0; i < m; i++) { const g = i / m * TAU, d = add(X.map(x => x * Math.cos(g)), Y, Math.sin(g)); v.push(...add(c, d, r), ...norm(add(d, T, -slope)), kind); if (link) { const a = o - m + i, b = o - m + (i + 1) % m, e = o + i, f = o + (i + 1) % m; t.push(a, b, e, b, f, e); } } };
  P.forEach(([y, r], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; ring([0, y, .1 - .012 * Math.min(0, y) ** 2], r, [1, 0, 0], [0, 0, 1], 0, i > 0, (b[1] - a[1]) / (b[0] - a[0])); });
  for (const s of [1, -1]) for (let i = 0; i <= 12; i++) { const k = i / 12, c = [s * (.15 + 1.2 * k + 1.5 * k * k), 3.8 + 4.3 * k - .5 * k * k, .2 + 1.3 * Math.sin(k * 2.4)]; ring(c, i === 12 ? .02 : .055 + .15 * Math.exp(-(((k - .94) / .055) ** 2)), [1, 0, 0], [0, 0, 1], 1, i > 0); }
  return { v: new Float32Array(v), t: new Uint16Array(t) };
}
function garden() { // клумба троянд унизу
  const q = random(8), leaf = []; for (let r = 0; r < 5; r++) for (let i = -9; i <= 9; i++) { const x = (i + (r % 2) * .5 + (q() - .5) * .45) * 3.9, y = -14.6 - r * 2.55 + 1.1 * Math.sin(x * .31 + 1) + (q() - .5) * 1.3 + .0035 * x * x, z = -5 + r * 2.7 + (q() - .5) * 2; if (r === 0 && q() < .3) continue; bed.push({ p: [x, y, z], n: norm([(q() - .5) * 1.1, .55 + q() * .5, 1]), size: 2.0 + 1.5 * q() + r * .12, open: q() < .16 ? .28 : .66 + .26 * q(), seed: q(), pale: q() < .14 ? 1 : 0, deep: r }); }
  for (let i = 0; i < 260; i++) { const x = (q() - .5) * 76, r = q() * 4.6, y = -14.5 - r * 2.55 + 1.1 * Math.sin(x * .31 + 1) + .0035 * x * x + q(), a = q() * TAU; leaf.push(x, y, -7.4 + r * 2.7, 1.8 + 1.5 * q(), ...norm([Math.cos(a), Math.abs(Math.sin(a)) * 1.1 + .15, .35]), q(), ...norm([.6 * (q() - .5), .5, 1]), r); }
  return new Float32Array(leaf);
}
/* як складаються крила. Кінчики відстають від основи, тому крило гнеться */
const fold = t => { const p = wrap(t / LOOP), b = .5 - .5 * Math.cos(TAU * (5 * p - 2.02)), k = smooth(.86, .885, p) * (1 - smooth(.93, .97, p)); return lerp(.12, .94, b ** 1.7) + .30 * k * Math.sin(TAU * 26 * p); };
const FOLD = `const float LOOP=${LOOP}.,TAU=6.2831853;float fold(float t){float p=fract(t/LOOP),b=.5-.5*cos(TAU*(5.*p-2.02)),k=smoothstep(.86,.885,p)*(1.-smoothstep(.93,.97,p));return mix(.12,.94,pow(b,1.7))+.30*k*sin(TAU*26.*p);}
`;
const bend = (p, side, k, g) => [side * p[0] * Math.cos(g), p[1], p[0] * Math.sin(g) + (k ? 0 : .16) + .1], angle = (p, k, t) => fold(t - p[0] * .022) * (k ? .92 : 1) - (k ? .05 : 0);

const LIGHT = `uniform vec3 deep,mid,pale,alt,rd,rm,rp,key,eye,S;uniform float fire;vec3 tone(vec3 c){c=max(c,0.);c=c*(1.+c*.30)/(1.+c*.92);return pow(c,vec3(1./2.05));}
`;
const SEAT = `uniform float t;
#ifdef SMALL
layout(location=3) in vec4 iA;layout(location=4) in vec4 iF;layout(location=5) in vec4 iU;layout(location=6) in vec4 iC;
#else
uniform vec4 iA,iF,iU,iC;
#endif
vec3 seat(vec3 p){vec3 f=iF.xyz,u=iU.xyz;return iA.xyz+(cross(f,u)*p.x+f*p.y+u*p.z)*iA.w;}
`;
const VS_WING = GLSL + FOLD + SEAT + `layout(location=0) in vec4 a;uniform vec4 box[2];uniform mat4 cam;out vec3 wp,nn;out vec2 uv,q2;out vec4 inf;flat out vec2 who;
void main(){int k=int(a.z+.5);vec2 p=box[k].xy+a.xy*box[k].zw;float r=p.x;
#ifdef SMALL
float g=iF.w*(k==1?.90:1.)+r*.02*cos(iF.w*3.);
#else
float g=fold(t-r*.022)*(k==1?.92:1.)-(k==1?.05:0.);
#endif
vec3 l=vec3(a.w*r*cos(g),p.y,r*sin(g)+(k==1?0.:.16)+.1);wp=seat(l);nn=seat(vec3(-a.w*sin(g),0,cos(g)))-iA.xyz;uv=vec2((a.x*.996+.002+a.z)*.5,a.y);q2=p;inf=iC;who=vec2(a.z,a.w);gl_Position=cam*vec4(wp,1);}`;
const FS_WING = GLSL + NOISE + LIGHT + `uniform sampler2D T,I,Q;uniform float half_;in vec3 wp,nn;in vec2 uv,q2;in vec4 inf;flat in vec2 who;out vec4 o;
void main(){vec4 f=texture(T,uv);if(f.x>0.)discard;float edge=0.;
#ifndef SMALL
vec4 st=texelFetch(Q,ivec2(texelFetch(I,ivec2(uv*vec2(512.,256.)),0).x+(who.y<0.?half_:0.)+.5,0),0);if(st.x>0.)discard;edge=st.y*(smoothstep(.30,.0,f.w)*1.2+.05);
#endif
  vec3 V=normalize(eye-wp),n=normalize(nn);float up=dot(n,V);bool under=up<0.;if(under)n=-n;vec2 root=who.x>.5?vec2(.5,.5):vec2(.5,1.5),d=q2-root;float r=length(d),q=r/(r-f.x*1.55+.001),an=atan(d.y,d.x);
  float ray=ns(vec2(an*34.,r*.55+who.x*7.)),fine=ns(vec2(an*90.,r*1.6)),bd=smoothstep(.70,.80,q+.05*ray+(who.x<.5?.035*smoothstep(5.,10.,q2.y):0.));
  vec3 H=normalize(key+V),c=mix(deep,mid,smoothstep(.02,.40,q));c=mix(c,pale,.60*smoothstep(.36,.72,q)*(.35+.65*ray));c*=.72+.42*fine;                                  // луска
  float sweep=dot(n,H),sheen=pow(max(sweep,0.),9.),band=pow(max(sin(q*5.5-up*5.+.5*ray),0.),3.);c=mix(c,alt*1.1,.45*band*(1.-bd));
  c*=.30+.80*pow(max(dot(n,key),0.),1.4)+.12*fire;c+=(pale*.55+mid*.6)*sheen*.75*(.6+.6*ray);
  vec3 dark=deep*.16+vec3(.004,.004,.012);c=mix(c,dark+pale*sheen*.10+mid*.05*ray,bd);
  float sp=smoothstep(.05,-.10,f.z);c=mix(c,mix(pale,vec3(1.,.93,.80),.45)*(.62+.35*sheen),sp*smoothstep(.62,.72,q));c+=mid*.22*smoothstep(.40,.0,f.z)*(1.-sp)*bd;
  float vn=smoothstep(.135,.055,f.y);c=mix(c,mix(vec3(.95,.56,.18),vec3(1.,.80,.46),sheen)*(.26+.60*max(dot(n,H),0.)+.25*fire),vn*mix(.85,.40,bd));
  float rim=smoothstep(-.17,-.05,f.x);c=mix(c,mix(vec3(1.,.66,.28),pale,.35)*(.50+.55*sheen+.3*fire),rim*.85);if(under)c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*mix(vec3(1.),mid*1.6+.1,.7),.45)*.72;
  c+=vec3(1.,.50,.13)*edge*1.05;
#ifdef SMALL
c*=1.+.6*inf.x;c+=mid*.08;c*=mix(.26,1.12,smoothstep(-9.,11.,wp.z+4.*inf.y));c+=pale*inf.y*(1.-bd)*.9;
#endif
  o=vec4(tone(c),1);}`;
const VS_BODY = GLSL + FOLD + SEAT + `layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in float k;uniform mat4 cam;out vec3 wp,nn,lp;out float kind;out vec4 inf;void main(){float s=k<.5?1.:1.;vec3 l=a;l.z-=.02*sin(TAU*10.*t/LOOP)*l.y*step(l.y,0.);wp=seat(l);nn=seat(n)-iA.xyz;lp=a;kind=k;inf=iC;gl_Position=cam*vec4(wp,1);}`;
const FS_BODY = GLSL + NOISE + LIGHT + `uniform float gone;in vec3 wp,nn,lp;in float kind;in vec4 inf;out vec4 o;void main(){float hole=ns(lp.xy*vec2(3.4,2.6)+lp.z*3.)*.75+.25*ns(lp.xy*7.);vec3 V=normalize(eye-wp),n=normalize(nn);
#ifndef SMALL
float e=gone*1.15-hole;if(e>0.)discard;float burn=smoothstep(-.16,0.,e)*step(.001,gone);
#else
float burn=0.;
#endif
  float fur=ns(vec2(atan(lp.x,lp.z)*7.,lp.y*5.)),ring=smoothstep(.62,.95,sin(lp.y*7.4))*step(lp.y,.2),dl=max(dot(n,key),0.),sp=pow(max(dot(n,normalize(key+V)),0.),10.);vec3 b=mix(deep*.45+vec3(.010,.009,.016),mid*.45+pale*.12,.30*fur+.25*smoothstep(.6,1.8,lp.y)*step(lp.y,2.6)),g=vec3(1.,.62,.24);
  vec3 c=b*(.25+1.5*dl)+pale*.30*sp+g*ring*(.18+.6*dl+.6*sp)+mid*.5*pow(1.-max(dot(n,V),0.),2.);if(kind>.5)c=g*(.30+.7*dl+.8*sp);c+=vec3(1.,.55,.18)*burn*2.;c+=g*pow(max(dot(n,normalize(vec3(.1,-.8,-.4))),0.),2.)*.12;o=vec4(tone(c),1);}`;
const VS_ROSE = GLSL + `layout(location=0) in vec2 a;uniform sampler2D R;uniform mat4 cam;uniform float t;out vec3 wp,nn;out vec4 q,id;const float TAU=6.2831853;
void main(){int r=gl_InstanceID/${PER};float i=float(gl_InstanceID%${PER});vec4 A=texelFetch(R,ivec2(r,0),0),B=texelFetch(R,ivec2(r,1),0),C=texelFetch(R,ivec2(r,2),0);float o=B.w,s1=C.y*TAU,k=(i+.5)/${PER}.,w=a.x,h=a.y;if(A.w<.02){gl_Position=vec4(2,2,2,1);return;}
  float rnd=fract(sin(i*12.9898+C.y*78.233)*43758.5453),wide=pow(sin(3.14159*pow(h,.72)*.93+.10),.62),ang=i*2.39996+s1,open=mix(.04,1.30,pow(k,1.7))*(.16+.90*o),L=mix(.50,.98,pow(k,.8)),wd=mix(.95,.98,k),hb=h*L,bend=open*(.35+.95*h)+.55*h*h*h*k*o;
  float rr=(.03+.20*k)+hb*sin(bend)*.90,y=hb*cos(bend*.86)-.10*k,g=ang+w*wd*mix(1.15,.74,k)*wide;vec3 p=vec3(cos(g)*(rr+.03*w*w),sin(g)*(rr+.03*w*w),y),rad=vec3(cos(g),sin(g),0),e1=vec3(-sin(g),cos(g),0)*(rr+.1),e2=vec3(rad.xy*sin(bend+.4),cos(bend+.4)),nl=normalize(cross(e1,e2));
  vec3 N=normalize(B.xyz),X=normalize(cross(abs(N.y)<.9?vec3(0,1,0):vec3(1,0,0),N));mat3 M=mat3(X,cross(N,X),N);wp=A.xyz+M*(p*A.w);nn=M*nl;q=vec4(w,h,k,C.z);id=vec4(C.y,rnd,C.x,o);gl_Position=cam*vec4(wp,1);}`;
const FS_ROSE = GLSL + LIGHT + `in vec3 wp,nn;in vec4 q,id;out vec4 o;void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;float h=q.y,ao=mix(.10,1.,smoothstep(.20,.98,h)*mix(.42,1.,q.z));
  vec3 b=mix(rd,rm,smoothstep(.05,.85,h)*.88+.12*id.y);b=mix(b,rp,.30*pow(h,5.)+q.w*.72);b*=.80+.36*id.y;float dl=dot(n,key),low=id.z;vec3 L=S-wp;float dd=length(L);vec3 H=normalize(key+V);
  vec3 c=b*1.05*pow(clamp(dl*.80+.20,0.,1.),1.5)*ao*low+pow(b,vec3(1.3))*max(-dl,0.)*.7*ao*low;c+=(b*.75+.03)*(mid*.8+pale*.4)*fire*max(dot(n,L/dd)*.7+.3,0.)*22./(8.+dd*dd*.10)*ao*.30;c+=b*vec3(.05,.055,.10)*.9*ao*low;c+=vec3(1.,.85,.8)*.16*pow(max(dot(n,H),0.),18.)*low;
  c=tone(c);o=vec4(max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.2),0.),1);}`;
const VS_LEAF = GLSL + `layout(location=0) in vec2 a;layout(location=1) in vec4 b;layout(location=2) in vec4 d;layout(location=3) in vec4 e;uniform mat4 cam;uniform float t;out vec3 wp,nn;out vec4 q;
void main(){vec3 T=normalize(d.xyz),N=normalize(e.xyz-T*dot(e.xyz,T)),X=cross(T,N);float w=a.x*sin(3.1416*pow(a.y,.75)*.98)*.42,z=.30*abs(a.x)*sin(3.1416*a.y)*.35-.28*a.y*a.y+.04*sin(${(W * 5).toFixed(7)}*t+d.w*40.)*a.y;wp=b.xyz+(X*w+T*a.y+N*z)*b.w;nn=normalize(N-X*a.x*.5+T*a.y*.5);q=vec4(a,d.w,e.w);gl_Position=cam*vec4(wp,1);}`;
const FS_LEAF = GLSL + LIGHT + `in vec3 wp,nn;in vec4 q;out vec4 o;void main(){vec3 V=normalize(eye-wp),n=normalize(nn);if(dot(n,V)<0.)n=-n;vec3 b=mix(vec3(.012,.055,.030),vec3(.055,.15,.05),q.z)*(1.-.35*smoothstep(.12,.0,abs(q.x))),L=S-wp;float dd=length(L),low=mix(1.,.20,min(1.,q.w/4.));
  vec3 c=b*(max(dot(n,key),0.)*1.5+.14)*low+(b+.01)*(mid+pale)*fire*max(dot(n,L/dd)*.7+.3,0.)*8./(8.+dd*dd*.10)+vec3(.5,.7,.9)*.05*pow(max(dot(n,normalize(key+V)),0.),10.)*low;o=vec4(tone(c),1);}`;
const FS_BACK = GLSL + NOISE + LIGHT + `in vec2 uv;uniform mat4 cam;uniform float ratio,t;out vec4 o;const float W=${W.toFixed(8)};
void main(){vec4 q=cam*vec4(S,1);vec2 p=(uv*2.-1.-q.xy/q.w)*vec2(ratio,1.)/min(1.,ratio*1.35);float d=length(p),a=atan(p.y,p.x),f=fbm(p*1.6+vec2(sin(W*t),cos(W*t))*.22),g=fbm(p*3.1+f*1.7+vec2(cos(W*t),sin(W*t))*.2);
  vec3 c=mix(vec3(.0007,.0010,.0036),vec3(.0004,.0005,.0020),smoothstep(.2,1.7,d));c+=vec3(.006,.009,.030)*f*g*g*2.0*exp(-d*.7);c+=(mid*.75+alt*.25)*(.026*exp(-d*2.6)+.020*g*g*exp(-d*1.5))*(.45+.75*fire);
  float r=ns(vec2(a*4.+sin(W*t)*.8,3.))*ns(vec2(a*9.-cos(W*t)*.9,8.));r=mix(r,ns(vec2(abs(a)*4.,1.)),smoothstep(2.9,3.14,abs(a)));c+=(pale*.6+mid)*r*.038*exp(-d*1.9)*fire;
  vec2 G=(uv*vec2(ratio,1.))*34.,i=floor(G);float s=h1(i+4.);vec2 z=fract(G)-.5-(vec2(h1(i+9.),h1(i+2.))-.5)*.6;c+=step(.93,s)*smoothstep(.10,.0,length(z))*(.3+.7*h1(i+1.))*(.6+.4*sin(W*floor(3.+s*90.-81.)*t+s*99.))*vec3(.6,.75,1.)*.7*smoothstep(.35,1.,d);o=vec4(tone(c),1);}`;
const VS_GLOW = GLSL + `layout(location=0) in vec4 a;layout(location=1) in vec4 c;uniform mat4 cam;uniform float ratio;out vec2 p;out vec4 k;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;k=c;gl_Position=cam*vec4(a.xyz,1);gl_Position.xy+=p*a.w*cam[1][1]*vec2(1./ratio,1.);}`;
const FS_GLOW = GLSL + `in vec2 p;in vec4 k;out vec4 o;void main(){float d=length(p);o=vec4(k.rgb*(exp(-d*4.6)*.75+smoothstep(.22,.05,d))*smoothstep(1.,.55,d),0);}`;

const look = { yaw: 0, pitch: 0 }, want = { yaw: 0, pitch: 0 }, finger = { at: [0, 0, 0], soft: [0, 0, 0], heat: 0, on: false, off: -9 }; let clock = 0, cam, dust, B;
function build(K) {
  const { gl } = K, q = random(4), d = drawWings(); wing = wingMesh(20); body = bodyMesh(14); const small = wingMesh(5), slim = bodyMesh(5); leaves = garden();
  const def = s => s.replace('precision highp float;', '#define SMALL\nprecision highp float;'), buf = (d, i, n, each = 0, stride = 0, off = 0) => { if (d) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); buf.last = b; } gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); if (each) gl.vertexAttribDivisor(i, 1); return buf.last; };
  pr = { wing: K.program(VS_WING, FS_WING), small: K.program(def(VS_WING), def(FS_WING)), body: K.program(VS_BODY, FS_BODY), slim: K.program(def(VS_BODY), def(FS_BODY)), rose: K.program(VS_ROSE, FS_ROSE), leaf: K.program(VS_LEAF, FS_LEAF), back: K.program(VS_FULL, FS_BACK), glow: K.program(VS_GLOW, FS_GLOW) };
  tex = { F: K.texture(TEX * 2, TEX, d.F, { f: gl.RGBA16F, filter: gl.LINEAR }), I: K.texture(TEX * 2, TEX, d.I, { f: gl.RGBA32F }), half: d.half };
  const n = cells.length + 8; inst = new Float32Array(n * 16); state = { q: new Float32Array(n * 4), r: new Float32Array((bed.length + 2) * 12) }; state.Q = K.texture(n, 1, state.q, { f: gl.RGBA32F }); state.R = K.texture(bed.length + 2, 3, state.r, { f: gl.RGBA32F });
  const array = f => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }, index = d => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); }, share = () => { if (!inst.buf) inst.buf = buf(inst, 3, 4, 1, 64); gl.bindBuffer(gl.ARRAY_BUFFER, inst.buf); for (let i = 0; i < 4; i++) buf(null, 3 + i, 4, 1, 64, i * 16); }, mesh = b => { buf(b.v, 0, 3, 0, 28); buf(null, 1, 3, 0, 28, 12); buf(null, 2, 1, 0, 28, 24); };
  const pv = [], pi = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) pv.push(i / 1.5 - 1, j / 4); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; pi.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } const P = new Float32Array(pv), I = new Uint16Array(pi);
  go = { wing: array(() => { buf(wing.v, 0, 4); index(wing.t); }), small: array(() => { buf(small.v, 0, 4); share(); index(small.t); }), body: array(() => { mesh(body); index(body.t); }), slim: array(() => { mesh(slim); share(); index(slim.t); }), rose: array(() => { buf(P, 0, 2); index(I); }), leaf: array(() => { buf(P, 0, 2); for (let i = 0; i < 3; i++) buf(i ? null : leaves, 1 + i, 4, 1, 48, i * 16); index(I); }), glow: array(() => { motes.buf = buf(motes, 0, 4, 1, 32); buf(null, 1, 4, 1, 32, 16); }), ns: small.t.length, nb: slim.t.length };
  const seats = bed.filter(r => Math.abs(r.p[0]) < 10.5 && r.deep < 4 && r.open > .5); let taken = 0;
  cells.forEach((c, i) => { const far = Math.hypot(c.p[0], c.p[1] - .5) / 13, r = q(), kind = q(); Object.assign(c, { seed: q(), leave: GO + .075 * far + .018 * q(), back: HOME + .075 * (1 - far) + .035 * q(), size: .115 + .075 * q() ** 2, q: 0, hit: 1e9, free: 0, beat: 34 + (q() * 26 | 0), ph: q() * TAU, spin: (q() < .82 ? 1 : -1) * (3 + (q() * 3 | 0)), g0: q() * TAU, R: 3 + 10 * r ** .7, y: lerp(-11, 19, q()), z: 7 + 9 * q(), m: 2 + (q() * 4 | 0) });
    if (kind < .16 && taken < seats.length) c.rose = seats[(taken++ * 7) % seats.length]; else if (kind < .27) { c.R = 11 + 7 * q(); c.z = 19 + 6 * q(); c.y = lerp(-8, 11, q()); c.spin = Math.sign(c.spin) * (2 + (q() * 2 | 0)); } });
  for (let i = 0; i < 8; i++) cells.push({ wild: true, p: [0, 0], wing: 0, side: 1, seed: q(), leave: -9, back: 9, size: .085 + .05 * q(), q: 1, hit: 1e9, free: 0, beat: 34 + (q() * 26 | 0), ph: q() * TAU, spin: (i % 2 ? 1 : -1) * (1 + (q() * 2 | 0)), g0: i / 8 * TAU, R: 8 + 4 * q(), y: lerp(-9, 14, (i * 5 % 8) / 7), z: 9 + 4 * q(), m: 2 + (q() * 3 | 0) });
  dust = Array.from({ length: 170 }, () => ({ g: q() * TAU, r: 3 + 22 * q() ** .7, z: (q() - .3) * 22, w: 1 + (q() * 3 | 0), s: q() * TAU, k: q() }));
}
const matrix = (X, Y, Z, eye, a, b, c, d) => { const tr = [X, Y, Z].map(v => -dot(v, eye)), M = []; for (let i = 0; i < 4; i++) { const g = i < 3 ? [X[i], Y[i], Z[i]] : tr; M.push(g[0] * a, g[1] * b, g[2] * c + (i === 3 ? d : 0), -g[2]); } return M; };
function camera(K, t) {
  const w = W * t, wide = K.aspect > 1, yaw = look.yaw + .07 * Math.sin(w), pitch = .03 + look.pitch + .025 * Math.sin(w * 2), at = wide ? [0, -2.6, 0] : [0, -1.2, 0], ty = Math.tan(.33), tx = ty * K.aspect, R = wide ? 16 / ty : Math.min(11.7 / tx, 100);
  const eye = [at[0] + Math.sin(yaw) * Math.cos(pitch) * R, at[1] + Math.sin(pitch) * R, at[2] + Math.cos(yaw) * Math.cos(pitch) * R], Z = norm(eye.map((e, i) => e - at[i])), X = norm(cross([0, 1, 0], Z)), Y = cross(Z, X), zn = 4, zf = 160; return { eye, X, Y, Z, tn: [tx, ty], M: matrix(X, Y, Z, eye, 1 / tx, 1 / ty, (zf + zn) / (zn - zf), 2 * zn * zf / (zn - zf)) };
}
function pose(t) { // де великий метелик і куди повернутий
  const w = W * t, y = .30 + .22 * Math.sin(w + .6), x = -.30 + .10 * Math.sin(w * 2 + 1), r = -.24 + .07 * Math.sin(w * 2), rot = (v, i, j, a) => { const c = Math.cos(a), s = Math.sin(a), o = v.slice(); o[i] = v[i] * c - v[j] * s; o[j] = v[i] * s + v[j] * c; return o; }, all = v => rot(rot(rot(v, 1, 2, x), 2, 0, y), 0, 1, r);
  const lift = fold(t - .25) - .5; return { c: [.35 * Math.sin(w * 2 + 2), 2.1 - .55 * lift + .3 * Math.sin(w * 3), 0], F: all([0, 1, 0]), U: all([0, 0, 1]), X: all([1, 0, 0]) };
}
const seat = (b, l) => [0, 1, 2].map(i => b.c[i] + b.X[i] * l[0] + b.F[i] * l[1] + b.U[i] * l[2]);
function path(c, t) { // вільний політ маленького метелика, теж замкнений
  if (c.rose) { const r = c.rose; return add(add(r.p, r.n, r.size * .62), [0, .05 * Math.sin(W * 4 * t + c.ph), 0]); }
  const g = c.g0 + W * c.spin * t, R = c.R * (1 + .22 * Math.sin(W * c.m * t + c.ph)); return [Math.cos(g) * R + .8 * Math.sin(W * (c.m + 5) * t + c.ph), c.y + 2.6 * Math.sin(W * c.m * t + c.ph * 2) + .35 * Math.sin(c.beat * W * t + c.ph) + .7 * Math.cos(W * (c.m + 7) * t), Math.sin(g) * c.z + 3];
}
function frame(K, t, dt) {
  const { gl } = K, k = 1 - Math.exp(-dt * 5), p = wrap(t / LOOP); clock += dt; for (const i in want) look[i] += (want[i] - look[i]) * k; if (!K.held) for (const i in want) want[i] *= Math.exp(-dt * .4);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) col[i][j] += (TINTS[tint][i + 1][j] - col[i][j]) * (1 - Math.exp(-dt * 2.5)); finger.heat += ((finger.on ? 1 : 0) - finger.heat) * (1 - Math.exp(-dt * (finger.on ? 2.2 : 1.6))); finger.soft = mix3(finger.soft, finger.at, 1 - Math.exp(-dt * 7));
  cam = camera(K, t); B = pose(t); const key = norm([-.38, .62, .70]); let gone = 0, live = 0;
  cells.forEach((c, i) => {
    const up = clock > c.hit && (finger.on || clock < c.free); c.q = clamp(c.q + (up ? dt / .95 : -dt / 1.7)); if (!up && c.q === 0 && !finger.on) c.hit = 1e9; const a = Math.max(c.wild ? 1 : smooth(0, 1, (p - c.leave) / .075) * (1 - smooth(0, 1, (p - c.back) / .085)), smooth(0, 1, c.q)); if (!c.wild) gone += a;
    const heat = Math.max(smooth(c.leave - .030, c.leave, p) * (p < c.leave + .1 ? 1 : 0), (1 - smooth(0, .045, p - c.back - .085)) * (p > c.back + .085 ? 1 : 0), clamp(1 - Math.abs(clock - c.hit) * 5), 0); state.q[i * 4] = a > 1e-4 ? a : 0; state.q[i * 4 + 1] = heat; if (a <= 1e-4) return;
    const g = angle(c.p, c.wing, t), home = seat(B, bend(c.p, c.side, c.wing, g)), nm = add(add([0, 0, 0], B.X, -c.side * Math.sin(g)), B.U, Math.cos(g)), h = finger.heat * (c.rose ? .75 : .9), orb = s => { const u = s * (2.2 + c.seed * 1.6) * (c.spin > 0 ? 1 : -1) + c.g0, r = 2.4 + 9 * c.seed; return add(finger.soft, [Math.cos(u) * r, Math.sin(u * 1.3 + c.ph) * r * .95, Math.sin(u + c.ph) * r * 1.1 + 2]); };
    const at = s => { let q = path(c, t + s); if (h > .003) q = mix3(q, orb(clock + s), h); return q; }, q0 = at(0), q1 = at(.05), e = a * a * (3 - 2 * a), arc = Math.sin(Math.PI * e), pos = add(add(mix3(home, q0, e), nm, .12 + 3.2 * arc), [Math.sin(c.ph + e * 5) * 1.6 * arc, Math.cos(c.ph * 2 + e * 4) * 1.2 * arc, 0]);
    const sit = c.rose ? smooth(.85, 1, a) * (1 - h) : 0, v = add(add(q1, q0, -1), add(q0, home, -1), .012 * arc), fly = norm(add(v, [0, .02, 0])), fw = norm(mix3(mix3(B.F, fly, smooth(.05, .5, a)), c.rose ? norm([c.side * .7, .8, .1]) : fly, sit)); let un = norm(mix3(nm, c.rose && sit > .5 ? c.rose.n : [.35 * Math.sin(c.ph), .55, .85], smooth(.05, .6, a))); un = norm(add(un, fw, -dot(un, fw)));
    const flap = lerp(.62 + .62 * Math.sin(c.beat * W * t + c.ph), .75 + .5 * Math.sin(W * 5 * t + c.ph), sit) * smooth(0, .22, a); inst.set([...pos, c.size * lerp(1, 1.15, sit) * lerp(.72, 1, smooth(0, .4, a)), ...fw, flap, ...un, a, c.seed, .30 * (1 - smooth(.02, .30, a)), 0, 0], live++ * 16);
  }); gone /= tex.half * 2;
  // троянди: клумба й дві на задніх крилах
  const D = state.r, N = bed.length + 2, fire = .62 + .30 * Math.cos(fold(t) * 1.6) + 1.1 * Math.exp(-(((p - GO - .01) / .016) ** 2)) + .9 * Math.exp(-(((p - .905) / .02) ** 2)), put = (i, pos, size, n, open, low, seed, pale) => { D.set([...pos, size], i * 4); D.set([...n, open], (N + i) * 4); D.set([low, seed, pale, 0], (N * 2 + i) * 4); };
  bed.forEach((r, i) => put(i, add(r.p, [.12 * Math.sin(W * 3 * t + r.p[0] * .4), .08 * Math.sin(W * 4 * t + r.seed * 9), 0]), r.size, norm(add(r.n, [.06 * Math.sin(W * 3 * t + r.p[0] * .4), 0, 0])), r.open + .05 * Math.sin(W * 5 * t + r.seed * 9), [1, .74, .48, .30, .20][r.deep], r.seed, r.pale)); const bud = 1 - smooth(.02, .45, gone);
  [1, -1].forEach((s, i) => { const P = [5.55, -2.75], g = angle(P, 1, t), l = bend(P, s, 1, g), n = add(add([0, 0, 0], B.X, -s * Math.sin(g)), B.U, Math.cos(g)); put(bed.length + i, add(seat(B, l), n, .05), 1.75 * bud, norm(n), .35 + .6 * bud, 1, .3 + i * .37, 0); });
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, state.R); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 3, gl.RGBA, gl.FLOAT, D); gl.bindTexture(gl.TEXTURE_2D, state.Q); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, state.q.length / 4, 1, gl.RGBA, gl.FLOAT, state.q);
  const w = W * t; let nm = 0; const glow = (q, r, c, f) => { if (nm < 200) motes.set([...q, r, c[0] * f, c[1] * f, c[2] * f, 0], nm++ * 8); }; if (finger.heat > .02) glow(finger.soft, 3.2, [1, .62, .28], finger.heat * .55);
  for (const d of dust) { const g = d.g + w * d.w, r = d.r * (1 + .12 * Math.sin(w * 2 + d.s)); glow([Math.cos(g) * r, Math.sin(g) * r * .8 + 1.5 * Math.sin(w * d.w + d.s * 2), d.z + 2 * Math.sin(w + d.s)], .11 + .16 * d.k * d.k, [1, .62, .28], (.16 + .34 * fire) * (.45 + .55 * Math.sin(w * (5 + d.w) + d.s * 5)) * (1 - .5 * d.r / 30)); }
  const use = q => { gl.useProgram(q.p); const u = q.u; gl.uniformMatrix4fv(u.cam, false, cam.M); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.key, key); gl.uniform3fv(u.S, B.c); gl.uniform1f(u.fire, fire); gl.uniform1f(u.t, t); gl.uniform1f(u.ratio, K.aspect); gl.uniform1f(u.gone, gone > .001 ? smooth(.12, .85, gone) : 0); gl.uniform1f(u.half_, tex.half); ['deep', 'mid', 'pale', 'alt', 'rd', 'rm', 'rp'].forEach((n, i) => gl.uniform3fv(u[n], col[i]));
    gl.uniform4f(u.iA, ...B.c, 1); gl.uniform4f(u.iF, ...B.F, 0); gl.uniform4f(u.iU, ...B.U, 0); gl.uniform4f(u.iC, 0, 0, 0, 0); gl.uniform4fv(u['box[0]'] || u.box, WINGS.flatMap(w => [...w.lo, ...w.size])); K.bind(q, 'T', 1, tex.F); K.bind(q, 'I', 2, tex.I); K.bind(q, 'Q', 3, state.Q); K.bind(q, 'R', 4, state.R); };
  const draw = (q, v, n, c = 0) => { use(q); gl.bindVertexArray(v); if (c) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, c); else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); };
  gl.disable(gl.BLEND); gl.depthMask(true); K.scene(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); use(pr.back); K.full(); gl.enable(gl.DEPTH_TEST);
  draw(pr.wing, go.wing, wing.t.length); draw(pr.body, go.body, body.t.length); draw(pr.leaf, go.leaf, 72, leaves.length / 12); draw(pr.rose, go.rose, 72, N * PER);
  if (live) { gl.bindBuffer(gl.ARRAY_BUFFER, inst.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, live * 16); draw(pr.small, go.small, go.ns, live); draw(pr.slim, go.slim, go.nb, live); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); use(pr.glow); gl.bindVertexArray(go.glow); gl.bindBuffer(gl.ARRAY_BUFFER, motes.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, motes, 0, nm * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nm); gl.depthMask(true); gl.bindVertexArray(null);
}
const world = p => { const { eye, X, Y, Z, tn } = cam, d = [0, 1, 2].map(i => X[i] * p[0] * tn[0] + Y[i] * p[1] * tn[1] - Z[i]); return add(eye, d, (2 - eye[2]) / d[2]); };
function scatter(at) { for (const c of cells) { const h = seat(B, bend(c.p, c.side, c.wing, angle(c.p, c.wing, K0.t))), d = Math.hypot(h[0] - at[0], h[1] - at[1]); if (c.hit > 1e8) c.hit = clock + d / 26 + .08 * c.seed; c.free = c.hit + 2.6 + 1.6 * c.seed; } }
let K0; const scene = {
  code: [curve, segs, drawWings, bodyMesh, garden, pose, path, frame, scatter], focus: [.5, .54], glow: .24, file: 'metelyk.png', init(K) { K0 = K; build(K); }, frame,
  down(K, p) { if (!cam) return; finger.at = world(p); if (finger.heat < .05) finger.soft = finger.at.slice(); finger.on = true; scatter(finger.at); },
  up() { finger.on = false; for (const c of cells) if (c.hit < 1e8) c.free = Math.max(c.free, clock + .9 + 1.7 * c.seed); },
  move(K, p, dx, dy) { if (!cam) return; finger.at = world(p); want.yaw = clamp(want.yaw - dx * .6, -.6, .6); want.pitch = clamp(want.pitch + dy * .35, -.25, .35); },
  key(K, k) { if (k === 'ArrowLeft') want.yaw = clamp(want.yaw - .15, -.6, .6); else if (k === 'ArrowRight') want.yaw = clamp(want.yaw + .15, -.6, .6); else if (k === ' ' || k === 'Enter') scatter([0, 2, 0]); else return false; return true; },
  color(K) { tint = (tint + 1) % TINTS.length; K.say(TINTS[tint][0] + ' метелик'); show(); try { localStorage['metelyk-color'] = tint; } catch {} }
};
const show = () => { document.getElementById('dot').style.background = `rgb(${TINTS[tint][2].map((x, i) => Math.sqrt(lerp(x, TINTS[tint][3][i], .3)) * 255 | 0)})`; };
const asked = +(new URLSearchParams(location.search).get('kolir') ?? (() => { try { return localStorage['metelyk-color'] || 0; } catch { return 0; } })()); if (TINTS[asked]) { tint = asked; col = TINTS[asked].slice(1).map(c => c.slice()); }
show(); Kod(scene);
