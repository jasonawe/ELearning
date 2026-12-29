// Three.js 物理级 3D 拼豆渲染引擎（PBR 清漆塑料材质 + InstancedMesh 60fps 实例化 + OrbitControls 惯性轨道）
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { getBeadInfo } from "../utils/image-to-bead.js";

/**
 * 构建真实中空倒角拼豆几何体：
 * - 未熨烫：标准圆柱中空豆（外径 0.46，内孔 0.17）
 * - 已熨烫：热熔微圆角方豆（外轮廓融合，内孔收缩至 0.08）
 */
function createPerlerBeadGeometry(isIroned) {
  const shape = new THREE.Shape();
  if (isIroned) {
    const r = 0.485;
    const cr = 0.21;
    shape.moveTo(-r + cr, -r);
    shape.lineTo(r - cr, -r);
    shape.quadraticCurveTo(r, -r, r, -r + cr);
    shape.lineTo(r, r - cr);
    shape.quadraticCurveTo(r, r, r - cr, r);
    shape.lineTo(-r + cr, r);
    shape.quadraticCurveTo(-r, r, -r, r - cr);
    shape.lineTo(-r, -r + cr);
    shape.quadraticCurveTo(-r, -r, -r + cr, -r);
  } else {
    shape.absarc(0, 0, 0.46, 0, Math.PI * 2, false);
  }

  const hole = new THREE.Path();
  hole.absarc(0, 0, isIroned ? 0.085 : 0.175, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const depth = isIroned ? 0.36 : 0.48;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: isIroned ? 0.08 : 0.055,
    bevelSize: isIroned ? 0.05 : 0.04,
    bevelSegments: 3,
    curveSegments: isIroned ? 12 : 20
  });
  geom.center();
  return geom;
}

function buildStarPath(outerR, innerR, points = 5, isHole = false) {
  const path = isHole ? new THREE.Path() : new THREE.Shape();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = Math.PI / 2 + (isHole ? -i : i) * step;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

function buildHeartPath(scale, isHole = false) {
  const path = isHole ? new THREE.Path() : new THREE.Shape();
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = ((isHole ? steps - i : i) / steps) * Math.PI * 2;
    const x = (16 * Math.pow(Math.sin(t), 3)) / 18 * scale;
    const y =
      (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18 * scale;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

function buildDiamondPath(rx, ry, isHole = false) {
  const path = isHole ? new THREE.Path() : new THREE.Shape();
  const pts = isHole
    ? [
        [0, ry],
        [-rx, 0],
        [0, -ry],
        [rx, 0]
      ]
    : [
        [0, ry],
        [rx, 0],
        [0, -ry],
        [-rx, 0]
      ];
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]);
  path.closePath();
  return path;
}

function extrudeHollowClasp(shape, depth = 0.14) {
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 24
  });
  geom.center();
  return geom;
}

/**
 * 构建 6 款真实 3D 异形金属钥匙扣（圆环 / 星星 / 爱心 / 樱花 / 菱形 / 猫耳）
 */
