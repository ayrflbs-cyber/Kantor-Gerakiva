/* Dunia 3D Kantorku: WebGL2 langsung, tanpa pustaka luar.
   makeWorld(canvas, wadahLabel, {pick(id), tv(), empty()}) -> {staff, tv, board, nonton, zoom, still} atau null */
window.makeWorld = function (cv, lab, on) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const HP = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const W = 32, D = 26, BW = 24, BD = 18, CX = 15.4, CZ = 11.6, PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

  /* ---------- matriks ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o };
  const TR = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => { const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz); return new Float32Array([(a * e + b * d * f) * s, c * f * s, (-b * e + a * d * f) * s, 0, (-a * f + b * d * e) * s, c * e * s, (b * f + a * d * e) * s, 0, b * c * s, -d * s, a * c * s, 0, x, y, z, 1]) };
  const persp = (f, as, n, r) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]) };
  const orth = (s, n, r) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]);
  const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, t) => { const z = nrm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = nrm(crs([0, 1, 0], z)), y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]) };

  /* ---------- bentuk ---------- */
  const hex = c => [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2));
  const rbC = {};
  function rb(w, h, d, r, hi) { // kotak bersudut lembut, alasnya di y=0
    const k = [w, h, d, r, hi].join(); if (rbC[k]) return rbC[k];
    r = Math.min(r, w / 2, h / 2, d / 2); const H = [w / 2, h / 2, d / 2], P = [], I = [];
    const ax = H.map(q => r <= 0 ? [-q, q] : hi ? [-q, -q + r * .4, -q + r, q - r, q - r * .4, q] : [-q, -q + r, q - r, q]);
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const u = (a + 1) % 3, v = (a + 2) % 3, U = ax[u], V = ax[v], o = P.length, m = V.length;
      for (const x of U) for (const y of V) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[u] = x; p[v] = y; if (r <= 0) { n[a] = s; P.push([p[0], p[1] + h / 2, p[2], ...n]); continue } const c = p.map((q, j) => clamp(q, -H[j] + r, H[j] - r)), k = nrm(p.map((q, j) => q - c[j])); P.push([c[0] + k[0] * r, c[1] + k[1] * r + h / 2, c[2] + k[2] * r, ...k]) }
      for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < m - 1; j++) { const A = o + i * m + j, B = A + m, C = B + 1, E = A + 1; I.push(...(s > 0 ? [A, B, C, A, C, E] : [A, C, B, A, E, C])) }
    }
    return rbC[k] = { P, I }
  }
  function cy(r1, r0, h, n = 12) {
    const P = [], I = [], k = (r0 - r1) / h; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, s = Math.sin(a), c = Math.cos(a); P.push([s * r0, 0, c * r0, s, k, c], [s * r1, h, c * r1, s, k, c], [s * r1, h, c * r1, 0, 1, 0]) }
    const t = P.length; P.push([0, h, 0, 0, 1, 0]); for (let i = 0; i < n; i++) { const a = i * 3, b = a + 3; I.push(a, b, b + 1, a, b + 1, a + 1, t, a + 2, b + 2) } return { P, I }
  }
  class Mesh {
    constructor(st) { this.v = []; this.i = []; this.st = st }
    put(g, c, M, e = 0) { const [r, k, b] = hex(c), O = this.v.length / 10; for (const t of g.I) this.i.push(O + t); for (const p of g.P) { const x = p[0], y = p[1], z = p[2], n = p[3], m = p[4], l = p[5]; this.v.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], M[0] * n + M[4] * m + M[8] * l, M[1] * n + M[5] * m + M[9] * l, M[2] * n + M[6] * m + M[10] * l, r, k, b, e) } return this }
    b(w, h, d, c, x, y, z, o = {}) { return this.put(rb(w, h, d, this.st && Math.min(w, h, d) < .13 ? 0 : o.r ?? .05, o.hi && !(this.st && HP)), c, TR(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0), o.e || 0) }
    c(r1, r0, h, c, x, y, z, o = {}) { return this.put(cy(r1, r0, h, o.n), c, TR(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0), o.e || 0) }
    done() {
      let I = this.i; const v = this.v; if (this.st) { const n = []; for (let t = 0; t < I.length; t += 3) if (v[I[t] * 10 + 4] + v[I[t + 1] * 10 + 4] + v[I[t + 2] * 10 + 4] > -2.4) n.push(I[t], I[t + 1], I[t + 2]); I = n }
      const a = gl.createVertexArray(), b = gl.createBuffer(), x = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o) }); gl.bindVertexArray(null); return { a, b, x, n: I.length }
    }
  }

  /* ---------- shader ---------- */
  function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a) } return { p, u } }
  const LAMP = [[3, 2.5, 3, .8], [9.5, 2.6, 3, .9], [18, 2.6, 3.5, .5], [6, 2.7, 11, .55], [14, 2.7, 11, .55], [21, 2.4, 11, .9], [28, 2.5, 3, .9], [28, 2.2, 12.5, 1.15], [3, 1.9, 20.6, .8], [11, 1.9, 20.6, .8], [25.5, 2.3, 20.6, 1.1]];
  const P = prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;uniform mat4 VP,M,L;uniform vec3 sun,sunC,skyC,gndC,win;uniform float night;uniform vec4 lamp[11];out mediump vec4 C;out mediump vec3 A,B;out highp vec3 S;
    void main(){vec4 q=M*vec4(p,1.);vec3 w=q.xyz,m=normalize(mat3(M)*n);float e=c.a;vec3 b=c.rgb;if(e>1.5&&e<2.5){b=win;e=1.;}else if(e>2.5)e=mix(.25,1.,night);e=min(e,1.);
    vec3 l=mix(gndC,skyC,m.y*.5+.5);if(night>.01)for(int i=0;i<11;i++){vec3 d=lamp[i].xyz-w;float z=dot(d,d);l+=vec3(1.,.66,.34)*night*lamp[i].w*(.35+.65*max(dot(m,d/sqrt(z)),0.))*2.3/(1.+.55*z);}
    A=mix(b*l,b*1.05,e);B=b*sunC*max(dot(m,sun),0.)*(1.-e);C=vec4(0.,0.,0.,smoothstep(30.,66.,length(w.xz-vec2(15.4,10.6))));S=(L*vec4(w+m*.06,1.)).xyz*.5+.5;gl_Position=VP*q;}`,
    `precision highp sampler2DShadow;in mediump vec4 C;in mediump vec3 A,B;in highp vec3 S;uniform vec3 fog;uniform sampler2DShadow sh;uniform float px;out vec4 o;
    void main(){vec3 s=vec3(S.xy,S.z-.0014);mediump float k=(texture(sh,s+vec3(-px,-px*.4,0.))+texture(sh,s+vec3(px*.4,-px,0.))+texture(sh,s+vec3(px,px*.4,0.))+texture(sh,s+vec3(-px*.4,px,0.)))*.25;vec2 q=abs(s.xy-.5);if(max(q.x,q.y)>.497)k=1.;
    mediump vec3 c=mix(A+B*k,fog,C.a);c=c/(1.+c*.12)*1.08;o=vec4(pow(c,vec3(.4545)),1.);}`);
  const K = prog(`uniform mat4 VP;uniform vec4 q;out vec2 t;void main(){t=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=VP*vec4(q.x+t.x*q.w,q.y,q.z-t.y*q.w,1.);}`, `in vec2 t;out vec4 o;void main(){float a=1.-dot(t,t);o=vec4(.12,.06,.02,clamp(a*1.4,0.,1.)*.36);}`);
  const Q = prog(`layout(location=0)in vec3 p;uniform mat4 L,M;void main(){gl_Position=L*M*vec4(p,1.);}`, `void main(){}`);
  const X = prog(`uniform mat4 VP,M;uniform vec2 z;out vec2 t;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);t=vec2(q.x,1.-q.y);gl_Position=VP*M*vec4((q-.5)*z,0.,1.);}`, `in vec2 t;uniform sampler2D s;uniform float g;out vec4 o;void main(){o=vec4(texture(s,t).rgb*g,1.);}`);
  const SM = 2048, st = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, ...a));
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  const emptyVao = gl.createVertexArray();
  function screen(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = gl.createTexture(), g = c.getContext('2d'); return { t, g, w, h, up() { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE) } } }

  /* ---------- denah ---------- */
  const solid = new Uint8Array(W * D), soft = new Uint8Array(W * D), I = (x, z) => z * W + x;
  const wall = (x0, z0, x1 = x0, z1 = z0) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) solid[I(x, z)] = 1 };
  const S = new Mesh(1), G = new Mesh(1), WD = '#c98f55', WD2 = '#a86f3d', CR = '#fff4dc', DK = '#5b3a22';
  const shade = (c, k) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(c.slice(i, i + 2), 16) * k), 0, 255).toString(16).padStart(2, '0')).join('');
  // tanah dan lantai
  { const P = [], I = [], rs = [0, 14, 20, 25, 30, 36, 43, 52, 62, 72], n = 36; for (const r of rs) for (let i = 0; i <= n; i++) P.push([Math.sin(i / n * 2 * PI) * r, 0, Math.cos(i / n * 2 * PI) * r, 0, 1, 0]); for (let k = 0; k < rs.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1) } G.put({ P, I }, '#69a946', TR(CX, -.55, CZ)) }
  S.b(BW + 1.6, .5, BD + 1.6, '#b9aa95', 11.5, -.56, 8.5, { r: .12 }).b(9, .5, 8.6, '#b9aa95', 27.8, -.56, 3, { r: .12 }).b(17, .5, 6, '#b9aa95', 7.2, -.56, 20.2, { r: .12 }).b(8.6, .46, 10.4, '#8a5a34', 28, -.54, 12.6, { r: .08 });
  // sel di luar bangunan tidak bisa dilewati
  wall(24, 0, 24, 22); wall(24, 7, 31, 7); wall(0, 18, 31, 18); wall(15, 19, 31, 22); [3, 7, 11].forEach(x => wall(x, 18, x, 22)); [[24, 4], [24, 11], [28, 7], [1, 18], [5, 18], [9, 18], [13, 18]].forEach(([x, z]) => solid[I(x, z)] = 0); wall(0, 23, 31, 25); for (let z = 19; z < 23; z++) for (let x = 21; x < 31; x++) solid[I(x, z)] = 0;
  for (let z = 0; z < BD; z++) for (let x = 0; x < BW; x++) {
    let c; if (x < 6 && z < 6) c = (x + z) % 2 ? '#d9f1f2' : '#a9dbe0'; else if (x > 6 && x < 14 && z < 6) c = (x + z) % 2 ? '#fff1d2' : '#f3c98b'; else c = shade('#dda566', .94 + ((x * 7 + z * 13) % 5) * .025);
    if (c[1] === 'd' && c !== '#d9f1f2' || (x >= 14 || z >= 6)) { S.b(1, .06, .49, c, x, -.06, z - .25, { r: 0 }); S.b(1, .06, .49, shade(c, .965), x, -.06, z + .25, { r: 0 }) } else S.b(1, .06, 1, c, x, -.06, z, { r: 0 })
  }
  const L = -PI / 2, R = PI / 2;
  const POST = (x, z, h, c = WD2) => S.b(.14, h, .14, c, x, -.05, z, { r: 0 });
  const winB = (x, w) => { S.b(w + .3, 1.7, .12, CR, x, 1.3, -.5).b(w, 1.4, .06, '#ffffff', x, 1.45, -.43, { e: 2, r: 0 }).b(.08, 1.4, .1, CR, x, 1.45, -.42, { r: 0 }).b(w, .07, .1, CR, x, 2.1, -.42, { r: 0 }).b(w + .5, .1, .34, WD2, x, 1.24, -.4) };
  // dinding luar: belakang dan kiri tinggi, depan dan kanan rendah
  const WH = 3.3;
  S.b(33.2, WH, .3, '#f7e3b8', 15.7, 0, -.68, { r: .04 }).b(33, 1, .08, '#6fa7d8', 15.7, 0, -.5, { r: .02 }).b(33, .1, .14, CR, 15.7, 1, -.48, { r: .03 }).b(33.4, .2, .46, DK, 15.7, WH, -.68);
  S.b(.3, WH, BD + .4, '#f2d9a6', -.68, 0, 8.5, { r: .04 }).b(.08, 1, BD, '#5f97c8', -.5, 0, 8.5, { r: .02 }).b(.14, .1, BD, CR, -.48, 1, 8.5, { r: .03 }).b(.46, .2, BD + .8, DK, -.68, WH, 8.5);
  const lowZ = (z0, z1, x, h = .42) => S.b(.3, h, z1 - z0, CR, x, 0, (z0 + z1) / 2).b(.38, .08, z1 - z0, WD2, x, h, (z0 + z1) / 2), lowX = (x0, x1, z, h = .42, c = CR) => S.b(x1 - x0, h, .3, c, (x0 + x1) / 2, 0, z).b(x1 - x0, .08, .38, WD2, (x0 + x1) / 2, h, z);
  lowX(15.1, 17.6, 17.65); lowX(20.4, 23.8, 17.65); lowZ(-.6, 3.4, 24); lowZ(4.6, 10.4, 24); lowZ(11.6, 17.8, 24);
  // ruang TV
  for (let z = 0; z < 7; z++) for (let x = 24; x < 32; x++) S.b(1, .06, .49, shade('#c98d5a', .94 + ((x * 5 + z * 11) % 5) * .025), x, -.06, z - .25, { r: 0 }).b(1, .06, .49, shade('#c98d5a', .92 + ((x * 3 + z * 7) % 5) * .025), x, -.06, z + .25, { r: 0 });
  lowZ(-.6, 7, 32.1); lowX(24, 27.4, 7, .8); lowX(28.6, 32.2, 7, .8);
  S.b(5.4, .025, 3.6, '#6a55d8', 28, 0, 2.6, { r: .01 }).b(4.9, .03, 3.1, '#8b78ea', 28, 0, 2.6, { r: .01 });
  wall(26, 0, 30, 0); S.b(4.6, .5, .6, WD, 28, 0, -.1).b(1.4, .3, .04, WD2, 26.7, .1, .22).b(1.4, .3, .04, WD2, 29.3, .1, .22).b(3.5, 2.05, .12, '#151a28', 28, .95, -.42).b(.5, .16, .36, '#38404f', 28, .5, -.05).b(.4, .7, .36, '#38404f', 26, .5, -.12).b(.4, .7, .36, '#38404f', 30, .5, -.12).c(.13, .13, .03, '#8d99a5', 26, .7, .07, { rx: PI / 2 }).c(.13, .13, .03, '#8d99a5', 30, .7, .07, { rx: PI / 2 });
  [27, 28, 29].forEach(x => { soft[I(x, 4)] = 1; S.b(.96, .3, .8, '#ff9a6b', x, .16, 3.95, { r: .1 }) }); wall(26, 5, 30, 5); wall(26, 4); wall(30, 4); S.b(3.6, .9, .4, '#e9724c', 28, .08, 4.5, { r: .14 }).b(.36, .64, 1.1, '#e9724c', 26.36, .06, 4.05, { r: .12 }).b(.36, .64, 1.1, '#e9724c', 29.64, .06, 4.05, { r: .12 }).b(.46, .38, .16, '#ffe08a', 27, .5, 4.22, { rx: .2, r: .08 }).b(.46, .38, .16, '#8b78ea', 29, .5, 4.22, { rx: .2, r: .08 });
  wall(28, 2); S.b(1.3, .1, .7, WD, 28, .36, 2.1).b(.1, .36, .5, DK, 27.5, 0, 2.1).b(.1, .36, .5, DK, 28.5, 0, 2.1).c(.2, .14, .22, '#ff5a3c', 27.8, .46, 2.1).c(.19, .19, .07, '#fff1c4', 27.8, .66, 2.1).c(.07, .06, .15, '#2f9fd0', 28.3, .46, 2);
  [[26, 2, '#3fb27f'], [30, 2, '#ffc02e']].forEach(([x, z, c]) => { soft[I(x, z)] = 1; S.b(.95, .42, .95, c, x, 0, z, { r: .2, hi: 1 }).b(.85, .4, .4, shade(c, .92), x + (x < 28 ? -.24 : .24), .28, z + .24, { r: .18, hi: 1, ry: x < 28 ? -.78 : .78 }) });
  winB(31, 1);
  // teras kayu
  for (let z = 8; z < 18; z++) for (let i = 0; i < 3; i++) S.b(8, .06, .3, shade('#b57d4a', .92 + ((z * 3 + i * 5) % 7) * .025), 28.1, -.08, z - .33 + i * .33, { r: 0 });
  const POLE = [[32, 8], [32, 12.7], [32, 17.5], [28.2, 17.5], [24.4, 17.5]]; POLE.forEach(([x, z]) => S.b(.16, 2.7, .16, DK, x, -.05, z).b(.24, .1, .24, CR, x, 2.65, z));
  S.b(.1, .08, 9.4, WD2, 32, .72, 12.75).b(.06, .06, 9.4, WD2, 32, .38, 12.75).b(7.6, .08, .1, WD2, 28.2, .72, 17.5).b(7.6, .06, .06, WD2, 28.2, .38, 17.5);
  for (let i = 0; i < POLE.length - 1; i++) { const [a, b] = POLE[i], [c, d] = POLE[i + 1], n = 7; for (let k = 1; k < n; k++) { const t = k / n; S.b(.12, .15, .12, ['#ffe08a', '#ffb27a', '#fff0b8'][k % 3], mix(a, c, t), 2.52 - Math.sin(t * PI) * .42, mix(b, d, t), { e: 3, r: 0 }) } }
  wall(28, 13); S.c(.62, .7, .26, '#8d8d94', 28, 0, 13, { n: 10 }).c(.5, .5, .04, '#2a211b', 28, .25, 13, { n: 10 }).b(.7, .13, .13, '#6b4226', 28, .28, 13, { ry: .5, r: .03 }).b(.7, .13, .13, '#7a4d2c', 28, .34, 13, { ry: 2, r: .03 });
  [[26, 13, R], [30, 13, L], [28, 11, 0], [28, 15, PI]].forEach(([x, z, y], i) => { soft[I(x, z)] = 1; const c = ['#2f9fd0', '#e86fa3', '#3fb27f', '#ffc02e'][i], q = [Math.sin(y), Math.cos(y)]; S.b(.74, .1, .7, c, x, .36, z, { ry: y }).b(.74, .7, .1, shade(c, .9), x - q[0] * .36, .42, z - q[1] * .36, { ry: y, rx: 0 }).b(.6, .36, .5, WD2, x, 0, z, { ry: y }) });
  wall(30, 9, 31, 9); [30, 31].forEach(x => { solid[I(x, 9)] = 0; soft[I(x, 9)] = 1 }); wall(29, 9); S.b(2.1, .1, .7, WD, 30.5, .4, 9).b(2.1, .6, .1, WD2, 30.5, .5, 8.66).b(.1, .75, .7, DK, 29.5, 0, 9).b(.1, .75, .7, DK, 31.5, 0, 9);
  wall(25, 16); S.c(.42, .34, .3, '#38404f', 25, .6, 16, { n: 14 }).c(.44, .44, .05, '#8d99a5', 25, .88, 16, { n: 14 }).b(.07, .62, .07, '#22293a', 24.8, 0, 15.85).b(.07, .62, .07, '#22293a', 25.2, 0, 15.85).b(.07, .62, .07, '#22293a', 25, 0, 16.25).b(.26, .08, .1, '#c9502e', 24.9, .93, 15.95).b(.26, .08, .1, '#c9502e', 25.1, .93, 16.1);
  // kamar tidur: 4 kamar, tiap kamar satu ranjang tingkat untuk 2 orang
  const BC = [['#9fc8ea', '#2f7fc0'], ['#f3bccb', '#d85a86'], ['#b9e0b4', '#3f9d58'], ['#ffdf9a', '#e2952a']], BH = 1.05, BUNK = [];
  lowZ(17.8, 22.8, -.68, BH); lowX(-.8, 15.2, 22.7, .5); lowZ(17.8, 22.8, 15.1, BH); [3, 7, 11].forEach(x => lowZ(18.1, 22.6, x, BH)); [[-.7, .45], [1.55, 4.45], [5.55, 8.45], [9.55, 12.45], [13.55, 15.2]].forEach(([a, b]) => lowX(a, b, 18, BH));
  [0, 4, 8, 12].forEach((x, k) => {
    const [a, b] = BC[k]; S.b(3.7, .06, 4.6, shade(a, .9), x + 1, -.06, 20.4, { r: 0 }).b(1.3, .03, 1.6, b, x + 1.35, 0, 21, { r: .01 }).b(.9, .035, 1.2, CR, x + 1.35, 0, 21, { r: .01 });
    wall(x, 20, x, 21); const zc = 20.75; [[-.46, -1.1], [.46, -1.1], [-.46, 1.1], [.46, 1.1]].forEach(([u, v]) => S.b(.12, 2.05, .12, WD2, x + u, 0, zc + v));
    [.28, 1.32].forEach((y, q) => S.b(1, .12, 2.3, WD, x, y, zc).b(.88, .14, 2.12, '#ffffff', x, y + .1, zc, { r: .06 }).b(.66, .13, .4, a, x, y + .22, zc - .82, { r: .06 }).b(.08, q ? .3 : .16, 2.2, WD2, x - .46, y + .1, zc)); S.b(.07, .22, 1.3, WD2, x + .46, 1.5, zc - .3).b(1, .5, .08, WD2, x, 1.4, zc - 1.1).b(1, .34, .08, WD2, x, .3, zc - 1.1);
    [.3, .62, .94, 1.26].forEach(y => S.b(.05, .05, .42, WD2, x + .52, y, zc + .84)); S.b(.06, 1.5, .06, WD2, x + .52, 0, zc + .62).b(.06, 1.5, .06, WD2, x + .52, 0, zc + 1.06);
    wall(x + 2, 22); S.b(.6, .5, .5, WD, x + 2.1, 0, 22.1).c(.03, .1, .26, '#38404f', x + 2.1, .5, 22.1).b(.3, .2, .3, '#ffe08a', x + 2.1, .74, 22.1, { e: 3 });
    wall(x + 2, 19); S.b(.55, .95, .9, shade(b, .95), x + 2.3, 0, 19, { r: .06 }).b(.04, .8, .02, CR, x + 2.02, .08, 19).b(.05, .12, .05, CR, x + 2.0, .48, 18.88).b(.05, .12, .05, CR, x + 2.0, .48, 19.12); BUNK.push([x, .52], [x, 1.56])
  });
  const winL = (z, w) => { S.b(.12, 1.7, w + .3, CR, -.5, 1.3, z).b(.06, 1.4, w, '#ffffff', -.43, 1.45, z, { e: 2, r: 0 }).b(.1, 1.4, .08, CR, -.42, 1.45, z, { r: 0 }).b(.1, .07, w, CR, -.42, 2.1, z, { r: 0 }).b(.34, .1, w + .5, WD2, -.4, 1.24, z) };
  winB(9.3, 3); winB(14, 1.5); winL(12.6, 2); winL(15.6, 2); winB(3, 1.2);
  // kamar mandi
  wall(6, 0, 6, 6); wall(0, 6, 6, 6); solid[I(4, 6)] = 0;
  S.b(.24, 2, 6.4, '#8fd0d6', 6, 0, 2.95).b(.34, .12, 6.5, CR, 6, 2, 2.95).b(4, 2, .24, '#8fd0d6', 1.5, 0, 6).b(4.1, .12, .34, CR, 1.5, 2, 6).b(1.55, 2, .24, '#8fd0d6', 5.33, 0, 6).b(1.6, .12, .34, CR, 5.33, 2, 6).b(1.2, .16, .3, WD2, 4, 2, 6);
  [2, 4].forEach(x => { wall(x, 0, x, 1); S.b(.1, 1.5, 2, '#4fa3b8', x, .15, .55) });
  [1, 3].forEach(x => { S.b(.6, .75, .28, '#ffffff', x, .3, -.32, { r: .08 }).b(.5, .4, .62, '#ffffff', x, 0, .12, { r: .14 }).b(.56, .08, .66, '#e8eef2', x, .4, .12, { r: .04 }).b(.16, .06, .1, '#ffc83d', x, 1.05, -.32); soft[I(x, 0)] = 1 });
  wall(0, 3, 0, 4); S.b(.7, .8, 2.1, WD, -.1, 0, 3.5).b(.8, .1, 2.2, '#ffffff', -.08, .8, 3.5);[3, 4].forEach(z => S.b(.42, .05, .5, '#9fd4e6', -.02, .88, z).b(.08, .3, .08, '#b9c4cc', -.34, .88, z).b(.24, .06, .08, '#b9c4cc', -.24, 1.14, z)); S.b(.06, 1, 2, '#cfeef7', -.48, 1.35, 3.5, { e: .5 });
  S.b(1.6, .05, 1.1, '#ff8a6b', 3.5, 0, 4.2, { r: .02 });
  // dapur kecil
  wall(7, 0, 11, 0); wall(12, 0);
  S.b(5, .85, .8, '#e9724c', 9, 0, -.05).b(5.1, .1, .92, CR, 9, .85, -.03);[7, 8, 9, 10, 11].forEach(x => S.b(.84, .62, .05, '#f58a63', x, .12, .36).b(.24, .05, .06, CR, x, .62, .4));
  S.b(.7, .75, .55, '#38404f', 8, .95, -.1, { r: .08 }).b(.5, .1, .3, '#5b6579', 8, 1.5, .08).b(.16, .16, .16, '#ffffff', 8, 1.02, .12, { r: .03 }).b(.08, .08, .04, '#ff5a3c', 8.22, 1.4, .19, { e: 1, r: .01 });
  S.b(.8, .06, .5, '#b9c4cc', 10, .94, -.02).b(.07, .35, .07, '#8d99a5', 10, .95, -.3).b(.07, .06, .24, '#8d99a5', 10, 1.27, -.2).c(.12, .1, .2, '#ffc83d', 7, .95, -.1).c(.1, .08, .16, '#2f9fd0', 7.32, .95, .05).b(.5, .34, .4, '#f3f3f0', 11, .95, -.1);
  S.b(.9, 2, .8, '#f4f7f5', 12, 0, -.08, { r: .1 }).b(.84, .02, .05, '#aeb8bd', 12, 1.25, .32).b(.06, .4, .07, '#8d99a5', 11.7, .7, .36).b(.06, .3, .07, '#8d99a5', 11.7, 1.4, .36).b(.14, .14, .03, '#ff5a3c', 12.15, 1.55, .33, { r: .01 }).b(.14, .14, .03, '#ffc83d', 12.3, 1.4, .33, { r: .01 });
  wall(9, 4); S.c(.75, .75, .09, WD, 9, .72, 4, { n: 18 }).c(.09, .12, .72, DK, 9, 0, 4).c(.22, .16, .1, '#ffffff', 9.1, .81, 4.1).b(.14, .12, .14, '#ff5a3c', 9.05, .9, 4.12, { r: .05 }).b(.13, .12, .13, '#ffc83d', 9.18, .9, 4.05, { r: .05 });
  [8, 10].forEach(x => { soft[I(x, 4)] = 1; S.c(.32, .32, .1, '#2f9fd0', x, .4, 4).c(.06, .1, .4, DK, x, 0, 4) });
  // ruang rapat
  S.b(6, .02, 4.4, '#4f7fd0', 17.5, 0, 3, { r: .01 }).b(5.5, .025, 3.9, '#6c9be6', 17.5, 0, 3, { r: .01 });
  wall(16, 3, 19, 3); S.b(4, .12, 1.15, WD, 17.5, .7, 3, { r: .06 });[16, 19].forEach(x => S.b(.16, .7, .8, DK, x, 0, 3)); S.b(.4, .03, .3, '#ffffff', 17, .82, 3.1, { ry: .3, r: .01 }).b(.4, .03, .3, '#ffffff', 18.4, .82, 2.9, { ry: -.2, r: .01 }).c(.08, .07, .16, '#ff5a3c', 17.8, .82, 3.2);
  [[16, 2, 0], [18, 2, 0], [17, 4, 1], [19, 4, 1]].forEach(([x, z, b]) => { soft[I(x, z)] = 1; S.b(.6, .1, .56, '#ffc83d', x, .4, z, { r: .05 }).b(.6, .6, .1, '#f0ae1c', x, .5, z + (b ? .3 : -.3)).c(.05, .2, .4, '#38404f', x, 0, z) });
  S.b(4.6, 2.05, .12, '#22293a', 17.5, 1.15, -.46);
  // rak buku dan jendela
  wall(22, 0, 23, 0); S.b(2, 2.3, .6, WD2, 22.5, 0, -.15);[.12, .82, 1.52].forEach((y, r) => { S.b(1.8, .62, .1, '#7a4a28', 22.5, y, .12, { r: 0 }); const C = ['#ff5a3c', '#ffc83d', '#2fa36b', '#2f9fd0', '#e86fa3', '#6a55d8', '#fff4dc']; for (let i = 0; i < 9; i++) S.b(.15, .4 + (i * 7 + r * 3) % 4 * .05, .24, C[(i * 3 + r * 2) % 7], 21.75 + i * .185, y, .16, { r: .01 }) });
  // meja kerja
  const DESK = []; for (const z of [9, 12, 15]) for (const x of [4, 8, 12, 16]) DESK.push([x, z]);
  DESK.forEach(([x, z], i) => { wall(x - 1, z, x + 1, z); soft[I(x, z - 1)] = 1;
    S.b(2.3, .1, 1, WD, x, .7, z, { r: .05 }).b(.12, .7, .8, WD2, x - 1, 0, z).b(.6, .62, .8, WD2, x + .8, .06, z).b(.5, .22, .04, WD, x + .8, .38, z + .4).b(2, .36, .06, WD2, x, .32, z + .38);
    S.b(.62, .1, .58, ['#ff7a5c', '#3fb27f', '#4f8fe0', '#c072d8'][i % 4], x, .4, z - 1, { r: .05 }).b(.62, .62, .1, ['#e55f42', '#2f9568', '#3a74c4', '#a557bf'][i % 4], x, .52, z - 1.34, { r: .05 }).c(.05, .24, .4, '#38404f', x, 0, z - 1);
    const k = i % 4; if (k === 0) S.c(.12, .09, .16, '#e9724c', x - .85, .8, z).b(.2, .26, .2, '#3fa35a', x - .85, .94, z, { r: .08 }); if (k === 1) S.b(.3, .06, .4, '#6a55d8', x - .8, .8, z, { ry: .2 }).b(.28, .06, .36, '#ffc83d', x - .8, .86, z); if (k === 2) S.c(.1, .08, .18, '#2f9fd0', x - .8, .8, z + .1); if (k === 3) S.b(.36, .04, .44, '#ffffff', x - .8, .8, z, { r: .01 }).b(.34, .04, .42, '#e8eef2', x - .78, .84, z, { ry: .2, r: .01 });
    S.c(.03, .1, .42, '#38404f', x + .85, .8, z - .1).b(.26, .12, .26, '#ffe08a', x + .85, 1.2, z - .1, { e: 3, r: .05 }) });
  // papan tulis, printer
  S.b(.1, 1.9, 3.4, WD2, -.46, 1.1, 9);
  wall(0, 13); S.b(.8, .6, .8, '#7a8aa5', 0, 0, 13).b(.76, .4, .7, '#f3f3f0', 0, .6, 13, { r: .08 }).b(.3, .03, .5, '#ffffff', .36, .78, 13, { r: .01, rz: -.2 });
  // ruang santai
  S.c(2.6, 2.6, .02, '#e86f5a', 21, 0, 11, { n: 28 }).c(2.2, 2.2, .03, '#ffd9a0', 21, 0, 11, { n: 28 }).c(1.6, 1.6, .035, '#f0936f', 21, 0, 11, { n: 28 });
  [20, 21, 22].forEach(x => { soft[I(x, 9)] = 1; S.b(.96, .3, .8, '#5fbf9a', x, .16, 9.05, { r: .1 }) }); wall(20, 8, 22, 8); S.b(3.6, .95, .4, '#3f9d79', 21, .08, 8.5, { r: .14 }).b(.36, .66, 1.1, '#3f9d79', 19.36, .06, 8.95, { r: .12 }).b(.36, .66, 1.1, '#3f9d79', 22.64, .06, 8.95, { r: .12 }).b(.5, .4, .16, '#ffc83d', 20, .5, 8.8, { rz: .2, r: .08 }).b(.5, .4, .16, '#ff7a5c', 22, .5, 8.8, { rz: -.2, r: .08 }); wall(19, 9); wall(23, 9);
  wall(21, 11); S.b(1.3, .1, .8, WD, 21, .4, 11).b(.1, .4, .6, DK, 20.5, 0, 11).b(.1, .4, .6, DK, 21.5, 0, 11).b(.3, .05, .22, '#2f9fd0', 20.8, .5, 11).c(.1, .08, .14, '#ffffff', 21.3, .5, 11);
  wall(23, 13); S.b(.8, 1.1, .9, '#6a55d8', 23.05, 0, 13, { r: .08 }).b(.5, .8, .9, '#5542bd', 23.2, 1, 13, { r: .08 }).b(.06, .5, .66, '#5dffa4', 22.94, 1.15, 13, { e: 1, r: .02 }).b(.3, .06, .8, '#38404f', 22.62, 1, 13).c(.03, .03, .16, '#ffffff', 22.6, 1.05, 12.85).b(.1, .08, .1, '#ff5a3c', 22.6, 1.2, 12.85, { r: .04 }).b(.56, .22, .92, '#ffc83d', 23.18, 1.8, 13, { e: 3 });
  // tanaman
  const PL = [[0, 7], [0, 16], [23, 16], [13, 0], [21, 0], [18, 8]]; PL.forEach(([x, z], i) => { wall(x, z); S.c(.32, .24, .45, ['#e9724c', '#2f9fd0', '#ffc83d'][i % 3], x, 0, z).c(.27, .27, .03, '#5b3a22', x, .44, z); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + i; S.b(.2, .85, .08, k % 2 ? '#3fa35a' : '#58bd6b', x + Math.sin(a) * .14, .42, z + Math.cos(a) * .14, { ry: a, rx: .42, r: .04 }) } });
  // lampu gantung
  LAMP.forEach(([x, y, z], i) => { if (i === 1 || i === 2) S.c(.02, .02, 1, DK, x, y + .2, z, { n: 5 }).c(.1, .36, .26, ['', '#ff7a5c', '#4f8fe0', '#3fb27f', '#ffc83d', '#e86fa3'][i], x, y, z).c(.16, .2, .05, '#fff0b8', x, y - .04, z, { e: 3 }) });
  // pintu masuk dan halaman
  S.b(1.7, .04, .7, '#7a4a28', 19.0, 0, 17, { r: .02 });[17.75, 20.25].forEach(x => S.b(.3, 1.1, .4, WD2, x, 0, 17.65).b(.38, .1, .48, CR, x, 1.1, 17.65));
  for (let i = 0; i < 8; i++) S.b(1.7 - (i % 2) * .2, .08, .9, i % 2 ? '#d8c6a4' : '#cbb48c', 19 + (i % 3) * .08, -.56, 18.9 + i * 1.15, { r: .1, ry: (i % 3 - 1) * .06 });
  // papan nama: di atas atap dan di dekat pintu masuk
  [5.2, 11.5, 17.8].forEach(x => S.b(.18, .7, .18, DK, x, WH, -.75)); S.b(14.6, 1.75, .2, DK, 11.5, WH + .3, -.75, { r: .06 }).b(14.3, 1.5, .1, '#ffc83d', 11.5, WH + .42, -.62, { r: .02 });
  [8.2, 13].forEach(x => S.b(.24, 2.3, .24, WD2, x, -.58, 24.8).b(.34, .12, .34, CR, x, 1.72, 24.8)); S.b(4.5, 1.65, .16, DK, 10.6, .1, 24.8, { r: .05 });
  [15, 17.3].forEach(x => S.b(.18, 2.7, .18, DK, x, -.58, 24.8).b(.26, .1, .26, '#ffc83d', x, 2.12, 24.8)); S.b(2.5, 2.05, .14, WD2, 16.15, .02, 24.8, { r: .04 }).b(2.9, .14, .5, '#c9361c', 16.15, 2.14, 24.85, { rx: .25 });
  // ruangan yang sedang direnovasi
  S.b(11.2, .5, 5.8, '#a9a59d', 26, -.56, 20.8, { r: .08 }); for (let z = 19; z < 23; z++) for (let x = 21; x < 32; x++) S.b(.98, .04, .98, (x < 24 && z < 22) ? shade('#dda566', .95 + (x * 7 + z) % 3 * .03) : shade('#c4c0b6', .93 + (x * 5 + z * 3) % 4 * .03), x, -.05, z, { r: 0 });
  S.b(.1, 2.1, 1.9, '#f4efe2', 20.45, 0, 21.9, { r: 0 }).b(.11, 1.25, 1.1, '#5fbf9a', 20.46, .85, 21.55, { r: 0 }).b(.11, .5, .5, '#5fbf9a', 20.46, .35, 21.25, { r: 0 }).b(.08, 2.1, 1.1, '#e3dccb', 20.45, 0, 20.35, { r: 0 }); [18.3, 19.1, 19.85, 20.9, 22.9].forEach(z => POST(20.5, z, 2.2, '#d9a766')); S.b(.16, .14, 4.8, '#d9a766', 20.5, 2.12, 20.6, { r: 0 });
  for (let x = 25.6; x < 31.5; x += .82) POST(x, 18.25, 1.75, '#d9a766'); S.b(5.9, .12, .16, '#d9a766', 28.4, 1.68, 18.25, { r: 0 }).b(5.9, .1, .16, '#d9a766', 28.4, .85, 18.25, { r: 0 }).b(1.5, .8, .06, '#e8dcc0', 30.6, 0, 18.36, { r: 0 });
  for (let q = 0; q < 4; q++) for (let k = 0; k < 19 - q * 4; k++) S.b(.5, .15, .26, shade(['#c4593a', '#b54d31', '#d06a48'][(k * 5 + q) % 3], 1), 31.3 - k * .54 - (q % 2) * .27, q * .165, 23.35, { r: 0 });
  for (let q = 0; q < 5; q++) for (let k = 0; k < 9 - q; k++) S.b(.26, .15, .5, shade(['#c4593a', '#b54d31', '#d06a48'][(k * 3 + q) % 3], 1), 31.5, q * .165, 23.1 - k * .54 - (q % 2) * .27, { r: 0 });
  wall(22, 19); for (let q = 0; q < 5; q++) for (let k = 0; k < 4; k++) S.b(.4, .15, .2, shade(['#c4593a', '#d06a48', '#b54d31'][(k + q) % 3], 1), 21.8 + (k % 2) * .43, q * .155, 18.85 + (k >> 1) * .24, { r: 0 });
  wall(24, 21, 25, 21); [23.9, 25.1].forEach(x => S.b(.08, .72, .08, '#ffb02e', x, 0, 20.75, { rx: .2, r: 0 }).b(.08, .72, .08, '#ffb02e', x, 0, 21.2, { rx: -.2, r: 0 }).b(.12, .1, .6, '#ffb02e', x, .66, 21, { r: 0 })); S.b(2.3, .07, .36, '#e2b877', 24.5, .76, 21, { r: 0 }).b(.7, .06, .3, '#e2b877', 25.2, 0, 21.9, { ry: .4, r: 0 }).b(1.4, .06, .26, '#d9a766', 23.7, 0, 22.4, { ry: -.2, r: 0 });
  wall(30, 19, 30, 22); S.c(.55, .8, .55, '#dfc58c', 30.3, 0, 22, { n: 9 }).c(.1, .42, .3, '#d3b678', 30.3, .5, 22, { n: 8 }).b(.5, .5, .5, '#38404f', 30.3, .1, 20.2).c(.16, .16, .12, '#22293a', 30.55, 0, 19.8, { rx: PI / 2 }).b(.55, .2, .4, '#eee7d6', 30.4, 0, 19.1).b(.55, .2, .4, '#e2dac6', 30.35, .2, 19.12, { ry: .15 });
  [[26, 20], [27, 20]].forEach(([x, z], i) => { soft[I(x, z)] = 1; S.b(.62, .42, .56, i ? '#c78a4d' : '#d9a766', x, 0, z, { r: 0 }).b(.66, .06, .1, DK, x, .18, z + .27, { r: 0 }) });
  S.b(.07, 1.9, .07, '#ffb02e', 23.6, 0, 18.5).b(.07, 1.9, .07, '#ffb02e', 24.1, 0, 18.5); [.3, .7, 1.1, 1.5].forEach(y => S.b(.5, .05, .07, '#ffb02e', 23.85, y, 18.5, { r: 0 }));
  S.b(.06, 2.1, .06, '#38404f', 25, 0, 18.7).b(.5, .3, .12, '#ffb02e', 25, 2.05, 18.72).b(.42, .22, .06, '#fff6d0', 25, 2.09, 18.82, { e: 3, r: 0 }); S.c(.17, .14, .28, '#5fbf9a', 21.2, 0, 22.75, { n: 9 }).c(.17, .14, .28, '#f4f4f4', 21.65, 0, 22.8, { n: 9 }).c(.15, .15, .02, '#5fbf9a', 21.2, .275, 22.75, { n: 9 });
  const pita = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / .42), y = Math.atan2(x1 - x0, z1 - z0) - PI / 2; for (let k = 0; k < n; k++) { const t = (k + .5) / n, sag = Math.sin((t * l / 2.2 % 1) * PI) * .05; S.b(l / n, .15, .025, k % 2 ? '#22293a' : '#ffd21f', mix(x0, x1, t), .56 - sag, mix(z0, z1, t), { ry: y, r: 0 }) } for (let k = 0; k <= Math.round(l / 2.2); k++) { const t = k / Math.round(l / 2.2), x = mix(x0, x1, t), z = mix(z0, z1, t); S.b(.08, 1.3, .08, '#ff7a1a', x, -.58, z, { r: 0 }).b(.1, .12, .1, '#ffffff', x, .42, z, { r: 0 }) } }; pita(20, 18.2, 20, 24.3); pita(20, 24.3, 32.4, 24.3); pita(32.4, 24.3, 32.4, 18.2);
  [[20.6, 25.1], [23, 25.2], [32.9, 25], [33.1, 21.5], [33, 18.6]].forEach(([x, z]) => S.b(.5, .07, .5, '#d9551a', x, -.57, z, { r: 0 }).c(.05, .19, .62, '#ff6a1f', x, -.5, z, { n: 9 }).c(.1, .14, .16, '#ffffff', x, -.28, z, { n: 9 }));
  [26.6, 29.4].forEach(x => S.b(.12, 1.9, .12, '#ff7a1a', x, -.58, 24.95)); S.b(3.1, 1.25, .1, '#22293a', 28, .1, 24.95, { r: .03 });
  const tree = (x, z, s, k) => { S.c(.2 * s, .28 * s, 1.5 * s, '#8a5a34', x, -.6, z, { n: 7 }); const g = [['#4f9f45', '#63b552', '#7cc963'], ['#e889a6', '#f2a3ba', '#f9c0cf'], ['#3f8a55', '#52a367', '#6fbd7e']][k]; S.b(2.2 * s, 1.1 * s, 2.2 * s, g[0], x, .6 * s, z, { r: .4 * s, hi: 1 }).b(1.75 * s, 1 * s, 1.75 * s, g[1], x + .1, 1.35 * s, z - .05, { r: .38 * s, hi: 1, ry: .4 }).b(1.1 * s, .8 * s, 1.1 * s, g[2], x, 2.1 * s, z, { r: .32 * s, hi: 1, ry: .9 }) };
  [[-4, -1, 1.2, 0], [-3.4, 4, 1, 1], [-5, 9, 1.3, 2], [-3.6, 14, 1.1, 0], [-7, 3.5, 1.5, 2], [-8, 13, 1.5, 1], [-1, -4, 1.3, 2], [4, -5, 1.4, 0], [9, -4.4, 1.2, 1], [14, -5.4, 1.5, 0], [19, -4.4, 1.2, 2], [25, -5.4, 1.4, 1], [31, -5, 1.3, 0], [37, 4, 1.1, 2], [38, 11, 1.2, 0], [-6.5, 19, 1.2, 0], [1, -9, 1.7, 0], [12, -10, 1.8, 2], [22, -10, 1.7, 0], [-11, 8, 1.8, 0], [37.5, -3, 1.6, 2], [-5, 24.5, 1, 1], [38, 20, 1.1, 1]].forEach(t => tree(...t));
  const FC = ['#ff7a5c', '#ffe27a', '#ffffff', '#f2a3ba', '#a48cf0']; for (let i = 0; i < 110; i++) { const a = i * 2.399, r = 16.5 + (i * 37 % 100) / 100 * 14, x = CX + Math.cos(a) * r * 1.12, z = CZ + Math.sin(a) * r; if (x > -2 && x < 34.5 && z > -2 && z < 26 || Math.abs(x - 19) < 1.4 && z > 17) continue; if (i % 3) S.b(.05, .28, .05, '#4f9f45', x, -.58, z, { r: 0 }).b(.2, .14, .2, FC[i % 5], x, -.34, z, { r: .06 }); else S.b(.7, .5, .6, '#5aa84a', x, -.62, z, { r: .2, ry: a }) }
  for (let i = 0; i < 18; i++) if (i !== 9 && i !== 10) S.b(.16, .8, .16, CR, i * 2 - .5, -.58, 27.6).b(2, .1, .06, CR, i * 2 + .5, -.1, 27.6).b(2, .1, .06, CR, i * 2 + .5, -.34, 27.6);
  const stat = S.done(), ground = G.done();

  /* ---------- karakter dan benda bergerak ---------- */
  const SK = ['#d59a6a', '#eab88a', '#b57a4a', '#f3cfa8'], SH = ['#f25c3d', '#ffc02e', '#1fa187', '#e86fa3', '#6a55d8', '#ff8f3a', '#2f8fd0', '#8abf3f'], HA = ['#3a2417', '#1d1712', '#6b3d1e', '#15131a'], PA = ['#3a4a78', '#5b4a3a', '#2f3a4a', '#7a5a8a'];
  function body(l, tk) {
    const s = SK[l % 4], c = tk || SH[l % 8], h = HA[(l * 3 + 1) % 4], p = PA[l % 4], girl = !tk && l % 2 === 1, H = { hi: 1 };
    const leg = () => new Mesh().b(.23, .34, .25, p, 0, -.34, 0, { r: .06 }).b(.25, .14, .34, '#4a2f20', 0, -.44, .04, { r: .06 }).done();
    const arm = () => new Mesh().b(.17, .3, .2, c, 0, -.26, 0, { r: .07 }).b(.15, .18, .17, s, 0, -.42, 0, { r: .07 }).done();
    const t = new Mesh().b(.56, .52, .36, c, 0, -.02, 0, { r: .12, ...H }).b(.5, .08, .37, shade(c, .8), 0, 0, 0, { r: .03 }).b(.2, .1, .06, '#ffffff', 0, .4, .16, { r: .02 });
    if (!tk && l % 3 === 0) t.b(.1, .28, .04, shade(c, .6), 0, .12, .18, { r: .02 }); if (!tk && l % 3 === 1) t.b(.6, .1, .4, '#fff4dc', 0, .16, 0, { r: .03 });
    const d = new Mesh().b(.72, .62, .64, s, 0, 0, 0, { r: .19, ...H }).b(.08, .07, .06, shade(s, .88), 0, .2, .32, { r: .02 }).b(.12, .07, .03, '#f08a78', -.22, .17, .31, { r: .02 }).b(.12, .07, .03, '#f08a78', .22, .17, .31, { r: .02 }).b(.14, .04, .03, '#8a3a2c', 0, .11, .315, { r: .01 });
    d.b(.78, .24, .7, h, 0, .46, -.02, { r: .13, ...H }).b(.78, .42, .24, h, 0, .22, -.26, { r: .1, ...H });
    if (girl) d.b(.16, .6, .5, h, -.34, -.08, -.08, { r: .08, ...H }).b(.16, .6, .5, h, .34, -.08, -.08, { r: .08, ...H }).b(.7, .5, .2, h, 0, -.16, -.3, { r: .1, ...H }).b(.4, .14, .1, h, -.12, .46, .31, { r: .05, rz: .15 }); else d.b(.1, .22, .4, h, -.35, .3, -.04, { r: .04 }).b(.1, .22, .4, h, .35, .3, -.04, { r: .04 }).b(.3, .14, .1, h, .14, .5, .31, { r: .05, rz: -.2 }).b(.26, .14, .1, h, -.16, .52, .31, { r: .05, rz: .2 });
    if (tk) { t.b(.6, .5, .4, '#ff7a1a', 0, 0, 0, { r: .1 }).b(.61, .07, .41, '#f4ff6a', 0, .12, 0, { r: .02 }).b(.09, .5, .41, '#f4ff6a', -.17, 0, 0, { r: .02 }).b(.09, .5, .41, '#f4ff6a', .17, 0, 0, { r: .02 }); d.b(.84, .3, .8, '#ffd21f', 0, .5, -.01, { r: .15, hi: 1 }).b(.9, .05, .98, '#f0bf12', 0, .48, .06, { r: .02 }).b(.14, .1, .7, '#fff2a8', 0, .76, 0, { r: .04 }) }
    if (!tk && l === 2) d.b(.82, .22, .76, '#f25c3d', 0, .52, -.01, { r: .1, ...H }).b(.62, .06, .32, '#c9452b', 0, .5, .46, { r: .03 }); if (!tk && l % 8 === 3) d.b(.2, .14, .12, '#ffc02e', -.3, .56, .22, { r: .05 }); if (!tk && l % 8 === 4) d.b(.22, .2, .03, '#26304a', -.16, .22, .325, { r: .02 }).b(.22, .2, .03, '#26304a', .16, .22, .325, { r: .02 }).b(.12, .03, .03, '#26304a', 0, .32, .33, { r: 0 }).b(.17, .15, .03, '#eaf6ff', -.16, .245, .333, { r: .01 }).b(.17, .15, .03, '#eaf6ff', .16, .245, .333, { r: .01 });
    const e = new Mesh().b(.075, .13, .03, '#23180f', -.16, -.065, .33, { r: .02 }).b(.075, .13, .03, '#23180f', .16, -.065, .33, { r: .02 }).b(.03, .035, .02, '#ffffff', -.145, .015, .343, { r: 0 }).b(.03, .035, .02, '#ffffff', .175, .015, .343, { r: 0 }).done();
    return { ll: leg(), rl: leg(), la: arm(), ra: arm(), t: t.done(), h: d.done(), e }
  }
  const PR = {
    laptop: new Mesh().b(.66, .04, .44, '#dfe5ee', 0, 0, 0, { r: .02 }).b(.66, .44, .04, '#c4cddb', 0, .03, .22, { rx: .22, r: .02 }).b(.58, .36, .01, '#bfe6ff', 0, .06, .198, { rx: .22, r: 0, e: .9 }).b(.1, .1, .02, '#ffffff', 0, .2, .285, { rx: .22, r: .02, e: 1 }).done(),
    cup: new Mesh().c(.08, .06, .14, '#ffffff', 0, -.52, .1).c(.065, .065, .02, '#6b3d1e', 0, -.4, .1).done(), can: new Mesh().b(.2, .2, .28, '#2f9fd0', 0, -.62, .1).b(.05, .05, .26, '#2f9fd0', 0, -.5, .34, { rx: -.5 }).done(),
    paper: new Mesh().b(.3, .03, .4, '#ffffff', 0, -.5, .16, { r: .01 }).b(.32, .02, .44, WD2, 0, -.53, .16, { r: .01 }).done(), hp: new Mesh().b(.2, .04, .36, '#22293a', 0, -.52, .12, { r: .02 }).b(.17, .015, .31, '#bfe9ff', 0, -.48, .12, { r: 0, e: 1 }).done(), api: new Mesh().c(.02, .26, .6, '#ff8a2a', 0, 0, 0, { n: 7, e: 1 }).c(.02, .16, .42, '#ffd84a', .05, .02, .08, { n: 6, e: 1 }).done(), ...Object.fromEntries(BC.map((c, i) => ['sel' + i, new Mesh().b(.86, .3, 1.15, c[1], 0, 0, 0, { r: .12, hi: 1 }).b(.88, .08, .24, CR, 0, .24, -.48, { r: .04 }).done()])), palu: new Mesh().b(.05, .05, .46, WD2, 0, -.52, .2, { r: 0 }).b(.24, .12, .12, '#5b6579', 0, -.56, .42, { r: .02 }).done(), gergaji: new Mesh().b(.07, .16, .16, '#d9361f', 0, -.6, .1, { r: .02 }).b(.02, .13, .62, '#dfe5ee', 0, -.62, .46, { r: 0 }).done(), bor: new Mesh().b(.12, .16, .34, '#ffb02e', 0, -.56, .2, { r: .03 }).b(.09, .2, .1, '#22293a', 0, -.7, .12, { r: .02 }).b(.03, .03, .26, '#8d99a5', 0, -.48, .48, { r: 0 }).done(), kuas: new Mesh().b(.04, .04, .4, WD2, 0, -.5, .16, { r: 0 }).b(.3, .1, .1, '#5fbf9a', 0, -.53, .38, { r: .03 }).done(), bata: new Mesh().b(.44, .15, .22, '#c4593a', .14, -.5, .18, { r: 0 }).b(.42, .15, .22, '#d06a48', .15, -.345, .18, { r: 0 }).done(), sekop: new Mesh().b(.05, .05, 1, WD2, 0, -.48, .3, { r: 0 }).b(.26, .04, .3, '#8d99a5', 0, -.49, .84, { r: 0 }).done(), molen: new Mesh().c(.2, .5, .5, '#ff7a1a', 0, 0, 0, { n: 9 }).c(.5, .34, .4, '#ff8f3a', 0, -.4, 0, { n: 9 }).b(.08, .6, .1, '#22293a', .4, -.2, 0, { r: 0 }).done(), book: new Mesh().b(.4, .05, .3, '#ff5a3c', 0, -.5, .14).b(.36, .04, .27, '#ffffff', 0, -.45, .14, { r: .01 }).done(),
    bang: new Mesh().b(.16, .38, .16, '#ff4a2e', 0, .24, 0, { r: .05, e: .7 }).b(.16, .15, .16, '#ff4a2e', 0, 0, 0, { r: .05, e: .7 }).done(),
    plus: new Mesh().b(.6, .18, .18, '#ffffff', 0, -.09, 0, { r: .05, e: .8 }).b(.18, .6, .18, '#ffffff', 0, -.3, 0, { r: .05, e: .8 }).done(),
    door: new Mesh().b(1.05, 1.9, .1, '#ffb74a', 0, 0, 0).b(.5, .5, .04, '#fff4dc', 0, 1.15, .06).b(.12, .26, .02, '#2f8fd0', -.1, 1.22, .085, { r: .02 }).b(.12, .26, .02, '#e86fa3', .1, 1.22, .085, { r: .02 }).done(),
    stall: new Mesh().b(1.7, 1.2, .07, '#ffb74a', .85, .25, 0).b(.08, .08, .08, '#ffffff', 1.5, .85, .05).done(),
    vac: new Mesh().c(.3, .32, .14, '#38404f', 0, .02, 0, { n: 16 }).c(.12, .12, .03, '#5dffa4', 0, .16, 0, { e: 1 }).done(),
    catB: new Mesh().b(.3, .28, .56, '#f0a04a', 0, 0, 0, { r: .11, hi: 1 }).b(.31, .08, .1, '#d8812a', 0, .2, .05, { r: .03 }).b(.31, .08, .1, '#d8812a', 0, .2, -.14, { r: .03 }).b(.2, .1, .3, '#fff4dc', 0, -.02, .1, { r: .04 }).done(),
    catH: new Mesh().b(.36, .3, .3, '#f0a04a', 0, 0, 0, { r: .1, hi: 1 }).b(.1, .13, .06, '#d8812a', -.11, .25, 0, { r: .02 }).b(.1, .13, .06, '#d8812a', .11, .25, 0, { r: .02 }).b(.05, .07, .02, '#23180f', -.08, .13, .15, { r: .01 }).b(.05, .07, .02, '#23180f', .08, .13, .15, { r: .01 }).b(.14, .08, .04, '#fff4dc', 0, .04, .145, { r: .02 }).done(),
    catL: new Mesh().b(.09, .2, .09, '#d8812a', 0, -.18, 0, { r: .03 }).done(), catT: new Mesh().b(.08, .42, .08, '#d8812a', 0, 0, 0, { r: .03 }).done()
  };
  const tukang = [], semua = () => [...chars, ...tukang];
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /* ---------- jalan ---------- */
  function route(a, b) {
    const s = I(Math.round(a[0]), Math.round(a[1])), g = I(b[0], b[1]); if (s === g) return [b]; const from = new Int32Array(W * D).fill(-1), q = [s]; from[s] = s;
    const free = i => i === g || i === s || !solid[i] && !soft[i];
    for (let k = 0; k < q.length; k++) { const c = q[k], x = c % W, z = c / W | 0; if (c === g) break; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X2 = x + u, Z = z + v; if (X2 < 0 || Z < 0 || X2 >= W || Z >= D) continue; const n = I(X2, Z); if (from[n] >= 0 || !free(n)) continue; if (u && v && !(free(I(X2, z)) && free(I(x, Z)) && I(X2, z) !== g && I(x, Z) !== g)) continue; from[n] = c; q.push(n) } }
    if (from[g] < 0) return null; const o = []; for (let c = g; c !== s; c = from[c]) o.unshift([c % W, c / W | 0]); return o
  }
  const ST = [
    { k: 'wc', at: [1, 0], y: 0, pose: 'sit', dz: .2, t: [9, 16], say: ['ke kamar mandi', 'kebelet!'], next: 'wash', stall: 0 }, { k: 'wc', at: [3, 0], pose: 'sit', dz: .2, t: [9, 16], say: ['ke kamar mandi'], next: 'wash', stall: 1 },
    { k: 'wash', at: [1, 3], yaw: L, pose: 'use', dx: -.25, t: [3, 5], say: ['cuci tangan'], only: 1 }, { k: 'wash', at: [1, 4], yaw: L, pose: 'use', dx: -.25, t: [3, 5], say: ['cuci tangan'], only: 1 },
    { k: 'kopi', at: [8, 1], yaw: PI, pose: 'use', dz: -.2, t: [6, 9], say: ['bikin kopi dulu', 'butuh kopi'], give: 'cup', w: 3 }, { k: 'gelas', at: [10, 1], yaw: PI, pose: 'use', dz: -.2, t: [5, 8], say: ['cuci gelas'] }, { k: 'kulkas', at: [12, 1], yaw: PI, pose: 'use', dz: -.2, t: [4, 7], say: ['cari camilan', 'kulkasnya isi apa ya'], next: 'makan', w: 2 },
    { k: 'makan', at: [8, 4], yaw: R, pose: 'eat', dx: .05, t: [10, 16], say: ['ngemil sebentar'] }, { k: 'makan', at: [10, 4], yaw: L, pose: 'eat', dx: -.05, t: [10, 16], say: ['makan dulu'] },
    { k: 'sofa', at: [20, 9], pose: 'relax', dz: .1, t: [12, 22], say: ['rebahan sebentar', 'istirahat dulu'] }, { k: 'sofa', at: [22, 9], pose: 'read', dz: .1, t: [12, 22], say: ['baca buku'], hold: 'book' }, { k: 'sofa', at: [21, 9], pose: 'relax', dz: .1, t: [10, 18], say: ['santai dulu'] },
    { k: 'game', at: [22, 13], yaw: R, pose: 'use', t: [10, 18], say: ['main satu ronde', 'pecahkan rekor'], w: 2 }, { k: 'papan', at: [1, 8], yaw: L, pose: 'write', dx: -.3, t: [9, 15], say: ['corat-coret ide'] }, { k: 'papan', at: [1, 10], yaw: L, pose: 'write', dx: -.3, t: [9, 15], say: ['nulis rencana'] },
    { k: 'print', at: [1, 13], yaw: L, pose: 'use', t: [5, 8], say: ['ambil cetakan'], give: 'paper' }, { k: 'siram', at: [1, 16], yaw: L, pose: 'water', t: [5, 8], say: ['siram tanaman'], hold: 'can' }, { k: 'siram', at: [22, 16], yaw: R, pose: 'water', t: [5, 8], say: ['siram tanaman'], hold: 'can' }, { k: 'siram', at: [13, 1], yaw: PI, pose: 'water', t: [5, 8], say: ['siram tanaman'], hold: 'can' },
    { k: 'jendela', at: [14, 1], yaw: PI, pose: 'stand', dz: -.2, t: [6, 11], say: ['lihat pemandangan', 'cari angin'] }, { k: 'buku', at: [22, 1], yaw: PI, pose: 'use', dz: -.1, t: [5, 9], say: ['cari buku'] }, { k: 'tv', at: [15, 2], yaw: 2.6, pose: 'stand', t: [6, 10], say: ['cek jadwal di layar'] },
    { k: 'keliling', at: [7, 7], pose: 'stand', t: [1, 2], say: ['jalan-jalan sebentar'], w: 2 }, { k: 'keliling', at: [18, 11], pose: 'stand', t: [1, 2], say: ['mondar-mandir'], w: 2 }, { k: 'keliling', at: [15, 6], pose: 'stand', t: [1, 2], say: ['cari inspirasi'] }, { k: 'keliling', at: [10, 16], pose: 'stand', t: [1, 2], say: ['peregangan dulu'] }, { k: 'pintu', at: [19, 16], pose: 'stand', t: [5, 9], say: ['hirup udara segar'] }
  ];
  const TERAS = [[26, 13, R], [30, 13, L], [28, 11, 0], [28, 15, PI], [30, 9, 0], [31, 9, 0]].map(([x, z, yaw], i) => ({ k: 'teras', at: [x, z], yaw, pose: i % 2 ? 'relax' : 'eat', hold: i % 2 ? null : 'cup', t: [35, 80], say: ['nyantai di teras', 'ngadem dulu', 'lihat bintang'] }));
  const NONTON = [[27, 4, PI], [28, 4, PI], [29, 4, PI], [26, 2, 2.36], [30, 2, -2.36]].map(([x, z, yaw], i) => ({ k: 'nonton', at: [x, z], yaw, dz: i < 3 ? -.12 : 0, pose: 'relax', t: [40, 90], say: ['nonton TV dulu', 'filmnya mulai!', 'geser dong'] }));
  const KASUR = BUNK.map(([x, y], i) => ({ k: 'kasur', at: [x + 1, i % 2 ? 20 : 21], dx: -1, dz: i % 2 ? .95 : -.05, up: y - .25, yaw: 0, pose: 'lie', t: [90, 200], say: ['ke kamar', 'ngantuk, tidur dulu'], room: i >> 1 }));
  const jamKini = () => { const n = new Date(); return api.hour ?? n.getHours() + n.getMinutes() / 60 }, malam = () => { const h = jamKini(); return h >= 19 || h < 5 }, larut = () => { const h = jamKini(); return h < 5 ? .78 : h >= 22 ? .55 : .16 }, SANTAI = new Set(['teras', 'nonton', 'kasur']);
  function tempatMalam(c) { // sebar: sebagian tidur, sisanya dibagi rata antara TV dan teras
    const bed = KASUR[c.desk], n = k => chars.filter(o => o !== c && o.go?.k === k).length + (k === 'kasur' ? 0 : [...TERAS, ...NONTON].filter(s => s.k === k && s.by && s.by !== c && !chars.includes(s.by)).length), tidur = KASUR.filter(s => s.by && s.by !== c).length;
    if (bed && !bed.by && c.state !== 'butuh' && tidur < Math.ceil(jumlah * .6) && Math.random() < larut()) return bed;
    const a = n('nonton'), b = n('teras'), O = a === b ? (Math.random() < .5 ? [NONTON, TERAS] : [TERAS, NONTON]) : a < b ? [NONTON, TERAS] : [TERAS, NONTON];
    for (const l of O) { const f = l.filter(s => !s.by); if (f.length) return pickOf(f) } return bed && !bed.by ? bed : null
  }
  const MEET = [[16, 2, 0], [18, 2, 0], [17, 4, PI], [19, 4, PI]].map(([x, z, y]) => ({ k: 'rapat', at: [x, z], yaw: y, pose: 'meet', t: [22, 30], say: ['rapat yuk', 'ikut rapat'] }));
  let jumlah = 0, wasM = null, chars = [], T = 0, still = matchMedia('(prefers-reduced-motion:reduce)').matches, meetAt = 38, tvOn = false;
  const cat = { x: 20, z: 12, yaw: 0, path: [], until: 6, sp: .9, nap: true }, vac = { x: 10, z: 13, yaw: 0, path: [], until: 0, sp: .6 };
  const seat = c => ({ k: 'meja', at: [DESK[c.desk][0], DESK[c.desk][1] - 1], yaw: 0, dz: .16, pose: 'type', t: [8, 20] });
  function go(c, s) { if (c.go) c.go.by = null; const r = route([c.x, c.z], s.at); if (!r) { c.go = null; c.until = T + 3; return } s.by = c; c.go = s; c.path = r; c.sit = false; if (s.say) say(c, pickOf(s.say), 4.5); if (s.k !== 'meja' && c.hold && !['cup', 'paper', 'bata'].includes(c.hold)) c.hold = null }
  const say = (c, t, d) => { c.say = t; c.sayT = T + d };
  function think(c) {
    const at = c.go;
    if (at && at.k !== 'meja') { if (at.give) c.hold = at.give; if (at.next && c.state !== 'kerja') { const n = ST.filter(s => s.k === at.next && !s.by); if (n.length) return go(c, pickOf(n)) } if (at.hold) c.hold = null }
    if (malam()) {
      if (at && SANTAI.has(at.k)) { if (c.state === 'kerja') { c.until = T + 4; return } if (Math.random() < .3) { const o = ST.filter(s => !s.by && ['wc', 'kulkas', 'kopi'].includes(s.k)); if (o.length) { c.last = at.k; return go(c, pickOf(o)) } } c.last = at.k }
      const s = tempatMalam(c); if (s) { c.hold = null; return go(c, s) } c.until = T + 6; return
    }
    const work = c.state === 'kerja', call = c.state === 'butuh', home = at && at.k === 'meja';
    if (!home || work) { if (!home && !work && Math.random() < (c.state === 'rehat' ? .4 : .18)) { const o = ST.filter(s => !s.by && !s.only && s.k !== at?.k); if (o.length && !call) return go(c, pickOf(o)) } if (home) { c.until = T + 4; return } return go(c, seat(c)) }
    if (call && Math.random() < .5) { c.until = T + rnd(8, 14); return }
    if (Math.random() < .22) { const f = chars.filter(o => o !== c && o.sit && o.go?.k === 'meja' && o.state !== 'kerja' && !o.guest); if (f.length) { const o = pickOf(f), s = { k: 'ngobrol', at: [o.go.at[0] + 1, o.go.at[1]], yaw: L, pose: 'talk', t: [8, 14], say: ['ngobrol sama ' + o.name], mate: o }; o.guest = c; o.until = Math.max(o.until, T + 16); return go(c, s) } }
    const o = []; ST.forEach(s => { if (!s.by && !s.only && s.k !== c.last) for (let i = 0; i < (s.w || 1); i++) o.push(s) }); const s = call ? pickOf(ST.filter(s => s.k === 'keliling' && !s.by)) : pickOf(o); if (!s) { c.until = T + 5; return } c.last = s.k; c.hold = null; go(c, s)
  }
  const PROYEK = [
    { k: 'palu', at: [27, 19], yaw: PI, pose: 'palu', hold: 'palu', dz: -.15, t: [8, 15], say: ['paku lagi, paku lagi', 'rangkanya hampir jadi'] }, { k: 'palu', at: [29, 19], yaw: PI, pose: 'palu', hold: 'palu', dz: -.15, t: [8, 15], say: ['awas jari!'] },
    { k: 'gergaji', at: [24, 20], pose: 'gergaji', hold: 'gergaji', dz: .2, t: [8, 14], say: ['potong papan dulu', 'ukur dua kali, potong sekali'] }, { k: 'ambil', at: [23, 19], yaw: L, pose: 'susun', t: [2, 3], say: ['angkut bata'], give: 'bata', next: 'susun', w: 2 },
    { k: 'susun', at: [26, 22], pose: 'susun', dz: .25, t: [9, 15], say: ['pasang bata'], only: 1 }, { k: 'susun', at: [28, 22], pose: 'susun', dz: .25, t: [9, 15], say: ['lurus nggak nih?'], only: 1 },
    { k: 'sekop', at: [29, 22], yaw: R, pose: 'sekop', hold: 'sekop', t: [8, 13], say: ['aduk semen'] }, { k: 'bor', at: [21, 20], yaw: L, pose: 'bor', hold: 'bor', dx: -.1, t: [5, 9], say: ['bor sebentar, berisik ya'] },
    { k: 'cat', at: [21, 22], yaw: L, pose: 'cat', hold: 'kuas', dx: -.1, t: [10, 18], say: ['ngecat tembok', 'hijaunya cakep'], m: 1 }, { k: 'rehat', at: [26, 20], pose: 'eat', hold: 'cup', t: [12, 22], say: ['ngopi dulu, bos', 'istirahat'], m: 1 }, { k: 'rehat', at: [27, 20], pose: 'eat', hold: 'cup', t: [12, 22], say: ['pegal juga ya'], m: 1 }];
  function kerjaProyek(c) {
    const a = c.go, ml = malam(); if (a?.give) { c.hold = a.give; const n = PROYEK.filter(s => s.k === a.next && !s.by); if (n.length) return go(c, pickOf(n)) } c.hold = null;
    const istirahat = tukang.filter(o => o !== c && o.go?.k === 'rehat').length, o = []; PROYEK.forEach(s => { if (!s.by && !s.only && (ml ? s.m : s.k !== c.last && !(s.k === 'rehat' && istirahat))) for (let i = 0; i < (s.w || 1); i++) o.push(s) }); const s = pickOf(o); if (!s) { c.until = T + 5; return } c.last = s.k; go(c, s); if (ml && Math.random() < .5) say(c, s.k === 'cat' ? 'lembur dikit, pelan-pelan' : 'malam gini enaknya ngopi', 4.5)
  }
  function stepProyek(dt) { for (const c of tukang) { if (c.path.length) { c.sit = false; walk(c, dt); if (!c.path.length && c.go) { c.sit = true; c.until = T + rnd(...c.go.t) * (malam() ? 3 : 1); if (c.go.hold) c.hold = c.go.hold } } else { if (c.go) turn(c, c.go.yaw || 0, dt * 7); if (T > c.until) kerjaProyek(c) } } }
  function walk(o, dt) { const p = o.path[0]; if (!p) return false; const dx = p[0] - o.x, dz = p[1] - o.z, d = Math.hypot(dx, dz), m = o.sp * dt; if (d <= m) { o.x = p[0]; o.z = p[1]; o.path.shift() } else { o.x += dx / d * m; o.z += dz / d * m; turn(o, Math.atan2(dx, dz), dt * 9) } return true }
  const turn = (o, y, k) => { let d = (y - o.yaw) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; o.yaw += d * Math.min(1, k) };
  function step(dt) {
    const ml = malam(); if (ml !== wasM) { wasM = ml; chars.forEach(c => c.until = Math.min(c.until, T + rnd(1, 14))) }
    if (T > meetAt && !ml) { meetAt = T + rnd(110, 180); const f = chars.filter(c => c.state !== 'kerja' && c.state !== 'butuh' && c.go?.k === 'meja' && c.sit).slice(0, 4); if (f.length > 1) f.forEach((c, i) => { c.hold = i ? null : 'paper'; go(c, MEET[i]) }) }
    for (const c of chars) {
      if (c.path.length) { c.sit = false; walk(c, dt); if (!c.path.length && c.go) { c.sit = true; c.until = T + rnd(...(c.go.t || [5, 9])); if (c.go.hold) c.hold = c.go.hold; if (c.go.k === 'meja' && c.hold && c.hold !== 'cup') c.hold = null } }
      else { if (c.go) turn(c, c.go.yaw || 0, dt * 7); if (T > c.until || c.state === 'kerja' && (ml ? !SANTAI.has(c.go?.k) : c.go?.k !== 'meja')) { if (c.go?.mate) c.go.mate.guest = null; think(c) } }
      if (!ml && c.state === 'kerja' && c.path.length && c.go?.k !== 'meja') { if (c.go?.mate) c.go.mate.guest = null; go(c, seat(c)) }
    }
    stepProyek(dt);
    if (!walk(cat, dt) && T > cat.until) { if (cat.nap || Math.random() < .4) { const p = pickOf([[20, 12], [6, 10], [2, 15], [17, 7], [10, 7], [14, 13], [12, 3], [19, 16], [27, 16], [26, 6], [5, 21]]); cat.path = route([cat.x, cat.z], p) || []; cat.nap = false; cat.until = T + cat.path.length + 9 } else { cat.nap = true; cat.until = T + rnd(12, 25) } }
    if (!walk(vac, dt)) { let x, z; do { x = Math.random() * 24 | 0; z = 6 + Math.random() * 11 | 0 } while (solid[I(x, z)] || soft[I(x, z)]); vac.path = route([vac.x, vac.z], [x, z]) || [] }
  }
  const POSE = { stand: () => [0, 0, Math.sin(T * 1.6) * .05, -Math.sin(T * 1.6) * .05, 0, 0, 0], sit: () => [-1.5, -1.5, -.75, -.75, .1, .06, 0], type: (c, f) => [-1.5, -1.5, -1.05 + Math.sin(T * f + c.ph) * .13, -1.05 - Math.sin(T * f + c.ph) * .13, .12 + Math.sin(T * .8 + c.ph) * .04, .08, 0], nap: c => [-1.5, -1.5, -1.25, -1.25, .62 + Math.sin(T * 1.4) * .04, .06, 0], use: c => [0, 0, -1.15 + Math.sin(T * 4 + c.ph) * .22, -1.15 - Math.sin(T * 4 + c.ph) * .22, .1, 0, 0], write: c => [0, 0, 0, -2 + Math.sin(T * 5) * .25, -.05, 0, Math.sin(T * 1.3) * .18], water: () => [0, 0, 0, -1.1 + Math.sin(T * 2) * .1, .2, 0, 0], eat: c => [-1.5, -1.5, -.8, -1.2 - Math.max(0, Math.sin(T * 1.8 + c.ph)) * .9, .08, .06, 0], relax: c => [-1.45, -1.45, -.3, -.3, -.12 + Math.sin(T * .7) * .05, .02, 0], read: () => [-1.5, -1.5, -1.1, -1.1, .3, .02, 0], talk: c => [0, 0, -.5 - Math.max(0, Math.sin(T * 3.2 + c.ph)) * .7, -.3 - Math.max(0, Math.sin(T * 2.3)) * .5, Math.sin(T * 2.5) * .08, 0, 0], meet: c => { const s = Math.sin(T * .9 + c.ph * 2) > .3; return [-1.5, -1.5, s ? -1 - Math.abs(Math.sin(T * 3)) * .6 : -.9, -.9, s ? Math.sin(T * 5) * .06 : .08, .06, 0] }, wave: () => [-1.5, -1.5, -.8, -2.85, -.08, .06, 0], hp: c => [-1.5, -1.5, -1.2 + Math.max(0, Math.sin(T * 11 + c.ph)) * .1, -1.25 + Math.max(0, Math.sin(T * 13 + c.ph)) * .08, .34, .04, 0], palu: c => [0, 0, -.9, -1.75 + Math.sin(T * 6 + c.ph) * .65, .1, 0, 0], gergaji: c => { const a = Math.sin(T * 7 + c.ph) * .32; return [0, 0, -.95, -.95 + a, .28, 0, a * .12] }, bor: () => { const a = Math.sin(T * 70) * .02; return [0, 0, -1.4 + a, -1.45 + a, .05, 0, a * .4] }, cat: c => [0, 0, -.2, -1.9 + Math.sin(T * 2.4 + c.ph) * .6, -.08, 0, 0], sekop: c => { const a = Math.sin(T * 2.4 + c.ph); return [0, 0, -.95 - a * .35, -.85 - a * .35, .2 - a * .1, 0, a * .2] }, susun: c => { const a = Math.sin(T * 2.6 + c.ph); return [.12, -.12, -.95 + a * .25, -.95 + a * .3, .38, -.03, 0] }, lie: () => [0, 0, -.12, -.12, Math.sin(T * 1.3) * .02, 0, 0], liehp: c => [0, 0, -1.45 + Math.max(0, Math.sin(T * 11 + c.ph)) * .08, -1.5 + Math.max(0, Math.sin(T * 13)) * .08, .28, 0, 0], walk: c => { const a = Math.sin(T * 9.5 + c.ph) * .75; return [a, -a, -a * .8, a * .8, 0, Math.abs(Math.cos(T * 9.5 + c.ph)) * .05, 0] } };

  /* ---------- gambar ---------- */
  const LF = LAMP.flat(); let cur, U; const draw = (m, M) => { gl.uniformMatrix4fv(U.M, false, M); if (cur !== m) { gl.bindVertexArray(m.a); cur = m } gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0) };
  const ID = TR(0, 0, 0); let pintu = false, doorO = 0, stO = [1, 1];
  function pose(c, dt) {
    const mv = c.path.length > 0, g = c.go; let n = 'stand', f = 7; if (mv) n = 'walk'; else if (g) { n = g.pose; if (g.k === 'meja') { if (c.state === 'kerja') f = 17; else if (c.state === 'butuh') n = 'wave'; else if (c.guest?.sit) n = 'meet'; else if (c.state === 'rehat' && Math.sin(T * .07 + c.ph) > .45) n = 'nap' } }
    const sant = !mv && g && SANTAI.has(g.k) && malam(); c.hpOn = sant && c.state === 'kerja'; if (c.hpOn) n = g.pose === 'lie' ? 'liehp' : 'hp'; else if (sant && c.state === 'butuh' && g.pose !== 'lie') n = 'wave'; c.zz = n === 'lie';
    if (api.fx && !still) bunyi(c, n, f);
    const q = POSE[n](c, f), k = still ? 1 : Math.min(1, dt * 11); if (mv && c.hold) q[3] = -1.1; if (!mv && c.hold === 'cup' && n !== 'type') q[3] = -1.1; c.p = c.p ? c.p.map((v, i) => mix(v, q[i], k)) : q;
    c.lift = n === 'wave' ? Math.sin(T * 7) * .35 : 0; const ox = !mv && g?.dx || 0, oz = !mv && g?.dz || 0; c.ox = mix(c.ox || 0, ox, k); c.oz = mix(c.oz || 0, oz, k); const kl = still ? 1 : Math.min(1, dt * 4), ly = !mv && g?.pose === 'lie'; c.oy = mix(c.oy || 0, ly ? g.up : 0, mv ? k : kl); c.ly = mix(c.ly || 0, ly ? 1 : 0, mv ? k : kl)
  }
  const DENYUT = { walk: [9.5, PI, 'langkah', 0], write: [5, PI, 'spidol', 0], eat: [1.8, 2 * PI, 'kunyah', -PI / 2], hp: [11, 2 * PI, 'ketuk', -PI / 2], liehp: [11, 2 * PI, 'ketuk', -PI / 2], talk: [3.2, 2 * PI, 'ngobrol', 0], palu: [6, 2 * PI, 'palu', -PI / 2], gergaji: [7, PI, 'gergaji', PI / 2], sekop: [2.4, 2 * PI, 'sekop', 0], susun: [2.6, 2 * PI, 'bata', -PI / 2], cat: [2.4, PI, 'kuas', PI / 2], lie: [1.3, 2 * PI, 'dengkur', 0], read: [.7, 2 * PI, 'halaman', 0] };
  function bunyi(c, n, f) {
    const d = n === 'type' ? [f, PI, 'ketik', PI / 2] : n === 'meet' ? [5, 2 * PI, 'ngobrol', 0] : DENYUT[n]; if (!d) { c.bn = null; return } const q = Math.floor((T * d[0] + (n === 'write' ? 0 : c.ph) + d[3]) / d[1]);
    if (c.bn === n && q !== c.bq && (n !== 'meet' || Math.sin(T * .9 + c.ph * 2) > .3)) api.fx(n === 'eat' && c.hold === 'cup' ? 'seruput' : d[2], c); c.bn = n; c.bq = q
  }
  function drawChar(c) {
    const m = c.m, p = c.p, r = TR(c.x + c.ox, .44 + p[5] + c.oy, c.z + c.oz, c.yaw + p[6], -PI / 2 * c.ly);
    draw(m.ll, mul(r, TR(-.14, 0, 0, 0, p[0]))); draw(m.rl, mul(r, TR(.14, 0, 0, 0, p[1]))); draw(m.t, r); const ra = mul(r, TR(-.36, .44, 0, 0, p[3], c.lift - .06));
    draw(m.la, mul(r, TR(.36, .44, 0, 0, p[2], .06))); draw(m.ra, ra); const h = mul(r, TR(0, .48, 0, 0, p[4])); draw(m.h, h); const nap = p[4] > .45 || c.zz, bl = nap || (T + c.ph * 3) % 4.3 < .13; draw(m.e, mul(h, new Float32Array([1, 0, 0, 0, 0, bl ? .12 : 1, 0, 0, 0, 0, 1, 0, 0, .29, 0, 1])));
    if (c.ly > .8) draw(PR['sel' + (c.go?.room || 0)], TR(c.x + c.ox, .27 + c.oy, c.z + c.oz + .32 + .02)); if (c.hpOn) draw(PR.hp, mul(r, TR(-.2, .44, 0, 0, p[3], .1)));
    if (!c.hpOn && c.hold && PR[c.hold] && !(c.sit && c.go?.k === 'meja')) draw(PR[c.hold], ra); if (!c.tk) { const d = DESK[c.desk]; draw(PR.laptop, TR(d[0], .8, d[1] - .05)) }
    if (c.state === 'butuh') draw(PR.bang, TR(c.x + c.ox, 1.95 + c.oy + Math.sin(T * 5) * .1, c.z + c.oz, T * 2))
  }
  function things() {
    semua().forEach(c => { if (seen(c)) drawChar(c) }); draw(PR.molen, TR(30.3, 1.05, 20.2, 0, .5, malam() ? .3 : T * 2.2)); draw(PR.door, TR(4 + doorO * 1.02, 0, 6.02)); draw(PR.stall, TR(.15, 0, 1.5, stO[0] * 1.45)); draw(PR.stall, TR(2.15, 0, 1.5, stO[1] * 1.45));
    if (malam()) { const f = 1 + Math.sin(T * 13) * .12 + Math.sin(T * 7.3) * .1; draw(PR.api, TR(28, .3, 13, T * 1.5, 0, 0, f)) }
    draw(PR.vac, TR(vac.x, 0, vac.z, vac.yaw)); const w = cat.path.length ? Math.sin(T * 12) * .6 : 0, y = cat.nap ? .02 : .18, c = TR(cat.x, y, cat.z, cat.yaw);
    draw(PR.catB, c); draw(PR.catH, mul(c, cat.nap ? TR(.1, -.02, .3, .5, .15) : TR(0, .16, .34, Math.sin(T * .9) * .3))); if (!cat.nap) [[-.09, .2, 1], [.09, .2, -1], [-.09, -.2, -1], [.09, -.2, 1]].forEach(([x, z, s]) => draw(PR.catL, mul(c, TR(x, .02, z, 0, w * s)))); draw(PR.catT, mul(c, cat.nap ? TR(.1, .06, -.26, 0, 1.4, 1) : TR(0, .22, -.26, 0, -.5 + Math.sin(T * 3) * .15, Math.sin(T * 2) * .3)));
    const e = on.empty && DESK[chars.length]; if (e) draw(PR.plus, TR(e[0], 1.5 + Math.sin(T * 2) * .08, e[1] - .3, T * .9)); draw(stat, ID); draw(ground, ID)
  }
  const seen = c => { const o = proj(vp, c.x + c.ox, 1, c.z + c.oz); return Math.abs(o[0]) < 1.25 && Math.abs(o[1]) < 1.25 };
  const KEY = [[0, '#0d1a44', '#25356e', '#5c78c8', .3, .26, 1], [4.8, '#1a2a5e', '#3a4a86', '#7d90d8', .35, .3, 1], [6.2, '#f7b48a', '#ffd3a6', '#ffb27a', 1, .62, .35], [8, '#8fd0f5', '#d2efff', '#ffe6bd', 1.35, .74, 0], [15.5, '#86ccf5', '#d2efff', '#fff0d0', 1.4, .76, 0], [17.4, '#f59a6c', '#ffcf96', '#ff9c5a', 1.05, .6, .4], [18.8, '#2b2f6a', '#6a4a80', '#8c7ad0', .4, .36, 1], [20, '#0d1a44', '#25356e', '#5c78c8', .3, .28, 1], [24, '#0d1a44', '#25356e', '#5c78c8', .3, .26, 1]];
  function env() { const n = new Date(), h = jamKini(); let i = 0; while (KEY[i + 1][0] <= h && i < KEY.length - 2) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), c = j => { const p = hex(a[j]), q = hex(b[j]); return p.map((v, k) => mix(v, q[k], t)) }, f = j => mix(a[j], b[j], t); return { sky: c(1), win: c(2), sun: c(3).map(v => v * f(4)), amb: f(5), night: f(6) } }

  /* ---------- kamera ---------- */
  let CW = cv.clientWidth, CH = cv.clientHeight; new ResizeObserver(() => { CW = cv.clientWidth; CH = cv.clientHeight; dirty = true }).observe(cv); let dirty = true, shDone = false, light = false, odd = 0;
  const portrait = () => CH > CW, cam = { x: CX, y: .6, z: CZ, az: .72, el: .66, d: 60 }, aim = { ...cam }; let vp, eye, fitD = 60, bound = false, shotAt = 0, shot = null;
  const FOV = .42; function view(c) { const e = [c.x + Math.sin(c.az) * Math.cos(c.el) * c.d, c.y + Math.sin(c.el) * c.d, c.z + Math.cos(c.az) * Math.cos(c.el) * c.d]; return [e, mul(persp(FOV, CW / Math.max(1, CH), 2, 260), look(e, [c.x, c.y, c.z]))] }
  const proj = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w] };
  function fit() { const c = { x: CX, y: .8, z: CZ, az: .72, el: .66, d: 20 }; for (; c.d < 170; c.d += 1.5) { const m = view(c)[1]; if ([[-1, 0, -1], [32.4, 0, -1], [-1, 0, 23], [15, 0, 23], [32.6, 0, 24.6], [8, 0, 25], [-1, 3.4, -1], [3, 5.1, -1], [20, 5.1, -1], [32.4, 3.4, -1], [-1, 3.4, 18]].every(p => { const q = proj(m, ...p); return Math.abs(q[0]) < .97 && q[1] < .86 && q[1] > -.88 })) break } fitD = c.d; if (!bound) { bound = true; Object.assign(aim, c); if (portrait()) Object.assign(aim, malam() ? { d: c.d * .8, x: 16.5, z: 12, el: .8 } : { d: c.d * .42, x: 9, z: 9.6, el: .72 }); Object.assign(cam, aim, { d: aim.d * 1.25 }) } }
  function tour() { if (T < shotAt) { if (shot?.c) { aim.x = shot.c.x; aim.z = shot.c.z } else if (shot) aim.az = shot.az + (shotAt - T) * .012; return } const o = Math.random(), mv = chars.filter(c => c.path.length > 3), smua = Math.random() < .2 ? tukang : chars; shotAt = T + rnd(10, 15); if (o < .36 || !chars.length) { shot = { az: rnd(.45, .85) }; Object.assign(aim, { x: CX, y: .8, z: CZ, d: fitD * (portrait() ? .62 : .96), el: rnd(.6, .72), az: shot.az }) } else { shot = { c: pickOf(smua !== tukang && mv.length ? mv : smua) }; Object.assign(aim, { y: 1, d: rnd(17, 25) * (portrait() ? 1.25 : 1), el: rnd(.42, .6), az: rnd(.35, 1.05) }) } }
  const touch = () => { const c = 4; aim.x = clamp(aim.x, -c, W + c); aim.z = clamp(aim.z, -c, D + c); aim.d = clamp(aim.d, 12, fitD * 1.25); aim.az = clamp(aim.az, .12, 1.42); aim.el = clamp(aim.el, .3, 1.25) };
  const pts = new Map(); let moved = 0, pin = null;
  const pan = (dx, dy) => { const k = 2 * Math.tan(FOV / 2) * aim.d / CH, s = Math.sin(aim.az), c = Math.cos(aim.az), v = dy / Math.sin(aim.el); aim.x -= (dx * c + v * s) * k; aim.z -= (-dx * s + v * c) * k; touch() };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId) } catch { } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pin = null });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (tvOn) return; if (pts.size === 1) { if (e.buttons & 2 || e.shiftKey) { aim.az -= dx * .006; aim.el += dy * .005; touch() } else if (moved > 6) pan(dx, dy) } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]); if (pin) { aim.d *= pin[0] / Math.max(20, d); let t = r - pin[1]; if (Math.abs(t) < 1) aim.az += t; touch() } pin = [d, r]; moved = 99 } });
  const up = e => { if (!pts.delete(e.pointerId)) return; pin = null; if (e.type === 'pointerup' && moved < 9 && !pts.size) tap(e) }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); if (tvOn) return; aim.d *= Math.exp(clamp(e.deltaY, -120, 120) * .0016); touch() }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.preventDefault(); pan(...k) } else if (e.key === '+' || e.key === '=') api.zoom(.85); else if (e.key === '-') api.zoom(1.18) });
  function tap(e) { if (tvOn) return on.wake?.(); const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, s = (p, q, r) => { const o = proj(vp, p, q, r); return [(o[0] * .5 + .5) * b.width, (.5 - o[1] * .5) * b.height] }; let best = null, bd = 1e9; const px = b.height / (2 * Math.tan(FOV / 2) * cam.d), rad = Math.max(26, px * .85); const t = (d, f) => { if (d < rad && d < bd) { bd = d; best = f } };
    chars.forEach(c => { const o = s(c.x + c.ox, .95 - c.ly * .4 + c.oy, c.z + c.oz); t(Math.hypot(o[0] - x, (o[1] - y) * .75), () => on.pick(c.id)); }); tukang.forEach(c => { const o = s(c.x + c.ox, .95, c.z + c.oz); t(Math.hypot(o[0] - x, (o[1] - y) * .75), () => { c.hai = pickOf(['Awas, lagi ada kerjaan!', 'Pakai helm dulu ya', 'Sebentar lagi jadi kok', 'Hati-hati lewat sini']); c.hi = T + 4 }) }); const d = on.empty && DESK[chars.length]; if (d) { const o = s(d[0], 1.1, d[1] - .3); t(Math.hypot(o[0] - x, o[1] - y), on.empty) } if (!best) { const q = [[15.2, 1.15], [19.8, 1.15], [19.8, 3.2], [15.2, 3.2]].map(([a, c]) => s(a, c, -.4)); let c = 0; q.forEach((p, i) => { const n = q[(i + 1) % 4]; if ((n[0] - p[0]) * (y - p[1]) - (n[1] - p[1]) * (x - p[0]) < 0) c++ }); if (c === 4 || c === 0) best = on.tv; const w = [s(15, .1, 24.9), s(17.3, .1, 24.9), s(17.3, 2.1, 24.9), s(15, 2.1, 24.9)]; let k = 0; w.forEach((p, i) => { const n = w[(i + 1) % 4]; if ((n[0] - p[0]) * (y - p[1]) - (n[1] - p[1]) * (x - p[0]) < 0) k++ }); if ((k === 4 || k === 0) && on.loker) best = on.loker } best?.() }

  /* ---------- putaran ---------- */
  const tv = screen(768, 336), wb = screen(512, 288), s1 = screen(1536, 160), s2 = screen(768, 270), t2 = screen(256, 144), s3 = screen(512, 192), s4 = screen(480, 386); let kosong = -1, imL = null; let tvN = -1; let scale = 1, slow = 0, last = 0, frames = 0;
  const wrap = (g, t, x, y, w, lh, n) => { let l = ''; for (const k of t.split(/\s+/)) { if (g.measureText(l + k).width > w && l) { n--; g.fillText(n ? l : l.trimEnd() + '…', x, y); if (!n) return; y += lh; l = '' } l += k + ' ' } g.fillText(l, x, y) };
  function size() { const r = Math.min(devicePixelRatio || 1, light ? 1 : HP ? 1.6 : 2) * scale, w = Math.max(1, Math.round(CW * r)), h = Math.max(1, Math.round(CH * r)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } if (dirty) { dirty = false; fit() } }
  function film(n) { // tayangan buatan sendiri di TV ruang santai
    const g = t2.g, p = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b) }; if (n < 0) { p(0, 0, 256, 144, '#10141f'); return t2.up() }
    const k = n % 5, x = (n * 37) % 120; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (k === 0) { p(0, 0, 256, 144, '#ff9a5c'); p(0, 90, 256, 54, '#3f6fb0'); g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(128, 84, 30, 0, 7); g.fill(); p(40 + x, 92, 50, 9, '#3a2616'); p(62 + x, 62, 4, 30, '#3a2616'); p(66 + x, 66, 22, 18, '#fff') }
    else if (k === 1) { p(0, 0, 256, 144, '#8fd0f5'); p(0, 96, 256, 48, '#69a946'); p(50 + x, 72, 70, 24, '#f25c3d'); p(64 + x, 56, 38, 18, '#f25c3d'); g.fillStyle = '#22293a'; [66, 104].forEach(q => { g.beginPath(); g.arc(q + x, 98, 10, 0, 7); g.fill() }) }
    else if (k === 2) { p(0, 0, 256, 144, '#12204a'); for (let i = 0; i < 30; i++) p((i * 83) % 256, (i * 47) % 120, 3, 3, '#fff'); p(110, 40 - x / 6, 26, 56, '#f4f4f4'); p(116, 22 - x / 6, 14, 20, '#f25c3d'); p(114, 96 - x / 6, 18, 26, '#ffd84a') }
    else if (k === 3) { p(0, 0, 256, 144, '#3f9d58'); p(126, 0, 4, 144, '#fff'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(128, 72, 28, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) p(20 + (i * 61 + x) % 210, 20 + (i * 43) % 100, 9, 14, i % 2 ? '#f25c3d' : '#ffe27a') }
    else { p(0, 0, 256, 144, '#6a55d8'); g.fillStyle = '#ffe27a'; g.font = '700 40px Fredoka,sans-serif'; g.fillText('Gerakiva', 128, 62); g.fillStyle = '#fff'; g.font = '500 20px Fredoka,sans-serif'; g.fillText('segera tayang', 128, 100) } t2.up()
  }
  function frame(t) {
    requestAnimationFrame(frame); if (document.hidden || gl.isContextLost()) { last = t; return } if (light && t - last < 30) return; const raw = (t - last) / 1000 || .016, dt = Math.min(.05, raw); last = t;
    if (++frames > 20 && raw < .4) { slow = slow ? mix(slow, raw, .06) : raw; if (frames > 55 && slow > (light ? .042 : .0225) && scale > .6) { scale *= .84; slow = 0; frames = 0 } }
    size(); if (!still) { T += dt; step(dt) } if (tvOn) tour(); const k = still ? 1 : 1 - Math.exp(-dt * (tvOn ? 1.5 : 7)); for (const i in aim) cam[i] = mix(cam[i], aim[i], k);[eye, vp] = view(cam);
    semua().forEach(c => pose(c, dt)); const nd = chars.some(c => c.path.length && Math.hypot(c.x - 4, c.z - 6) < 1.4); if (nd !== pintu) { pintu = nd; api.fx?.(nd ? 'buka' : 'tutup', { x: 4, z: 6 }) } doorO = mix(doorO, nd ? 1 : 0, Math.min(1, dt * 7)); ST.slice(0, 2).forEach((s, i) => stO[i] = mix(stO[i], s.by && s.by.sit && s.by.go === s ? 0 : 1, Math.min(1, dt * 6)));
    const E = env(), sun = nrm([.45, .95, .5]), LM = mul(orth(24, 1, 90), look([CX + sun[0] * 45, sun[1] * 45, CZ + sun[2] * 45], [CX, 0, CZ]));
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); if (!shDone) { shDone = true; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(Q.p); U = Q.u; cur = null; gl.uniformMatrix4fv(U.L, false, LM); draw(stat, ID) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); const sg = E.sky.map(v => Math.pow(v, 1 / 2.2)); gl.clearColor(sg[0], sg[1], sg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.p); U = P.u; cur = null; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st); gl.uniform1i(U.sh, 0); gl.uniform1f(U.px, 1 / SM); gl.uniformMatrix4fv(U.VP, false, vp); gl.uniformMatrix4fv(U.L, false, LM); gl.uniform3fv(U.sun, sun); gl.uniform3fv(U.sunC, E.sun); const a = E.amb; gl.uniform3f(U.skyC, a * mix(1, .75, E.night), a * mix(1, .85, E.night), a * 1.08); gl.uniform3f(U.gndC, a * .72, a * .62, a * .6); gl.uniform3fv(U.fog, E.sky); gl.uniform3fv(U.win, E.win); gl.uniform1f(U.night, E.night); gl.uniform4fv(U.lamp, LF); things();
    gl.useProgram(K.p); gl.bindVertexArray(emptyVao); cur = null; gl.uniformMatrix4fv(K.u.VP, false, vp); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const blob = (x, z, r) => { gl.uniform4f(K.u.q, x, .05, z, r); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }; semua().forEach(c => { if (c.oy < .2) blob(c.x + c.ox, c.z + c.oz, .55) }); blob(cat.x, cat.z, .42); blob(vac.x, vac.z, .42); gl.depthMask(true); gl.disable(gl.BLEND);
    const fN = malam() ? Math.floor(T / 2.6) : -2; if (fN !== tvN) { tvN = fN; film(fN) }
    gl.useProgram(X.p); gl.bindVertexArray(emptyVao); cur = null; gl.uniformMatrix4fv(X.u.VP, false, vp); gl.uniform1i(X.u.s, 1); gl.activeTexture(gl.TEXTURE1); for (const [s, M, w, h, g] of [[tv, TR(17.5, 2.17, -.39), 4.36, 1.86, 1], [wb, TR(-.4, 2.05, 9, R), 3.1, 1.66, mix(1, .72, E.night)], [t2, TR(28, 1.98, -.34), 3.3, 1.85, 1], [s1, TR(11.5, WH + 1.17, -.55), 14, 1.4, 1], [s3, TR(28, .725, 25.02), 2.95, 1.1, mix(1, .85, E.night)], [s4, TR(16.15, 1.045, 24.89), 2.3, 1.85, mix(1, .88, E.night)], [s2, TR(10.6, .925, 24.9), 4.25, 1.45, mix(1, .85, E.night)]]) { gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniformMatrix4fv(X.u.M, false, M); gl.uniform2f(X.u.z, w, h); gl.uniform1f(X.u.g, g); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const cw = CW, ch = CH; semua().forEach(c => { const o = proj(vp, c.x + c.ox, (c.state === 'butuh' ? 2.75 : 1.95 - c.ly * .95) + c.oy, c.z + c.oz - c.ly * .5), e = c.el; e.style.transform = `translate(${((o[0] * .5 + .5) * cw).toFixed(1)}px,${((.5 - o[1] * .5) * ch).toFixed(1)}px) translate(-50%,-100%)`; const tx = T < c.hi ? c.hai : c.state === 'kerja' || c.state === 'butuh' && !c.path.length ? c.text : T < c.sayT ? c.say : c.zz && Math.sin(T * .5 + c.ph) > .1 ? 'Zzz' : ''; if (c.shown !== tx) { c.shown = tx; c.bub.textContent = tx; c.bub.hidden = !tx } const zi = Math.round(500 - o[2]) + (tx ? 600 : 0); if (c.zi !== zi) e.style.zIndex = c.zi = zi })
  }
  const api = {
    staff(list) {
      list = list.slice(0, DESK.length); jumlah = list.length; api.loker(DESK.length - jumlah); const first = !chars.length, ids = new Set(list.map(l => l.id)); chars.filter(c => !ids.has(c.id)).forEach(c => { c.el.remove(); if (c.go) c.go.by = null; Object.values(c.m).forEach(m => { gl.deleteVertexArray(m.a); gl.deleteBuffer(m.b); gl.deleteBuffer(m.x) }) }); const old = new Map(chars.map(c => [c.id, c]));
      chars = list.map((l, i) => { let c = old.get(l.id); if (!c) { const el = document.createElement('div'), bub = document.createElement('p'), n = document.createElement('b'); bub.hidden = true; el.className = 'tagc'; n.textContent = l.name; el.append(bub, n); lab.append(el); const d = DESK[i]; c = { id: l.id, el, bub, m: body(l.look), ph: i * 1.7, sp: rnd(1.5, 1.9), path: [], sayT: 0, until: T + rnd(2, 16), x: first ? d[0] : 19, z: first ? d[1] - 1 : 16, yaw: 0, desk: i }; if (first) { const s = malam() && tempatMalam(c); if (s) { s.by = c; c.go = s; c.x = s.at[0]; c.z = s.at[1]; c.yaw = s.yaw || 0; c.hold = s.hold || null; c.until = T + rnd(20, 110); c.oy = s.up || 0; c.ly = s.pose === 'lie' ? 1 : 0 } else c.go = seat(c); c.sit = true } } const mv = c.desk !== i; Object.assign(c, { name: l.name, text: l.text, state: l.state, desk: i }); c.el.className = 'tagc ' + l.state; if (!c.go || mv && c.go.k === 'meja') go(c, seat(c)); return c }); if (first && chars[3]) chars[3].until = T + 1
    },
    tv(a, b, d) { const g = tv.g; g.fillStyle = '#0d1b40'; g.fillRect(0, 0, 768, 336); g.fillStyle = '#ff5a3c'; g.fillRect(0, 0, 768, 58); g.fillStyle = '#fff'; g.font = '600 32px Fredoka,sans-serif'; g.fillText(a, 28, 41); g.fillStyle = '#ffe27a'; g.font = '700 74px Fredoka,sans-serif'; g.fillText(b, 28, 144, 712); g.fillStyle = '#fff'; g.font = '500 38px Fredoka,sans-serif'; wrap(g, d || '', 28, 208, 710, 48, 3); tv.up() },
    loker(n) {
      if (n === kosong) return; kosong = n; const g = s4.g, t = (x, y, z, c) => { g.fillStyle = c; g.font = '700 ' + z + 'px Fredoka,sans-serif'; g.fillText(x, 240, y, 440) }; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff8e4'; g.fillRect(0, 0, 480, 386); g.fillStyle = '#c9361c'; g.fillRect(0, 0, 480, 118); t('LOWONGAN', 40, 54, '#ffe27a'); t('KERJA', 88, 46, '#ffffff');
      if (n) { t('Dicari: karyawan virtual', 162, 33, '#3a2616'); t(n + ' meja kosong', 218, 52, '#c9361c'); t('Syarat: rajin, suka kopi', 272, 28, '#3a2616') } else { t('Semua meja terisi', 190, 46, '#3a2616'); t('Terima kasih!', 252, 40, '#1f8a5a') } g.fillStyle = '#ffc83d'; g.fillRect(40, 310, 400, 52); t(n && on.loker ? 'Ketuk untuk rekrut' : 'Kantor Virtual Gerakiva', 337, 30, '#3a2616'); s4.up()
    },
    renov() { const g = s3.g; g.fillStyle = '#ffd21f'; g.fillRect(0, 0, 512, 192); g.fillStyle = '#22293a'; for (let x = -40; x < 560; x += 64) for (const y of [0, 162]) { g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 30, y); g.lineTo(x + 60, y); g.lineTo(x + 30, y + 30); g.fill() } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Fredoka,sans-serif'; g.fillText('SEDANG RENOVASI', 256, 78, 480); g.font = '600 31px Fredoka,sans-serif'; g.fillText('Khusus pekerja. Dilarang masuk', 256, 128, 480); s3.up() },
    sign(a, b, im) {
      const kk = kosong; kosong = -1; api.loker(kk < 0 ? 0 : kk); api.renov();
      const f = (n, bg, fn) => { const g = n.g; g.textBaseline = 'middle'; g.fillStyle = bg; g.fillRect(0, 0, n.w, n.h); fn(g); n.up() };
      const logo = (g, c, x, y, h) => { if (!im?.naturalWidth) return 0; const w = h * im.naturalWidth / im.naturalHeight, k = document.createElement('canvas'), q = k.getContext('2d'); k.width = w; k.height = h; q.drawImage(im, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, w, h); g.drawImage(k, x, y - h / 2); return w };
      const F = z => '700 ' + z + 'px Fredoka,sans-serif';
      f(s1, '#c9361c', g => { g.font = F(100); const t = a + ' ' + b, lw = im ? 190 : 0, w = Math.min(1180, g.measureText(t).width), x = (s1.w - w - lw - 44) / 2; logo(g, '#fff4d8', x, 82, 114); g.fillStyle = '#fff4d8'; g.fillText(t, x + lw + 44, 86, w) });
      f(s2, '#fff4d8', g => { g.strokeStyle = '#c9361c'; g.lineWidth = 10; g.strokeRect(14, 14, s2.w - 28, s2.h - 28); const x = 44 + logo(g, '#1a1a1a', 44, 135, 158) + 26; g.fillStyle = '#3a2616'; g.font = F(60); g.fillText(a, x, 88, s2.w - x - 40); g.fillStyle = '#c9361c'; g.font = F(98); g.fillText(b, x, 176, s2.w - x - 40) })
    },
    board(l) { const g = wb.g; g.fillStyle = '#fdfdf8'; g.fillRect(0, 0, 512, 288); ['#d9361f', '#2b6fd6', '#1f8a5a', '#5b3a22'].forEach((c, i) => { if (!l[i]) return; g.fillStyle = c; g.font = (i ? '500 34px' : '700 44px') + ' Fredoka,sans-serif'; g.fillText(l[i], 30, 62 + i * 58, 450) }); g.strokeStyle = '#d9361f'; g.lineWidth = 5; g.beginPath(); g.moveTo(30, 78); g.quadraticCurveTo(160, 88, 300, 74); g.stroke(); wb.up() },
    lihat(x, z, d) { Object.assign(aim, { x, z, d }) }, talk(id, t) { const c = chars.find(c => c.id === id); if (c) { c.hai = t; c.hi = T + 5 } }, light(v) { light = v; scale = 1; slow = 0; frames = 0 }, get fps() { return slow ? Math.round(1 / slow) : 0 }, nonton(v) { tvOn = v; shotAt = 0; if (v) still = false; else { CW = cv.clientWidth; CH = cv.clientHeight; bound = false; fit() } }, zoom(k) { aim.d *= k; touch() }, focus(id) { const c = chars.find(c => c.id === id); if (c) Object.assign(aim, { x: c.x, z: c.z + 2, d: Math.min(aim.d, 26) }) }, get chars() { return chars }, get cam() { return cam }, get cat() { return cat }, get vac() { return vac }, get malam() { return malam() }, get tukang() { return tukang }, fx: null, warp(s) { for (let i = 0; i < s * 20; i++) { T += .05; step(.05) } }
  };
  [['Pak Joko', 0, '#4f8fe0'], ['Mas Udin', 2, '#3fb27f'], ['Mas Agus', 4, '#8d99a5']].forEach(([name, l, w], i) => { const el = document.createElement('div'), bub = document.createElement('p'), n = document.createElement('b'); bub.hidden = true; el.className = 'tagc tukang'; n.textContent = name; el.append(bub, n); lab.append(el); tukang.push({ id: 'tk' + i, tk: 1, name, el, bub, m: body(l, w), ph: i * 2.1 + .7, sp: rnd(1.3, 1.6), path: [], sayT: 0, until: 0, x: 23 + i * 2, z: 22, yaw: 0, state: 'tunggu', text: '' }) });
  api.sign('Kantor Virtual', 'Gerakiva'); api.tv('Kantor Virtual Gerakiva', 'Selamat datang', ''); api.board(['Papan ide']); requestAnimationFrame(frame); return api
};
