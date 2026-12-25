/* Пів серця. Ніч, сніг, одна троянда на пагорбі, а в тебе пів серця й порожні кишені. Символи коду лежать на самій формі:
   рядами по пелюстках, по схилу, по стеблу. Рух рахується з часу t, тож за LOOP секунд замикається. */
'use strict';
const LOOP = 30, W = TAU / LOOP, PETALS = 20, BEATS = 24, HEAD = 5.05, SLOPE = 17.5;
const TINTS = [['Червона', [.20, .000, .004], [1, .010, .022], [1, .36, .32]], ['Рожева', [.20, .008, .07], [1, .16, .36], [1, .74, .82]], ['Біла', [.10, .10, .14], [.80, .80, .92], [1, .98, .95]], ['Синя', [.006, .016, .22], [.07, .20, 1], [.55, .76, 1]], ['Золота', [.18, .045, .002], [1, .40, .04], [1, .84, .48]]];
const CHARS = ` .,:;'"^~-_=+*<>/\\|()[]{}!?#%&$@0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ·×`, G = s => Math.max(0, CHARS.indexOf(s));
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), wrap = x => (x % 1 + 1) % 1;
const hill = (x, z) => (z > 0 ? -.215 * z - .0046 * z * z : -.10 * z * z * (z > -4 ? 1 : 0) - (z <= -4 ? 1.6 - .9 * (z + 4) : 0)) - .0125 * x * x * (1 + .02 * Math.max(0, z)) + .10 * Math.sin(x * .55 + z * .31) + .07 * Math.sin(x * .9 - z * .52 + 2);
let pr, go, atlas, script, tint = 0, col = TINTS[0].slice(1).map(c => c.slice());

const HEADER = GLSL + `uniform mat4 cam;uniform vec3 eye,lamp;uniform float lit,t;const float W=${W.toFixed(8)};
float light(vec3 p){vec3 d=p-lamp;float s=1.35+.105*max(d.z,0.),a=d.z>0.?exp(-d.z*d.z/44.)*.90+.10*exp(-d.z*.17):exp(-d.z*d.z/7.),h=max(abs(d.y+.2*max(d.z,0.))-3.6,0.);return 1.25*lit*a*exp(-d.x*d.x/(2.*s*s))*exp(-h*h/11.)*mix(1.,.30,smoothstep(8.,15.,p.z));}
`;
const SPRITE = `uniform vec2 sheet;out vec2 uv;out vec4 c;vec2 q;void corner(){q=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;}void sign_(float g){g=floor(g+.5);uv=(vec2(mod(g,sheet.x),floor(g/sheet.x))+vec2(q.x+.5,.5-q.y))/sheet;}
`;
const FS_SIGN = GLSL + `uniform sampler2D A;in vec2 uv;in vec4 c;out vec4 o;void main(){float a=smoothstep(.12,.72,texture(A,uv).r);o=vec4(c.rgb*a,c.a*a);}`;
/* сніг на схилі */
const VS_HILL = HEADER + `layout(location=0) in vec3 a;out vec3 wp;void main(){wp=a;gl_Position=cam*vec4(a,1);}`;
const FS_HILL = GLSL + NOISE + HEADER.slice(GLSL.length) + `uniform vec3 mid;uniform float care;in vec3 wp;out vec4 o;void main(){float l=light(wp),r=length((wp-vec3(.1,0,1.1))*vec3(1.,0.,.62)),n=ns(wp.xz*vec2(.7,1.3))*.5+.5*ns(wp.xz*vec2(2.1,3.7));
  vec3 c=vec3(1.,.72,.36)*l*(.042+.030*n)+vec3(.0006,.0010,.0034)*(.5+.9*n)*exp(-max(wp.z,0.)*.10);c+=mid*(l*.10+.05*care)*exp(-r*r*.55);c*=1.-.6*exp(-dot(wp.xz,wp.xz)*9.);o=vec4(c,1);}`;
const VS_SNOW = HEADER + SPRITE + `layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec3 mid;uniform float care;
void main(){corner();sign_(a.w);float l=light(a.xyz),s=b.y;vec3 p=a.xyz+vec3(q.x*s*.72,q.y*s*.27,-q.y*s*1.15);float gl=pow(.5+.5*sin(W*floor(3.+b.z*9.)*t+b.w*6.283),14.)*step(.90,b.w);
  c.rgb=vec3(1.,.77,.42)*l*b.x*(.78+1.6*gl)+vec3(.16,.28,.75)*(.012+.040*gl)*b.x*(1.-min(l,1.))*smoothstep(19.,6.,a.z);float r=length((a.xyz-vec3(.1,0,1.1))*vec3(1.,0.,.62));c.rgb+=mid*(l*.55+.25*care)*exp(-r*r*.55)*b.x;c.a=0.;gl_Position=cam*vec4(p,1);if(dot(c.rgb,vec3(1))<.004)gl_Position=vec4(2,2,2,1);}`;
