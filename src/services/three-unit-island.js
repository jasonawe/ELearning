import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

function createVoxelBeadGeometry(outerR = 0.44, innerR = 0.16, height = 0.72) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 14
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.06, 0);
  return geo;
}

function createStationLabel(line1, line2 = "", accent = "#CE849B", scaleW = 3.1) {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = line2 ? 160 : 122;
  const ctx = canvas.getContext("2d");

  const pad = 14;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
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
  ctx.fillText(line1, canvas.width / 2, line2 ? 60 : canvas.height / 2, w - 44);

  if (line2) {
    ctx.fillStyle = "#767282";
    ctx.font = "700 26px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
    ctx.fillText(line2, canvas.width / 2, 112, w - 44);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  sprite.renderOrder = 20;
  return { sprite, tex, mat };
}

function buildBeadAvatar(bodyHex, accentHex) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: 0.34, clearcoat: 0.45 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: accentHex, roughness: 0.3, clearcoat: 0.5 });
  const skinMat = new THREE.MeshPhysicalMaterial({ color: "#FBE5D8", roughness: 0.42 });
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

  const bowGeo = new THREE.TorusGeometry(0.12, 0.055, 8, 14);
  const bowL = new THREE.Mesh(bowGeo, accentMat);
  bowL.position.set(-0.12, 1.49, 0.08);
  bowL.rotation.y = 0.4;
  const bowR = new THREE.Mesh(bowGeo, accentMat);
  bowR.position.set(0.12, 1.49, 0.08);
  bowR.rotation.y = -0.4;
  group.add(bowL, bowR);

  group.userData = { leftFoot, rightFoot };
  return group;
}

/**
 * 生成 3D 英文主题横幅 / 英文词汇路牌贴图
 */
function createEnglishBannerSprite(titleEn, subEn = "", accent = "#CE849B", scaleW = 5.4) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = subEn ? 176 : 124;
  const ctx = canvas.getContext("2d");

  const pad = 12;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.fillStyle = "rgba(255, 252, 250, 0.96)";
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, 34);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 44px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(titleEn, canvas.width / 2, subEn ? 64 : canvas.height / 2, w - 52);

  if (subEn) {
    ctx.fillStyle = "#6B607A";
    ctx.font = "800 28px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText(subEn, canvas.width / 2, 122, w - 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  sprite.renderOrder = 18;
  return { sprite, tex, mat };
}

/**
 * 挂载「3D 拼豆单元专属岛」（按每个单元特色定制 3D 拼豆景物 + 英文主题牌楼 & 可点读英文路牌 + 6 座关卡站点 + 南侧返回首页传送门）
 */
