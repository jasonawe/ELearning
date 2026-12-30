// 全屏 3D 拼豆作品展馆引擎（Three.js 沉浸式 3D 展台走廊 + 立体展柜 + 多层/单层作品渲染 + 丝滑相机聚焦）
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { store } from "../store/index.js";
import { createBeadGeometryByShape } from "../utils/bead-geometry.js";
import { getVoxelGridStats, parseBeadKey } from "../utils/bead-voxel.js";
import { getBeadInfo } from "../utils/image-to-bead.js";
import { createGalaxyBackdrop } from "../utils/three-galaxy-bg.js";
import {
  createElementsWorldBackdrop,
  createForestRiverBackdrop,
  createSkyCastleBackdrop
} from "../utils/three-world-backdrops.js";

const GALLERY_THEMES = {
  galaxy: {
    floor: 0x11152e,
    pedestal: 0x1e254d,
    ring: 0xfde68a,
    hemiSky: 0xc4b5fd,
    hemiGround: 0x140f2b,
    key: 0xfff5db,
    fill: 0x38bdf8,
    accent: "#FDE68A",
    particles: 0xfef3c7
  },
  forest: {
    floor: 0x8cc099,
    pedestal: 0xfffaf0,
    ring: 0x5ec6d4,
    hemiSky: 0xe0f7ff,
    hemiGround: 0x6ea87d,
    key: 0xfff9eb,
    fill: 0x7dd3fc,
    accent: "#4E9A6E",
    particles: 0xfef08a
  },
  elements: {
    floor: 0x1d1433,
    pedestal: 0x302254,
    ring: 0xc084fc,
    hemiSky: 0xe9d5ff,
    hemiGround: 0x170f2b,
    key: 0xfff1e6,
    fill: 0x38bdf8,
    accent: "#C084FC",
    particles: 0xfde047
  },
  skycastle: {
    floor: 0xd5cec2,
    pedestal: 0xfffaf2,
    ring: 0xe9c46a,
    hemiSky: 0xdcf2ff,
    hemiGround: 0x8ea88f,
    key: 0xfff9e6,
    fill: 0x7dd3fc,
    accent: "#5BA8E8",
    particles: 0xffffff
  },
  sakura: {
    floor: 0xdfcad4,
    pedestal: 0xf7ebf0,
    ring: 0xce849b,
    hemiSky: 0xfff5f9,
    hemiGround: 0xc49eb0,
    key: 0xfff9fb,
    fill: 0xf2bfd3,
    accent: "#CE849B",
    particles: 0xffe4ef
  },
  cream: {
    floor: 0xece3d7,
    pedestal: 0xfffaf3,
    ring: 0xd4a987,
    hemiSky: 0xfffcf7,
    hemiGround: 0xddd0c0,
    key: 0xfff8ef,
    fill: 0xfce7f3,
    accent: "#C89574",
    particles: 0xfff1d6
  }
};

function makePlaqueSprite(title, sub, accent = "#CE849B") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(255, 252, 249, 0.94)";
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 124, 30);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#342F42";
  ctx.font = "900 34px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 56, 444);

  ctx.fillStyle = "#766F85";
  ctx.font = "700 24px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.fillText(sub, 256, 102, 444);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.2, 0.92, 1);
  return { sprite, tex, mat };
}

/**
 * 构建单件 3D 拼豆作品网格（同时支持单层立式挂件 & 真 3D 多层立体雕塑）
 */
