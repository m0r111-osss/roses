/* Статуя, яка розсипається на пелюстки. Мармур поділено на уламки; кожен відривається, стає пелюсткою,
   кружляє й стає на своє місце у велетенській троянді, а тоді летить назад і складає обличчя. Рух рахується з часу t, тож за LOOP секунд замикається. */
'use strict';
const LOOP = 24, CHIP = 1.10, N_LOOSE = 170, ROSES = 15, PER = 19;
const TINTS = [['Червоні', [.30, .002, .012], [.86, .022, .06], [1, .30, .34]], ['Рожеві', [.42, .02, .11], [.96, .24, .40], [1, .72, .78]], ['Білі', [.36, .24, .24], [.92, .80, .76], [1, .96, .92]], ['Сині', [.01, .02, .26], [.06, .16, .92], [.42, .62, 1]], ['Золоті', [.40, .08, .004], [1, .42, .05], [1, .80, .42]]];
const quat = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], g = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d)); const w = Math.acos(d), s = Math.sin(w), x = s < 1e-3 ? 1 - t : Math.sin((1 - t) * w) / s, y = (s < 1e-3 ? t : Math.sin(t * w) / s) * g; return a.map((v, i) => v * x + b[i] * y); };
const turnTo = (T, N, T2, N2) => { // поворот, що переводить (T, N) у (T2, N2)
  const B = cross(N, T), B2 = cross(N2, T2), m = (i, j) => T2[i] * T[j] + B2[i] * B[j] + N2[i] * N[j], tr = m(0, 0) + m(1, 1) + m(2, 2); let q;
  if (tr > 0) q = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1), 1 + tr]; else if (m(0, 0) > m(1, 1) && m(0, 0) > m(2, 2)) q = [1 + m(0, 0) - m(1, 1) - m(2, 2), m(0, 1) + m(1, 0), m(0, 2) + m(2, 0), m(2, 1) - m(1, 2)]; else if (m(1, 1) > m(2, 2)) q = [m(0, 1) + m(1, 0), 1 + m(1, 1) - m(0, 0) - m(2, 2), m(1, 2) + m(2, 1), m(0, 2) - m(2, 0)]; else q = [m(0, 2) + m(2, 0), m(1, 2) + m(2, 1), 1 + m(2, 2) - m(0, 0) - m(1, 1), m(1, 0) - m(0, 1)];
  const l = Math.hypot(...q); return q.map(x => x / l); };
let chips, mesh, nT, pr, vao, texC, texS, data, still, tint = 0, col = TINTS[0].slice(1).map(c => c.slice());