/* троянда: одна формула для скляної заливки й для символів на ній */
const ROSE = `uniform float open_,care,glint;uniform mat3 turn;uniform vec3 head;uniform vec3 deep,mid,pale;
vec3 petal(float i,float w,float h){float k=i/${PETALS - 1}.,a=i*2.39996+.5,v=abs(w),o=open_;
  float L=mix(1.50,2.55,pow(k,.8))*(1.+.20*k*pow(1.-v,2.)),hh=h*(1.-.30*pow(v,2.4)),b0=mix(1.15,1.62,k),b1=mix(-.10,.95,k*k)*mix(.22,1.,o)+.02,b2=mix(-.55,2.05,smoothstep(.10,.95,k))*mix(.10,1.,o),r=.05+.05*k,y=0.,ds=hh*L/8.;
  for(int j=0;j<8;j++){float s=(float(j)+.5)/8.*hh,th=mix(b0,b1,smoothstep(0.,.30,s))+b2*smoothstep(.46,1.05,s);r+=sin(th)*ds;y+=cos(th)*ds;}
  r=max(r,.04);float wd=mix(.74,1.42,pow(k,.6))*(.20+.80*smoothstep(0.,.60,h)),g=a+w*wd/max(r,.40);float e=v*v*h*h;y-=.46*k*o*e;r+=.20*k*o*e;y+=.055*k*h*h*sin(w*5.+a*3.);r*=1.+.11*w;return vec3(cos(g)*r,y,sin(g)*r);}
vec3 place(vec3 p){return head+turn*p;}
`;
const GLASS = `vec3 glass(vec3 p,vec3 n,float k,float h,float w,float rim){vec3 V=normalize(eye-p);float f=1.-abs(dot(n,V)),l=min(light(p),1.3);vec3 K=normalize(vec3(-.35,.8,.55)),H=normalize(K+V);float sp=pow(abs(dot(n,H)),26.),sw=pow(max(0.,1.-abs(p.x*.45+p.y*.8-glint)),3.);
  vec3 c=mix(deep,mid,.30+.55*h+.15*f);c=mix(c,pale,.05*h*h+.38*rim+.16*f*f);float g=l+.022;return c*(g*(.34+1.5*f*f+1.7*rim+.5*pow(abs(dot(n,K)),2.))+care*(.30+.6*rim))+mix(mid,pale,.6)*(sp*1.1*l+sw*.7*(.2+f+rim)*l);}
`;
const VS_FILL = HEADER + ROSE + GLASS + `layout(location=0) in vec2 a;uniform float which;out vec4 c;void main(){float e=.02;vec3 l=petal(which,a.x,a.y),u=petal(which,a.x+e,a.y)-l,v=petal(which,a.x,a.y+e)-l,p=place(l),n=normalize(turn*cross(u,v)+1e-6),V=normalize(eye-p);float f=1.-abs(dot(n,V)),k=which/${PETALS - 1}.;
  c.rgb=glass(p,n,k,a.y,a.x,0.)*(.075+.13*f)*mix(.35,1.,a.y);c.a=(.40+.34*f)*mix(.30,1.,clamp(light(p)+care,0.,1.));gl_Position=cam*vec4(p,1);}`;
const FS_FILL = GLSL + `in vec4 c;out vec4 o;void main(){o=c;}`;
const VS_PETAL = HEADER + SPRITE + ROSE + GLASS + `layout(location=0) in vec4 a;layout(location=1) in float g;uniform float which;
void main(){corner();sign_(g);float k=which/${PETALS - 1}.,e=.02,rim=a.w,keep=mix(.52,1.,pow(k,.7));vec2 w=a.xy;if(rim<.5&&floor(a.z*keep)==floor((a.z-1.)*keep)){gl_Position=vec4(2,2,2,1);return;}
  vec3 l=petal(which,w.x,w.y),u=petal(which,w.x+e,w.y)-l,v=petal(which,w.x,w.y-e)-l,p=place(l);u=turn*normalize(u+1e-6);v=-(turn*normalize(v+1e-6));vec3 n=normalize(cross(u,v)+1e-6);float side=max(smoothstep(.86,1.,abs(w.x))*smoothstep(.2,.5,w.y),rim);
  float s=mix(.118,.098,rim);p+=(u*q.x*s*.78+v*q.y*s*1.18)+n*.012;c.rgb=glass(p,n,k,w.y,w.x,side)*mix(.80,1.35,side)*mix(.30,1.,smoothstep(.10,.6,w.y));c.a=.0;gl_Position=cam*vec4(p,1);}`;
