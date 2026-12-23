/* rose.js: процедурна троянда на WebGL2, без бібліотек.
 *
 *   const rose = new Rose(canvas);
 *   rose.draw({ seed: 7, color: 'crimson', open: .85, night: 1, yaw: 0, pitch: .1 });
 *   const sprite = rose.bake({ seed: 3, color: 'blush' }, 400, 600); // прозорий canvas для саду
 *
 * Як це влаштовано: кожна пелюстка є вигнутою поверхнею навколо осі квітки.
 * Світло збирається з 40 напрямків (джерело + небо), і для кожного є своя карта тіней,
 * тому глибина чашечки та м'які тіні виходять самі, а не домальовані.
 */
(function (root) {
'use strict';
const LIGHTS = 40, KEY = 10, TILE = 384, COLS = 8, ROWS = 5, REACH = 1.75;
const RAD = Math.PI / 180, GOLD = 2.399963;

const COLORS = { // col: пелюстка, deep: біля основи, back: зворотний бік
  crimson: { col: '#b80a22', deep: '#5a0012', back: '#c2263a' },
  blush:   { col: '#ea8aa2', deep: '#cc4268', back: '#f2b3c0' },
  ivory:   { col: '#f3e2c8', deep: '#dfab66', back: '#f6ead8' },
  coral:   { col: '#ee6a4c', deep: '#c42d2a', back: '#f59a78' },
  mauve:   { col: '#a06ab4', deep: '#5e2d7c', back: '#bf95cc' },
};

/* ---------- дрібна математика ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const basis = (z, ref) => { const x = norm(cross(ref || (Math.abs(z[1]) > .99 ? [1, 0, 0] : [0, 1, 0]), z)); return [x, cross(z, x), z]; };
const linear = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

/* ---------- геометрія ---------- */
class Mesh {
  constructor() { this.v = []; this.i = []; this.n = 0; }
  // f(u, v) → точка; u ∈ [-1, 1], v ∈ [0, 1]; mat: 0 пелюстка, 1 листок, 2 стебло
  surface(f, nu, nv, mat, tone) {
    const P = [], start = this.n, W = nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu * 2 - 1, j / nv));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const at = (a, b) => P[clamp(b, 0, nv) * W + clamp(a, 0, nu)];
      const n = norm(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))));
      this.v.push(...P[j * W + i], ...n, i / nu * 2 - 1, j / nv, mat, tone); this.n++;
      if (i < nu && j < nv) { const a = start + j * W + i; this.i.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
    }
  }
}

