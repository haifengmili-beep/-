// 毛绒写实卡通猫: SDF 建模 -> surface nets 网格 -> CPU 蒙皮 + IK -> 多层壳毛发 (shell fur)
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

// ---------------- 身体骨骼 (静止姿势)
const B = { hips: 0, chest: 1, neck: 2, FR: 3, FL: 6, BR: 9, BL: 12, tail: 15 }, NT = 8; // F/B=前后腿, R=+x, L=-x, 每腿 3 节
const LEG = { FR: [1, .31, 1.28, .22, .72, .16, .2, .25], FL: [-1, .31, 1.28, .22, .72, .16, .2, .25], BR: [1, .43, 1.12, -1.2, .62, -1.42, .2, -1.3], BL: [-1, .43, 1.12, -1.2, .62, -1.42, .2, -1.3] };
const legJ = k => { const [s, x, y0, z0, y1, z1, y2, z2] = LEG[k]; return [V(s * x, y0, z0), V(s * x, y1, z1), V(s * x, y2, z2)]; };
const tailP = i => V(0, 1.75, -1.75 - i * 0.27);
let BODY, HEAD;
function geoms() {
  const a = v => [v.x, v.y, v.z], pr = [
    ell(B.hips, [0, 1.5, -1.05], [.70, .70, .85]), ell(B.hips, [0, 1.36, -.45], [.68, .68, .7]),
    ell(B.chest, [0, 1.62, -.08], [.60, .80, .56]), ell(B.chest, [0, 1.95, .02], [.47, .6, .46]),
    { ...cap(B.neck, [0, 2.15, .02], [0, 2.62, .12], .40, .36) },
  ];
  for (const k of ['FR', 'FL', 'BR', 'BL']) {
    const [p, q, r] = legJ(k).map(a), f = k[0] === 'F';
    pr.push({ ...cap(B[k], p, q, f ? .27 : .36, f ? .205 : .22), k: .2 }, { ...cap(B[k] + 1, q, r, f ? .2 : .2, .155), k: .12 }, { ...ell(B[k] + 2, [r[0], .135, r[2] + .12], [.195, .145, .25]), k: .1 });
    for (const t of [-1, 0, 1]) pr.push({ ...ell(B[k] + 2, [r[0] + t * .105, .11, r[2] + .3 - Math.abs(t) * .035], [.068, .1, .1]), k: .035 });
  }
  for (let i = 0; i < NT; i++) pr.push({ ...cap(B.tail + i, a(tailP(i)), a(tailP(i + 1)), .135 - i * .003, .132 - i * .003), k: .1 });
  BODY = build(pr, .28, [-1, -.06, -4.15], [1, 3.05, .85], .04, B.tail + NT);
  // 头 (原点=头中心): 0 头骨 1 右耳 2 左耳 3 下巴
  const h = [ell(0, [0, .06, 0], [.57, .485, .47]), ell(0, [.27, -.13, .1], [.31, .29, .32]), ell(0, [-.27, -.13, .1], [.31, .29, .32]),
    { ...ell(0, [.088, -.165, .43], [.135, .105, .115]), k: .1 }, { ...ell(0, [-.088, -.165, .43], [.135, .105, .115]), k: .1 },
    { ...cap(0, [0, .06, .4], [0, -.07, .5], .075, .055), k: .14 }, { ...ell(3, [0, -.285, .34], [.15, .095, .14]), k: .1 }];
  for (const s of [1, -1]) h.push({ ...cap(s > 0 ? 1 : 2, [s * .335, .36, .02], [s * .47, .77, -.02], .215, .03, .5), k: .1 });
  const cut = (x, y, z) => { const c = cap(0, [.345, .40, .15], [.455, .68, .055], .125, .012, .7); return c.f(Math.abs(x), y, z); };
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
  float paw=smoothstep(.45,.15,p.y); float ch=smoothstep(.0,.35,p.z)*smoothstep(1.1,1.8,p.y);
  return mix(.075+.035*ch,.028,paw)*mix(.7,1.,smoothstep(.4,1.1,p.y)); }
