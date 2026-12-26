// Ortak araçlar: rastgelelik, gürültü, anahtar kare eğrileri, geometri kiti, ortak malzeme.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function n2(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), f), mix(h2(i, j + 1), h2(i + 1, j + 1), f), g); }
export function fbm(x, y, o = 4) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); n += a; a *= .5; const t = x * 1.6 + y * 1.2; y = -x * 1.2 + y * 1.6; x = t + 3.1; } return s / n; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Anahtar kareler: düzgün olmayan aralıklı Hermite (C1). v sayı ya da dizi.
export function keys(K) {
  const T = K.map(k => k[0]), V = K.map(k => Array.isArray(k[1]) ? k[1] : [k[1]]), one = !Array.isArray(K[0][1]), n = T.length, D = V[0].length;
  const M = V.map((v, i) => v.map((_, d) => { if (i === 0 || i === n - 1) return 0; const a = (V[i][d] - V[i - 1][d]) / (T[i] - T[i - 1]), b = (V[i + 1][d] - V[i][d]) / (T[i + 1] - T[i]); const w = (T[i] - T[i - 1]) / (T[i + 1] - T[i - 1]); return a * (1 - w) + b * w; }));
  return t => { let i = 0; if (t <= T[0]) return one ? V[0][0] : V[0].slice(); if (t >= T[n - 1]) return one ? V[n - 1][0] : V[n - 1].slice(); while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x, a = 2 * x3 - 3 * x2 + 1, b = x3 - 2 * x2 + x, c = -2 * x3 + 3 * x2, e = x3 - x2; const o = new Array(D);
    for (let d = 0; d < D; d++) o[d] = a * V[i][d] + b * h * M[i][d] + c * V[i + 1][d] + e * h * M[i + 1][d]; return one ? o[0] : o; };
}
// Basamaksız doğrusal/yumuşak anahtar (taşma yapmaz)
export function ramp(K) { return t => { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return mix(K[i][1], K[i + 1][1], ss(K[i][0], K[i + 1][0], t)); return K[K.length - 1][1]; }; }