function petals(mesh, o, q, put) {
  const N = 44, open = o.open;
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1), th = k * GOLD + (q() - .5) * .35;
    // нахил назовні: серцевина стоїть, зовнішні пелюстки лягають
    const own = clamp((t - .16) / .84 + (open - .85) * .4);
    const lean = lerp(lerp(-12, 4, t), lerp(-11, 74, own ** 1.05), open) + (q() - .5) * 9 * t;
    const curl = lerp(lerp(2, 30, t), lerp(4, 112, smooth(.05, .75, t)), open) * (.75 + q() * .5);
    const len = lerp(.74, 1.1, t ** .8) * (.94 + q() * .12) * lerp(lerp(.8, 1.08, smooth(.1, .9, t)), 1, smooth(0, .45, open));
    const r0 = lerp(.02, .19, t) * lerp(.8, 1, open), z0 = lerp(.1, -.1, t);
    const wide = lerp(2.5, 1.06, t ** .5) * (.93 + q() * .14);
    const belly = lerp(12, 46, t) * lerp(.75, 1, open);
    const twist = lerp(.2, .05, smooth(0, .5, t)), w1 = q() * 6.28, w2 = q() * 6.28, amp = lerp(.006, .04, t) * lerp(.15, 1, smooth(0, .6, open));
    const notch = (q() - .3) * .03, bias = (q() - .5) * .5;
    // серцевина: щільна спіраль, далі плавний перехід до розкритих пелюсток
    const bud = 1 - smooth(.05, .42, open), outer = 1 - smooth(.26, .52, t), core = Math.max(bud, outer);
    const Rc = lerp((.045 + t * .8) * lerp(.72, 1, open), .05 + .34 * t ** .8, bud), flare = lerp(.02, .16, t) * open + bud * .05 * smooth(.8, 1, t);
    // профіль: інтегруємо кут нахилу вздовж пелюстки
    const S = 40, prof = u => {
      const e = Math.abs(u), extra = curl * (1 + .55 * e * e + bias * u), pts = [[r0, z0]];
      let r = r0, z = z0;
      for (let s = 1; s <= S; s++) {
        const v = s / S, a = (lean + belly * Math.exp(-v * 5) * 1.4 - belly * .55 * Math.sin(Math.PI * Math.min(1, v * 1.15)) + extra * smooth(.5, 1.06, v) ** 1.5) * RAD;
        r += Math.sin(a) * len / S; z += Math.cos(a) * len / S; 
        const rc = Rc * (.5 + .5 * Math.sin(Math.PI * Math.min(.62, v * .6 + .08))) - Rc * lerp(.2, .86, bud) * v ** lerp(2, 2.6, bud) + flare * smooth(.72, 1, v) ** 2, zc = z0 + v * len * .97;
        pts.push([Math.max(.012, lerp(r, rc, core)), lerp(z, zc, core)]);
      }
      return pts;
    };
    const cache = new Map();
    mesh.surface((u, v) => {
      if (!cache.has(u)) cache.set(u, prof(u));
      const e = Math.abs(u), top = 1 - lerp(.26, .16, core) * e ** 3 - notch * Math.exp(-u * u * 9) + .012 * Math.sin(u * 9 + w1);
      const x = v * top * S, i = Math.min(S - 1, x | 0), f = x - i, p = cache.get(u);
      let r = lerp(p[i][0], p[i + 1][0], f), z = lerp(p[i][1], p[i + 1][1], f);
      const wave = amp * v ** 3 * (Math.sin(u * 5.2 + w1) + .6 * Math.sin(u * 9.7 + w2));
      r = r * (1 + twist * u) + wave; z += wave * .7;
      const a = th + u * wide * (.62 + .38 * Math.sin(Math.PI * Math.min(.5, v * .72))) * (1 - .42 * Math.max(1 - core, bud * .8) * smooth(.45, 1.02, v) ** 1.6);
      return put([Math.cos(a) * r, z, Math.sin(a) * r]);
    }, 26, 24, 0, q());
  }
  // чашолистки
  for (let k = 0; k < 5; k++) {
    const th = k * 6.283 / 5 + q() * .3, droop = lerp(22, 128, open) + q() * 22, L = .72 + q() * .2;
    mesh.surface((u, v) => {
      const w = .15 * Math.sin(Math.PI * Math.min(1, v * .8 + .2)) * (1 - v) ** .5 * u;
      const a = droop * v * .8 * RAD + .75 * (1 - v), r = .1 + Math.sin(a) * v * L * .8 + .27 * (1 - open) ** 2 * Math.sin(Math.PI * Math.min(.62, v * 1.1)), z = -.17 + Math.cos(a) * v * L + w * w * 3;
      return put([Math.cos(th) * r - Math.sin(th) * w, z, Math.sin(th) * r + Math.cos(th) * w]);
    }, 6, 14, 2, .8);
  }
  // квітколоже
  mesh.surface((u, v) => { const r = .15 * Math.sin(Math.PI * (.12 + v * .66)); return put([Math.cos(u * Math.PI) * r, -.42 + v * .34, Math.sin(u * Math.PI) * r]); }, 18, 8, 2, .5);
}

