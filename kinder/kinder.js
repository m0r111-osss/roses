/* Полиця з тринадцятьма кіндерами. Одне яйце на день: здерти фольгу, зламати шоколад, відкрити капсулу, скласти іграшку.
   Кожна річ складена з форм, а на формах лежать символи: на фользі її ім'я, на іграшках код. */
'use strict';
const LOOP = 24, DAYS = 13, FIRST = new Date(2026, 11, 25), NAME = 'ельфійка♥', PATCH = 92, GAP = 3;
const CHARS = ` .,:;'"^~-_=+*<>/\\|()[]{}!?#%&$@0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ♥абвгґдеєжзиіїйклмнопрстуфхцчшщьюя`, GL = s => Math.max(0, CHARS.indexOf(s));
const query = new URLSearchParams(location.search), $ = i => document.getElementById(i), test = query.has('den'), KEY = 'kinder-elfiika' + (test ? '-test' : '');
const today = () => test ? +query.get('den') - 1 : Math.floor((Date.now() - FIRST) / 864e5), dateOf = d => new Date(2026, 11, 25 + d), label = d => String(dateOf(d).getDate());
let opened = new Set(); try { opened = new Set(JSON.parse(localStorage[KEY] || '[]')); } catch {} const keep = () => { try { localStorage[KEY] = JSON.stringify([...opened]); } catch {} };
const WHITE = [1, .93, .82], ORANGE = [1, .24, .02], CHOCO = [.30, .105, .035], MILK = [1, .80, .55], YOLK = [1, .60, .03], WOOD = [.66, .29, .10];

/* ---- форми ---- */
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const mul = (a, b) => { const o = Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const place = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const [a, b, c] = r.map(Math.cos), [d, e, f] = r.map(Math.sin); return [b * c * s, (a * f + d * e * c) * s, (d * f - a * e * c) * s, 0, -b * f * s, (a * c - d * e * f) * s, (d * c + a * e * f) * s, 0, e * s, -d * b * s, a * b * s, 0, ...p, 1]; };
const apply = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
let script = '', cursor = 0;
function shape() {
  const V = [], S = [], g = { V, S,
    surf(f, { col, nu = 24, nv = 16, step = .09, shine = 0, text, id, fat = 1 }) {
      const c = typeof col === 'function' ? col : () => col, e = .004, at = (u, v) => f(u, clamp(v, .002, .998));
      const frame = (u, v) => { v = clamp(v, .006, .994); const x = norm(add(f(u + e, v), f(u - e, v), -1)), y = norm(add(f(u, v + e), f(u, v - e), -1)); return [x, y, norm(cross(x, y))]; };
      const P = [], N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(at(i / nu, j / nv)); N.push(frame(i / nu, j / nv)[2]); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, w = a + nu + 1; for (const t of [[a, a + 1, w], [a + 1, w + 1, w]]) { const m = add(add(P[t[0]], P[t[1]]), P[t[2]]).map(x => x / 3), k = id ? id(m) : 0; for (const q of t) V.push(...P[q], ...N[q], ...c((q % (nu + 1)) / nu, Math.floor(q / (nu + 1)) / nv, P[q]), shine, k); } }
      let L = 0; for (let j = 0; j < 12; j++) L += len(at(.3, j / 12), at(.3, (j + 1) / 12)); const rows = Math.round(L / (step * 1.35));
      for (let r = 0; r < rows; r++) { const v = (r + .5) / rows; let l = 0; for (let i = 0; i < 16; i++) l += len(at(i / 16, v), at((i + 1) / 16, v)); const n = Math.round(l / step); for (let i = 0; i < n; i++) { const u = (i + .5) / n, p = at(u, v), [x, y, z] = frame(u, v), k = c(u, v, p), o = add(p, z, step * .10), s = text ? text[cursor++ % text.length] : script[cursor++ % script.length]; S.push(...o, ...x.map(q => q * step * 1.12 * fat), ...y.map(q => q * step * 1.62 * fat), ...k, shine < 0 ? shine : .82 + .36 * hash(i, r), GL(s), id ? id(p) : 0); } }
      return g;
    },
    ball(c, r, col, o = {}) { const m = place(c, o.turn), n = Math.max(...r); return g.surf((u, v) => { const a = (u - .5) * TAU, b = v * Math.PI, s = Math.sin(b); return apply(m, [Math.sin(a) * s * r[0], -Math.cos(b) * r[1], Math.cos(a) * s * r[2]]); }, { nu: n > .3 ? 28 : 14, nv: n > .3 ? 18 : 9, col, ...o }); },
    tube(pts, r, col, o = {}) { const n = pts.length - 1, path = k => { const x = clamp(k) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)]]; return [0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3)); };
      return g.surf((u, v) => { const T = norm(add(path(v + .01), path(v - .01), -1)), N = norm(cross(T, Math.abs(T[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), B = cross(N, T), a = (u - .5) * TAU, q = r(v); return add(add(path(v), N, Math.sin(a) * q), B, Math.cos(a) * q); }, { nu: 10, nv: 6 * n, col, ...o }); },
    box(a, b, col, o = {}) { const [x, y, z] = a, [X, Y, Z] = b, q = { nu: o.nu || 40, nv: 3, col, ...o }; g.surf((u, v) => [lerp(x, X, u), lerp(y, Y, v), Z], q); g.surf((u, v) => [lerp(x, X, u), Y, lerp(Z, z, v)], q); return g.surf((u, v) => [lerp(x, X, u), y, lerp(z, Z, v)], q); },
    sign(p, s, w, col, k = 1) { S.push(...p, w, 0, 0, 0, w * 1.5, 0, ...col, k, GL(s), 0); return g; }
  }; return g;
}
const egg = (r = 1, a = -Math.PI, b = Math.PI, zig = 0) => (u, v) => { const q = v * Math.PI, y = -Math.cos(q), s = Math.sin(q) * (1 - .14 * y) * .98 * r, j = zig * (Math.abs((v * 9) % 1 - .5) - .25) * Math.min(1, Math.sin(q) * 2), w = lerp(a, b, u) + j; return [Math.sin(w) * s, y * 1.28 * r, Math.cos(w) * s]; };
const heart = (x, y) => (x * x + y * y - 1) ** 3 - x * x * y * y * y < 0;
/* обгортки: свої візерунки, від кіндера тут лише біле з помаранчевим */
const WRAP = [
  (a, y) => y > .12 + .16 * Math.sin(a * 5) ? ORANGE : y > .0 + .16 * Math.sin(a * 5) ? [1, .60, .10] : WHITE,
  (a, y) => { const x = ((a / TAU * 7 + 7.5 + (Math.floor((y + 2) / .52) % 2) * .5) % 1 - .5) * 2.4, q = (((y + 2) / .52) % 1 - .45) * 2.4; return heart(x * 1.15, q * 1.15) ? [1, .10, .06] : WHITE; },
  (a, y) => ((a / TAU * 6 + y * .75 + 9) % 1) < .5 ? ORANGE : WHITE,
  (a, y) => { const z = Math.abs(((a / TAU * 9 + 9) % 1) - .5) * .5, q = ((y + 2 + z) / .62) % 1; return q < .30 ? [.02, .42, .36] : q < .42 ? [1, .60, .10] : WHITE; },
  (a, y) => { const r = Math.floor((y + 2) / .40), x = ((a / TAU * 9 + 9 + (r % 2) * .5) % 1 - .5) * .62, q = ((y + 2) / .40 % 1 - .5) * .40; return Math.hypot(x, q) < .125 ? WHITE : [.92, .07, .05]; },
  (a, y) => y > -.10 && y < .34 ? (Math.abs(y - .12) < .07 && Math.floor(a * 6 + 40) % 2 ? WHITE : [.02, .42, .36]) : y >= .34 ? ORANGE : WHITE
];
const GOLD = (a, y) => Math.abs(((a + Math.PI) / TAU * 4 + .5) % 1 - .5) < .045 || Math.abs(y + .05) < .11 ? [1, .06, .05] : [1, .56, .10];
const wrapOf = d => d === DAYS - 1 ? GOLD : WRAP[d % WRAP.length], paint = d => (u, v, p) => wrapOf(d)(Math.atan2(p[0], p[2]), p[1]);
const centers = Array.from({ length: PATCH }, (_, i) => { const y = 1 - (i + .5) / PATCH * 2, a = i * 2.39996 + hash(i) * .5, s = Math.sqrt(1 - y * y); return [Math.sin(a) * s * .98, y * 1.28, Math.cos(a) * s * .98]; });
const patchOf = p => { let b = 0, m = 9; for (let i = 0; i < PATCH; i++) { const d = len(p, centers[i]) + .05 * hash(i, Math.round(p[1] * 9)); if (d < m) { m = d; b = i; } } return b; };

