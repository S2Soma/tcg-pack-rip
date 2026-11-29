// ===== WebGL tự viết: pack phồng 3D, hộp 3D, ảnh chụp pack cho cửa hàng =====
// Không dùng thư viện ngoài.
'use strict';

// ---------- ma trận 4x4 (column-major) ----------
const M4 = {
  id() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  },
  chain(...ms) { return ms.reduce((a, b) => M4.mul(a, b)); },
  T(x, y, z) { const m = M4.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
  S(x, y = x, z = x) { const m = M4.id(); m[0] = x; m[5] = y; m[10] = z; return m; },
  RX(a) { const m = M4.id(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  RY(a) { const m = M4.id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  RZ(a) { const m = M4.id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  RA(ax, a) { // xoay quanh trục đơn vị ax
    const [x, y, z] = ax, c = Math.cos(a), s = Math.sin(a), t = 1 - c, m = M4.id();
    m[0] = t * x * x + c; m[1] = t * x * y + s * z; m[2] = t * x * z - s * y;
    m[4] = t * x * y - s * z; m[5] = t * y * y + c; m[6] = t * y * z + s * x;
    m[8] = t * x * z + s * y; m[9] = t * y * z - s * x; m[10] = t * z * z + c;
    return m;
  },
  persp(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f);
    return m;
  },
  lookAt(e, c, up) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = nrm(sub(e, c)), x = nrm(cross(up, z)), y = cross(z, x);
    const m = M4.id();
    m[0] = x[0]; m[4] = x[1]; m[8] = x[2];
    m[1] = y[0]; m[5] = y[1]; m[9] = y[2];
    m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -dot(x, e); m[13] = -dot(y, e); m[14] = -dot(z, e);
    return m;
  },
};

const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUV;
uniform mat4 uP; uniform mat4 uV; uniform mat4 uM;
uniform vec4 uDef;   // x: cong quanh trục dọc, y: cong theo chiều dài, z: xoắn, w: phồng thêm
uniform vec4 uDent;  // x,y: chỗ ngón tay ấn, z: lực ấn (dấu = mặt bị ấn), w: bán kính
varying vec3 vN; varying vec2 vUV; varying vec3 vW;
void main(){
  vec3 p = aPos; vec3 n = aNor;
  float fs = p.z >= 0.0 ? 1.0 : -1.0;
  if (uDent.z != 0.0 && fs * uDent.z > 0.0) {
    vec2 d = p.xy - uDent.xy; float R2 = uDent.w * uDent.w;
    float g = exp(-dot(d, d) / R2), a = abs(uDent.z);
    float k = a * 0.85 * g;                      // vùng bị ấn xẹp xuống, phần còn lại phồng lên giữ thể tích
    vec2 grad = p.z * a * 1.7 * g * d / R2;
    p.z *= (1.0 - k) * (1.0 + a * 0.07 * (1.0 - g));
    n.xy -= fs * grad * 0.9;
  }
  p.z *= 1.0 + uDef.w;
  // cong cả túi (hai mặt cùng dịch)
  p.z += -uDef.x * p.x * p.x - uDef.y * p.y * p.y;
  n.xy -= fs * vec2(-2.0 * uDef.x * p.x, -2.0 * uDef.y * p.y);
  // xoắn quanh trục dọc
  float ta = uDef.z * p.y, c = cos(ta), s = sin(ta);
  p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
  vec4 w = uM * vec4(p, 1.0);
  vW = w.xyz; vN = (uM * vec4(normalize(n), 0.0)).xyz; vUV = aUV;
  gl_Position = uP * uV * w;
}`;
const FS = `
precision mediump float;
uniform sampler2D uTex; uniform vec3 uCam; uniform float uFoil; uniform float uAlpha;
uniform float uMirror; uniform float uSeed; uniform vec3 uInner; uniform float uUseInner;
uniform int uClipMode; uniform int uClipInv; uniform vec4 uClip;
varying vec3 vN; varying vec2 vUV; varying vec3 vW;
float hash(float x){ return fract(sin(x * 127.1 + uSeed * 3.17) * 43758.5453); }
float zig(float t, float n){ float i = floor(t * n); float f = fract(t * n); return mix(hash(i), hash(i + 1.0), f) - 0.5; }
bool inPiece(vec2 uv){
  if (uClipMode == 1) { bool bot = uClip.w > 0.5;
    float ty = (bot ? 1.0 - uClip.x : uClip.x) + zig(uv.x, 38.0) * 0.016;
    bool s = uClip.z > 0.0 ? uv.x < uClip.y : uv.x > 1.0 - uClip.y;
    return (bot ? uv.y > ty : uv.y < ty) && s; }
  if (uClipMode == 2) { bool left = uClip.z < 0.0;
    float tx = (left ? 1.0 - uClip.x : uClip.x) + zig(uv.y, 60.0) * 0.022;
    bool span = uClip.w > 0.5 ? uv.y > 1.0 - uClip.y : uv.y < uClip.y;
    return (left ? uv.x < tx : uv.x > tx) && span; }
  if (uClipMode == 5) { float sx = uClip.x < 0.5 ? 1.0 : -1.0; float sy = uClip.y < 0.5 ? 1.0 : -1.0;
    float d = sx * (uv.x - uClip.x) + sy * (uv.y - uClip.y) * 1.62;
    return d < uClip.z + zig(uv.x * 0.7 - uv.y * 0.7 * sx * sy, 55.0) * 0.03; }
  if (uClipMode == 3) { return uClip.x > 0.0 ? uv.x > 0.5 : uv.x < 0.5; }
  if (uClipMode == 4) { float lv = uClip.x + uClip.y * uv.x + zig(uv.x, 70.0) * 0.004; return uClip.z > 0.0 ? uv.y < lv : uv.y > lv; }
  return false;
}
void main(){
  if (uClipMode > 0) { bool p = inPiece(vUV); if (uClipInv == 1) { if (!p) discard; } else { if (p) discard; } }
  vec2 tuv = vec2(uMirror > 0.5 ? 1.0 - vUV.x : vUV.x, vUV.y);
  vec4 c = texture2D(uTex, tuv);
  vec3 n = normalize(vN);
  float foil = uFoil;
  if (!gl_FrontFacing) { n = -n; if (uUseInner > 0.5) { c = vec4(uInner, 1.0); foil = 0.0; } }
  vec3 V = normalize(uCam - vW);
  vec3 L1 = normalize(vec3(-0.45, 0.65, 1.0));
  vec3 L2 = normalize(vec3(0.9, -0.1, 0.5));
  float d = 0.58 + 0.46 * max(dot(n, L1), 0.0) + 0.22 * max(dot(n, L2), 0.0);
  float s1 = pow(max(dot(n, normalize(L1 + V)), 0.0), 46.0);
  float s2 = pow(max(dot(n, normalize(L2 + V)), 0.0), 16.0);
  float f = dot(n, vec3(0.7, 0.35, 0.0)) * 1.6 + dot(V, n) * 0.6;
  vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (f + vec3(0.0, 0.33, 0.67)));
  float rim = pow(1.0 - max(dot(n, V), 0.0), 2.0);
  vec3 col = c.rgb * d
    + (s1 * 0.85 + s2 * 0.3) * mix(vec3(1.0), rainbow, 0.55) * foil
    + rainbow * 0.10 * foil * rim;
  float a = c.a * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;

const Z4 = [0, 0, 0, 0];
class GLR {
  constructor(canvas, preserve) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!preserve });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const sh = (t, src) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    this.p = p;
    this.a = { pos: gl.getAttribLocation(p, 'aPos'), nor: gl.getAttribLocation(p, 'aNor'), uv: gl.getAttribLocation(p, 'aUV') };
    this.u = {};
    ['uP', 'uV', 'uM', 'uTex', 'uCam', 'uFoil', 'uAlpha', 'uMirror', 'uSeed', 'uInner', 'uUseInner', 'uClipMode', 'uClipInv', 'uClip', 'uDef', 'uDent']
      .forEach(n => this.u[n] = gl.getUniformLocation(p, n));
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.uniform1f(this.u.uSeed, Math.random() * 100);
    this.texCache = new Map();
  }
  mesh(g) {
    const gl = this.gl;
    const mk = (arr, tgt = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(tgt, b); gl.bufferData(tgt, arr, gl.STATIC_DRAW); return b; };
    return { pos: mk(new Float32Array(g.pos)), nor: mk(new Float32Array(g.nor)), uv: mk(new Float32Array(g.uv)), idx: mk(new Uint16Array(g.idx), gl.ELEMENT_ARRAY_BUFFER), n: g.idx.length };
  }
  texture(src, key) {
    if (key && this.texCache.has(key)) return this.texCache.get(key);
    if (typeof src === 'function') src = src();
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (key) this.texCache.set(key, t);
    return t;
  }
  resize(dprMax = 1.5) {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, dprMax);
    const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, w, h);
  }
  begin(P, V, eye) {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.u.uP, false, P);
    gl.uniformMatrix4fv(this.u.uV, false, V);
    gl.uniform3fv(this.u.uCam, eye);
  }
  draw(mesh, tex, M, o = {}) {
    const gl = this.gl, u = this.u, a = this.a;
    gl.uniformMatrix4fv(u.uM, false, M);
    gl.uniform1f(u.uFoil, o.foil ?? 0.6);
    gl.uniform1f(u.uAlpha, o.alpha ?? 1);
    gl.uniform1f(u.uMirror, o.mirror ? 1 : 0);
    gl.uniform1f(u.uUseInner, o.inner ? 1 : 0);
    gl.uniform3fv(u.uInner, o.inner || [0, 0, 0]);
    const cl = o.clip || [0, 0, 0, 0, 0, 0];
    gl.uniform1i(u.uClipMode, cl[0]); gl.uniform1i(u.uClipInv, cl[1]);
    gl.uniform4f(u.uClip, cl[2], cl[3], cl[4], cl[5]);
    const df = o.def || Z4, dn = o.dent || Z4;
    gl.uniform4f(u.uDef, df[0], df[1], df[2], df[3]);
    gl.uniform4f(u.uDent, dn[0], dn[1], dn[2], dn[3] || 1);
    if (o.cull) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); } else gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pos); gl.enableVertexAttribArray(a.pos); gl.vertexAttribPointer(a.pos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nor); gl.enableVertexAttribArray(a.nor); gl.vertexAttribPointer(a.nor, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uv); gl.enableVertexAttribArray(a.uv); gl.vertexAttribPointer(a.uv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idx);
    gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
  }
}
GLR.supported = (() => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl'); } catch (e) { return false; } })();

// ---------- hình học ----------
const PACK_W = 1, PACK_H = 1.62, PACK_PUFF = 0.13, CRIMP = 0.085;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function packZ(u, v) {
  // mép răng cưa dẹt; ngay sau mép là phồng gần hết cỡ để 2 đầu pack không bị bóp nhọn
  const t = smooth(CRIMP - 0.005, CRIMP + 0.055, v) * smooth(1 - CRIMP + 0.005, 1 - CRIMP - 0.055, v);
  const s = Math.pow(Math.sin(Math.PI * u), 0.38);
  const body = 0.82 + 0.18 * Math.sin(Math.PI * clamp((v - CRIMP) / (1 - 2 * CRIMP), 0, 1)); // giữa phồng hơn chút
  let z = PACK_PUFF * s * t * body;
  z += 0.004 * Math.sin(u * 19 + v * 7) * Math.sin(v * 27 + 1.3) * t; // nếp nhăn nhẹ của vỏ foil
  return z + 0.003;
}
// side = 1 mặt trước (z dương), -1 mặt sau
function packGeom(side) {
  const NU = 36, NV = 84;
  const pos = [], nor = [], uv = [], idx = [];
  const P = (u, v) => [(u - 0.5) * PACK_W, (0.5 - v) * PACK_H, side * packZ(u, v)];
  const e = 0.004;
  for (let i = 0; i <= NV; i++) {
    const v = i / NV;
    for (let j = 0; j <= NU; j++) {
      const u = j / NU;
      const p = P(u, v);
      const du = [P(u + e, v), P(u - e, v)], dv = [P(u, v + e), P(u, v - e)];
      const tu = [du[0][0] - du[1][0], du[0][1] - du[1][1], du[0][2] - du[1][2]];
      const tv = [dv[0][0] - dv[1][0], dv[0][1] - dv[1][1], dv[0][2] - dv[1][2]];
      // n = tv x tu (hướng +z cho mặt trước)
      let n = [tv[1] * tu[2] - tv[2] * tu[1], tv[2] * tu[0] - tv[0] * tu[2], tv[0] * tu[1] - tv[1] * tu[0]];
      if (side < 0) n = n.map(x => -x);
      const l = Math.hypot(...n) || 1;
      pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, v);
    }
  }
  const W = NU + 1;
  for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  return { pos, nor, uv, idx };
}
// hình hộp chữ nhật mở theo danh sách mặt; trả về {face: geom}
function quadGeom(p0, p1, p2, p3, n) { // p0 trên-trái, p1 trên-phải, p2 dưới-trái, p3 dưới-phải (nhìn từ phía pháp tuyến)
  return { pos: [...p0, ...p1, ...p2, ...p3], nor: [...n, ...n, ...n, ...n], uv: [0, 0, 1, 0, 0, 1, 1, 1], idx: [0, 2, 1, 1, 2, 3] };
}
function boxFaces(w, h, d, y0 = 0) {
  const x = w / 2, z = d / 2, yt = y0 + h / 2, yb = y0 - h / 2;
  return {
    front: quadGeom([-x, yt, z], [x, yt, z], [-x, yb, z], [x, yb, z], [0, 0, 1]),
    back: quadGeom([x, yt, -z], [-x, yt, -z], [x, yb, -z], [-x, yb, -z], [0, 0, -1]),
    left: quadGeom([-x, yt, -z], [-x, yt, z], [-x, yb, -z], [-x, yb, z], [-1, 0, 0]),
    right: quadGeom([x, yt, z], [x, yt, -z], [x, yb, z], [x, yb, -z], [1, 0, 0]),
    top: quadGeom([-x, yt, -z], [x, yt, -z], [-x, yt, z], [x, yt, z], [0, 1, 0]),
    bottom: quadGeom([-x, yb, z], [x, yb, z], [-x, yb, -z], [x, yb, -z], [0, -1, 0]),
  };
}

