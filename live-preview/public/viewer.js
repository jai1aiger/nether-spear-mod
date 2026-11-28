import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  PARAM_TARGET_FILE,
  applySpearParamToText,
  parseSpearParamsFromTexts,
} from './shared-params.js';

const appShell = document.getElementById('app-shell');
const canvasHost = document.getElementById('canvas-host');
const modeButtons = document.getElementById('mode-buttons');
const btnPlay = document.getElementById('btn-play');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnGrid = document.getElementById('btn-grid');
const btnToggleEditor = document.getElementById('btn-toggle-editor');
const speedSlider = document.getElementById('speed-slider');
const speedVal = document.getElementById('speed-val');
const paramControlsEl = document.getElementById('param-controls');
const chkWriteJava = document.getElementById('chk-write-java');
const writeToggleLabel = document.getElementById('write-toggle-label');
const sandboxNote = document.getElementById('sandbox-note');
const editorTitle = document.getElementById('editor-title');
const fileSelect = document.getElementById('file-select');
const btnResetFile = document.getElementById('btn-reset-file');
const btnDownloadFile = document.getElementById('btn-download-file');
const codeEditor = document.getElementById('code-editor');
const editorStatus = document.getElementById('editor-status');
const editorLines = document.getElementById('editor-lines');
const toastEl = document.getElementById('toast');
const connBadge = document.getElementById('conn-badge');
const connText = document.getElementById('conn-text');
const lastEventTime = document.getElementById('last-event-time');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10090b);

const camera = new THREE.PerspectiveCamera(48, 1, 0.02, 120);
camera.position.set(1.5, 1.3, 2.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0.65, 0);

function resizeViewport() {
  const w = Math.max(100, canvasHost.clientWidth);
  const h = Math.max(100, canvasHost.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

scene.add(new THREE.AmbientLight(0xffdfd2, 1.15));
const keyLight = new THREE.DirectionalLight(0xfff1e6, 2.25);
keyLight.position.set(3.5, 5.5, 4.0);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xff5a2a, 1.45);
rimLight.position.set(-4.0, 2.5, -3.5);
scene.add(rimLight);
const lavaGlowLight = new THREE.DirectionalLight(0xffb347, 0.75);
lavaGlowLight.position.set(0, -3.5, 2.0);
scene.add(lavaGlowLight);

const gridHelper = new THREE.GridHelper(10, 20, 0x6b281c, 0x261215);
scene.add(gridHelper);
const axesHelper = new THREE.AxesHelper(0.6);
axesHelper.position.set(-2.2, 0.01, -2.2);
scene.add(axesHelper);

let isSandboxMode = true;
let currentMode = 'showcase';
let isPlaying = true;
let simSpeed = 1.0;
let simTimeSec = 0;
let showGrid = true;
let toastTimer = null;

const modelCache = new Map();
const originalModelCache = new Map();
const sandboxSources = new Map();
const originalSources = new Map();
const texRegistry = new Map();
let liveParams = null;
let editorDirty = false;
let editorSaveTimer = null;
const paramWriteTimers = new Map();

const TEXTURE_FILE_MAP = {
  '0': 'crimson_lance.png',
  '1': 'nether_spear.png',
  '2': 'spear.png',
};

const stageRoot = new THREE.Group();
scene.add(stageRoot);

const MAX_PARTICLES = 180;
const particlePositions = new Float32Array(MAX_PARTICLES * 3);
const particleColors = new Float32Array(MAX_PARTICLES * 3);
const particleGeom = new THREE.BufferGeometry();
particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
particleGeom.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
const particleMat = new THREE.PointsMaterial({
  size: 0.068,
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});
const particlePoints = new THREE.Points(particleGeom, particleMat);
particlePoints.frustumCulled = false;

const PARAM_SCHEMA = [
  {
    group: 'Thrown 3D Render (Mixin)',
    items: [
      { key: 'thrownRender.scaleXY', label: 'Thrown Scale X/Y', type: 'range', min: 0.5, max: 4.0, step: 0.05 },
      { key: 'thrownRender.scaleZ', label: 'Thrown Scale Z', type: 'range', min: 0.5, max: 4.5, step: 0.05 },
      { key: 'thrownRender.yOffset', label: 'Thrown Y Offset', type: 'range', min: -1.5, max: 1.5, step: 0.05 },
      { key: 'thrownRender.pitchOffset', label: 'Pitch Offset (deg)', type: 'range', min: -180, max: 180, step: 5 },
    ],
  },
  {
    group: 'Held Pose (nether_spear.json)',
    items: [
      { key: 'heldPose.rotZ', label: 'Held Tilt Z (deg)', type: 'range', min: -180, max: 180, step: 1 },
      { key: 'heldPose.transY', label: 'Held Trans Y (px)', type: 'range', min: -10, max: 10, step: 0.25 },
      { key: 'heldPose.transZ', label: 'Held Trans Z (px)', type: 'range', min: -10, max: 10, step: 0.25 },
      { key: 'heldPose.scaleXY', label: 'Held Scale X/Y', type: 'range', min: 0.5, max: 3.5, step: 0.05 },
      { key: 'heldPose.scaleZ', label: 'Held Scale Z', type: 'range', min: 0.5, max: 3.5, step: 0.05 },
    ],
  },
  {
    group: 'Throwing Pose (throwing.json)',
    items: [
      { key: 'throwingPose.rotZ', label: 'Throw Rot Z (deg)', type: 'range', min: -180, max: 180, step: 1 },
      { key: 'throwingPose.transY', label: 'Throw Trans Y (px)', type: 'range', min: -10, max: 10, step: 0.25 },
      { key: 'throwingPose.scaleXY', label: 'Throw Scale X/Y', type: 'range', min: 0.5, max: 3.5, step: 0.05 },
    ],
  },
  {
    group: 'Combat, Loyalty & Riptide (Java)',
    items: [
      { key: 'item.chargeTicksRequired', label: 'Charge Ticks Req', type: 'range', min: 1, max: 40, step: 1 },
      { key: 'item.throwSpeed', label: 'Throw Speed', type: 'range', min: 0.5, max: 6.0, step: 0.1 },
      { key: 'item.riptideStrength', label: 'Lava Riptide Power', type: 'range', min: 0.5, max: 7.0, step: 0.1 },
      { key: 'projectile.thrownDamage', label: 'Thrown Damage', type: 'range', min: 1, max: 40, step: 0.5 },
      { key: 'projectile.loyaltyLevel', label: 'Loyalty Level', type: 'range', min: 1, max: 10, step: 1 },
      { key: 'projectile.maxFlightTicks', label: 'Max Flight Ticks', type: 'range', min: 10, max: 120, step: 2 },
      { key: 'projectile.burnSeconds', label: 'Thrown Burn (s)', type: 'range', min: 1, max: 30, step: 0.5 },
      { key: 'projectile.impactFlameCount', label: 'Impact Flames', type: 'range', min: 0, max: 64, step: 1 },
      { key: 'events.fireResTicks', label: 'Held Fire Res Ticks', type: 'range', min: 40, max: 600, step: 10 },
    ],
  },
];

function getNested(obj, pathStr) {
  return pathStr.split('.').reduce((acc, k) => (acc ? acc[k] : undefined), obj);
}

function setNested(obj, pathStr, val) {
  const parts = pathStr.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur[parts[i]];
    if (!cur) return;
  }
  cur[parts[parts.length - 1]] = val;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
}