/* ---- шейдери ---- */
const HEAD = GLSL + `uniform mat4 cam,m;uniform vec3 eye;uniform float power;uniform vec3 lamp;
vec3 lit(vec3 p,vec3 n,vec3 c,float sh){if(sh<0.)return c;vec3 V=normalize(eye-p),K=normalize(vec3(-.42,.66,.62)),H=normalize(K+V);float d=dot(n,K)*.5+.5,f=1.-max(dot(n,V),0.);
  return c*(mix(vec3(.23,.10,.07),vec3(.40,.30,.24),n.y*.5+.5)+vec3(1.0,.80,.56)*d*d*power+lamp*f*.5)+vec3(1.,.84,.58)*(sh*pow(max(dot(n,H),0.),38.)*.8+(.05+.10*sh)*f*f*f)*power;}
#ifdef FOIL
uniform vec4 P[${PATCH}];uniform vec3 blow;
void fly(inout vec3 p,inout vec3 n,float id){vec4 c=P[int(id+.5)];float a=c.w;if(a<=0.)return;vec3 o=normalize(c.xyz+vec3(0,0,.35)),x=normalize(vec3(sin(id*3.1),cos(id*1.7),sin(id*5.3)));float w=a*(5.+3.*sin(id)),s=sin(w),k=cos(w);vec3 q=(p-c.xyz)*(1.-smoothstep(1.1,1.9,a));
  q=q*k+cross(x,q)*s+x*dot(x,q)*(1.-k);n=n*k+cross(x,n)*s+x*dot(x,n)*(1.-k);float e=1.-exp(-a*2.6);p=c.xyz+q+o*e*(1.1+.5*sin(id*7.))+vec3(.35*sin(a*4.+id),.5*a-2.3*a*a,.6*e);}
#endif
`;
const vsSolid = d => HEAD.replace(GLSL, GLSL + d) + `layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec4 k;layout(location=3) in float id;out vec3 wp,n,op;out vec4 c;
void main(){vec3 p=a,q=b;
#ifdef FOIL
fly(p,q,id);
#endif
op=a;c=k;vec4 w=m*vec4(p,1);wp=w.xyz;n=mat3(m)*q;gl_Position=cam*w;}`;
const FS_SOLID = HEAD + NOISE + `in vec3 wp,n,op;in vec4 c;uniform vec4 inner;uniform float crease;out vec4 o;void main(){vec3 N=normalize(n),V=normalize(eye-wp),k=c.rgb;float s=c.a;if(dot(N,V)<0.){N=-N;k=mix(k*.8,inner.rgb,inner.a);s*=.3;}
  if(crease>0.){vec2 q=vec2(atan(op.x,op.z)*2.6,op.y*3.2);vec2 g=vec2(ns(q*2.1+3.)-ns(q*2.1+3.4),ns(q*2.1+9.)-ns(q*2.1+9.4))+.6*vec2(ns(q*5.)-ns(q*5.+.4),ns(q*5.+4.)-ns(q*5.+4.4));N=normalize(N+crease*vec3(g,0.));}
  o=vec4(lit(wp,N,k*(s<0.?1.:.66),s),1);}`;
const vsSign = d => HEAD.replace(GLSL, GLSL + d) + `uniform vec2 sheet;uniform float fade;layout(location=0) in vec3 a;layout(location=1) in vec3 x;layout(location=2) in vec3 y;layout(location=3) in vec4 k;layout(location=4) in vec2 g;out vec2 uv;out vec4 c;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;float s=floor(g.x+.5);uv=(vec2(mod(s,sheet.x),floor(s/sheet.x))+vec2(q.x+.5,.5-q.y))/sheet;vec3 p=a+x*q.x+y*q.y,n=cross(x,y);n/=length(n)+1e-9;
#ifdef FOIL
fly(p,n,g.y);
#endif
vec4 w=m*vec4(p,1);n=normalize(mat3(m)*n);c=vec4(k.a<0.?k.rgb:lit(w.xyz,n,k.rgb,0.)*k.a*1.42+.02,1)*fade;gl_Position=cam*w;}`;
const FS_SIGN = GLSL + `uniform sampler2D A;in vec2 uv;in vec4 c;out vec4 o;void main(){o=c*smoothstep(.10,.70,texture(A,uv).r);}`;
const VS_SOFT = HEAD + `layout(location=0) in vec3 a;layout(location=1) in vec2 r;layout(location=2) in vec4 k;out vec2 p;out vec4 c;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;c=k;gl_Position=cam*vec4(a+vec3(p*r,0),1);}`;
const FS_SOFT = GLSL + `in vec2 p;in vec4 c;out vec4 o;void main(){float d=length(p);o=c*(exp(-d*d*4.5)*.6+exp(-d*8.)*.4)*smoothstep(1.,.6,d);}`;
/* стіна: в'язаний светр, кожна петля це літера V */
const VS_WALL = HEAD + `uniform vec4 area;uniform float z;out vec2 w;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);w=mix(area.xy,area.zw,q);gl_Position=cam*vec4(w,z,1);}`;
const FS_WALL = GLSL + NOISE + `uniform sampler2D A,C;uniform vec4 area,planks[2];uniform vec2 sheet,knit;uniform float power,px,vee;in vec2 w;out vec4 o;
vec3 yarn(ivec2 i){return texelFetch(C,clamp(i,ivec2(0),textureSize(C,0)-1),0).rgb;}
void main(){vec2 g=(w-area.xy)/knit;ivec2 i=ivec2(floor(g));vec2 f=fract(g);float lod=log2(48./sheet.x/(knit.x/px)*sheet.x);vec3 k=pow(yarn(i),vec3(2.2)),c=k*.40;
  for(int j=1;j>=-1;j--){vec2 q=vec2(f.x,(f.y-float(j)+.30)/1.6);if(q.y<0.||q.y>1.)continue;vec2 s=(vec2(mod(vee,sheet.x),floor(vee/sheet.x))+vec2((q.x-.5)*1.0+.5,1.-q.y))/sheet;float a=smoothstep(.10,.62,textureLod(A,s,max(lod,0.)).r);vec3 y=pow(yarn(i+ivec2(0,j)),vec3(2.2));c=mix(c,y*(.78+.45*q.y)*(.9+.2*h1(vec2(i)+float(j)*vec2(0,1))),a);}
  float sh=1.;for(int j=0;j<5;j++){float y=planks[j/4][j%4];if(y>-90.){float d=y-w.y;sh*=1.-.50*exp(-max(d,0.)*1.7)*step(0.,d);}}
  o=vec4(c*sh*(.35+.85*power)*vec3(1.05,.90,.76)*(1.05-.0022*dot(w,w)),1);}`;

