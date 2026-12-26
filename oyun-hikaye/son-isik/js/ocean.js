// Deniz: her karede hesaplanan yinelenen dalga tayfı, düzlemsel yansıma, dümen suyu.
import * as THREE from 'three';
import { U, GLSL_COMMON, rng } from './util.js';
import { pass, fsMat } from './sky.js';

const NW = 52;
class Waves { constructor(r, size, kmin, kmax, slope, seed) { this.r = r; this.size = size; const R = rng(seed), w = []; let s2 = 0; const wind = .9;
    while (w.length < NW) { const k = kmin * Math.pow(kmax / kmin, (w.length + R()) / NW), th = wind + (R() + R() + R() - 1.5) * 1.5, kx = Math.round(k * Math.cos(th)), kz = Math.round(k * Math.sin(th)); if (!kx && !kz) continue; const K = Math.hypot(kx, kz) * 2 * Math.PI / size, a = Math.pow(K, -1.75) * (.6 + .8 * R()); w.push([kx, kz, a, Math.sqrt(9.81 * K), R() * 6.283]); s2 += a * a * K * K / 2; }
    const g = slope / Math.sqrt(s2); this.a = new Float32Array(NW * 4); this.p = new Float32Array(NW); this.w = w; w.forEach((q, i) => { this.a.set([q[0], q[1], q[2] * g, 0], i * 4); });
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
    this.m = fsMat(`uniform vec4 W[${NW}]; uniform float P[${NW}]; uniform float sz; void main(){ vec2 s=vec2(0.); float h=0.; for(int i=0;i<${NW};i++){ float a=dot(W[i].xy,vUv)*6.2831853+P[i]; float c=cos(a); s+=W[i].xy*W[i].z*c; h+=W[i].z*sin(a); } s*=6.2831853/sz; O=vec4(s,h,dot(s,s)); }`, { W: { value: this.a }, P: { value: this.p }, sz: { value: size } }); }
  update(t) { this.w.forEach((q, i) => { this.p[i] = (q[4] - q[3] * t) % 6.2831853; }); pass(this.r, this.m, this.rt); } }