function leaflet(mesh, base, dir, up, L, q) {
  const z = norm(dir), x = norm(cross(up, z)), y = cross(z, x), fold = .22 + q() * .22, bend = .12 + q() * .4, tw = (q() - .5) * .5, wv = q() * 6;
  mesh.surface((u, v) => {
    const outline = Math.sin(Math.PI * v ** .78) ** .8 * .36 * (1 - .12 * v);
    const tooth = 1 + .085 * ((v * 15) % 1) * Math.abs(u) ** 6;
    const w = outline * u * tooth * L, h = (Math.abs(u) * outline * fold - bend * v * v * .5 + .016 * Math.sin(v * 24 + Math.abs(u) * 2) * Math.abs(u) + .03 * Math.sin(v * 7 + wv) * u) * L + w * tw * v;
    return add(add(add(base, z, v * L), x, w), y, h);
  }, 14, 60, 1, q());
}

const REF = norm([.05, .02, 1]);
function tube(mesh, curve, r0, r1, tone) {
  mesh.surface((u, v) => {
    const p = curve(v), d = norm(sub(curve(Math.min(1, v + .01)), curve(Math.max(0, v - .01)))), [x, y] = basis(d, REF), a = u * Math.PI, r = lerp(r0, r1, v);
    return add(add(p, x, Math.cos(a) * r), y, Math.sin(a) * r);
  }, 10, 36, 2, tone);
}

// гілка з листям: складні листки віялом, обличчям до глядача
function sprig(m, q) {
  const n = 15;
  for (let k = 0; k < n; k++) {
    const a = k * GOLD + q() * .6, far = .62 * Math.sqrt(k / n), c = [Math.cos(a) * far, Math.sin(a) * far, (q() - .5) * .7 - far * .3];
    const out = norm([Math.cos(a), Math.sin(a), (q() - .45) * .9]), up = norm([(q() - .5) * .9, .35 + q() * .4, .8]), L = (.3 + .26 * k / n) * (.9 + q() * .4), side = norm(cross(out, up));
    const rach = v => add(add(c, out, v * L), [0, -v * v * .16, 0]);
    tube(m, rach, .02, .011, .5);
    const z = .42 + q() * .14;
    leaflet(m, rach(1), norm(sub(rach(1), rach(.85))), up, z, q);
    for (const [v, s] of [[.62, .84], [.24, .68]]) for (const d of [-1, 1]) leaflet(m, rach(v), norm(add(add(out, side, d * 1.25), up, -.1 + q() * .25)), up, z * s, q);
  }
}

function grass(m, q) {
  for (let k = 0; k < 46; k++) {
    const x = (q() - .5) * 1.5, z = (q() - .5) * .9, H = (.7 + q() * 1.5) * (1 - Math.abs(x) * .35), bx = x * .5 + (q() - .5) * .9, bz = (q() - .5) * .7, w = .022 + q() * .022, a = q() * 3.1;
    m.surface((u, v) => [x + bx * v * v * H * .6 + Math.cos(a) * u * w * (1 - v ** 2.2), -1.3 + v * H * (1 - .16 * v * Math.abs(bx)), z + bz * v * v * H * .6 + Math.sin(a) * u * w * (1 - v ** 2.2)], 2, 12, 3, q());
  }
}

