import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { store } from "../store/index.js";
import { createBeadGeometryByShape } from "../utils/bead-geometry.js";
import { getBeadInfo } from "../utils/image-to-bead.js";
import { createPlayerController } from "../utils/player-controller.js";
import { buildTownArtworkMesh, buildTownPrefabMesh } from "../utils/three-town-props.js";
import { applyWorldBgTheme } from "../utils/three-world-backdrops.js";
import {
  buildBeadAvatar as buildBeadCharacter,
  disposeSceneResources
} from "../utils/three-world-common.js";

/**
 * 创建经典中空倒角拼豆体素几何体（支持圆豆/方豆/星豆/爱豆）
 */
function createVoxelBeadGeometry(outerR = 0.44, innerR = 0.16, height = 0.72) {
  const beadShape = store.getState().beadShape || "round";
  return createBeadGeometryByShape(beadShape, {
    outerR,
    innerR,
    height,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    upright: true
  });
}

/**
 * 生成悬浮文字/表情牌贴图（CanvasTexture）
 */
function createLabelSprite(text, bgColor = "rgba(255,255,255,0.92)", textColor = "#34323D", scaleW = 2.6) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  const r = 36;
  const x = 16;
  const y = 18;
  const w = 480;
  const h = 92;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();

  ctx.strokeStyle = "rgba(206, 132, 155, 0.45)";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = "900 40px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * 0.25, 1);
  sprite.renderOrder = 20;
  return { sprite, tex, mat };
}

/**
 * 挂载 3D 拼豆探索小镇（Three.js + InstancedMesh 拼豆体素世界）
 */