function unpack() { // бюст: точки, нормалі, затінення й трикутники
  const b = Uint8Array.from(atob(window.BUST), c => c.charCodeAt(0)).buffer, [nv, nf, nr] = new Uint32Array(b, 0, 3); let o = 12;
  const P = Float32Array.from(new Int16Array(b, o, nv * 3), x => x / 32767 * 40); o += nv * 6; const N = new Int8Array(b, o, nv * 3); o += nv * 3; const A = new Uint8Array(b, o, nv); o += nv; o += -o & 3;
  const ring = new Float32Array(b, o, nr * 6); o += nr * 24; const F = nv < 65536 ? new Uint16Array(b, o, nf * 3) : new Uint32Array(b, o, nf * 3); window.BUST = null; return { P, N, A, F, ring, nv, nf, nr };
}
function shatter({ P, N, A, F, nf, ring, nr }) { // поділити мармур на уламки й дати кожному форму майбутньої пелюстки
  const q = random(25), G = 1.3, grid = new Map(), seeds = [], key = (x, y, z) => (Math.floor(x / G) + 60) * 16384 + (Math.floor(y / G) + 60) * 128 + Math.floor(z / G) + 60;
  const mid = i => { const a = F[i * 3] * 3, b = F[i * 3 + 1] * 3, c = F[i * 3 + 2] * 3; return [0, 1, 2].map(k => (P[a + k] + P[b + k] + P[c + k]) / 3); }, face = i => norm([0, 1, 2].map(k => N[F[i * 3] * 3 + k] + N[F[i * 3 + 1] * 3 + k] + N[F[i * 3 + 2] * 3 + k]));
  const near = (c, n, r) => { let best = -1, bd = r; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const s of grid.get(key(c[0] + x * G, c[1] + y * G, c[2] + z * G)) || []) { const S = seeds[s], d = Math.hypot(S.c[0] - c[0], S.c[1] - c[1], S.c[2] - c[2]) * (1.6 - .6 * dot(S.n, n)); if (d < bd) { bd = d; best = s; } } return best; };
  const order = Uint32Array.from({ length: nf }, (_, i) => i); for (let i = nf - 1; i > 0; i--) { const j = q() * (i + 1) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }
  for (const i of order) { const c = mid(i), n = face(i); if (near(c, n, CHIP * .86) < 0) { const k = key(...c); grid.has(k) || grid.set(k, []); grid.get(k).push(seeds.length); seeds.push({ c, n, t: [], kind: 0 }); } }
  for (let i = 0; i < nf; i++) seeds[Math.max(0, near(mid(i), face(i), 9))].t.push(i);
  const pos = [], nor = [], disc = [], cell = [], tri = [];
  chips = seeds.filter(s => s.t.length); chips.forEach((s, ci) => {
    const map = new Map(), edge = new Map(); for (const t of s.t) for (let k = 0; k < 3; k++) { const a = F[t * 3 + k], b = F[t * 3 + (k + 1) % 3]; if (!map.has(a)) map.set(a, map.size); const e = a < b ? a * 65536 + b : b * 65536 + a; edge.set(e, (edge.get(e) || 0) + 1); }
    const T = norm(cross(Math.abs(s.n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], s.n)), B = cross(s.n, T), at = v => { const d = [0, 1, 2].map(k => P[v * 3 + k] - s.c[k]); return [dot(d, T), dot(d, B)]; }; s.T = T;
    const rim = new Set(); for (const [e, n] of edge) if (n === 1) { rim.add(Math.floor(e / 65536)); rim.add(e % 65536); } const R = [...rim].map(v => { const [x, y] = at(v); return [Math.atan2(y, x), Math.hypot(x, y)]; }).sort((a, b) => a[0] - b[0]);
    if (R.length < 3) for (const v of map.keys()) { const [x, y] = at(v); R.push([Math.atan2(y, x), Math.hypot(x, y)]); } R.sort((a, b) => a[0] - b[0]);
    const out = a => { let i = R.findIndex(r => r[0] > a); if (i < 0) i = 0; const p = R[(i + R.length - 1) % R.length], n = R[i], w = ((n[0] - p[0]) % TAU + TAU) % TAU || 1; return lerp(p[1], n[1], clamp((((a - p[0]) % TAU + TAU) % TAU) / w)); };
    const base = pos.length / 3; for (const v of map.keys()) { const [x, y] = at(v), a = Math.atan2(y, x), r = rim.has(v) ? 1 : Math.min(.92, Math.hypot(x, y) / (out(a) + .01)); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2], A[v] >> 1); disc.push(r * Math.cos(a), r * Math.sin(a)); cell.push(ci); }
    for (const t of s.t) tri.push(base + map.get(F[t * 3]), base + map.get(F[t * 3 + 1]), base + map.get(F[t * 3 + 2])); s.size = .95 + .55 * q();
  });
  const leaf = (put, c, n, T, kind, size) => { // пелюстка з власною сіткою: для вінка й для тих, що просто літають
    const ci = chips.length, base = pos.length / 3; chips.push({ c, n, T, kind, size }); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const w = i / 2 - 1, h = j / 5, a = Math.sin(Math.PI * Math.min(1, h * .9 + .08)) ** .6, p = put(w, h); pos.push(...p); disc.push(w * a, h * 2 - 1); cell.push(ci); nor.push(0, 0, 0, 90); }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const a = base + j * 5 + i; tri.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const g = (a, b) => { const k = (base + clamp(b, 0, 5) * 5 + clamp(a, 0, 4)) * 3; return pos.slice(k, k + 3); }, d = (a, b) => a.map((x, k) => x - b[k]), v = norm(cross(d(g(i + 1, j), g(i - 1, j)), d(g(i, j + 1), g(i, j - 1)))); nor.splice((base + j * 5 + i) * 4, 4, ...v.map(x => Math.round(x * 127)), Math.round(40 + 87 * h01(j / 5))); } };
  const h01 = h => .25 + .75 * h * h;
  for (let r = 0; r < ROSES; r++) { // вінок
    const a = ((r + .5) / ROSES * nr) % nr, i = Math.floor(a) * 6, j = (Math.floor(a) + 1) % nr * 6, f = a % 1, at = k => lerp(ring[i + k], ring[j + k], f), n = norm([at(3), at(4), at(5)]), X = norm(cross(Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], n)), Y = cross(n, X), R = 1.45 + .85 * q(), c0 = [0, 1, 2].map(k => at(k) + n[k] * .25), sp = q() * 9, tl = [q() - .5, q() - .5];
    for (let p = 0; p < PER; p++) { const k = (p + .5) / PER, g0 = p * 2.39996 + sp, open = lerp(.08, 1.28, k ** 1.2), L = lerp(.42, .92, k ** .7) * R, wd = lerp(.62, 1.05, k);
      const put = (w, h) => { const a = Math.sin(Math.PI * Math.min(1, h * .9 + .08)) ** .6, b = open * (.35 + .95 * h) + .5 * h * h * h * k, rr = (.05 + .1 * k) * R + h * L * Math.sin(b) * .9, y = h * L * Math.cos(b * .86) - .1 * k * R, g = g0 + w * wd * lerp(1.15, .74, k) * a, x = Math.cos(g) * rr, z = Math.sin(g) * rr, yy = y + x * tl[0] * .5 + z * tl[1] * .5; return [0, 1, 2].map(m => c0[m] + X[m] * x + Y[m] * z + n[m] * yy); };
      const c = put(0, .55), e = put(0, .9); leaf(put, c, norm(cross(put(.5, .5).map((x, m) => x - put(-.5, .5)[m]), e.map((x, m) => x - c[m]))), norm(put(.5, .5).map((x, m) => x - put(-.5, .5)[m])), 1 + (q() < .16 ? .5 : 0), 1.1 + .4 * q()); } }
  for (let i = 0; i < N_LOOSE; i++) leaf(() => [0, 0, 0], [0, 0, 0], [0, 0, 1], [1, 0, 0], 2, .7 + .8 * q());
  // розклад: зверху праворуч сиплеться першим, обличчя складається останнім
  const f = random(77); for (const s of chips) { const [x, y, z] = s.c, w = .5 + .5 * Math.sin(x * .42 + y * .31) * Math.sin(y * .37 - z * .4 + 2), side = clamp((x * .62 + y * .50 - z * .28 + 24) / 42), heart = Math.exp(-((x + 1.2) ** 2 + (y - .5) ** 2) / 60) * (z > 0 ? 1 : 0);
    s.go = .09 + .26 * clamp((1 - side) * .80 + .16 * w + .08 * f() + .10 * heart - .05); s.back = .73 + .21 * clamp((y + 32) / 46 * .62 + .14 * w + .10 * f() + .20 * heart); if (s.kind >= 1 && s.kind < 2) { s.go = .075 + .13 * f(); s.back = .935 + .025 * f(); }
    s.R = 3 + 13 * f() ** 1.8; s.H = (f() - .45) * 20; s.turn = 1 + (f() * 3 | 0); s.ax = norm([f() - .5, f() - .5, f() - .5]); s.s = f() * TAU; s.k = f(); s.hit = -99; s.long = 2.6 + 2 * f(); }
  flower(chips.filter(s => s.kind !== 2), f);
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), disc: new Float32Array(disc), cell: new Uint16Array(cell), tri: pos.length / 3 < 65536 ? new Uint16Array(tri) : new Uint32Array(tri) };
}
const AXIS = norm([.10, .50, .86]), HEART = [0, 2.4, -5], spinBy = (q, v) => { const c = cross(q, v), d = cross(q, c); return v.map((x, i) => x + 2 * (q[3] * c[i] + d[i])); };
function flower(list, f) { // місце кожної пелюстки у велетенській троянді: бутон і розкрита квітка
  const N = 38, A = AXIS, X = norm(cross([0, 1, 0], A)), Y = cross(A, X), C = HEART, big = Array.from({ length: N }, (_, i) => { const k = (i + .5) / N; return { k, g: i * 2.39996, L: lerp(4.6, 13.4, smooth(-.1, .95, k)), w: lerp(.80, .62, k), area: lerp(.12, 1, smooth(0, .9, k)) }; }), sum = big.reduce((a, b) => a + b.area, 0);
  let i = 0, left = big[0].area / sum * list.length; const order = list.map(s => [Math.hypot(...s.c), s]).sort((a, b) => a[0] - b[0]);
  for (const [, s] of order) { while (left < 1 && i < N - 1) left += big[++i].area / sum * list.length; left--; const B = big[i], { k, g, L, w } = B, j = B.n = (B.n || 0) + 1, h = Math.sqrt(lerp(.05, 1, (j * .7548777 + i * .37) % 1)), u = ((j * .5698403 + i * .61) % 1) * 2 - 1;
    const at = (u, h, wide) => { const a = Math.sin(Math.PI * Math.min(1, h * .86 + .10)) ** .5, open = lerp(.06, 1.30, k ** 1.15) * wide, b = open * (.42 + .58 * h) + .50 * h ** 5 * k * wide, r = .4 + 2.2 * k + h * L * Math.sin(b) * .92, y = h * L * Math.cos(b * .90) - 1.4 * k + .9 * k * u * u * h * L * .12, t = g + u * w * lerp(1.5, .80, k) * a; return [0, 1, 2].map(m => C[m] + X[m] * Math.cos(t) * r + Y[m] * Math.sin(t) * r + A[m] * (y - 3)); };
    s.rose = [.50, 1.04].map(wide => { const c = at(u, h, wide), d = (p, q) => norm(p.map((v, m) => v - q[m])), t = d(at(u + .04, h, wide), at(u - .04, h, wide)), up = d(at(u, h + .02, wide), at(u, h - .02, wide)); let n = norm(cross(t, up)); if (dot(n, A) < 0 && k > .5) n = n.map(v => -v); const T = norm(cross(up, n)), n2 = norm(n.map((v, m) => v * .93 + up[m] * -.12)); return { c: c.map((v, m) => v + n2[m] * (.03 + .05 * f())), q: turnTo(s.T, s.n, T, norm(cross(T, cross(n2, T)))) }; });
    s.ao = (.015 + .985 * h ** 3) * lerp(.7, 1, k) * (.82 + .18 * Math.cos(u * 2.4)); s.lip = smooth(.86, 1, h); s.tone = .80 + .36 * (i * .618 % 1); s.in = .385 + .10 * k + .02 * f(); s.out = .585 + .10 * (1 - k) + .02 * f(); s.land = petalAt(s, s.in); s.leap = petalAt(s, s.out); }
}
const petalAt = (s, p) => { // місце в троянді: вона розкривається й поволі обертається
  const [a, b] = s.rose, k = smooth(.43, .60, p), w = quat(...AXIS, (p - .54) * -5); return { c: spinBy(w, a.c.map((v, i) => lerp(v, b.c[i], k) - HEART[i])).map((v, i) => v + HEART[i]), q: mul(w, slerp(a.q, b.q, k)) }; };
