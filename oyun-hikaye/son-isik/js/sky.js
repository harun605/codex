// Atmosfer (tek saçılım + ozon), gök kubbesi, hacimsel bulutlar.
import * as THREE from 'three';
import { U, GLSL_COMMON, clamp, mix, rng } from './util.js';

const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scn = new THREE.Scene(), quad = new THREE.Mesh(TRI); quad.frustumCulled = false; scn.add(quad);
export function pass(r, mat, target) { quad.material = mat; r.setRenderTarget(target); r.render(scn, cam); }
export const FSV = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const fsMat = (fs, uniforms, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSV, fragmentShader: `precision highp float; precision highp sampler3D; in vec2 vUv; out vec4 O;\n${fs}`, uniforms, depthTest: false, depthWrite: false, ...o });

// ---------- atmosfer: aynı hesap hem GLSL hem JS'te ----------
const RP = 6360, RA = 6420, BR = [5.8e-3, 13.5e-3, 33.1e-3], BM = 5.5e-3, BO = [.65e-3, 1.88e-3, .085e-3];
const ATM = `
const float RP=6360.,RA=6420.; const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3),BO=vec3(.65e-3,1.88e-3,.085e-3); const float BM=5.5e-3;
float sph(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; return h<0.?-1.:-b+sqrt(h); }
vec3 dens(float h){ return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.)); }
vec3 ext(vec3 od){ return exp(-(BR*od.x+BM*1.1*od.y+BO*od.z)); }
vec3 odTo(vec3 p,vec3 l){ float t=sph(p,l,RA)/6.; vec3 s=vec3(0.); for(int i=0;i<6;i++){ vec3 q=p+l*(float(i)+.5)*t; float h=length(q)-RP; if(h<-1.) return vec3(1e4); s+=dens(max(h,0.)); } return s*t; }
vec3 atmo(vec3 rd,vec3 sd,float I){ vec3 ro=vec3(0.,RP+.25,0.); rd.y=max(rd.y,.0015); rd=normalize(rd); float T=sph(ro,rd,RA); float mu=dot(rd,sd); vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.);
 for(int i=0;i<24;i++){ float a=float(i)/24.,b=(float(i)+1.)/24.; a*=a; b*=b; float dt=(b-a)*T; vec3 p=ro+rd*(a+b)*.5*T; vec3 d=dens(length(p)-RP)*dt; od+=d; vec3 t=ext(od+odTo(p,sd)); R+=t*d.x; M+=t*d.y; }
 float pr=.0597*(1.+mu*mu), g=.80, pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)); return I*(R*BR*pr+M*BM*pm)+I*(R*BR*.022+M*BM*.010); }`;
const dens = h => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
const ext = o => BR.map((b, i) => Math.exp(-(b * o[0] + BM * 1.1 * o[1] + BO[i] * o[2])));
export function sunT(y, alt = 0) { const p = [0, RP + .25 + alt], l = [Math.sqrt(Math.max(0, 1 - y * y)), y], b = p[1] * l[1], t = (-b + Math.sqrt(b * b - p[1] * p[1] + RA * RA)) / 24, o = [0, 0, 0]; for (let i = 0; i < 24; i++) { const k = (i + .5) * t, h = Math.hypot(l[0] * k, p[1] + l[1] * k) - RP; if (h < -.6) return [0, 0, 0]; dens(Math.max(h, 0)).forEach((d, j) => o[j] += d * t); } return ext(o); }