function createMetallicClaspGroup(charmObj, topY, zOffset) {
  const group = new THREE.Group();
  const id = typeof charmObj === "object" && charmObj?.id ? charmObj.id : "ring";
  const colorHex = typeof charmObj === "object" && charmObj?.color ? charmObj.color : "#F4B400";
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    metalness: 0.78,
    roughness: 0.2
  });

  // 连接小环（所有异形扣底部共享）
  const jumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 14, 28), mat);
  jumpRing.position.set(0, topY + 0.55, zOffset);
  jumpRing.rotation.y = Math.PI / 2;
  group.add(jumpRing);

  const centerY = topY + 1.38;

  if (id === "star") {
    const outer = buildStarPath(0.95, 0.46, 5, false);
    const hole = buildStarPath(0.62, 0.28, 5, true);
    outer.holes.push(hole);
    const mesh = new THREE.Mesh(extrudeHollowClasp(outer, 0.14), mat);
    mesh.position.set(0, centerY + 0.06, zOffset);
    group.add(mesh);
  } else if (id === "heart") {
    const outer = buildHeartPath(0.92, false);
    const hole = buildHeartPath(0.56, true);
    outer.holes.push(hole);
    const mesh = new THREE.Mesh(extrudeHollowClasp(outer, 0.14), mat);
    mesh.position.set(0, centerY + 0.04, zOffset);
    group.add(mesh);
  } else if (id === "flower") {
    // 5 瓣立体樱花环 + 中央小花蕊
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(0, centerY + 0.04, zOffset);
    for (let i = 0; i < 5; i++) {
      const angle = Math.PI / 2 + (i * Math.PI * 2) / 5;
      const petal = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 14, 24), mat);
      petal.position.set(Math.cos(angle) * 0.44, Math.sin(angle) * 0.44, 0);
      flowerGroup.add(petal);
    }
    const core = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 12, 24), mat);
    flowerGroup.add(core);
    group.add(flowerGroup);
  } else if (id === "diamond") {
    const outer = buildDiamondPath(0.76, 0.96, false);
    const hole = buildDiamondPath(0.45, 0.62, true);
    outer.holes.push(hole);
    const mesh = new THREE.Mesh(extrudeHollowClasp(outer, 0.15), mat);
    mesh.position.set(0, centerY + 0.08, zOffset);
    group.add(mesh);
  } else if (id === "cat") {
    // 萌系猫耳环：主圆环 + 左右两只立体小猫耳
    const catGroup = new THREE.Group();
    catGroup.position.set(0, centerY, zOffset);
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.115, 16, 36), mat);
    catGroup.add(mainRing);

    const makeEar = (sign) => {
      const earShape = new THREE.Shape();
      earShape.moveTo(sign * 0.16, 0.56);
      earShape.lineTo(sign * 0.62, 1.06);
      earShape.lineTo(sign * 0.64, 0.36);
      earShape.closePath();
      const earHole = new THREE.Path();
      earHole.moveTo(sign * 0.32, 0.6);
      earHole.lineTo(sign * 0.52, 0.84);
      earHole.lineTo(sign * 0.53, 0.49);
      earHole.closePath();
      earShape.holes.push(earHole);
      const earGeom = new THREE.ExtrudeGeometry(earShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.025,
        bevelSegments: 2
      });
      earGeom.translate(0, 0, -0.06);
      return new THREE.Mesh(earGeom, mat);
    };

    catGroup.add(makeEar(-1));
    catGroup.add(makeEar(1));
    group.add(catGroup);
  } else {
    // 默认：金色圆环扣
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 18, 40), mat);
    mainRing.position.set(0, topY + 1.32, zOffset);
    group.add(mainRing);
  }

  return { group, material: mat };
}

/**
 * 挂载 Three.js 3D 拼豆展台到指定容器
 * @returns {{ setAutoSpin, resetView, zoomBy, dispose } | null}
 */