const wrap = a => a - TAU * Math.floor(a / TAU);
function route(a, b, u, s, o, R, H) { // дуга навколо осі статуї з точки a в точку b
  const e = u - Math.sin(TAU * u) / TAU * .72, l = Math.sin(Math.PI * u) ** .8, r0 = Math.hypot(a[0], a[2] + 3), r1 = Math.hypot(b[0], b[2] + 3), g0 = Math.atan2(a[2] + 3, a[0]), g1 = Math.atan2(b[2] + 3, b[0]), g = g0 - (wrap(g0 - g1) + (wrap(g0 - g1) < 2.6 ? TAU : 0)) * e, r = lerp(r0, r1, e) + R * l, w = l * 1.2;
  o[0] = Math.cos(g) * r + w * Math.sin(u * 13 + s.s); o[1] = lerp(a[1], b[1], e) + H * l * l + w * Math.sin(u * 17 + s.s * 2); o[2] = Math.sin(g) * r - 3 + w * Math.cos(u * 11 + s.s); return e;
}
function pose(t, now) { // де зараз кожен уламок
  const p = (t / LOOP % 1 + 1) % 1, o = [0, 0, 0], n = chips.pad, spin = [0, 0, 0, 1]; let away = 0;
  chips.forEach((s, i) => {
    const v = (now - s.hit) / s.long, quiet = s.kind < 2 && (p < s.go - .035 || p > s.back + .05) && !(v > 0 && v < 1.35); if (quiet && s.quiet) return; s.quiet = quiet;
    let m = 0, q = spin, heat = 0, ao = 1, lip = 0, tone = 0; o[0] = s.c[0]; o[1] = s.c[1]; o[2] = s.c[2];
    if (s.kind === 2) { // вільні пелюстки кружляють завжди
      const k = 1 + (s.k * 2 | 0), g = s.s - TAU * k * p, r = s.k > .94 ? 36 + 8 * s.k : 16 + 24 * s.k; o[0] = Math.cos(g) * r; o[1] = 4 + s.H * 1.7 + 3 * Math.sin(TAU * 2 * p + s.s * 3); o[2] = Math.sin(g) * r - 3; m = 1; q = quat(...s.ax, TAU * p * (2 + s.turn * 2) + s.s);
    } else {
      heat = p < s.go ? smooth(s.go - .035, s.go, p) : p > s.back ? smooth(s.back + .05, s.back, p) * .8 : 1;
      if (p > s.go && p < s.back) { away++;
        if (p >= s.in && p <= s.out) { const b = petalAt(s, p); [o[0], o[1], o[2]] = b.c; q = b.q; m = 1; ao = s.ao; lip = s.lip; tone = s.tone; }
        else if (p < s.in) { const u = (p - s.go) / (s.in - s.go), e = route(s.c, s.land.c, u, s, o, s.R, s.H); q = mul(quat(...s.ax, TAU * s.turn * e), slerp(spin, s.land.q, e)); m = smooth(0, .12, u); const k = smooth(.8, 1, u); lip = s.lip * k; ao = lerp(1, s.ao, k); tone = s.tone * k; }
        else { const u = (p - s.out) / (s.back - s.out), e = route(s.leap.c, s.c, u, s, o, s.R * .8, -s.H * .8); q = mul(quat(...s.ax, TAU * s.turn * e), slerp(s.leap.q, spin, e)); m = smooth(1, .90, u); const k = smooth(.2, 0, u); lip = s.lip * k; ao = lerp(1, s.ao, k); tone = s.tone * k; }
      }
      if (v > 0 && v < 1 && m < .5) { const e = route(s.c, s.c, v, s, o, 2 + s.R * .55, s.H * .35 + 1); m = Math.max(m, smooth(0, .09, v) * smooth(1, .92, v)); q = quat(...s.ax, TAU * s.turn * e); heat = 1; } else if (v >= 1 && v < 1.35) heat = Math.max(heat, 1 - (v - 1) / .35);
    }
    data[i * 4] = o[0]; data[i * 4 + 1] = o[1]; data[i * 4 + 2] = o[2]; data[i * 4 + 3] = m; for (let k = 0; k < 4; k++) data[(n + i) * 4 + k] = q[k]; data[(n * 2 + i) * 4] = heat; data[(n * 2 + i) * 4 + 1] = ao; data[(n * 2 + i) * 4 + 2] = lip; data[(n * 2 + i) * 4 + 3] = tone;
  }); return away / chips.length;
}

