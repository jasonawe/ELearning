// 全屏沉浸式 3D 多层立体拼豆工作台引擎（Three.js PBR + InstancedMesh + 3D 体素堆叠）
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { createBeadGeometryByShape } from "../utils/bead-geometry.js";
import { makeBeadKey, MAX_VOXEL_LAYERS, parseBeadKey } from "../utils/bead-voxel.js";
import { getBeadInfo } from "../utils/image-to-bead.js";
import { createGalaxyBackdrop } from "../utils/three-galaxy-bg.js";
import {
  createElementsWorldBackdrop,
  createForestRiverBackdrop,
  createSkyCastleBackdrop
} from "../utils/three-world-backdrops.js";

const BEAD_HEIGHT = 0.62;
const BEVEL_THICKNESS = 0.055;
export const LAYER_STEP = BEAD_HEIGHT + BEVEL_THICKNESS * 2; // 0.73 单位每层

const WORKSHOP_THEMES = {
  galaxy: {
    desk: 0x141833,
    rim: 0xfde68a,
    board: 0xe6eeff,
    pin: 0x99add9,
    hemiSky: 0xc4b5fd,
    hemiGround: 0x171130,
    key: 0xfff3d6,
    fill: 0x38bdf8,
    signAccent: "#FDE68A",
    particles: 0xfef3c7
  },
  forest: {
    desk: 0xc8a986,
    rim: 0x67b887,
    board: 0xfffcf5,
    pin: 0xc9b89c,
    hemiSky: 0xe0f7ff,
    hemiGround: 0x7cb88c,
    key: 0xfff8e7,
    fill: 0x7dd3fc,
    signAccent: "#4E9A6E",
    particles: 0xfef08a
  },
  elements: {
    desk: 0x241a3d,
    rim: 0xc084fc,
    board: 0xf0e9ff,
    pin: 0xb19cd9,
    hemiSky: 0xe9d5ff,
    hemiGround: 0x1e1338,
    key: 0xfff1e6,
    fill: 0x38bdf8,
    signAccent: "#C084FC",
    particles: 0xfde047
  },
  skycastle: {
    desk: 0xd5cec2,
    rim: 0xe9c46a,
    board: 0xfffdf8,
    pin: 0xc9beaa,
    hemiSky: 0xdcf2ff,
    hemiGround: 0x8ea88f,
    key: 0xfff9e6,
    fill: 0x7dd3fc,
    signAccent: "#5BA8E8",
    particles: 0xffffff
  },
  sakura: {
    desk: 0xdfc4cf,
    rim: 0xb77b92,
    board: 0xfff7fa,
    pin: 0xd9b3c2,
    hemiSky: 0xfff0f6,
    hemiGround: 0xc9a3b3,
    key: 0xfff6f9,
    fill: 0xf5c2d7,
    signAccent: "#CE849B",
    particles: 0xffe4ef
  },
  cream: {
    desk: 0xefe5da,
    rim: 0xd8c3b2,
    board: 0xfffaf3,
    pin: 0xd9cab8,
    hemiSky: 0xfffaf4,
    hemiGround: 0xe5d7cb,
    key: 0xfff7ec,
    fill: 0xfde2eb,
    signAccent: "#CE849B",
    particles: 0xfff1d6
  }
};

function makeDeskSignSprite(text, accent = "#CE849B") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(255, 252, 248, 0.94)";
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 92, 26);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#3B3448";
  ctx.font = "900 32px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 56, 456);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.6, 1.0, 1);
  return { sprite, tex, mat };
}

/**
 * 在全屏容器中挂载沉浸式 3D 多层拼豆工作台
 */