async function loadTextureSlot(slotKey) {
  const fileName = TEXTURE_FILE_MAP[slotKey];
  const bust = Date.now();
  const [img, mcmeta] = await Promise.all([
    loadImage(`./api/texture/${fileName}?t=${bust}`),
    fetch(`./api/mcmeta/${fileName}.mcmeta?t=${bust}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const frameW = img.width;
  const frameH = mcmeta && mcmeta.animation ? img.width : img.height;
  const frameCount = Math.max(1, Math.floor(img.height / frameH));

  let entry = texRegistry.get(slotKey);
  if (!entry) {
    const canvas = document.createElement('canvas');
    canvas.width = frameW;
    canvas.height = frameH;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    entry = { file: fileName, img, mcmeta, canvas, ctx, tex, frameW, frameH, frameCount, lastSig: '' };
    texRegistry.set(slotKey, entry);
  } else {
    entry.img = img;
    entry.mcmeta = mcmeta;
    entry.frameW = frameW;
    entry.frameH = frameH;
    entry.frameCount = frameCount;
    if (entry.canvas.width !== frameW || entry.canvas.height !== frameH) {
      entry.canvas.width = frameW;
      entry.canvas.height = frameH;
    }
    entry.lastSig = '';
  }

  drawTextureFrame(entry, 0);
}

function drawTextureFrame(entry, mcTicks) {
  const { img, mcmeta, ctx, tex, frameW, frameH, frameCount } = entry;
  if (!img) return;
  if (frameCount <= 1) {
    if (entry.lastSig !== 'static') {
      ctx.clearRect(0, 0, frameW, frameH);
      ctx.drawImage(img, 0, 0, frameW, frameH, 0, 0, frameW, frameH);
      tex.needsUpdate = true;
      entry.lastSig = 'static';
    }
    return;
  }

  const anim = (mcmeta && mcmeta.animation) || {};
  const frametime = Math.max(1, anim.frametime || 1);
  const interpolate = Boolean(anim.interpolate);
  const pos = mcTicks / frametime;
  const f0 = Math.floor(pos) % frameCount;
  const frac = pos - Math.floor(pos);
  const f1 = (f0 + 1) % frameCount;
  const sig = interpolate ? `${f0}:${frac.toFixed(2)}` : `${f0}`;
  if (entry.lastSig === sig) return;
  entry.lastSig = sig;

  ctx.clearRect(0, 0, frameW, frameH);
  ctx.globalAlpha = 1.0;
  ctx.drawImage(img, 0, f0 * frameH, frameW, frameH, 0, 0, frameW, frameH);
  if (interpolate && frac > 0.02) {
    ctx.globalAlpha = frac;
    ctx.drawImage(img, 0, f1 * frameH, frameW, frameH, 0, 0, frameW, frameH);
    ctx.globalAlpha = 1.0;
  }
  tex.needsUpdate = true;
}

function getMaterialForSlot(slotKey) {
  const entry = texRegistry.get(slotKey);
  const map = entry ? entry.tex : null;
  return new THREE.MeshStandardMaterial({
    map,
    metalness: 0.42,
    roughness: 0.36,
    alphaTest: 0.05,
    emissive: new THREE.Color(0x3a0c04),
    emissiveIntensity: 0.28,
  });
}

function rotateUvCorners(corners, deg) {
  const steps = ((((deg || 0) / 90) % 4) + 4) % 4;
  if (steps === 0) return corners;
  const out = [...corners];
  for (let i = 0; i < 4; i++) out[i] = corners[(i - steps + 4) % 4];
  return out;
}

function getFacePositions(faceName, x0, x1, y0, y1, z0, z1) {
  switch (faceName) {
    case 'south': return [[x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1]];
    case 'north': return [[x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0]];
    case 'east':  return [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]];
    case 'west':  return [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]];
    case 'up':    return [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]];
    case 'down':  return [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]];
    default: return null;
  }
}

function getFaceNormal(faceName) {
  switch (faceName) {
    case 'south': return [0, 0, 1];
    case 'north': return [0, 0, -1];
    case 'east':  return [1, 0, 0];
    case 'west':  return [-1, 0, 0];
    case 'up':    return [0, 1, 0];
    case 'down':  return [0, -1, 0];
    default: return [0, 1, 0];
  }
}

function buildMinecraftModelGroup(modelJson, slotOverride = null) {
  const buckets = {
    '0': { pos: [], norm: [], uv: [], idx: [] },
    '1': { pos: [], norm: [], uv: [], idx: [] },
    '2': { pos: [], norm: [], uv: [], idx: [] },
  };
  const vTmp = new THREE.Vector3();
  const nTmp = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  const rotMat = new THREE.Matrix4();
  const tPre = new THREE.Matrix4();
  const tPost = new THREE.Matrix4();
  const scaleMat = new THREE.Matrix4();
  const normMat = new THREE.Matrix3();

  for (const el of modelJson.elements || []) {
    const [fx, fy, fz] = el.from;
    const [tx, ty, tz] = el.to;
    const x0 = (fx - 8) / 16, y0 = (fy - 8) / 16, z0 = (fz - 8) / 16;
    const x1 = (tx - 8) / 16, y1 = (ty - 8) / 16, z1 = (tz - 8) / 16;

    let hasRot = false;
    if (el.rotation && Math.abs(el.rotation.angle || 0) > 1e-6) {
      hasRot = true;
      const [ox, oy, oz] = el.rotation.origin || [8, 8, 8];
      const px = (ox - 8) / 16, py = (oy - 8) / 16, pz = (oz - 8) / 16;
      const rad = THREE.MathUtils.degToRad(el.rotation.angle);
      tPre.makeTranslation(-px, -py, -pz);
      tPost.makeTranslation(px, py, pz);
      if (el.rotation.axis === 'x') rotMat.makeRotationX(rad);
      else if (el.rotation.axis === 'y') rotMat.makeRotationY(rad);
      else rotMat.makeRotationZ(rad);
      mat.copy(tPost).multiply(rotMat);
      if (el.rotation.rescale) {
        const s = 1 / Math.cos(Math.abs(rad));
        if (el.rotation.axis === 'x') scaleMat.makeScale(1, s, s);
        else if (el.rotation.axis === 'y') scaleMat.makeScale(s, 1, s);
        else scaleMat.makeScale(s, s, 1);
        mat.multiply(scaleMat);
      }
      mat.multiply(tPre);
      normMat.getNormalMatrix(mat);
    }

    for (const [faceName, faceData] of Object.entries(el.faces || {})) {
      const texSlot = slotOverride || (faceData.texture || '#0').replace('#', '');
      const bucket = buckets[texSlot] || buckets['0'];
      const corners = getFacePositions(faceName, x0, x1, y0, y1, z0, z1);
      if (!corners) continue;

      const nVec = getFaceNormal(faceName);
      nTmp.set(nVec[0], nVec[1], nVec[2]);
      if (hasRot) nTmp.applyMatrix3(normMat).normalize();

      const uvArr = faceData.uv || [0, 0, 16, 16];
      const uMin = uvArr[0] / 16, vTop = 1 - uvArr[1] / 16;
      const uMax = uvArr[2] / 16, vBot = 1 - uvArr[3] / 16;
      const uvs = rotateUvCorners(
        [[uMin, vTop], [uMin, vBot], [uMax, vBot], [uMax, vTop]],
        faceData.rotation
      );

      const baseIdx = bucket.pos.length / 3;
      for (let i = 0; i < 4; i++) {
        vTmp.set(corners[i][0], corners[i][1], corners[i][2]);
        if (hasRot) vTmp.applyMatrix4(mat);
        bucket.pos.push(vTmp.x, vTmp.y, vTmp.z);
        bucket.norm.push(nTmp.x, nTmp.y, nTmp.z);
        bucket.uv.push(uvs[i][0], uvs[i][1]);
      }
      bucket.idx.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
    }
  }

  const group = new THREE.Group();
  for (const slot of ['0', '1', '2']) {
    const b = buckets[slot];
    if (b.idx.length === 0) continue;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geom.setIndex(b.idx);
    group.add(new THREE.Mesh(geom, getMaterialForSlot(slot)));
  }
  return group;
}

function createPlayerMannequin(tint = 0x3b2a2f, opacity = 0.8) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: tint, roughness: 0.72, metalness: 0.12, transparent: opacity < 1, opacity,
  });
  const wireMat = new THREE.LineBasicMaterial({ color: 0xff8a5c, transparent: true, opacity: 0.35 });
  const addBox = (w, h, d, x, y, z, parent = root) => {
    const geom = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geom, bodyMat);
    mesh.position.set(x, y, z);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom), wireMat));
    parent.add(mesh);
    return mesh;
  };
  addBox(0.25, 0.75, 0.25, -0.125, 0.375, 0);
  addBox(0.25, 0.75, 0.25, 0.125, 0.375, 0);
  addBox(0.5, 0.75, 0.25, 0, 1.125, 0);
  addBox(0.5, 0.5, 0.5, 0, 1.75, 0);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.375, 1.375, 0);
  addBox(0.25, 0.75, 0.25, 0, -0.25, 0, rightArmPivot);
  root.add(rightArmPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.375, 1.375, 0);
  addBox(0.25, 0.75, 0.25, 0, -0.25, 0, leftArmPivot);
  root.add(leftArmPivot);

  const rightHandAnchor = new THREE.Group();
  rightHandAnchor.position.set(0, -0.5625, -0.125);
  rightArmPivot.add(rightHandAnchor);

  return { root, rightArmPivot, leftArmPivot, rightHandAnchor };
}

function applyPoseRotations(obj, ops) {
  const q = new THREE.Quaternion();
  const tmp = new THREE.Quaternion();
  const axX = new THREE.Vector3(1, 0, 0);
  const axY = new THREE.Vector3(0, 1, 0);
  const axZ = new THREE.Vector3(0, 0, 1);
  for (const [axis, deg] of ops) {
    const rad = THREE.MathUtils.degToRad(deg);
    if (axis === 'x') tmp.setFromAxisAngle(axX, rad);
    else if (axis === 'y') tmp.setFromAxisAngle(axY, rad);
    else tmp.setFromAxisAngle(axZ, rad);
    q.multiply(tmp);
  }
  obj.quaternion.copy(q);
}

function applyMinecraftDisplay(obj, display) {
  const rot = display?.rotation || [0, 0, 0];
  const tr = display?.translation || [0, 0, 0];
  const sc = display?.scale || [1, 1, 1];
  obj.position.set(tr[0] / 16, tr[1] / 16, tr[2] / 16);
  obj.rotation.set(
    THREE.MathUtils.degToRad(rot[0]),
    THREE.MathUtils.degToRad(rot[1]),
    THREE.MathUtils.degToRad(rot[2]),
    'XYZ'
  );
  obj.scale.set(sc[0], sc[1], sc[2]);
}

let activeUpdater = null;

function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children.pop();
    child.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose());
        else node.material.dispose();
      }
    });
  }
}

function resetCameraForMode(mode) {
  if (mode === 'showcase') {
    camera.position.set(1.35, 1.15, 1.75);
    controls.target.set(0, 0.72, 0);
  } else if (mode === 'held') {
    camera.position.set(-1.65, 1.45, 2.05);
    controls.target.set(-0.25, 1.0, 0.2);
  } else if (mode === 'charging') {
    camera.position.set(-1.85, 1.65, 2.15);
    controls.target.set(-0.2, 1.15, 0.1);
  } else if (mode === 'thrown') {
    camera.position.set(2.4, 1.45, 2.8);
    controls.target.set(0, 0.9, 0);
  } else if (mode === 'riptide') {
    camera.position.set(2.2, 1.7, 2.5);
    controls.target.set(0, 1.0, 0);
  } else {
    camera.position.set(1.5, 1.2, 1.85);
    controls.target.set(0, 0.55, 0);
  }
  controls.update();
}

function updateFlameParticles(mcTicks, count, modeKind) {
  const cFlame = new THREE.Color(0xff5a1f);
  const cGold = new THREE.Color(0xffd05b);
  const clamped = Math.max(0, Math.min(MAX_PARTICLES, count));
  for (let k = 0; k < MAX_PARTICLES; k++) {
    const idx3 = k * 3;
    if (k < clamped) {
      if (modeKind === 'showcase') {
        const a = k * 2.399 + mcTicks * 0.06;
        const r = 0.22 + ((k * 13) % 100) / 100 * 0.36;
        const y = 0.15 + ((k * 29 + mcTicks * 1.4) % 140) / 100;
        particlePositions[idx3] = Math.cos(a) * r;
        particlePositions[idx3 + 1] = y;
        particlePositions[idx3 + 2] = Math.sin(a) * r;
      } else if (modeKind === 'thrown') {
        const z = ((k / Math.max(1, clamped)) - 0.5) * 2.8;
        const a = k * 1.3 + mcTicks * 0.35;
        const r = 0.12 + 0.18 * ((k % 5) / 5);
        particlePositions[idx3] = z;
        particlePositions[idx3 + 1] = 0.9 + Math.sin(a) * r;
        particlePositions[idx3 + 2] = Math.cos(a) * r;
      } else {
        const a = k * 0.628 + mcTicks * 0.42;
        const t = (k % 20) / 20;
        const r = 0.38 + t * 0.72;
        particlePositions[idx3] = Math.cos(a) * r;
        particlePositions[idx3 + 1] = 0.25 + t * 1.55;
        particlePositions[idx3 + 2] = Math.sin(a) * r;
      }
      const c = k % 3 === 0 ? cGold : cFlame;
      particleColors[idx3] = c.r;
      particleColors[idx3 + 1] = c.g;
      particleColors[idx3 + 2] = c.b;
    } else {
      particlePositions[idx3 + 1] = -999;
    }
  }
  particleGeom.attributes.position.needsUpdate = true;
  particleGeom.attributes.color.needsUpdate = true;
}

function rebuildStage() {
  disposeGroup(stageRoot);
  activeUpdater = null;

  const spearJson = modelCache.get('nether_spear');
  const throwingJson = modelCache.get('nether_spear_throwing');
  if (!spearJson || !liveParams) return;

  if (currentMode === 'showcase') {
    const holder = new THREE.Group();
    const spear = buildMinecraftModelGroup(spearJson);
    spear.scale.set(1.35, 1.35, 1.55);
    holder.add(spear);
    holder.position.set(0, 0.72, 0);
    stageRoot.add(holder);
    stageRoot.add(particlePoints);

    activeUpdater = (mcTicks) => {
      holder.rotation.y = THREE.MathUtils.degToRad((mcTicks * 2.8) % 360);
      holder.position.y = 0.72 + Math.sin(mcTicks * 0.12) * 0.06;
      updateFlameParticles(mcTicks, liveParams.item.meleeFlameCount * 3, 'showcase');
    };
  } else if (currentMode === 'held') {
    const man = createPlayerMannequin();
    stageRoot.add(man.root);
    const spear = buildMinecraftModelGroup(spearJson);
    man.rightHandAnchor.add(spear);

    activeUpdater = (mcTicks) => {
      const p = liveParams;
      man.rightArmPivot.rotation.set(THREE.MathUtils.degToRad(14 + Math.sin(mcTicks * 0.08) * 3), 0, 0);
      applyMinecraftDisplay(spear, {
        rotation: [0, -90, p.heldPose.rotZ],
        translation: [0, p.heldPose.transY, p.heldPose.transZ],
        scale: [p.heldPose.scaleXY, p.heldPose.scaleXY, p.heldPose.scaleZ],
      });
    };
  } else if (currentMode === 'charging') {
    const man = createPlayerMannequin();
    stageRoot.add(man.root);
    const spear = buildMinecraftModelGroup(spearJson);
    man.rightHandAnchor.add(spear);
    stageRoot.add(particlePoints);

    activeUpdater = (mcTicks) => {
      const p = liveParams;
      const cycle = mcTicks % Math.max(12, p.item.chargeTicksRequired * 2.5);
      const prog = Math.min(1.0, cycle / Math.max(1, p.item.chargeTicksRequired));
      const armPitch = THREE.MathUtils.lerp(0.25, -2.95, prog);
      man.rightArmPivot.rotation.set(-armPitch, 0, THREE.MathUtils.degToRad(-8));
      applyMinecraftDisplay(spear, {
        rotation: [0, -90, p.throwingPose.rotZ],
        translation: [0, p.throwingPose.transY, 0],
        scale: [p.throwingPose.scaleXY, p.throwingPose.scaleXY, p.throwingPose.scaleZ],
      });
      updateFlameParticles(mcTicks, prog >= 1 ? p.item.meleeFlameCount * 4 : 6, 'showcase');
    };
  } else if (currentMode === 'thrown') {
    const rotGroup = new THREE.Group();
    const scaleGroup = new THREE.Group();
    const spear = buildMinecraftModelGroup(spearJson);
    scaleGroup.add(spear);
    rotGroup.add(scaleGroup);
    rotGroup.position.set(0, 0.9, 0);
    stageRoot.add(rotGroup);
    stageRoot.add(particlePoints);

    activeUpdater = (mcTicks) => {
      const p = liveParams;
      const maxT = Math.max(10, p.projectile.maxFlightTicks);
      const t = mcTicks % (maxT + 15);
      const returning = t > maxT * 0.65;
      const xOffset = returning
        ? THREE.MathUtils.lerp(1.4, -1.4, (t - maxT * 0.65) / (maxT * 0.35 + 15))
        : THREE.MathUtils.lerp(-1.4, 1.4, Math.min(1, t / (maxT * 0.65)));
      const pitch = returning ? -10 : 12 - (t * 0.35);
      const yaw = returning ? 180 : 0;

      rotGroup.position.set(xOffset, 0.9 + Math.sin(mcTicks * 0.14) * 0.08, 0);
      applyPoseRotations(rotGroup, [
        ['y', yaw + p.thrownRender.yawOffset],
        ['z', pitch + p.thrownRender.pitchOffset],
      ]);
      scaleGroup.scale.set(p.thrownRender.scaleXY, p.thrownRender.scaleXY, p.thrownRender.scaleZ);
      spear.position.set(0, p.thrownRender.yOffset, 0);
      updateFlameParticles(mcTicks, p.projectile.impactFlameCount * 3, 'thrown');
    };
  } else if (currentMode === 'riptide') {
    const man = createPlayerMannequin(0x522519, 0.85);
    const spinPivot = new THREE.Group();
    spinPivot.position.set(0, 1.0, 0);
    man.root.position.set(0, -1.0, 0);
    spinPivot.add(man.root);
    const spear = buildMinecraftModelGroup(spearJson);
    man.rightArmPivot.rotation.set(THREE.MathUtils.degToRad(165), 0, 0);
    man.rightHandAnchor.add(spear);
    stageRoot.add(spinPivot);
    stageRoot.add(particlePoints);

    activeUpdater = (mcTicks) => {
      const p = liveParams;
      applyMinecraftDisplay(spear, throwingJson?.display?.thirdperson_righthand || {
        rotation: [0, -90, p.throwingPose.rotZ],
        translation: [0, p.throwingPose.transY, 0],
        scale: [p.throwingPose.scaleXY, p.throwingPose.scaleXY, p.throwingPose.scaleZ],
      });
      const spinRate = 14 + p.item.riptideStrength * 6;
      applyPoseRotations(spinPivot, [
        ['x', 68],
        ['y', (mcTicks * spinRate) % 360],
      ]);
      updateFlameParticles(mcTicks, Math.round(p.item.riptideStrength * 24), 'riptide');
    };
  } else if (currentMode === 'ground') {
    const holder = new THREE.Group();
    const spear = buildMinecraftModelGroup(spearJson);
    holder.add(spear);
    holder.position.set(0, 0.48, 0);
    stageRoot.add(holder);

    activeUpdater = (mcTicks) => {
      applyMinecraftDisplay(spear, spearJson.display?.ground || {
        rotation: [0, 0, 45],
        translation: [0.5, 2.8, 0.25],
        scale: [1.65, 1.65, 1.9],
      });
      holder.rotation.y = THREE.MathUtils.degToRad((mcTicks * 3.0) % 360);
      holder.position.y = 0.48 + Math.sin(mcTicks * 0.14) * 0.08;
    };
  }
}

function buildInteractiveParamControls() {
  paramControlsEl.innerHTML = '';
  for (const grp of PARAM_SCHEMA) {
    const box = document.createElement('div');
    box.className = 'param-group';
    box.innerHTML = `<div class="section-label">${grp.group}</div>`;

    for (const item of grp.items) {
      const row = document.createElement('div');
      row.className = 'param-row';
      const top = document.createElement('div');
      top.className = 'param-top';

      const lbl = document.createElement('span');
      lbl.textContent = item.label;
      top.appendChild(lbl);

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.step = String(item.step);
      numInput.dataset.paramKey = item.key;

      const rangeInput = document.createElement('input');
      rangeInput.type = 'range';
      rangeInput.min = String(item.min);
      rangeInput.max = String(item.max);
      rangeInput.step = String(item.step);
      rangeInput.dataset.paramRange = item.key;

      rangeInput.addEventListener('input', () => {
        const val = Number.parseFloat(rangeInput.value);
        numInput.value = String(val);
        handleParamEdit(item.key, val);
      });
      numInput.addEventListener('input', () => {
        const val = Number.parseFloat(numInput.value);
        if (!Number.isFinite(val)) return;
        rangeInput.value = String(val);
        handleParamEdit(item.key, val);
      });

      top.appendChild(numInput);
      row.appendChild(top);
      row.appendChild(rangeInput);
      box.appendChild(row);
    }
    paramControlsEl.appendChild(box);
  }
}

function syncParamControlsFromLive() {
  if (!liveParams) return;
  for (const el of paramControlsEl.querySelectorAll('[data-param-key]')) {
    const val = getNested(liveParams, el.dataset.paramKey);
    if (val !== undefined) el.value = String(val);
  }
  for (const el of paramControlsEl.querySelectorAll('[data-param-range]')) {
    const val = getNested(liveParams, el.dataset.paramRange);
    if (val !== undefined) el.value = String(val);
  }
}

function recomputeParamsFromSandbox() {
  liveParams = parseSpearParamsFromTexts({
    renderMixin: sandboxSources.get('ThrownTridentRendererMixin.java') || '',
    itemClass: sandboxSources.get('NetherSpearItem.java') || '',
    tridentMixin: sandboxSources.get('ThrownTridentMixin.java') || '',
    eventsClass: sandboxSources.get('NetherSpearEvents.java') || '',
    spearModelText: sandboxSources.get('nether_spear.json') || '',
    throwingModelText: sandboxSources.get('nether_spear_throwing.json') || '',
  });
  syncParamControlsFromLive();
}

function handleParamEdit(key, val) {
  if (!liveParams) return;
  setNested(liveParams, key, val);

  if (!chkWriteJava.checked) return;

  if (isSandboxMode) {
    const fileId = PARAM_TARGET_FILE[key];
    if (fileId && sandboxSources.has(fileId)) {
      const updated = applySpearParamToText(sandboxSources.get(fileId), key, val);
      if (updated) {
        sandboxSources.set(fileId, updated);
        if (fileId.endsWith('.json')) {
          try {
            modelCache.set(fileId.replace('.json', ''), JSON.parse(updated));
            rebuildStage();
          } catch {
            // ignore transient invalid JSON
          }
        }
        if (!editorDirty && fileSelect.value === fileId) {
          const scrollTop = codeEditor.scrollTop;
          codeEditor.value = updated;
          codeEditor.scrollTop = scrollTop;
        }
        lastEventTime.textContent = `Sandbox: ${fileId}`;
      }
    }
    return;
  }

  clearTimeout(paramWriteTimers.get(key));
  paramWriteTimers.set(
    key,
    setTimeout(async () => {
      paramWriteTimers.delete(key);
      try {
        const res = await fetch('./api/update-param', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, value: val }),
        });
        const data = await res.json();
        if (data.ok && data.changed) {
          lastEventTime.textContent = `Wrote ${data.file}`;
          if (data.file.endsWith('.json')) {
            await fetchModelsAndParams();
          }
          if (!editorDirty && data.file === fileSelect.value) {
            await loadSourceIntoEditor(fileSelect.value);
          }
        }
      } catch (err) {
        showToast(`Write error: ${err.message}`);
      }
    }, 90)
  );
}

async function fetchSourcePayload(fileId) {
  if (isSandboxMode) {
    const res = await fetch(`./api/source/${encodeURIComponent(fileId)}.json`, { cache: 'no-store' });
    return res.json();
  }
  const res = await fetch(`./api/source?file=${encodeURIComponent(fileId)}&t=${Date.now()}`, { cache: 'no-store' });
  return res.json();
}

async function loadSourceIntoEditor(fileId) {
  let content;
  if (isSandboxMode && sandboxSources.has(fileId)) {
    content = sandboxSources.get(fileId);
  } else {
    const data = await fetchSourcePayload(fileId);
    if (!data.ok) return;
    content = data.content;
    if (isSandboxMode) {
      sandboxSources.set(fileId, content);
      if (!originalSources.has(fileId)) originalSources.set(fileId, content);
    }
  }
  const scrollTop = codeEditor.scrollTop;
  codeEditor.value = content;
  codeEditor.scrollTop = scrollTop;
  editorDirty = false;
  editorLines.textContent = `${content.split('\n').length} lines`;
  editorStatus.textContent = isSandboxMode ? 'Sandbox live (in-browser)' : 'Synced to disk & VS Code';
  editorStatus.style.color = isSandboxMode ? '#38bdf8' : '#34d399';
}

async function saveEditorChange() {
  const fileId = fileSelect.value;
  const content = codeEditor.value;

  if (isSandboxMode) {
    try {
      sandboxSources.set(fileId, content);
      if (fileId.endsWith('.json')) {
        const parsed = JSON.parse(content);
        modelCache.set(fileId.replace('.json', ''), parsed);
        recomputeParamsFromSandbox();
        rebuildStage();
      } else {
        recomputeParamsFromSandbox();
      }
      editorDirty = false;
      editorStatus.textContent = 'Sandbox updated live (3D synced)';
      editorStatus.style.color = '#38bdf8';
      lastEventTime.textContent = `${fileId} (sandbox)`;
    } catch (err) {
      editorStatus.textContent = `JSON wait: ${err.message}`;
      editorStatus.style.color = '#f59e0b';
    }
    return;
  }

  try {
    const res = await fetch(`./api/source?file=${encodeURIComponent(fileId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    const data = await res.json();
    if (!data.ok) {
      editorStatus.textContent = `Parse wait: ${data.error}`;
      editorStatus.style.color = '#f59e0b';
      return;
    }
    editorDirty = false;
    if (data.params) {
      liveParams = data.params;
      syncParamControlsFromLive();
    }
    editorStatus.textContent = 'Live synced to 3D + VS Code';
    editorStatus.style.color = '#34d399';
    lastEventTime.textContent = `${fileId} (live)`;
  } catch (err) {
    editorStatus.textContent = `Error: ${err.message}`;
    editorStatus.style.color = '#f87171';
  }
}

async function fetchModelsAndParams() {
  const bust = Date.now();
  const [spear, throwing, baseSpear, params] = await Promise.all([
    fetch(`./api/model/nether_spear.json?t=${bust}`, { cache: 'no-store' }).then((r) => r.json()),
    fetch(`./api/model/nether_spear_throwing.json?t=${bust}`, { cache: 'no-store' }).then((r) => r.json()),
    fetch(`./api/model/spear.json?t=${bust}`, { cache: 'no-store' }).then((r) => r.json()),
    fetch(`./api/live-params.json?t=${bust}`, { cache: 'no-store' }).then((r) => r.json()),
  ]);
  modelCache.set('nether_spear', spear);
  modelCache.set('nether_spear_throwing', throwing);
  modelCache.set('spear', baseSpear);
  originalModelCache.set('nether_spear', JSON.stringify(spear));
  originalModelCache.set('nether_spear_throwing', JSON.stringify(throwing));
  originalModelCache.set('spear', JSON.stringify(baseSpear));
  liveParams = params;
  syncParamControlsFromLive();
  rebuildStage();
}

async function detectServerMode() {
  try {
    const res = await fetch('./api/mode', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    return data && data.mode === 'local-2way';
  } catch {
    return false;
  }
}

async function init() {
  resizeViewport();
  buildInteractiveParamControls();

  const local2Way = await detectServerMode();
  isSandboxMode = !local2Way;

  if (isSandboxMode) {
    connBadge.style.color = '#38bdf8';
    connBadge.style.borderColor = 'rgba(56, 189, 248, 0.45)';
    connBadge.style.background = 'rgba(56, 189, 248, 0.14)';
    connText.textContent = 'SANDBOX LIVE';
    editorTitle.textContent = 'Live Code Editor (Browser Sandbox)';
    writeToggleLabel.textContent = 'Sync Sliders ↔ Sandbox Code';
    sandboxNote.style.display = 'block';
  } else {
    editorTitle.textContent = 'Live Code Editor (2-Way ↔ VS Code)';
  }

  await Promise.all(['0', '1', '2'].map((k) => loadTextureSlot(k)));
  await fetchModelsAndParams();

  if (isSandboxMode) {
    const allEditable = Array.from(fileSelect.options).map((o) => o.value);
    await Promise.all(
      allEditable.map(async (f) => {
        const data = await fetchSourcePayload(f);
        if (data && data.ok) {
          sandboxSources.set(f, data.content);
          originalSources.set(f, data.content);
        }
      })
    );
  }

  await loadSourceIntoEditor(fileSelect.value);
  resetCameraForMode(currentMode);

  if (!isSandboxMode) {
    const evt = new EventSource('./api/events');
    evt.addEventListener('connected', () => {
      connBadge.style.color = '#34d399';
      connText.textContent = 'LIVE';
    });
    evt.onerror = () => {
      connBadge.style.color = '#f59e0b';
      connText.textContent = 'RECONNECTING';
    };
    evt.addEventListener('change', async (msg) => {
      const data = JSON.parse(msg.data);
      const t0 = performance.now();
      try {
        if (data.kind === 'texture') {
          await Promise.all(['0', '1', '2'].map((k) => loadTextureSlot(k)));
          rebuildStage();
        } else if (data.kind === 'model') {
          await fetchModelsAndParams();
        } else if (data.kind === 'java') {
          liveParams = await fetch(`./api/live-params.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json());
          syncParamControlsFromLive();
        }
        const shortName = data.file.split('/').pop();
        if (data.source === 'external' && shortName === fileSelect.value && !editorDirty) {
          await loadSourceIntoEditor(fileSelect.value);
        }
        const ms = Math.max(1, Math.round(performance.now() - t0));
        lastEventTime.textContent = `${shortName} (${ms} ms)`;
        showToast(`Live updated: ${shortName}`);
      } catch (err) {
        showToast(`Waiting on edit: ${err.message}`);
      }
    });
  }
}

codeEditor.addEventListener('input', () => {
  editorDirty = true;
  editorLines.textContent = `${codeEditor.value.split('\n').length} lines`;
  editorStatus.textContent = isSandboxMode ? 'Updating 3D sandbox...' : 'Typing... auto-syncing';
  editorStatus.style.color = '#f59e0b';
  clearTimeout(editorSaveTimer);
  editorSaveTimer = setTimeout(saveEditorChange, isSandboxMode ? 100 : 180);
});

codeEditor.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = codeEditor.selectionStart;
    const end = codeEditor.selectionEnd;
    codeEditor.value = codeEditor.value.slice(0, start) + '    ' + codeEditor.value.slice(end);
    codeEditor.selectionStart = codeEditor.selectionEnd = start + 4;
    codeEditor.dispatchEvent(new Event('input'));
  }
});

fileSelect.addEventListener('change', () => loadSourceIntoEditor(fileSelect.value));

btnResetFile.addEventListener('click', async () => {
  const fileId = fileSelect.value;
  if (isSandboxMode && originalSources.has(fileId)) {
    const orig = originalSources.get(fileId);
    sandboxSources.set(fileId, orig);
    codeEditor.value = orig;
    editorDirty = false;
    const modelKey = fileId.replace('.json', '');
    if (fileId.endsWith('.json') && originalModelCache.has(modelKey)) {
      modelCache.set(modelKey, JSON.parse(originalModelCache.get(modelKey)));
      recomputeParamsFromSandbox();
      rebuildStage();
    } else {
      recomputeParamsFromSandbox();
    }
    showToast(`Reset ${fileId} to original`);
  } else {
    await loadSourceIntoEditor(fileId);
    showToast(`Reloaded ${fileId}`);
  }
});

btnDownloadFile.addEventListener('click', () => {
  const fileId = fileSelect.value;
  const blob = new Blob([codeEditor.value], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileId;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`Exported ${fileId}`);
});

btnToggleEditor.addEventListener('click', () => {
  const hidden = appShell.classList.toggle('editor-hidden');
  btnToggleEditor.textContent = hidden ? 'Show Code' : 'Hide Code';
  resizeViewport();
});

modeButtons.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-mode]');
  if (!btn) return;
  currentMode = btn.dataset.mode;
  for (const b of modeButtons.querySelectorAll('button')) b.classList.toggle('active', b === btn);
  rebuildStage();
  resetCameraForMode(currentMode);
});

btnPlay.addEventListener('click', () => {
  isPlaying = !isPlaying;
  btnPlay.textContent = isPlaying ? 'Pause' : 'Play';
});

btnResetCam.addEventListener('click', () => resetCameraForMode(currentMode));

btnGrid.addEventListener('click', () => {
  showGrid = !showGrid;
  gridHelper.visible = showGrid;
  axesHelper.visible = showGrid;
  btnGrid.textContent = `Grid: ${showGrid ? 'On' : 'Off'}`;
});

speedSlider.addEventListener('input', () => {
  simSpeed = Number.parseFloat(speedSlider.value);
  speedVal.textContent = `${simSpeed.toFixed(1)}x`;
});

window.addEventListener('resize', resizeViewport);

let lastFrameMs = performance.now();
function animate(nowMs) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;

  if (isPlaying) simTimeSec += dt * simSpeed;
  const mcTicks = simTimeSec * 20.0;
  for (const entry of texRegistry.values()) drawTextureFrame(entry, mcTicks);
  if (activeUpdater) activeUpdater(mcTicks);
  controls.update();
  renderer.render(scene, camera);
}

init().then(() => requestAnimationFrame(animate));
