/* Спільне для сцен «Хвиля» і «Статуя»: малюнок сцени стає символами її ж коду.
   Kod({ code: [функції для тексту], focus: [x, y], loop: секунди, file, init(kod), frame(kod, t, dt) })
   free: true вимикає сітку: сцена сама кладе символи на форму, а рушій додає лише сяйво.
   deep: true: як в «Озері» й букеті. Сцена малюється зі світлом понад одиницю, далі сяйво, тон і аж тоді сітка з символів. */
'use strict';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const GLSL = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
`;
const VS_FULL = GLSL + 'out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,.9999,1);}';
const FS_PICK = GLSL + NOISE + `uniform sampler2D T,V,O;uniform vec2 grid;uniform int NG,odd,step_;out vec4 o;
void main(){vec2 c=floor(gl_FragCoord.xy);vec4 p[6];float mx=0.;
  for(int j=0;j<6;j++)for(int i=0;i<4;i++){vec3 s=textureLod(T,(c+vec2((float(i)+.5)/4.,1.-(float(j)+.5)/6.))/grid,0.).rgb;float l=mix(dot(s,vec3(.42,.42,.2)),max(s.r,max(s.g,s.b)),.75);p[j][i]=l;mx=max(mx,l);}
  float lv=pow(clamp(mx*1.05,0.,1.),.85),be=1e9,k=lv*.87/(mx+1e-4);int last=int(texelFetch(O,ivec2(c),0).r*255.+.5),best=0;
  if(mx>.085)for(int n=-1;n<NG;n+=n<0?1:step_){int g=n<0?last:(n+odd)%NG;float e=0.;for(int j=0;j<6;j++){vec4 d=p[j]*k-texelFetch(V,ivec2(j,g),0);e+=dot(d,d);}e+=h1(c+vec2(float(g)*17.3,float(g)*5.7))*(.45+1.5*lv);if(g==last)e-=.16;if(e<be){be=e;best=g;}}
  o=vec4(float(best)/255.,0,0,1);}`;
const FS_GLYPH = GLSL + NOISE + `uniform sampler2D T,I,A,K;uniform vec2 cell,grid,focus;uniform float H,rev,glow;out vec4 o;
vec3 syn(float k){return k<.5?vec3(.62,.70,.86):k<1.5?vec3(1.,.42,.55):k<2.5?vec3(1.,.70,.32):k<3.5?vec3(.52,.86,.52):k<4.5?vec3(.45,.50,.62):vec3(.42,.78,1.);}
void main(){vec2 p=vec2(gl_FragCoord.x,H-gl_FragCoord.y),cf=floor(p/cell),fc=vec2(cf.x,grid.y-1.-cf.y);ivec2 q=ivec2(p-cf*cell);
  int g=int(texelFetch(I,ivec2(fc),0).r*255.+.5);vec4 k=texelFetch(K,ivec2(cf),0);int kg=int(k.r*255.+.5),cw=int(cell.x);
  float a=texelFetch(A,ivec2(g*cw+q.x,q.y),0).r,b=texelFetch(A,ivec2(kg*cw+q.x,q.y),0).r;
  vec2 uv=vec2(p.x/cell.x/grid.x,1.-p.y/cell.y/grid.y);vec3 s=textureLod(T,uv,0.).rgb,m=vec3(0);for(int i=0;i<4;i++)m+=textureLod(T,(fc+.25+.5*vec2(i&1,i>>1))/grid,0.).rgb;m*=.25;
  float l=max(m.r,max(m.g,m.b));vec3 v=mix(s,m,.12);v*=1.78-.48*l;v=max(mix(vec3(dot(v,vec3(.3,.55,.15))),v,1.16),0.);v/=max(1.,max(v.r,max(v.g,v.b))*.97);vec3 c=mix(s*s*.22+s*.36,v,a);
  vec3 bl=vec3(0);for(int i=0;i<4;i++){float d=float(i)+3.;vec2 j=(vec2(h1(p+d),h1(p.yx-d))-.5)*exp2(d)/vec2(textureSize(T,0));bl+=max(textureLod(T,uv+j,d).rgb-.10,0.);}c+=bl*glow*(.35+.65*a);
  vec3 cc=syn(k.g*255.);c+=mix(cc,m/(l+.02),.45)*b*.40*(1.-smoothstep(.06,.17,l));   // у темряві проступає сам код
  float d=length((cf+.5-grid*focus)*vec2(1.,1.5))/length(grid*vec2(.5,.8)),th=d*.72+h1(cf+3.)*.28,on=smoothstep(th-.035,th+.035,rev*1.08-.04),fl=on*(1.-on)*4.;
  c=mix(cc*b*(.62+.25*h1(cf*.7+9.)),c,on)+fl*max(a,b)*vec3(1.,.55,.45)*.8;o=vec4(c,1);}`;

const FS_FREE = GLSL + NOISE + `uniform sampler2D T;uniform vec2 px;uniform float glow,seed;in vec2 uv;out vec4 o;
void main(){vec3 c=textureLod(T,uv,0.).rgb,b=vec3(0);for(int i=1;i<7;i++){float d=float(i);vec2 e=exp2(d)*px*.5;b+=(textureLod(T,uv+e*vec2(1,1),d).rgb+textureLod(T,uv+e*vec2(-1,1),d).rgb+textureLod(T,uv+e*vec2(1,-1),d).rgb+textureLod(T,uv-e,d).rgb)*.25*(.5+.18*d);}
  c+=b*glow;c=max(c,0.);float m=max(c.r,max(c.g,c.b));c*=(1.+m*.18)/(1.+m*.62);c=pow(c,vec3(1./2.1));c=min(c,1.);c=mix(c,c*c*(3.-2.*c),.72);c+=(h1(gl_FragCoord.xy+seed)-.5)/200.;o=vec4(c,1);}`;

/* глибокий режим: сяйво, тон і фінал з «Озера» */
const FS_DOWN = GLSL + `in vec2 uv;uniform sampler2D T;uniform vec2 px,part;out vec4 o;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(texture(T,min(uv*part+(vec2(i&1,i>>1)*2.-1.)*px,part-px*.5)).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.28,1.1,l),1);}`;
const FS_BLUR = GLSL + `in vec2 uv;uniform sampler2D T;uniform vec2 px;out vec4 o;void main(){vec3 c=vec3(0);float s=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/14.);c+=texture(T,uv+px*float(i)).rgb*w;s+=w;}o=vec4(c/s,1);}`;
const FS_TONE = GLSL + NOISE + `in vec2 uv;uniform sampler2D T,G,G2;uniform vec2 px,part;uniform float grain;out vec4 o;void main(){vec3 c=texture(T,min(uv*part,part-px*.5)).rgb+texture(G,uv).rgb*.42+texture(G2,uv).rgb*.42;vec2 q=uv-vec2(.5,.52);c*=(1.-.40*dot(q,q))*.92;c=max(c,0.);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.12);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.05))+(h1(gl_FragCoord.xy)-.5)*grain,1);}`; // grain: крихта шуму, щоб темні переходи не йшли смугами
const FS_DEEP = GLSL + NOISE + `uniform sampler2D T,I,A,K,V;uniform vec2 cell,grid,focus;uniform float H,rev,soft;out vec4 o;
vec3 syn(float k){return k<.5?vec3(.62,.70,.86):k<1.5?vec3(1.,.42,.55):k<2.5?vec3(1.,.70,.32):k<3.5?vec3(.52,.86,.52):k<4.5?vec3(.45,.50,.62):vec3(.42,.78,1.);}
void main(){vec2 p=vec2(gl_FragCoord.x,H-gl_FragCoord.y),cf=floor(p/cell),fc=vec2(cf.x,grid.y-1.-cf.y);ivec2 q=ivec2(p-cf*cell);int cw=int(cell.x);
  int g=int(texelFetch(I,ivec2(fc),0).r*255.+.5);vec4 k=texelFetch(K,ivec2(cf),0);int kg=int(k.r*255.+.5);
  float a=texelFetch(A,ivec2(g*cw+q.x,q.y),0).r,b=texelFetch(A,ivec2(kg*cw+q.x,q.y),0).r;
  vec2 uv=vec2(p.x/cell.x/grid.x,1.-p.y/cell.y/grid.y);vec3 s=texture(T,uv).rgb,m=vec3(0);for(int i=0;i<4;i++)m+=texture(T,(fc+.25+.5*vec2(i&1,i>>1))/grid).rgb;m*=.25;
  float l=max(m.r,max(m.g,m.b));vec3 v=mix(s,m,.25);v=v*(1.85-.68*l)+.05*v/(l+.05);float ink=0.;if(soft>0.){for(int j=0;j<6;j++)ink+=dot(texelFetch(V,ivec2(j,g),0),vec4(1));ink/=31.2;}vec3 c=mix(mix(s*.37,min(v,vec3(1.15)),a),s*(1.+(.62-.20*l)*(a-ink)),soft); // ink: скільки чорнила в знаку, тож середня яскравість клітинки рівно така, як у сцени
  vec3 cc=syn(k.g*255.);c+=mix(cc,m/(l+.02),.45)*b*mix(.26,.06,soft)*(1.-smoothstep(.07,.20,l));   // у темряві проступає сам код
  float d=length((cf+.5-grid*focus)*vec2(1.,1.5))/length(grid*vec2(.5,.8)),th=d*.72+h1(cf+3.)*.28,on=smoothstep(th-.035,th+.035,rev*1.08-.04),fl=on*(1.-on)*4.;
  c=mix(cc*b*(.62+.25*h1(cf*.7+9.)),c,on)+fl*max(a,b)*vec3(1.,.55,.45)*.8;o=vec4(c,1);}`;

function Kod(S) {
  const $ = i => document.getElementById(i), cv = $('c'), query = new URLSearchParams(location.search), film = query.has('kadr'), wall = query.has('fon') || film;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: film });
  if (!gl) { $('hint').textContent = 'Цей браузер не вміє показувати 3D. Відкрийте в Chrome або Safari.'; return; }
  const calm = !film && matchMedia('(prefers-reduced-motion:reduce)').matches;
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  function program(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  function texture(w, h, data, { f = gl.RGBA8, filter = gl.NEAREST, wrap = gl.CLAMP_TO_EDGE } = {}) {
    const t = gl.createTexture(), fl = f === gl.RGBA32F || f === gl.RGBA16F; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, gl.RGBA, fl ? gl.FLOAT : gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
  }
  const target = (w, h) => { const t = texture(w, h, null), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, b }; };
  const bind = (pr, name, i, t) => { if (!pr.u[name]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u[name], i); };
  const pick = program(VS_FULL, FS_PICK), glyph = program(VS_FULL, FS_GLYPH), empty = gl.createVertexArray();
  const K = { gl, cv, program, texture, bind, empty, film, calm, W: 0, H: 0, t: 0, touch: [], full(pr) { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); } };

  /* сітка символів */
  const DRAWN = ` .,:;'"^~-_=+*<>/\\|()[]{}!?1iltfjrxvczsouneaywkhbdpqmgCJLTYUXZO0QDGSRPAKHNEFBMW23456789%#&$@`, CH = DRAWN + 'іабвгґдеєжзиїйклмнопрстуфхцчшщьюяАБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯV`→I';
  /* вільний режим: атлас великих символів і полотно з яскравістю понад одиницю */
  const free = S.free && program(VS_FULL, FS_FREE), LIGHTER = [1, .8, .64, .5];
  K.atlas = chars => {
    const w = 48, h = 72, cols = 16, rows = Math.ceil(chars.length / cols), a = document.createElement('canvas'), x = a.getContext('2d', { willReadFrequently: true }); a.width = w * cols; a.height = h * rows; x.fillStyle = '#000'; x.fillRect(0, 0, a.width, a.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `bold 62px Menlo,"SF Mono","DejaVu Sans Mono",Consolas,monospace`;
    [...chars].forEach((s, i) => x.fillText(s, (i % cols + .5) * w, ((i / cols | 0) + .74) * h, w * .86)); const t = texture(a.width, a.height, new Uint8Array(x.getImageData(0, 0, a.width, a.height).data.buffer), { filter: gl.LINEAR }); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return { t, cols, rows };
  };
  function layoutFree() {
    const d = film ? 1 : clamp(devicePixelRatio || 1, 1.5, 2.5), W = K.W, H = K.H; cv.width = Math.round(W * d); cv.height = Math.round(H * d); SW = Math.round(cv.width * LIGHTER[tier]); SH = Math.round(cv.height * LIGHTER[tier]);
    if (fb) { gl.deleteTexture(fb.t); gl.deleteFramebuffer(fb.b); gl.deleteFramebuffer(fb.ms); gl.deleteRenderbuffer(fb.rc); gl.deleteRenderbuffer(fb.rd); }
    const F = gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : gl.RGBA8, n4 = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES) || [0])[0] || 0), t = gl.createTexture(), b = gl.createFramebuffer(), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(SW, SH))) + 1, F, SW, SH); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n4, F, SW, SH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n4, gl.DEPTH_COMPONENT24, SW, SH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    fb = { t, b, ms, rc, rd }; K.tier = tier; K.SW = SW; K.SH = SH; K.over = [1, 1]; K.aspect = cv.width / cv.height; GC = 'вільно'; GR = n4;
  }
  const deep = S.deep && { down: program(VS_FULL, FS_DOWN), blur: program(VS_FULL, FS_BLUR), tone: program(VS_FULL, FS_TONE), last: S.plain ? null : program(VS_FULL, FS_DEEP) }, HF = deep && (gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : gl.RGBA8);
  const bright = (w, h) => { const t = gl.createTexture(), b = gl.createFramebuffer(); w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, HF, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, w, h }; };
  function develop() { // сяйво й тон: з яскравої сцени виходить картинка, яку далі складуть символи
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); const pass = (pr, to, from, px, more = {}) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.b); gl.viewport(0, 0, to.w, to.h); gl.useProgram(pr.p); bind(pr, 'T', 0, from.t); let i = 1; for (const n in more) bind(pr, n, i++, more[n].t); if (pr.u.px) gl.uniform2f(pr.u.px, ...px); if (pr.u.part) gl.uniform2f(pr.u.part, K.SW / SW, K.SH / SH); if (pr.u.grain) gl.uniform1f(pr.u.grain, S.plain ? 1 / 255 : 0); K.full(); };
    pass(deep.down, fb.b1, fb.hdr, [1 / SW, 1 / SH]); pass(deep.blur, fb.b2, fb.b1, [1 / fb.b1.w, 0]); pass(deep.blur, fb.b1, fb.b2, [0, 1 / fb.b1.h]); pass(deep.blur, fb.c1, fb.b1, [1 / fb.c1.w, 0]); pass(deep.blur, fb.c2, fb.c1, [0, 1 / fb.c1.h]); pass(deep.tone, S.plain ? { b: null, w: cv.width, h: cv.height } : { b: fb.scene.b, w: SW, h: SH }, fb.hdr, [1 / SW, 1 / SH], { G: fb.b1, G2: fb.c2 });
  }
  function renderFree(dt) {
    S.frame(K, K.t, dt); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb.b); gl.blitFramebuffer(0, 0, SW, SH, 0, 0, SW, SH, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.t); gl.generateMipmap(gl.TEXTURE_2D);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(free.p); bind(free, 'T', 0, fb.t); gl.uniform2f(free.u.px, 1 / SW, 1 / SH); gl.uniform1f(free.u.glow, K.raw ? 0 : S.glow || .2); gl.uniform1f(free.u.seed, film ? 0 : clock % 7); K.full();
  }
  const TIERS = [[6, 9], [5, 7], [4, 6], [3, 5]]; let tier = film ? 0 : matchMedia('(pointer:coarse)').matches ? 1 : 0;
  let cw, ch, GC, GR, SW, SH, fb = null, flip = 0, clock = film || S.intro === false ? 99 : 0;
  const lines = (() => { // код сцени, розкладений на рядки й пофарбований
    const RE = /(\/\/.*|\/\*.*?\*\/)|("[^"]*"|'[^']*'|`[^`]*`)|(\d*\.?\d+)|([A-Za-z_$][\w$]*)(\s*\()?|(\s+)|([^\w\s])/g, WORD = /^(const|let|for|if|else|return|function|new|of|continue|break|while)$/;
    const src = S.code.map(f => f.toString()).join('\n\n').replace(/([;{]) (?=\S)/g, '$1\n').replace(/(\S) }/g, '$1\n}');
    let deep = 0; return src.split('\n').map(x => { const l = x.trim(), up = (l.match(/[{([]/g) || []).length, dn = (l.match(/[})\]]/g) || []).length, pad = Math.max(0, deep - (/^[})\]]/.test(l) ? 1 : 0)); deep = Math.max(0, deep + up - dn);
      const out = [[' '.repeat(Math.min(6, pad)), 0]]; for (const m of l.matchAll(RE)) { if (m[1]) out.push([m[1], 4]); else if (m[2]) out.push([m[2], 3]); else if (m[3]) out.push([m[3], 2]); else if (m[4]) { out.push([m[4], WORD.test(m[4]) ? 1 : m[5] ? 5 : 0]); if (m[5]) out.push([m[5], 0]); } else out.push([m[0], 0]); } return out; });
  })();
  /* Звичайна картинка (plain). Полотно має стелю в пікселях, бо великий екран не робить відеокарту швидшою. Поки камера їде, малюємо меншу частину полотна й розтягуємо: у русі цього не видно.
     Нерухому частину сцени можна «спекти» (K.bake): колір, маски світла й глибина лягають у текстури, і далі це один прохід на екран. */
  const touch = matchMedia('(pointer:coarse)').matches || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, STILL = { k: 1, min: .5, wait: 14 }, MOVE = { k: touch ? .75 : .8, min: .42, wait: 7 };
  K.touch = touch; K.gen = 0; K.size = moving => { const s = film ? 1 : (moving ? MOVE : STILL).k; K.moving = moving; K.SW = Math.max(2, Math.round(SW * s)); K.SH = Math.max(2, Math.round(SH * s)); };
  function layoutPlain() {
    const most = film ? 1e9 : touch ? 3.4e6 : 6.2e6, own = devicePixelRatio || 1, d = film ? 1 : Math.max(Math.min(own, 2.5), touch ? 1 : clamp(Math.sqrt(most / (K.W * K.H)), 1, 1.5)), k = Math.min(1, 3840 / (K.W * d)); cv.width = Math.round(K.W * d * k); cv.height = Math.round(K.H * d * k);
    const q = Math.min(1, Math.sqrt(most / (cv.width * cv.height))); SW = Math.round(cv.width * q); SH = Math.round(cv.height * q); MOVE.k = Math.max(MOVE.min, Math.min(MOVE.k, Math.sqrt((touch ? 2.1e6 : 2.6e6) / (SW * SH)))); GC = 'чисто'; GR = cv.width;
    if (fb) { for (const k of ['hdr', 'b1', 'b2', 'c1', 'c2', 'base', 'mask']) { gl.deleteTexture(fb[k].t); gl.deleteFramebuffer(fb[k].b); } for (const k of ['ms', 'ms2', 'keep']) gl.deleteFramebuffer(fb[k]); for (const k of ['rc', 'rm', 'rd']) gl.deleteRenderbuffer(fb[k]); gl.deleteTexture(fb.depth.t); }
    const [ms, ms2, keep] = [0, 0, 0].map(() => gl.createFramebuffer()), [rc, rm, rd] = [0, 0, 0].map(() => gl.createRenderbuffer()), n4 = Math.min(SW * SH > 4.6e6 ? 2 : 4, ...[HF, gl.RGBA8].map(f => (gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES) || [0])[0] || 0)), base = bright(SW, SH), mask = target(SW, SH), depth = { t: gl.createTexture() };
    gl.bindTexture(gl.TEXTURE_2D, depth.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SW, SH); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    for (const [r, f] of [[rc, HF], [rm, gl.RGBA8], [rd, gl.DEPTH_COMPONENT24]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n4, f, SW, SH); }
    const C0 = gl.COLOR_ATTACHMENT0, C1 = gl.COLOR_ATTACHMENT1, DA = gl.DEPTH_ATTACHMENT; for (const [b, list] of [[ms, [[C0, rc], [DA, rd]]], [ms2, [[C0, rc], [C1, rm], [DA, rd]]]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, b); for (const [a, r] of list) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, keep); for (const [a, t] of [[C0, base], [C1, mask], [DA, depth]]) gl.framebufferTexture2D(gl.FRAMEBUFFER, a, gl.TEXTURE_2D, t.t, 0);
    fb = { ms, ms2, keep, rc, rm, rd, base, mask, depth, hdr: bright(SW, SH), b1: bright(SW / 3, SH / 3), b2: bright(SW / 3, SH / 3), c1: bright(SW / 10, SH / 10), c2: bright(SW / 10, SH / 10) }; K.kept = { base: base.t, mask: mask.t, depth: depth.t }; K.gen++; K.tier = 0; K.over = [1, 1]; K.aspect = cv.width / cv.height; K.size(false);
  }
  K.bake = draw => { const C0 = gl.COLOR_ATTACHMENT0, C1 = gl.COLOR_ATTACHMENT1, w = K.SW, h = K.SH, copy = bits => gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, bits, gl.NEAREST); while (gl.getError()); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms2); gl.viewport(0, 0, w, h); gl.drawBuffers([C0, C1]); gl.depthMask(true); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]); draw();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.ms2); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb.keep); gl.readBuffer(C0); gl.drawBuffers([C0, gl.NONE]); copy(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.readBuffer(C1); gl.drawBuffers([gl.NONE, C1]); copy(gl.COLOR_BUFFER_BIT); gl.readBuffer(C0); return !gl.getError(); }; // false: відеокарта такого не вміє, сцена малюється по-старому
  /* темп: якщо кадри запізнюються, полотно меншає, а коли є запас, повертається. Коли менше полотно не допомогло, то річ не в пікселях (режим економії дає 30 кадрів), і різкість вертаємо */
  function pace(raw) {
    if (K.busy > 0) { K.busy -= raw; return; } if (raw > .25) return; const m = K.moving ? MOVE : STILL; m.ema = m.n ? m.ema * .86 + raw * .14 : raw; m.n = (m.n || 0) + 1; m.life = (m.life || 0) + 1; if (m.n < m.wait) return; const late = m.late || .0212;
    if (m.ema > late && m.k > m.min) { if (m.up && m.life < 90) m.roof = m.up; m.up = 0; m.from ||= { k: m.k, ema: m.ema, n: 0 }; if (++m.from.n > 3 && m.from.ema < .04 && m.ema > m.from.ema * .9) { m.late = m.ema * 1.25; m.k = m.from.k; m.from = null; } else m.k = Math.max(m.min, m.k * .86); m.n = 0; }
    else if (m.ema < late * .87 && m.n > 200 && m.k < (m.roof || (K.moving ? .9 : 1))) { m.up = m.k; m.life = 0; m.k = Math.min(m.roof || 1, m.k * 1.12); m.n = 0; m.from = null; }
  }
  function layout() {
    if (free) return layoutFree(); if (S.plain) return layoutPlain(); const d = film ? 1 : clamp(devicePixelRatio || 1, 2, 3), W = K.W, H = K.H; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cw = Math.max(film ? 5 : 6, Math.round(Math.min(cv.width / 2.04, cv.height / 3.15) / (W > H ? S.cells?.[1] || 74 : S.cells?.[0] || 62)), Math.ceil(cv.width / 380)); if (S.cell) cw = Math.max(4, Math.round(S.cell * (film ? 2 : d))); ch = Math.round(cw * 1.5); GC = Math.ceil(cv.width / cw); GR = Math.ceil(cv.height / ch);
    const a = document.createElement('canvas'), x = a.getContext('2d', { willReadFrequently: true }); a.width = cw * CH.length; a.height = ch;
    x.fillStyle = '#000'; x.fillRect(0, 0, a.width, ch); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `bold ${(cw * 1.8).toFixed(1)}px Menlo,"SF Mono","DejaVu Sans Mono",Consolas,monospace`;
    [...CH].forEach((s, i) => { x.save(); x.beginPath(); x.rect(i * cw, 0, cw, ch); x.clip(); x.fillText(s, (i + .5) * cw, ch * .865, cw * 1.04); x.restore(); });
    const px = x.getImageData(0, 0, a.width, ch).data, N = DRAWN.length, cov = new Uint8Array(24 * N); // скільки чорнила в кожній частині знака
    for (let g = 0; g < N; g++) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { let s = 0, n = 0; for (let y = Math.floor(j * ch / 6); y < Math.ceil((j + 1) * ch / 6); y++) for (let q = Math.floor(i * cw / 4); q < Math.ceil((i + 1) * cw / 4); q++) { s += px[(y * a.width + g * cw + q) * 4]; n++; } cov[(g * 6 + j) * 4 + i] = Math.min(255, s / n * 1.3); }
    const code = new Uint8Array(GC * GR * 4), cols = GC > 160 ? S.cell ? Math.round(GC / 78) : 3 : GC > 80 ? 2 : 1, w = Math.floor(GC / cols); let n = 0;
    for (let k = 0; k < cols; k++) for (let y = 0; y < GR; y++) { let u = 0; for (const [s, c] of lines[n++ % lines.length]) for (const z of s) { if (u >= w - 2) { u = 2; if (++y >= GR) break; } if (y < GR) code.set([Math.max(0, CH.indexOf(z)), c, 0, 255], (y * GC + k * w + u + 1) * 4); u++; } }
    if (fb) { for (const k of ['A', 'V', 'K']) gl.deleteTexture(fb[k]); for (const k of ['scene', 'g0', 'g1', 'hdr', 'b1', 'b2', 'c1', 'c2']) if (fb[k]) { gl.deleteTexture(fb[k].t); gl.deleteFramebuffer(fb[k].b); } gl.deleteFramebuffer(fb.ms); gl.deleteRenderbuffer(fb.rc); gl.deleteRenderbuffer(fb.rd); }
    { const q = S.cell ? [[5, 7.5], [4, 6], [3.2, 4.8], [2.4, 3.6]][tier] : TIERS[tier]; SW = Math.round(GC * q[0]); SH = Math.round(GR * q[1]); if (S.cell && SW > 4000) { SH = Math.round(SH * 4000 / SW); SW = 4000; } } const scene = target(SW, SH); gl.bindTexture(gl.TEXTURE_2D, scene.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const FM = deep ? HF : gl.RGBA8, ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(), n4 = Math.min(4, deep ? (gl.getInternalformatParameter(gl.RENDERBUFFER, FM, gl.SAMPLES) || [0])[0] || 0 : gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n4, FM, SW, SH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n4, gl.DEPTH_COMPONENT24, SW, SH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    fb = { scene, ms, rc, rd, g0: target(GC, GR), g1: target(GC, GR), A: texture(a.width, ch, new Uint8Array(px.buffer)), V: texture(6, N, cov), K: texture(GC, GR, code), ...(deep && { hdr: bright(SW, SH), b1: bright(SW / 3, SH / 3), b2: bright(SW / 3, SH / 3), c1: bright(SW / 10, SH / 10), c2: bright(SW / 10, SH / 10) }) };
    K.tier = tier; K.SW = SW; K.SH = SH; K.over = [cv.width / (GC * cw), cv.height / (GR * ch)]; K.aspect = GC * cw / (GR * ch); // сітка трохи більша за екран
  }
  K.scene = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms); gl.viewport(0, 0, K.SW, K.SH); };
  function render(dt) {
    if (free) return renderFree(dt); if (S.frame(K, K.t, dt) === 'own') return; // 'own': сцена сама довела кадр до екрана
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, deep ? fb.hdr.b : fb.scene.b); gl.blitFramebuffer(0, 0, K.SW, K.SH, 0, 0, K.SW, K.SH, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (S.plain) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); if (deep) develop(); if (S.plain) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.scene.t); gl.generateMipmap(gl.TEXTURE_2D);
    if (K.raw) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.scene.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); return gl.blitFramebuffer(0, 0, SW, SH, 0, 0, cv.width, cv.height, gl.COLOR_BUFFER_BIT, gl.LINEAR); }
    const from = flip ? fb.g0 : fb.g1, to = flip ? fb.g1 : fb.g0; flip ^= 1; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.b); gl.viewport(0, 0, GC, GR); gl.useProgram(pick.p); bind(pick, 'T', 0, fb.scene.t); bind(pick, 'V', 1, fb.V); bind(pick, 'O', 2, from.t); gl.uniform2f(pick.u.grid, GC, GR); gl.uniform1i(pick.u.NG, DRAWN.length); gl.uniform1i(pick.u.step_, S.cell ? 2 : 1); gl.uniform1i(pick.u.odd, S.cell ? flip & 1 : 0); K.full();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); const last = deep ? deep.last : glyph; gl.useProgram(last.p); bind(last, 'T', 0, fb.scene.t); bind(last, 'I', 1, to.t); bind(last, 'A', 2, fb.A); bind(last, 'K', 3, fb.K); if (last.u.V) bind(last, 'V', 4, fb.V);
    const u = last.u; gl.uniform2f(u.cell, cw, ch); gl.uniform2f(u.grid, GC, GR); gl.uniform2f(u.focus, ...S.focus); gl.uniform1f(u.H, cv.height); gl.uniform1f(u.rev, calm ? 1 : clamp((clock - .8) / 2.6)); if (u.glow) gl.uniform1f(u.glow, S.glow || .2); if (u.soft) gl.uniform1f(u.soft, S.cell ? 1 : 0); K.full();
  }

  /* дотик: сцена сама вирішує, що робити з рухом, а тут лише пальці й меню, яке ховається */
  let idle, sayT; const wake = () => { if (wall) return; document.body.classList.add('on'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('on'), 4500); };
  const say = K.say = t => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 2200); };
  K.xy = e => { if (S.plain) { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width || 0) * 2 - 1, 1 - ((e.clientY - r.top) / r.height || 0) * 2]; } return [(e.clientX / K.W * 2 - 1) * K.over[0] + K.over[0] - 1, (1 - e.clientY / K.H * 2) * K.over[1] - K.over[1] + 1]; }; // екран -> координати сцени (у plain рахуємо від самого полотна: вбудовані браузери люблять показувати його не на весь екран)
  const down = new Map();
  cv.addEventListener('pointerdown', e => { if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch {} wake(); const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now(), moved: 0, touch: e.pointerType !== 'mouse' }; down.set(e.pointerId, p); K.held = down.size; S.down?.(K, K.xy(e), p); });
  cv.addEventListener('pointermove', e => { const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved = Math.max(p.moved, Math.hypot(p.x - p.sx, p.y - p.sy)); S.move?.(K, K.xy(e), dx / Math.min(K.W, 560), dy / Math.min(K.W, 560), p); });
  const end = e => { const p = down.get(e.pointerId); if (!p) return; down.delete(e.pointerId); K.held = down.size; S.up?.(K, K.xy(e), p); $('hint').classList.add('off'); };
  if (S.plain) cv.addEventListener('touchmove', e => e.cancelable && e.preventDefault(), { passive: false }); // щоб браузер у месенджері не забрав рух собі
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointermove', wake); addEventListener('focusin', wake);
  cv.addEventListener('keydown', e => { wake(); if (S.key?.(K, e.key)) e.preventDefault(); });
  let dl = null; const file = { save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } };
  if (!window.claude) { dl = file; $('save').hidden = false; } else window.claude.use?.('downloads').then(d => { if (d) { dl = d; $('save').hidden = false; } }).catch(() => {});
  $('save').onclick = () => { const c = clock; clock = 99; render(0); clock = c; cv.toBlob(async b => { try { await dl.save({ filename: S.file, data: b }); } catch { say('Картинку не збережено'); } }, 'image/png'); };
  $('color').onclick = () => { S.color(K); wake(); };

  function fit() { K.W = S.plain && cv.clientWidth || innerWidth; K.H = S.plain && cv.clientHeight || innerHeight; if (K.W && K.H) layout(); }
  let rt; const resized = () => { if (film) return; clearTimeout(rt); rt = setTimeout(fit, 120); }; addEventListener('resize', resized); if (S.plain && window.ResizeObserver) new ResizeObserver(() => { if (cv.clientWidth !== K.W || cv.clientHeight !== K.H) resized(); }).observe(cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });
  let last = 0, seen = 0, slow = 0;
  function tick(now) {
    requestAnimationFrame(tick); if (!K.W || !K.H) return fit(); if (S.plain && now - last < 9.3) return; const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; clock += dt; K.t += dt * (calm ? .4 : 1); render(dt);
    // якщо пристрій не встигає, картинка під символами стає грубішою, а самі символи ні
    if (S.plain) pace(raw); else if (K.busy > 0) K.busy -= dt; else if (raw < .4 && seen++ > 40) { slow = slow ? slow * .95 + raw * .05 : raw; if (slow > .036 && tier < TIERS.length - 1) { tier++; slow = 0; seen = 0; layout(); } }
  }
  document.body.classList.toggle('wall', wall);
  Object.assign(window, { kod: { K, step(s, n = 1) { for (let i = 0; i < n; i++) { K.t += s / n; clock += s / n; render(s / n); } }, at(t) { K.t = t; render(1 / 30); }, skip() { clock = 99; }, get info() { return [tier, GC + 'x' + GR, SW + 'x' + SH, S.plain ? K.SW + 'x' + K.SH : ''].join(' ').trim(); }, STILL, MOVE } });
  Promise.resolve().then(() => { fit(); return S.init(K); }).then(() => { document.body.classList.add('ready'); wake(); if (!film) requestAnimationFrame(t => { last = t; tick(t); }); }).catch(e => { console.error(e); $('hint').textContent = 'Сцена не завантажилась. Спробуйте оновити сторінку.'; });
}