// ---------- vẽ texture bằng canvas 2D ----------
const PACK_STYLE = {
  violet: { stops: ['#2c1670', '#5a2fc2', '#ffcf6a', '#5a2fc2', '#1d0f4a'], acc: '#ffcf6a', back: ['#241258', '#3b1f8a'] },
  gold:   { stops: ['#6a4300', '#ffcf4a', '#fff4c0', '#ffb21a', '#5a3400'], acc: '#fff2c0', back: ['#5a3a00', '#a77310'] },
  neon:   { stops: ['#12082e', '#ff3fbf', '#40f0ff', '#ff3fbf', '#12082e'], acc: '#40f0ff', back: ['#110a28', '#2a0f48'] },
  cyan:   { stops: ['#032a3a', '#40f0ff', '#e8ffff', '#3a6bff', '#071240'], acc: '#e8ffff', back: ['#06243a', '#0a3f60'] },
  mono:   { stops: ['#1d2127', '#5b6672', '#e9edf2', '#7d8894', '#1a1d22'], acc: '#e9edf2', back: ['#20252b', '#3a424b'] },
  forest: { stops: ['#10301a', '#3f8f3a', '#f3d77a', '#2f7a38', '#0c2412'], acc: '#f3d77a', back: ['#12301a', '#24552a'] },
  summer: { stops: ['#0a6f86', '#22c3d6', '#fff2c4', '#2bb3c7', '#075569'], acc: '#ffe27a', back: ['#075569', '#0d8aa0'] },
  meme:   { stops: ['#3a1206', '#ff7a2e', '#ffe066', '#ff5fa2', '#2e0c24'], acc: '#fff3b0', back: ['#3a1430', '#7a2a50'] },
  sunset: { stops: ['#5a1840', '#ff6a3d', '#ffd27a', '#ff4f7a', '#3a1032'], acc: '#fff0c8', back: ['#4a1436', '#8a2a3c'] },
};
const FONT = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
function texCanvas(vw, vh, pw, ph, draw) {
  const c = document.createElement('canvas');
  c.width = pw; c.height = ph;
  const x = c.getContext('2d');
  x.scale(pw / vw, ph / vh);
  draw(x, vw, vh);
  return c;
}
function rrect(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function drawFoilBg(x, w, h, stops) {
  const g = x.createLinearGradient(0, 0, w, h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // lấp lánh
  const r = seeded(7);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.25})`;
    const s = r() * 2.2 + 0.6;
    x.fillRect(r() * w, r() * h, s, s);
  }
  // vân chéo
  x.globalAlpha = 0.06; x.strokeStyle = '#fff'; x.lineWidth = 2;
  for (let i = -h; i < w; i += 26) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); }
  x.globalAlpha = 1;
}
function drawCrimps(x, w, h) {
  const ch = h * CRIMP;
  for (const y0 of [0, h - ch]) {
    for (let i = 0; i < w; i += 6) {
      x.fillStyle = (i / 6) % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.22)';
      x.fillRect(i, y0, 3, ch);
    }
    const g = x.createLinearGradient(0, y0, 0, y0 + ch);
    g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    x.fillStyle = g; x.fillRect(0, y0, w, ch);
  }
  x.setLineDash([10, 7]); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(0, ch); x.lineTo(w, ch); x.moveTo(0, h - ch); x.lineTo(w, h - ch); x.stroke();
  x.setLineDash([]);
}
function glowText(x, txt, X, Y, font, color, glow, blur = 18) {
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = glow; x.shadowBlur = blur; x.fillStyle = color; x.fillText(txt, X, Y);
  x.shadowBlur = 0; x.shadowColor = 'transparent';
  x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.strokeText(txt, X, Y + 2); x.fillText(txt, X, Y);
}
function drawCover(x, img, X, Y, W, H, focusY = 0.2) {
  const s = Math.max(W / img.width, H / img.height);
  const sw = W / s, sh = H / s;
  const sx = (img.width - sw) / 2, sy = (img.height - sh) * focusY;
  x.drawImage(img, sx, sy, sw, sh, X, Y, W, H);
}

const PackArt = {
  imgs: {}, snaps: {}, boxSnaps: {},
  ready: null,
  load() {
    if (this.ready) return this.ready;
    const jobs = Object.entries(typeof COVER_DATA !== 'undefined' ? COVER_DATA : {}).map(([k, src]) => new Promise(res => {
      const im = new Image();
      im.onload = () => { this.imgs[k] = im; res(); };
      im.onerror = () => res();
      im.src = src;
    }));
    this.ready = Promise.all(jobs);
    return this.ready;
  },
  front(type) {
    const P = PACKS[type], C = COLLECTIONS[P.set], st = PACK_STYLE[P.style];
    const img = this.imgs[P.cover];
    return texCanvas(512, 830, 512, 1024, (x, w, h) => {
      drawFoilBg(x, w, h, st.stops);
      // khung ảnh
      const ax = 46, ay = 212, aw = w - 92, ah = 400;
      x.save(); rrect(x, ax, ay, aw, ah, 18); x.clip();
      if (img) drawCover(x, img, ax, ay, aw, ah, 0.18);
      const fg = x.createLinearGradient(0, ay + ah * 0.6, 0, ay + ah);
      fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,0.55)');
      x.fillStyle = fg; x.fillRect(ax, ay, aw, ah);
      x.restore();
      rrect(x, ax, ay, aw, ah, 18); x.lineWidth = 6; x.strokeStyle = st.acc; x.stroke();
      rrect(x, ax - 8, ay - 8, aw + 16, ah + 16, 24); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,0.4)'; x.stroke();
      // logo
      x.font = `600 22px ${FONT}`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,0.9)';
      x.fillText(C.sub.toUpperCase().split('').join(' '), w / 2, 112);
      glowText(x, C.name, w / 2, 160, `900 50px ${FONT}`, '#fff', st.acc, 22);
      // tên pack
      glowText(x, P.name, w / 2, 676, `900 46px ${FONT}`, '#fff', st.acc, 18);
      x.font = `600 22px ${FONT}`; x.fillStyle = 'rgba(255,255,255,0.85)';
      x.fillText(`${P.slots.length} THẺ / PACK`, w / 2, 724);
      // huy hiệu
      x.save(); x.translate(w - 70, 236); x.rotate(0.25);
      rrect(x, -48, -20, 96, 40, 20); x.fillStyle = st.acc; x.fill();
      x.fillStyle = '#1a0e33'; x.font = `900 20px ${FONT}`; x.textBaseline = 'middle';
      x.fillText(P.price >= 120 ? 'PREMIUM' : 'BOOSTER', 0, 1);
      x.restore();
      drawCrimps(x, w, h);
    });
  },
  back(type) {
    const P = PACKS[type], C = COLLECTIONS[P.set], st = PACK_STYLE[P.style];
    return texCanvas(512, 830, 512, 1024, (x, w, h) => {
      drawFoilBg(x, w, h, [st.back[0], st.back[1], st.back[0]]);
      // đường dán giữa
      const g = x.createLinearGradient(w / 2 - 18, 0, w / 2 + 18, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
      x.fillStyle = g; x.fillRect(w / 2 - 18, 0, 36, h);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      glowText(x, C.name, w / 2, 170, `900 40px ${FONT}`, '#fff', st.acc, 14);
      x.fillStyle = '#fff'; x.font = `800 32px ${FONT}`; x.fillText(P.name, w / 2, 250);
      x.font = `500 22px ${FONT}`; x.fillStyle = 'rgba(255,255,255,0.85)';
      x.fillText(P.layoutText, w / 2, 300);
      const odds = Object.entries(P.rareOdds).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join('  ·  ');
      x.fillText('Ô hiếm: ' + odds, w / 2, 340);
      // ô xếp thẻ
      const n = P.slots.length, bw = 46, gap = 10, sx = w / 2 - (n * bw + (n - 1) * gap) / 2;
      P.slots.forEach((s, i) => {
        const rare = s === 'RARE' || s === 'HOLO';
        rrect(x, sx + i * (bw + gap), 380, bw, 64, 6);
        x.fillStyle = rare ? st.acc : 'rgba(255,255,255,0.15)'; x.fill();
        x.fillStyle = rare ? '#1a0e33' : '#fff'; x.font = `800 20px ${FONT}`;
        x.fillText(rare ? '★' : s, sx + i * (bw + gap) + bw / 2, 413);
      });
      x.font = `500 18px ${FONT}`; x.fillStyle = 'rgba(255,255,255,0.6)';
      x.fillText('Thẻ ngẫu nhiên · Không đổi trả', w / 2, 500);
      x.fillText('Bóc từ đường dán hoặc xé ở mép răng cưa', w / 2, 528);
      // mã vạch
      x.fillStyle = '#fff'; x.fillRect(w / 2 - 110, 590, 220, 100);
      const r = seeded(type.length * 31 + 5);
      x.fillStyle = '#111';
      for (let i = 0, X = w / 2 - 100; X < w / 2 + 100; i++) { const bw2 = 1 + Math.floor(r() * 4); if (i % 2 === 0) x.fillRect(X, 600, bw2, 70); X += bw2 + 1; }
      x.font = `500 14px ${FONT}`; x.fillText('8 93' + type.length + ' 2026 ' + P.price, w / 2, 682);
      drawCrimps(x, w, h);
    });
  },
  boxFace(boxType, face) {
    const B = BOXES[boxType], C = COLLECTIONS[B.set], P = PACKS[B.pack], st = PACK_STYLE[P.style];
    const img = this.imgs[P.cover];
    if (face === 'front') return texCanvas(1024, 320, 1024, 512, (x, w, h) => {
      drawFoilBg(x, w, h, st.stops);
      if (img) { x.save(); rrect(x, 40, 100, 200, 200, 14); x.clip(); drawCover(x, img, 40, 100, 200, 200, 0.15); x.restore(); }
      rrect(x, 40, 100, 200, 200, 14); x.lineWidth = 5; x.strokeStyle = st.acc; x.stroke();
      glowText(x, B.name, 620, 160, `900 60px ${FONT}`, '#fff', st.acc, 22);
      x.font = `700 28px ${FONT}`; x.fillStyle = '#fff'; x.textAlign = 'center';
      x.fillText(`${B.count} BOOSTER · ${C.name.toUpperCase()}`, 620, 228);
      x.font = `500 22px ${FONT}`; x.fillStyle = 'rgba(255,255,255,0.85)';
      x.fillText('Đảm bảo ít nhất 1 thẻ Siêu hiếm', 620, 272);
    });
    if (face === 'top') return texCanvas(1024, 500, 1024, 512, (x, w, h) => {
      drawFoilBg(x, w, h, st.stops);
      if (img) { x.save(); rrect(x, w / 2 - 160, 40, 320, 320, 24); x.clip(); drawCover(x, img, w / 2 - 160, 40, 320, 320, 0.15); x.restore(); }
      rrect(x, w / 2 - 160, 40, 320, 320, 24); x.lineWidth = 6; x.strokeStyle = st.acc; x.stroke();
      glowText(x, C.name, w / 2, 420, `900 56px ${FONT}`, '#fff', st.acc, 22);
      x.font = `700 28px ${FONT}`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(B.name.toUpperCase(), w / 2, 466);
      x.strokeStyle = st.acc; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20);
    });
    if (face === 'lidside') return texCanvas(1024, 100, 1024, 128, (x, w, h) => {
      drawFoilBg(x, w, h, st.stops);
      glowText(x, `${C.name} · ${B.name}`, w / 2, h / 2, `900 42px ${FONT}`, '#fff', st.acc, 10);
    });
    return texCanvas(512, 340, 512, 512, (x, w, h) => { // cạnh bên
      drawFoilBg(x, w, h, [st.back[0], st.back[1], st.back[0]]);
      glowText(x, C.name, w / 2, h / 2 - 20, `900 40px ${FONT}`, '#fff', st.acc, 12);
      x.font = `600 22px ${FONT}`; x.fillStyle = '#fff'; x.textAlign = 'center';
      x.fillText(`${B.count} × ${P.name}`, w / 2, h / 2 + 30);
    });
  },
  // ---- ảnh tĩnh cho cửa hàng / kho (render 1 lần, cache) ----
  _snapR: null,
  snapRenderer() {
    if (this._snapR) return this._snapR;
    const c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;left:-9999px;top:0;width:300px;height:420px';
    document.body.appendChild(c);
    this._snapR = new GLR(c, true);
    this._snapR.packMeshF = this._snapR.mesh(packGeom(1));
    this._snapR.packMeshB = this._snapR.mesh(packGeom(-1));
    return this._snapR;
  },
  // nạp ảnh bìa (kể cả ảnh của pack tự tạo) trước khi vẽ texture
  async need(type) {
    await this.load();
    const P = PACKS[type]; if (!P || this.imgs[P.cover]) return;
    const src = (CARD_BY_ID[P.cover] && CARD_BY_ID[P.cover].img); if (!src) return;
    await new Promise(res => { const im = new Image(); im.onload = () => { this.imgs[P.cover] = im; res(); }; im.onerror = res; im.src = src; });
  },
  forget(type) {
    delete this.snaps[type];
    const P = PACKS[type]; if (P) delete this.imgs[P.cover];
    [this._snapR, typeof Opening !== 'undefined' && Opening.R].forEach(R => { if (R) { R.texCache.delete('f' + type); R.texCache.delete('b' + type); } });
  },
  async packImg(type) {
    if (this.snaps[type]) return this.snaps[type];
    await this.need(type);
    if (!GLR.supported) return '';
    const R = this.snapRenderer();
    const c = R.canvas; c.style.width = '300px'; c.style.height = '440px'; c.width = 300; c.height = 440;
    R.gl.viewport(0, 0, 300, 440);
    const eye = [0, 0, 3.75];
    R.begin(M4.persp(0.5, 300 / 440, 0.1, 50), M4.lookAt(eye, [0, 0, 0], [0, 1, 0]), eye);
    const M = M4.chain(M4.RY(-0.38), M4.RX(0.08));
    const tf = R.texture(() => this.front(type), 'f' + type), tb = R.texture(() => this.back(type), 'b' + type);
    R.draw(R.packMeshF, tf, M, { cull: true, foil: 0.7 });
    R.draw(R.packMeshB, tb, M, { cull: true, foil: 0.4, mirror: true });
    this.snaps[type] = c.toDataURL('image/png');
    return this.snaps[type];
  },
  async boxImg(type) {
    if (this.boxSnaps[type]) return this.boxSnaps[type];
    await this.load();
    if (!GLR.supported) return '';
    const R = this.snapRenderer();
    const c = R.canvas; c.width = 360; c.height = 300;
    R.gl.viewport(0, 0, 360, 300);
    const eye = [1.25, 1.45, 2.9];
    R.begin(M4.persp(0.66, 360 / 300, 0.1, 50), M4.lookAt(eye, [0, 0.05, 0], [0, 1, 0]), eye);
    BoxScene.drawBox(R, type, 0, M4.id());
    this.boxSnaps[type] = c.toDataURL('image/png');
    return this.boxSnaps[type];
  },
};

// ---------- cảnh hộp (dùng chung cho ảnh tĩnh và màn mở hộp) ----------
const BOX_W = 2.0, BOX_H = 0.62, BOX_D = 0.95, LID_H = 0.2;
const BoxScene = {
  meshes(R) {
    if (R.boxM) return R.boxM;
    const base = boxFaces(BOX_W, BOX_H, BOX_D);
    const lid = boxFaces(BOX_W + 0.05, LID_H, BOX_D + 0.05, BOX_H / 2 - LID_H / 2 + 0.03);
    R.boxM = {
      front: R.mesh(base.front), back: R.mesh(base.back), left: R.mesh(base.left), right: R.mesh(base.right), bottom: R.mesh(base.bottom),
      lidTop: R.mesh(lid.top), lidFront: R.mesh(lid.front), lidBack: R.mesh(lid.back), lidLeft: R.mesh(lid.left), lidRight: R.mesh(lid.right),
    };
    if (!R.packMeshF) { R.packMeshF = R.mesh(packGeom(1)); R.packMeshB = R.mesh(packGeom(-1)); }
    return R.boxM;
  },
  // open: 0..1 độ mở nắp; packs: [{x,y,z,alpha}] hoặc null
  drawBox(R, type, open, M, packs) {
    const m = this.meshes(R);
    const tx = f => R.texture(() => PackArt.boxFace(type, f), 'box' + type + f);
    const st = PACK_STYLE[PACKS[BOXES[type].pack].style];
    const inner = [0.07, 0.05, 0.12];
    const o = { inner, foil: 0.35 };
    R.draw(m.front, tx('front'), M, o);
    R.draw(m.back, tx('side'), M, o);
    R.draw(m.left, tx('side'), M, o);
    R.draw(m.right, tx('side'), M, o);
    R.draw(m.bottom, tx('side'), M, { inner, foil: 0 });
    // pack bên trong
    if (packs) {
      const B = BOXES[type];
      const tf = R.texture(() => PackArt.front(B.pack), 'f' + B.pack), tb = R.texture(() => PackArt.back(B.pack), 'b' + B.pack);
      packs.forEach(p => {
        if (p.alpha <= 0) return;
        const PM = M4.chain(M, M4.T(p.x, p.y, p.z), M4.RY(p.ry || 0), M4.RX(p.rx || -0.12), M4.S(0.27));
        R.draw(R.packMeshF, tf, PM, { cull: true, foil: 0.6, alpha: p.alpha });
        R.draw(R.packMeshB, tb, PM, { cull: true, foil: 0.3, mirror: true, alpha: p.alpha });
      });
    }
    // nắp: bản lề ở mép trên phía sau
    const hy = BOX_H / 2 + 0.03, hz = -BOX_D / 2 - 0.025;
    const LM = M4.chain(M, M4.T(0, hy, hz), M4.RX(-open * 1.95), M4.T(0, -hy, -hz));
    const lo = { inner: [0.12, 0.08, 0.2], foil: 0.45 };
    R.draw(m.lidTop, tx('top'), LM, lo);
    R.draw(m.lidFront, tx('lidside'), LM, lo);
    R.draw(m.lidBack, tx('lidside'), LM, lo);
    R.draw(m.lidLeft, tx('lidside'), LM, lo);
    R.draw(m.lidRight, tx('lidside'), LM, lo);
  },
  packSlots(type) {
    const n = BOXES[type].count, perRow = Math.ceil(n / 2), out = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / perRow), col = i % perRow;
      out.push({ x: (col - (perRow - 1) / 2) * 0.3, y: -0.06, z: row ? -0.2 : 0.2, alpha: 1, rx: -0.12 });
    }
    return out;
  },
};
