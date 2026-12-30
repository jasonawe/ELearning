import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { store } from "../store/index.js";
import { createBeadGeometryByShape } from "../utils/bead-geometry.js";
import { applyWorldBgTheme } from "../utils/three-world-backdrops.js";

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

function createHubLabel(line1, line2 = "", accent = "#CE849B", scaleW = 3.1) {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = line2 ? 164 : 124;
  const ctx = canvas.getContext("2d");

  const pad = 14;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, 34);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 35px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line1, canvas.width / 2, line2 ? 62 : canvas.height / 2, w - 44);

  if (line2) {
    ctx.fillStyle = "#767282";
    ctx.font = "700 26px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
    ctx.fillText(line2, canvas.width / 2, 114, w - 44);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  sprite.renderOrder = 20;
  return { sprite, tex, mat };
}

function buildBeadAvatar(bodyHex, accentHex, isBunny = false) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: 0.34, clearcoat: 0.45 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: accentHex, roughness: 0.3, clearcoat: 0.5 });
  const skinMat = new THREE.MeshPhysicalMaterial({ color: isBunny ? "#FFF8FA" : "#FBE5D8", roughness: 0.42 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#342E3D", roughness: 0.3 });

  const footGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.22, 14);
  const leftFoot = new THREE.Mesh(footGeo, accentMat);
  leftFoot.position.set(-0.18, 0.11, 0);
  const rightFoot = new THREE.Mesh(footGeo, accentMat);
  rightFoot.position.set(0.18, 0.11, 0);
  group.add(leftFoot, rightFoot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.68, 16), bodyMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.52, 18), skinMat);
  head.position.y = 1.18;
  head.castShadow = true;
  group.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.13, 1.22, 0.33);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.13, 1.22, 0.33);
  group.add(eyeL, eyeR);

  const blushMat = new THREE.MeshBasicMaterial({ color: "#F2A7BE" });
  const blushGeo = new THREE.CircleGeometry(0.055, 10);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(-0.22, 1.13, 0.355);
  const blushR = new THREE.Mesh(blushGeo, blushMat);
  blushR.position.set(0.22, 1.13, 0.355);
  group.add(blushL, blushR);

  if (isBunny) {
    const earGeo = new THREE.CapsuleGeometry(0.09, 0.34, 6, 10);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.17, 1.66, 0);
    earL.rotation.z = 0.14;
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.17, 1.66, 0);
    earR.rotation.z = -0.14;
    group.add(earL, earR);
  } else {
    const bowGeo = new THREE.TorusGeometry(0.12, 0.055, 8, 14);
    const bowL = new THREE.Mesh(bowGeo, accentMat);
    bowL.position.set(-0.12, 1.49, 0.08);
    bowL.rotation.y = 0.4;
    const bowR = new THREE.Mesh(bowGeo, accentMat);
    bowR.position.set(0.12, 1.49, 0.08);
    bowR.rotation.y = -0.4;
    group.add(bowL, bowR);
  }

  group.userData = { leftFoot, rightFoot };
  return group;
}

/**
 * 生成 3D 英文欢迎横幅 & 空中英文词泡
 */
function createHubEnglishBanner(titleEn, subEn, accent = "#CE849B", scaleW = 8.4) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 186;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(255, 253, 251, 0.96)";
  ctx.beginPath();
  ctx.roundRect(12, 12, 876, 162, 40);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 46px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(titleEn, 450, 68, 820);

  ctx.fillStyle = "#6B5E7B";
  ctx.font = "800 30px 'PingFang SC', system-ui, sans-serif";
  ctx.fillText(subEn, 450, 128, 820);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  sprite.renderOrder = 19;
  return { sprite, tex, mat };
}

function createHubSkyBubble(enText, zhText, bgHex, borderHex) {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 136;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(12, 12, 456, 112, 56);
  ctx.fill();

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 32px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`🔊 ${enText}`, 240, 52, 412);

  ctx.fillStyle = "#7D6E8A";
  ctx.font = "700 23px 'PingFang SC', system-ui, sans-serif";
  ctx.fillText(zhText, 240, 94, 400);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.15, 0.9, 1);
  sprite.renderOrder = 17;
  return { sprite, tex, mat };
}

/**
 * 挂载「3D 拼豆岛首页」超大主广场（36×36 宏伟拼豆岛 + 全部单元传送门 + 工坊画架 + 我的世界小屋 + 丰富可点读英语元素）
 */