// ---------- bütün malzemelerin paylaştığı değerler ----------
const v3 = (...a) => new THREE.Vector3(...a);
export const U = {
  uT: { value: 0 }, uSky: { value: null }, uSunDir: { value: v3(0, 1, 0) }, uSunCol: { value: v3(1, 1, 1) }, uMoonDir: { value: v3(-.20, .36, -.90).normalize() }, uKeyDir: { value: v3(0, 1, 0) }, uKeyCol: { value: v3(1, 1, 1) },
  uAmb: { value: v3(.2, .3, .5) }, uNight: { value: 0 }, uLit: { value: 0 }, uSnow: { value: 0 }, uFogD: { value: .00022 }, uFogH: { value: 180 }, uGlow: { value: v3(0, 0, 0) }, uMirror: { value: 0 }, uHero: { value: 0 },
};
export const GLSL_COMMON = `
uniform float uT,uNight,uLit,uSnow,uFogD,uFogH,uMirror,uHero; uniform sampler2D uSky; uniform vec3 uSunDir,uSunCol,uMoonDir,uKeyDir,uKeyCol,uAmb,uGlow;
float H11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float H21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float H31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float N21(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(H21(i),H21(i+vec2(1,0)),f.x),mix(H21(i+vec2(0,1)),H21(i+vec2(1,1)),f.x),f.y); }
vec3 skyTex(vec3 d){ float e=asin(clamp(d.y,-1.,1.))/1.5707963; return texture2D(uSky,vec2(atan(d.z,d.x)/6.2831853+.5,.5+.5*sign(e)*sqrt(abs(e)))).rgb; }
vec3 aerial(vec3 c,vec3 wp){ vec3 V=wp-cameraPosition; float d=length(V)+1e-4; float ry=V.y/d; ry=abs(ry)<1e-3?1e-3:ry; float b=1./uFogH;
  float od=uFogD*exp(-max(cameraPosition.y,0.)*b)*(1.-exp(-clamp(d*ry*b,-20.,20.)))/(ry*b); vec3 T=exp(-max(od,0.)*vec3(.82,1.,1.22));
  vec3 dir=normalize(vec3(V.x,max(abs(V.y)*.25,.035*d),V.z)); vec3 f=skyTex(dir)+uGlow; return c*T+f*(1.-T); }
`;
export function std(opt, hook = {}, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, ...opt });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, extra);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN,vLP; varying float vSeed; uniform float uT; attribute float aK; varying float vK; ${hook.vpars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvK=aK; ${hook.vbegin || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 q=vec4(transformed,1.); vec3 nn=objectNormal; vLP=transformed; vSeed=0.;\n#ifdef USE_INSTANCING\n vLP=transformed*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453); q=instanceMatrix*q; mat3 im=mat3(instanceMatrix); nn/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])); nn=im*nn;\n#endif\n vWP=(modelMatrix*q).xyz; vWN=normalize(mat3(modelMatrix)*nn); ${hook.vend || ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN,vLP; varying float vSeed,vK; ${GLSL_COMMON} float gSnow=0.; ${hook.fpars || ''}`)
      .replace('#include <clipping_planes_fragment>', `if(uMirror>.5&&vWP.y<-.4) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 gE=vec3(0.); float gR=roughness; float gA=1.; float gK=1.; ${hook.color || ''}
        ${hook.nosnow ? '' : `{ float up=normalize(vWN).y; gSnow=uSnow*gK*smoothstep(.42,.72,up+.16*(N21(vWP.xz*1.7)-.5)+.10*(N21(vWP.xz*6.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.93),gSnow); gE*=1.-gSnow; }`}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(gR,.75,gSnow);')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gA; reflectedLight.directDiffuse*=mix(1.,gA,.4); ${hook.light || ''}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${hook.post || ''}\ngl_FragColor.rgb=aerial(gl_FragColor.rgb,vWP);`)
      .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => JSON.stringify(hook) + JSON.stringify(opt); return m;
}

// ---------- geometri kiti: renkli parçaları tek örgüde toplar ----------
// aK türleri: 0 mat, 1 ışıklı cam (gemi/kule), 2 aşağıdan aydınlanan taş, 3 lamba, 4 metal, 5 ahşap kaplama, 6 kiremit, 7 karanlık cam
export class Kit {
  constructor() { this.g = []; }
  add(geo, color, k = 0, m) { let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); if (!g.attributes.normal) g.computeVertexNormals();
    if (m && m.determinant() < 0) { const p = g.attributes.position.array, q = g.attributes.normal.array; for (let i = 0; i < p.length; i += 9) for (const a of [p, q]) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } }
    const n = g.attributes.position.count, c = new THREE.Color(color), C = new Float32Array(n * 3), A = new Float32Array(n).fill(k); for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(A, 1)); this.g.push(g); return this; }
  mat(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? v3(...s) : v3(s, s, s)); }
  box(w, h, d, x, y, z, c, k = 0, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, k, this.mat(x, y, z, ry, rx, rz)); }
  cyl(r1, r2, h, x, y, z, c, k = 0, seg = 16, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), c, k, this.mat(x, y, z, 0, rx, rz)); }
  lathe(pts, x, y, z, c, k = 0, seg = 32) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), c, k, this.mat(x, y, z)); }
  rod(a, b, r, c, k = 0, seg = 6) { const A = v3(...a), B = v3(...b), d = B.clone().sub(A), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()); return this.add(new THREE.CylinderGeometry(r, r, L, seg, 1), c, k, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, v3(1, 1, 1))); }
  tube(pts, r, c, k = 0, seg = 6, n = 40) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p))), n, r, seg), c, k); }
  dome(r, x, y, z, c, k = 0, sy = 1, seg = 36) { return this.add(new THREE.SphereGeometry(r, seg, 14, 0, Math.PI * 2, 0, Math.PI / 2), c, k, this.mat(x, y, z, 0, 0, 0, [1, sy, 1])); }
  prism(w, h, d, x, y, z, c, k = 0, ry = 0) { // beşik çatı, sırtı z boyunca
    const a = w / 2, b = d / 2, P = [[-a, 0, -b], [a, 0, -b], [0, h, -b], [-a, 0, b], [a, 0, b], [0, h, b]], F = k === 6 ? [[0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4]] : [[0, 2, 1], [3, 4, 5], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4], [0, 1, 4], [0, 4, 3]], o = []; for (const f of F) for (const i of f) o.push(...P[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return this.add(g, c, k, this.mat(x, y, z, ry)); }
  build() { const g = mergeGeometries(this.g, false); this.g = []; g.computeBoundingSphere(); return g; }
}
export const needK = g => { if (!g.attributes.aK) g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };

// ---------- işaretli uzaklık alanından pürüzsüz örgü (surface nets) ----------
export function meshSDF(f, lo, hi, step, colorAt) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const P = [], N = [], C = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const c = []; let m = 0; for (let q = 0; q < 8; q++) { const v = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(v); if (v < 0) m |= 1 << q; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, e = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); e++; }
    x = lo[0] + (i + x / e) * step; y = lo[1] + (j + y / e) * step; z = lo[2] + (k + z / e) * step; id[at(i, j, k)] = P.length / 3; P.push(x, y, z); const h = step * .5; let a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), d = f(x, y, z + h) - f(x, y, z - h); const l = Math.hypot(a, b, d) || 1; N.push(a / l, b / l, d / l); C.push(...colorAt(x, y, z)); }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[at(i, j, k)] < 0; const Q = (b, p, q, r, s) => { if (a === b) return; const w = [p, q, r, s].map(x => id[x]); if (w.some(x => x < 0)) return; if (a) I.push(w[0], w[1], w[2], w[0], w[2], w[3]); else I.push(w[0], w[2], w[1], w[0], w[3], w[2]); };
    Q(V[at(i + 1, j, k)] < 0, at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k)); Q(V[at(i, j + 1, k)] < 0, at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1)); Q(V[at(i, j, k + 1)] < 0, at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return needK(g);
}
export const S = { // uzaklık alanı parçaları
  ell: (x, y, z, a, b, c) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; },
  cap: (x, y, z, A, B, r, r2 = r) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mix(r, r2, h); },
  smin: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
  box: (x, y, z, a, b, c, r = 0) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r; },
};