/* ---- вив'язане ім'я ---- */
const FONT = { Е: ['#####', '#....', '#....', '#....', '####.', '#....', '#....', '#....', '#####'], Л: ['..###', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '#...#', '#...#'], Ь: ['#....', '#....', '#....', '#....', '####.', '#...#', '#...#', '#...#', '####.'], Ф: ['..#..', '.###.', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '.###.', '..#..', '..#..'], І: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '.#.', '.#.', '###'], Й: ['.###.', '.....', '#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'], К: ['#...#', '#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#', '#...#'], А: ['.###.', '#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#', '#...#'] };
const HEARTS = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
let geo, pr, atlas, L = null, sprites = {}, bits = [], cam, aspect = 1, look = [0, 0], finger = null, warm = 0;

function layout(K) { // телефон: три в ряд, широкий екран: шість
  const wide = K.aspect > 1.05, cols = wide ? 6 : 3, rows = 12 / cols, top = wide ? 1.15 : 3.45, need = wide ? [9.6, 7.15] : [4.85, 10.75], hh = Math.max(need[1], need[0] / K.aspect), planks = [top, ...Array.from({ length: rows }, (_, i) => top - GAP * (i + 1))], half = cols * 1.5 - .02;
  const spot = Array.from({ length: 12 }, (_, i) => [((i % cols) - (cols - 1) / 2) * 2.95, planks[1 + (i / cols | 0)], 0]); spot.push([0, top, 0]);
  const { gl } = K, sx = .166, sy = .138, X = Math.ceil(hh * Math.max(K.aspect, .5) * 1.16 / sx) + 2, Y = Math.ceil(hh * 1.12 / sy) + 2, area = [-X * sx, -Y * sy, X * sx, Y * sy], w = X * 2, h = Y * 2, px = new Uint8Array(w * h * 4), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) px.set([...c, 255], (y * w + x) * 4); };
  const base = [140, 34, 36], dark = [138, 38, 36], milk = [255, 236, 206], honey = [226, 146, 66], fir = [54, 112, 84]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, (x + y) % 8 === 0 && (x - y + 800) % 8 === 0 ? honey : base);
  const nameY = Math.round((top + 4.05 + (wide ? .15 : .45)) / sy) + Y, text = [...'ЕЛЬФІЙКА'], W = text.reduce((a, c) => a + FONT[c][0].length + 1, -1); let x0 = X - (W >> 1);
  for (let y = -7; y < 17; y++) for (let x = 0; x < w; x++) set(x, nameY + y, base);
  for (const c of text) { FONT[c].forEach((r, y) => [...r].forEach((q, x) => q === '#' && set(x0 + x, nameY + 9 - y, milk))); x0 += FONT[c][0].length + 1; }
  for (const [y0, s] of [[nameY - 4, 1], [nameY + 14, -1]]) for (let x = 0; x < w; x++) { const z = Math.abs((x - X + 8000) % 8 - 4); set(x, y0 + s * (z >> 1), honey); if (z === 0) set(x, y0 - s, milk); set(x, y0 - 3 * s, x % 2 ? fir : milk); }
  for (let k = 0; k < planks.length - 1; k++) { const y0 = Math.round((planks[k + 1] + 1.15) / sy) + Y; for (let c = 0; c <= cols; c++) { const x1 = Math.round((c - cols / 2) * 2.95 / sx) + X; HEARTS.forEach((r, y) => [...r].forEach((q, x) => q === '#' && set(x1 - 3 + x, y0 - y, c % 2 ? milk : honey))); } }
  if (L) gl.deleteTexture(L.chart); const chart = K.texture(w, h, px);
  /* дерево: полички, бирки з числами й гірлянда */
  const g = shape(), grain = (u, v, p) => WOOD.map(c => c * (.80 + .34 * hash(Math.floor(p[1] * 13 + p[2] * 9), Math.floor(p[0] * .8 + p[1])) + .10 * Math.sin(p[0] * 2.3 + p[1] * 5))), bulbs = [];
  planks.forEach((y, r) => { g.box([-half, y - .30, -1.05], [half, y, .95], grain, { step: .115, text: '--=~-_-=--~=', nu: 60, nv: 4, shine: .15 });
    const list = r === 0 ? [[12, 0]] : spot.slice((r - 1) * cols, r * cols).map((s, i) => [(r - 1) * cols + i, s[0]]); for (const [d, x] of list) { const s = label(d), n = s.length, big = d === 12; g.surf((u, v) => [x + (u - .5) * (n * .20 + .22), y - .315 + v * .33, .985], { col: big ? [1, .60, .12] : [1, .82, .56], nu: 1, nv: 1, step: 9 }); [...s].forEach((c, i) => g.S.push(x + (i - (n - 1) / 2) * .20, y - .165, 1.0, .29, 0, 0, 0, .42, 0, .34, .035, .02, -1, GL(c), 0)); }
    const m = cols, from = y - .34; for (let s = 0; s < m; s++) { const a = -half + s * 2 * half / m, b = a + 2 * half / m, f = k => [lerp(a, b, k), from - 2.0 * (r ? .30 : .30) * k * (1 - k) * 1.1, -.72]; if (r === planks.length - 1) continue; g.tube([0, .25, .5, .75, 1].map(f), () => .018, [.05, .16, .09], { step: .08, nu: 5 }); for (const k of [.12, .37, .63, .88]) { const p = f(k); bulbs.push([p[0], p[1] - .09, p[2]]); } } });
  const y9 = top + 2.95 + (wide ? .1 : .3), f = k => [lerp(-hh * K.aspect * 1.1, hh * K.aspect * 1.1, k), y9 - .25 - .55 * Math.abs(Math.sin(k * Math.PI * 3)), -.75]; g.tube(Array.from({ length: 25 }, (_, i) => f(i / 24)), () => .02, [.05, .16, .09], { step: .08, nu: 5 }); for (let i = 0; i < 16; i++) { const p = f((i + .5) / 16); bulbs.push([p[0], p[1] - .09, p[2]]); }
  const hue = i => [[1, .55, .16], [1, .30, .10], [1, .72, .34], [1, .20, .12], [1, .48, .30]][i % 5]; bulbs.forEach((b, i) => { b.hue = hue(i); g.ball(b, [.075, .105, .075], b.hue.map(c => c * 1.7 + .25), { step: 9, shine: -1 }); });
  /* какао з маршмелоу та свічка */
  const mx = wide ? -4.2 : -2.75, cx = -mx, cup = (u, v) => { const a = (u - .5) * TAU, r = v < .12 ? .46 + v : .57; return [mx + Math.sin(a) * r, top + v * 1.15, .1 + Math.cos(a) * r]; };
  g.surf(cup, { col: (u, v) => { const x = ((u * 6 + .5) % 1 - .5) * 2.7, y = (v - .52) * 4.2; return heart(x, y) ? RED : v > .90 || v < .08 ? [1, .60, .12] : [1, .88, .70]; }, nu: 60, nv: 30, step: .085, shine: .9 });
  g.tube([[mx - .52, top + .90, .1], [mx - .92, top + .86, .1], [mx - .95, top + .42, .1], [mx - .55, top + .28, .1]], () => .085, [1, .60, .12], { step: .08, shine: .8 }); g.surf((u, v) => { const a = (u - .5) * TAU, r = .56 * (1 - v); return [mx + Math.sin(a) * r, top + 1.09, .1 + Math.cos(a) * r]; }, { col: CHOCO, step: .09 });
  for (const [x, z, s] of [[-.22, .15, .17], [.16, .26, .16], [.12, -.12, .18], [-.12, -.2, .15]]) g.ball([mx + x, top + 1.16, .1 + z], [s, s * .85, s], [1, .88, .76], { step: .07 });
  g.surf((u, v) => { const a = (u - .5) * TAU, r = .36 + .02 * Math.sin(a * 3 + v * 4); return [cx + Math.sin(a) * r, top + .10 + v * (1.0 + .05 * Math.sin(a * 2)), .1 + Math.cos(a) * r]; }, { col: (u, v) => [1, .74 + .12 * v, .42 + .16 * v], nu: 36, nv: 14, step: .085, shine: .3 }); g.surf((u, v) => { const a = (u - .5) * TAU, r = .35 * (1 - v); return [cx + Math.sin(a) * r, top + 1.10 - .05 * v, .1 + Math.cos(a) * r]; }, { col: [1.3, .85, .40], step: .09 });
  g.surf((u, v) => { const a = (u - .5) * TAU, r = .40 + .22 * v; return [cx + Math.sin(a) * r, top + .02 + .10 * v, .1 + Math.cos(a) * r]; }, { col: [1, .60, .12], nu: 30, nv: 3, step: .08, shine: 1.4 }); g.tube([[cx, top + 1.05, .1], [cx + .02, top + 1.25, .1]], () => .018, INK, { step: .05 });
  L = { wide, cols, spot, planks, hh, area, chart, knit: [sx, sy], bulbs, mug: [mx, top + 1.3, .15], fire: [cx + .02, top + 1.36, .15], furniture: upload(K, g, L?.furniture), mark: K.W + 'x' + K.H };
}
function upload(K, g, old) {
  const { gl } = K, make = (data, sizes, each) => { const v = gl.createVertexArray(), w = sizes.reduce((a, b) => a + b, 0), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, typeof data === 'number' ? data * w * 4 : new Float32Array(data), typeof data === 'number' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, w * 4, o * 4); if (each) gl.vertexAttribDivisor(i, 1); o += n; }); gl.bindVertexArray(null); return { v, b, n: typeof data === 'number' ? 0 : data.length / w }; };
  if (old) for (const q of [old.solid, old.signs]) { gl.deleteVertexArray(q.v); gl.deleteBuffer(q.b); } if (typeof g === 'object') return { solid: make(g.V, [3, 3, 4, 1]), signs: make(g.S, [3, 3, 3, 4, 2], 1) }; return g === 'soft' ? make(400, [3, 2, 4], 1) : make(700, [3, 3, 3, 4, 2], 1);
}
function build(K) {
  script = [shape, layout, story, frame, tap].map(f => f.toString()).join('').replace(/\s+/g, '').replace(/[^\x21-\x7e]/g, ''); atlas = K.atlas(CHARS); atlas.size = [atlas.cols, atlas.rows]; const D = '#define FOIL\n';
  pr = { solid: K.program(vsSolid(''), FS_SOLID), sign: K.program(vsSign(''), FS_SIGN), foil: K.program(vsSolid(D), FS_SOLID), foilSign: K.program(vsSign(D), FS_SIGN), soft: K.program(VS_SOFT, FS_SOFT), wall: K.program(VS_WALL, FS_WALL) };
  const up = f => { const g = shape(); f(g); return upload(K, g); }, turn = (f, col, o) => up(g => g.surf(f, { col, ...o }));
  geo = { eggs: Array.from({ length: DAYS }, (_, d) => turn(egg(), paint(d), { nu: 72, nv: 44, step: .13, shine: d === 12 ? 1.6 : .7, text: NAME })),
    choco: [[-Math.PI, 0], [0, Math.PI]].map(([a, b]) => turn(egg(.965, a, b, .30), CHOCO, { nu: 30, nv: 45, step: .085, shine: .55 })),
    capsule: [0, 1].map(k => turn((u, v) => { const a = (u - .5) * TAU, h = k ? lerp(-.10, 1, v) : lerp(-1, .02, v), e = Math.abs(h) < .45 ? 1 : Math.sqrt(Math.max(0, 1 - ((Math.abs(h) - .45) / .55) ** 2)), r = (.56 + (k ? .035 : 0) + (k && h < .06 ? .03 : 0)) * e; return [Math.sin(a) * r, h * .95, Math.cos(a) * r]; }, k ? [1, .66, .06] : [1, .46, .01], { nu: 40, nv: 24, step: .075, shine: 1.1, text: NAME })),
    pillow: turn((u, v) => { const a = (u - .5) * TAU, b = v * Math.PI, s = Math.sin(b) ** .62, q = 1 + .10 * Math.cos(a * 4) ** 2; return [Math.sin(a) * s * 1.75 * q, -Math.cos(b) * .44 * (1 - .35 * (1 - s)), Math.cos(a) * s * 1.05 * q]; }, (u, v) => Math.floor(v * 26) % 5 === 0 ? [.80, .55, .33] : (Math.floor(v * 26) + Math.floor(u * 60)) % 6 === 0 ? [.70, .28, .06] : [.36, .022, .026], { nu: 60, nv: 30, step: .085, text: 'v', fat: 1.1 }),
    toys: TOYS.map(t => t.parts.map(p => up(p.make))) };
  sprites = { soft: upload(K, 'soft'), signs: upload(K, 'signs') }; layout(K); paintUI();
}
const big = new Map(), bigEgg = (K, d) => { if (!big.has(d)) { for (const [k, o] of big) { for (const q of [o.solid, o.signs]) { K.gl.deleteVertexArray(q.v); K.gl.deleteBuffer(q.b); } big.delete(k); } const g = shape(); g.surf(egg(), { col: paint(d), nu: 84, nv: 54, step: .078, shine: d === 12 ? 1.8 : .9, text: NAME, id: patchOf }); big.set(d, upload(K, g)); } return big.get(d); };