export function mountBeadWorkshop3d(container, options = {}) {
  if (!container) return null;
  const size = Math.max(6, Math.min(48, Number(options.size) || 12));
  const bgId = options.bgId || "cream";
  const bgPreset = STAGE_3D_BACKGROUNDS.find((b) => b.id === bgId) || STAGE_3D_BACKGROUNDS[0];
  const theme = WORKSHOP_THEMES[bgPreset.id] || WORKSHOP_THEMES.cream;
  const isDark = Boolean(bgPreset.isDark);
  const beadShape = options.beadShape || store.getState().beadShape || "round";
  let isIronedPreview = Boolean(options.isIroned);
  let activeColor = options.activeColor || "R";
  let activeTool = options.tool || "brush"; // "brush" | "eraser"
  let stackMode = options.stackMode || "free"; // "free" | "layer"
  let activeLayer = Math.max(0, Math.min(MAX_VOXEL_LAYERS - 1, Number(options.activeLayer) || 0));
  let autoSpin = Boolean(options.autoSpin);
  const onVoxelAction = typeof options.onVoxelAction === "function" ? options.onVoxelAction : null;
  const onHoverChange = typeof options.onHoverChange === "function" ? options.onHoverChange : null;

  const width = Math.max(container.clientWidth || window.innerWidth, 320);
  const height = Math.max(container.clientHeight || window.innerHeight, 320);

  // 让外层容器渲染 6 套渐变天空/灯光背景，WebGL 透明叠加呈现通透的 3D 工坊氛围！
  container.style.background = bgPreset.cssBg;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, Math.max(260, size * 8));
  const camDist = Math.max(size * 1.38, 16);
  camera.position.set(camDist * 0.65, camDist * 0.78, camDist * 0.92);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (err) {
    console.warn("WebGL 初始化失败:", err);
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isDark ? 1.18 : 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = Math.max(size * 3.6, 48);
  controls.maxPolarAngle = bgPreset.id === "skycastle" ? Math.PI * 0.78 : Math.PI * 0.485;
  controls.target.set(0, 1.2, 0);
  controls.update();

  const disposables = [];
  const track = (obj) => {
    if (obj) disposables.push(obj);
    return obj;
  };

  // 柔光三点照明（随 6 套主题动态变化）
  const hemi = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, isDark ? 0.98 : 1.08);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(theme.key, isDark ? 1.38 : 1.25);
  keyLight.position.set(size * 0.9, size * 1.6, size * 0.85);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  const shadowSpan = size * 1.1;
  keyLight.shadow.camera.left = -shadowSpan;
  keyLight.shadow.camera.right = shadowSpan;
  keyLight.shadow.camera.top = shadowSpan;
  keyLight.shadow.camera.bottom = -shadowSpan;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(theme.fill, isDark ? 0.78 : 0.56);
  fillLight.position.set(-size, size * 0.7, -size * 0.6);
  scene.add(fillLight);

  // 0. 氛围漂浮星光粒子（暗色主题如极光/紫霞/深海更有梦幻层次）
  const pCount = isDark ? 90 : 36;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = size * 0.6 + Math.random() * (size * 1.2 + 8);
    pPos[i * 3] = Math.cos(angle) * rad;
    pPos[i * 3 + 1] = 1.0 + Math.random() * 14;
    pPos[i * 3 + 2] = Math.sin(angle) * rad;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const pMat = track(
    new THREE.PointsMaterial({
      color: theme.particles,
      size: isDark ? 0.24 : 0.18,
      transparent: true,
      opacity: isDark ? 0.75 : 0.55
    })
  );
  const dustPoints = new THREE.Points(pGeo, pMat);
  scene.add(dustPoints);

  // 0b. 主题专属 3D 远景世界（银河太阳系 / 森林河流 / 元素世界 / 天空之城拉普达底座）
  let worldBackdrop = null;
  if (bgPreset.id === "galaxy") {
    worldBackdrop = createGalaxyBackdrop(size * 0.9 + 7);
  } else if (bgPreset.id === "forest") {
    worldBackdrop = createForestRiverBackdrop(size * 0.9 + 6);
  } else if (bgPreset.id === "elements") {
    worldBackdrop = createElementsWorldBackdrop(size * 0.9 + 6);
  } else if (bgPreset.id === "skycastle") {
    const deskR = size * 0.88 + 4.5;
    worldBackdrop = createSkyCastleBackdrop(deskR + 6, deskR + 0.3, -1.25);
  }
  if (worldBackdrop) {
    scene.add(worldBackdrop.group);
    disposables.push(worldBackdrop);
  }

  // 1. 温馨 3D 拼豆手作桌面与小道具（围绕在钉板外侧，不遮挡操作）
  const deskGroup = new THREE.Group();
  scene.add(deskGroup);

  const deskRadius = size * 0.88 + 4.5;
  const deskGeo = track(new THREE.CylinderGeometry(deskRadius, deskRadius + 0.6, 1.0, 48));
  const deskMat = track(
    new THREE.MeshStandardMaterial({
      color: theme.desk,
      roughness: isDark ? 0.58 : 0.72,
      metalness: isDark ? 0.12 : 0.04
    })
  );
  const deskMesh = new THREE.Mesh(deskGeo, deskMat);
  deskMesh.position.y = -0.82;
  deskMesh.receiveShadow = true;
  deskGroup.add(deskMesh);

  // 桌面外圈装饰环
  const rimGeo = track(new THREE.TorusGeometry(deskRadius - 0.12, 0.13, 12, 64));
  rimGeo.rotateX(Math.PI / 2);
  const rimMat = track(
    new THREE.MeshStandardMaterial({
      color: theme.rim,
      emissive: isDark ? new THREE.Color(theme.rim) : new THREE.Color(0x000000),
      emissiveIntensity: isDark ? 0.35 : 0,
      roughness: 0.36
    })
  );
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = -0.32;
  deskGroup.add(rimMesh);

  // 左侧迷你拼豆收纳罐装饰（玻璃罐 + 彩色豆豆）
  const propOffset = size * 0.5 + 2.3;
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-propOffset, -0.32, -size * 0.25);
  const jarBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.95, 1.02, 1.85, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, roughness: 0.15, clearcoat: 0.9 }))
  );
  jarBody.position.y = 0.95;
  const jarLid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.02, 1.02, 0.28, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xce849b, roughness: 0.35 }))
  );
  jarLid.position.y = 1.98;
  jarGroup.add(jarBody, jarLid);
  const decoColors = [0xf28b9f, 0xf7c978, 0x8bc9ad, 0x8cb4db, 0xc39cd8];
  const decoBeadGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 12));
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(
      decoBeadGeo,
      track(new THREE.MeshPhysicalMaterial({ color: decoColors[i % decoColors.length], roughness: 0.28, clearcoat: 0.6 }))
    );
    const a = i * 1.15;
    m.position.set(Math.cos(a) * 0.42, 0.26 + Math.floor(i / 4) * 0.32, Math.sin(a) * 0.42);
    jarGroup.add(m);
  }
  deskGroup.add(jarGroup);

  // 右侧迷你拼豆小熨斗装饰
  const ironGroup = new THREE.Group();
  ironGroup.position.set(propOffset, -0.32, -size * 0.2);
  ironGroup.rotation.y = -0.45;
  const ironBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.3, 0.22, 1.9)),
    track(new THREE.MeshStandardMaterial({ color: 0xd9dee7, metalness: 0.65, roughness: 0.25 }))
  );
  ironBase.position.y = 0.12;
  const ironTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.18, 0.56, 1.55)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x8cb4db, roughness: 0.32, clearcoat: 0.5 }))
  );
  ironTop.position.set(0, 0.48, 0.08);
  const ironHandle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.55, 0.12, 10, 20, Math.PI)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xf7e4ec, roughness: 0.35 }))
  );
  ironHandle.rotation.y = Math.PI / 2;
  ironHandle.position.set(0, 0.78, 0.06);
  ironGroup.add(ironBase, ironTop, ironHandle);
  deskGroup.add(ironGroup);

  // 桌后英文工坊小木牌
  const sign = makeDeskSignSprite("✨ 3D BEAD STUDIO · STACK & PLAY", theme.signAccent);
  disposables.push(sign.tex, sign.mat);
  sign.sprite.position.set(0, 1.15, -size * 0.5 - 2.4);
  deskGroup.add(sign.sprite);

  // 2. 可旋转作品核心组（含钉板 + 3D 拼豆 + 虚影底稿）
  const workGroup = new THREE.Group();
  scene.add(workGroup);

  const half = (size - 1) / 2;
  const boardThickness = 0.32;
  const boardGeo = track(new THREE.BoxGeometry(size + 0.7, boardThickness, size + 0.7));
  const boardMat = track(
    new THREE.MeshPhysicalMaterial({
      color: theme.board,
      roughness: 0.36,
      metalness: 0.02,
      transparent: true,
      opacity: 0.92,
      clearcoat: 0.45
    })
  );
  const boardMesh = new THREE.Mesh(boardGeo, boardMat);
  boardMesh.position.y = -boardThickness / 2;
  boardMesh.receiveShadow = true;
  workGroup.add(boardMesh);

  // 钉板平面小塑料钉（超大尺寸自动优化分段数保持 60fps 丝滑）
  const pinSegments = size >= 29 ? 7 : 10;
  const pinGeo = track(new THREE.CylinderGeometry(0.105, 0.125, 0.24, pinSegments));
  const pinMat = track(new THREE.MeshStandardMaterial({ color: theme.pin, roughness: 0.48 }));
  const pinInst = new THREE.InstancedMesh(pinGeo, pinMat, size * size);
  const tmpDummy = new THREE.Object3D();
  let pIdx = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      tmpDummy.position.set(c - half, 0.1, r - half);
      tmpDummy.updateMatrix();
      pinInst.setMatrixAt(pIdx++, tmpDummy.matrix);
    }
  }
  pinInst.instanceMatrix.needsUpdate = true;
  workGroup.add(pinInst);

  // 3. 3D 拼豆 InstancedMesh（支持多层 Y 轴体素堆叠 + 4 种豆型）
  const beadGeo = track(
    createBeadGeometryByShape(beadShape, {
      outerR: 0.45,
      innerR: 0.165,
      height: isIronedPreview ? 0.56 : BEAD_HEIGHT,
      bevelThickness: isIronedPreview ? 0.08 : BEVEL_THICKNESS,
      bevelSize: isIronedPreview ? 0.05 : 0.038,
      isIroned: isIronedPreview,
      upright: true
    })
  );
  const beadMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: isIronedPreview ? 0.16 : 0.24,
      metalness: 0.02,
      clearcoat: isIronedPreview ? 0.95 : 0.8,
      clearcoatRoughness: 0.15
    })
  );
  const maxBeads = Math.min(size * size * MAX_VOXEL_LAYERS, 24000);
  const beadInst = new THREE.InstancedMesh(beadGeo, beadMat, maxBeads);
  beadInst.castShadow = true;
  beadInst.receiveShadow = true;
  workGroup.add(beadInst);

  // 同步记录每个实例对应的 (r, c, y)，用于 3D 射线面检测堆叠
  let instanceCoords = [];
  let currentGridRef = options.grid || {};
  const tmpColor = new THREE.Color();

  const syncGrid = (gridObj) => {
    currentGridRef = gridObj || {};
    instanceCoords = [];
    let count = 0;
    for (const [key, code] of Object.entries(currentGridRef)) {
      if (!code || code === ".") continue;
      if (count >= maxBeads) break;
      const pos = parseBeadKey(key);
      if (!pos) continue;
      if (pos.r < 0 || pos.r >= size || pos.c < 0 || pos.c >= size || pos.y >= MAX_VOXEL_LAYERS) continue;
      const info = getBeadInfo(code);
      if (!info) continue;

      tmpDummy.position.set(pos.c - half, pos.y * LAYER_STEP, pos.r - half);
      tmpDummy.scale.set(1, 1, 1);
      tmpDummy.updateMatrix();
      beadInst.setMatrixAt(count, tmpDummy.matrix);
      tmpColor.set(info.hex);
      beadInst.setColorAt(count, tmpColor);
      instanceCoords.push(pos);
      count++;
    }
    beadInst.count = count;
    beadInst.instanceMatrix.needsUpdate = true;
    if (beadInst.instanceColor) beadInst.instanceColor.needsUpdate = true;
    // 更新包围球以确保 Raycaster 精准命中任意高度的 3D 拼豆
    beadInst.computeBoundingSphere();
    return count;
  };
  syncGrid(currentGridRef);

  // 4. 3D 立体虚影底稿（可选 3D 蓝图指引）
  let guideInst = null;
  const guideMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      roughness: 0.4,
      depthWrite: false
    })
  );
  guideInst = new THREE.InstancedMesh(beadGeo, guideMat, 1200);
  guideInst.count = 0;
  workGroup.add(guideInst);

  let currentGuideMap = options.guideMap || null;
  const syncGuide = (guideMap, gridObj) => {
    currentGuideMap = guideMap || null;
    if (!currentGuideMap) {
      guideInst.count = 0;
      guideInst.instanceMatrix.needsUpdate = true;
      return;
    }
    let count = 0;
    for (const [key, code] of Object.entries(currentGuideMap)) {
      if (!code || code === ".") continue;
      if (gridObj && gridObj[key]) continue; // 已经拼上的位置隐藏虚影
      if (count >= 1200) break;
      const pos = parseBeadKey(key);
      if (!pos || pos.r >= size || pos.c >= size || pos.y >= MAX_VOXEL_LAYERS) continue;
      const info = getBeadInfo(code);
      if (!info) continue;
      tmpDummy.position.set(pos.c - half, pos.y * LAYER_STEP, pos.r - half);
      tmpDummy.scale.set(0.94, 0.94, 0.94);
      tmpDummy.updateMatrix();
      guideInst.setMatrixAt(count, tmpDummy.matrix);
      tmpColor.set(info.hex);
      guideInst.setColorAt(count, tmpColor);
      count++;
    }
    guideInst.count = count;
    guideInst.instanceMatrix.needsUpdate = true;
    if (guideInst.instanceColor) guideInst.instanceColor.needsUpdate = true;
  };
  syncGuide(currentGuideMap, currentGridRef);

  // 5. 锁定层参考发光网格平面（仅在 stackMode === "layer" 时显示）
  const layerPlaneGroup = new THREE.Group();
  const layerGridHelper = new THREE.GridHelper(size, size, isDark ? 0xa78bfa : 0xce849b, isDark ? 0x6366f1 : 0xdcb4c2);
  layerGridHelper.material.transparent = true;
  layerGridHelper.material.opacity = 0.52;
  layerPlaneGroup.add(layerGridHelper);
  layerPlaneGroup.visible = stackMode === "layer";
  layerPlaneGroup.position.y = activeLayer * LAYER_STEP + 0.02;
  workGroup.add(layerPlaneGroup);

  // 6. 3D 悬浮预览幽灵豆（放置预览 / 擦除红框预览）
  const ghostMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(getBeadInfo(activeColor)?.hex || "#FF6B9D"),
      transparent: true,
      opacity: 0.56,
      roughness: 0.25,
      depthWrite: false
    })
  );
  const ghostMesh = new THREE.Mesh(beadGeo, ghostMat);
  ghostMesh.visible = false;
  workGroup.add(ghostMesh);

  const eraseBoxGeo = track(new THREE.BoxGeometry(0.98, LAYER_STEP + 0.06, 0.98));
  const eraseBoxMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff4d6d,
      transparent: true,
      opacity: 0.35,
      wireframe: false,
      depthWrite: false
    })
  );
  const eraseBoxMesh = new THREE.Mesh(eraseBoxGeo, eraseBoxMat);
  eraseBoxMesh.visible = false;
  workGroup.add(eraseBoxMesh);

  const updateGhostColor = () => {
    const info = getBeadInfo(activeColor);
    ghostMat.color.set(info ? info.hex : "#FF6B9D");
  };

  // 7. 3D 射线拾取（支持面向堆叠 + 锁定层平面）
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const planeHitPt = new THREE.Vector3();
  let hoveredTarget = null; // { r, c, y, mode: "place" | "erase" }

  const computeTarget = (clientX, clientY, forceErase = false) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const eraseMode = forceErase || activeTool === "eraser";

    // 先检测是否点中现有 3D 拼豆
    if (beadInst.count > 0 && (stackMode === "free" || eraseMode)) {
      const hits = raycaster.intersectObject(beadInst, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const coord = instanceCoords[hit.instanceId];
        if (coord) {
          if (eraseMode) {
            return { r: coord.r, c: coord.c, y: coord.y, mode: "erase" };
          }
          // 自由 3D 堆叠模式：根据命中法线贴在相邻面上（顶部优先向上堆叠！）
          const n = hit.face?.normal || new THREE.Vector3(0, 1, 0);
          let nr = coord.r;
          let nc = coord.c;
          let ny = coord.y;
          if (n.y > 0.35) {
            ny += 1;
          } else if (n.y < -0.5) {
            ny -= 1;
          } else if (Math.abs(n.x) >= Math.abs(n.z)) {
            nc += n.x > 0 ? 1 : -1;
          } else {
            nr += n.z > 0 ? 1 : -1;
          }
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && ny >= 0 && ny < MAX_VOXEL_LAYERS) {
            // 如果目标位已被占，则顺延往上一层找空位
            while (ny < MAX_VOXEL_LAYERS && currentGridRef[makeBeadKey(nr, nc, ny)]) {
              ny++;
            }
            if (ny < MAX_VOXEL_LAYERS) {
              return { r: nr, c: nc, y: ny, mode: "place" };
            }
          }
        }
      }
    }

    // 否则与当前层平面（自由模式 y=0，锁定层模式 y=activeLayer）求交
    const targetLayer = stackMode === "layer" ? activeLayer : 0;
    hitPlane.constant = -(targetLayer * LAYER_STEP);
    if (!raycaster.ray.intersectPlane(hitPlane, planeHitPt)) return null;
    const c = Math.round(planeHitPt.x + half);
    const r = Math.round(planeHitPt.z + half);
    if (r < 0 || r >= size || c < 0 || c >= size) return null;

    if (eraseMode) {
      const k = makeBeadKey(r, c, targetLayer);
      if (currentGridRef[k]) return { r, c, y: targetLayer, mode: "erase" };
      return null;
    }
    return { r, c, y: targetLayer, mode: "place" };
  };

  const applyHoverVisual = (target) => {
    hoveredTarget = target;
    if (!target || isIronedPreview) {
      ghostMesh.visible = false;
      eraseBoxMesh.visible = false;
      renderer.domElement.style.cursor = "grab";
      if (onHoverChange) onHoverChange(null);
      return;
    }
    const wx = target.c - half;
    const wy = target.y * LAYER_STEP;
    const wz = target.r - half;
    if (target.mode === "erase") {
      ghostMesh.visible = false;
      eraseBoxMesh.visible = true;
      eraseBoxMesh.position.set(wx, wy + LAYER_STEP / 2, wz);
      renderer.domElement.style.cursor = "pointer";
    } else {
      eraseBoxMesh.visible = false;
      ghostMesh.visible = true;
      ghostMesh.position.set(wx, wy, wz);
      renderer.domElement.style.cursor = "pointer";
    }
    if (onHoverChange) onHoverChange(target);
  };

  let downX = 0;
  let downY = 0;
  let downBtn = 0;
  const domEl = renderer.domElement;

  const onPointerMove = (e) => {
    if (isIronedPreview) return;
    applyHoverVisual(computeTarget(e.clientX, e.clientY, false));
  };
  const onPointerDown = (e) => {
    downX = e.clientX;
    downY = e.clientY;
    downBtn = e.button;
  };
  const onPointerUp = (e) => {
    if (isIronedPreview || !onVoxelAction) return;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved > 6) return; // 拖拽旋转视角不触发放豆
    const isRightClick = downBtn === 2;
    const target = computeTarget(e.clientX, e.clientY, isRightClick);
    if (!target) return;
    onVoxelAction(target.r, target.c, target.y, target.mode);
    // 放豆/擦豆后立刻刷新悬浮幽灵豆
    applyHoverVisual(computeTarget(e.clientX, e.clientY, false));
  };
  const onContextMenu = (e) => e.preventDefault();
  const onPointerLeave = () => applyHoverVisual(null);

  domEl.addEventListener("pointermove", onPointerMove);
  domEl.addEventListener("pointerdown", onPointerDown);
  domEl.addEventListener("pointerup", onPointerUp);
  domEl.addEventListener("contextmenu", onContextMenu);
  domEl.addEventListener("pointerleave", onPointerLeave);

  // 8. 动画循环
  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (autoSpin || isIronedPreview) {
      workGroup.rotation.y += dt * (isIronedPreview ? 0.55 : 0.35);
    } else if (Math.abs(workGroup.rotation.y) > 0.002) {
      workGroup.rotation.y *= 0.88;
    }
    if (ghostMesh.visible) {
      ghostMat.opacity = 0.44 + Math.sin(t * 5) * 0.14;
    }
    dustPoints.rotation.y = t * 0.025;
    if (worldBackdrop) worldBackdrop.update(dt, t);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(container.clientWidth || window.innerWidth, 320);
    const h = Math.max(container.clientHeight || window.innerHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(container);
  window.addEventListener("resize", onResize);

  return {
    updateGrid(gridObj) {
      syncGrid(gridObj);
      syncGuide(currentGuideMap, gridObj);
    },
    setGuideMap(guideMap) {
      syncGuide(guideMap, currentGridRef);
    },
    setBrushColor(code) {
      activeColor = code;
      updateGhostColor();
    },
    setTool(tool) {
      activeTool = tool;
    },
    setStackMode(mode) {
      stackMode = mode;
      layerPlaneGroup.visible = stackMode === "layer";
    },
    setActiveLayer(layerIdx) {
      activeLayer = Math.max(0, Math.min(MAX_VOXEL_LAYERS - 1, Number(layerIdx) || 0));
      layerPlaneGroup.position.y = activeLayer * LAYER_STEP + 0.02;
    },
    setAutoSpin(val) {
      autoSpin = Boolean(val);
    },
    resetCamera() {
      autoSpin = false;
      workGroup.rotation.y = 0;
      camera.position.set(camDist * 0.65, camDist * 0.78, camDist * 0.92);
      controls.target.set(0, 1.2, 0);
      controls.update();
    },
    zoomBy(factor) {
      const offset = camera.position.clone().sub(controls.target);
      offset.multiplyScalar(factor);
      const len = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance);
      offset.setLength(len);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", onResize);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("contextmenu", onContextMenu);
      domEl.removeEventListener("pointerleave", onPointerLeave);
      controls.dispose();
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
      renderer.dispose();
    }
  };
}
