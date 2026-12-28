// 站立的胖乎乎毛绒猫 (头和毛发来自 momson_3d): SDF 建模 -> surface nets 网格 -> CPU 蒙皮 + IK -> 多层壳毛发 (shell fur)
import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- SDF 基元: 每个基元属于一根骨头
const ell = (bone, c, r) => ({ bone, f: (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; const k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; } });
const cap = (bone, a, b, ra, rb, sz = 1) => ({ bone, f: (x, y, z) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / sz; const px = x - a[0], py = y - a[1], pz = (z - a[2]) / sz; const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return (Math.hypot(px - bx * h, py - by * h, pz - bz * h) - lerp(ra, rb, h)) * (sz < 1 ? 0.75 : 1); } });
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

function build(prims, k, lo, hi, cell, nb, cut) {
  const sdf = (x, y, z) => { let d = 9; for (const p of prims) d = smin(d, p.f(x, y, z), p.k || k); return cut ? Math.max(d, -cut(x, y, z)) : d; };
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz), id = (i, j, l) => i + nx * (j + ny * l);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[id(i, j, l)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + l * cell);
  const vi = new Int32Array(g.length).fill(-1), P = [], I = [];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = v; const b = a.slice(); b[ax] = 1;
      const da = g[id(i + a[0], j + a[1], l + a[2])], db = g[id(i + b[0], j + b[1], l + b[2])];
      if ((da < 0) !== (db < 0)) { const t = da / (da - db); c++; x += lerp(a[0], b[0], t); y += lerp(a[1], b[1], t); z += lerp(a[2], b[2], t); }
    }
    if (c) { vi[id(i, j, l)] = P.length / 3; P.push(lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (l + z / c) * cell); }
  }
  const st = [1, nx, nx * ny];
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let ax = 0; ax < 3; ax++) {
    const o = id(i, j, l), a = g[o] < 0, b = g[o + st[ax]] < 0; if (a === b) continue;
    const s1 = st[(ax + 1) % 3], s2 = st[(ax + 2) % 3], q = [vi[o], vi[o - s1], vi[o - s1 - s2], vi[o - s2]];
    if (a) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const N = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(N * 3), ao = new Float32Array(N), wi = new Uint8Array(N * 4), ww = new Float32Array(N * 4);
  const e = 0.012;
  for (let v = 0; v < N; v++) {
    let [x, y, z] = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], gx, gy, gz;
    for (let it = 0; it < 2; it++) {
      gx = sdf(x + e, y, z) - sdf(x - e, y, z); gy = sdf(x, y + e, z) - sdf(x, y - e, z); gz = sdf(x, y, z + e) - sdf(x, y, z - e);
      const L = Math.hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L;
      if (!it) { const d = clamp(sdf(x, y, z), -cell / 2, cell / 2) * 0.8; x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    pos.set([x, y, z], v * 3); nor.set([gx, gy, gz], v * 3);
    ao[v] = clamp(0.35 * sdf(x + gx * .12, y + gy * .12, z + gz * .12) / .12 + 0.65 * sdf(x + gx * .4, y + gy * .4, z + gz * .4) / .4);
    const bd = new Array(nb).fill(9); for (const p of prims) bd[p.bone] = Math.min(bd[p.bone], p.f(x, y, z));
    const m = Math.min(...bd), w = bd.map((d, b) => [Math.exp(-(d - m) / 0.055), b]).sort((a, b) => b[0] - a[0]).slice(0, 4); const s = w.reduce((a, b) => a + b[0], 0);
    w.forEach((q, c) => { wi[v * 4 + c] = q[1]; ww[v * 4 + c] = q[0] / s; });
  }
  return { pos, nor, ao, wi, ww, idx: new Uint32Array(I), N };
}

// ---------------- 身体骨骼 (静止姿势: 站立, 手臂斜伸)
const B = { hips: 0, chest: 1, LR: 2, LL: 4, AR: 6, AL: 9, tail: 12 }, NT = 8;   // R=+x L=-x; 腿 2 节, 臂 3 节
const legJ = s => [V(s * .40, .62, .0), V(s * .42, .17, .04)];
const armJ = s => [V(s * .44, 1.84, .06), V(s * .84, 1.54, .12), V(s * 1.17, 1.26, .2)];
const tailP = i => V(0, .62, -.62 - i * 0.21);
let BODY, HEAD;
function geoms() {
  const a = v => [v.x, v.y, v.z], pr = [
    ell(B.hips, [0, .92, -.04], [.80, .72, .72]), ell(B.hips, [0, 1.16, .10], [.74, .70, .70]),
    ell(B.chest, [0, 1.66, .02], [.60, .62, .54]), { ...cap(B.chest, [0, 1.95, .02], [0, 2.38, .06], .46, .42) },
  ];
  for (const s of [1, -1]) {
    const L = s > 0 ? B.LR : B.LL, A = s > 0 ? B.AR : B.AL, [p, q] = legJ(s).map(a), [u, v, w] = armJ(s).map(a);
    pr.push({ ...cap(L, p, q, .33, .22), k: .22 }, { ...ell(L + 1, [q[0], .15, q[2] + .13], [.225, .155, .31]), k: .1 });
    for (const t of [-1, 0, 1]) pr.push({ ...ell(L + 1, [q[0] + t * .125, .125, q[2] + .37 - Math.abs(t) * .04], [.082, .11, .11]), k: .035 });
    pr.push({ ...cap(A, u, v, .245, .205), k: .16 }, { ...cap(A + 1, v, w, .20, .165), k: .1 }, { ...ell(A + 2, [w[0] + s * .07, w[1] - .06, w[2] + .02], [.19, .175, .175]), k: .1 });
    for (const t of [-1, 0, 1]) pr.push({ ...ell(A + 2, [w[0] + s * (.19 - Math.abs(t) * .02), w[1] - .15 + Math.abs(t) * .01, w[2] + .02 + t * .1], [.075, .075, .066]), k: .035 });
  }
  for (let i = 0; i < NT; i++) pr.push({ ...cap(B.tail + i, a(tailP(i)), a(tailP(i + 1)), .15 - i * .003, .147 - i * .003), k: .1 });
  BODY = build(pr, .28, [-1.6, -.08, -2.6], [1.6, 2.95, 1.02], .036, B.tail + NT);
  // 头 (原点=头中心): 0 头骨 1 右耳 2 左耳 3 下巴
  const h = [ell(0, [0, .06, 0], [.57, .485, .47]), ell(0, [.29, -.14, .09], [.33, .30, .33]), ell(0, [-.29, -.14, .09], [.33, .30, .33]),
    { ...ell(0, [.088, -.165, .43], [.135, .105, .115]), k: .1 }, { ...ell(0, [-.088, -.165, .43], [.135, .105, .115]), k: .1 },
    { ...cap(0, [0, .06, .4], [0, -.07, .5], .075, .055), k: .14 }, { ...ell(3, [0, -.285, .34], [.15, .095, .14]), k: .1 }];
  for (const s of [1, -1]) h.push({ ...cap(s > 0 ? 1 : 2, [s * .35, .34, .02], [s * .48, .70, -.02], .22, .035, .5), k: .1 });
  const cut = (x, y, z) => { const c = cap(0, [.36, .37, .15], [.465, .62, .055], .125, .012, .7); return c.f(Math.abs(x), y, z); };
  HEAD = build(h, .2, [-.8, -.62, -.62], [.8, .95, .7], .021, 4, cut);
}

// ---------------- 毛发噪声 3D 纹理 (可平铺 worley: r=到毛芯距离, g=每根毛随机值)
let furTex;
function makeFurTex() {
  const n = 96, c = 24, r = rng(5), pts = []; for (let i = 0; i < c ** 3; i++) pts.push([r(), r(), r(), r()]);
  const d = new Uint8Array(n * n * n * 4), q = n / c;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / q, Y = y / q, Z = z / q, ix = X | 0, iy = Y | 0, iz = Z | 0; let m = 9, id = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) {
      const p = pts[(ix + a + c) % c + c * ((iy + b + c) % c + c * ((iz + e + c) % c))]; const D = (X - ix - a - p[0]) ** 2 + (Y - iy - b - p[1]) ** 2 + (Z - iz - e - p[2]) ** 2; if (D < m) { m = D; id = p[3]; }
    }
    d.set([Math.min(255, Math.sqrt(m) * 255), id * 255, 0, 255], (x + n * (y + n * z)) * 4);
  }
  furTex = new THREE.Data3DTexture(d, n, n, n); furTex.format = THREE.RGBAFormat; furTex.wrapS = furTex.wrapT = furTex.wrapR = THREE.RepeatWrapping;
  furTex.minFilter = THREE.LinearFilter; furTex.magFilter = THREE.LinearFilter; furTex.unpackAlignment = 1; furTex.needsUpdate = true;
}