/* стебло, листя, дерева: символи, що знають своє місце */
const VS_PLACE = HEADER + SPRITE + `layout(location=0) in vec4 a;layout(location=1) in vec4 x;layout(location=2) in vec4 y;uniform vec3 near,far;uniform float live;uniform vec2 sway;
void main(){corner();sign_(a.w);vec3 p=a.xyz,n=normalize(cross(x.xyz,y.xyz)+1e-6);float b=live*p.y*p.y/${(HEAD * HEAD).toFixed(3)};p.x+=sway.x*b;p.z+=sway.y*b;vec3 V=normalize(eye-p);float f=1.-abs(dot(n,V)),l=light(p);c.rgb=mix(far,near*(l*(.35+1.1*f*f)+.5*pow(abs(dot(n,normalize(normalize(vec3(-.35,.8,.55))+V))),18.)*l),live)*x.w;c.a=y.w;p+=x.xyz*q.x+y.xyz*q.y;gl_Position=cam*vec4(p,1);}`;
/* сніг у повітрі: темний на тлі світла, світлий на тлі неба */
const VS_FLAKE = HEADER + SPRITE + `layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec3 X,Y;
void main(){corner();sign_(b.x);float H=26.,n=floor(b.y),fall=fract(a.y-n*t/${LOOP}.),s=a.w;vec3 p=vec3(a.x,fall*H-11.,a.z);p.x+=.55*sin(W*floor(2.+b.z*4.)*t+b.w*6.283)+.05*p.y+.35*sin(W*2.*t+a.z*.4);p.z+=.4*sin(W*3.*t+b.w*20.);
  float l=light(p),r=b.w*6.283+W*floor(b.z*7.-3.)*t*2.,near=smoothstep(11.,3.,length(eye-p));vec2 d=vec2(cos(r)*q.x-sin(r)*q.y,sin(r)*q.x+cos(r)*q.y)*s*vec2(1.,1.35);p+=X*d.x+Y*d.y;float A=.62*smoothstep(0.,.05,fall)*smoothstep(1.,.93,fall)*mix(1.,.55,near);
  c=vec4((vec3(1.,.84,.56)*min(l,1.)*.50+vec3(.24,.33,.62)*mix(.30,.085,near)*(.35+1.1*b.z))*A,A*.85);gl_Position=cam*vec4(p,1);}`;
const VS_GLOW = HEADER + `layout(location=0) in float z;uniform vec4 spot;uniform vec3 X,Y,tone;out vec2 p;out vec4 c;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;c=vec4(tone,0.);gl_Position=cam*vec4(spot.xyz+(X*p.x+Y*p.y)*spot.w,1);}`;
const FS_GLOW = GLSL + `in vec2 p;in vec4 c;out vec4 o;void main(){float d=length(p);o=vec4(c.rgb*(exp(-d*d*5.)*.5+exp(-d*7.)*.5)*smoothstep(1.,.6,d),0);}`;
/* серця й порожні клітинки внизу */
const VS_BAG = GLSL + SPRITE + `layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec4 bag;uniform float beat,full,dim,ratio;uniform vec3 mid,pale;
void main(){corner();sign_(a.w);vec2 p=a.xy,m=vec2(b.y,0.);float live=step(.5,b.x);if(b.z<.5){p=m+(p-m)*(1.+.13*beat);}float on=b.x<.5?0.:b.x<1.5?1.:smoothstep(b.w-.12,b.w+.02,full*1.14);
  vec3 dead=vec3(.42,.50,.80)*(b.z>1.5?.62:b.z>.5?.20:.30)*mix(.30,1.,dim);c.rgb=mix(b.x>1.5?vec3(0.):dead,mix(mid,pale,.10+.22*beat)*(.85+.9*beat),on);c.a=0.;p+=q*a.z*vec2(.78,1.12);gl_Position=vec4(bag.xy+p*bag.zw,0,1);}`;