export class Sky {
  constructor(r, q) {
    this.r = r; this.rt = new THREE.WebGLRenderTarget(384, 256, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false }); U.uSky.value = this.rt.texture;
    this.uI = { sd: { value: new THREE.Vector3() }, md: U.uMoonDir, nI: { value: 1 }, glow: { value: new THREE.Vector3() } };
    this.bake = fsMat(`uniform vec3 sd,md,glow; uniform float nI; ${ATM}
      void main(){ float az=(vUv.x-.5)*6.2831853,v=vUv.y*2.-1.; float e=sign(v)*v*v*1.5707963; vec3 d=vec3(cos(az)*cos(e),sin(e),sin(az)*cos(e)); vec3 c=atmo(d,sd,24.); c+=atmo(d,md,.075*nI)+vec3(.0010,.0017,.0040)*nI*(.6+.8*exp(-max(d.y,0.)*3.)); c+=glow*exp(-max(d.y,0.)*7.); if(d.y<0.) c*=mix(1.,.55,smoothstep(0.,-.3,d.y)); O=vec4(c,1.); }`, this.uI);
    // kubbe: güneş diski, hilal, yıldızlar
    const g = new THREE.SphereGeometry(1, 48, 32); this.dome = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true,
      vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vD; ${GLSL_COMMON}
      float stars(vec3 d,float s,float th){ vec3 p=d*s,i=floor(p); float h=H31(i); if(h<th) return 0.; vec3 o=vec3(H31(i+7.),H31(i+13.),H31(i+19.))*.6+.2; float r=length(p-i-o); float tw=.75+.25*sin(uT*(2.+6.*H31(i+3.))+h*90.); return exp(-r*r*70.)*pow(H31(i+31.),5.)*tw; }
      void main(){ vec3 d=normalize(vD); vec3 c=skyTex(d); float mu=dot(d,uSunDir); c+=uSunCol*(smoothstep(.99988,.99993,mu)*22.+pow(max(mu,0.),1600.)*.7);
        float up=smoothstep(-.02,.22,d.y)*uNight; if(up>0.){ vec3 ax=normalize(vec3(.35,.55,.75)); float b=dot(d,ax); float mw=exp(-b*b*16.); float nz=N21(d.xz*7.+d.y*3.)*.6+N21(d.zy*17.)*.4;
          c+=up*(vec3(.85,.92,1.)*(stars(d,170.,.955)*1.5+stars(d,95.,.965)*3.+stars(d,320.,.90-.12*mw)*.45)+vec3(.010,.0105,.016)*mw*smoothstep(.25,.85,nz)*1.3); }
        // ay: hilal, küre gölgelemesi
        vec3 mr=normalize(cross(vec3(0,1,0),uMoonDir)),mu2=cross(uMoonDir,mr); vec2 q=vec2(dot(d,mr),dot(d,mu2))/.0235; float md=dot(d,uMoonDir); if(md>.9){ float r2=dot(q,q); if(r2<1.){ vec3 n=vec3(q,sqrt(1.-r2)); float l=max(dot(n,normalize(vec3(-.80,-.30,-.10))),0.); float cr=.75+.35*N21(q*4.+3.)*N21(q*9.); c=mix(c,vec3(1.,.93,.80)*(l*1.9*cr+.012),smoothstep(1.,.96,r2)*max(uNight,.25)); } c+=uNight*(vec3(.09,.10,.13)*pow(md,900.)+vec3(.018,.022,.034)*pow(md,60.)); }
        gl_FragColor=vec4(c,1.); }` })); this.dome.frustumCulled = false; this.dome.renderOrder = 5;
    this.noise = this.make3D(64);
  }
  make3D(N) { // yinelenen perlin-worley: r biçim, g ayrıntı
    const R = rng(5), lat = f => { const a = new Float32Array(f * f * f); for (let i = 0; i < a.length; i++) a[i] = R(); return a; }, pts = f => { const a = new Float32Array(f * f * f * 3); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
    const L = [4, 8, 16, 32].map(f => [f, lat(f)]), W = [4, 8, 16].map(f => [f, pts(f)]), s = x => x * x * (3 - 2 * x);
    const val = ([f, a], x, y, z) => { x *= f; y *= f; z *= f; const i = x | 0, j = y | 0, k = z | 0, u = s(x - i), v = s(y - j), w = s(z - k), g = (p, q, r) => a[(p % f) + f * ((q % f) + f * (r % f))]; return mix(mix(mix(g(i, j, k), g(i + 1, j, k), u), mix(g(i, j + 1, k), g(i + 1, j + 1, k), u), v), mix(mix(g(i, j, k + 1), g(i + 1, j, k + 1), u), mix(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), u), v), w); };
    const wor = ([f, a], x, y, z) => { x *= f; y *= f; z *= f; const i = x | 0, j = y | 0, k = z | 0; let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const p = i + e, q = j + b, r = k + c, n = 3 * (((p + f) % f) + f * (((q + f) % f) + f * ((r + f) % f))), dx = p + a[n] - x, dy = q + a[n + 1] - y, dz = r + a[n + 2] - z; m = Math.min(m, dx * dx + dy * dy + dz * dz); } return 1 - Math.min(1, Math.sqrt(m)); };
    const D = new Uint8Array(N * N * N * 2); let o = 0; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, z = k / N; const p = val(L[0], x, y, z) * .5 + val(L[1], x, y, z) * .3 + val(L[2], x, y, z) * .2, w = wor(W[0], x, y, z) * .65 + wor(W[1], x, y, z) * .35; D[o++] = clamp(p * .55 + w * .55) * 255; D[o++] = clamp(wor(W[1], x, y, z) * .5 + wor(W[2], x, y, z) * .35 + val(L[3], x, y, z) * .2) * 255; }
    const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
  update(glow) { this.uI.sd.value.copy(U.uSunDir.value); this.uI.nI.value = .25 + .75 * U.uNight.value; this.uI.glow.value.copy(glow); pass(this.r, this.bake, this.rt); }
}

export class Clouds {
  constructor(r, sky, scale) { this.r = r; this.scale = scale; this.i = 0; this.frame = 0;
    this.u = { ...U, tN: { value: sky.noise }, tD: { value: null }, tH: { value: null }, iPV: { value: new THREE.Matrix4() }, pPV: { value: new THREE.Matrix4() }, cp: { value: new THREE.Vector3() }, cov: { value: .5 }, dn: { value: 1 }, fr: { value: 0 }, hist: { value: 0 }, cGlow: { value: new THREE.Vector3() }, cAmb: { value: new THREE.Vector3() }, res: { value: new THREE.Vector2() } };
    this.m = fsMat(`#define cameraPosition cp\n#define texture2D texture\nuniform vec3 cp; uniform sampler3D tN; uniform sampler2D tD,tH; uniform mat4 iPV,pPV; uniform float cov,dn,fr,hist; uniform vec3 cGlow,cAmb; uniform vec2 res; ${GLSL_COMMON.replace(/uniform vec3 uSunDir/, 'uniform vec3 uSunDir')}
      const float Y0=430.,Y1=700.;
      float den(vec3 p,bool det){ float h=(p.y-Y0)/(Y1-Y0); if(h<0.||h>1.) return 0.; vec3 q=p+vec3(uT*5.,0.,uT*3.); float tp=clamp((texture(tN,vec3(q.x*.00046,.81,q.z*.00046)).r-.28)*2.1,.30,1.); h/=tp; if(h>1.) return 0.; float big=texture(tN,vec3(q.xz*.00016,.37).xzy).r; float c=cov+(big-.5)*.55; float s=texture(tN,q*vec3(.00085,.0013,.00085)).r; float pr=smoothstep(0.,.16,h)*smoothstep(1.,.45,h); float d=s*pr-(1.-c); if(d<=0.) return 0.; if(det) d-=(1.-texture(tN,q*.0052).g)*.16*(1.-h*.4); return max(d,0.)*3.2; }
      float hg(float m,float g){ return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5); }
      void main(){ vec4 a=iPV*vec4(vUv*2.-1.,1.,1.); vec3 rd=normalize(a.xyz/a.w-cp); float z=texture(tD,vUv).r; float tm=20000.; if(z<1.){ vec4 b=iPV*vec4(vUv*2.-1.,z*2.-1.,1.); tm=length(b.xyz/b.w-cp); }
        float ya=(Y0-cp.y)/rd.y,yb=(Y1-cp.y)/rd.y; float t0=max(0.,min(ya,yb)),t1=min(max(ya,yb),min(tm,18000.)); if(abs(rd.y)<1e-4){ t0=(cp.y>Y0&&cp.y<Y1)?0.:1e5; t1=min(tm,18000.); }
        vec4 o=vec4(0.,0.,0.,1.); float dd=0.,dw=0.;
        if(t1>t0){ float mu=dot(rd,uKeyDir); float ph=mix(hg(mu,.72),hg(mu,-.15),.45)*4.2+.16; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+fr*.61803399); float L=t1-t0;
          for(int i=0;i<44;i++){ float x0=(float(i)+j)/44.; float ne=mix(1.,2.3,clamp(L/4000.,0.,1.)); float t=t0+L*pow(x0,ne); float dt=L/44.*ne*pow(x0,ne-1.); vec3 p=cp+rd*t; float d=den(p,t<4200.)*dn*smoothstep(18000.,9000.,t); if(d>.001){ float s=0.; for(int q=1;q<=4;q++) s+=den(p+uKeyDir*float(q*q)*13.,false)*float(2*q-1)*13.; s*=dn; float h=clamp((p.y-Y0)/(Y1-Y0),0.,1.);
              vec3 l=uKeyCol*ph*(exp(-s*.020)+.38*exp(-s*.0055))*(1.-.55*exp(-d*22.))+cAmb*(.35+.75*h)+cGlow*exp(-h*3.2); float al=1.-exp(-d*dt*.026); vec3 c=mix(skyTex(normalize(vec3(rd.x,.03,rd.z)))*.9,aerial(l,p),exp(-t*7e-5)); o.rgb+=o.a*al*c; dd+=o.a*al*t; dw+=o.a*al; o.a*=1.-al; if(o.a<.01) break; } } }
        float D=dw>0.?dd/dw:3000.; vec4 pp=pPV*vec4(cp+rd*D,1.); vec2 pu=pp.xy/pp.w*.5+.5; if(hist>0.&&pp.w>0.&&all(greaterThan(pu,vec2(0.)))&&all(lessThan(pu,vec2(1.)))){ vec4 H=texture(tH,pu); o=mix(o,H,clamp(hist-abs(H.a-o.a)*.5,0.,.95)); } O=o; }`, this.u); }
  size(w, h) { this.rts?.forEach(r => r.dispose()); w = Math.max(1, Math.round(w * this.scale)); h = Math.max(1, Math.round(h * this.scale)); this.rts = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false })); this.u.res.value.set(w, h); this.frame = 0; }
  render(camera, depth, still) { const u = this.u, pv = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.iPV.value.copy(pv).invert(); u.cp.value.setFromMatrixPosition(camera.matrixWorld); u.tD.value = depth; u.tH.value = this.rts[this.i].texture; u.fr.value = this.frame % 64; u.hist.value = this.frame === 0 ? 0 : still ? .9 : .86; this.i ^= 1; pass(this.r, this.m, this.rts[this.i]); u.pPV.value.copy(pv); this.frame++; return this.rts[this.i].texture; }
}