export function mountHomeHubScene(container, hubConfig, options = {}) {
  const {
    units = [],
    blindBoxCount = 0,
    onProximityChange = () => {},
    onSelectPortal = () => {},
    onSpeakText = () => {}
  } = options;

  const width = Math.max(320, container.clientWidth || 1000);
  const height = Math.max(380, container.clientHeight || 620);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 280);
  camera.position.set(0, 12.6, 25.5);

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
    clearRadius: 27,
    disposables: worldBgDisposables
  });

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 8.0;
  controls.maxDistance = 36;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minPolarAngle = 0.28;

  scene.add(new THREE.HemisphereLight("#FFFDF9", "#D7D2E2", 1.18));
  const sunLight = new THREE.DirectionalLight("#FFF6E8", 1.32);
  sunLight.position.set(22, 32, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  const sd = 24;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  scene.add(sunLight);

  // ========= 1. 36×36 超大莫兰迪拼豆主广场地形（面积扩大一倍以上！） =========
  const half = 18;
  const beads = [];
  const pushBead = (x, y, z, color, scaleY = 1) => beads.push({ x, y, z, color, scaleY });

  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
      const dist = Math.hypot(gx, gz);
      if (dist > half + 0.6) continue;

      let col = (gx + gz) % 2 === 0 ? "#BDD9C6" : "#C7E1CF";
      let sy = 0.46;

      // 中央大奶油拼豆圆广场
      if (dist <= 5.6) {
        col = (gx + gz) % 2 === 0 ? "#F6EDE3" : "#EFE3D6";
        sy = 0.54;
      } else if (Math.abs(dist - 13.0) < 1.35) {
        // 外环单元探索漫步大道
        col = (gx + gz) % 2 === 0 ? "#F2E6DA" : "#E8D9CA";
        sy = 0.51;
      } else if (Math.abs(dist - 8.6) < 0.85) {
        // 内环彩豆装饰花道
        const ringCols = ["#F2D3DE", "#EFE1C4", "#D2E3F0", "#D2E8DC"];
        col = ringCols[Math.abs(gx + gz) % ringCols.length];
        sy = 0.5;
      } else if (Math.abs(gx) <= 1.2 || Math.abs(gz) <= 1.2) {
        // 宽阔十字主干道
        col = (gx + gz) % 2 === 0 ? "#F3E8DC" : "#EBE0D2";
        sy = 0.5;
      }

      // 岛边柔雾蓝海水护岸圈
      if (dist > half - 1.1) {
        col = (gx + gz) % 2 === 0 ? "#96BFD9" : "#A6CBE2";
        sy = 0.3;
      }

      pushBead(gx, -0.32, gz, col, sy);
    }
  }

  // 装饰樱花/薄荷/香芋拼豆树（围绕大岛外缘）
  const addTree = (tx, tz, c1, c2) => {
    pushBead(tx, 0.08, tz, "#B58D6E", 1.15);
    pushBead(tx, 0.88, tz, "#A87F60", 1.15);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
        pushBead(tx + dx * 0.88, 1.68, tz + dz * 0.88, (dx + dz) % 2 === 0 ? c1 : c2, 1.0);
      }
    }
    pushBead(tx, 2.46, tz, c1, 1.0);
  };

  addTree(-15, -5, "#E8B4C4", "#F4CFD9");
  addTree(15, -5, "#9CC7B1", "#B6DBC6");
  addTree(-14, 7, "#C5B8DF", "#D8CEEC");
  addTree(14, 7, "#E8B4C4", "#F4CFD9");
  addTree(-10, 12, "#9CC7B1", "#B6DBC6");
  addTree(10, 12, "#C5B8DF", "#D8CEEC");
  addTree(-11, -12, "#E8B4C4", "#F4CFD9");
  addTree(11, -12, "#9CC7B1", "#B6DBC6");
  addTree(0, -15.5, "#9CC7B1", "#B6DBC6");

  // 🌈 宏伟跨岛莫兰迪彩虹拼豆大拱门（19 颗立体中空拼豆串联！）
  const rainbowColors = ["#E39EB2", "#E8BE92", "#EDE0A6", "#9BCAB4", "#98BEDB"];
  for (let i = 0; i <= 18; i++) {
    const tArch = i / 18;
    const ang = Math.PI * (0.1 + tArch * 0.8);
    const rx = Math.cos(ang) * 10.8;
    const ry = Math.sin(ang) * 7.6 + 0.3;
    const rz = -14.8;
    pushBead(rx, ry, rz, rainbowColors[i % rainbowColors.length], 0.95);
  }

  // 💐 四周莫兰迪小花丛点缀
  const flowerSpots = [
    [-7.2, 6.6, "#E8A6BC"], [-6.4, 7.2, "#F0D59C"], [-7.8, 7.4, "#C4B7DF"],
    [7.2, 6.6, "#E8A6BC"], [6.4, 7.2, "#A6D0BC"], [7.8, 7.4, "#F0D59C"],
    [-9.8, -0.4, "#E8A6BC"], [9.8, -0.4, "#C4B7DF"],
    [-5.4, -7.6, "#F0D59C"], [5.4, -7.6, "#E8A6BC"],
    [-3.6, 8.8, "#A6D0BC"], [3.6, 8.8, "#C4B7DF"],
    [-11.5, 4.2, "#E8A6BC"], [11.5, 4.2, "#F0D59C"]
  ];
  flowerSpots.forEach(([fx, fz, fc]) => pushBead(fx, 0.08, fz, fc, 0.42));

  // 🏮 广场六盏小路灯基座与灯柱
  const lampCoords = [
    [-5.2, 5.2], [5.2, 5.2], [-5.2, -5.2], [5.2, -5.2], [-10.2, 0], [10.2, 0]
  ];
  lampCoords.forEach(([lx, lz]) => {
    pushBead(lx, 0.08, lz, "#C9BDAF", 0.5);
    pushBead(lx, 0.65, lz, "#9C8F88", 1.15);
    pushBead(lx, 1.48, lz, "#9C8F88", 0.95);
  });

  // 🪑 广场四周 4 张奶油木长椅
  [[-6.8, 0.2], [6.8, 0.2], [0, 7.4], [0, -7.2]].forEach(([bx, bz], bi) => {
    if (bi < 2) {
      pushBead(bx, 0.08, bz - 0.55, "#C7A27E", 0.55);
      pushBead(bx, 0.08, bz + 0.55, "#C7A27E", 0.55);
      pushBead(bx, 0.48, bz - 0.45, "#DEC0A0", 0.32);
      pushBead(bx, 0.48, bz, "#DEC0A0", 0.32);
      pushBead(bx, 0.48, bz + 0.45, "#DEC0A0", 0.32);
    } else {
      pushBead(bx - 0.55, 0.08, bz, "#C7A27E", 0.55);
      pushBead(bx + 0.55, 0.08, bz, "#C7A27E", 0.55);
      pushBead(bx - 0.45, 0.48, bz, "#DEC0A0", 0.32);
      pushBead(bx, 0.48, bz, "#DEC0A0", 0.32);
      pushBead(bx + 0.45, 0.48, bz, "#DEC0A0", 0.32);
    }
  });

  // ⛲ 中央双层拼豆喷泉基座
  for (let fx = -1; fx <= 1; fx++) {
    for (let fz = -1; fz <= 1; fz++) {
      if (Math.abs(fx) + Math.abs(fz) <= 1) {
        pushBead(fx, 0.14, fz, fx === 0 && fz === 0 ? "#8EBAD6" : "#F3D3DF", 0.62);
      }
    }
  }
  pushBead(0, 0.66, 0, "#FFF6F2", 0.78);
  pushBead(0, 1.24, 0, "#9CC7E3", 0.5);

  const voxelGeo = createVoxelBeadGeometry(0.45, 0.16, 0.72);
  const voxelMat = new THREE.MeshPhysicalMaterial({
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.38,
    clearcoatRoughness: 0.3
  });
  const worldMesh = new THREE.InstancedMesh(voxelGeo, voxelMat, beads.length);
  worldMesh.receiveShadow = true;
  worldMesh.castShadow = true;
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  beads.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(1, b.scaleY, 1);
    dummy.updateMatrix();
    worldMesh.setMatrixAt(i, dummy.matrix);
    colorTmp.set(b.color);
    worldMesh.setColorAt(i, colorTmp);
  });
  worldMesh.instanceMatrix.needsUpdate = true;
  if (worldMesh.instanceColor) worldMesh.instanceColor.needsUpdate = true;
  scene.add(worldMesh);

  // ========= 1.5 丰富 3D 动态氛围装饰：路灯暖珠 + 喷泉水珠 + 漂浮云朵 + 热气球 + 蝴蝶 =========
  // 路灯发光灯珠
  const lanternGeo = new THREE.SphereGeometry(0.24, 12, 12);
  const lanternMat = new THREE.MeshBasicMaterial({ color: "#FFF3CE" });
  lampCoords.forEach(([lx, lz]) => {
    const bulb = new THREE.Mesh(lanternGeo, lanternMat);
    bulb.position.set(lx, 2.28, lz);
    scene.add(bulb);
  });

  // 中央喷泉动态水珠
  const fountainDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: "#B4DAF2",
    emissive: "#89C2E6",
    emissiveIntensity: 0.25,
    roughness: 0.12,
    clearcoat: 0.9
  });
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    scene.add(drop);
    fountainDrops.push({ mesh: drop, angle: (i / 8) * Math.PI * 2, phase: (i % 4) * 0.25 });
  }

  // 天空漂浮 3D 棉花糖云朵（适配超大岛视野）
  const cloudGroups = [];
  const cloudMat = new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.6, clearcoat: 0.2 });
  const cloudConfigs = [
    { x: -16, y: 9.2, z: -15, s: 1.25, speed: 0.24 },
    { x: 15, y: 9.8, z: -16, s: 1.35, speed: 0.18 },
    { x: -18, y: 8.2, z: 3, s: 1.05, speed: 0.22 },
    { x: 18, y: 8.4, z: 2, s: 1.1, speed: 0.2 },
    { x: 0, y: 10.6, z: -18, s: 1.2, speed: 0.15 }
  ];
  cloudConfigs.forEach((cfg) => {
    const cg = new THREE.Group();
    [
      [0, 0, 0, 0.95],
      [-0.85, -0.1, 0.1, 0.68],
      [0.85, -0.12, -0.05, 0.72],
      [0.2, 0.35, 0, 0.62]
    ].forEach(([cx, cy, cz, cr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 12), cloudMat);
      puff.position.set(cx, cy, cz);
      cg.add(puff);
    });
    cg.position.set(cfg.x, cfg.y, cfg.z);
    cg.scale.setScalar(cfg.s);
    scene.add(cg);
    cloudGroups.push({ grp: cg, baseX: cfg.x, baseY: cfg.y, speed: cfg.speed });
  });

  // 🎈 远景慢悠悠漂浮的莫兰迪拼豆热气球
  const balloonGroup = new THREE.Group();
  const balloonBody = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 18, 16),
    new THREE.MeshPhysicalMaterial({ color: "#E7A5BC", roughness: 0.35, clearcoat: 0.45 })
  );
  balloonBody.scale.set(1, 1.18, 1);
  const balloonBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.14, 10, 24),
    new THREE.MeshPhysicalMaterial({ color: "#FFF6EA", roughness: 0.35 })
  );
  balloonBand.rotation.x = Math.PI / 2;
  const balloonBasket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.28, 0.36, 12),
    new THREE.MeshPhysicalMaterial({ color: "#C9A179", roughness: 0.5 })
  );
  balloonBasket.position.y = -1.75;
  balloonGroup.add(balloonBody, balloonBand, balloonBasket);
  balloonGroup.position.set(-13.8, 8.2, -11.5);
  scene.add(balloonGroup);

  // 🎈 右侧第二只薄荷绿热气球（对称大场景氛围！）
  const balloonGroup2 = new THREE.Group();
  const b2Body = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 18, 16),
    new THREE.MeshPhysicalMaterial({ color: "#9CC7B1", roughness: 0.35, clearcoat: 0.45 })
  );
  b2Body.scale.set(1, 1.18, 1);
  const b2Band = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.13, 10, 24),
    new THREE.MeshPhysicalMaterial({ color: "#FFF6EA", roughness: 0.35 })
  );
  b2Band.rotation.x = Math.PI / 2;
  const b2Basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.26, 0.34, 12),
    new THREE.MeshPhysicalMaterial({ color: "#C9A179", roughness: 0.5 })
  );
  b2Basket.position.y = -1.62;
  balloonGroup2.add(b2Body, b2Band, b2Basket);
  balloonGroup2.position.set(13.6, 7.6, -11.0);
  scene.add(balloonGroup2);

  // 🦋 3 只在花丛上飞舞的 3D 拼豆小蝴蝶
  const butterflies = [];
  const bfColors = ["#E89CB4", "#B8A9DF", "#ECCB8E"];
  bfColors.forEach((hex, idx) => {
    const bf = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide });
    const wGeo = new THREE.CircleGeometry(0.18, 8);
    const leftW = new THREE.Mesh(wGeo, wMat);
    leftW.position.x = -0.14;
    const rightW = new THREE.Mesh(wGeo, wMat);
    rightW.position.x = 0.14;
    bf.add(leftW, rightW);
    scene.add(bf);
    butterflies.push({
      grp: bf,
      leftW,
      rightW,
      cx: idx === 0 ? -5.2 : idx === 1 ? 5.2 : 0,
      cz: idx === 0 ? 4.2 : idx === 1 ? 4.2 : -5.4,
      r: 1.5 + idx * 0.3,
      speed: 1.1 + idx * 0.25,
      phase: idx * 2.1
    });
  });

  // 🌊 岛屿外围柔和海水涟漪光圈
  const seaRipple = new THREE.Mesh(
    new THREE.RingGeometry(half + 0.45, half + 0.85, 48),
    new THREE.MeshBasicMaterial({ color: "#B8D9EE", side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  seaRipple.rotation.x = -Math.PI / 2;
  seaRipple.position.y = -0.05;
  scene.add(seaRipple);

  // 透明地面点击寻路层
  const groundPlane = new THREE.Mesh(
    new THREE.CircleGeometry(half - 0.8, 36),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = 0.08;
  scene.add(groundPlane);

  const destRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.44, 24),
    new THREE.MeshBasicMaterial({ color: "#CE849B", side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  destRing.rotation.x = -Math.PI / 2;
  destRing.position.y = 0.14;
  destRing.visible = false;
  scene.add(destRing);

  // ========= 2. 主角拼豆小人 =========
  const player = buildBeadAvatar("#D995AA", "#8BB0D2", false);
  player.position.set(0, 0.08, 4.8);
  scene.add(player);

  // ========= 3. 环绕大岛的单元 3D 传送门 + 中央地标 + 丰富可点读英语元素 =========
  const portals = [];
  const interactables = [];
  const skyBubbles = [];

  // 3.0 北侧彩虹拱门内侧正中巨型英语欢迎牌（点击朗读，不与顶栏重叠！）
  const welcomeBanner = createHubEnglishBanner(
    "✨ BEAD ENGLISH ISLAND · GRADE 5A ✨",
    "🔊 Learn English, Collect Beads & Explore 3D Worlds!",
    "#CE849B",
    9.2
  );
  welcomeBanner.sprite.position.set(0, 5.4, -14.2);
  scene.add(welcomeBanner.sprite);
  const bannerHit = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 1.8, 1.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bannerHit.position.set(0, 5.4, -14.2);
  bannerHit.userData = {
    speakData: {
      text: "Welcome to Bead English Island! Learn English, collect beads, and explore 3D worlds!",
      label: "Welcome to Bead English Island!"
    }
  };
  scene.add(bannerHit);
  interactables.push(bannerHit);

  // 3.05 6 颗高空漂浮的 3D 英语每日鼓励词泡（点击即听标准英文！）
  const homePhrases = [
    { en: "Practice makes perfect!", zh: "熟能生巧！", pos: { x: -11.5, y: 6.8, z: -7.5 }, bg: "#FFF5F8", bd: "#D98FA6" },
    { en: "English is fun!", zh: "英语真有趣！", pos: { x: -7.6, y: 8.6, z: -12.4 }, bg: "#F2F8FC", bd: "#769EC4" },
    { en: "You are amazing!", zh: "你太棒啦！", pos: { x: 7.6, y: 8.6, z: -12.4 }, bg: "#F2FAF6", bd: "#79B89D" },
    { en: "Never give up!", zh: "永不放弃！", pos: { x: 11.5, y: 6.8, z: -7.5 }, bg: "#F6F3FC", bd: "#9B8EC4" },
    { en: "Have a great day!", zh: "祝你今天愉快！", pos: { x: -12.5, y: 5.8, z: 2.2 }, bg: "#FFF9EE", bd: "#D8A267" },
    { en: "Keep going!", zh: "继续加油！", pos: { x: 12.5, y: 5.8, z: 2.2 }, bg: "#FDF4F7", bd: "#C98A9E" }
  ];
  homePhrases.forEach((hp, idx) => {
    const bub = createHubSkyBubble(hp.en, hp.zh, hp.bg, hp.bd);
    bub.sprite.position.set(hp.pos.x, hp.pos.y, hp.pos.z);
    scene.add(bub.sprite);
    const bHit = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    bHit.position.set(hp.pos.x, hp.pos.y, hp.pos.z);
    bHit.userData = { speakData: { text: hp.en, label: `${hp.en}（${hp.zh}）` } };
    scene.add(bHit);
    interactables.push(bHit);
    skyBubbles.push({ sprite: bub.sprite, hit: bHit, baseY: hp.pos.y, phase: idx * 1.05 });
  });

  // 3.08 广场 2 块英文欢迎木路牌
  const signPostMat = new THREE.MeshPhysicalMaterial({ color: "#C7A27E", roughness: 0.48 });
  [
    { x: -3.2, z: 7.4, t1: "🔊 LET'S GO!", t2: "Walk into any Unit Portal", say: "Let's go! Walk into any unit portal to start learning!", col: "#D98FA6" },
    { x: 3.2, z: 7.4, t1: "🔊 SPEAK ENGLISH!", t2: "Tap any sign to listen", say: "Speak English every day! Tap any English sign to listen!", col: "#769EC4" }
  ].forEach((sg) => {
    const sgGrp = new THREE.Group();
    sgGrp.position.set(sg.x, 0.08, sg.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 8), signPostMat);
    post.position.y = 0.68;
    sgGrp.add(post);
    const lbl = createHubLabel(sg.t1, sg.t2, sg.col, 2.75);
    lbl.sprite.position.set(0, 1.75, 0);
    sgGrp.add(lbl.sprite);
    const sHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 2.0, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    sHit.position.y = 1.1;
    sHit.userData = { speakData: { text: sg.say, label: sg.say } };
    sgGrp.add(sHit);
    interactables.push(sHit);
    scene.add(sgGrp);
  });

  const totalUnits = units.length;
  const radius = 12.8;
  units.forEach((u, idx) => {
    const angle = -Math.PI * 0.78 + (idx / Math.max(1, totalUnits - 1)) * Math.PI * 1.56;
    const px = Math.sin(angle) * radius;
    const pz = -Math.cos(angle) * radius * 0.92;

    const grp = new THREE.Group();
    grp.position.set(px, 0.08, pz);

    const accent = u.color || "#CE849B";
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.62
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.94, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);

    // 立体双层拼豆传送柱
    const gemGeo = createVoxelBeadGeometry(0.5, 0.19, 0.48);
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      clearcoat: 0.75
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.y = 1.1;
    gem.rotation.x = Math.PI / 5;
    grp.add(gem);

    const pctText = u.allCleared
      ? `✅ ${u.zhTitle} · 已通关`
      : `${u.zhTitle} · ${u.pct}% (${u.doneWords}/${u.totalWords})`;
    const label = createHubLabel(`${u.emoji} ${u.number} · ${u.title}`, pctText, accent, 3.6);
    label.sprite.position.set(0, 2.5, 0);
    grp.add(label.sprite);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 2.5, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.15;
    const portalData = { type: "unit", id: u.id, unit: u, pos: { x: px, z: pz } };
    hit.userData = { portalData };
    grp.add(hit);
    interactables.push(hit);

    scene.add(grp);
    portals.push({ data: portalData, grp, gem });
  });

  // 3 个广场中心地标（大岛舒展排布！）
  const landmarks = [
    {
      type: "world",
      id: "landmark_world",
      title: "🌍 3D Sunny Park · 阳光公园",
      sub: "进入 Unit 1 自由探索与对话",
      pos: { x: 0, z: -3.8 },
      color: "#769EC4",
      isBunny: true
    },
    {
      type: "studio",
      id: "landmark_studio",
      title: "🫧 Bead Studio · 3D 拼豆工坊",
      sub: "自由创作 & 照片转底稿",
      pos: { x: -5.2, z: 2.2 },
      color: "#9B8EC4",
      isBunny: false
    },
    {
      type: "myworld",
      id: "landmark_myworld",
      title: `🏡 My World · 我的拼豆世界${blindBoxCount > 0 ? ` (${blindBoxCount}🎁)` : ""}`,
      sub: "复习 · 错题 · 作品墙 · 奖品 · 盲盒",
      pos: { x: 5.2, z: 2.2 },
      color: "#D995AA",
      isBunny: false
    }
  ];

  landmarks.forEach((lm) => {
    const grp = new THREE.Group();
    grp.position.set(lm.pos.x, 0.08, lm.pos.z);

    let animObj = null;
    if (lm.isBunny) {
      const bunny = buildBeadAvatar("#F6E7EE", "#D98FA6", true);
      grp.add(bunny);
      animObj = bunny;
    } else if (lm.type === "studio") {
      // 🫧 3D 拼豆工坊小画架 + 彩虹调色拼豆
      const easel = new THREE.Group();
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.92, 0.16),
        new THREE.MeshPhysicalMaterial({ color: "#FFF8F4", roughness: 0.32, clearcoat: 0.45 })
      );
      board.position.y = 0.86;
      board.rotation.x = -0.16;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 1.02, 0.1),
        new THREE.MeshPhysicalMaterial({ color: lm.color, roughness: 0.28, clearcoat: 0.6 })
      );
      frame.position.set(0, 0.86, -0.05);
      frame.rotation.x = -0.16;
      const legMat = new THREE.MeshPhysicalMaterial({ color: "#C9A179", roughness: 0.45 });
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.82, 8), legMat);
      legL.position.set(-0.34, 0.4, 0.12);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.82, 8), legMat);
      legR.position.set(0.34, 0.4, 0.12);
      easel.add(frame, board, legL, legR);
      // 画板上镶嵌 4 颗彩色拼豆装饰
      [[-0.2, 1.0, "#E398AD"], [0.2, 1.0, "#8BB0D2"], [-0.2, 0.68, "#82C2A8"], [0.2, 0.68, "#E6BE7E"]].forEach(
        ([bx, by, bc]) => {
          const dot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12),
            new THREE.MeshPhysicalMaterial({ color: bc, roughness: 0.25, clearcoat: 0.7 })
          );
          dot.rotation.x = Math.PI / 2 - 0.16;
          dot.position.set(bx, by, 0.11);
          easel.add(dot);
        }
      );
      grp.add(easel);
      animObj = easel;
    } else {
      // 🏡 我的拼豆世界：粉顶奶油拼豆小花园屋
      const house = new THREE.Group();
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.76, 0.88),
        new THREE.MeshPhysicalMaterial({ color: "#FFF7F2", roughness: 0.36, clearcoat: 0.35 })
      );
      wall.position.y = 0.44;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.88, 0.64, 4),
        new THREE.MeshPhysicalMaterial({ color: lm.color, emissive: lm.color, emissiveIntensity: 0.12, roughness: 0.28, clearcoat: 0.6 })
      );
      roof.position.y = 1.12;
      roof.rotation.y = Math.PI / 4;
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.42, 0.08),
        new THREE.MeshPhysicalMaterial({ color: "#C9A179", roughness: 0.45 })
      );
      door.position.set(0, 0.28, 0.44);
      house.add(wall, roof, door);
      grp.add(house);
      animObj = house;
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.78, 24),
      new THREE.MeshBasicMaterial({ color: lm.color, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    grp.add(ring);

    const label = createHubLabel(lm.title, lm.sub, lm.color, 3.0);
    label.sprite.position.set(0, 2.3, 0);
    grp.add(label.sprite);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 2.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.0;
    const portalData = { type: lm.type, id: lm.id, landmark: lm, pos: lm.pos };
    hit.userData = { portalData };
    grp.add(hit);
    interactables.push(hit);

    scene.add(grp);
    portals.push({ data: portalData, grp, gem: animObj, isLandmark: true, isBunny: lm.isBunny });
  });

  // ========= 4. 移动与交互控制 =========
  const keys = { w: false, a: false, s: false, d: false };
  let moveTarget = null;
  let pendingPortal = null;
  let currentProximity = null;
  let lastProxId = "";
  let pointerDownPos = null;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const onKeyDown = (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") { keys.w = true; moveTarget = null; }
    if (k === "s" || k === "arrowdown") { keys.s = true; moveTarget = null; }
    if (k === "a" || k === "arrowleft") { keys.a = true; moveTarget = null; }
    if (k === "d" || k === "arrowright") { keys.d = true; moveTarget = null; }
    if (k === "e" && currentProximity) {
      onSelectPortal(currentProximity);
    }
  };
  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") keys.w = false;
    if (k === "s" || k === "arrowdown") keys.s = false;
    if (k === "a" || k === "arrowleft") keys.a = false;
    if (k === "d" || k === "arrowright") keys.d = false;
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    if (e.button !== 0 || !pointerDownPos) return;
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (moved > 7) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const hitObj = raycaster.intersectObjects(interactables, false)[0];
    if (hitObj && hitObj.object.userData.speakData) {
      const sdObj = hitObj.object.userData.speakData;
      onSpeakText(sdObj.text, sdObj.label);
      return;
    }
    if (hitObj && hitObj.object.userData.portalData) {
      const pData = hitObj.object.userData.portalData;
      const dist = Math.hypot(player.position.x - pData.pos.x, player.position.z - pData.pos.z);
      if (dist <= 2.4) {
        triggerPortalOnce(pData);
      } else {
        moveTarget = new THREE.Vector3(pData.pos.x, 0.08, pData.pos.z);
        pendingPortal = pData;
        destRing.position.set(pData.pos.x, 0.14, pData.pos.z);
        destRing.visible = true;
      }
      return;
    }

    const groundHit = raycaster.intersectObject(groundPlane, false)[0];
    if (groundHit) {
      const dist = Math.hypot(groundHit.point.x, groundHit.point.z);
      const maxR = half - 1.2;
      const scale = dist > maxR ? maxR / dist : 1;
      const tx = groundHit.point.x * scale;
      const tz = groundHit.point.z * scale;
      moveTarget = new THREE.Vector3(tx, 0.08, tz);
      pendingPortal = null;
      destRing.position.set(tx, 0.14, tz);
      destRing.visible = true;
    }
  };

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointerup", onPointerUp);

  // ========= 5. 渲染循环 =========
  let rafId = 0;
  let disposed = false;
  const mountedAt = performance.now();
  let prevTime = mountedAt;
  let teleportLocked = false;
  let walkPhase = 0;
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const moveVec = new THREE.Vector3();

  const triggerPortalOnce = (portalData) => {
    if (teleportLocked || !portalData) return;
    teleportLocked = true;
    moveTarget = null;
    pendingPortal = null;
    destRing.visible = false;
    onSelectPortal(portalData);
  };

  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const t = now * 0.001;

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
      const stopDist = pendingPortal ? 1.15 : 0.25;
      if (dist <= stopDist) {
        moveTarget = null;
        destRing.visible = false;
        if (pendingPortal) {
          const p = pendingPortal;
          pendingPortal = null;
          triggerPortalOnce(p);
        }
      } else {
        moveVec.set(dx / dist, 0, dz / dist);
      }
    }

    if (moveVec.lengthSq() > 0.001) {
      moveVec.normalize();
      const speed = 7.8 * dt;
      const nx = player.position.x + moveVec.x * speed;
      const nz = player.position.z + moveVec.z * speed;
      if (Math.hypot(nx, nz) <= half - 1.1) {
        player.position.x = nx;
        player.position.z = nz;
      }
      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.rotation.y += diff * Math.min(1, dt * 12);

      walkPhase += dt * 12;
      player.position.y = 0.08 + Math.abs(Math.sin(walkPhase)) * 0.14;
      if (player.userData.leftFoot && player.userData.rightFoot) {
        player.userData.leftFoot.position.z = Math.sin(walkPhase) * 0.14;
        player.userData.rightFoot.position.z = -Math.sin(walkPhase) * 0.14;
      }
    } else {
      player.position.y = 0.08 + Math.sin(t * 2.4) * 0.03;
    }

    const prevTarget = controls.target.clone();
    controls.target.lerp(new THREE.Vector3(player.position.x, 1.0, player.position.z), Math.min(1, dt * 5.5));
    camera.position.add(controls.target.clone().sub(prevTarget));
    controls.update();

    // 传送门动效 & 碰到即自动传送感应
    let nearest = null;
    let nearestDist = 2.85;
    let touchedPortal = null;
    portals.forEach((p, idx) => {
      if (p.gem) {
        if (p.isBunny) {
          p.gem.position.y = Math.sin(t * 2.4) * 0.06;
        } else if (p.isLandmark) {
          p.gem.rotation.y = Math.sin(t * 0.7 + idx) * 0.22;
          p.gem.position.y = Math.sin(t * 1.8 + idx) * 0.04;
        } else {
          p.gem.rotation.y = t * 1.4 + idx;
          p.gem.position.y = 1.05 + Math.sin(t * 2.4 + idx) * 0.12;
        }
      }
      const dist = Math.hypot(player.position.x - p.data.pos.x, player.position.z - p.data.pos.z);
      if (dist < 1.25 && !touchedPortal) {
        touchedPortal = p.data;
      }
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = p.data;
      }
    });

    if (touchedPortal && !teleportLocked && now - mountedAt > 500) {
      triggerPortalOnce(touchedPortal);
    }

    // 动态喷泉水珠抛物线
    fountainDrops.forEach((d) => {
      const p = (t * 0.9 + d.phase) % 1;
      const rad = p * 1.05;
      const y = 1.35 + Math.sin(p * Math.PI) * 1.15 - p * 0.55;
      d.mesh.position.set(Math.cos(d.angle) * rad, y, Math.sin(d.angle) * rad);
      const s = 0.55 + Math.sin(p * Math.PI) * 0.55;
      d.mesh.scale.setScalar(s);
    });

    // 云朵、热气球、蝴蝶、海面涟漪轻盈动态
    cloudGroups.forEach((c, idx) => {
      c.grp.position.x = c.baseX + Math.sin(t * c.speed + idx) * 1.4;
      c.grp.position.y = c.baseY + Math.cos(t * 0.5 + idx) * 0.22;
    });
    balloonGroup.position.y = 8.2 + Math.sin(t * 0.7) * 0.45;
    balloonGroup.rotation.y = t * 0.22;
    balloonGroup2.position.y = 7.6 + Math.cos(t * 0.65) * 0.42;
    balloonGroup2.rotation.y = -t * 0.18;

    skyBubbles.forEach((b) => {
      const ny = b.baseY + Math.sin(t * 1.5 + b.phase) * 0.24;
      b.sprite.position.y = ny;
      b.hit.position.y = ny;
    });

    butterflies.forEach((b) => {
      const a = t * b.speed + b.phase;
      const nx = b.cx + Math.cos(a) * b.r;
      const nz = b.cz + Math.sin(a * 2) * (b.r * 0.55);
      b.grp.position.set(nx, 1.35 + Math.sin(a * 3) * 0.22, nz);
      b.grp.rotation.y = -a;
      const flap = Math.sin(t * 18 + b.phase) * 0.75;
      b.leftW.rotation.y = flap;
      b.rightW.rotation.y = -flap;
    });

    const rippleScale = 1 + Math.sin(t * 1.4) * 0.025;
    seaRipple.scale.set(rippleScale, rippleScale, 1);

    const pid = nearest ? nearest.id : "";
    if (pid !== lastProxId) {
      lastProxId = pid;
      currentProximity = nearest;
      onProximityChange(nearest);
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
    const w = Math.max(320, container.clientWidth || 1000);
    const h = Math.max(380, container.clientHeight || 620);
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
    resetCamera() {
      controls.target.set(player.position.x, 1.0, player.position.z);
      camera.position.set(player.position.x, 12.6, player.position.z + 20.7);
      controls.update();
    },
    triggerNearest() {
      if (currentProximity) onSelectPortal(currentProximity);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
    }
  };
}