const finger = { at: [0, 0, 0], soft: [0, 0, 1.2], heat: 0, on: false, care: 0, sky: 0, xy: [0, 0] }; let clock = 0, cam, music = null;
function rose() { // де на пелюстці лежить кожен символ: ряди впоперек і подвійна облямівка
  const v = []; let n = 0; for (let r = 1; r <= 17; r++) for (let i = 0, m = 27; i <= m; i++) v.push((i / m * 2 - 1) * .985, r / 17.7, i, 0, G(script[n++ % script.length])); for (const h of [.968, 1]) for (let i = 0; i <= 44; i++) v.push(i / 44 * 2 - 1, h, i, 1, G(script[n++ % script.length])); return new Float32Array(v);
}
function stem() { // стебло, шипи, чашолистки й три листки
  const v = [], q = random(5); let n = 0; const put = (p, x, y, k, a = 0) => v.push(...p, G(script[n++ % script.length]), ...x, k, ...y, a);
  const at = h => [.30 * Math.sin(h * .72) - .02 * h, h, .10 * Math.sin(h * .9)], dir = h => norm(add(at(h + .05), at(h - .05), -1));
  for (let i = 0; i < 64; i++) { const h = i / 63 * (HEAD - .02), d = dir(h), r = .078 - .004 * h; for (let j = 0; j < 9; j++) { const g = j / 9 * TAU + i * .2, o = [Math.cos(g), 0, Math.sin(g)], x = norm(cross(d, o)); put(add(at(h), o, r), x.map(e => e * .062), d.map(e => e * .095), 1); } }
  for (const [h, g] of [[1.1, .4], [2.05, 2.9], [3.1, .1], [3.9, 3.3]]) for (let i = 0; i < 6; i++) { const o = [Math.cos(g), .25, Math.sin(g)]; put(add(at(h), o, .07 + i * .035), [.05 * (1 - i / 7), 0, 0], [0, .08 * (1 - i / 7), 0], 1.3); }
  const blade = (p, d, up, L, wide, sag, bright) => { const s = norm(cross(d, up)), u = cross(s, d); for (let i = 1; i <= 22; i++) { const k = i / 22.5, half = wide * Math.sin(Math.PI * k ** .72) * (1 + .06 * Math.sin(k * 60)); for (let j = -7; j <= 7; j++) { const w = j / 7, c = add(add(add(p, d, L * k), s, half * w), u, .10 * Math.abs(w) * half * 3 - sag * k * k), edge = Math.abs(j) === 7 || j === 0; if (half < .10 && Math.abs(j) % 3) continue; const y = norm(add(d, u, -2 * sag * k / L)); put(c, s.map(e => e * .076), y.map(e => e * .105), (edge ? 1.7 : .55 + .25 * q()) * bright); } } };
  blade(at(1.70), norm([-1, .62, .30]), norm([.35, .55, 1]), 1.85, .56, .40, 1); blade(at(2.85), norm([1, .75, .25]), norm([-.45, .5, 1]), 1.60, .48, .36, 1); blade(at(1.05), norm([.9, .45, .5]), norm([-.2, .6, 1]), 1.10, .34, .26, .8);
  return new Float32Array(v);
}
function forest() { // ялини за пагорбом, ледь видні
  const v = [], q = random(9); let n = 0; for (let i = 0; i < 46; i++) { const x = (i / 45 - .5) * 74 + (q() - .5) * 2, z = -13 - 15 * q(), H = 5 + 7 * q() + Math.abs(x) * .10, y0 = -9.5 + H * .1 + Math.abs(x) * .06, rows = Math.ceil(H / .62); if (Math.abs(x) < 3.4) continue; for (let r = 0; r < rows; r++) { const k = r / rows, tier = (k * 5) % 1, wide = (1 - k) * H * .23 * (.62 + .5 * (1 - tier)) + .08, m = Math.max(1, Math.round(wide / .34)); for (let j = -m; j <= m; j++) { const e = Math.abs(j) === m; v.push(x + j / m * wide, y0 + k * H, z, G(e ? (j < 0 ? '/' : '\\') : script[n++ % script.length]), .40, 0, 0, (e ? 1.5 : .55 + .5 * q()) * (1 - (-13 - z) * .035), 0, .60, 0, 0); } } }
  return new Float32Array(v);
}
function ground() { // ряди символів на снігу; кроки того, хто прийшов
  const v = [], q = random(3), steps = Array.from({ length: 17 }, (_, i) => { const z = 2.6 + i * 1.02, x = .10 + .62 * Math.sin(z * .23) * (z / 9); return [x + (i % 2 ? .34 : -.34), z, .10 * Math.cos(z * .23)]; }); let n = 0;
  const E = [0, 1.5, 26], from = Math.atan2(hill(0, .02) - E[1], E[2]), to = -.64; for (let r = 0; r < 74; r++) { const a = lerp(from, to, (r / 73) ** 1.04); let z = 0; while (z < 23 && E[1] + Math.tan(a) * (E[2] - z) < hill(0, z)) z += .02; const D = E[2] - z, dx = D * .0088, m = Math.ceil(lerp(31, 24, r / 73) / dx);
    for (let j = -m; j <= m; j++) { const x = (j + (r % 2) * .5 + (q() - .5) * .25) * dx, zz = z + (q() - .5) * .05; if (Math.abs(x) > 9 && q() < .45) continue; let d = 9, side = 0; for (const s of steps) { const u = (x - s[0]) / .20, w = zz - s[1], e = Math.min(Math.hypot(u, (w + .14) / .30), Math.hypot(u * 1.25, (w - .34) / .17)); if (e < d) { d = e; side = w; } } const pit = smooth(1.12, .85, d), lip = Math.exp(-(((d - 1.25) / .16) ** 2)); v.push(x, hill(x, zz) + .02 - .09 * pit, zz, G(script[n++ % script.length]), (.62 + .5 * q()) * (1 - .86 * pit) + lip * (side < 0 ? 1.1 : .35), dx * 1.32, q(), q()); } }
  return new Float32Array(v);
}
function snowfall() { const v = [], q = random(12), S = [...'**+x·×**.+']; for (let i = 0; i < 1500; i++) { const near = i < 46, z = near ? lerp(15, 21, q()) : lerp(-9, 15, q()), spread = near ? 6 : 24; v.push((q() - .5) * 2 * spread * (z > 0 ? 1 - z * .02 : 1), q(), z, near ? .15 + .16 * q() : .10 + .17 * q() ** 2, G(S[q() * S.length | 0]), 1.5 + (q() * 2 | 0) + (near ? 0 : q() < .25 ? 1 : 0), q(), q()); } return new Float32Array(v); }
function pockets() { // десять сердець і дев'ять клітинок; ширина всього ряду 37 знаків
  const v = [], put = (x, y, s, g, kind, cx, part, k) => v.push(x, y, s, G(g), kind, cx, part, k); let n = 0;
  for (let h = 0; h < 10; h++) { const cx = -16.35 + h * 3.633, R = 1.34, f = a => [cx + R * 1.02 * Math.sin(a) ** 3, R * (.8125 * Math.cos(a) - .3125 * Math.cos(2 * a) - .125 * Math.cos(3 * a) - .0625 * Math.cos(4 * a))]; const M = 30; for (let i = 0; i < M; i++) { const a = (i + .5) / M * TAU, [x, y] = f(a); if (h === 0) put(x, y, .50, script[n++ % script.length], x < cx ? 1 : 0, cx, 0, 0); else put(x, y, .44, 'o', 0, cx, 1, 0); if (h === 0 && x >= cx) put(x, y, .50, script[n++ % script.length], 2, cx, 0, (y + R) / (2 * R)); }
    if (h === 0) for (let y = -R; y < R; y += .30) for (let x = -R; x <= R; x += .235) { const u = x / (R * 1.02), w = y / R, e = (u * u * 1.35 + (w * 1.12 + .08) ** 2 - .82); if (e ** 3 - u * u * 1.6 * (w * 1.12 + .08) ** 3 > -.012) continue; put(cx + x, y, .43, script[n++ % script.length], x < 0 ? 1 : 2, cx, 0, (y + R) / (2 * R)); } }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 37; i++) { const wall = i % 4 === 0; if (r === 1 && !wall) continue; put(i - 18, -3.1 - r * 1.62, r === 1 ? 1.35 : 1.05, r === 1 ? '|' : wall ? '+' : '-', 0, 0, i <= 4 ? 2 : 1, 0); }
  return new Float32Array(v);
}
function build(K) {
  const { gl } = K; script = [rose, stem, ground, camera, story, frame].map(f => f.toString()).join('').replace(/\s+/g, '').replace(/[^\x21-\x7e]/g, ''); atlas = K.atlas(CHARS); atlas.size = [atlas.cols, atlas.rows];
  pr = { hill: K.program(VS_HILL, FS_HILL), snow: K.program(VS_SNOW, FS_SIGN), fill: K.program(VS_FILL, FS_FILL), petal: K.program(VS_PETAL, FS_SIGN), place: K.program(VS_PLACE, FS_SIGN), flake: K.program(VS_FLAKE, FS_SIGN), glow: K.program(VS_GLOW, FS_GLOW), bag: K.program(VS_BAG, FS_SIGN) };
  const group = (data, sizes, each) => { const v = gl.createVertexArray(), w = sizes.reduce((a, b) => a + b, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, w * 4, o * 4); if (each) gl.vertexAttribDivisor(i, 1); o += n; }); v.n = data.length / w; return v; };
  const mesh = (nx, ny, f) => { const p = [], t = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(...f(i / nx, j / ny)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; t.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } const v = group(new Float32Array(p), [p.length / (nx + 1) / (ny + 1)]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), gl.STATIC_DRAW); v.n = t.length; return v; };
  go = { hill: mesh(110, 90, (u, k) => { const x = (u - .5) * 76, z = lerp(-6, 25, k); return [x, hill(x, z), z]; }), snow: group(ground(), [4, 4], 1), fill: mesh(18, 14, (u, k) => [u * 2 - 1, k]), petal: group(rose(), [4, 1], 1), stem: group(stem(), [4, 4, 4], 1), forest: group(forest(), [4, 4, 4], 1), flake: group(snowfall(), [4, 4], 1), bag: group(pockets(), [4, 4], 1) };
}
function camera(K, t) {
  const wide = K.aspect > 1, w = W * t, eye = [.16 * Math.sin(w) + .05 * Math.sin(w * 3), 1.5 + .10 * Math.sin(w * 2), 26], ty = wide ? Math.tan(.40) : Math.min(Math.tan(.52), 6.7 / 26 / K.aspect), tx = ty * K.aspect, pitch = Math.atan2(-1.5, 26) - Math.atan(ty * (wide ? -.14 : .05)) * 1;
  const Z = [0, -Math.sin(pitch), Math.cos(pitch)], X = [1, 0, 0], Y = cross(Z, X), n = 2, f = 90, tr = [X, Y, Z].map(v => -dot(v, eye)), M = []; for (let i = 0; i < 4; i++) { const g = i < 3 ? [X[i], Y[i], Z[i]] : tr; M.push(g[0] / tx, g[1] / ty, g[2] * (f + n) / (n - f) + (i === 3 ? 2 * n * f / (n - f) : 0), -g[2]); } return { eye, X, Y, Z, t: [tx, ty], M, wide };
}
/* одна подія на коло: світло гасне, лишається серце, а потім видно, що квітка досі стоїть */
const story = t => { const p = wrap(t / LOOP), f = k => .5 + .5 * Math.sin(k), dying = smooth(.55, .685, p), born = smooth(.752, .80, p), blink = p > .56 && p < .69 ? 1 - .55 * dying * (f(p * 900) * f(p * 370) > .42 ? 1 : 0) : p > .752 && p < .80 ? (f(p * 1100) > .35 ? 1 : .15) : 1, b = wrap(p * BEATS), thump = x => Math.exp(-((x / .055) ** 2)) + (x > 0 ? Math.exp(-x * 9) * .55 : 0), beat = thump(b - .10) + .55 * thump(b - .34);
  return { p, lamp: ((1 - dying) ** 1.5 + born) * blink * (1 + .05 * Math.sin(W * 7 * t) + .03 * Math.sin(W * 17 * t)), beat: Math.min(1, beat), dark: smooth(.64, .69, p) * (1 - smooth(.76, .80, p)), glint: lerp(-3, 9, smooth(.80, .93, p)) }; };
