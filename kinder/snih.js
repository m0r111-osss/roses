/* Секретне яйце й хмаринка з нього. П'ять разів постукай у вікно, і вона впустить себе всередину. На полиці літає, сипле сніг на всіх і просто на дошки. */
'use strict';
const COLS = 96, FLY = 2.92, SMALL = .79, NO_SNOW = [0, 0, 0, 0], ICY = [0, 0, 0, 2]; // ICY: фольга секретного яйця
/* де маківка в кожного, у мірках полиці */
const TOPS = { jar: 1.70, yarn: 1.05, box: 1.15, bowl: .75, globe: 2.05 }, topOf = i => i.day !== undefined ? 2.25 : i.food ? .62 : TOPS[i.id] || 1;
const depthAt = (p, x) => { const H = SNIH.H[p]; if (!H || !SNIH.on) return 0; const q = clamp((x / 6.4 + 1) / 2) * (COLS - 1), a = Math.floor(q), f = q - a; return lerp(H[a], H[Math.min(COLS - 1, a + 1)], f); };
const snowTop = (p, x) => SNIH.on ? 1.34 * Math.max(...[-1.2, -.6, 0, .6, 1.2].map(d => depthAt(p, x + d))) : 0; // найвищий горбик під річчю: тінь лягає поверх нього
const plough = (p, x, k) => { const H = SNIH.H[p]; if (!H) return; const q = (x / 6.4 + 1) / 2 * (COLS - 1); for (let c = Math.max(0, Math.floor(q - 5)); c <= Math.min(COLS - 1, q + 5); c++) H[c] *= 1 - k * smooth(5.5, 2.5, Math.abs(c - q)) * .6; };
const SNIH = {
  H: Array.from({ length: 4 }, () => new Float32Array(COLS)), fl: [], now: null, on: false, said: 6, due: 0,
  /* сніжинка: летить, сідає на чиюсь маківку або на дошку й лишається там снігом */
  toss(p, v, size = .13, slow = 1) {
    if (this.fl.length > 300) return; let q = -1; if (p[2] < 1.72 && L) L.planks.forEach((y, n) => { if (y < p[1] + .05 && (q < 0 || y > L.planks[q])) q = n; }); let on = null, y = q < 0 ? -99 : L.planks[q];
    if (q >= 0) for (const i of items) if (i.x != null && !i.air && i !== held && Math.abs(i.y - L.planks[q]) < .8) { const d = Math.abs(i.x + (i.off || 0) + (i.wx || 0) - p[0]), w = i.r * .72, top = i.y + topOf(i) - .5 * (d / w) ** 2 * topOf(i) * .5; if (d < w && Math.abs(p[2] - .1 - (i.wz || 0)) < .85 && top < p[1] + .1 && top > y) { y = top; on = i; } }
    const b = { p: p.slice(), v: v.slice(), g: -2.3 * slow, s: size * (.55 + .8 * Math.random()), c: Math.random() < .5 ? [1.05, 1.02, .98] : [.80, .92, 1.1], k: Math.random() < .55 ? GL('*') : -1, r: Math.random() * 6, w: (Math.random() - .5) * 4, age: 0, life: 9, q, on, y }; this.fl.push(b); return b;
  },
  pile(p, x, k) { const H = this.H[p], q = (x / 6.4 + 1) / 2 * (COLS - 1); for (let c = Math.max(0, Math.ceil(q - 4)); c <= Math.min(COLS - 1, q + 4); c++) if (this.on) H[c] += k * Math.exp(-(((c - q) / 2) ** 2)) * clamp(1.25 - H[c] / .30); },
  shed(i) { const s = i.snow || 0; if (s < .12) return; const n = 8 + 14 * s | 0, y = i.y + topOf(i); for (let k = 0; k < n; k++) { const a = Math.random() * TAU; this.toss([i.x + (i.off || 0) + Math.sin(a) * i.r * .8, y - .2 + .3 * Math.random(), .2 + .75 * Math.abs(Math.cos(a))], [Math.sin(a) * 2.6, 1.6 + 1.2 * Math.random(), .8], .17); } i.snow *= .15; play('puffy', .1); },
  step(dt) {
    this.on = opened.has(DAYS); if (!this.on && !this.fl.length) return; if (this.on && !this.ready) { this.ready = true; if (K_.t < 9 && !G.want) { this.H.forEach((H, p) => { for (let c = 0; c < COLS; c++) H[c] = .115 + .075 * Math.sin(c * .13 + p * 2) * Math.sin(c * .05 + p) + .02 * Math.sin(c * .41 + p); }); for (const i of items) i.snow = .75 * hash(i.r + (i.day ?? 20), 3); } } // поки нікого не було, вона вже попрацювала
    if (room.want !== 1 && Math.abs(around(room.at - 1)) > .9) return;
    for (const b of this.fl) { b.age += dt; if (b.down) continue; b.v[1] += b.g * dt; const e = Math.exp(-dt * 1.45); b.v[0] *= e; b.v[1] *= e; b.v[2] *= e; b.p[0] += (b.v[0] + .28 * Math.sin(b.age * 2.6 + b.r)) * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; b.r += b.w * dt; const y = b.on ? b.y : b.y + depthAt(b.q, b.p[0]) + .03; if (b.p[1] < y && b.v[1] < 0) { b.down = true; b.p[1] = y; b.life = b.age + (b.on ? .25 : .5); if (b.on) b.on.snow = Math.min(1, (b.on.snow || 0) + .013 * b.s / .165); else if (Math.abs(b.p[0]) < 6.4) this.pile(b.q, b.p[0], .0085 * b.s / .165); } else if (b.q < 0 && b.age > 2.2) b.life = Math.min(b.life, b.age + .8); }
    this.fl = this.fl.filter(b => b.age < b.life);
    for (const H of this.H) { let a = H[0]; for (let c = 0; c < COLS; c++) { const h = H[c], n = H[Math.min(COLS - 1, c + 1)]; H[c] = Math.max(0, h + ((a + n) / 2 - h) * Math.min(.5, dt * 1.6) - dt * (.00005 + .0018 * h)); a = h; } }
    const boss = items.find(i => i.air); this.said -= dt; for (const i of items) { if (i.air) continue; const s = i.snow || 0; i.snow = Math.max(0, s - dt / 170); const j = i.hop || 0; if (j > .62 && !(i.hopWas > .62)) this.shed(i); i.hopWas = j; if (i === held && moved && s > .12) this.shed(i);
      if (i.day !== undefined && boss?.air.over === i && s > .42 && this.said < 0 && !i.do && !sleepy(i) && !G.want && room.near > .9 && (!FO.item || FO.item === i) && !show_ && !$('bubble').classList.contains('on')) { this.said = 13 + 8 * Math.random(); const T = BRR[i.day] || BRR.any; i.hop = .5; tell(i, T[Math.random() * T.length | 0]); play('chirp', i.day); } }
  },
  /* що засніжене зараз малюється: скільки, від якої висоти, на яку висоту, скільки дістається низові */
  look(i) { const s = this.on && !i.air ? i.snow || 0 : 0; this.now = s < .02 || i.id === 'globe' ? null : i.id === 'jar' ? [s, i.y + 1.25, .2, 0] : [s, i.y + (i.ws || 0) + .1, i.day !== undefined ? 2.0 : .9, i.day !== undefined ? .22 : .10]; },
  draw(gl, use, pr) { if (!this.on || !pr) return; for (let p = 0; p < 4; p++) { const u = use(pr, place([0, L.planks[p], 0])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4fv(u.H, this.H[p]); gl.drawArrays(gl.TRIANGLES, 0, (COLS * 2 - 1) * 12 * 6); } }
};
const BRR = { any: ['Сніжок!', 'Ой, за комір!', 'Холодно-холодно', 'Ще, ще!', 'Апчхи!', 'Хмаринко, сип рівніше'], 9: ['Добре, що я в шапці', 'Ціп! Білі зернятка'], 10: ['Це сир? Ні, сніг', 'Пі! Лапки мерзнуть'], 11: ['Нарешті погода!', 'Оце я розумію', 'Сип, я зараз поїду'], 12: ['Хвіст, грій мене', 'Я тепер біла панда'], 13: ['Холодно. Обійми', 'Сніг теж обійму'], 15: ['Сторінки намокнуть. Угу', 'Окуляри запорошило'], 16: ['Пшшш… Я чайник', 'Гріюсь сам, дякую', 'Хто гасить камін?'] };
const vsSnih = () => HEAD + `uniform vec4 H[${COLS / 4}];out vec3 wp,n,op;out vec4 c;out vec2 st;out float mt,sn;
float hh(float i){int a=int(clamp(i,0.,${COLS - 1}.));return H[a>>2][a&3];}
float deep(float x){float i=(x/6.4*.5+.5)*${COLS - 1}.,a=floor(i),f=i-a;f=f*f*(3.-2.*f);return mix(hh(a),hh(a+1.),f)*smoothstep(6.42,6.15,abs(x));}
vec3 at(vec2 q){float h=deep(q.x)*(.86+.16*sin(q.x*2.7+q.y*5.)+.12*sin(q.x*6.1-q.y*11.+1.)+.05*sin(q.x*13.+q.y*17.)),a=max(0.,q.y-.60)/.40*1.85;return vec3(q.x,h*(cos(a)+.02)+.012,mix(-1.60,1.28,min(1.,q.y/.60))+(.44+.42*h+.05*sin(q.x*4.3+1.))*sin(min(a,1.571))-max(0.,a-1.571)*.12);}
void main(){int v=gl_VertexID%6,k=gl_VertexID/6;vec2 e=v==0?vec2(0,0):v==1||v==3?vec2(1,0):v==2||v==5?vec2(0,1):vec2(1,1);vec2 q=(vec2(k%${COLS * 2 - 1},k/${COLS * 2 - 1})+e)/vec2(${COLS * 2 - 1}.,12.);q.x=(q.x*2.-1.)*6.42;vec3 p=at(q);n=normalize(cross(at(q+vec2(0,.02))-at(q-vec2(0,.02)),at(q+vec2(.05,0))-at(q-vec2(.05,0))));if(n.y<-.2)n=-n;
op=p;st=vec2(deep(q.x),q.y);mt=12.;sn=-1.;c=vec4(.86,.94,1.14,0);vec4 w=m*vec4(p,1);wp=w.xyz;gl_Position=cam*w;}`;

/* ---- політ ---- */
function fly(i, dt) {
  const A = i.air ||= { x: (Math.random() - .5) * 6, y: L.planks[2] + FLY, z: .4, v: [0, 0, 0], p: 2, way: [], wait: 1.5, over: null, flow: 0, spin: 0, yaw: 0, roll: 0 }, nap = sleepy(i), was = [A.x, A.y, A.z], mine = i === held && moved, busy = FO.item === i || i.do || grip?.i === i, under = y => L.planks.reduce((b, h, n) => h < y - 1 && (b < 0 || h > L.planks[b]) ? n : b, -1); i.at = [9, 0]; i.r = .7; i.low = .60; if (i.x == null) i.v = i.lean = i.yaw = i.hop = 0;
  if (mine) { A.x = i.x; A.y = i.y; A.z += (1.0 - A.z) * (1 - Math.exp(-dt * 8)); A.way = []; A.wait = 3; A.over = null; A.drop = true; A.p = Math.max(0, under(A.y + 1)); }
  else {
    if (A.drop || busy && A.way.length) { A.drop = false; const p = [0, 1, 2, 3].sort((a, b) => Math.abs(L.planks[a] + FLY - A.y) - Math.abs(L.planks[b] + FLY - A.y))[0]; A.p = p; A.way = [[clamp(A.x, -5.2, 5.2), L.planks[p] + FLY, .4]]; A.over = below(A.way[0][0], p); }
    if (show_?.p !== undefined && show_.t < 9.5 && !busy) { A.p = show_.p; A.over = null; A.wait = 1; A.way = [[show_.x, L.planks[show_.p] + 4.7, 2.5]]; } // на спільному фото висить над усіма
    if (!busy && !A.way.length && (A.wait -= dt) < 0) plan(i, A);
    const w = A.way[0] || [A.x, L.planks[A.p] + FLY, .4], d = [w[0] - A.x, w[1] - A.y, w[2] - A.z], r = Math.hypot(...d), top = nap ? .75 : 1.7, k = Math.min(top, r * 1.9) / Math.max(.001, r), e = 1 - Math.exp(-dt * 3.4); A.v = A.v.map((v, n) => v + (d[n] * k - v) * e); A.x += A.v[0] * dt; A.y += A.v[1] * dt; A.z += A.v[2] * dt;
    if (A.way.length && r < (A.way.length > 1 ? .5 : .14)) { A.way.shift(); if (!A.way.length) A.wait = A.over ? 4.2 + 3 * Math.random() : 2.2 + 2 * Math.random(); }
  }
  const vx = clamp((A.x - was[0]) / Math.max(.001, dt), -4, 4), e = 1 - Math.exp(-dt * 5); A.sp = lerp(A.sp || 0, Math.hypot(A.x - was[0], A.y - was[1], A.z - was[2]) / Math.max(.001, dt), e); A.yaw += (clamp(vx * .45, -.75, .75) * (busy ? 0 : 1) - A.yaw) * e; A.roll += (clamp(vx * .10, -.22, .22) - A.roll) * e; A.spin += dt * (.25 + 1.6 * Math.min(2, A.sp)); A.bob = .07 * Math.sin(K_.t * 1.9);
  /* сипле найгустіше, коли зависла над кимось; за край полиці майже не витрушує */
  const goal = mine ? .85 : FO.item === i ? .55 : A.z > 1.5 ? .22 : A.way.length ? .45 : 1; A.flow += (goal * (nap ? .5 : 1) - A.flow) * (1 - Math.exp(-dt * 2.5)); if (room.want === 1 && !G.want && SNIH.on) { SNIH.due += dt * 30 * A.flow; while (SNIH.due > 1) { SNIH.due--; const a = Math.random() * TAU, q = Math.sqrt(Math.random()); SNIH.toss([A.x + Math.sin(a) * q * .62, A.y + .50, A.z + Math.cos(a) * q * .40], [(Math.random() - .5) * .5, -.35, (Math.random() - .5) * .3], .165); } if ((A.hiss = (A.hiss || 0) - dt) < 0) { A.hiss = 1.5 + Math.random(); if (room.near > .9 && A.flow > .5) play('snowing', 0); } }
  i.x = A.x; i.y = A.y + (mine ? 0 : A.bob); i.v = 0; i.lean = mine ? i.lean : 0; return [i.x, i.y];
}
const below = (x, p) => items.filter(o => !o.air && o.x != null && o.at[0] === p && Math.abs(o.x - x) < .8).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || null;
function plan(i, A) { // куди далі: до того, на кому найменше снігу, а часом просто над порожньою дошкою
  let to = null, m = 9; const n = Math.random(); if (n > .32) for (const o of items) { if (o.air || o === held || o.x == null || o === A.over || o.trip) continue; const s = 1.6 * (o.snow || 0) + .28 * Math.abs(o.at[0] - A.p) + .05 * Math.abs(o.x - A.x) + 1.1 * Math.random() + (o.day === undefined ? .45 : 0); if (s < m) { m = s; to = o; } }
  let p = to ? to.at[0] : A.p, x = to?.x; if (!to) { let b = 9; for (let k = 0; k < 14; k++) { const q = Math.random() < .6 ? A.p : Math.random() * 4 | 0, X = (Math.random() - .5) * 10.6, s = depthAt(q, X) + .10 * Math.random() + (below(X, q) ? .15 : 0); if (s < b) { b = s; p = q; x = X; } } }
  const y = L.planks[p] + FLY; x = clamp(x, -5.2, 5.2); A.over = to; A.way = p === A.p ? [[x, y, .4]] : [[lerp(A.x, x, .25), A.y, 2.5], [lerp(A.x, x, .75), y, 2.5], [x, y, .4]]; A.p = p;
}

/* ---- хтось за вікном ---- */
const VIKNO = { n: 0, at: -99, k: 0, to: 0, hold: 0, go: 0, egg: 0, x: 1.55, found: null, i: { day: 14, g: {}, air: { yaw: 0, roll: 0, spin: 0, sp: 0, flow: 0 } } };
const waiting = () => { const V = VIKNO; if (V.found === null) { try { V.found = localStorage[KEY + '-hmarka'] === '1'; } catch { V.found = false; } V.egg = V.found ? 1 : 0; } return V.found && !opened.has(DAYS); }, SILL = [2.9, 3.2, -20.1];
function gift() { VIKNO.go = 0; start(K_, DAYS); go('foil', 'Здирай фольгу'); }
function windowKnock() { // п'ять дотиків до вікна; true, якщо відповіла хмаринка, а не дзвони
  const V = VIKNO; if (opened.has(DAYS)) return false; if (waiting()) { if (!V.go) gift(); return true; }
  V.n = K_.t - V.at > 9 ? 1 : V.n + 1; V.at = K_.t; if (V.n < 2) return false; gust = 1; play('tuk'); clearTimeout(V.say);
  if (V.n === 3) { V.to = .73; V.hold = 3.4; V.say = setTimeout(() => { if (G.want || room.want) return; play('tuk', 1); tip('Хтось постукав у відповідь'); }, 420); }
  if (V.n === 4) { V.to = 1; V.hold = 8; play('puffy', .2); tip('Ой, там хтось є'); }
  if (V.n >= 5) { V.n = 0; V.found = true; V.egg = 0; V.to = 0; V.hold = 0; V.go = 2.3; gust = 1.8; try { localStorage[KEY + '-hmarka'] = '1'; } catch {} play('whoosh'); play('happy'); tip('Вона залетіла!'); spit([SILL[0], SILL[1] + 1.4, SILL[2] + .6], 60, '**·*.', [[1.05, 1.02, .98], [.75, .88, 1.1]], 5.0, .42, 2.0); }
  return true;
}
function windowStep(dt) { const V = VIKNO; waiting(); if (V.hold > 0 && (V.hold -= dt) <= 0) { V.to = 0; if (V.to === 0 && room.want === 0 && !G.want) paintUI(); } V.k += (V.to - V.k) * (1 - Math.exp(-dt * (V.to ? 6 : 9))); if (V.k < .004) V.k = 0; if (V.found) V.egg = Math.min(1, V.egg + dt / 1.1); if (V.go && (V.go -= dt) <= 0) { V.go = 0; if (room.want === 0 && !G.want && !DAWN.on && !opened.has(DAYS)) gift(); else paintUI(); } }
/* визирає знизу, з-за підвіконня, і махає лапкою */
function drawVikno(toy, [px, , pw], sill) { const V = VIKNO; if (!V.k) return; const e = V.k, s = 1.05, t = K_.t; V.i.air.spin += .02; toy(DAYS, place([px + V.x, sill - 2.0 + 3.35 * e + .05 * Math.sin(t * 2.1), -1.9], [0, -.22, .07 * Math.sin(t * 1.3)], s), V.to > .9 ? 3.1 + (t * .9) % 1.3 : 99, false, V.i); }