function build(o) {
  const q = random(o.seed * 7919 + 13), m = new Mesh();
  if (o.kind === 'sprig') { sprig(m, q); return m; }
  if (o.kind === 'grass') { grass(m, q); return m; }
  const axis = norm([Math.sin(o.turn) * o.nod, 1, Math.cos(o.turn) * o.nod]), [bx, by, bz] = basis(axis);
  const put = p => add(add([bx[0] * p[0], bx[1] * p[0], bx[2] * p[0]], by, p[2]), bz, p[1]);
  petals(m, o, q, put);
  if (o.stem) {
    const A = put([0, -.4, 0]), B = add(A, axis, -1.1), C = [A[0] - .75 + q() * .3, -o.stem * .7, -.2], E = [A[0] * .3 + (q() - .5) * .5, -o.stem, 0];
    const curve = v => { const w = 1 - v; return [0, 1, 2].map(i => w * w * w * E[i] + 3 * w * w * v * C[i] + 3 * w * v * v * B[i] + v * v * v * A[i]); };
    tube(m, curve, .058, .046, .2);
    for (let k = 0; k < 7; k++) { // шипи
      const p = curve(.12 + k * .115), a = q() * 6.28, d = norm([Math.cos(a), .25, Math.sin(a)]), [x, y] = basis(d);
      m.surface((u, v) => { const r = .036 * (1 - v) ** 1.4; return add(add(add(p, d, .025 + v * .13), x, Math.cos(u * Math.PI) * r), add([0, -v * v * .05, 0], y, Math.sin(u * Math.PI) * r * 1.7)); }, 6, 5, 2, 1);
    }
    let a = (q() - .5) * .5 + (q() < .5 ? .3 : Math.PI - .3);
    for (let k = 0; k < o.leaves; k++) { // складні листки по п'ять
      const p = curve(.77 - k * .15), out = norm([Math.cos(a), .3 + q() * .3, Math.abs(Math.sin(a)) * .5 + .1]), L = .95 + q() * .25, up = norm([-out[0] * .35, .75, .75]), side = norm(cross(out, up));
      const rach = v => add(add(p, out, v * L), [0, -v * v * .34, 0]);
      tube(m, rach, .026, .014, .5);
      const z = .62 + q() * .14;
      leaflet(m, rach(1), norm(sub(rach(1), rach(.85))), up, z, q);
      for (const [v, s] of [[.62, .8], [.3, .62]]) for (const d of [-1, 1]) leaflet(m, rach(v), norm(add(add(out, side, d * 1.25), up, -.1 + q() * .2)), up, z * s, q);
      a += Math.PI + (q() - .5) * .5;
    }
  }
  return m;
}