function touchPoint(p) { // куди світить палець: на сніг, а якщо він у небі, то в повітря
  const { eye, X, Y, Z, t } = cam, d = [0, 1, 2].map(i => X[i] * p[0] * t[0] + Y[i] * p[1] * t[1] - Z[i]); for (let k = 4; k < 27; k += .08) { const q = add(eye, d, k); if (q[1] < hill(q[0], q[2])) return q; } return add(eye, d, (eye[2] - 1.5) / -d[2]);
}
function frame(K, t, dt) {
  const { gl } = K, s = story(t); clock += dt; cam = camera(K, t); const ease = k => 1 - Math.exp(-dt * k), intro = K.film || K.calm ? 1 : smooth(1.6, 4.2, clock) * (clock < 3 && Math.sin(clock * 47) * Math.sin(clock * 19) > .3 ? .3 : 1);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) col[i][j] += (TINTS[tint][i + 1][j] - col[i][j]) * ease(2.5);
  const sway = [.16 * Math.sin(W * 4 * t) + .07 * Math.sin(W * 9 * t + 1), .06 * Math.sin(W * 5 * t)], bloom = [-.24 + sway[0], HEAD, -.10 + sway[1]]; if (finger.on) finger.at = touchPoint(finger.xy); finger.heat += ((finger.on ? 1 : 0) - finger.heat) * ease(finger.on ? 5 : 1.5); finger.soft = mix3(finger.soft, finger.on ? finger.at : [0, 0, 1.2], ease(finger.on ? 7 : 2));
  const px = [bloom, [0, 2.4, 0]].map(b => { const v = add(b, cam.eye, -1), z = -dot(v, cam.Z); return [dot(v, cam.X) / z / cam.t[0], dot(v, cam.Y) / z / cam.t[1]]; }), close = finger.on && px.some(q => Math.hypot((finger.xy[0] - q[0]) * K.aspect, finger.xy[1] - q[1]) < .30); finger.care = clamp(finger.care + dt * (close ? 1 / 2.6 : -1 / 5.5));
  const care = smooth(0, 1, finger.care), lit = lerp(s.lamp, Math.max(s.lamp, 1.12), finger.heat) * intro, lamp = finger.soft.slice(), open = lerp(.40 + .05 * Math.sin(W * 2 * t), 1, care) , tilt = .74 + .05 * Math.sin(W * 4 * t + .5), roll = -.16 + sway[0] * .25, spin = .35 + .10 * Math.sin(W * 3 * t);
  const ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll), M = [[Math.cos(spin), 0, Math.sin(spin)], [0, 1, 0], [-Math.sin(spin), 0, Math.cos(spin)]].map(v => { const y = v[1] * ct - v[2] * st, z = v[1] * st + v[2] * ct; return [v[0] * cr - y * sr, v[0] * sr + y * cr, z]; });
  const use = q => { const u = q.u; gl.useProgram(q.p); gl.uniformMatrix4fv(u.cam, false, cam.M); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.lamp, lamp); gl.uniform1f(u.lit, lit); gl.uniform1f(u.t, t); gl.uniform3fv(u.X, cam.X); gl.uniform3fv(u.Y, cam.Y); gl.uniform2fv(u.sheet, atlas.size); gl.uniform1f(u.open_, open); gl.uniform1f(u.care, care); gl.uniform1f(u.glint, s.glint); gl.uniformMatrix3fv(u.turn, false, M.flat()); gl.uniform3fv(u.head, bloom); gl.uniform2fv(u.sway, sway);
    gl.uniform3fv(u.deep, col[0]); gl.uniform3fv(u.mid, col[1]); gl.uniform3fv(u.pale, col[2]); K.bind(q, 'A', 1, atlas.t); return u; }, signs = v => { gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.n); }, solid = v => { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_SHORT, 0); };
  gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); K.scene(); gl.clearColor(.0003, .0005, .0016, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  use(pr.hill); solid(go.hill); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  let u = use(pr.place); gl.uniform1f(u.live, 0); gl.uniform3f(u.far, 0.0040, .0068, .0200); signs(go.forest); use(pr.snow); signs(go.snow);
  const glow = (p, r, c, f) => { const u = use(pr.glow); gl.uniform4f(u.spot, ...p, r); gl.uniform3f(u.tone, c[0] * f, c[1] * f, c[2] * f); gl.bindVertexArray(K.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }; gl.disable(gl.DEPTH_TEST);
  glow(add(lamp, [0, 2.6, 0]), 7, [1, .66, .30], .011 * lit); glow(add(bloom, M[1], 1), 4.6, mix3(col[1], [1, .45, .2], .3), .045 * lit + .12 * care);
  u = use(pr.place); gl.uniform1f(u.live, 1); gl.uniform3f(u.near, .060, .235, .085); signs(go.stem);
  const order = Array.from({ length: PETALS }, (_, i) => { const k = i / (PETALS - 1), a = i * 2.39996 + .5, l = [Math.cos(a) * (.12 + 1.25 * k * (.4 + .6 * open)), 1.1 - .5 * k, Math.sin(a) * (.12 + 1.25 * k * (.4 + .6 * open))]; return [i, M[0][2] * l[0] + M[1][2] * l[1] + M[2][2] * l[2]]; }).sort((a, b) => a[1] - b[1]);
  const fu = use(pr.fill), pu = use(pr.petal); for (const [i] of order) { gl.useProgram(pr.fill.p); gl.uniform1f(fu.which, i); solid(go.fill); gl.useProgram(pr.petal.p); gl.uniform1f(pu.which, i); signs(go.petal); }
  gl.enable(gl.DEPTH_TEST); use(pr.flake); signs(go.flake); gl.disable(gl.DEPTH_TEST);
  const ww = cam.wide ? Math.min(.74, 440 / K.W) : .74, unit = ww * 2 / 37, bu = use(pr.bag); gl.uniform4f(bu.bag, 0, -1 + (cam.wide ? .06 : .155) + 7 * unit * K.aspect, unit, unit * K.aspect); gl.uniform1f(bu.beat, s.beat * (1 + .3 * s.dark)); gl.uniform1f(bu.full, care); gl.uniform1f(bu.dim, clamp(lit)); signs(go.bag); gl.bindVertexArray(null); gl.depthMask(true); music?.tick(t, s);
}
/* тихий звук, який вмикають кнопкою: вітер, кілька нот фортепіано, а в темряві лише серце */
const NOTES = [[0, 45, .50], [.04, 52, .30], [1.25, 72, .42], [3.12, 76, .34], [4.37, 71, .26], [5, 41, .48], [5.05, 48, .28], [6.25, 69, .40], [8.12, 76, .36], [9.4, 72, .24], [10, 40, .46], [10.05, 55, .28], [11.25, 67, .38], [12.5, 74, .36], [14.37, 72, .24], [15, 43, .42], [15.05, 50, .26], [16.25, 71, .32], [18.12, 67, .22], [23.2, 76, .20], [24.4, 72, .26], [25, 45, .44], [25.05, 52, .28], [26.25, 72, .36], [27.5, 71, .30], [28.75, 69, .28]];
function desk(ac) {
  const out = ac.createGain(), room = ac.createConvolver(), wet = ac.createGain(), dry = ac.createGain(), rate = ac.sampleRate, ir = ac.createBuffer(2, rate * 3.4, rate), nb = ac.createBuffer(1, rate * 5, rate), q = random(77); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let z = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; z += ((q() * 2 - 1) - z) * lerp(.55, .08, k); d[i] = z * (1 - k) ** 2.6; } } { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = q() * 2 - 1; for (let i = 0; i < rate * .5; i++) { const k = i / (rate * .5), e = d.length - (rate * .5 | 0) + i; d[e] = d[e] * Math.sqrt(1 - k) + d[i] * Math.sqrt(k); } }
  room.buffer = ir; wet.gain.value = .55; dry.gain.value = .75; dry.connect(out); room.connect(wet).connect(out); out.connect(ac.destination); const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), wind = ac.createGain(); src.buffer = nb; src.loop = true; src.loopStart = .5; bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = .8; wind.gain.value = 0; src.connect(bp).connect(wind).connect(out); src.start();
  return { ac, out, wind, bp,
    note(at, midi, vel) { const f = 440 * 2 ** ((midi - 69) / 12), g = ac.createGain(), lp = ac.createBiquadFilter(), long = midi < 60 ? 5.5 : 3.6; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900 + 2600 * vel, at); lp.frequency.exponentialRampToValueAtTime(420, at + 1.6); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vel * .34, at + .012); g.gain.exponentialRampToValueAtTime(vel * .10, at + .7); g.gain.exponentialRampToValueAtTime(.0004, at + long); lp.connect(g); g.connect(dry); g.connect(room);
      for (const [m, a, cents] of [[1, 1, -2], [1, .7, 2], [2, .32, 1], [3, .12, 0], [4.02, .05, 0]]) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f * m; o.detune.value = cents; v.gain.value = a; o.connect(v).connect(lp); o.start(at); o.stop(at + long + .05); } },
    heart(at, vel) { for (const [d, a] of [[0, 1], [.30, .6]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(78, at + d); o.frequency.exponentialRampToValueAtTime(42, at + d + .11); g.gain.setValueAtTime(0, at + d); g.gain.linearRampToValueAtTime(vel * a * .9, at + d + .012); g.gain.exponentialRampToValueAtTime(.0004, at + d + .30); o.connect(g).connect(dry); o.start(at + d); o.stop(at + d + .34); } } };
}
const breeze = t => .030 + .016 * Math.sin(W * 2 * t + 1) + .010 * Math.sin(W * 5 * t), pulse = (b, care) => { const s = story((b + .1) * LOOP / BEATS); return Math.max(s.dark * .8, care * .30); };
function play(d, from, to, now, care) { // що звучить від from до to секунди сцени
  for (let k = Math.floor(from / LOOP); k <= Math.floor(to / LOOP); k++) { for (const [a, m, v] of NOTES) { const x = a + k * LOOP; if (x >= from && x < to) d.note(now + x - from, m, v); } for (let b = 0; b < BEATS; b++) { const x = (b + .1) * LOOP / BEATS + k * LOOP, v = pulse(b, care); if (x >= from && x < to && v > .03) d.heart(now + x - from, v); } }
}
function sound() {
  const b = document.getElementById('sound'), on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
  if (!music) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const d = desk(new AC()); d.out.gain.value = 0; let at = null; music = { d, on, tick(t) { if (!this.on || d.ac.state !== 'running') { at = null; return; } if (at === null || Math.abs(at - t) > .6) at = t; const to = t + .15; if (to > at) { play(d, at, to, d.ac.currentTime + Math.max(0, at - t) + .02, finger.care); at = to; } d.wind.gain.setTargetAtTime(breeze(t), d.ac.currentTime, .3); d.bp.frequency.setTargetAtTime(330 + 90 * Math.sin(W * 3 * t), d.ac.currentTime, .4); } }; }
  music.on = on; music.d.ac.resume(); music.d.out.gain.setTargetAtTime(on ? .8 : 0, music.d.ac.currentTime, .25); clearTimeout(sound.off); if (!on) sound.off = setTimeout(() => !music.on && music.d.ac.suspend(), 1500);
}
document.getElementById('sound').onclick = sound; document.addEventListener('visibilitychange', () => { if (music) document.hidden ? music.d.ac.suspend() : music.on && music.d.ac.resume(); });
const scene = {
  free: true, code: [], glow: .19, file: 'kvitka.png', init: build, frame,
  down(K, p) { finger.xy = p; if (finger.heat < .04 && cam) finger.soft = mix3(touchPoint(p), finger.soft, .25); finger.on = true; }, move(K, p) { finger.xy = p; }, up() { finger.on = false; },
  key(K, k) { if (k !== ' ' && k !== 'Enter') return false; finger.xy = [0, .30]; finger.on = true; clearTimeout(scene.off); scene.off = setTimeout(() => finger.on = false, 3200); return true; },
  color(K) { tint = (tint + 1) % TINTS.length; K.say(TINTS[tint][0] + ' троянда'); show(); try { localStorage['kvitka-color'] = tint; } catch {} }
};
const show = () => { document.getElementById('dot').style.background = `rgb(${TINTS[tint][2].map(x => Math.sqrt(x) * 255 | 0)})`; };
const asked = +(new URLSearchParams(location.search).get('kolir') ?? (() => { try { return localStorage['kvitka-color'] || 0; } catch { return 0; } })()); if (TINTS[asked]) { tint = asked; col = TINTS[asked].slice(1).map(c => c.slice()); }
show(); Kod(scene);