/* ---- що відбувається ---- */
const G = { day: -1, stage: '', since: 0, zoom: 0, want: 0, ages: new Float32Array(PATCH), hits: 0, jerk: 0, spin: 0, parts: [], drag: -1, shake: Array(DAYS).fill(0), hop: 0, noted: false };
const tip = s => { $('tip').textContent = s || ''; $('tip').classList.toggle('on', !!s); }, go = (stage, text) => { G.stage = stage; G.since = 0; tip(text); };
const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c), wait = d => { const h = test ? (d - today()) * 24 : (dateOf(d) - Date.now()) / 36e5; return h > 24 ? 'Ще ' + plural(Math.ceil(h / 24), 'день', 'дні', 'днів') : h > 1 ? 'Ще ' + plural(Math.ceil(h), 'година', 'години', 'годин') : 'Ще ' + plural(Math.max(1, Math.ceil(h * 60)), 'хвилина', 'хвилини', 'хвилин'); };
const ready = d => d <= today() && d < TOYS.length && !opened.has(d), next = () => Array.from({ length: DAYS }, (_, d) => d).find(ready) ?? -1;
function paintUI() { $('back').hidden = G.want === 0; document.body.classList.toggle('open', G.want === 1); if (!G.want) { $('note').classList.remove('on'); tip(next() >= 0 ? 'Одне яйце вже можна відкрити' : opened.size ? 'Наступне відкриється завтра' : ''); if (today() >= 12 && !ready(12) && next() < 0) tip(''); } }
function choose(K, d) {
  if (opened.has(d)) { start(K, d); G.hits = 9; go('live'); G.noted = false; G.parts.forEach(p => p.on = 1); return; }
  G.shake[d] = 1; if (d > today()) { play('knock'); return K.say(wait(d)); } if (d >= TOYS.length) { play('knock'); return K.say('Це яйце ще пакується, зазирни трохи пізніше'); } start(K, d); go('foil', 'Здирай фольгу');
}
function start(K, d) { bigEgg(K, d); G.day = d; G.want = 1; G.ages.fill(0); G.hits = 0; G.split = 0; G.pop = 0; G.jerk = 0; G.noted = false; G.drag = -1; G.parts = TOYS[d].parts.map((p, i) => ({ on: 0, at: [0, 0, 0], big: .5, wob: i * 1.7 })); play('whoosh'); $('say').classList.remove('on'); paintUI(); }
function leave() { G.want = 0; G.drag = -1; play('whoosh'); paintUI(); }
const spit = (at, n, chars, col, v = 2, size = .13, life = 1.3) => { for (let i = 0; i < n && bits.length < 520; i++) { const a = Math.random() * TAU, u = Math.random(), s = v * (.35 + Math.random()); bits.push({ p: at.slice(), v: [Math.cos(a) * s, Math.sin(a) * s * .8 + v * .5, u * s * .5], g: -3.2, s: size * (.6 + Math.random() * .8), c: Array.isArray(col[0]) ? col[Math.random() * col.length | 0] : col, k: GL(chars[Math.random() * chars.length | 0]), r: Math.random() * 6, w: (Math.random() - .5) * 8, age: 0, life: life * (.6 + Math.random() * .7), near: true }); } };
const PARTY = [[1, .30, .04], [1, .72, .20], [1, .90, .74], [1, .10, .08], [.12, .60, .42]];
const stand = () => [0, L.wide ? .12 : .75, 0], bench = i => L.wide ? [[-2.9, .75], [2.9, .85], [-2.9, -.95], [2.9, -.95]][i % 4] : [[-1.28, -2.45], [1.22, -2.35], [-1.15, -3.55], [1.15, -3.45]][i % 4];
const toWorld = p => [p[0] * cam.near[0], p[1] * cam.near[1]], home = i => add(stand(), TOYS[G.day].parts[i].c);
function tear(p) { const [x, y] = toWorld(p), o = stand(), m = place([0, 0, 0], [0, G.spin, 0]); let n = 0; for (let i = 0; i < PATCH && n < 3; i++) { if (G.ages[i]) continue; const c = apply(m, centers[i]); if (c[2] > -.1 && Math.hypot(c[0] - (x - o[0]), c[1] - (y - o[1])) < .34) { G.ages[i] = .001; n++; } } if (n) { play('rustle'); G.jerk = Math.max(G.jerk, .25); } if (G.stage === 'foil' && G.ages.filter(Boolean).length > PATCH * .40) { centers.forEach((c, i) => { if (!G.ages[i]) G.ages[i] = -.05 - .5 * Math.random(); }); go('bare'); } }
function crack() { G.hits++; G.jerk = 1; play('crack', G.hits); spit(add(stand(), [0, .3, 1]), 14 + G.hits * 8, '.,*:;%#', [[.42, .16, .05], [1, .80, .55]], 1.6 + G.hits * .5, .13); if (G.hits >= 3) { go('split'); play('open'); } else tip(G.hits === 1 ? 'Ще' : 'Ще трішки'); }
function pop() { go('build', 'Склади іграшку'); G.pop = .001; play('pop'); spit(stand(), 90, '♥♥*+.♥o', PARTY, 4.2, .19, 1.9); G.parts.forEach(p => { p.at = stand().slice(); p.big = .2; }); }
function snap(i) { const p = G.parts[i]; if (p.on) return; p.on = 1; G.drag = -1; play('click', G.parts.filter(q => q.on).length); spit(home(i), 14, '*+.♥', [[1, .75, .25], [1, .93, .8]], 1.7, .11, .7); if (G.parts.every(q => q.on)) { opened.add(G.day); keep(); go('live'); play('happy'); spit(stand(), 60, '♥*+', PARTY, 3.4, .17, 1.8); } }
function tap(K, p) { // дотик
  if (!G.want) { const s = spots(); let b = -1, m = .16; s.forEach((q, d) => { const e = Math.hypot((p[0] - q[0]) * Math.min(1, K.aspect), (p[1] - q[1]) * Math.min(1, 1 / K.aspect)); if (e < m) { m = e; b = d; } }); if (b >= 0) choose(K, b); return; }
  if (G.stage === 'choco') crack(); else if (G.stage === 'capsule') pop(); else if (G.stage === 'live' && G.since > 3) { G.since = .6; $('note').classList.remove('on'); G.noted = false; }
}
function story(K, dt) {
  G.since += dt; G.jerk *= Math.exp(-dt * 7); G.zoom += (G.want - G.zoom) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(G.want - G.zoom) < .002) G.zoom = G.want; for (let i = 0; i < DAYS; i++) G.shake[i] *= Math.exp(-dt * 2.4);
  for (let i = 0; i < PATCH; i++) if (G.ages[i]) G.ages[i] += dt * (G.ages[i] < 0 ? 1 : .95); for (let i = 0; i < PATCH; i++) if (G.ages[i] < 0 && G.ages[i] > -.02) G.ages[i] = .001;
  if (G.stage === 'bare' && G.since > 1.2) go('choco', 'Розламай шоколад'); if (G.stage === 'split') { G.split = Math.min(1, G.since / 1.15); if (G.since > 1.0) go('capsule', 'Відкрий капсулу'); } else if (G.split) G.split = Math.min(2, G.split + dt / 1.15); if (G.pop) G.pop += dt;
  if (G.stage === 'build') G.parts.forEach((p, i) => { if (p.on || G.drag === i) return; const b = bench(i), k = 1 - Math.exp(-dt * 4.5); p.at = mix3(p.at, [b[0], b[1] + .06 * Math.sin(K.t * 1.8 + p.wob), .3], k); p.big += ((TOYS[G.day].parts[i].pick < .6 ? 1.25 : .66) - p.big) * k; });
  if (G.stage === 'live') { const pose = TOYS[G.day].pose(G.since, K.t); if (pose.sneeze > 0 && !G.noted) { G.noted = true; play('sneeze'); spit(add(stand(), [0, .3, 1]), 26, '*.,°+', [[1, .93, .8], [1, .6, .3]], 2.4, .10, .9); clearTimeout(G.late); const d = G.day; const show = () => { if (G.want && G.day === d && G.stage === 'live') { $('when').textContent = dateOf(d).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }); $('text').textContent = TOYS[d].note; $('note').classList.add('on'); play('paper'); } }; G.late = setTimeout(show, 1000); } }
  bits = bits.filter(b => (b.age += dt) < b.life); for (const b of bits) { b.v[1] += b.g * dt; const k = Math.exp(-dt * (b.drag || 1.1)); b.v = b.v.map(v => v * k); b.p = add(b.p, b.v, dt); b.r += b.w * dt; }
}
const view = (eye, hh, D, a, near = 3, far = 160) => { const ty = hh / D, tx = ty * a, M = [1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, -eye[0] / D / tx, -eye[1] / D / ty, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far) - eye[2] * (far + near) / (near - far), eye[2]]; return M; }; // камера завжди дивиться прямо
const project = (M, p) => { const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w]; };
const EGG = .82, spots = () => L.spot.map((s, d) => project(cam.far, [s[0], s[1] + (d === 12 ? 1.4 : 1.05), 0]));
function frame(K, t, dt) {
  const { gl } = K; if (L.mark !== K.W + 'x' + K.H) layout(K); story(K, dt); warm += dt; const z = smooth(0, 1, G.zoom), power = K.film || K.calm ? 1 : .35 + .65 * smooth(.2, 1.8, warm), W = TAU / LOOP;
  look[0] += ((finger && !G.want ? finger[0] * .5 : 0) - look[0]) * (1 - Math.exp(-dt * 3)); const D = L.hh * 4.4, eye = [look[0] + .22 * Math.sin(W * t), .16 * Math.sin(W * 2 * t), D], hn = L.wide ? Math.max(2.75, 4.0 / K.aspect) : 2.12 / K.aspect, dn = hn * 3.4, eye2 = [0, 0, dn];
  cam = { far: view(eye, L.hh, D, K.aspect), close: view(eye2, hn, dn, K.aspect), near: [hn * K.aspect, hn] };
  let M = cam.far, E = eye; const flick = 1 + .10 * Math.sin(W * 41 * t) * Math.sin(W * 17 * t) + .06 * Math.sin(W * 67 * t), lamp = [.20, .075, .02];
  const use = (p, m, extra) => { const u = p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.cam, false, M); gl.uniform3fv(u.eye, E); gl.uniform1f(u.power, power); gl.uniform3fv(u.lamp, lamp); if (u.m) gl.uniformMatrix4fv(u.m, false, m || place()); if (u.sheet) gl.uniform2fv(u.sheet, atlas.size); if (u.A) K.bind(p, 'A', 1, atlas.t); if (u.fade) gl.uniform1f(u.fade, extra?.fade ?? 1); if (u.inner) gl.uniform4fv(u.inner, extra?.inner || [0, 0, 0, 0]); if (u.crease) gl.uniform1f(u.crease, extra?.crease || 0); if (u.P) { const a = new Float32Array(PATCH * 4); centers.forEach((c, i) => a.set([...c, Math.max(0, G.ages[i])], i * 4)); gl.uniform4fv(u.P, a); } return u; };
  const solidOn = () => { gl.disable(gl.BLEND); gl.depthMask(true); }, signsOn = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); };
  const draw = (g, m, o = {}) => { if (!o.ghost) { solidOn(); use(o.foil ? pr.foil : pr.solid, m, o); gl.bindVertexArray(g.solid.v); gl.drawArrays(gl.TRIANGLES, 0, g.solid.n); } signsOn(); use(o.foil ? pr.foilSign : pr.sign, m, o); gl.bindVertexArray(g.signs.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.signs.n); };
  const soft = list => { if (!list.length) return; signsOn(); use(pr.soft); gl.bindVertexArray(sprites.soft.v); gl.bindBuffer(gl.ARRAY_BUFFER, sprites.soft.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(list.slice(0, 400).flat())); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(400, list.length)); };
  const loose = list => { if (!list.length) return; signsOn(); use(pr.sign); gl.bindVertexArray(sprites.signs.v); gl.bindBuffer(gl.ARRAY_BUFFER, sprites.signs.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(list.slice(0, 700).flatMap(b => { const f = Math.min(1, b.age * 8) * smooth(b.life, b.life * .55, b.age), c = Math.cos(b.r) * b.s, s = Math.sin(b.r) * b.s; return [...b.p, c, s, 0, -s * 1.5 * f, c * 1.5 * f, 0, ...b.c.map(x => x * (b.dim ?? 1)), -1, b.k, 0]; }))); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(700, list.length)); };
  const toy = (d, m, live, o = {}) => { const T = TOYS[d], pose = T.pose(live, t), base = mul(m, place(pose.base.move, pose.base.turn)), h = pose.head, piv = h.pivot; const head = mul(base, mul(place(add(h.move, piv)), mul(place([0, 0, 0], h.turn), place(piv.map(x => -x))))); T.parts.forEach((p, i) => { if (o.only && !o.only(i)) return; draw(geo.toys[d][i], mul(pose.group.includes(i) ? head : base, place(p.c)), o); }); return mul(head, place(T.parts[T.glow.part].c)); };
  K.scene(); gl.clearColor(.20, .04, .03, 1); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); solidOn(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const u = use(pr.wall); K.bind(pr.wall, 'C', 2, L.chart); gl.uniform4fv(u.area, L.area); gl.uniform1f(u.z, -1.1); gl.uniform2fv(u.knit, L.knit); gl.uniform1f(u.px, 2 * L.hh / K.SH); gl.uniform1f(u.vee, GL('V')); const pl = [...L.planks.map(y => y - .28), ...Array(8).fill(-99)].slice(0, 8); gl.uniform4fv(u.planks, pl); gl.bindVertexArray(K.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (G.zoom < .999) room(); if (G.zoom <= .001) { gl.bindVertexArray(null); return; }
  function room() { /* тіні й світло гірлянди на светрі */
  const S = [], now = next(), spotsAt = finger && !G.want ? finger : null; L.spot.forEach((s, d) => { const k = d === 12 ? 1.3 : 1; S.push([s[0] + .22, s[1] + .95 * k, -1.02, 1.25 * k, 1.55 * k, .02, .003, .002, .62]); }); S.push([L.mug[0] + .2, L.mug[1] - .7, -1.02, 1.0, 1.1, .02, .003, .002, .5]);
  const bright = L.bulbs.map((b, i) => { const q = project(M, b), n = spotsAt ? Math.exp(-(((spotsAt[0] - q[0]) * K.aspect) ** 2 + (spotsAt[1] - q[1]) ** 2) * 14) : 0; return (.62 + .38 * Math.sin(W * (3 + i % 4) * t + i * 2.4)) * (K.film || K.calm ? 1 : smooth(.2 + i * .03, .5 + i * .03, warm)) + n * 1.8; });
  L.bulbs.forEach((b, i) => { const c = b.hue, k = bright[i]; S.push([b[0], b[1], -1.0, 1.15, 1.15, c[0] * .20 * k, c[1] * .19 * k, c[2] * .14 * k, 0]); }); S.push([L.fire[0], L.fire[1] + .2, -1, 3.1, 3.1, .42 * flick, .17 * flick, .04 * flick, 0]); if (now >= 0) { const s = L.spot[now], k = .75 + .25 * Math.sin(W * 12 * t); S.push([s[0], s[1] + 1.05, -.98, 2.5, 2.5, 1.0 * k, .56 * k, .18 * k, 0]); } soft(S);
  draw(L.furniture, place()); const F = []; L.spot.forEach((s, d) => { const k = d === 12 ? 1.25 : 1; F.push([s[0] + .05, s[1] + .02, .72, .95 * k, .13, .02, .004, .002, .75]); }); soft(F);
  L.spot.forEach((s, d) => { const k = (d === 12 ? 1.05 : EGG), away = G.day === d && G.zoom > .001; if (away) return; if (opened.has(d)) return void toy(d, place([s[0], s[1] + 1.43 * .70, 0], [0, 0, 0], .70), 99); // іграшка стоїть на місці яйця
    const p = (t / LOOP * 8 + d * .37) % 1, me = d === now ? Math.max(0, Math.sin(((t / LOOP * 16) % 1) * Math.PI * 2.2)) * ((t / LOOP * 16) % 1 < .455 ? 1 : 0) : 0, idle = p < .10 ? Math.sin(p / .10 * Math.PI * 4) * .05 * (hash(d, Math.floor(t / LOOP * 8 + d * .37) % 8) > .6 ? 1 : 0) : 0, tilt = idle + G.shake[d] * .22 * Math.sin(K.t * 26);
    draw(geo.eggs[d], mul(place([s[0], s[1] + .22 * me, 0], [0, 0, tilt]), place([0, 1.27 * k, 0], [0, (hash(d) - .5) * .9, 0], k)), { crease: .9 }); });
  const T = []; L.bulbs.forEach((b, i) => { const c = b.hue, k = bright[i]; T.push([b[0], b[1], b[2] + .1, .34, .34, c[0] * .9 * k, c[1] * .9 * k, c[2] * .8 * k, 0]); }); const f = L.fire; T.push([f[0], f[1] + .10, f[2], .20, .42 * flick, 2.6, 1.25, .30, 0], [f[0], f[1] + .02, f[2], .12, .22, 1.8, 1.5, .9, 0], [f[0], f[1] + .1, f[2], 1.3, 1.3, .30 * flick, .13 * flick, .03, 0]); soft(T);
  const steam = []; for (let i = 0; i < 26; i++) { const p = (t / LOOP * 4 + i / 26) % 1; steam.push({ p: [L.mug[0] + .20 * Math.sin(p * 7 + i * 2.1) * (.4 + p) + .16 * Math.sin(i * 5), L.mug[1] - .05 + p * 1.35, .2], c: [1, .80, .62], dim: .62 * Math.sin(p * Math.PI) * (.4 + .6 * hash(i)), s: .10 + .09 * p, k: GL('~)(~'[i % 4]), r: Math.sin(p * 6 + i) * .5, age: 1, life: 9 }); } gl.depthMask(false); gl.enable(gl.BLEND); loose(steam.filter(b => b.dim > .12)); }

  /* яйце зблизька: на подушці, решта кімнати відходить у тепле розмите тло */
  signsOn(); gl.disable(gl.DEPTH_TEST); M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; soft([[0, 0, 0, 4e3, 4e3, .070 * z, .0125 * z, .008 * z, .94 * z], [0, .1, 0, 1.9, 1.2, .40 * z, .115 * z, .026 * z, 0]]); M = cam.close; E = eye2; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  const o = stand(), s0 = L.spot[G.day], q = project(cam.far, [s0[0], s0[1] + 1.05, 0]), start0 = [q[0] * cam.near[0], q[1] * cam.near[1], 0], ratio = hn / L.hh * .82, at = add(mix3(start0, o, z), [0, .5 * Math.sin(z * Math.PI), 0]), size = lerp(ratio, 1, z);
  const dust = Array.from({ length: 34 }, (_, i) => { const p = (t / LOOP * (1 + i % 2) + hash(i)) % 1; return [(hash(i, 3) - .5) * 2.4 * cam.near[0], (p - .5) * 2.4 * cam.near[1], -1.5, .10 + .13 * hash(i, 5), .10 + .13 * hash(i, 5), ...[.9, .42, .12].map(c => c * z * .5 * Math.sin(p * Math.PI)), 0]; }); soft(dust); gl.depthMask(true);
  draw(geo.pillow, place([o[0], o[1] - 1.60 - (1 - z) * 4, -.1], [.30, 0, 0], 1)); soft([[o[0], o[1] - 1.27 - (1 - z) * 4, .35, 1.2, .24, .03, .004, .002, .6 * z]]);
  if (G.stage === 'live' || G.stage === 'build') {
    if (G.pop && G.pop < 1.6) { const a = G.pop; draw(geo.capsule[1], place(add(o, [a * 1.6, a * 6 - a * a * 2.2, a]), [a * 3, 0, -a * 5])); draw(geo.capsule[0], place(add(o, [-a * 1.1, a * 1.4 - a * a * 6.5, a]), [a, 0, a * 3])); }
    const all = G.stage === 'live', m = place(at, [0, 0, 0], size * (1 + .10 * Math.exp(-G.since * 5) * Math.sin(G.since * 18) * (all && !G.late ? 1 : .6)));
    if (all) { const n = toy(G.day, m, G.since), c = TOYS[G.day].glow.col, k = smooth(.2, .9, G.since) * (.8 + .2 * Math.sin(t * 5)) * z; soft([[...apply(n, [0, 0, .2]), 1.05 * size, 1.05 * size, ...c.map(x => x * .9 * k), 0]]); }
    else { const pulse = .36 + .10 * Math.sin(t * 3); G.parts.forEach((p, i) => { if (!p.on) draw(geo.toys[G.day][i], place(home(i)), { ghost: true, fade: (G.drag === i ? .42 : pulse) * smooth(.3, 1, G.since) }); }); G.parts.forEach((p, i) => { const h = p.on ? home(i) : p.at; draw(geo.toys[G.day][i], place(h, p.on ? [0, 0, 0] : [0, .35 * Math.sin(t * 1.3 + p.wob), .12 * Math.sin(t * 1.7 + p.wob)], p.on ? 1 : p.big)); }); }
  } else {
    const j = G.jerk, mm = mul(place(at, [0, 0, j * .16 * Math.sin(K.t * 40)]), place([0, 0, 0], [0, G.spin, 0], size * (1 + .03 * j))), sp = G.split, gap = [0, .035, .085, .085][Math.min(3, G.hits)] , e = sp > 0 ? 1 - (1 - Math.min(1, sp)) ** 3 : 0, fall = Math.max(0, sp - .45);
    if (G.hits) soft([[o[0], o[1], .1, .9 + 1.6 * e, 1.9 + .6 * e, 1.5 * (.25 * G.hits) * (1 - .55 * e), .75 * (.25 * G.hits) * (1 - .55 * e), .22 * (.25 * G.hits), 0]]);
    if (G.hits) { const sh = G.stage === 'capsule' ? Math.max(0, Math.sin(G.since * 2.6)) ** 6 * .14 * Math.sin(G.since * 38) : 0, k = .82 + .28 * e; for (const c of geo.capsule) draw(c, mul(mm, place([0, .03 * Math.abs(sh) * 8, 0], [0, 0, sh], k))); }
    if (sp < 2 && !['foil'].includes(G.stage) || G.stage === 'foil') if (fall < 1.5) geo.choco.forEach((c, i) => { const s = i ? 1 : -1; draw(c, mul(mm, place([s * (gap + 1.35 * e + fall * .5), -4.6 * fall * fall, .35 * e], [0, s * -.95 * e, s * -.34 * e - s * fall])), { inner: [...MILK, 1] }); });
    if (G.ages.some(a => a <= 0 || a < 2)) draw(big.get(G.day), mm, { foil: true, crease: 1.0 });
  }
  gl.disable(gl.DEPTH_TEST); loose(bits); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null); gl.depthMask(true);
}