/* ---------- шейдери ---------- */
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 m;
uniform mat4 cam;out vec3 P,N;out vec4 M;void main(){P=p;N=n;M=m;gl_Position=cam*vec4(p,1);}`;
const VS_SHADOW = `#version 300 es
layout(location=0)in vec3 p;uniform vec3 X,Y,Z;uniform vec4 tile;
out vec2 c;void main(){vec3 s=vec3(dot(p,X),dot(p,Y),dot(p,Z))/${REACH};c=s.xy;gl_Position=vec4(s.xy*tile.xy+tile.zw,-s.z*.5,1);}`;
const FS_SHADOW = `#version 300 es
precision mediump float;in vec2 c;void main(){if(max(abs(c.x),abs(c.y))>.995)discard;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 P,N;in vec4 M;out vec4 frag;
uniform vec3 eye,cCol,cDeep,cBack,gCol;uniform vec3 X[${LIGHTS}],Y[${LIGHTS}],Z[${LIGHTS}],C[${LIGHTS}];
uniform sampler2DShadow atlas;uniform float expo;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 V=normalize(eye-P),n=normalize(N);float back=0.;if(dot(n,V)<0.){n=-n;back=1.;}
  float u=M.x,v=M.y,mat=M.z,tone=M.w,trans,gloss,sheen;vec3 a,tc;
  if(mat<.5){
    float vein=noise(vec2(u*34.+tone*50.,v*2.5))*.6+noise(vec2(u*85.,v*5.+tone*9.))*.4;
    a=mix(cDeep,cCol,smoothstep(.05,.8,v));a=mix(a,cBack,back*.35+.22*smoothstep(.88,1.,v));
    a*=(.9+.2*vein)*(.9+.2*tone);
    n=normalize(n+(vein-.5)*.07*cross(n,V));
    trans=.62;tc=a*mix(vec3(1),normalize(cCol+.02)*1.5,.55);gloss=.025;sheen=1.;
  }else if(mat<1.5){
    float s=abs(u),rib=smoothstep(.05,.0,s),w=abs(fract(v*8.-s*1.6)-.5)*2.,side=smoothstep(.84,1.,w)*(1.-s*.6);
    a=gCol*(.75+.5*tone)*(.85+.3*noise(vec2(u*9.,v*22.+tone*30.)));a=mix(a,gCol*vec3(2.,1.9,1.5),max(rib*.7,side*.35));
    a=mix(a,a*vec3(1.35,1.2,1.25)+.012,back);a=mix(a,vec3(.16,.03,.03),smoothstep(.93,1.,s)*.45);
    n=normalize(n+side*.12*cross(n,V));trans=.5;tc=a*vec3(1.3,1.5,.6);gloss=.3*(1.-back);sheen=.25;
  }else if(mat>2.5){a=gCol*mix(vec3(.5,.6,.6),vec3(2.1,1.5,1.1),v)*(.7+.6*tone);trans=.6;tc=a*vec3(1.2,1.3,.6);gloss=.06;sheen=.3;}
  else{a=mix(gCol*1.25,vec3(.2,.05,.035),.12+.3*smoothstep(.6,1.,tone)*v);trans=.12;tc=a;gloss=.12;sheen=.4;}
  vec3 sum=vec3(0),amb=vec3(0),spec=vec3(0);float ao=0.;vec3 q=P+n*.014;
  for(int i=0;i<${LIGHTS};i++){
    vec3 s=vec3(dot(q,X[i]),dot(q,Y[i]),dot(q,Z[i]))/${REACH};float vis=1.;
    if(max(abs(s.x),abs(s.y))<.985&&abs(s.z)<1.9){
      vec2 t=(vec2(i%${COLS},i/${COLS})+s.xy*.5+.5)/vec2(${COLS},${ROWS});
      vis=texture(atlas,vec3(t,-s.z*.25+.5-.0022));
    }
    float d=dot(n,Z[i]),f=max((d+.12)/1.12,0.);
    sum+=C[i]*vis*(a*f+tc*trans*max(-d,0.));
    if(i>=${KEY}){amb+=C[i];ao+=vis/float(${LIGHTS - KEY});}
    vec3 hv=normalize(Z[i]+V);spec+=C[i]*vis*step(0.,d)*pow(max(dot(n,hv),0.),mat>.5&&mat<1.5?38.:16.);
  }
  float nv=max(dot(n,V),0.),rim=pow(1.-nv,3.);
  sum+=a*(a*.8+.12)*amb*(1.-ao)*.34;                  // світло, відбите між пелюстками
  sum+=mix(a,vec3(1),.1)*amb*rim*ao*sheen*.2;       // оксамит
  sum+=spec*gloss;
  sum*=expo;sum=(sum*(2.51*sum+.03))/(sum*(2.43*sum+.59)+.14);
  frag=vec4(pow(clamp(sum,0.,1.),vec3(1./2.2)),1);
}`;

/* ---------- світло ---------- */
function lights(night, side) {
  const mix = (a, b) => a.map((x, i) => lerp(b[i], x, night)), out = [];
  const key = norm(mix([-.72, .78, -.12], [-.55, .95, .55])); key[0] *= side; // side: 1 світло зліва, -1 справа
  const [x, y] = basis(key);
  const kc = mix([1.5, 1.62, 2.1], [1.75, 1.5, 1.14]);
  for (let i = 0; i < KEY; i++) { const r = Math.sqrt((i + .5) / KEY) * .16, a = i * GOLD; out.push([norm(add(add(key, x, Math.cos(a) * r), y, Math.sin(a) * r)), kc.map(c => c / KEY)]); }
  const n = LIGHTS - KEY;
  for (let i = 0; i < n; i++) {
    const h = 1 - (i + .5) / n * 1.45, r = Math.sqrt(1 - h * h), a = i * GOLD, d = [Math.cos(a) * r, h, Math.sin(a) * r], up = smooth(-.45, 1, h);
    const front = .6 + .4 * d[2];
    const c = mix([.05, .045, .1], [.2, .2, .13]).map((lo, j) => lerp(lo, mix([.3, .32, .56], [.56, .64, .78])[j], up) * front);
    out.push([d, c.map(v => v * 2.1 / n)]);
  }
  return out;
}

/* ---------- рендер ---------- */
class Rose {
  static colors = COLORS;
  static defaults = { seed: 1, color: 'crimson', open: .85, night: 1, yaw: 0, pitch: .12, nod: .62, turn: .3, stem: 4.2, leaves: 4, zoom: 1.2, lookY: -.95, side: 1 };
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('Потрібен WebGL2');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    this.main = prog(VS, FS); this.shadow = prog(VS_SHADOW, FS_SHADOW); this.loc = new Map();
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.vb = gl.createBuffer(); this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
    [[3, 0], [3, 12], [4, 24]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); });
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TILE * COLS, TILE * ROWS);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.enable(gl.DEPTH_TEST);
  }
  u(p, n) { const k = (p === this.main ? 'm' : 's') + n; if (!this.loc.has(k)) this.loc.set(k, this.gl.getUniformLocation(p, n)); return this.loc.get(k); }
  draw(options = {}) {
    const o = { ...Rose.defaults, ...options }, gl = this.gl, c = COLORS[o.color] || o.color;
    // форма перебудовується лише тоді, коли змінилася
    const shape = [o.kind, o.seed, o.open, o.nod, o.turn, o.stem, o.leaves].join();
    if (shape !== this.shape) {
      const m = build(o); this.shape = shape; this.count = m.i.length; this.lit = null;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.DYNAMIC_DRAW);
    }
    // світло стоїть на місці відносно глядача, тому обертаємо його разом із камерою
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), spin = d => [d[0] * cy + d[2] * sy, d[1], -d[0] * sy + d[2] * cy];
    const litKey = [o.night, o.yaw, o.side].join();
    if (litKey !== this.lit) {
      this.lit = litKey; const L = lights(o.night, o.side).map(([d, col]) => [basis(spin(d)), col]); this.L = L;
      gl.useProgram(this.shadow); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, TILE * COLS, TILE * ROWS); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      L.forEach(([[X, Y, Z]], i) => { gl.uniform3fv(this.u(this.shadow, 'X'), X); gl.uniform3fv(this.u(this.shadow, 'Y'), Y); gl.uniform3fv(this.u(this.shadow, 'Z'), Z);
        gl.uniform4f(this.u(this.shadow, 'tile'), 1 / COLS, 1 / ROWS, (i % COLS * 2 + 1) / COLS - 1, ((i / COLS | 0) * 2 + 1) / ROWS - 1); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0); });
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    const w = this.canvas.width, h = this.canvas.height, at = [0, o.lookY, 0], dist = 9.5 / o.zoom, cp = Math.cos(o.pitch);
    const eye = add(at, spin([0, Math.sin(o.pitch), cp]), dist), [X, Y, Z] = basis(norm(sub(eye, at))), f = 1 / Math.tan(15 * RAD) * Math.min(1, w / h / .66), n = 2, z = 40, A = f * h / w;
    const V = [X, Y, Z], view = V.map(a => [...a, -dot(a, eye)]), cam = [];
    for (let i = 0; i < 4; i++) cam.push(view[0][i] * A, view[1][i] * f, view[2][i] * (z + n) / (n - z) + (i === 3 ? 2 * z * n / (n - z) : 0), -view[2][i]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const p = this.main, U = n => this.u(p, n); gl.useProgram(p); gl.uniformMatrix4fv(U('cam'), false, cam); gl.uniform3fv(U('eye'), eye);
    gl.uniform3fv(U('cCol'), linear(c.col)); gl.uniform3fv(U('cDeep'), linear(c.deep)); gl.uniform3fv(U('cBack'), linear(c.back));
    gl.uniform3fv(U('gCol'), [.03, .1, .032]); gl.uniform1f(U('expo'), lerp(1, 1.05, o.night));
    ['X', 'Y', 'Z'].forEach((k, j) => gl.uniform3fv(U(k), this.L.flatMap(l => l[0][j]))); gl.uniform3fv(U('C'), this.L.flatMap(l => l[1]));
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
  }
  bake(options, w, h) {
    this.canvas.width = w; this.canvas.height = h; this.draw(options);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.canvas, 0, 0); return c;
  }
}
root.Rose = Rose;
})(typeof window === 'undefined' ? globalThis : window);
