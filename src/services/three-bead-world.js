import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { store } from "../store/index.js";
import { createBeadGeometryByShape } from "../utils/bead-geometry.js";
import { applyWorldBgTheme } from "../utils/three-world-backdrops.js";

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
 * 拼装一个 3D 拼豆小人（主角 / NPC）
 */
function buildBeadCharacter(bodyHex, accentHex, isBunny = false) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(bodyHex),
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.45
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.5
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isBunny ? "#FFF8FA" : "#FBE5D8"),
    roughness: 0.42
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#342E3D", roughness: 0.3 });

  // 底座拼豆脚
  const footGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.22, 14);
  const leftFoot = new THREE.Mesh(footGeo, accentMat);
  leftFoot.position.set(-0.18, 0.11, 0);
  const rightFoot = new THREE.Mesh(footGeo, accentMat);
  rightFoot.position.set(0.18, 0.11, 0);
  group.add(leftFoot, rightFoot);

  // 拼豆裙/身体（中空拼豆圆柱质感）
  const torsoGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.68, 16);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  group.add(torso);

  // 拼豆头
  const headGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.52, 18);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 1.18;
  head.castShadow = true;
  group.add(head);

  // 眼睛（面向 +Z）
  const eyeGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.13, 1.22, 0.33);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.13, 1.22, 0.33);
  group.add(eyeL, eyeR);

  // 腮红
  const blushMat = new THREE.MeshBasicMaterial({ color: "#F2A7BE" });
  const blushGeo = new THREE.CircleGeometry(0.055, 10);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(-0.22, 1.13, 0.355);
  const blushR = new THREE.Mesh(blushGeo, blushMat);
  blushR.position.set(0.22, 1.13, 0.355);
  group.add(blushL, blushR);

  if (isBunny) {
    // 糯米兔拼豆长耳朵
    const earGeo = new THREE.CapsuleGeometry(0.09, 0.34, 6, 10);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.17, 1.66, 0);
    earL.rotation.z = 0.14;
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.17, 1.66, 0);
    earR.rotation.z = -0.14;
    group.add(earL, earR);
  } else {
    // 拼豆蝴蝶结发饰 / 小帽檐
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
 * 挂载 3D 拼豆探索小镇（Three.js + InstancedMesh 拼豆体素世界）
 */
export function mountBeadWorldScene(container, sceneConfig, options = {}) {
  const {
    collectedIds = new Set(),
    completedNpcIds = new Set(),
    onProximityChange = () => {},
    onCollect = () => {},
    onTalkNpc = () => {}
  } = options;

  const width = Math.max(320, container.clientWidth || 900);
  const height = Math.max(360, container.clientHeight || 560);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 260);
  camera.position.set(0, 7.2, 15.5);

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
    clearRadius: 20,
    disposables: worldBgDisposables
  });

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 5.5;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minPolarAngle = 0.28;

  // 柔和阳光 + 半球柔光
  const hemiLight = new THREE.HemisphereLight("#FFFDF9", "#D7D2E2", 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight("#FFF6E8", 1.35);
  sunLight.position.set(14, 22, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 55;
  const d = 16;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  // ========= 1. 拼豆体素世界建筑与地形（InstancedMesh 高性能渲染） =========
  const beadInstances = []; // { x, y, z, color, scaleY }
  const half = Math.floor((sceneConfig.gridSize || 22) / 2);

  const pushBead = (x, y, z, color, scaleY = 1) => {
    beadInstances.push({ x, y, z, color, scaleY });
  };

  // 1.1 拼豆钉板地形（草地、慢跑环形步道、蓝池塘、野餐垫）
  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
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

      pushBead(gx, -0.32, gz, col, sy);
    }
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

  // ========= 5. 移动控制（WASD + 方向键 + 点击地面自动走 + 点击物体互动） =========
  const keys = { w: false, a: false, s: false, d: false };
  let moveTarget = null;
  let pendingInteract = null;
  let lastProximityKey = "";
  let currentProximity = null;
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
      triggerInteract(currentProximity);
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
    if (moved > 7) return; // 拖拽旋转视角不触发行走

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

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointerup", onPointerUp);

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
  let walkPhase = 0;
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

    if (moveVec.lengthSq() > 0.001) {
      moveVec.normalize();
      const speed = 5.4 * dt;
      const nextX = Math.max(-half + 1, Math.min(half - 1, player.position.x + moveVec.x * speed));
      const nextZ = Math.max(-half + 1, Math.min(half - 1, player.position.z + moveVec.z * speed));
      if (!isInPond(nextX, nextZ)) {
        player.position.x = nextX;
        player.position.z = nextZ;
      } else {
        moveTarget = null;
        destRing.visible = false;
      }
      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.rotation.y += diff * Math.min(1, dt * 12);

      walkPhase += dt * 12;
      player.position.y = 0.06 + Math.abs(Math.sin(walkPhase)) * 0.14;
      if (player.userData.leftFoot && player.userData.rightFoot) {
        player.userData.leftFoot.position.z = Math.sin(walkPhase) * 0.14;
        player.userData.rightFoot.position.z = -Math.sin(walkPhase) * 0.14;
      }
    } else {
      player.position.y = 0.06 + Math.sin(t * 2.4) * 0.03;
    }

    // 相机平滑跟随主角
    const prevTarget = controls.target.clone();
    controls.target.lerp(new THREE.Vector3(player.position.x, 1.0, player.position.z), Math.min(1, dt * 6));
    camera.position.add(controls.target.clone().sub(prevTarget));
    controls.update();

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
    resetCamera() {
      controls.target.set(player.position.x, 1.0, player.position.z);
      camera.position.set(player.position.x, 7.2, player.position.z + 8.5);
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