export class Ocean {
  constructor(r, scale) { this.r = r; this.scale = scale; this.A = new Waves(r, 170, 1, 17, .062, 3); this.B = new Waves(r, 21, 2, 26, .075, 8);
    this.cam = new THREE.PerspectiveCamera(); this.ships = Array.from({ length: 6 }, () => new THREE.Vector4(1e6, 0, 1, 0)); this.shipS = new Float32Array(12);
    this.u = { ...U, wA: { value: this.A.rt.texture }, wB: { value: this.B.rt.texture }, tR: { value: null }, rPV: { value: new THREE.Matrix4() }, ships: { value: this.ships }, shipS: { value: this.shipS }, calm: { value: 1 }, fovK: { value: 1 }, lp: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, lc: { value: [new THREE.Vector3(), new THREE.Vector3()] } };
    const nr = 210, ns = 288, P = [0, 0, 0], I = []; for (let i = 0; i < nr; i++) { const q = .25 * Math.pow(12000 / .25, i / (nr - 1)); for (let j = 0; j < ns; j++) { const a = j / ns * 6.2831853; P.push(Math.cos(a) * q, 0, Math.sin(a) * q); } }
    for (let j = 0; j < ns; j++) I.push(0, 1 + (j + 1) % ns, 1 + j); for (let i = 0; i < nr - 1; i++) for (let j = 0; j < ns; j++) { const a = 1 + i * ns + j, b = 1 + i * ns + (j + 1) % ns, c = a + ns, d = b + ns; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const SH = `uniform vec4 ships[6]; uniform float shipS[12];
      vec3 wake(vec2 p){ vec3 o=vec3(0.); for(int i=0;i<6;i++){ vec4 s=ships[i]; vec2 d=p-s.xy; if(dot(d,d)>1.7e5) continue; float L=shipS[i*2],V=shipS[i*2+1]; vec2 q=vec2(dot(d,s.zw),dot(d,vec2(-s.w,s.z))); float b=L-q.x; if(b<-4.) continue; float az=abs(q.y); float W=L*.19; float hull=smoothstep(1.,-1.,(abs(q.x)-L)); float wd=W*sqrt(max(0.,1.-pow(min(abs(q.x)/L,1.),3.2)));
          float n=N21(p*vec2(.55)+7.)*.55+N21(p*1.7)*.3+N21(p*4.7)*.15; float f=hull*smoothstep(1.7,.0,abs(az-wd-.15))*.62; float arm=wd+max(b,0.)*.17; float x=(az-arm)/(1.1+b*.020); f+=exp(-x*x)*exp(-b/ (L*3.2))*.9*smoothstep(-1.,5.,b); float a=-q.x-L*.92; if(a>0.){ float w=W*.80+a*.055; f+=smoothstep(w,w*.35,az)*exp(-a/(L*4.5))*.74; }
          f*=V; o.x=max(o.x,clamp(f*1.7-(1.-n)*1.05+.12*f,0.,1.)); float k=b*.33-az*.95; float e=exp(-x*x*.35)*exp(-b/(L*5.))*V*smoothstep(0.,8.,b); o.yz+=(s.zw*.7+vec2(-s.w,s.z)*sign(q.y)*.7)*sin(k)*.13*e; } return o; }`;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `uniform sampler2D wA,wB; uniform float calm; varying vec3 vP; varying float vH; void main(){ vec3 p=position; p.xz+=cameraPosition.xz; float d=length(position.xz); float f=smoothstep(420.,40.,d); float h=(texture2D(wA,p.xz/170.).z*f+texture2D(wB,p.xz/21.).z*smoothstep(40.,4.,d))*calm; p.y=h*.20; vH=h*.45; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vP; varying float vH; uniform sampler2D wA,wB,tR; uniform mat4 rPV; uniform float calm,fovK; uniform vec4 lp[2]; uniform vec3 lc[2]; ${GLSL_COMMON} ${SH}
      void main(){ vec2 p=vP.xz; vec3 V=cameraPosition-vP; float d=length(V); V/=d;
        vec4 a=texture2D(wA,p/170.),b=texture2D(wB,p/21.),c=texture2D(wB,mat2(.8,.6,-.6,.8)*p/5.3+.3*texture2D(wA,p/61.).xy); vec4 a2=texture2D(wA,mat2(.62,-.785,.785,.62)*p/271.+.4),b2=texture2D(wB,mat2(.37,.93,-.93,.37)*p/33.7); float ma=N21(p*.011+3.),mb=N21(p*.045+9.); a=mix(a,a2*vec4(1.25,1.25,1.,1.5),smoothstep(.25,.75,ma)); b=mix(b,b2*vec4(1.2,1.2,1.,1.44),smoothstep(.25,.75,mb)); float fc=smoothstep(120.,8.,d)*.85; vec2 sl=(a.xy+b.xy+c.xy*fc)*calm; float var=(max(a.w-dot(a.xy,a.xy),0.)+max(b.w-dot(b.xy,b.xy),0.)+max(c.w-dot(c.xy,c.xy),0.)*fc)*calm*calm; float gust=.7+.6*N21(p*.006+uT*.02); sl*=gust; var=var*gust*gust+.0004;
        vec3 wk=wake(p); sl+=wk.yz; vec3 N=normalize(vec3(-sl.x,1.,-sl.y)); float nv=max(dot(N,V),.02); float F=.02+.98*pow(1.-nv,5.)/(1.+18.*var); F=clamp(F,0.,1.);
        vec4 q=rPV*vec4(vP.x,0.,vP.z,1.); vec2 uv=q.xy/q.w*.5+.5; vec2 fw=-normalize(V.xz+1e-5), rt=vec2(-fw.y,fw.x); vec2 of=vec2(-dot(sl,rt)*.55,dot(sl,fw)*1.05)*fovK*min(1.,14./sqrt(d+60.)+.25); float sp=sqrt(var)*fovK*1.5; float j=H21(gl_FragCoord.xy+fract(uT)*61.);
        vec3 R=vec3(0.); for(int i=0;i<5;i++){ float k=(float(i)+j)/5.*2.-1.; vec2 w=uv+of+vec2(k*sp*.18*(H11(float(i)+j)-.5),(k*.9+.35)*sp); R+=min(texture2D(tR,clamp(w,.002,.998)).rgb,vec3(14.)); } R/=5.;
        vec3 body=(vec3(.004,.020,.026)+vec3(.007,.036,.040)*clamp(.35+vH*1.1,0.,1.))*(uAmb*2.2+uKeyCol*.10*max(uKeyDir.y+.1,0.)); vec3 H=normalize(V+uKeyDir); vec3 Hs=normalize(H); float sss=pow(max(dot(-V,uKeyDir),0.),4.)*max(vH+.25,0.); body+=uKeyCol*vec3(.010,.044,.040)*sss*.5;
        vec3 col=mix(body,R,F);
        float al=2.*var+.0006; vec2 hs=H.xz/max(H.y,.05)+sl; float D=exp(-dot(hs,hs)/al)/(3.14159*al*pow(max(H.y,.1),4.)); float Fh=.02+.98*pow(1.-max(dot(H,V),0.),5.); col+=uKeyCol*min(D*Fh*.25/max(nv,.12),40.)*step(0.,uKeyDir.y+.02);
        vec3 fcol=vec3(.86,.90,.92)*(uAmb*1.5+uKeyCol*(.10+.32*max(uKeyDir.y,0.))); for(int i=0;i<2;i++){ vec3 l=lp[i].xyz-vP; float r2=dot(l,l); vec3 li=lc[i]/(r2+2.); fcol+=li*max(l.y,0.)/sqrt(r2)*.9; vec3 h=normalize(normalize(l)+V); vec2 g=h.xz/max(h.y,.05)+sl; col+=li*exp(-dot(g,g)/(al+.002))/(al+.002)*.02; }
        float cr=smoothstep(.24,.46,length(a.xy+b.xy)*gust-.12+.25*max(vH,0.))*smoothstep(260.,30.,d)*calm*.0; col=mix(col,fcol,clamp(wk.x+cr,0.,1.)*(.38+.60*N21(p*2.1+uT*.3)*(.55+.9*N21(p*6.3))));
        gl_FragColor=vec4(aerial(col,vP),1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; }
  size(w, h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * this.scale)), Math.max(1, Math.round(h * this.scale)), { type: THREE.HalfFloatType, samples: 2 }); this.u.tR.value = this.rt.texture; }
  update(t) { this.A.update(t); this.B.update(t); }
  reflect(scene, camera, hide) { const c = this.cam; c.fov = camera.fov; c.aspect = camera.aspect; c.near = Math.max(camera.near, .3); c.far = camera.far; c.updateProjectionMatrix(); const p = camera.getWorldPosition(new THREE.Vector3()), d = camera.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    c.position.set(p.x, -p.y, p.z); c.up.set(up.x, -up.y, up.z).negate(); c.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); c.updateMatrixWorld(); this.u.fovK.value = 1 / (2 * Math.tan(camera.fov * Math.PI / 360));
    this.u.rPV.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); hide.forEach(o => { o.userData.v = o.visible; o.visible = false; }); this.mesh.visible = false; U.uMirror.value = 1; const au = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(scene, c); this.r.shadowMap.autoUpdate = au; U.uMirror.value = 0; this.mesh.visible = true; hide.forEach(o => { o.visible = o.userData.v; }); }
}