export function mountBeadWorldScene(container, sceneConfig, options = {}) {
  const {
    collectedIds = new Set(),
    completedNpcIds = new Set(),
    gridSize: optGridSize = 0,
    customBlocks = {},
    placedProps = [],
    onProximityChange = () => {},
    onCollect = () => {},
    onTalkNpc = () => {},
    onBuildBlock = () => {},
    onBuildProp = () => {},
    onRemoveProp = () => {},
    onCameraModeChange = () => {}
  } = options;

  const gridSize = Number(optGridSize) || sceneConfig.gridSize || 22;
  const half = Math.floor(gridSize / 2);

  const width = Math.max(320, container.clientWidth || 900);
  const height = Math.max(360, container.clientHeight || 560);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, Math.max(520, gridSize * 4.6));
  camera.position.set(0, Math.max(7.2, Math.min(28, half * 0.72)), Math.max(15.5, Math.min(52, half * 1.35)));

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const worldBgDisposables = [];
  const worldBgCtrl = applyWorldBgTheme({
    scene,
    renderer,
    container,
    bgId: store.getState().worldBg || "cream",
    clearRadius: half + 10,
    undersideRadius: half + 1.4,
    undersideTopY: -0.05,
    disposables: worldBgDisposables
  });

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 5.5;
  controls.maxDistance = Math.max(24, Math.min(185, half * 1.4));
  controls.maxPolarAngle = worldBgCtrl.preset.id === "skycastle" ? Math.PI * 0.76 : Math.PI * 0.44;
  controls.minPolarAngle = 0.28;

  // 柔和阳光 + 半球柔光
  const hemiLight = new THREE.HemisphereLight("#FFFDF9", "#D7D2E2", 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight("#FFF6E8", 1.35);
  sunLight.position.set(14, 22, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = Math.max(80, Math.min(160, gridSize * 1.8));
  const d = Math.min(48, half + 5);
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  // ========= 1. 拼豆体素世界建筑与地形（InstancedMesh 高性能渲染） =========
  const beadInstances = []; // { x, y, z, color, scaleY }

  const pushBead = (x, y, z, color, scaleY = 1) => {
    beadInstances.push({ x, y, z, color, scaleY });
  };

  // 1.1 拼豆钉板地形（核心 32×32 内使用真 3D 倒角拼豆体素，外围扩建至 126×126 使用高精拼豆纹理平台保持 60fps 丝滑！）
  const voxelHalf = Math.min(half, 16);
  for (let gx = -voxelHalf; gx <= voxelHalf; gx++) {
    for (let gz = -voxelHalf; gz <= voxelHalf; gz++) {
      let col = (gx + gz) % 2 === 0 ? "#B8D6C1" : "#C2DEC9"; // 低饱和莫兰迪薄荷草地
      let sy = 0.45;

      // 慢跑环形步道（奶油燕麦石板）
      const distCenter = Math.hypot(gx, gz);
      if (Math.abs(distCenter - 6.8) < 1.15 && !(gx > 3 && gz > -1 && gz < 5)) {
        col = (gx + gz) % 2 === 0 ? "#EFE4D4" : "#E8DAC6";
        sy = 0.5;
      }

      // 东侧小鱼塘（温柔雾霾蓝）
      if (gx >= 4 && gx <= 9 && gz >= -1 && gz <= 4) {
        col = (gx + gz) % 2 === 0 ? "#8EBAD6" : "#9EC6DF";
        sy = 0.28;
      }

      // 公园中北野餐格子垫（粉白马卡龙拼豆格）
      if (gx >= -2 && gx <= 2 && gz >= -6 && gz <= -3) {
        col = (gx + gz) % 2 === 0 ? "#F2C6D4" : "#FFF8FA";
        sy = 0.56;
      }

      // 西北拼豆小屋前院
      if (gx >= -8 && gx <= -3 && gz >= -8 && gz <= -4) {
        col = (gx + gz) % 2 === 0 ? "#EADED0" : "#E2D3C2";
        sy = 0.5;
      }

      // 扩建外环新城区域（22×22 之外的新地块：十字林荫大道 + 莫兰迪建造草坪广场）
      if (Math.abs(gx) > 11 || Math.abs(gz) > 11) {
        if (Math.abs(gx) <= 1 || Math.abs(gz) <= 1) {
          col = (gx + gz) % 2 === 0 ? "#EFE4D4" : "#E7D9C6";
          sy = 0.5;
        } else if (Math.abs(gx) >= half - 1 || Math.abs(gz) >= half - 1) {
          col = (gx + gz) % 2 === 0 ? "#D9E4EC" : "#CFDDE8";
          sy = 0.48;
        } else {
          col = (gx + gz) % 2 === 0 ? "#C4DFCA" : "#CEE6D3";
          sy = 0.46;
        }
      }

      pushBead(gx, -0.32, gz, col, sy);
    }
  }

  // 超大扩建外围地块（36×36 ~ 126×126）：程序化 1×1 拼豆钉孔草坪大平台 + 十字石板主干道，2 个三角形实现 15,000+ 格无卡顿建造！
  if (half > voxelHalf) {
    const tileCanvas = document.createElement("canvas");
    tileCanvas.width = 128;
    tileCanvas.height = 128;
    const tCtx = tileCanvas.getContext("2d");
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const x = c * 64;
        const y = r * 64;
        tCtx.fillStyle = (r + c) % 2 === 0 ? "#C3DEC9" : "#CEE6D4";
        tCtx.fillRect(x, y, 64, 64);
        tCtx.strokeStyle = "rgba(110, 145, 120, 0.22)";
        tCtx.lineWidth = 2;
        tCtx.strokeRect(x + 2, y + 2, 60, 60);
        // 拼豆中心小孔纹理
        tCtx.fillStyle = "rgba(95, 130, 108, 0.26)";
        tCtx.beginPath();
        tCtx.arc(x + 32, y + 32, 9, 0, Math.PI * 2);
        tCtx.fill();
      }
    }
    const groundTex = new THREE.CanvasTexture(tileCanvas);
    groundTex.colorSpace = THREE.SRGBColorSpace;
    groundTex.wrapS = THREE.RepeatWrapping;
    groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(gridSize / 2, gridSize / 2);
    groundTex.anisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);

    const megaFloor = new THREE.Mesh(
      new THREE.BoxGeometry(gridSize + 1, 0.42, gridSize + 1),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.72, metalness: 0.02 })
    );
    megaFloor.position.y = -0.22;
    megaFloor.receiveShadow = true;
    scene.add(megaFloor);

    // 十字奶油石板林荫大道（贯通东西南北 126 格！）
    const roadMat = new THREE.MeshStandardMaterial({ color: "#EFE4D4", roughness: 0.76 });
    const roadNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, gridSize), roadMat);
    roadNS.position.y = 0.02;
    roadNS.receiveShadow = true;
    const roadEW = new THREE.Mesh(new THREE.BoxGeometry(gridSize, 0.06, 3.2), roadMat);
    roadEW.position.y = 0.02;
    roadEW.receiveShadow = true;
    scene.add(roadNS, roadEW);

    // 外圈优雅淡蓝石板边界框
    const borderMat = new THREE.MeshStandardMaterial({ color: "#D2E1EC", roughness: 0.6 });
    const bLen = gridSize + 1.4;
    const bN = new THREE.Mesh(new THREE.BoxGeometry(bLen, 0.16, 1.2), borderMat);
    bN.position.set(0, 0.04, -half - 0.5);
    const bS = bN.clone();
    bS.position.z = half + 0.5;
    const bE = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, bLen), borderMat);
    bE.position.set(half + 0.5, 0.04, 0);
    const bW = bE.clone();
    bW.position.x = -half - 0.5;
    scene.add(bN, bS, bE, bW);
  }

  // 1.2 拼豆大树（莫兰迪樱花粉 & 薄荷绿树冠）
  const addBeadTree = (tx, tz, leafA, leafB) => {
    pushBead(tx, 0.08, tz, "#B58D6E", 1.1);
    pushBead(tx, 0.85, tz, "#A87F60", 1.1);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
        pushBead(tx + dx * 0.85, 1.6, tz + dz * 0.85, (dx + dz) % 2 === 0 ? leafA : leafB, 1.0);
      }
    }
    pushBead(tx, 2.35, tz, leafA, 1.0);
  };

  addBeadTree(-9, 7, "#E8B4C4", "#F2C8D5"); // 樱花拼豆树
  addBeadTree(9, 7, "#9CC7B1", "#B0D6C2");  // 薄荷拼豆树
  addBeadTree(-9, -2, "#9CC7B1", "#B6DBC6");
  addBeadTree(9, -6, "#E8B4C4", "#F4CFD9");
  addBeadTree(0, -9, "#C5B8DF", "#D8CEEC"); // 香芋拼豆树
  addBeadTree(8, -9, "#9CC7B1", "#B0D6C2");

  // 1.3 西北周末拼豆小屋（做家务 / 擦窗户场景）
  for (let wx = -8; wx <= -5; wx++) {
    for (let wy = 0; wy < 3; wy++) {
      pushBead(wx, 0.08 + wy * 0.78, -8, wy === 1 && wx === -6 ? "#A7D3EC" : "#F5E9DC", 1.0);
    }
    // 屋顶藕粉色拼豆瓦
    pushBead(wx, 2.45, -8, "#D493A7", 0.9);
    pushBead(wx, 2.45, -7, "#E0A6B8", 0.9);
  }
  pushBead(-7, 3.15, -7.5, "#C77D94", 0.9);
  pushBead(-6, 3.15, -7.5, "#C77D94", 0.9);

  // 1.4 池塘木栈道 & 钓鱼围栏
  for (let px = 4; px <= 6; px++) {
    pushBead(px, 0.02, 2, "#C9A179", 0.45);
  }

  // 1.5 小花丛点缀
  const flowerCoords = [
    [-3, 6, "#E7A5BA"], [-2, 6, "#EED19A"], [4, 6, "#B9AED8"],
    [-8, 3, "#E7A5BA"], [3, -2, "#EED19A"], [7, -3, "#E7A5BA"]
  ];
  flowerCoords.forEach(([fx, fz, fc]) => {
    pushBead(fx, 0.06, fz, fc, 0.45);
  });

  const voxelGeo = createVoxelBeadGeometry(0.45, 0.16, 0.72);
  const voxelMat = new THREE.MeshPhysicalMaterial({
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.38,
    clearcoatRoughness: 0.3
  });
  const worldMesh = new THREE.InstancedMesh(voxelGeo, voxelMat, beadInstances.length);
  worldMesh.receiveShadow = true;
  worldMesh.castShadow = true;

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  beadInstances.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(1, b.scaleY, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    worldMesh.setMatrixAt(i, dummy.matrix);
    colorTmp.set(b.color);
    worldMesh.setColorAt(i, colorTmp);
  });
  worldMesh.instanceMatrix.needsUpdate = true;
  if (worldMesh.instanceColor) worldMesh.instanceColor.needsUpdate = true;
  scene.add(worldMesh);

  // 透明点击地面平面（用于点击地面自动寻路）
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 2 + 1, half * 2 + 1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = 0.06;
  scene.add(groundPlane);

  // 点击地面后的目标光圈
  const destRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.44, 24),
    new THREE.MeshBasicMaterial({ color: "#CE849B", side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  destRing.rotation.x = -Math.PI / 2;
  destRing.position.y = 0.12;
  destRing.visible = false;
  scene.add(destRing);

  // ========= 1.6 玩家自由建造层（多层拼豆方块 + 预制建筑家具 + 个人 3D 作品雕塑） =========
  const BLOCK_STEP = 0.84;
  const MAX_CUSTOM_LAYERS = 12;
  const customBlockMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.65
  });
  const customBlockInst = new THREE.InstancedMesh(voxelGeo, customBlockMat, 12000);
  customBlockInst.castShadow = true;
  customBlockInst.receiveShadow = true;
  customBlockInst.count = 0;
  scene.add(customBlockInst);

  let customBlockCoords = []; // [{ gx, gz, y, key }]
  let customBlocksRef = customBlocks || {};

  const syncCustomBlocks = (blocksObj) => {
    customBlocksRef = blocksObj || {};
    customBlockCoords = [];
    let count = 0;
    for (const [key, code] of Object.entries(customBlocksRef)) {
      if (!code || code === "." || count >= 12000) continue;
      const parts = key.split(",").map(Number);
      if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) continue;
      const [gx, gz, y] = parts;
      if (Math.abs(gx) > half || Math.abs(gz) > half || y < 0 || y >= MAX_CUSTOM_LAYERS) continue;
      const info = getBeadInfo(code);
      if (!info) continue;
      dummy.position.set(gx, 0.06 + y * BLOCK_STEP, gz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      customBlockInst.setMatrixAt(count, dummy.matrix);
      colorTmp.set(info.hex);
      customBlockInst.setColorAt(count, colorTmp);
      customBlockCoords.push({ gx, gz, y, key });
      count++;
    }
    customBlockInst.count = count;
    customBlockInst.instanceMatrix.needsUpdate = true;
    if (customBlockInst.instanceColor) customBlockInst.instanceColor.needsUpdate = true;
    customBlockInst.computeBoundingSphere();
  };
  syncCustomBlocks(customBlocksRef);

  const placedPropsGroup = new THREE.Group();
  scene.add(placedPropsGroup);
  let propHitBoxes = [];
  const activeBeadShape = store.getState().beadShape || "round";

  const syncPlacedProps = (propsArr) => {
    while (placedPropsGroup.children.length > 0) {
      const child = placedPropsGroup.children[0];
      placedPropsGroup.remove(child);
      disposeSceneResources(child, []);
    }
    propHitBoxes = [];
    (propsArr || []).forEach((prop) => {
      const wrapper = new THREE.Group();
      wrapper.position.set(prop.gx, 0.06, prop.gz);
      wrapper.rotation.y = Number(prop.rotY) || 0;
      const mesh =
        prop.type === "artwork"
          ? buildTownArtworkMesh(prop, activeBeadShape)
          : buildTownPrefabMesh(prop.type);
      wrapper.add(mesh);

      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.6, 2.1),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.y = 1.3;
      hitBox.userData = { propId: prop.id };
      wrapper.add(hitBox);
      propHitBoxes.push(hitBox);

      placedPropsGroup.add(wrapper);
    });
  };
  syncPlacedProps(placedProps);

  // 建造模式悬浮幽灵预览（方块幽灵豆 / 摆放光环 / 拆除红框）
  let buildMode = "explore"; // "explore" | "build"
  let buildTool = "block"; // "block" | "prefab" | "artwork" | "demolish"
  let buildColorCode = "R";
  let buildRotY = 0;

  const ghostBeadMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(getBeadInfo(buildColorCode)?.hex || "#FF6B9D"),
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  });
  const ghostBeadMesh = new THREE.Mesh(voxelGeo, ghostBeadMat);
  ghostBeadMesh.visible = false;
  scene.add(ghostBeadMesh);

  const buildRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.95, 28),
    new THREE.MeshBasicMaterial({ color: "#67E8F9", side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  buildRingMesh.rotation.x = -Math.PI / 2;
  buildRingMesh.position.y = 0.14;
  buildRingMesh.visible = false;
  scene.add(buildRingMesh);

  const demolishBoxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, BLOCK_STEP + 0.08, 1.06),
    new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.38, depthWrite: false })
  );
  demolishBoxMesh.visible = false;
  scene.add(demolishBoxMesh);

  // 天空漂浮 3D 拼豆小风筝（Unit 1 标志！）
  const kiteGroup = new THREE.Group();
  const kiteGeo = new THREE.OctahedronGeometry(0.65, 0);
  const kiteMat = new THREE.MeshPhysicalMaterial({ color: "#E598B0", roughness: 0.3, clearcoat: 0.5 });
  const kiteBody = new THREE.Mesh(kiteGeo, kiteMat);
  kiteBody.scale.set(0.9, 1.25, 0.25);
  kiteGroup.add(kiteBody);
  kiteGroup.position.set(1.5, 5.4, -3.5);
  scene.add(kiteGroup);

  // ========= 2. 主角拼豆小人 =========
  const player = buildBeadCharacter("#D995AA", "#8BB0D2", false);
  const spawn = sceneConfig.spawn || { x: 0, z: 7 };
  player.position.set(spawn.x, 0.06, spawn.z);
  scene.add(player);

  // ========= 3. 发光可收集 3D 词汇拼豆物件 =========
  const collectibleEntries = [];
  const interactables = [];

  (sceneConfig.collectibles || []).forEach((item) => {
    const grp = new THREE.Group();
    grp.position.set(item.pos.x, 0.08, item.pos.z);

    // 地面柔光圆环
    const ringMat = new THREE.MeshBasicMaterial({
      color: item.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.64, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    grp.add(ring);

    // 悬浮旋转的 3D 中空拼豆宝石
    const gemGeo = createVoxelBeadGeometry(0.36, 0.14, 0.34);
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: item.color,
      emissive: item.color,
      emissiveIntensity: 0.28,
      roughness: 0.2,
      clearcoat: 0.8
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.y = 0.85;
    gem.rotation.x = Math.PI / 4;
    grp.add(gem);

    const isCollected = collectedIds.has(item.id);
    const labelText = isCollected ? `✅ ${item.emoji} ${item.word}` : `${item.emoji} ${item.word}`;
    const label = createLabelSprite(
      labelText,
      isCollected ? "rgba(232,248,240,0.92)" : "rgba(255,255,255,0.94)",
      isCollected ? "#2D7054" : "#34323D",
      2.65
    );
    label.sprite.position.set(0, 1.85, 0);
    grp.add(label.sprite);

    if (isCollected) {
      gem.scale.setScalar(0.62);
      ringMat.opacity = 0.22;
    }

    // 隐形点击碰撞球
    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.9;
    hitMesh.userData = { interactType: "collectible", item };
    grp.add(hitMesh);
    interactables.push(hitMesh);

    scene.add(grp);
    collectibleEntries.push({ item, grp, gem, ringMat, label, collected: isCollected });
  });

  // ========= 4. 3D 拼豆 NPC =========
  const npcEntries = [];
  (sceneConfig.npcs || []).forEach((npc) => {
    const grp = new THREE.Group();
    grp.position.set(npc.pos.x, 0.06, npc.pos.z);

    const mesh = buildBeadCharacter(npc.bodyColor, npc.accentColor, npc.id === "mochi");
    grp.add(mesh);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: npc.accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    grp.add(ring);

    const isDone = completedNpcIds.has(npc.id);
    const label = createLabelSprite(
      `${isDone ? "✅" : "💬"} ${npc.avatar} ${npc.name}`,
      isDone ? "rgba(232,248,240,0.94)" : "rgba(255,244,248,0.95)",
      isDone ? "#2D7054" : "#8C425E",
      2.9
    );
    label.sprite.position.set(0, 2.25, 0);
    grp.add(label.sprite);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 2.1, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.0;
    hitMesh.userData = { interactType: "npc", npc };
    grp.add(hitMesh);
    interactables.push(hitMesh);

    scene.add(grp);
    npcEntries.push({ npc, grp, mesh, label, done: isDone });
  });

  // ========= 5. 移动控制（WASD + 方向键 + 点击地面自动走 + 点击物体互动 + 第一/第三视角切换） =========
  const keys = { w: false, a: false, s: false, d: false };
  let moveTarget = null;
  let pendingInteract = null;
  let lastProximityKey = "";
  let currentProximity = null;
  let pointerDownPos = null;

  // 第一视角状态（拖拽环顾四周，WASD 沿视线漫步/飞行，按 V 随时切换！）
  let cameraMode = "third"; // "third" | "first"
  let fpYaw = 0;
  let fpPitch = -0.06;
  let fpDragging = false;
  let fpLastX = 0;
  let fpLastY = 0;

  const setCameraMode = (nextMode) => {
    const mode = nextMode === "first" ? "first" : "third";
    if (mode === cameraMode) return cameraMode;
    cameraMode = mode;
    if (cameraMode === "first") {
      player.visible = false;
      controls.enabled = false;
      // 初始化第一视角朝向与当前角色面朝方向一致
      fpYaw = player.rotation.y + Math.PI;
      fpPitch = -0.06;
      camera.rotation.order = "YXZ";
    } else {
      player.visible = true;
      controls.enabled = true;
      controls.target.set(player.position.x, Math.max(1.0, player.position.y + 0.95), player.position.z);
      const backDist = 11.5;
      camera.position.set(
        player.position.x + Math.sin(fpYaw) * backDist,
        player.position.y + 7.2,
        player.position.z + Math.cos(fpYaw) * backDist
      );
      controls.update();
    }
    onCameraModeChange(cameraMode);
    return cameraMode;
  };

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const onKeyDown = (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") { keys.w = true; moveTarget = null; }
    if (k === "s" || k === "arrowdown") { keys.s = true; moveTarget = null; }
    if (k === "a" || k === "arrowleft") { keys.a = true; moveTarget = null; }
    if (k === "d" || k === "arrowright") { keys.d = true; moveTarget = null; }
    if (k === "v") {
      setCameraMode(cameraMode === "first" ? "third" : "first");
      return;
    }
    if (k === "e" && currentProximity) {
      triggerInteract(currentProximity);
    }
    playerCtrl.handleKeyDown(e);
  };
  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") keys.w = false;
    if (k === "s" || k === "arrowdown") keys.s = false;
    if (k === "a" || k === "arrowleft") keys.a = false;
    if (k === "d" || k === "arrowright") keys.d = false;
    playerCtrl.handleKeyUp(e);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const computeBuildHit = (clientX, clientY, forceDemolish = false) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const isDemolish = forceDemolish || buildTool === "demolish";

    // 1. 拆除模式优先检测预制建筑/作品雕塑，再检测自定义拼豆方块
    if (isDemolish) {
      if (propHitBoxes.length > 0) {
        const pHit = raycaster.intersectObjects(propHitBoxes, false)[0];
        if (pHit && pHit.object.userData.propId) {
          const wp = pHit.object.parent.position;
          return { kind: "remove_prop", propId: pHit.object.userData.propId, x: wp.x, y: 1.1, z: wp.z };
        }
      }
      if (customBlockInst.count > 0) {
        const bHit = raycaster.intersectObject(customBlockInst, false)[0];
        if (bHit && customBlockCoords[bHit.instanceId]) {
          const c = customBlockCoords[bHit.instanceId];
          return { kind: "remove_block", gx: c.gx, gz: c.gz, y: c.y };
        }
      }
      return null;
    }

    // 2. 自由砌拼豆模式：点已有方块顶部/侧面可多层堆叠，否则落在地面 y=0
    if (buildTool === "block") {
      if (customBlockInst.count > 0) {
        const bHit = raycaster.intersectObject(customBlockInst, false)[0];
        if (bHit && customBlockCoords[bHit.instanceId]) {
          const c = customBlockCoords[bHit.instanceId];
          const n = bHit.face?.normal || new THREE.Vector3(0, 1, 0);
          let ngx = c.gx;
          let ngz = c.gz;
          let ny = c.y;
          if (n.y > 0.35) ny += 1;
          else if (Math.abs(n.x) >= Math.abs(n.z)) ngx += n.x > 0 ? 1 : -1;
          else ngz += n.z > 0 ? 1 : -1;
          if (Math.abs(ngx) <= half && Math.abs(ngz) <= half && ny >= 0 && ny < MAX_CUSTOM_LAYERS) {
            while (ny < MAX_CUSTOM_LAYERS && customBlocksRef[`${ngx},${ngz},${ny}`]) ny++;
            if (ny < MAX_CUSTOM_LAYERS) return { kind: "place_block", gx: ngx, gz: ngz, y: ny };
          }
        }
      }
      const gHit = raycaster.intersectObject(groundPlane, false)[0];
      if (gHit) {
        const gx = Math.max(-half, Math.min(half, Math.round(gHit.point.x)));
        const gz = Math.max(-half, Math.min(half, Math.round(gHit.point.z)));
        let y = 0;
        while (y < MAX_CUSTOM_LAYERS && customBlocksRef[`${gx},${gz},${y}`]) y++;
        if (y < MAX_CUSTOM_LAYERS) return { kind: "place_block", gx, gz, y };
      }
      return null;
    }

    // 3. 摆建筑/家具 或 摆我的 3D 作品雕塑：落在地面网格点上
    const gHit = raycaster.intersectObject(groundPlane, false)[0];
    if (gHit) {
      const gx = Math.max(-half + 1, Math.min(half - 1, Math.round(gHit.point.x)));
      const gz = Math.max(-half + 1, Math.min(half - 1, Math.round(gHit.point.z)));
      return { kind: "place_prop", gx, gz };
    }
    return null;
  };

  const hideBuildPreviews = () => {
    ghostBeadMesh.visible = false;
    buildRingMesh.visible = false;
    demolishBoxMesh.visible = false;
  };

  const onPointerMove = (e) => {
    if (cameraMode === "first" && fpDragging) {
      const dx = e.clientX - fpLastX;
      const dy = e.clientY - fpLastY;
      fpLastX = e.clientX;
      fpLastY = e.clientY;
      fpYaw -= dx * 0.0055;
      fpPitch = Math.max(-1.22, Math.min(1.15, fpPitch - dy * 0.0045));
    }
    if (buildMode !== "build") {
      hideBuildPreviews();
      return;
    }
    const hit = computeBuildHit(e.clientX, e.clientY, false);
    hideBuildPreviews();
    if (!hit) return;
    if (hit.kind === "place_block") {
      ghostBeadMesh.visible = true;
      ghostBeadMesh.position.set(hit.gx, 0.06 + hit.y * BLOCK_STEP, hit.gz);
    } else if (hit.kind === "place_prop") {
      buildRingMesh.visible = true;
      buildRingMesh.position.set(hit.gx, 0.14, hit.gz);
    } else if (hit.kind === "remove_block") {
      demolishBoxMesh.visible = true;
      demolishBoxMesh.scale.set(1, 1, 1);
      demolishBoxMesh.position.set(hit.gx, 0.06 + hit.y * BLOCK_STEP + BLOCK_STEP / 2, hit.gz);
    } else if (hit.kind === "remove_prop") {
      demolishBoxMesh.visible = true;
      demolishBoxMesh.scale.set(2.0, 2.5, 2.0);
      demolishBoxMesh.position.set(hit.x, hit.y, hit.z);
    }
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    pointerDownPos = { x: e.clientX, y: e.clientY, button: e.button };
    if (cameraMode === "first" && e.button === 0) {
      fpDragging = true;
      fpLastX = e.clientX;
      fpLastY = e.clientY;
    }
  };

  const onPointerUp = (e) => {
    fpDragging = false;
    if (!pointerDownPos) return;
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    const btn = pointerDownPos.button;
    pointerDownPos = null;
    if (moved > 7) return; // 拖拽旋转视角不触发行走或建造

    // 建造模式：左键建造/拆除，右键快捷拆除
    if (buildMode === "build") {
      const hit = computeBuildHit(e.clientX, e.clientY, btn === 2);
      if (!hit) return;
      if (hit.kind === "place_block") onBuildBlock(hit.gx, hit.gz, hit.y, "place");
      else if (hit.kind === "remove_block") onBuildBlock(hit.gx, hit.gz, hit.y, "erase");
      else if (hit.kind === "place_prop") onBuildProp(hit.gx, hit.gz, buildRotY);
      else if (hit.kind === "remove_prop") onRemoveProp(hit.propId);
      onPointerMove(e);
      return;
    }

    if (btn !== 0) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    // 优先检测是否点击了词汇物件或 NPC
    const hitObj = raycaster.intersectObjects(interactables, false)[0];
    if (hitObj && hitObj.object.userData.interactType) {
      const data = hitObj.object.userData;
      const targetPos = data.interactType === "npc" ? data.npc.pos : data.item.pos;
      const dist = Math.hypot(player.position.x - targetPos.x, player.position.z - targetPos.z);
      if (dist <= 2.6) {
        triggerInteract(data);
      } else {
        moveTarget = new THREE.Vector3(targetPos.x, 0.06, targetPos.z);
        pendingInteract = data;
        destRing.position.set(targetPos.x, 0.12, targetPos.z);
        destRing.visible = true;
      }
      return;
    }

    // 否则点击地面走过去
    const groundHit = raycaster.intersectObject(groundPlane, false)[0];
    if (groundHit) {
      const tx = Math.max(-half + 1, Math.min(half - 1, groundHit.point.x));
      const tz = Math.max(-half + 1, Math.min(half - 1, groundHit.point.z));
      moveTarget = new THREE.Vector3(tx, 0.06, tz);
      pendingInteract = null;
      destRing.position.set(tx, 0.12, tz);
      destRing.visible = true;
    }
  };

  const onContextMenu = (e) => {
    if (buildMode === "build") e.preventDefault();
  };

  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("contextmenu", onContextMenu);

  function triggerInteract(target) {
    if (!target) return;
    if (target.interactType === "collectible") {
      onCollect(target.item);
    } else if (target.interactType === "npc") {
      // NPC 转身面向主角
      const entry = npcEntries.find((n) => n.npc.id === target.npc.id);
      if (entry) {
        const dx = player.position.x - entry.grp.position.x;
        const dz = player.position.z - entry.grp.position.z;
        entry.mesh.rotation.y = Math.atan2(dx, dz);
      }
      onTalkNpc(target.npc);
    }
  }

  // ========= 6. 主渲染与动画循环 =========
  let rafId = 0;
  let disposed = false;
  let prevTime = performance.now();
  const playerStateListeners = [];
  const playerCtrl = createPlayerController({
    baseY: 0.06,
    baseSpeed: 6.4,
    onStateChange: (st) => playerStateListeners.forEach((fn) => fn(st))
  });
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const moveVec = new THREE.Vector3();

  const isInPond = (x, z) => x > 3.6 && x < 9.3 && z > -1.3 && z < 4.3 && !(Math.abs(z - 2) < 0.7 && x < 6.4);

  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const t = now * 0.001;

    // 键盘或点击目标移动
    moveVec.set(0, 0, 0);
    if (keys.w || keys.s || keys.a || keys.d) {
      camera.getWorldDirection(forwardVec);
      forwardVec.y = 0;
      forwardVec.normalize();
      rightVec.crossVectors(forwardVec, THREE.Object3D.DEFAULT_UP).normalize();
      if (keys.w) moveVec.add(forwardVec);
      if (keys.s) moveVec.sub(forwardVec);
      if (keys.d) moveVec.add(rightVec);
      if (keys.a) moveVec.sub(rightVec);
    } else if (moveTarget) {
      const dx = moveTarget.x - player.position.x;
      const dz = moveTarget.z - player.position.z;
      const dist = Math.hypot(dx, dz);
      const stopDist = pendingInteract ? 1.85 : 0.25;
      if (dist <= stopDist) {
        moveTarget = null;
        destRing.visible = false;
        if (pendingInteract) {
          const toRun = pendingInteract;
          pendingInteract = null;
          triggerInteract(toRun);
        }
      } else {
        moveVec.set(dx / dist, 0, dz / dist);
      }
    }

    const pState = playerCtrl.update({
      player,
      moveVec,
      dt,
      t,
      clampPosition(nx, nz, isFlying) {
        const limit = isFlying ? half + 6 : half - 0.6;
        const cx = Math.max(-limit, Math.min(limit, nx));
        const cz = Math.max(-limit, Math.min(limit, nz));
        // 飞行或起跳超过水面高度时可以自由飞越池塘！
        if (!isFlying && player.position.y < 0.7 && isInPond(cx, cz)) {
          moveTarget = null;
          destRing.visible = false;
          return null;
        }
        return { x: cx, z: cz };
      }
    });

    // 相机跟随（支持第一视角沉浸漫游 & 第三视角俯瞰跟随）
    if (cameraMode === "first") {
      camera.position.set(player.position.x, pState.y + 1.48, player.position.z);
      camera.rotation.order = "YXZ";
      camera.rotation.set(fpPitch, fpYaw, 0);
      player.rotation.y = fpYaw + Math.PI;
    } else {
      const prevTarget = controls.target.clone();
      controls.target.lerp(
        new THREE.Vector3(player.position.x, Math.max(1.0, pState.y + 0.95), player.position.z),
        Math.min(1, dt * 6)
      );
      camera.position.add(controls.target.clone().sub(prevTarget));
      controls.update();
    }

    // 漂浮风筝动画
    kiteGroup.position.y = 5.3 + Math.sin(t * 1.6) * 0.35;
    kiteGroup.rotation.y = Math.sin(t * 0.8) * 0.4;
    kiteGroup.rotation.z = Math.cos(t * 1.2) * 0.15;

    // 词汇拼豆宝石漂浮旋转 + 最近互动探测
    let bestTarget = null;
    let bestDist = 2.65;

    collectibleEntries.forEach((c, idx) => {
      c.gem.rotation.y = t * 1.8 + idx;
      c.gem.position.y = 0.82 + Math.sin(t * 2.6 + idx) * 0.14;
      const dist = Math.hypot(player.position.x - c.grp.position.x, player.position.z - c.grp.position.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestTarget = { interactType: "collectible", item: c.item, collected: c.collected };
      }
    });

    npcEntries.forEach((n, idx) => {
      n.mesh.position.y = Math.sin(t * 2.2 + idx * 1.5) * 0.05;
      const dist = Math.hypot(player.position.x - n.grp.position.x, player.position.z - n.grp.position.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestTarget = { interactType: "npc", npc: n.npc, done: n.done };
      }
    });

    const proxKey = bestTarget
      ? `${bestTarget.interactType}:${bestTarget.interactType === "npc" ? bestTarget.npc.id : bestTarget.item.id}`
      : "";
    if (proxKey !== lastProximityKey) {
      lastProximityKey = proxKey;
      currentProximity = bestTarget;
      onProximityChange(bestTarget);
    }

    if (destRing.visible) {
      const s = 1 + Math.sin(t * 8) * 0.14;
      destRing.scale.set(s, s, 1);
    }

    worldBgCtrl.update(dt, t);
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(animate);

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(320, container.clientWidth || 900);
    const h = Math.max(360, container.clientHeight || 560);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener("resize", onResize);

  return {
    setVirtualKey(dir, active) {
      if (dir in keys) {
        keys[dir] = !!active;
        if (active) moveTarget = null;
      }
    },
    triggerPlayerAction(act) {
      if (act === "jump") return playerCtrl.triggerJump();
      if (act === "fly") return playerCtrl.toggleFly();
      if (act === "sprint") return playerCtrl.toggleSprint();
      if (act === "emote") return playerCtrl.triggerEmote();
      return null;
    },
    setFlyVertical(dir, active) {
      playerCtrl.setFlyVertical(dir, active);
    },
    getPlayerState() {
      return playerCtrl.getState();
    },
    onPlayerStateChange(fn) {
      if (typeof fn === "function") playerStateListeners.push(fn);
    },
    resetCamera() {
      controls.target.set(player.position.x, Math.max(1.0, player.position.y + 0.9), player.position.z);
      camera.position.set(player.position.x, Math.max(7.2, player.position.y + 6.4), player.position.z + 8.5);
      controls.update();
    },
    triggerNearest() {
      if (currentProximity) triggerInteract(currentProximity);
    },
    markCollected(wordId) {
      const entry = collectibleEntries.find((c) => c.item.id === wordId);
      if (!entry || entry.collected) return;
      entry.collected = true;
      entry.gem.scale.setScalar(0.62);
      entry.ringMat.opacity = 0.22;
      entry.grp.remove(entry.label.sprite);
      entry.label.tex.dispose();
      entry.label.mat.dispose();
      const nextLabel = createLabelSprite(
        `✅ ${entry.item.emoji} ${entry.item.word}`,
        "rgba(232,248,240,0.92)",
        "#2D7054",
        2.65
      );
      nextLabel.sprite.position.set(0, 1.85, 0);
      entry.grp.add(nextLabel.sprite);
      entry.label = nextLabel;
    },
    markNpcDone(npcId) {
      const entry = npcEntries.find((n) => n.npc.id === npcId);
      if (!entry || entry.done) return;
      entry.done = true;
      entry.grp.remove(entry.label.sprite);
      entry.label.tex.dispose();
      entry.label.mat.dispose();
      const nextLabel = createLabelSprite(
        `✅ ${entry.npc.avatar} ${entry.npc.name}`,
        "rgba(232,248,240,0.94)",
        "#2D7054",
        2.9
      );
      nextLabel.sprite.position.set(0, 2.25, 0);
      entry.grp.add(nextLabel.sprite);
      entry.label = nextLabel;
    },
    setCameraMode,
    getCameraMode() {
      return cameraMode;
    },
    setBuildState({ mode, tool, colorCode, rotY } = {}) {
      if (mode) {
        buildMode = mode;
        if (buildMode !== "build") hideBuildPreviews();
      }
      if (tool) buildTool = tool;
      if (colorCode) {
        buildColorCode = colorCode;
        const info = getBeadInfo(colorCode);
        if (info) ghostBeadMat.color.set(info.hex);
      }
      if (typeof rotY === "number") buildRotY = rotY;
    },
    syncCustomBlocks,
    syncPlacedProps,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      controls.dispose();
      disposeSceneResources(scene, worldBgDisposables);
      renderer.dispose();
    }
  };
}