function buildExhibitArtworkMesh(item, beadShape, charmColor, disposables) {
  const group = new THREE.Group();
  const grid = item.placed || {};
  const stats = getVoxelGridStats(grid);
  const size = Math.max(9, Number(item.size) || 9);
  const half = (size - 1) / 2;

  const isMultiLayer = stats.is3dStacked;
  const scaleFactor = Math.min(2.6 / size, 0.28);

  const beadGeo = createBeadGeometryByShape(beadShape, {
    outerR: 0.45,
    innerR: 0.16,
    height: isMultiLayer ? 0.58 : 0.38,
    bevelThickness: 0.075,
    bevelSize: 0.048,
    isIroned: true,
    upright: isMultiLayer
  });
  const beadMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14
  });
  disposables.push(beadGeo, beadMat);

  const entries = Object.entries(grid).filter(([, code]) => code && code !== ".");
  const inst = new THREE.InstancedMesh(beadGeo, beadMat, Math.max(entries.length, 1));
  inst.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let count = 0;
  let minRow = size;
  let maxRow = 0;

  for (const [key, code] of entries) {
    const pos = parseBeadKey(key);
    if (!pos) continue;
    const info = getBeadInfo(code);
    if (!info) continue;
    if (pos.r < minRow) minRow = pos.r;
    if (pos.r > maxRow) maxRow = pos.r;

    if (isMultiLayer) {
      // 真 3D 多层雕塑：平放在展台上向上堆叠
      dummy.position.set((pos.c - half) * scaleFactor, pos.y * 0.73 * scaleFactor, (pos.r - half) * scaleFactor);
    } else {
      // 单层挂件：竖立面向观众展示
      dummy.position.set((pos.c - half) * scaleFactor, (half - pos.r) * scaleFactor, 0);
    }
    dummy.scale.setScalar(scaleFactor);
    dummy.updateMatrix();
    inst.setMatrixAt(count, dummy.matrix);
    color.set(info.hex);
    inst.setColorAt(count, color);
    count++;
  }
  inst.count = count;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);

  // 单层挂件自动加顶部金属圆环扣
  if (!isMultiLayer && count > 0) {
    const topY = (half - minRow + 1.05) * scaleFactor;
    const ringGeo = new THREE.TorusGeometry(0.24, 0.055, 12, 24);
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(charmColor || "#F4B400"),
      metalness: 0.78,
      roughness: 0.2
    });
    disposables.push(ringGeo, ringMat);
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(0, topY, 0);
    group.add(ringMesh);
    // 居中抬升到展台上方
    const bottomY = (half - maxRow) * scaleFactor;
    group.position.y = Math.max(0.25, -bottomY + 0.35);
  } else {
    group.position.y = 0.12;
  }

  return group;
}