const SHELLS = 22;
const VS = `
in vec3 aRest; in vec3 aRestN; in float aAO; uniform int uHead; uniform float uTime;
out vec3 vR, vRN, vN, vW; out float vH, vAO;
float furLen(vec3 p, vec3 n){
  if(uHead==1){ float side=smoothstep(.3,.6,abs(p.x))*smoothstep(.25,-.1,p.y); float face=smoothstep(.15,.4,p.z);
    float ear=smoothstep(.42,.6,p.y)*smoothstep(.15,.3,abs(p.x)); return mix(mix(.07,.026,face)+.05*side,.024,ear); }
  float ax=abs(p.x), arm=smoothstep(.6,.8,ax)*smoothstep(.95,1.1,p.y); float paw=max(smoothstep(.45,.15,p.y)*step(-.6,p.z),arm*smoothstep(1.0,1.2,ax));
  float ch=smoothstep(.0,.35,p.z)*smoothstep(1.3,1.9,p.y); return mix(.068+.03*ch-.02*arm,.028,paw); }
void main(){
  float h=float(gl_InstanceID)/${(SHELLS - 1).toFixed(1)}; vH=h; vR=aRest; vRN=aRestN; vAO=aAO; vN=normalize(mat3(modelMatrix)*normal);
  vec4 w=modelMatrix*vec4(position,1.); float L=furLen(aRest,aRestN);
  vec3 comb=vec3(.12*sin(uTime*2.1+w.y*3.),-1.,.0); comb-=vN*dot(comb,vN);
  w.xyz+=vN*L*h+comb*L*h*h*.75; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `
precision highp float; precision highp sampler3D;
in vec3 vR, vRN, vN, vW; in float vH, vAO; out vec4 outC;
uniform sampler3D uFur; uniform int uHead; uniform vec3 uIris, uIris2, uSun, uHeadPos, uOther; uniform float uPupil, uCoat, uFlip; /* uCoat: 0 银虎斑, >0 三花(花斑种子) */
uniform float uEyeS; uniform vec4 uEye; /* open, lid slope, closed curve, lid height */ uniform vec2 uLook; uniform vec3 uMouth; /* curve, open, width */
#define S(a,b,x) smoothstep(a,b,x)
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
const vec3 cW=vec3(.98,.96,.93), cO=vec3(.90,.60,.32), cOD=vec3(.78,.44,.18), cK=vec3(.33,.28,.28);
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec3 p=vR; float ax=abs(p.x);
  float n1=noise(p*4.+3.), n2=noise(p*11.);
  vec3 BASE=vec3(.94,.58,.25), DARK=vec3(.80,.38,.11), WHITE=vec3(.985,.965,.94), LIGHT=vec3(.97,.70,.40);
  float stripe=0., white=0.; vec3 col; float gloss=0., bare=0., fl=1.;
  if(uHead==1){
    float f=S(-.05,.15,p.z);
    // 额头 M 纹
    float m=S(.35,.75,sin(ax*46.-1.0+p.y*5.+n1*1.5))*S(.17,.27,p.y)*S(.27,.2,ax);
    // 眼尾 / 脸颊横纹
    float ck=S(.25,.7,sin((p.y+ax*.55-.12*n1)*30.+.6))*S(.36,.44,ax)*S(.26,.12,p.y)*S(-.5,-.3,p.y);
    float back=S(.2,.7,sin(p.z*16.+n1*4.))*S(.1,-.1,p.z);
    stripe=max(max(m,ck*.9),back);
    white=S(.045,-.03,length(vec2(p.x*.95,(p.y+.235)*1.15))-.215+n2*.03)*f;
    white=max(white,S(.02,-.02,ax-.03-.055*S(.25,-.1,p.y)+n2*.015)*S(.27,.12,p.y)*f);
    white=max(white,S(-.32,-.42,p.y+n1*.05));
    // 眼周浅色圈
    vec2 ec=vec2(ax-.225,p.y-.045); float ring=S(.19,.13,length(ec*vec2(.95,1.25)));
    col=mix(BASE,LIGHT,ring*.7*f); col=mix(col,DARK,stripe*(1.-ring*.6));
    col=mix(col,WHITE,white);
    if(uCoat>0.){ // 三花脸: 一侧橘(盖过眼睛), 一侧黑(耳朵+额头), 中间和嘴套白
      float x=p.x*uFlip, w=(noise(p*7.+uCoat)-.5)*.13+(n2-.5)*.035;
      float og=S(.03,.05,-x+w)*S(-.17,-.13,p.y+w+.35*S(.35,.6,-x)*(-x-.3));
      float bk=S(.02,.04,x+w)*S(.155,.185,p.y+w*.8+.75*max(0.,x-.36));
      og=max(og,S(.02,.05,-p.z-.12+w)*step(x,.05)); bk=max(bk,S(.02,.05,-p.z-.12+w)*step(.05,x));
      vec3 oc=mix(cO,cOD,max(m,ck)*.75);
      col=mix(mix(cW,oc,og),cK,bk);
    }
    // 耳朵内侧
    float inner=S(.38,.5,p.y)*S(.25,.55,vRN.z)*S(.15,.0,abs(ax-.40-(p.y-.55)*.32)-.0)*step(.2,ax);
    float ears=S(.45,.55,p.y)*step(.2,ax);
    col=mix(col,vec3(.93,.62,.58),inner*ears*.85); fl=mix(fl,.5,inner*ears);
    if(p.z>.1){
      // ---- 眼睛
      vec2 q=vec2(ax-.232,p.y-.045)/uEyeS; float W=.135; float u=clamp(q.x/W,-1.,1.); float arc=1.-u*u;
      float op=uEye.x; float top=mix(-.03,.112,op)*pow(arc,.6); float lid=uEye.w+uEye.y*q.x; top=min(top,lid);
      float bot=-.092*pow(arc,.75)*mix(.35,1.,op);
      float inE=min(min(top-q.y,q.y-bot),(W-abs(q.x)));
      float openE=S(.04,.16,op);
      float eye=S(-.002,.005,inE)*openE; bare=max(bare,step(-.003,inE)*step(.05,op));
      float sgn=p.x>0.?1.:-1.; vec2 lk=vec2(uLook.x*sgn,uLook.y); vec2 iq=q-lk*vec2(.042,.03)-vec2(-.006,.004);
      float r=length(iq*vec2(1.,.95));
      vec3 ec3=vec3(.96,.93,.87);
      vec3 ir=mix(uIris2,uIris,S(.095,.02,r)); ir*=.85+.3*noise(vec3(atan(iq.y,iq.x)*9.,r*20.,2.)); ir+=vec3(.22,.2,.1)*S(.06,-.08,iq.y);
      ec3=mix(ec3,ir,S(.103,.097,r)); ec3=mix(ec3,vec3(.08,.05,.05),S(.012,.003,abs(r-.1)));
      float pr=length(iq/vec2(uPupil,.074)); ec3=mix(ec3,vec3(.02,.015,.02),S(1.06,.94,pr));
      ec3*=mix(.5,1.,S(.0,.05,top-q.y)); 
      vec2 hq=vec2(iq.x*sgn,iq.y); ec3+=vec3(1.)*S(.030,.022,length(hq-vec2(.035,.036)))+vec3(.8)*S(.015,.009,length(hq-vec2(-.032,-.034)));
      float line=S(.018,.007,abs(inE+.004))*openE*S(1.15,.9,abs(q.x)/W);
      // 闭眼弧线
      float cy=uEye.z*.05*(arc-.45)-.012; float cl=S(.017,.008,abs(q.y-cy)+.006*u*u)*S(W+.01,W-.01,abs(q.x))*(1.-openE);
      col=mix(col,vec3(.07,.05,.06),max(line,cl)); fl=mix(fl,.35,max(line,cl));
      col=mix(col,ec3,eye); gloss=eye;
      // ---- 鼻子
      vec2 nq=vec2(ax,p.y+.075); float ns=max(nq.x*.8+(-nq.y)*.75-.044, nq.y-.018); float nm=S(.006,-.004,ns)*S(.3,.4,p.z);
      col=mix(col,vec3(.88,.47,.46)*(1.+.25*S(-.01,.02,nq.y)),nm); bare=max(bare,step(.5,nm)); gloss=max(gloss,nm*.5);
      col=mix(col,vec3(.3,.16,.16),S(.012,.002,abs(ns-.004))*S(.3,.4,p.z)*.7);
      // ---- 嘴
      float mw=uMouth.z, mu=clamp(ax/mw,0.,1.);
      float my=-.185+uMouth.x*.075*mu*mu-.022*sin(3.1416*mu)*S(-.6,.3,uMouth.x);
      float ml=S(.0125,.005,abs(p.y-my))*S(mw+.008,mw-.006,ax); ml=max(ml,S(.008,.003,ax)*step(my,p.y)*step(p.y,-.12));
      float dep=uMouth.y*.17*sqrt(max(0.,1.-mu*mu));
      float mi=min(my-p.y,p.y-(my-dep)); float mo=S(-.002,.004,mi)*step(ax,mw)*step(.02,uMouth.y);
      vec3 mc=vec3(.32,.07,.08); mc=mix(mc,vec3(.92,.45,.47),S(.09,.075,length(vec2(p.x,(p.y-(my-dep)-.0)*1.3))));
      col=mix(col,vec3(.13,.07,.08),max(ml,S(.012,.004,abs(mi))*step(.02,uMouth.y)*step(ax,mw+.004))*S(.2,.3,p.z));
      col=mix(col,mc,mo); bare=max(bare,step(.5,mo));
      fl=min(fl,mix(1.,.3,S(.05,.015,abs(p.y-my))*S(mw+.05,mw,ax)));
      // 胡须点
      vec2 wq=vec2(ax-.10,p.y+.15); vec2 wc=fract(wq/vec2(.042,.034))-.5; float wd=S(.17,.08,length(wc))*step(0.,wq.x)*step(wq.x,.11)*step(-.04,wq.y)*step(wq.y,.045)*step(.25,p.z); col=mix(col,vec3(.4,.36,.36),wd*.6);
      // 腮红
      col=mix(col,vec3(.97,.6,.58),.28*S(.12,.02,length(vec2(ax-.37,p.y+.10))));
    }
  } else {
    float tail=S(-.72,-.82,p.z)*S(1.0,.9,p.y), arm=S(.58,.72,ax)*S(.95,1.1,p.y)*(1.-tail);
    float bib=S(.05,-.05,ax-.47+.16*S(1.3,2.0,p.y)-.14*(n1-.5))*S(-.06,.14,p.z)*(1.-arm); bib=max(bib,S(.52,.40,p.y+.14*(n1-.5))*(1.-tail)); bib=max(bib,S(.90,.98,ax+.1*(n1-.5))*arm);
    if(uCoat<=0.){
      stripe=S(.1,.75,sin(p.y*13.+n1*3.2-ax*2.5+p.z*2.)); stripe=mix(stripe,S(.1,.7,sin(ax*19.+n1*2.)),arm);
      stripe=mix(stripe,S(-.1,.4,sin(p.z*13.)),tail); if(p.z<-2.1) stripe=1.;
      col=mix(mix(BASE,DARK,stripe*.72),WHITE,bib);
    } else { // 三花身: 白底 + 大块橘/黑斑
      vec3 q=p*vec3(1.5*uFlip,1.35,1.35)+uCoat*7.3; float w=(n2-.5)*.09, sd=p.x*uFlip;
      float o1=noise(q)+.35*(noise(q*2.3)-.5)+w, k1=noise(q+31.7)+.35*(noise(q*2.1+9.)-.5)+w;
      float og=S(.44,.47,o1+.18*S(.0,.5,-sd)), bk=S(.52,.55,k1+.22*S(.0,.5,sd));
      vec3 oc=mix(cO,cOD,S(.2,.7,sin(p.y*15.+n1*4.))*.6); if(tail>.5){ float b=sin(p.z*6.+uCoat+w*6.); og=1.; bk=S(.1,.2,b); if(p.z<-2.0) bk=1.; }
      col=mix(mix(mix(cW,oc,og),cK,bk),cW,bib*(1.-tail));
    }
    // 脚趾缝
  }
  vec4 fx=texture(uFur,vR*3.1); 
  if(vH>0.001){ if(bare>.5) discard;
    float th=(1.-vH*.93)*.62*(.62+.55*fx.g)*mix(.4,1.,fl); if(fx.r>th||vH>fl*(.55+.6*fx.g)) discard; }
  col=lin(clamp(col,0.,1.));
  // ---- 光照: 逆光夕阳 + 暖色补光
  vec3 N=normalize(vN), Vw=normalize(cameraPosition-vW); float b=1.-bare;
  float ao=mix(.32,1.,vAO); 
  if(uHead==0){ float hd=length((vW-uHeadPos)*vec3(1.,.8,1.)); ao*=mix(.45,1.,S(.35,1.05,hd)); }
  float od=length((vW-uOther)*vec3(1.,.55,1.)); ao*=mix(.72,1.,S(.5,1.2,od));
  float root=mix(.5,1.12,vH); root=mix(1.,root*(.93+.14*fx.g),b);
  vec3 amb=mix(vec3(.60,.60,.70),vec3(.86,.93,1.04),N.y*.5+.5)*.66;
  vec3 key=vec3(1.05,.98,.90)*max(0.,dot(N,normalize(vec3(-.5,.6,.75)))*.75+.25)*.80;
  float sd=dot(N,uSun); vec3 sun=vec3(1.05,1.05,1.1)*S(-.1,1.,sd)*.38;
  float fr=1.-max(0.,dot(N,Vw)); float rim=pow(fr,2.2)*S(-.7,.3,sd);
  vec3 c=col*root*((amb+key)*ao+sun*mix(.6,1.,ao));
  c+=vec3(.75,.85,1.0)*rim*(.2+.6*vH)*mix(.4,1.,vAO)*(col*.6+.3)*b;
  if(gloss>.01) c=mix(c,col*1.02,gloss*.8);
  c=mix(c,.75+.25*(1.-exp(-(c-.75)/.25)),step(.75,c));
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); // 直接输出 sRGB
  outC=vec4(c,1.); }`;

export function makeCat(o) {
  if (!BODY) { geoms(); makeFurTex(); }
  const grp = new THREE.Group();
  const U = { uFur: { value: furTex }, uTime: { value: 0 }, uIris: { value: new THREE.Color(...o.iris) }, uIris2: { value: new THREE.Color(...o.iris2) }, uPupil: { value: o.pupil }, uCoat: { value: o.coat || 0 }, uFlip: { value: o.flip || 1 }, uSun: { value: o.sun.clone().normalize() },
    uHeadPos: { value: V(0, 0, 0) }, uOther: { value: V(9, 0, 0) }, uEyeS: { value: 1 }, uEye: { value: new THREE.Vector4(1, 0, 1, 1) }, uLook: { value: new THREE.Vector2() }, uMouth: { value: V(0, 0, .15) } };
  const mk = (G, head) => {
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = SHELLS;
    const P = new THREE.BufferAttribute(new Float32Array(G.pos), 3), N = new THREE.BufferAttribute(new Float32Array(G.nor), 3);
    g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('aRest', new THREE.BufferAttribute(G.pos, 3)); g.setAttribute('aRestN', new THREE.BufferAttribute(G.nor, 3)); g.setAttribute('aAO', new THREE.BufferAttribute(G.ao, 1));
    g.setIndex(new THREE.BufferAttribute(G.idx, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { ...U, uHead: { value: head } } })); m.frustumCulled = false;
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', P); g2.setIndex(g.index);
    const sh = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.castShadow = true; sh.frustumCulled = false;
    return { m, sh, P, N, G };
  };
  const body = mk(BODY, 0), head = mk(HEAD, 1), hg = new THREE.Group(); hg.add(head.m, head.sh); grp.add(body.m, body.sh, hg);
  // 胡须
  const wm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    const a = (i - 2) * .17 + .02, y = -.14 + (2 - i) * -.016, L = .5 - Math.abs(i - 2) * .05;
    const c = new THREE.CatmullRomCurve3([V(s * .15, y, .47), V(s * (.15 + L * .5), y + a * L * .55, .47), V(s * (.15 + L), y + a * L - .07, .36)]);
    const t = new THREE.TubeGeometry(c, 14, .0042, 4); hg.add(new THREE.Mesh(t, wm));
  }
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const c = new THREE.CatmullRomCurve3([V(s * .2, .19, .42), V(s * (.25 + i * .05), .36, .5), V(s * (.33 + i * .08), .48 - i * .04, .5)]); hg.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, .003, 4), wm)); }

  const M = Array.from({ length: B.tail + NT }, () => new THREE.Matrix4()), HM = Array.from({ length: 4 }, () => new THREE.Matrix4());
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const about = (m, p, rx, ry, rz, d = V(0, 0, 0), sc = 1) => m.makeTranslation(p.x + d.x, p.y + d.y, p.z + d.z).multiply(tm.makeRotationFromEuler(eu.set(rx, ry, rz))).multiply(tm.makeScale(sc, sc, sc)).multiply(tm.makeTranslation(-p.x, -p.y, -p.z));
  const seg = (m, p0, q0, p, qq) => { // 静止骨 p0->q0 映射到 p->qq (允许拉伸)
    const a = q0.clone().sub(p0), b = qq.clone().sub(p), s = b.length() / a.length(); a.normalize(); b.normalize(); q.setFromUnitVectors(a, b); const k = s - 1;
    const S = new THREE.Matrix4().set(1 + k * a.x * a.x, k * a.x * a.y, k * a.x * a.z, 0, k * a.x * a.y, 1 + k * a.y * a.y, k * a.y * a.z, 0, k * a.x * a.z, k * a.y * a.z, 1 + k * a.z * a.z, 0, 0, 0, 0, 1);
    m.makeTranslation(p.x, p.y, p.z).multiply(tm.makeRotationFromQuaternion(q)).multiply(S).multiply(tm.makeTranslation(-p0.x, -p0.y, -p0.z)); };
  function skin(o, mats) {
    const { G, P, N } = o, e = mats.map(m => m.elements), p = P.array, n = N.array;
    for (let v = 0; v < G.N; v++) {
      const i = v * 3, x = G.pos[i], y = G.pos[i + 1], z = G.pos[i + 2], a = G.nor[i], b = G.nor[i + 1], c = G.nor[i + 2]; let X = 0, Y = 0, Z = 0, A = 0, BB = 0, C = 0;
      for (let k = 0; k < 4; k++) { const w = G.ww[v * 4 + k]; if (w < .004) continue; const m = e[G.wi[v * 4 + k]];
        X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
        A += w * (m[0] * a + m[4] * b + m[8] * c); BB += w * (m[1] * a + m[5] * b + m[9] * c); C += w * (m[2] * a + m[6] * b + m[10] * c); }
      p[i] = X; p[i + 1] = Y; p[i + 2] = Z; const L = Math.hypot(A, BB, C) || 1; n[i] = A / L; n[i + 1] = BB / L; n[i + 2] = C / L;
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  const HP = V(0, 2.70, .12), jt = V(0, 0, 0), HS = o.headScale || 1.2;
  // s: phase=步态相位(圈) S=半步幅 lift=抬脚 pitch=前倾 lean=侧倾 twist=转腰; hr/hl=右/左手目标 (猫自身坐标)
  function pose(s) {
    U.uTime.value = s.t; const ph = s.phase || 0, T = Math.PI * 2, br = Math.sin(s.t * (s.pant ? 13 : 2.8) + (o.off || 0)) * (s.pant || 1), S = s.S || 0, g = Math.min(1, S / .2);
    const bob = g * (s.bob ?? .045) * Math.cos(ph * 2 * T), sway = g * .07 * Math.sin(ph * T);
    about(M[B.hips], V(0, .55, 0), (s.pitch || 0) * .6, g * .10 * Math.sin(ph * T), -g * .055 * Math.sin(ph * T) + (s.lean || 0) * .5, V(sway, bob + (s.rise || 0), 0), 1 + .006 * br);
    about(M[B.chest], V(0, 1.2, 0), (s.pitch || 0) * .5, (s.twist || 0) - g * .12 * Math.sin(ph * T), g * .03 * Math.sin(ph * T) + (s.lean || 0) * .6, V(0, .012 * br, 0), 1 + .014 * br); M[B.chest].premultiply(M[B.hips]);
    for (const k of [1, -1]) {   // 腿: 单骨伸缩 + 脚掌
      const L = k > 0 ? B.LR : B.LL, [a0, c0] = legJ(k), a = a0.clone().applyMatrix4(M[B.hips]), f = ((ph + (k > 0 ? 0 : .5)) % 1 + 1) % 1, st = s.st || .6; let z = 0, y = 0, rx = 0;
      if (S > 0) { if (f < st) { z = lerp(S, -S, f / st); rx = .5 * smooth((f / st - .72) / .28); y = .10 * smooth((f / st - .75) / .25); }
        else { const q = (f - st) / (1 - st); z = lerp(-S, S, smooth(q)); y = .10 * (1 - q) + (s.lift || .2) * Math.sin(Math.PI * q); rx = lerp(.5, -.25, q) * (1 - q ** 4); } }
      const c = V(c0.x * .92, c0.y + y, c0.z + z); seg(M[L], a0, c0, a, c); about(M[L + 1], c0, rx, k * .12, 0, c.clone().sub(c0));
    }
    for (const k of [1, -1]) {   // 手臂 IK
      const A = k > 0 ? B.AR : B.AL, [a0, b0, c0] = armJ(k), a = a0.clone().applyMatrix4(M[B.chest]), c = (k > 0 ? s.hr : s.hl).clone();
      let l1 = a0.distanceTo(b0), l2 = b0.distanceTo(c0); const D = c.clone().sub(a), mx = (l1 + l2) * .985; if (D.length() > mx) { const r = D.length() / mx; l1 *= r; l2 *= r; }
      const d = D.length(), u = D.clone().normalize(), ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), pole = V(k * .9, -.8, -.25); pole.addScaledVector(u, -pole.dot(u)).normalize();
      const b = a.clone().addScaledVector(u, l1 * ca).addScaledVector(pole, l1 * Math.sqrt(1 - ca * ca)); seg(M[A], a0, b0, a, b); seg(M[A + 1], b0, c0, b, c);
      const r0 = c0.clone().sub(b0).normalize(), r1 = c.clone().sub(b).normalize(); q.setFromUnitVectors(r0, r1); M[A + 2].makeTranslation(c.x, c.y, c.z).multiply(tm.makeRotationFromQuaternion(q)).multiply(tm.makeTranslation(-c0.x, -c0.y, -c0.z));
    }
    let P = tailP(0).applyMatrix4(M[B.hips]), rx = 0, ry = o.tailSide || 0;
    for (let i = 0; i < NT; i++) { rx += (i < 5 ? .30 : -.12) * (s.tailUp ?? 1); ry += .11 * Math.sin(s.t * (s.tailV || 3.1) - i * .55 + (o.off || 0)) + (o.tailCurl || 0);
      const p0 = tailP(i); M[B.tail + i].makeTranslation(P.x, P.y, P.z).multiply(tm.makeRotationFromEuler(eu.set(rx, ry, 0, 'YXZ'))).multiply(tm.makeTranslation(-p0.x, -p0.y, -p0.z)); eu.order = 'XYZ'; P = tailP(i + 1).applyMatrix4(M[B.tail + i]); }
    skin(body, M);
    hg.position.copy(jt.copy(HP).applyMatrix4(M[B.chest])); hg.position.y += g * .014 * Math.cos(ph * 2 * T - .8);
    hg.rotation.set((s.headPitch || 0) + g * .025 * Math.cos(ph * 2 * T - 1), s.yaw || 0, (s.roll || 0) + g * .03 * Math.sin(ph * T), 'YXZ'); hg.scale.setScalar(HS);
    const tw = k => { const x = (s.t * .55 + k * .37 + (o.off || 0)) % 1; return x < .12 ? Math.sin(x / .12 * Math.PI * 2) * .13 : 0; };
    HM[0].identity(); const ef = s.earFlat || 0;
    about(HM[1], V(.35, .3, 0), -.1 * ef, .35 * ef + .05 * Math.sin(s.t * 1.7), -.5 * ef + tw(0)); about(HM[2], V(-.35, .3, 0), -.1 * ef, -.35 * ef + .05 * Math.sin(s.t * 1.9), .5 * ef + tw(1));
    HM[3].makeTranslation(0, -.12 * (s.mouth[1] || 0), -.02 * s.mouth[1]); skin(head, HM);
    U.uEyeS.value = s.eyeS || 1; U.uEye.value.set(...s.eye); U.uLook.value.set(...s.look); U.uMouth.value.set(...s.mouth);
    grp.updateMatrixWorld(true); hg.getWorldPosition(U.uHeadPos.value);
  }
  return { grp, hg, pose, U };
}