export function mountUnitIslandScene(container, unitConfig, options = {}) {
  const {
    stations = [],
    has3dPark = false,
    onProximityChange = () => {},
    onSelectStation = () => {},
    onTeleportHome = () => {},
    onEnterPark = () => {},
    onSpeakText = () => {}
  } = options;

  const width = Math.max(320, container.clientWidth || 1000);
  const height = Math.max(380, container.clientHeight || 620);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#EDF3FA");
  scene.fog = new THREE.FogExp2("#F3EFEA", 0.021);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 130);
  camera.position.set(0, 8.8, 16.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minPolarAngle = 0.28;

  scene.add(new THREE.HemisphereLight("#FFFDF9", "#D7D2E2", 1.18));
  const sunLight = new THREE.DirectionalLight("#FFF6E8", 1.32);
  sunLight.position.set(14, 24, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  const sd = 16;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  scene.add(sunLight);

  // ========= 1. 20×20 单元主题色拼豆小岛 =========
  const half = 10;
  const beads = [];
  const pushBead = (x, y, z, color, scaleY = 1) => beads.push({ x, y, z, color, scaleY });
  const accentColor = new THREE.Color(unitConfig.color || "#CE849B");
  const softThemeA = new THREE.Color("#E8ECE9").lerp(accentColor, 0.14).getStyle();
  const softThemeB = new THREE.Color("#EFF2EF").lerp(accentColor, 0.11).getStyle();

  const unitKey = String(unitConfig.id || "");
  const isU1 = unitKey.includes("u1");
  const isU2 = unitKey.includes("u2");
  const isU3 = unitKey.includes("u3");
  const isU4 = unitKey.includes("u4");
  const isU5 = unitKey.includes("u5");
  const isU6 = unitKey.includes("u6");
  const isU7 = unitKey.includes("u7");
  const isU8 = unitKey.includes("u8");
  const isBonus = unitKey.includes("bonus");

  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
      const dist = Math.hypot(gx, gz);
      if (dist > half + 0.5) continue;

      let col = (gx + gz) % 2 === 0 ? softThemeA : softThemeB;
      let sy = 0.46;

      if (dist <= 3.2) {
        col = (gx + gz) % 2 === 0 ? "#F6EEE4" : "#EFE4D8";
        sy = 0.54;
      } else if (Math.abs(dist - 6.6) < 1.1 || Math.abs(gx) <= 0.9 || Math.abs(gz) <= 0.9) {
        col = (gx + gz) % 2 === 0 ? "#F2E7DC" : "#EAE0D3";
        sy = 0.5;
      }

      // 单元专属地面特色纹理！
      if (isU1 && gx >= -2 && gx <= 2 && gz >= -4 && gz <= -2) {
        // Unit 1 野餐粉白格子垫
        col = (gx + gz) % 2 === 0 ? "#F2C6D4" : "#FFF8FA";
        sy = 0.56;
      } else if (isU3 && (Math.abs(gx) === 0 || Math.abs(gz) === 0) && dist <= 7.2) {
        // Unit 3 东南西北罗盘轴线
        col = gx === 0 && gz < 0 ? "#D98FA6" : "#8BB0D2";
        sy = 0.56;
      } else if (isU8 && Math.abs(gz) <= 1 && Math.abs(gx) <= 4) {
        // Unit 8 钢琴黑白琴键步道
        col = Math.abs(gx) % 2 === 0 ? "#FFFDFB" : "#5B5468";
        sy = 0.56;
      } else if (isU4 && gx >= -1 && gx <= 1 && gz <= -6 && gz >= -9) {
        // Unit 4 瀑布下方水潭
        col = "#8EBAD6";
        sy = 0.34;
      }

      if (dist > half - 0.9) {
        col = (gx + gz) % 2 === 0 ? "#96BFD9" : "#A6CBE2";
        sy = 0.3;
      }
      pushBead(gx, -0.32, gz, col, sy);
    }
  }

  const addTree = (tx, tz, c1, c2) => {
    pushBead(tx, 0.08, tz, "#B58D6E", 1.1);
    pushBead(tx, 0.85, tz, "#A87F60", 1.1);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
        pushBead(tx + dx * 0.85, 1.6, tz + dz * 0.85, (dx + dz) % 2 === 0 ? c1 : c2, 1.0);
      }
    }
    pushBead(tx, 2.35, tz, c1, 1.0);
  };
  addTree(-8.2, -3.5, "#E8B4C4", "#F4CFD9");
  addTree(8.2, -3.5, "#9CC7B1", "#B6DBC6");
  addTree(-7.5, 5.2, "#C5B8DF", "#D8CEEC");
  addTree(7.5, 5.2, "#E8B4C4", "#F4CFD9");

  // 北侧英文主题牌楼双柱（所有单元共有）
  for (let py = 0; py < 4; py++) {
    pushBead(-3.2, 0.08 + py * 0.78, -8.5, py % 2 === 0 ? "#F5E9DC" : unitConfig.color || "#D995AA", 1.0);
    pushBead(3.2, 0.08 + py * 0.78, -8.5, py % 2 === 0 ? "#F5E9DC" : unitConfig.color || "#D995AA", 1.0);
  }
  for (let px = -3; px <= 3; px++) {
    pushBead(px, 3.2, -8.5, unitConfig.color || "#D995AA", 0.75);
  }

  // ========= 各单元专属 3D 拼豆体素特色景物 =========
  if (isU2) {
    // Unit 2 健康饮食：西侧巨型拼豆红苹果 + 绿叶
    [[-3.2, 0.2], [-2.5, 0.2], [-3.2, 0.95], [-2.5, 0.95]].forEach(([ax, ay]) =>
      pushBead(ax, ay, -1.8, "#E38B9E", 1.0)
    );
    pushBead(-2.85, 1.72, -1.8, "#7CC29E", 0.7);
  } else if (isU4) {
    // Unit 4 中国旅行名山瀑布：北侧阶梯拼豆山峰 + 蓝色瀑布
    for (let mx = -2; mx <= 2; mx++) {
      pushBead(mx, 0.12, -7.8, "#8FB89F", 1.1);
      if (Math.abs(mx) <= 1) pushBead(mx, 0.92, -7.8, "#7DA88E", 1.1);
    }
    pushBead(0, 1.72, -7.8, "#F5F2EE", 0.95);
    pushBead(0, 0.92, -7.0, "#8EC4E6", 1.0);
    pushBead(0, 0.16, -6.9, "#A3D3F0", 0.8);
  } else if (isU5) {
    // Unit 5 生物与非生物：东侧嫩芽花丛 vs 西侧灰岩石堆
    pushBead(3.2, 0.12, -1.5, "#82C2A8", 1.0);
    pushBead(3.2, 0.9, -1.5, "#9FD4BC", 0.9);
    pushBead(2.6, 1.3, -1.5, "#A8DBC3", 0.6);
    pushBead(3.8, 1.3, -1.5, "#A8DBC3", 0.6);
    pushBead(-3.2, 0.12, -1.5, "#B6B2BE", 0.9);
    pushBead(-2.5, 0.12, -1.5, "#C5C1CC", 0.65);
    pushBead(-2.9, 0.82, -1.5, "#ACA7B5", 0.75);
  } else if (isU6) {
    // Unit 6 环保：三色回收拼豆桶（Recycle）
    pushBead(-1.2, 0.14, -2.2, "#78B898", 1.15);
    pushBead(0, 0.14, -2.2, "#7CA5CC", 1.15);
    pushBead(1.2, 0.14, -2.2, "#E3BA78", 1.15);
  } else if (isU7) {
    // Unit 7 传统节日：喜庆红金拼豆灯笼柱
    [-3.4, 3.4].forEach((lx) => {
      pushBead(lx, 0.14, -1.8, "#C9A179", 1.1);
      pushBead(lx, 0.95, -1.8, "#D97586", 1.15);
      pushBead(lx, 1.75, -1.8, "#E8C37A", 0.55);
    });
  } else if (isBonus) {
    // Bonus 拼豆彩蛋岛：彩虹拼豆拱桥
    const rb = ["#E39EB2", "#E8BE92", "#EDE0A6", "#9BCAB4", "#98BEDB"];
    for (let i = 0; i <= 8; i++) {
      const ang = Math.PI * (0.12 + (i / 8) * 0.76);
      pushBead(Math.cos(ang) * 3.8, Math.sin(ang) * 2.8 + 0.2, -3.2, rb[i % rb.length], 0.85);
    }
  }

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
  const player = buildBeadAvatar("#D995AA", "#8BB0D2");
  player.position.set(0, 0.08, 2.2);
  scene.add(player);

  // ========= 3. 6 座关卡站点 + 南侧「返回首页传送门」 =========
  const portalEntries = [];
  const interactables = [];

  // ========= 2.5 北侧巨型英文主题牌楼横幅 + 4 块可点读 3D 英文词汇路牌 + 单元动态特效物 =========
  const firstPat = (unitConfig.focusPatterns || [])[0];
  const bannerSubEn = firstPat
    ? `${firstPat.pre} ${firstPat.key}`.slice(0, 48)
    : `Let's learn ${unitConfig.title}!`;
  const banner = createEnglishBannerSprite(
    `${unitConfig.emoji} ${unitConfig.number.toUpperCase()} · ${unitConfig.title}`,
    `🔊 ${bannerSubEn}`,
    unitConfig.color || "#CE849B",
    6.4
  );
  banner.sprite.position.set(0, 4.7, -8.5);
  scene.add(banner.sprite);

  const bannerHit = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.5, 1.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bannerHit.position.set(0, 4.7, -8.5);
  bannerHit.userData = {
    data: {
      type: "speak",
      id: "unit_banner",
      text: `${unitConfig.title}. ${bannerSubEn}`,
      label: unitConfig.title,
      pos: { x: 0, z: -8.5 }
    }
  };
  scene.add(bannerHit);
  interactables.push(bannerHit);

  // 4 块可点击朗读的 3D 英文词汇路牌（取自当前单元前 4 个核心词）
  const signCoords = [
    { x: -3.4, z: 3.6 },
    { x: 3.4, z: 3.6 },
    { x: -6.8, z: -0.8 },
    { x: 6.8, z: -0.8 }
  ];
  const postMat = new THREE.MeshPhysicalMaterial({ color: "#C7A27E", roughness: 0.48 });
  const signWords = (unitConfig.words || []).slice(0, 4);
  signWords.forEach((wObj, idx) => {
    const sp = signCoords[idx];
    if (!sp) return;
    const sGrp = new THREE.Group();
    sGrp.position.set(sp.x, 0.08, sp.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), postMat);
    post.position.y = 0.6;
    sGrp.add(post);

    const sLabel = createStationLabel(`🔊 ${wObj.emoji || "✨"} ${wObj.word}`, wObj.zh || "", unitConfig.color || "#CE849B", 2.35);
    sLabel.sprite.position.set(0, 1.55, 0);
    sGrp.add(sLabel.sprite);

    const sHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 1.8, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    sHit.position.y = 1.1;
    sHit.userData = {
      data: { type: "speak", id: `sign_${idx}`, text: wObj.word, label: `${wObj.word}（${wObj.zh}）`, pos: sp }
    };
    sGrp.add(sHit);
    interactables.push(sHit);
    scene.add(sGrp);
  });

  // 单元专属动态 3D 标志物（旋转地球仪 / 太阳 / 风力风车 / 漂浮音符 / 红灯笼 / 风筝）
  const unitDynamicProps = [];
  if (isU1) {
    const kite = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshPhysicalMaterial({ color: "#E598B0", roughness: 0.25, clearcoat: 0.6 })
    );
    kite.scale.set(0.9, 1.3, 0.25);
    kite.position.set(2.8, 4.8, -3.4);
    scene.add(kite);
    unitDynamicProps.push({ obj: kite, mode: "float", baseY: 4.8 });
  } else if (isU3) {
    // 旋转 3D 地球仪 + N/S/E/W 英文方向浮牌
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 18, 16),
      new THREE.MeshPhysicalMaterial({ color: "#7CB0D8", roughness: 0.3, clearcoat: 0.55 })
    );
    globe.position.set(0, 2.2, -2.2);
    scene.add(globe);
    unitDynamicProps.push({ obj: globe, mode: "spin", baseY: 2.2 });
    [
      ["N · North", 0, -4.4],
      ["S · South", 0, 4.2],
      ["W · West", -4.0, 0],
      ["E · East", 4.0, 0]
    ].forEach(([dirTxt, dx, dz]) => {
      const dl = createStationLabel(`🧭 ${dirTxt}`, "", "#769EC4", 1.9);
      dl.sprite.position.set(dx, 1.15, dz);
      scene.add(dl.sprite);
    });
  } else if (isU5) {
    // 闪耀 3D 拼豆小太阳（get sunlight）
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 16, 16),
      new THREE.MeshBasicMaterial({ color: "#F7D98C" })
    );
    sun.position.set(0, 5.2, -3.8);
    scene.add(sun);
    unitDynamicProps.push({ obj: sun, mode: "float", baseY: 5.2 });
  } else if (isU6) {
    // 缓缓旋转的 3D 环保风力风车
    const millTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.24, 3.2, 10),
      new THREE.MeshPhysicalMaterial({ color: "#F8F6F2", roughness: 0.3 })
    );
    millTower.position.set(0, 1.65, -4.0);
    scene.add(millTower);
    const blades = new THREE.Group();
    blades.position.set(0, 3.15, -3.82);
    const bladeMat = new THREE.MeshPhysicalMaterial({ color: "#9CC7B1", roughness: 0.25, clearcoat: 0.5 });
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.08), bladeMat);
      b.position.y = 0.65;
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI * 2) / 3;
      holder.add(b);
      blades.add(holder);
    }
    scene.add(blades);
    unitDynamicProps.push({ obj: blades, mode: "windmill", baseY: 3.15 });
  } else if (isU7) {
    // 漂浮中秋明月
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 18, 16),
      new THREE.MeshBasicMaterial({ color: "#FCE8A8" })
    );
    moon.position.set(0, 5.2, -4.5);
    scene.add(moon);
    unitDynamicProps.push({ obj: moon, mode: "float", baseY: 5.2 });
  } else if (isU8) {
    // 3 颗漂浮的 3D 音乐音符球
    [[-2.2, "#E398AD"], [0, "#9B8EC4"], [2.2, "#769EC4"]].forEach(([nx, nc], i) => {
      const note = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.32, 0.1, 32, 8),
        new THREE.MeshPhysicalMaterial({ color: nc, roughness: 0.22, clearcoat: 0.7 })
      );
      note.position.set(nx, 3.4 + i * 0.35, -3.2);
      scene.add(note);
      unitDynamicProps.push({ obj: note, mode: "float", baseY: 3.4 + i * 0.35 });
    });
  } else {
    // 通用漂浮旋转彩豆星
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshPhysicalMaterial({ color: unitConfig.color || "#CE849B", roughness: 0.22, clearcoat: 0.75 })
    );
    star.position.set(0, 4.4, -3.8);
    scene.add(star);
    unitDynamicProps.push({ obj: star, mode: "float", baseY: 4.4 });
  }

  const stationCoords = [
    { x: -5.8, z: 1.8 },  // 1. 单词豆豆卡
    { x: -5.2, z: -3.4 }, // 2. 短语与句型
    { x: -1.8, z: -6.2 }, // 3. 听音抓豆豆
    { x: 1.8, z: -6.2 },  // 4. 字母拼豆板
    { x: 5.2, z: -3.4 },  // 5. 对话与阅读
    { x: 5.8, z: 1.8 }    // 6. 3D拼豆台
  ];

  stations.forEach((st, idx) => {
    const pos = stationCoords[idx] || { x: 0, z: -4 };
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.08, pos.z);

    const colorHex = st.done ? "#6FB397" : st.locked ? "#B2AAB8" : st.color || "#CE849B";
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.86, 28),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.62 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);

    const gemGeo = createVoxelBeadGeometry(0.46, 0.18, 0.42);
    const gem = new THREE.Mesh(
      gemGeo,
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: st.locked ? 0.06 : 0.26,
        roughness: 0.22,
        clearcoat: 0.75
      })
    );
    gem.position.y = 1.05;
    gem.rotation.x = Math.PI / 5;
    grp.add(gem);

    const label = createStationLabel(
      `${st.icon} ${st.label}`,
      st.sub || (st.done ? "✅ 已通关" : "点击或走近开始学习"),
      colorHex,
      3.15
    );
    label.sprite.position.set(0, 2.35, 0);
    grp.add(label.sprite);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 2.4, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.1;
    const data = { type: "stage", id: st.id, station: st, pos };
    hit.userData = { data };
    grp.add(hit);
    interactables.push(hit);

    scene.add(grp);
    portalEntries.push({ data, grp, gem });
  });

  // 南侧正中央：🏝️ 返回首页传送门（拱形立体拼豆门！）
  {
    const homePos = { x: 0, z: 6.4 };
    const grp = new THREE.Group();
    grp.position.set(homePos.x, 0.08, homePos.z);

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.16, 12, 24, Math.PI),
      new THREE.MeshPhysicalMaterial({
        color: "#769EC4",
        emissive: "#769EC4",
        emissiveIntensity: 0.28,
        roughness: 0.22,
        clearcoat: 0.8
      })
    );
    arch.position.y = 0.85;
    grp.add(arch);

    const vortex = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 24),
      new THREE.MeshBasicMaterial({ color: "#B8D8F2", side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    vortex.position.y = 0.95;
    grp.add(vortex);

    const label = createStationLabel("🏝️ 传送回 3D 首页", "走近或点击返回主岛", "#769EC4", 3.0);
    label.sprite.position.set(0, 2.35, 0);
    grp.add(label.sprite);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 2.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.0;
    const data = { type: "home", id: "portal_home", pos: homePos };
    hit.userData = { data };
    grp.add(hit);
    interactables.push(hit);

    scene.add(grp);
    portalEntries.push({ data, grp, gem: vortex, isVortex: true });
  }

  // 如果本单元有 3D 探索公园（例如 Unit 1），在岛中央偏北放置一座探索门
  if (has3dPark) {
    const parkPos = { x: 0, z: -1.6 };
    const grp = new THREE.Group();
    grp.position.set(parkPos.x, 0.08, parkPos.z);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshPhysicalMaterial({
        color: "#E398AD",
        emissive: "#E398AD",
        emissiveIntensity: 0.28,
        roughness: 0.2,
        clearcoat: 0.8
      })
    );
    gem.position.y = 1.05;
    grp.add(gem);

    const label = createStationLabel("🌍 3D 阳光公园探索", "自由漫步收集词 & NPC 对话", "#D98FA6", 3.1);
    label.sprite.position.set(0, 2.3, 0);
    grp.add(label.sprite);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 2.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.0;
    const data = { type: "park", id: "portal_park", pos: parkPos };
    hit.userData = { data };
    grp.add(hit);
    interactables.push(hit);

    scene.add(grp);
    portalEntries.push({ data, grp, gem });
  }

  // ========= 4. 移动与交互 =========
  const keys = { w: false, a: false, s: false, d: false };
  let moveTarget = null;
  let pendingData = null;
  let currentProx = null;
  let lastProxId = "";
  let pointerDownPos = null;
  let paused = false;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const activateData = (data) => {
    if (!data) return;
    if (data.type === "home") onTeleportHome();
    else if (data.type === "park") onEnterPark();
    else if (data.type === "stage") onSelectStation(data.station);
    else if (data.type === "speak") onSpeakText(data.text, data.label);
  };

  const onKeyDown = (e) => {
    if (paused) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") { keys.w = true; moveTarget = null; }
    if (k === "s" || k === "arrowdown") { keys.s = true; moveTarget = null; }
    if (k === "a" || k === "arrowleft") { keys.a = true; moveTarget = null; }
    if (k === "d" || k === "arrowright") { keys.d = true; moveTarget = null; }
    if (k === "e" && currentProx) activateData(currentProx);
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
    if (paused || e.button !== 0) return;
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    if (paused || e.button !== 0 || !pointerDownPos) return;
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (moved > 7) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const hitObj = raycaster.intersectObjects(interactables, false)[0];
    if (hitObj && hitObj.object.userData.data) {
      const data = hitObj.object.userData.data;
      if (data.type === "speak") {
        activateData(data);
        return;
      }
      const dist = Math.hypot(player.position.x - data.pos.x, player.position.z - data.pos.z);
      if (dist <= 2.9) {
        activateData(data);
      } else {
        moveTarget = new THREE.Vector3(data.pos.x, 0.08, data.pos.z);
        pendingData = data;
        destRing.position.set(data.pos.x, 0.14, data.pos.z);
        destRing.visible = true;
      }
      return;
    }

    const groundHit = raycaster.intersectObject(groundPlane, false)[0];
    if (groundHit) {
      const dist = Math.hypot(groundHit.point.x, groundHit.point.z);
      const maxR = half - 1.1;
      const scale = dist > maxR ? maxR / dist : 1;
      moveTarget = new THREE.Vector3(groundHit.point.x * scale, 0.08, groundHit.point.z * scale);
      pendingData = null;
      destRing.position.set(moveTarget.x, 0.14, moveTarget.z);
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
  let walkPhase = 0;
  let lastTouchedId = "";
  let teleportLocked = false;
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const moveVec = new THREE.Vector3();

  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const t = now * 0.001;

    if (!paused) {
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
        const stopDist = pendingData ? 2.0 : 0.25;
        if (dist <= stopDist) {
          moveTarget = null;
          destRing.visible = false;
          if (pendingData) {
            const toRun = pendingData;
            pendingData = null;
            activateData(toRun);
          }
        } else {
          moveVec.set(dx / dist, 0, dz / dist);
        }
      }

      if (moveVec.lengthSq() > 0.001) {
        moveVec.normalize();
        const speed = 5.6 * dt;
        const nx = player.position.x + moveVec.x * speed;
        const nz = player.position.z + moveVec.z * speed;
        if (Math.hypot(nx, nz) <= half - 1.0) {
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

      let nearest = null;
      let nearestDist = 2.75;
      let touchedData = null;
      portalEntries.forEach((p, idx) => {
        if (p.gem) {
          if (p.isVortex) {
            p.gem.rotation.z = t * 1.8;
          } else {
            p.gem.rotation.y = t * 1.5 + idx;
            p.gem.position.y = 1.05 + Math.sin(t * 2.4 + idx) * 0.12;
          }
        }
        const dist = Math.hypot(player.position.x - p.data.pos.x, player.position.z - p.data.pos.z);
        if (dist < 1.25 && !touchedData) {
          touchedData = p.data;
        }
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = p.data;
        }
      });

      // 离开已触发区域后再重置防连触锁
      if (lastTouchedId && (!touchedData || touchedData.id !== lastTouchedId)) {
        const prevEntry = portalEntries.find((p) => p.data.id === lastTouchedId);
        if (!prevEntry || Math.hypot(player.position.x - prevEntry.data.pos.x, player.position.z - prevEntry.data.pos.z) > 1.75) {
          lastTouchedId = "";
        }
      }

      if (touchedData && touchedData.id !== lastTouchedId && !teleportLocked && now - mountedAt > 500) {
        lastTouchedId = touchedData.id;
        moveTarget = null;
        pendingData = null;
        destRing.visible = false;
        if (touchedData.type === "home" || touchedData.type === "park") {
          teleportLocked = true;
        }
        activateData(touchedData);
      }

      const pid = nearest ? nearest.id : "";
      if (pid !== lastProxId) {
        lastProxId = pid;
        currentProx = nearest;
        onProximityChange(nearest);
      }
    }

    // 单元专属动态 3D 标志物动画
    unitDynamicProps.forEach((dp, idx) => {
      if (dp.mode === "windmill") {
        dp.obj.rotation.z = -t * 1.4;
      } else if (dp.mode === "spin") {
        dp.obj.rotation.y = t * 0.9;
        dp.obj.position.y = dp.baseY + Math.sin(t * 2 + idx) * 0.14;
      } else {
        dp.obj.rotation.y = t * 0.8 + idx;
        dp.obj.position.y = dp.baseY + Math.sin(t * 1.8 + idx) * 0.25;
      }
    });

    const prevTarget = controls.target.clone();
    controls.target.lerp(new THREE.Vector3(player.position.x, 1.0, player.position.z), Math.min(1, dt * 5.5));
    camera.position.add(controls.target.clone().sub(prevTarget));
    controls.update();

    if (destRing.visible) {
      const s = 1 + Math.sin(t * 8) * 0.14;
      destRing.scale.set(s, s, 1);
    }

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
    setPaused(flag) {
      paused = !!flag;
      if (paused) {
        keys.w = keys.a = keys.s = keys.d = false;
        moveTarget = null;
        destRing.visible = false;
      }
    },
    setVirtualKey(dir, active) {
      if (paused) return;
      if (dir in keys) {
        keys[dir] = !!active;
        if (active) moveTarget = null;
      }
    },
    resetCamera() {
      controls.target.set(player.position.x, 1.0, player.position.z);
      camera.position.set(player.position.x, 8.8, player.position.z + 14.3);
      controls.update();
    },
    triggerNearest() {
      if (currentProx) activateData(currentProx);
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