const CHIPS = `uniform sampler2D C,S;uniform float t;layout(location=0) in vec3 a;layout(location=1) in vec4 n;layout(location=2) in vec2 d;layout(location=3) in uint id;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 row(sampler2D T,int r){int w=textureSize(T,0).x,i=int(id),h=textureSize(T,0).y/3;return texelFetch(T,ivec2(i%w,i/w+r*h),0);}
out vec3 shade;vec3 place(out vec3 nn,out vec4 info){vec4 o=row(C,0),q=row(C,1),c=row(S,0),N=row(S,1),X=row(S,2);vec4 E=row(C,2);float heat=E.x,m=o.w;shade=E.yzw;vec3 Y=cross(N.xyz,X.xyz);
  vec2 e=d*vec2(.80*(1.+.26*d.y),.86);e.y-=.13*(1.-smoothstep(0.,.35,abs(d.x)))*smoothstep(.5,1.,d.y);float cup=.42*d.x*d.x+.26*d.y*d.y;                    // круглий уламок -> пелюстка
  vec3 petal=(X.xyz*e.x+Y*e.y+N.xyz*cup)*c.w,pn=normalize(N.xyz-X.xyz*d.x*.95-Y*d.y*.55);
  float inR=smoothstep(.0,.6,E.w);petal=mix(petal,(X.xyz*e.x*1.2+Y*e.y*1.2+N.xyz*cup*.25)*1.45,inR);pn=normalize(mix(pn,N.xyz,inR*.8));
  vec3 r=mix((a-c.xyz)*(1.-.10*heat*step(N.w,.5)),petal*1.25,m);nn=rot(q,normalize(mix(n.xyz,pn,m)));info=vec4(m,heat,N.w,X.w);return o.xyz+rot(q,r);}
`;
const VS_CHIP = GLSL + CHIPS + `uniform mat4 cam,sun;out vec3 wp,nn,rp;out vec4 info,sp;out vec3 dd;void main(){vec4 i;vec3 k;wp=place(k,i);nn=k;info=i;rp=a;dd=vec3(d,n.w);sp=sun*vec4(wp+k*.12,1);sp.xyz=sp.xyz*.5+.5;gl_Position=cam*vec4(wp,1);}`;
const VS_DARK = GLSL + CHIPS + `uniform mat4 sun;void main(){vec4 i;vec3 k;gl_Position=sun*vec4(place(k,i),1);if(i.z>1.9)gl_Position=vec4(2,2,2,1);}`, FS_DARK = GLSL + 'void main(){}';
const LIGHT = `uniform vec3 dark,mid,pale,key,eye;uniform float open;vec3 tone(vec3 c){c=max(c,0.);c=c*(1.+c*.30)/(1.+c*.92);return pow(c,vec3(1./2.05));}`;
const FS_CHIP = GLSL + NOISE + LIGHT + `uniform highp sampler2DShadow Z;in vec3 wp,nn,rp;in vec4 info,sp;in vec3 dd;in vec3 shade;out vec4 o;
float n3(vec3 p){return (ns(p.xy+p.z*.7)+ns(p.yz+3.+p.x*.6)+ns(p.zx+7.-p.y*.5))/3.;}
void main(){vec3 V=normalize(eye-wp),n=normalize(nn);float m=info.x,heat=info.y,rim=length(dd.xy);bool in_=dot(n,V)<0.;if(in_)n=-n;bool flower=info.z>.5;
  float sh=0.;for(int i=0;i<4;i++)sh+=texture(Z,sp.xyz+vec3((vec2(i&1,i>>1)-.5)*.0022,-.0022));sh*=.25;float ao=mix(pow(clamp(dd.z,0.,1.),1.35),1.,m)*shade.x;
  float w=n3(rp*.55),v=ns(vec2(dot(rp,vec3(.10,.26,.08))+w*2.2,dot(rp,vec3(.21,-.07,.12))+w*1.4)),vein=(smoothstep(.030,.0,abs(v-.5))*.30+smoothstep(.2,.0,abs(v-.5))*.10)*smoothstep(.3,.6,w);vec3 stone=mix(vec3(.90,.87,.83),vec3(.50,.48,.52),vein)*(.93+.12*w);
  float h=mix(dd.y*.5+.5,.92,step(.01,shade.z));vec3 leaf=mix(dark,mid,smoothstep(.05,.85,h)*.85+.15*info.w);leaf=mix(leaf,pale,.25*pow(h,4.)+(info.z>1.25&&info.z<1.75?.75:0.)+step(.955,info.w)*.6);leaf=mix(leaf,mix(mid,pale,.30),shade.y*.55);leaf*=mix(.8+.4*fract(info.w*7.3),shade.z,step(.7,shade.z));
  vec3 base=flower?leaf:mix(stone,leaf,smoothstep(.05,.8,m));float red=flower?1.:smoothstep(.05,.8,m);
  float dl=dot(n,key),lam=mix(clamp(dl*.94+.06,0.,1.),clamp(dl*.8+.2,0.,1.),red);vec3 H=normalize(key+V),K=vec3(1.,.94,.87)*mix(1.12,2.5,red);
  vec3 c=base*K*lam*mix(sh,1.,.05)*mix(.55+.45*ao,mix(.25,1.,ao),red);c+=red*pow(base,vec3(1.3))*K*max(-dl,0.)*.75*mix(.4,1.,sh)*ao;                                         // пелюстки просвічують
  c+=base*mix(vec3(.030,.034,.060),vec3(.050,.055,.085),n.y*.5+.5)*1.25*ao*ao;
  c+=base*mid*1.55*pow(max(dot(n,normalize(vec3(.86,.18,-.52))),0.),1.35)*ao;c+=base*vec3(.24,.30,.55)*.85*pow(max(dot(n,normalize(vec3(-.92,-.05,-.40))),0.),1.5)*ao;   // контрове світло
  c+=(1.-red)*vec3(1.,.96,.9)*(.30*pow(max(dot(n,H),0.),42.)+.05*pow(max(dot(n,H),0.),8.))*sh;c+=red*vec3(1.,.8,.8)*.20*pow(max(dot(n,H),0.),18.)*sh;
  c+=(1.-red)*vec3(.32,.10,.07)*pow(1.-max(dot(n,V),0.),3.)*.35*ao;
  vec3 L=vec3(0,1.,-3.)-wp;float r2=dot(L,L);if(in_&&red<.5)c=stone*.02+vec3(1.,.30,.10)*(.10+26./(40.+r2)*max(dot(n,normalize(L)),0.)*1.5)*(.55+.45*w);            // зсередини тліє
  c+=(1.-m)*(flower?0.:1.)*heat*vec3(1.,.42,.10)*(pow(rim,5.)*1.5+.05)*(in_?.3:1.);
  c+=base*vec3(1.,.38,.14)*open*30./(30.+r2)*max(dot(n,normalize(L)),0.)*.8;
  c*=smoothstep(-31.,-17.,wp.y+m*20.);float f=length(eye-wp);if(m>.5)c*=mix(1.,.28,smoothstep(95.,150.,f));c=tone(c);o=vec4(max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.+.22*red),0.),1);}`;
