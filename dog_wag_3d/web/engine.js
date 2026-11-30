// 共用渲染引擎: renderer + bloom + 天空球 + 灯光 + 2D 叠加层 (HUD / 字幕 / 弹幕 / 白闪 / 镜头).
// 每个视频的 scene.js 只需给出 SCENES + setup(), 再调用 run().
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, rng, makeSparkles, heartTex } from './lib.js';

export const W = 1080, H = 1920;
export const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
export const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
export const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); export const ctx = out.getContext('2d');

export const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
export const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
export const sparks = makeSparkles(110, [16, 9, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparks);
export const petals = makeSparkles(55, [16, 10, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
export const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
export function showHearts(lt, cx, cy, cz, spread = 1.6) {
  hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(cx + Math.sin(i * 2.1) * spread + 0.2 * Math.sin(lt * 2 + i), cy + u * 3.5, cz + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
}

// ------------------------------------------------------------------ 2D 工具
export function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
export function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
export function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
export function bubble(s, x, y, size, age, tailDir = 1) {   // 对话气泡 (白底 + 小尾巴)
  if (age < 0) return;
  const k = back(age / 0.35); size = Math.max(4, size * k); y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.moveTo(x - 20 * tailDir, y + h / 2 - 2); ctx.lineTo(x - 40 * tailDir, y + h / 2 + 30 * k); ctx.lineTo(x, y + h / 2 - 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 20 * tailDir - (tailDir > 0 ? 0 : 20) - 1, y + h / 2 - 9, 22, 9);
  txt(s, x, y + 2, size, INK);
}
const v3 = new THREE.Vector3();
export function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
export function projP(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// ------------------------------------------------------------------ 主循环
// cfg: { SCENES: [[dur, name, v0, v1, cap, en, line1, line2, tag]], hud: {title, sub, fmt(v), unit, tagColor(name)},
//        danmaku: {words, from, to}, shake: {name: amp}, setup(name, lt, dur, gt, L) -> {camPos, camTgt, shake?}, titleCard(lt), endCard(lt) }
export function run(cfg) {
  const { SCENES } = cfg;
  const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
  const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
  function drawHUD(sc, lt, dur) {
    const [, name, v0, v1, , , l1, l2, tag] = sc;
    if (!l1) return;
    const v = lerp(v0, v1, smooth(clamp(lt / (dur * 0.85))));
    const x = 34, y = 520, hud = cfg.hud;
    txt(hud.title, x, y, 46, '#fff', INK, 8, 'left');
    txt(hud.sub, x, y + 36, 20, '#fff', INK, 4, 'left');
    const ns = 96 * (0.7 + 0.3 * back(lt / 0.4)), vs = hud.fmt(v);
    txt(vs, x, y + 110, ns, '#fff', INK, 10, 'left');
    ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
    txt(hud.unit, x + w + 10, y + 128, 40, '#fff', INK, 8, 'left');
    [l1, l2].forEach((l, i) => l && txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
    if (tag) {
      ctx.font = `30px ${FONT}`; const tw = ctx.measureText(tag).width + 40;
      ctx.fillStyle = hud.tagColor ? hud.tagColor(name) : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, tw, 48, 24); ctx.fill();
      txt(tag, x + tw / 2, y + 301, 30, '#fff');
    }
  }
  function drawCaption(sc, lt) {
    const [, , , , cap, en] = sc; if (!cap) return;
    const lines = cap.split('\n');
    const y0 = 1560 - (lines.length - 1) * 40;
    let fs = 66; ctx.font = `${fs}px ${FONT}`;
    while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
    lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
    let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
    if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
  }
  function drawDanmaku(gt) {
    const D = cfg.danmaku, start = STARTS[IDX[D.from]], end = STARTS[IDX[D.to]] + 0.8;
    if (gt < start || gt > end) return;
    const dens = clamp((gt - start) / 1.5), r = rng(2026);
    const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
    for (let i = 0; i < 70; i++) {
      const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 130 + Math.floor(r() * 8) * 50;
      const col = cols[Math.floor(r() * 5)], s = D.words[Math.floor(r() * D.words.length)], keep = r() <= dens;
      const x = W - (gt - t0) * sp;
      if (x < -500 || x > W || !keep) continue;
      txt(s, x, y, 38, col, INK, 6, 'left');
    }
  }
  window.renderAt = (gt) => {
    let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
    const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
    const labels = [];
    hearts.forEach(h => h.visible = false);
    hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; camera.fov = 30;
    const r = cfg.setup(name, lt, dur, gt, f => labels.push(f));
    const { camPos, camTgt } = r;
    camera.updateProjectionMatrix();
    // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 震屏
    const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
    const sh = (cfg.shake[name] || 0) + (r.shake || 0);
    const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
    const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push * (r.zoom ?? cfg.camScale ?? 1)));
    const amp = r.handheld ?? 0.16;
    pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
    camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
    sparks.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
    composer.render();
    ctx.drawImage(renderer.domElement, 0, 0);
    labels.forEach(f => f());
    if (name === 'title') cfg.titleCard(lt);
    if (name === 'end') cfg.endCard(lt);
    drawHUD(sc, lt, dur);
    drawCaption(sc, lt);
    drawDanmaku(gt);
    if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
    if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
    return out.toDataURL('image/jpeg', 0.9);
  };
  window.READY = true;
  return { STARTS, IDX };
}
// 标题卡 / 结尾卡 通用画法
export function titleCard(lt, l1, l2, l3) {
  const a = back(lt / 0.5);
  ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
  let fs = 72; ctx.font = `${fs}px ${FONT}`; while (ctx.measureText(l1).width > 800) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  txt(l1, 0, -55, fs, INK); txt(l2, 0, 50, 84, '#ee7a3c'); ctx.restore();
  txt(l3, 540, 790, 76, '#fff', INK, 12);
}
export function endCard(lt, l1, l2, l3) {
  const a = smooth(lt / 0.8);
  ctx.globalAlpha = a;
  txt(l1, 540, 560, 64, '#ffffff', '#c23f74', 12);
  txt(l2, 540, 690, 58, INK, '#ffffff', 10);
  ctx.globalAlpha = clamp((lt - 1) / 0.4);
  txt(l3, 540, 800, 58, '#a2285e', '#ffffff', 10);
  ctx.globalAlpha = 1;
}