void main(){
  float h=float(gl_InstanceID)/${(SHELLS - 1).toFixed(1)}; vH=h; vR=aRest; vRN=aRestN; vAO=aAO; vN=normalize(mat3(modelMatrix)*normal);
  vec4 w=modelMatrix*vec4(position,1.); float L=furLen(aRest,aRestN);
  vec3 comb=vec3(.12*sin(uTime*2.1+w.y*3.),-1.,.0); comb-=vN*dot(comb,vN);
  w.xyz+=vN*L*h+comb*L*h*h*.75; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `
precision highp float; precision highp sampler3D;
in vec3 vR, vRN, vN, vW; in float vH, vAO; out vec4 outC;
uniform sampler3D uFur; uniform int uHead; uniform vec3 uIris, uIris2, uSun, uHeadPos, uOther; uniform float uPupil, uCoat, uFlip; /* uCoat: 0 银虎斑, >0 三花(花斑种子) */
uniform vec4 uEye; /* open, lid slope, closed curve, lid height */ uniform vec2 uLook; uniform vec3 uMouth; /* curve, open, width */
#define S(a,b,x) smoothstep(a,b,x)
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
const vec3 cW=vec3(.98,.96,.93), cO=vec3(.93,.52,.17), cOD=vec3(.76,.35,.09), cK=vec3(.17,.145,.15);
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec3 p=vR; float ax=abs(p.x);
  float n1=noise(p*4.+3.), n2=noise(p*11.);
  vec3 BASE=vec3(.66,.665,.70), DARK=vec3(.20,.20,.235), WHITE=vec3(.97,.95,.92), LIGHT=vec3(.80,.80,.82);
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
      vec2 q=vec2(ax-.225,p.y-.045); float W=.135; float u=clamp(q.x/W,-1.,1.); float arc=1.-u*u;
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
      float fang=step(abs(ax-.075),.018*(1.-(my-p.y)/.055))*step(p.y,my); mc=mix(mc,vec3(1.,.98,.93),fang);
      col=mix(col,vec3(.13,.07,.08),max(ml,S(.012,.004,abs(mi))*step(.02,uMouth.y)*step(ax,mw+.004))*S(.2,.3,p.z));
      col=mix(col,mc,mo); bare=max(bare,step(.5,mo));
      fl=min(fl,mix(1.,.3,S(.05,.015,abs(p.y-my))*S(mw+.05,mw,ax)));
      // 胡须点
      vec2 wq=vec2(ax-.10,p.y+.15); vec2 wc=fract(wq/vec2(.042,.034))-.5; float wd=S(.17,.08,length(wc))*step(0.,wq.x)*step(wq.x,.11)*step(-.04,wq.y)*step(wq.y,.045)*step(.25,p.z); col=mix(col,vec3(.4,.36,.36),wd*.6);
      // 腮红
      col=mix(col,vec3(.97,.6,.58),.28*S(.12,.02,length(vec2(ax-.37,p.y+.10))));
    }
  } else {
    float leg=S(1.15,.8,p.y)*step(-1.75,p.z);
    float bs=S(.05,.6,sin((p.z*.9+p.y*1.0-ax*1.1)*9.+n1*3.4));
    float ls=S(.15,.65,sin(p.y*20.+n1*3.+ax*3.));
    stripe=mix(bs*S(.16,.4,ax+max(0.,p.y-2.1)*.2-min(0.,p.z)*.6),ls*.9,leg);
    if(p.z<-1.85){ stripe=S(.0,.5,sin(p.z*15.)); if(p.z<-3.6) stripe=1.; }
    col=mix(BASE,DARK,stripe*.92);
    float bib=S(.05,-.06,ax-.27+.12*S(1.9,2.5,p.y)*0.-.05*(n1-.5)-.05*S(1.2,.8,p.y))*S(-.05,.2,p.z)*S(.85,1.1,p.y);
    white=max(bib,S(.42,.30,p.y+.12*(n1-.5))*step(-1.95,p.z));
    white=max(white,S(-.5,-.9,vRN.y)*S(.9,1.1,p.y)*step(-1.8,p.z));
    white=max(white,S(.22,.1,ax)*S(1.2,.8,p.y)*.6);
    col=mix(col,WHITE,white);
    if(uCoat>0.){ // 三花身: 白底 + 大块橘/黑斑, 胸口和爪子留白
      vec3 q=p*vec3(1.25*uFlip,1.15,1.15)+uCoat*7.3; float w=(n2-.5)*.09;
      float o1=noise(q)+.35*(noise(q*2.3)-.5)+w, k1=noise(q+31.7)+.35*(noise(q*2.1+9.)-.5)+w;
      float keep=(1.-bib)*S(.62,.80,p.y+.2*(n1-.5)); float sd=p.x*uFlip;
      float og=S(.50,.53,o1+.16*S(.0,.5,-sd)), bk=S(.55,.58,k1+.20*S(.0,.5,sd));
      vec3 oc=mix(cO,cOD,S(.2,.7,sin((p.z*.9+p.y-ax)*15.+n1*4.))*.6);
      if(p.z<-1.85){ float b=sin(p.z*5.2+uCoat+w*6.); og=S(-.3,-.2,b); bk=S(.35,.45,b); if(p.z<-3.5){bk=1.;} keep=1.; }
      col=mix(cW,mix(mix(cW,oc,og),cK,bk),keep);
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
  vec3 sky=vec3(1.0,.80,.60), gnd=vec3(.80,.46,.26);
  vec3 amb=mix(gnd,sky,N.y*.5+.5)*.62;
  vec3 key=vec3(1.0,.83,.64)*max(0.,dot(N,normalize(vec3(-.45,.55,.8)))*.75+.25)*.86;
  float sd=dot(N,uSun); vec3 sun=vec3(1.7,.98,.42)*S(-.15,1.,sd)*1.1;
  float fr=1.-max(0.,dot(N,Vw)); float rim=pow(fr,1.7)*S(-.85,.15,sd); 
  vec3 c=col*root*((amb+key)*ao+sun);
  c+=vec3(3.0,1.7,.68)*rim*(.35+1.0*vH)*mix(.5,1.,vAO)*(col*.6+.35)*b;
  if(gloss>.01){ c=mix(c,col*1.05,gloss*.75); }
  outC=vec4(c,1.); }`;

export function makeCat(o) {
  if (!BODY) { geoms(); makeFurTex(); }
  const grp = new THREE.Group();
  const U = { uFur: { value: furTex }, uTime: { value: 0 }, uIris: { value: new THREE.Color(...o.iris) }, uIris2: { value: new THREE.Color(...o.iris2) }, uPupil: { value: o.pupil }, uCoat: { value: o.coat || 0 }, uFlip: { value: o.flip || 1 }, uSun: { value: o.sun.clone().normalize() },
    uHeadPos: { value: V(0, 0, 0) }, uOther: { value: V(9, 0, 0) }, uEye: { value: new THREE.Vector4(1, 0, 1, 1) }, uLook: { value: new THREE.Vector2() }, uMouth: { value: V(0, 0, .15) } };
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
  const wm = new THREE.MeshBasicMaterial({ color: '#ffeed2', transparent: true, opacity: .8 });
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
  const HP = V(0, 2.86, .2);
  // s: 姿势参数. phase=步态相位(圈)
  function pose(s) {
    U.uTime.value = s.t; const ph = s.phase, T = Math.PI * 2, breathe = Math.sin(s.t * 2.6 + (o.off || 0));
    const bob = .035 * Math.cos(ph * 2 * T), sway = .045 * Math.sin(ph * T);
    about(M[B.hips], V(0, 1.4, -1), 0, .05 * Math.sin(ph * T), -.05 * Math.sin(ph * T), V(-sway, bob * .6, 0), 1 + .006 * breathe);
    about(M[B.chest], V(0, 1.1, -.3), s.pitch || 0, 0, .035 * Math.sin(ph * T) + (s.lean || 0), V(sway, bob + (s.rise || 0), 0), 1 + .01 * breathe);
    about(M[B.neck], V(0, 2.1, .02), 0, (s.yaw || 0) * .3, (s.neck || 0) - .02 * Math.sin(ph * T)); M[B.neck].premultiply(M[B.chest]);
    const off = { FR: 0, BL: .25, FL: .5, BR: .75 };
    for (const k of ['FR', 'FL', 'BR', 'BL']) {
      const [a0, b0, c0] = legJ(k), par = M[k[0] === 'F' ? B.chest : B.hips], a = a0.clone().applyMatrix4(par); if (k === 'FR' && s.arm > 0) a.add(V(.10 * s.arm, .42 * s.arm, .14 * s.arm));
      const f = ((ph + off[k]) % 1 + 1) % 1, st = .62; let z, y = 0, rx = 0;
      if (f < st) { z = lerp(.32, -.32, f / st); rx = .35 * smooth((f - .48) / .14); y = .08 * smooth((f - .5) / .12); }
      else { const g = (f - st) / (1 - st); z = lerp(-.32, .32, smooth(g)); y = .08 * (1 - g) + .27 * Math.sin(Math.PI * g); rx = lerp(.35, -.12, g) * (1 - g * g * g) + .5 * Math.sin(Math.PI * g); }
      let c = V(c0.x * .88 , c0.y + y, c0.z + z), pw = 0, prz = 0;
      if (k === 'FR' && s.arm > 0) { const e = s.arm; c.lerp(s.armT, e); c.z += .35 * Math.sin(Math.PI * e); pw = e; rx *= 1 - e; }
      let l1 = a0.distanceTo(b0), l2 = b0.distanceTo(c0); const D = c.clone().sub(a); const mx = (l1 + l2) * .985; if (D.length() > mx) { const r = D.length() / mx; l1 *= r; l2 *= r; }
      const d = D.length(), u = D.clone().normalize(), ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
      const pole = (k[0] === 'F' ? V(0, 0, -1) : V(0, 0, -1)); if (pw) pole.lerp(V(.3, -1, .35), pw).normalize(); pole.addScaledVector(u, -pole.dot(u)).normalize();
      const b = a.clone().addScaledVector(u, l1 * ca).addScaledVector(pole, l1 * Math.sqrt(1 - ca * ca));
      seg(M[B[k]], a0, b0, a, b); seg(M[B[k] + 1], b0, c0, b, c);
      if (pw) { const dir = c.clone().sub(b).normalize(); prz = Math.atan2(dir.x, -dir.y) * pw; const m = new THREE.Matrix4(); about(m, c0, .9 * pw + rx, 0, 0); m.premultiply(tm.makeTranslation(-c0.x, -c0.y, -c0.z)); m.premultiply(tm.makeRotationZ(prz + (s.pawRoll || 0) * pw)); m.premultiply(tm.makeTranslation(c.x, c.y, c.z)); M[B[k] + 2].copy(m); }
      else about(M[B[k] + 2], c0, rx, 0, 0, c.clone().sub(c0));
    }
    // 尾巴: 翘起来, 末端摆动
    let P = tailP(0).applyMatrix4(M[B.hips]), rx = 0, ry = 0;
    for (let i = 0; i < NT; i++) { rx += (i < 5 ? .27 : -.16) * (o.tailUp ?? 1); ry += .13 * Math.sin(s.t * 3.1 - i * .55 + (o.off || 0)) + (o.tailSide || 0);
      const p0 = tailP(i); M[B.tail + i].makeTranslation(P.x, P.y, P.z).multiply(tm.makeRotationFromEuler(eu.set(rx, ry, 0, 'YXZ'))).multiply(tm.makeTranslation(-p0.x, -p0.y, -p0.z)); eu.order = 'XYZ'; P = tailP(i + 1).applyMatrix4(M[B.tail + i]); }
    skin(body, M);
    // 头
    hg.position.copy(HP.clone().applyMatrix4(M[B.neck])); hg.position.y += .012 * Math.cos(ph * 2 * T - .8); hg.position.x += (s.hx || 0); hg.position.z += (s.hz || 0);
    hg.rotation.set((s.headPitch || 0) + .02 * Math.cos(ph * 2 * T - 1), s.yaw || 0, (s.roll || 0) + .02 * Math.sin(ph * T), 'YXZ'); hg.scale.setScalar(o.headScale || 1);
    const tw = k => { const x = (s.t * .55 + k * .37 + (o.off || 0)) % 1; return x < .12 ? Math.sin(x / .12 * Math.PI * 2) * .13 : 0; };
    HM[0].identity(); const ef = s.earFlat || 0;
    about(HM[1], V(.33, .33, 0), -.1 * ef, .35 * ef + .05 * Math.sin(s.t * 1.7), -.5 * ef + tw(0)); about(HM[2], V(-.33, .33, 0), -.1 * ef, -.35 * ef + .05 * Math.sin(s.t * 1.9), .5 * ef + tw(1));
    HM[3].makeTranslation(0, -.12 * (s.mouth[1] || 0), -.02 * s.mouth[1]); skin(head, HM);
    U.uEye.value.set(...s.eye); U.uLook.value.set(...s.look); U.uMouth.value.set(...s.mouth);
    grp.updateMatrixWorld(true); hg.getWorldPosition(U.uHeadPos.value);
  }
  return { grp, hg, pose, U };
}