/* ---- звуки: шурхіт, хрускіт, клацання ---- */
let ac = null, muted = false; try { muted = localStorage['kinder-tysha'] === '1'; } catch {}
function play(what, n = 0) {
  if (muted || !ac || ac.state !== 'running') return; const t = ac.currentTime, out = ac.master;
  const hiss = (at, long, f, q, v, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ac.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .004); g.gain.exponentialRampToValueAtTime(.0005, at + long); s.connect(b).connect(g).connect(out); s.start(at, Math.random() * 1.5, long + .05); };
  const tone = (at, f, long, v, to = f, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .006); g.gain.exponentialRampToValueAtTime(.0005, at + long); o.connect(g).connect(out); o.start(at); o.stop(at + long + .02); }, bell = (at, f, v = .16) => { tone(at, f, 1.4, v); tone(at, f * 3, .5, v * .22); };
  ({ rustle() { for (let i = 0; i < 4; i++) hiss(t + i * .022 + Math.random() * .02, .05 + Math.random() * .06, 3500 + Math.random() * 4500, 1.2, .16); }, knock() { tone(t, 190, .09, .28, 120); tone(t + .12, 180, .09, .2, 115); }, whoosh() { hiss(t, .45, 700, .7, .10); },
    crack() { for (let i = 0; i < 5 + n * 3; i++) hiss(t + Math.random() * .08 * n, .025 + Math.random() * .04, 1200 + Math.random() * 2600, 2.5, .42); tone(t, 150, .08, .35, 70); }, open() { tone(t + .05, 90, .22, .3, 55); [523, 659, 784].forEach((f, i) => bell(t + .25 + i * .09, f, .08)); }, pop() { tone(t, 240, .11, .5, 760); hiss(t, .06, 1500, 1, .3); [784, 988, 1175, 1568].forEach((f, i) => bell(t + .08 + i * .07, f, .09)); },
    click() { hiss(t, .02, 2600, 3, .5); tone(t, 900, .04, .25, 500); bell(t + .03, [523, 659, 784, 1047][Math.min(3, n - 1)], .14); }, happy() { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(t + .12 + i * .12, f, .13)); }, sneeze() { hiss(t, .20, 2600, .8, .35); tone(t, 900, .16, .16, 420, 'triangle'); }, paper() { hiss(t, .16, 4200, .7, .16); hiss(t + .1, .14, 3000, .7, .12); } })[what]?.();
}
function wake() { if (ac) return void (ac.state !== 'running' && !muted && ac.resume()); const AC = window.AudioContext || window.webkitAudioContext; if (!AC || muted) return; ac = new AC(); ac.master = ac.createGain(); ac.master.gain.value = .7; ac.master.connect(ac.destination); ac.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ac.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.resume(); }
const mute = v => { muted = v; $('sound').setAttribute('aria-pressed', !v); try { localStorage['kinder-tysha'] = v ? 1 : 0; } catch {} if (v) ac?.suspend(); else wake(); }; $('sound').setAttribute('aria-pressed', !muted); $('sound').onclick = () => mute(!muted); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : muted || ac.resume(); });
$('back').onclick = leave; $('done').onclick = leave; addEventListener('focus', () => L && !G.want && paintUI()); setInterval(() => L && !G.want && paintUI(), 60000);