const FS_BACK = GLSL + NOISE + LIGHT + `in vec2 uv;uniform mat3 view;uniform vec2 tn;uniform float t;out vec4 o;const float W=${(TAU / LOOP).toFixed(8)};
void main(){vec3 r=normalize(view*vec3((uv*2.-1.)*tn,-1.));float k=(-34.-eye.z)/r.z;vec3 h0=vec3(0,3.6,-3)-eye;vec2 p=(r*k-h0*((-34.-eye.z)/h0.z)).xy;const float R=17.;float d=length(p),a=atan(p.y,p.x);
  float s=fbm(p*.055+vec2(sin(W*t),cos(W*t))*.35),s2=fbm(p*.11+s*2.+vec2(cos(W*t),sin(W*t))*.3);vec3 c=vec3(.0012,.0013,.004)+mid*(.018+.060*s2*s2)*exp(-d*.052)*(k>0.?1.:0.);
  float ring=exp(-pow((d-R)/.16,2.)),g=exp(-abs(d-R)*.42),lit=.35+.65*smoothstep(-.9,.9,sin(a*1.-.9));c+=vec3(1.,.52,.26)*(ring*.95+g*.055)*lit*(.8+.2*sin(a*24.));
  c+=mid*.05*exp(-max(d-R,0.)*.16)*smoothstep(R-1.5,R+.5,d);o=vec4(tone(c),1);}`;