export function mountThreeBeadViewer(container, options = {}) {
  if (!container || typeof window === "undefined") return null;

  const {
    placedMap = {},
    cols = options.size || 9,
    rows = options.size || 9,
    isIroned = false,
    charm = null,
    nightGlow = false,
    autoSpin = true,
    interactive = false,
    activeColor = "R",
    tool = "brush",
    guideMap = null,
    onCellAction = null
  } = options;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (err) {
    console.warn("WebGL 不可用，回退至 CSS 3D：", err);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = nightGlow ? 1.2 : 1.08;
  renderer.domElement.className = "three-bead-canvas";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const maxDim = Math.max(cols, rows, 9);
  const targetY = isIroned ? 0.55 : 0;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 600);
  const defaultDist = maxDim * 1.88 + 4.4;
  const defaultPos = new THREE.Vector3(defaultDist * 0.3, targetY + defaultDist * 0.24, defaultDist);
  camera.position.copy(defaultPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, targetY, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  if (interactive && !isIroned) {
    controls.mouseButtons.RIGHT = null;
  }
  controls.minDistance = maxDim * 0.65;
  controls.maxDistance = maxDim * 3.8;
  controls.autoRotate = Boolean(autoSpin);
  controls.autoRotateSpeed = 2.1;

  // 三点摄影棚布光 + 柔光环境球
  const hemiLight = new THREE.HemisphereLight(
    nightGlow ? 0xd8b4fe : 0xffffff,
    nightGlow ? 0x1e1b4b : 0xffd6e7,
    nightGlow ? 0.72 : 1.1
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, nightGlow ? 1.0 : 1.65);
  keyLight.position.set(maxDim * 0.9, maxDim * 1.3, maxDim * 1.4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xc7d2fe, nightGlow ? 0.85 : 0.72);
  fillLight.position.set(-maxDim * 1.2, maxDim * 0.4, maxDim * 0.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(nightGlow ? 0x38f9d7 : 0xff85b3, nightGlow ? 1.1 : 0.58);
  rimLight.position.set(0, -maxDim * 0.8, -maxDim * 1.3);
  scene.add(rimLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const disposables = [];
  const halfCols = (cols - 1) / 2;
  const halfRows = (rows - 1) / 2;

  // 1. 实例化渲染全部 3D 中空倒角拼豆（预分配最大容量，支持 3D 实时放豆/擦豆 0.2ms 刷新！）
  const beadGeom = createPerlerBeadGeometry(isIroned);
  const beadMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: isIroned ? 0.16 : 0.24,
    metalness: 0.02,
    clearcoat: isIroned ? 0.95 : 0.82,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(nightGlow ? 0x241d4a : 0x000000),
    emissiveIntensity: nightGlow ? 0.45 : 0
  });
  disposables.push(beadGeom, beadMat);

  const maxInstances = Math.max(cols * rows, 1);
  const instMesh = new THREE.InstancedMesh(beadGeom, beadMat, maxInstances);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  let minRow = rows;
  const syncBeadInstances = (mapObj) => {
    let count = 0;
    minRow = rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const code = mapObj?.[`${r},${c}`];
        const info = code ? getBeadInfo(code) : null;
        if (!info) continue;
        if (r < minRow) minRow = r;
        dummy.position.set(c - halfCols, halfRows - r, 0.25);
        dummy.updateMatrix();
        instMesh.setMatrixAt(count, dummy.matrix);
        tmpColor.set(info.hex);
        if (nightGlow) {
          tmpColor.offsetHSL(0, 0.12, 0.08);
        }
        instMesh.setColorAt(count, tmpColor);
        count++;
      }
    }
    instMesh.count = count;
    instMesh.instanceMatrix.needsUpdate = true;
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    return count;
  };

  const initialBeadCount = syncBeadInstances(placedMap);
  rootGroup.add(instMesh);

  // 1b. 图纸指引模式（如单元第 6 关）：在未放豆的底稿位置渲染半透明 3D 彩色指引环
  let guideInst = null;
  const syncGuideInstances = (mapObj) => {
    if (!guideInst || !guideMap) return;
    let gCount = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${r},${c}`;
        if (mapObj?.[key]) continue;
        const gCode = guideMap[key];
        const info = gCode ? getBeadInfo(gCode) : null;
        if (!info) continue;
        dummy.position.set(c - halfCols, halfRows - r, -0.02);
        dummy.updateMatrix();
        guideInst.setMatrixAt(gCount, dummy.matrix);
        tmpColor.set(info.hex);
        guideInst.setColorAt(gCount, tmpColor);
        gCount++;
      }
    }
    guideInst.count = gCount;
    guideInst.instanceMatrix.needsUpdate = true;
    if (guideInst.instanceColor) guideInst.instanceColor.needsUpdate = true;
  };

  if (!isIroned && guideMap) {
    const guideGeom = new THREE.RingGeometry(0.18, 0.4, 20);
    const guideMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide
    });
    disposables.push(guideGeom, guideMat);
    guideInst = new THREE.InstancedMesh(guideGeom, guideMat, maxInstances);
    syncGuideInstances(placedMap);
    rootGroup.add(guideInst);
  }

  // 2. 未熨烫时：高对比珍珠奶油磨砂钉板 + 立体小塑料钉（在深色极光/暗棚背景下依然清晰立体！）
  if (!isIroned) {
    const boardGeom = new THREE.BoxGeometry(cols + 0.9, rows + 0.9, 0.28);
    const boardMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7f1e6,
      roughness: 0.38,
      metalness: 0.02,
      transparent: true,
      opacity: 0.9,
      clearcoat: 0.42
    });
    disposables.push(boardGeom, boardMat);
    const boardMesh = new THREE.Mesh(boardGeom, boardMat);
    boardMesh.position.set(0, 0, -0.2);
    rootGroup.add(boardMesh);

    const pinCount = cols * rows;
    if (pinCount <= 4500) {
      const pinGeom = new THREE.CylinderGeometry(0.11, 0.13, 0.26, 10);
      pinGeom.rotateX(Math.PI / 2);
      const pinMat = new THREE.MeshStandardMaterial({
        color: 0xd4c6b0,
        roughness: 0.5
      });
      disposables.push(pinGeom, pinMat);
      const pinInst = new THREE.InstancedMesh(pinGeom, pinMat, pinCount);
      const pinDummy = new THREE.Object3D();
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          pinDummy.position.set(c - halfCols, halfRows - r, 0.02);
          pinDummy.updateMatrix();
          pinInst.setMatrixAt(idx++, pinDummy.matrix);
        }
      }
      pinInst.instanceMatrix.needsUpdate = true;
      rootGroup.add(pinInst);
    }
  } else if (initialBeadCount > 0) {
    // 3. 已熨烫时：在最顶排豆子上方挂载 3D 异形金属挂扣
    const topY = halfRows - minRow;
    const { group: claspGroup, material: claspMat } = createMetallicClaspGroup(charm, topY, 0.24);
    disposables.push(claspMat);
    claspGroup.traverse((obj) => {
      if (obj.geometry) disposables.push(obj.geometry);
    });
    rootGroup.add(claspGroup);
  }

  // 3b. 3D 交互拼豆层（Raycaster 射线拾取 + 半透明 3D 悬浮预览豆）
  let currentBrushColor = activeColor;
  let currentTool = tool;
  let ghostMesh = null;
  let ghostMat = null;
  const domEl = renderer.domElement;
  const cleanupListeners = [];

  const updateGhostAppearance = () => {
    if (!ghostMat) return;
    if (currentTool === "eraser") {
      ghostMat.color.set("#E54860");
      ghostMat.opacity = 0.72;
      if (ghostMesh) ghostMesh.scale.set(1.18, 1.18, 1.18);
    } else {
      const info = getBeadInfo(currentBrushColor);
      ghostMat.color.set(info?.hex || "#FF6B9D");
      ghostMat.opacity = 0.68;
      if (ghostMesh) ghostMesh.scale.set(1.06, 1.06, 1.06);
    }
  };

  if (interactive && !isIroned && typeof onCellAction === "function") {
    const hitPlaneGeom = new THREE.PlaneGeometry(cols, rows);
    const hitPlaneMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    disposables.push(hitPlaneGeom, hitPlaneMat);
    const hitPlane = new THREE.Mesh(hitPlaneGeom, hitPlaneMat);
    hitPlane.position.set(0, 0, 0.25);
    rootGroup.add(hitPlane);

    ghostMat = new THREE.MeshPhysicalMaterial({
      color: 0xff6b9d,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.68,
      depthWrite: false
    });
    disposables.push(ghostMat);
    ghostMesh = new THREE.Mesh(beadGeom, ghostMat);
    ghostMesh.scale.set(1.06, 1.06, 1.06);
    ghostMesh.visible = false;
    rootGroup.add(ghostMesh);
    updateGhostAppearance();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const pickCellFromEvent = (e) => {
      const rect = domEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(hitPlane, false);
      if (!hits.length) return null;
      const localPt = rootGroup.worldToLocal(hits[0].point.clone());
      const c = Math.round(localPt.x + halfCols);
      const r = Math.round(halfRows - localPt.y);
      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
      return { r, c };
    };

    let downX = 0;
    let downY = 0;
    let downBtn = -1;

    const onPointerMove = (e) => {
      const cell = pickCellFromEvent(e);
      if (cell && ghostMesh) {
        ghostMesh.position.set(cell.c - halfCols, halfRows - cell.r, 0.32);
        ghostMesh.visible = true;
        domEl.style.cursor = currentTool === "eraser" ? "cell" : "crosshair";
      } else if (ghostMesh) {
        ghostMesh.visible = false;
        domEl.style.cursor = "grab";
      }
    };

    const onPointerLeave = () => {
      if (ghostMesh) ghostMesh.visible = false;
    };

    const onPointerDown = (e) => {
      downX = e.clientX;
      downY = e.clientY;
      downBtn = e.button;
    };

    let rightClickHandledAt = 0;

    const onPointerUp = (e) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return; // 拖动超过 6px 视为 3D 旋转，不误放豆
      const cell = pickCellFromEvent(e);
      if (!cell) return;
      if (downBtn === 2 || e.button === 2) {
        rightClickHandledAt = Date.now();
        onCellAction(cell.r, cell.c, "erase");
      } else if (downBtn === 0) {
        onCellAction(cell.r, cell.c, currentTool === "eraser" ? "erase" : "place");
      }
    };

    const onContextMenu = (e) => {
      e.preventDefault();
      // 兼容 macOS 触控板双指轻点触发 contextmenu 的场景
      if (Date.now() - rightClickHandledAt < 180) return;
      const cell = pickCellFromEvent(e);
      if (cell) onCellAction(cell.r, cell.c, "erase");
    };

    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("pointerleave", onPointerLeave);
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("contextmenu", onContextMenu);
    cleanupListeners.push(() => {
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerleave", onPointerLeave);
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("contextmenu", onContextMenu);
    });
  }

  // 4. 夜光模式：柔和漂浮 3D 星尘粒子
  let starPoints = null;
  if (nightGlow) {
    const starCount = 70;
    const positions = new Float32Array(starCount * 3);
    const spread = maxDim * 1.45;
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread * 2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spread * 1.6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 1.6;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffe8a3,
      size: Math.max(0.18, maxDim * 0.022),
      transparent: true,
      opacity: 0.85
    });
    disposables.push(starGeom, starMat);
    starPoints = new THREE.Points(starGeom, starMat);
    scene.add(starPoints);
  }

  // 自适应容器尺寸
  const updateSize = () => {
    const w = Math.max(160, container.clientWidth || 320);
    const h = Math.max(160, container.clientHeight || 280);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  updateSize();

  let resizeObserver = null;
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
  }

  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    // 熨烫挂件轻微呼吸漂浮感
    if (isIroned) {
      rootGroup.position.y = Math.sin(t * 1.8) * 0.16;
    }
    if (starPoints) {
      starPoints.rotation.y = t * 0.08;
    }
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  return {
    updateBeads(nextPlacedMap) {
      if (disposed) return 0;
      const cnt = syncBeadInstances(nextPlacedMap);
      syncGuideInstances(nextPlacedMap);
      return cnt;
    },
    setBrush(colorCode, nextTool = "brush") {
      currentBrushColor = colorCode;
      currentTool = nextTool;
      updateGhostAppearance();
    },
    setAutoSpin(enabled) {
      controls.autoRotate = Boolean(enabled);
    },
    resetView() {
      camera.position.copy(defaultPos);
      controls.target.set(0, targetY, 0);
      controls.autoRotate = false;
      controls.update();
    },
    zoomBy(factor) {
      const dir = camera.position.clone().sub(controls.target);
      const nextLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, dir.length() * factor));
      dir.setLength(nextLen);
      camera.position.copy(controls.target).add(dir);
      controls.update();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cleanupListeners.forEach((fn) => fn());
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      controls.dispose();
      disposables.forEach((d) => {
        try { d.dispose?.(); } catch (e) {}
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    }
  };
}