const scene = { free: true, code: [], glow: .10, file: 'kinder.png', init: build, frame,
  down(K, p) { wake(); finger = p; if (G.want && G.stage === 'foil') tear(p); if (G.want && G.stage === 'build' && G.since > .7) { const w = toWorld(p); let b = -1, m = .95; G.parts.forEach((q, i) => { if (q.on) return; const e = Math.hypot(q.at[0] - w[0], q.at[1] - w[1]); if (e < m) { m = e; b = i; } }); if (b >= 0) { G.drag = b; G.grab = [G.parts[b].at[0] - w[0], G.parts[b].at[1] - w[1]]; tip(''); } } },
  move(K, p, dx) { finger = p; if (!G.want) return; if (G.stage === 'foil') { tear(p); G.spin = clamp(G.spin + dx * .5, -.5, .5); } if (G.drag >= 0) { const w = toWorld(p), q = G.parts[G.drag], h = home(G.drag); q.at = [w[0] + G.grab[0], w[1] + G.grab[1], .6]; q.big += (1 - q.big) * .25; if (Math.hypot(q.at[0] - h[0], q.at[1] - h[1]) < .30) snap(G.drag); } },
  up(K, p, q) { finger = null; if (G.drag >= 0) { const i = G.drag, h = home(i), a = G.parts[i].at; if (Math.hypot(a[0] - h[0], a[1] - h[1]) < .65) snap(i); else tip('Перетягни деталь на її місце'); G.drag = -1; return; } if (q.moved < 14) tap(K, p); },
  key(K, k) { if (k === 'Escape' && G.want) { leave(); return true; } if (k !== ' ' && k !== 'Enter') return false; wake(); if (!G.want) { const d = next() >= 0 ? next() : [...opened].pop(); if (d >= 0) choose(K, d); } else if (G.stage === 'foil') { for (let i = 0; i < 9; i++) tear([(Math.random() - .5) * .8, stand()[1] / cam.near[1] + (Math.random() - .5) * .5]); } else if (G.stage === 'build') { const i = G.parts.findIndex(p => !p.on); if (i >= 0 && G.since > .7) snap(i); } else tap(K, [0, 0]); return true; },
  color() {} };
Kod(scene);