const look = { yaw: 0, pitch: 0 }, want = { yaw: 0, pitch: 0 }; let clock = 0, cam, shadow;
function build(K) {
  const { gl } = K, m = mesh = shatter(unpack()), W = 128, n2 = Math.ceil(chips.length / W) * W, H = n2 / W; chips.pad = n2; nT = m.tri.length;
  data = new Float32Array(n2 * 12); still = new Float32Array(n2 * 12); chips.forEach((s, i) => { still.set([...s.c, s.size], i * 4); still.set([...s.n, s.kind], (n2 + i) * 4); still.set([...s.T, s.k], (n2 * 2 + i) * 4); });
  pr = { chip: K.program(VS_CHIP, FS_CHIP), dark: K.program(VS_DARK, FS_DARK), back: K.program(VS_FULL, FS_BACK) }; texS = K.texture(W, H * 3, still, { f: gl.RGBA32F }); texC = K.texture(W, H * 3, data, { f: gl.RGBA32F });
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); [[m.pos, 3, gl.FLOAT], [m.nor, 4, gl.BYTE], [m.disc, 2, gl.FLOAT], [m.cell, 1, 0]].forEach(([d, n, ty], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); ty ? gl.vertexAttribPointer(i, n, ty, ty === gl.BYTE, 0, 0) : gl.vertexAttribIPointer(i, 1, gl.UNSIGNED_SHORT, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.tri, gl.STATIC_DRAW); m.type = m.tri.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; gl.bindVertexArray(null);
  const t = gl.createTexture(), S = K.film ? 2048 : 1024; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); shadow = { t, b, S };
}
const matrix = (X, Y, Z, eye, a, b, c, d, w) => { const tr = [X, Y, Z].map(v => -dot(v, eye)), M = []; for (let i = 0; i < 4; i++) { const g = i < 3 ? [X[i], Y[i], Z[i]] : tr; M.push(g[0] * a, g[1] * b, g[2] * c + (i === 3 ? d : 0), w ? -g[2] : +(i === 3)); } return M; };
function camera(K, t) {
  const w = TAU / LOOP * t, wide = K.aspect > 1, yaw = -.16 + look.yaw + .16 * Math.sin(w), pitch = .02 + look.pitch, at = wide ? [0, 1, -3] : [0, 2, -3], fov = .42, ty = Math.tan(fov / 2), tx = ty * K.aspect, R = wide ? 19 / ty : Math.min(17.2 / tx, 180);
  const eye = [at[0] + Math.sin(yaw) * Math.cos(pitch) * R, at[1] + Math.sin(pitch) * R, at[2] + Math.cos(yaw) * Math.cos(pitch) * R], Z = norm(eye.map((e, i) => e - at[i])), X = norm(cross([0, 1, 0], Z)), Y = cross(Z, X), zn = 12, zf = 260;
  return { eye, X, Y, Z, tn: [tx, ty], view: [...X, ...Y, ...Z], M: matrix(X, Y, Z, eye, 1 / tx, 1 / ty, (zf + zn) / (zn - zf), 2 * zn * zf / (zn - zf), true) };
}
function frame(K, t, dt) {
  const { gl } = K, k = 1 - Math.exp(-dt * 5); clock += dt; for (const i in want) look[i] += (want[i] - look[i]) * k; if (!K.held) for (const i in want) want[i] *= Math.exp(-dt * .35);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) col[i][j] += (TINTS[tint][i + 1][j] - col[i][j]) * (1 - Math.exp(-dt * 2.5));
  const away = pose(t, clock), W = 128, H = chips.pad / W * 3; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.FLOAT, data);
  cam = camera(K, t); const key = norm([-.70, .56, .46]), sX = norm(cross([0, 1, 0], key)), sY = cross(key, sX), sun = matrix(sX, sY, key, [0, -6, -3], 1 / 30, 1 / 30, -1 / 60, 0, false);
  const use = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.cam, false, cam.M); gl.uniformMatrix4fv(u.sun, false, sun); gl.uniform3fv(u.eye, cam.eye); gl.uniform1f(u.t, t); gl.uniform1f(u.open, clamp(away * 2.2)); gl.uniform3fv(u.key, key); gl.uniform3fv(u.dark, col[0]); gl.uniform3fv(u.mid, col[1]); gl.uniform3fv(u.pale, col[2]); K.bind(p, 'C', 1, texC); K.bind(p, 'S', 2, texS); return u; };
  const draw = () => { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, nT, mesh.type, 0); gl.bindVertexArray(null); };
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.b); gl.viewport(0, 0, shadow.S, shadow.S); gl.clear(gl.DEPTH_BUFFER_BIT); use(pr.dark); draw();
  K.scene(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); const u = use(pr.back); gl.uniformMatrix3fv(u.view, false, cam.view); gl.uniform2fv(u.tn, cam.tn); K.full(); gl.enable(gl.DEPTH_TEST);
  use(pr.chip); K.bind(pr.chip, 'Z', 3, shadow.t); draw();
}
function crumble(p, r = 2.7) { // уламки під пальцем зриваються
  if (!cam) return false; const { eye, X, Y, Z, tn } = cam, d = norm([0, 1, 2].map(i => X[i] * p[0] * tn[0] + Y[i] * p[1] * tn[1] - Z[i])); let best = null, bd = 1e9;
  chips.forEach((s, i) => { if (s.kind === 2 || data[i * 4 + 3] > .3 || dot(s.n, d) > .1) return; const v = s.c.map((x, k) => x - eye[k]), l = dot(v, d), off = Math.hypot(...v.map((x, k) => x - d[k] * l)); if (off < 1.6 && l < bd) { bd = l; best = s; } }); if (!best) return false;
  chips.forEach((s, i) => { if (s.kind === 2 || data[i * 4 + 3] > .02 || clock - s.hit < s.long) return; const l = Math.hypot(...s.c.map((x, k) => x - best.c[k])); if (l < r * (.7 + .5 * s.k)) s.hit = clock + l * .05; }); return true;
}
const scene = {
  code: [shatter, flower, route, pose, camera, frame, crumble], focus: [.5, .42], glow: .16, file: 'statuia.png', init: build, frame,
  down(K, p) { crumble(p, 3.4); scene.last = p; }, up() {},
  move(K, p, dx, dy) { want.yaw = clamp(want.yaw - dx * 1.5, -1.5, 1.5); want.pitch = clamp(want.pitch + dy * .7, -.35, .5); const l = scene.last; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > .07) { crumble(p); scene.last = p; } },
  key(K, k) { if (k === 'ArrowLeft') want.yaw = clamp(want.yaw - .25, -1.5, 1.5); else if (k === 'ArrowRight') want.yaw = clamp(want.yaw + .25, -1.5, 1.5); else if (k === ' ' || k === 'Enter') crumble([(Math.random() - .5) * .5, Math.random() * .6 - .2], 5); else return false; return true; },
  color(K) { tint = (tint + 1) % TINTS.length; K.say(TINTS[tint][0] + ' пелюстки'); show(); try { localStorage['statuia-color'] = tint; } catch {} }
};
const show = () => { document.getElementById('dot').style.background = `rgb(${TINTS[tint][2].map(x => Math.sqrt(x) * 255 | 0)})`; };
const asked = +(new URLSearchParams(location.search).get('kolir') ?? (() => { try { return localStorage['statuia-color'] || 0; } catch { return 0; } })()); if (TINTS[asked]) { tint = asked; col = TINTS[asked].slice(1).map(c => c.slice()); }
show(); Kod(scene);