export function mountGallery3dScene(container, items = [], options = {}) {
  if (!container) return null;
  const bgId = options.bgId || "aurora";
  const bgPreset = STAGE_3D_BACKGROUNDS.find((b) => b.id === bgId) || STAGE_3D_BACKGROUNDS[0];
  const theme = GALLERY_THEMES[bgPreset.id] || GALLERY_THEMES.aurora;
  const isDark = Boolean(bgPreset.isDark);
  const beadShape = options.beadShape || store.getState().beadShape || "round";
  const charmColor = options.charmColor || "#F4B400";
  const initialFocus = Math.max(0, Math.min(items.length - 1, Number(options.activeIndex) || 0));
  const onSelectIndex = typeof options.onSelectIndex === "function" ? options.onSelectIndex : null;

  const width = Math.max(container.clientWidth || window.innerWidth, 320);
  const height = Math.max(container.clientHeight || window.innerHeight, 320);

  container.style.background = bgPreset.cssBg;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);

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
  controls.minDistance = 4.2;
  controls.maxDistance = 38;
  controls.maxPolarAngle = bgPreset.id === "skycastle" ? Math.PI * 0.78 : Math.PI * 0.49;

  const disposables = [];
  const track = (d) => {
    if (d) disposables.push(d);
    return d;
  };

  // 展馆柔光照明
  scene.add(new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, isDark ? 0.96 : 1.1));
  const keyLight = new THREE.DirectionalLight(theme.key, isDark ? 1.42 : 1.25);
  keyLight.position.set(10, 18, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(theme.fill, isDark ? 0.85 : 0.6);
  fillLight.position.set(-12, 9, -8);
  scene.add(fillLight);

  // 展馆圆形大厅地板 + 光环
  const hallRadius = Math.max(12, items.length * 1.4 + 8);
  const floorMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(hallRadius, hallRadius + 0.8, 0.7, 56)),
    track(new THREE.MeshStandardMaterial({ color: theme.floor, roughness: isDark ? 0.45 : 0.7, metalness: isDark ? 0.16 : 0.04 }))
  );
  floorMesh.position.y = -0.35;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const floorRingGeo = track(new THREE.TorusGeometry(hallRadius - 0.18, 0.12, 12, 72));
  floorRingGeo.rotateX(Math.PI / 2);
  const floorRing = new THREE.Mesh(
    floorRingGeo,
    track(
      new THREE.MeshStandardMaterial({
        color: theme.ring,
        emissive: isDark ? new THREE.Color(theme.ring) : new THREE.Color(0x000000),
        emissiveIntensity: isDark ? 0.4 : 0,
        roughness: 0.35
      })
    )
  );
  floorRing.position.y = 0.02;
  scene.add(floorRing);

  // 漂浮星尘粒子
  const pCount = isDark ? 100 : 42;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3 + Math.random() * (hallRadius + 4);
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = 1.2 + Math.random() * 11;
    pPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const dustPoints = new THREE.Points(
    pGeo,
    track(new THREE.PointsMaterial({ color: theme.particles, size: isDark ? 0.22 : 0.16, transparent: true, opacity: 0.7 }))
  );
  scene.add(dustPoints);

  // 主题专属 3D 远景世界（银河太阳系 / 森林河流 / 元素世界 / 天空之城拉普达底座）
  let worldBackdrop = null;
  if (bgPreset.id === "galaxy") {
    worldBackdrop = createGalaxyBackdrop(hallRadius + 3);
  } else if (bgPreset.id === "forest") {
    worldBackdrop = createForestRiverBackdrop(hallRadius + 1);
  } else if (bgPreset.id === "elements") {
    worldBackdrop = createElementsWorldBackdrop(hallRadius + 1);
  } else if (bgPreset.id === "skycastle") {
    worldBackdrop = createSkyCastleBackdrop(hallRadius + 3, hallRadius + 0.4, -0.68);
  }
  if (worldBackdrop) {
    scene.add(worldBackdrop.group);
    disposables.push(worldBackdrop);
  }

  // 摆放半圆形 3D 展台走廊
  const exhibits = [];
  const clickableMeshes = [];
  const count = items.length;
  const arcRadius = count <= 1 ? 0 : Math.min(13, Math.max(5.2, count * 1.15));
  const maxSpan = Math.min(Math.PI * 1.25, Math.max(0.55, (count - 1) * 0.44));

  const pedGeo = track(new THREE.CylinderGeometry(1.55, 1.78, 1.35, 32));
  const pedMat = track(new THREE.MeshPhysicalMaterial({ color: theme.pedestal, roughness: 0.38, clearcoat: 0.4 }));
  const pedRingGeo = track(new THREE.TorusGeometry(1.56, 0.07, 10, 40));
  pedRingGeo.rotateX(Math.PI / 2);

  items.forEach((item, idx) => {
    const angle = count <= 1 ? 0 : -maxSpan / 2 + (idx / Math.max(1, count - 1)) * maxSpan;
    const x = Math.sin(angle) * arcRadius;
    const z = count <= 1 ? 0 : -Math.cos(angle) * arcRadius + arcRadius * 0.55;

    const standGroup = new THREE.Group();
    standGroup.position.set(x, 0, z);
    standGroup.rotation.y = -angle;
    scene.add(standGroup);

    const pedMesh = new THREE.Mesh(pedGeo, pedMat);
    pedMesh.position.y = 0.675;
    pedMesh.castShadow = true;
    pedMesh.receiveShadow = true;
    pedMesh.userData.exhibitIndex = idx;
    standGroup.add(pedMesh);
    clickableMeshes.push(pedMesh);

    const ringMat = track(
      new THREE.MeshStandardMaterial({
        color: theme.ring,
        emissive: new THREE.Color(theme.ring),
        emissiveIntensity: idx === initialFocus ? 0.75 : 0.18,
        roughness: 0.3
      })
    );
    const ringMesh = new THREE.Mesh(pedRingGeo, ringMat);
    ringMesh.position.y = 1.36;
    standGroup.add(ringMesh);

    // 3D 拼豆作品雕塑本体
    const artHolder = new THREE.Group();
    artHolder.position.y = 1.48;
    const artMesh = buildExhibitArtworkMesh(item, beadShape, charmColor, disposables);
    artHolder.add(artMesh);
    standGroup.add(artHolder);

    // 透明碰撞点击盒，方便直接点击作品切换聚焦
    const hitBox = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.8, 3.0, 2.8)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitBox.position.y = 2.8;
    hitBox.userData.exhibitIndex = idx;
    standGroup.add(hitBox);
    clickableMeshes.push(hitBox);

    // 展台名牌
    const plaque = makePlaqueSprite(item.title, item.sub, theme.accent);
    disposables.push(plaque.tex, plaque.mat);
    plaque.sprite.position.set(0, 0.72, 1.92);
    standGroup.add(plaque.sprite);

    exhibits.push({
      idx,
      standGroup,
      artHolder,
      ringMat,
      worldPos: new THREE.Vector3(x, 2.4, z),
      frontDir: new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)).normalize()
    });
  });

  // 相机丝滑聚焦动画
  let focusedIdx = initialFocus;
  let camGoalPos = null;
  let camGoalTarget = null;
  let autoSpin = true;

  const focusExhibit = (idx, immediate = false) => {
    const ex = exhibits[idx];
    if (!ex) return;
    focusedIdx = idx;
    exhibits.forEach((e) => {
      e.ringMat.emissiveIntensity = e.idx === idx ? 0.85 : 0.16;
    });
    const desiredTarget = ex.worldPos.clone().add(new THREE.Vector3(0, -0.35, 0));
    const desiredPos = ex.worldPos
      .clone()
      .addScaledVector(ex.frontDir, 7.6)
      .add(new THREE.Vector3(0, 1.85, 0));

    if (immediate) {
      camera.position.copy(desiredPos);
      controls.target.copy(desiredTarget);
      controls.update();
      camGoalPos = null;
      camGoalTarget = null;
    } else {
      camGoalPos = desiredPos;
      camGoalTarget = desiredTarget;
    }
  };

  const overviewCamera = () => {
    const dist = Math.max(12, arcRadius * 1.45 + 5);
    camGoalTarget = new THREE.Vector3(0, 2.0, 0);
    camGoalPos = new THREE.Vector3(0, dist * 0.52, dist);
  };

  if (exhibits.length > 0) {
    focusExhibit(initialFocus, true);
  } else {
    camera.position.set(0, 7, 13);
    controls.target.set(0, 1.5, 0);
    controls.update();
  }

  // 点击任意展台即可丝滑飞过去聚焦
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const domEl = renderer.domElement;
  let downX = 0;
  let downY = 0;

  const onPointerDown = (e) => {
    downX = e.clientX;
    downY = e.clientY;
    // 用户主动拖拽时取消相机自动插值，避免抢控制权
    camGoalPos = null;
    camGoalTarget = null;
  };
  const onPointerUp = (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = domEl.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.exhibitIndex;
      if (Number.isInteger(idx)) {
        focusExhibit(idx, false);
        if (onSelectIndex) onSelectIndex(idx);
      }
    }
  };

  domEl.addEventListener("pointerdown", onPointerDown);
  domEl.addEventListener("pointerup", onPointerUp);

  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    exhibits.forEach((ex, i) => {
      if (autoSpin) {
        ex.artHolder.rotation.y += dt * (i === focusedIdx ? 0.65 : 0.32);
      }
      ex.artHolder.position.y = 1.48 + Math.sin(t * 2.1 + i * 0.9) * 0.08;
    });
    dustPoints.rotation.y = t * 0.02;
    if (worldBackdrop) worldBackdrop.update(dt, t);

    if (camGoalPos && camGoalTarget) {
      const lerp = 1 - Math.exp(-dt * 6.5);
      camera.position.lerp(camGoalPos, lerp);
      controls.target.lerp(camGoalTarget, lerp);
      if (camera.position.distanceTo(camGoalPos) < 0.05) {
        camGoalPos = null;
        camGoalTarget = null;
      }
    }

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
    focusExhibit,
    overviewCamera,
    setAutoSpin(val) {
      autoSpin = Boolean(val);
    },
    captureSnapshotDataUrl() {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL("image/png");
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", onResize);
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
      renderer.dispose();
    }
  };
}
