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

function createStationLabel(line1, line2 = "", accent = "#CE849B", scaleW = 3.0) {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = line2 ? 156 : 116;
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
  ctx.font = "900 34px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line1, canvas.width / 2, line2 ? 58 : canvas.height / 2, w - 44);

  if (line2) {
    ctx.fillStyle = "#767282";
    ctx.font = "700 25px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
    ctx.fillText(line2, canvas.width / 2, 110, w - 44);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  sprite.renderOrder = 20;
  return { sprite, tex, mat };
}

function createEnglishBannerSprite(titleEn, subEn = "", accent = "#CE849B", scaleW = 6.2) {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = subEn ? 182 : 126;
  const ctx = canvas.getContext("2d");

  const pad = 12;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.fillStyle = "rgba(255, 253, 251, 0.96)";
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, 36);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 44px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(titleEn, canvas.width / 2, subEn ? 66 : canvas.height / 2, w - 54);

  if (subEn) {
    ctx.fillStyle = "#6B5E7B";
    ctx.font = "800 28px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText(subEn, canvas.width / 2, 126, w - 54);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  sprite.renderOrder = 19;
  return { sprite, tex, mat };
}

function createSkyWordBubble(wordEn, zh = "", bgHex = "#FFF6F9", borderHex = "#CE849B") {
  const canvas = document.createElement("canvas");
  canvas.width = 440;
  canvas.height = 132;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(12, 12, 416, 108, 54);
  ctx.fill();

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 34px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`🔊 ${wordEn}`, 220, 52, 376);

  if (zh) {
    ctx.fillStyle = "#7D6E8A";
    ctx.font = "700 23px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText(zh, 220, 92, 360);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.55, 0.76, 1);
  sprite.renderOrder = 17;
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

const UNIT_ZONE_PLAQUES = {
  u1: [
    { en: "🧺 PICNIC ZONE", say: "Let's have a picnic!", pos: { x: 0, z: -3.2 }, color: "#D98FA6" },
    { en: "🎣 FISHING POND", say: "Let's go fishing!", pos: { x: 4.5, z: 3.4 }, color: "#769EC4" },
    { en: "🧹 CHORES COTTAGE", say: "We're going to do chores!", pos: { x: -4.6, z: 3.4 }, color: "#79B89D" }
  ],
  u2: [
    { en: "🍎 HEALTHY FOOD", say: "Eat healthy food every day!", pos: { x: -4.2, z: 3.2 }, color: "#E38B9E" },
    { en: "💧 DRINK WATER", say: "Drink a lot of water!", pos: { x: 0, z: -2.8 }, color: "#769EC4" },
    { en: "🏃 DO EXERCISE", say: "Do exercise to stay strong!", pos: { x: 4.2, z: 3.2 }, color: "#79B89D" }
  ],
  u3: [
    { en: "🗼 WORLD LANDMARKS", say: "Countries around the world!", pos: { x: -4.4, z: 3.2 }, color: "#9B8EC4" },
    { en: "🏛️ CITY MUSEUM", say: "Let's visit the museum!", pos: { x: 4.4, z: 3.2 }, color: "#D8A267" },
    { en: "🧭 N · S · E · W", say: "North, south, east and west!", pos: { x: 0, z: -3.0 }, color: "#769EC4" }
  ],
  u4: [
    { en: "⛰️ HIGH MOUNTAIN", say: "Let's climb the mountain!", pos: { x: -3.6, z: -3.0 }, color: "#79B89D" },
    { en: "🌊 WATERFALL", say: "Look at the beautiful waterfall!", pos: { x: 0, z: -3.2 }, color: "#769EC4" },
    { en: "🚄 HIGH-SPEED TRAIN", say: "We will go by high-speed train!", pos: { x: 4.2, z: 3.2 }, color: "#D98FA6" }
  ],
  u5: [
    { en: "🌱 LIVING THINGS", say: "Living things grow and move!", pos: { x: 4.2, z: 3.0 }, color: "#79B89D" },
    { en: "🪨 NON-LIVING", say: "Rocks are non-living things!", pos: { x: -4.2, z: 3.0 }, color: "#9B96A8" },
    { en: "☀️ GET SUNLIGHT", say: "Plants need sunlight and water!", pos: { x: 0, z: -3.0 }, color: "#E0AF6F" }
  ],
  u6: [
    { en: "♻️ RECYCLE & REDUCE", say: "We should recycle and reduce rubbish!", pos: { x: 0, z: -2.8 }, color: "#79B89D" },
    { en: "🌬️ CLEAN ENERGY", say: "Clean wind energy protects the Earth!", pos: { x: -4.2, z: 3.2 }, color: "#769EC4" },
    { en: "🌲 SAVE RESOURCES", say: "Save our natural resources!", pos: { x: 4.2, z: 3.2 }, color: "#82B89A" }
  ],
  u7: [
    { en: "🏮 SPRING FESTIVAL", say: "Happy Spring Festival!", pos: { x: -4.2, z: 3.2 }, color: "#D97586" },
    { en: "🥟 MAKE JIAOZI", say: "Let's make jiaozi together!", pos: { x: 4.2, z: 3.2 }, color: "#E0AF6F" },
    { en: "🌙 CELEBRATE TOGETHER", say: "Families celebrate together!", pos: { x: 0, z: -3.0 }, color: "#C98A9E" }
  ],
  u8: [
    { en: "🎹 MUSIC STAGE", say: "How does music make you feel?", pos: { x: 0, z: -2.8 }, color: "#9B8EC4" },
    { en: "🎵 FAST & SLOW", say: "Fast music makes me excited!", pos: { x: -4.2, z: 3.2 }, color: "#D98FA6" },
    { en: "😊 FEEL RELAXED", say: "Slow music makes me relaxed!", pos: { x: 4.2, z: 3.2 }, color: "#769EC4" }
  ],
  bonus: [
    { en: "🫧 PERLER BEADS", say: "Put colorful Perler beads on the pegboard!", pos: { x: -4.2, z: 3.2 }, color: "#D98FA6" },
    { en: "🌈 COLOR STUDIO", say: "Make a rainbow keychain!", pos: { x: 0, z: -3.0 }, color: "#9B8EC4" },
    { en: "🔥 IRON & CREATE", say: "Iron your Perler bead art!", pos: { x: 4.2, z: 3.2 }, color: "#E0AF6F" }
  ]
};

/**
 * 挂载「3D 拼豆单元专属岛」（高度丰富的一岛一主题 3D 拼豆乐园 + 10+ 可点读英文元素 + 6 座关卡站点 + 南侧返回首页传送门）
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

  const unitKey = String(unitConfig.id || "");
  const themeTag =
    unitKey.includes("u1") ? "u1" :
    unitKey.includes("u2") ? "u2" :
    unitKey.includes("u3") ? "u3" :
    unitKey.includes("u4") ? "u4" :
    unitKey.includes("u5") ? "u5" :
    unitKey.includes("u6") ? "u6" :
    unitKey.includes("u7") ? "u7" :
    unitKey.includes("u8") ? "u8" : "bonus";

  const skyPalette = {
    u1: "#ECF4FA",
    u2: "#ECF6F0",
    u3: "#EBF3FA",
    u4: "#EAF2F8",
    u5: "#F4F6EA",
    u6: "#EBF5F2",
    u7: "#FBF1F3",
    u8: "#F2EFF9",
    bonus: "#F9F1F6"
  };

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 280);
  camera.position.set(0, 12.2, 24.5);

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
    clearRadius: 26,
    disposables: worldBgDisposables
  });

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 7.5;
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

  // ========= 1. 34×34 超大单元主题特色拼豆地形（面积扩大一倍以上！） =========
  const half = 17;
  const beads = [];
  const pushBead = (x, y, z, color, scaleY = 1) => beads.push({ x, y, z, color, scaleY });
  const accentColor = new THREE.Color(unitConfig.color || "#CE849B");
  const softThemeA = new THREE.Color("#E6ECE7").lerp(accentColor, 0.16).getStyle();
  const softThemeB = new THREE.Color("#EEF2EE").lerp(accentColor, 0.12).getStyle();

  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
      const dist = Math.hypot(gx, gz);
      if (dist > half + 0.6) continue;

      let col = (gx + gz) % 2 === 0 ? softThemeA : softThemeB;
      let sy = 0.46;

      if (dist <= 5.0) {
        col = (gx + gz) % 2 === 0 ? "#F6EEE4" : "#EFE4D8";
        sy = 0.54;
      } else if (Math.abs(dist - 12.0) < 1.3) {
        col = (gx + gz) % 2 === 0 ? "#F2E7DC" : "#EAE0D3";
        sy = 0.51;
      } else if (Math.abs(dist - 8.2) < 0.8) {
        const ringCols = ["#F2D3DE", "#EFE1C4", "#D2E3F0", "#D2E8DC"];
        col = ringCols[Math.abs(gx + gz) % ringCols.length];
        sy = 0.5;
      } else if (Math.abs(gx) <= 1.1 || Math.abs(gz) <= 1.1) {
        col = (gx + gz) % 2 === 0 ? "#F2E7DC" : "#EAE0D3";
        sy = 0.5;
      }

      // 一岛一特色地面纹理（大岛版更壮观！）
      if (themeTag === "u1") {
        if (gx >= -3 && gx <= 3 && gz >= -6 && gz <= -3) {
          col = (gx + gz) % 2 === 0 ? "#F2C6D4" : "#FFF8FA";
          sy = 0.56;
        } else if (gx >= 5 && gx <= 11 && gz >= 2 && gz <= 7) {
          col = (gx + gz) % 2 === 0 ? "#8EBAD6" : "#A2CBE2";
          sy = 0.32;
        }
      } else if (themeTag === "u2" && Math.abs(dist - 12.0) < 1.3) {
        col = (gx + gz) % 2 === 0 ? "#EED0C8" : "#F5DFD8";
        sy = 0.54;
      } else if (themeTag === "u3" && (Math.abs(gx) <= 0.5 || Math.abs(gz) <= 0.5) && dist <= 12.5) {
        col = gx === 0 && gz < 0 ? "#D98FA6" : "#8BB0D2";
        sy = 0.56;
      } else if (themeTag === "u4" && gx >= -3 && gx <= 3 && gz <= -6 && gz >= -11) {
        col = (gx + gz) % 2 === 0 ? "#8EBAD6" : "#A3CBE3";
        sy = 0.34;
      } else if (themeTag === "u7" && Math.abs(gx) <= 1.2 && gz >= -11 && gz <= 10) {
        col = (gx + gz) % 2 === 0 ? "#E5A6B4" : "#EDBBC6";
        sy = 0.55;
      } else if (themeTag === "u8" && Math.abs(gz) <= 1.2 && Math.abs(gx) <= 7) {
        col = Math.abs(gx) % 2 === 0 ? "#FFFDFB" : "#5B5468";
        sy = 0.56;
      } else if (themeTag === "bonus" && Math.abs(dist - 6.8) < 1.0) {
        const rb = ["#E8B0C2", "#ECC99A", "#EFE2AC", "#A8D4BE", "#A4C7E0", "#C8BFE0"];
        col = rb[Math.abs(gx + gz) % rb.length];
        sy = 0.54;
      }

      if (dist > half - 1.1) {
        col = (gx + gz) % 2 === 0 ? "#96BFD9" : "#A6CBE2";
        sy = 0.3;
      }
      pushBead(gx, -0.32, gz, col, sy);
    }
  }

  // 8 棵环岛拼豆大树 + 花丛 + 4 盏暖光路灯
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
  addTree(-14.2, -5.2, "#E8B4C4", "#F4CFD9");
  addTree(14.2, -5.2, "#9CC7B1", "#B6DBC6");
  addTree(-13.5, 6.8, "#C5B8DF", "#D8CEEC");
  addTree(13.5, 6.8, "#E8B4C4", "#F4CFD9");
  addTree(-9.5, 11.2, "#9CC7B1", "#B6DBC6");
  addTree(9.5, 11.2, "#C5B8DF", "#D8CEEC");
  addTree(-9.8, -11.5, "#E8B4C4", "#F4CFD9");
  addTree(9.8, -11.5, "#9CC7B1", "#B6DBC6");

  [
    [-6.2, 7.6, "#E8A6BC"], [-5.4, 8.2, "#F0D59C"], [6.2, 7.6, "#C4B7DF"],
    [5.4, 8.2, "#A6D0BC"], [-10.8, 0.5, "#E8A6BC"], [10.8, 0.5, "#F0D59C"],
    [-7.5, -7.8, "#A6D0BC"], [7.5, -7.8, "#E8A6BC"]
  ].forEach(([fx, fz, fc]) => pushBead(fx, 0.08, fz, fc, 0.42));

  const lampCoords = [[-5.0, 5.2], [5.0, 5.2], [-5.0, -5.2], [5.0, -5.2]];
  lampCoords.forEach(([lx, lz]) => {
    pushBead(lx, 0.08, lz, "#C9BDAF", 0.5);
    pushBead(lx, 0.65, lz, "#9C8F88", 1.15);
    pushBead(lx, 1.48, lz, "#9C8F88", 0.95);
  });

  // 北侧宏伟英文主题大牌楼（宽跨度双柱 + 彩虹/主题拱梁）
  for (let py = 0; py < 5; py++) {
    pushBead(-5.2, 0.08 + py * 0.82, -13.8, py % 2 === 0 ? "#F5E9DC" : unitConfig.color || "#D995AA", 1.05);
    pushBead(5.2, 0.08 + py * 0.82, -13.8, py % 2 === 0 ? "#F5E9DC" : unitConfig.color || "#D995AA", 1.05);
  }
  for (let px = -5; px <= 5; px++) {
    pushBead(px, 4.18, -13.8, unitConfig.color || "#D995AA", 0.82);
  }

  // ========= 2. 9 大单元专属 3D 拼豆立体雕塑群 =========
  if (themeTag === "u1") {
    // 西北周末做家务拼豆小屋（粉顶 + 亮窗户）
    for (let wx = -5; wx <= -3; wx++) {
      for (let wy = 0; wy < 2; wy++) {
        pushBead(wx, 0.1 + wy * 0.78, 3.2, wy === 1 && wx === -4 ? "#A7D3EC" : "#FFF5EB", 1.0);
      }
      pushBead(wx, 1.72, 3.2, "#D98FA6", 0.85);
    }
    // 野餐篮
    pushBead(-0.6, 0.2, -3.0, "#C9A179", 0.65);
    pushBead(0.4, 0.2, -3.0, "#E398AD", 0.5);
  } else if (themeTag === "u2") {
    // 巨型拼豆红苹果 + 绿叶 + 西侧健康胡萝卜 + 中央蓝饮水喷泉基座
    [[-4.6, 0.2], [-3.8, 0.2], [-4.6, 0.96], [-3.8, 0.96]].forEach(([ax, ay]) =>
      pushBead(ax, ay, 3.0, "#E38B9E", 1.0)
    );
    pushBead(-4.2, 1.75, 3.0, "#7CC29E", 0.7);
    pushBead(4.2, 0.2, 3.0, "#E8A672", 0.95);
    pushBead(4.2, 1.02, 3.0, "#7CC29E", 0.55);
    // 中央健康饮水池
    for (let fx = -1; fx <= 1; fx++) {
      for (let fz = -3; fz <= -1; fz++) {
        if (Math.abs(fx) + Math.abs(fz + 2) <= 1) {
          pushBead(fx, 0.14, fz, fx === 0 && fz === -2 ? "#8EBAD6" : "#DCEEF8", 0.58);
        }
      }
    }
  } else if (themeTag === "u3") {
    // 西侧拼豆迷你铁塔 + 东侧博物馆石柱
    [[-4.8, 3.0], [-3.8, 3.0], [-4.3, 2.5], [-4.3, 3.5]].forEach(([tx, tz]) => pushBead(tx, 0.14, tz, "#C8A682", 0.9));
    pushBead(-4.3, 0.96, 3.0, "#D4B694", 1.0);
    pushBead(-4.3, 1.78, 3.0, "#DEC4A4", 1.0);
    pushBead(-4.3, 2.56, 3.0, "#E8D2B5", 0.8);
    // 东侧博物馆三石柱 + 三角楣
    [3.6, 4.4, 5.2].forEach((mx) => {
      pushBead(mx, 0.14, 3.0, "#F4EEE6", 1.05);
      pushBead(mx, 0.98, 3.0, "#F4EEE6", 1.05);
      pushBead(mx, 1.82, 3.0, "#D8A267", 0.6);
    });
  } else if (themeTag === "u4") {
    // 北侧双峰拼豆雪山 + 蓝色瀑布
    for (let mx = -3; mx <= 3; mx++) {
      pushBead(mx, 0.14, -7.8, "#8FB89F", 1.15);
      if (Math.abs(mx) <= 2) pushBead(mx, 0.96, -7.8, "#7CA88E", 1.15);
      if (Math.abs(mx) <= 1) pushBead(mx, 1.78, -7.8, "#F7F5F2", 1.0);
    }
    pushBead(0, 2.56, -7.8, "#FFFFFF", 0.85);
    pushBead(0, 1.0, -7.0, "#8EC4E6", 1.05);
    pushBead(0, 0.2, -6.8, "#A3D3F0", 0.85);
    // 东侧度假小酒店
    for (let hx = 3.6; hx <= 5.0; hx += 0.7) {
      pushBead(hx, 0.14, 3.2, "#F6EAE0", 1.1);
      pushBead(hx, 0.96, 3.2, "#A8D0E6", 0.95);
      pushBead(hx, 1.72, 3.2, "#D98FA6", 0.65);
    }
  } else if (themeTag === "u5") {
    // 东侧生态巨型向日葵 & 嫩芽 vs 西侧非生物灰岩石山
    pushBead(4.2, 0.14, 3.0, "#79B89D", 1.15);
    pushBead(4.2, 0.98, 3.0, "#8AC9AE", 1.1);
    pushBead(4.2, 1.82, 3.0, "#F0CA78", 0.95);
    pushBead(3.5, 1.82, 3.0, "#F5DC9B", 0.55);
    pushBead(4.9, 1.82, 3.0, "#F5DC9B", 0.55);
    // 西侧岩石堆
    pushBead(-4.6, 0.14, 3.0, "#B4B0BC", 1.0);
    pushBead(-3.8, 0.14, 3.0, "#C4C0CC", 0.75);
    pushBead(-4.2, 0.92, 3.0, "#A8A4B2", 0.95);
    pushBead(-4.2, 0.14, 2.2, "#BEB9C7", 0.6);
  } else if (themeTag === "u6") {
    // 三色环保回收拼豆桶 + 太阳能蓝板 + 环保树丛
    pushBead(-1.3, 0.14, -2.6, "#78B898", 1.2);
    pushBead(0, 0.14, -2.6, "#7CA5CC", 1.2);
    pushBead(1.3, 0.14, -2.6, "#E3BA78", 1.2);
    [3.6, 4.4, 5.2].forEach((sx) => pushBead(sx, 0.18, 3.2, "#6B95BE", 0.55));
  } else if (themeTag === "u7") {
    // 6 盏节日红金拼豆灯笼柱长廊
    [[-4.4, 3.2], [4.4, 3.2], [-3.6, -2.6], [3.6, -2.6]].forEach(([lx, lz]) => {
      pushBead(lx, 0.14, lz, "#C9A179", 1.05);
      pushBead(lx, 0.96, lz, "#D97586", 1.2);
      pushBead(lx, 1.8, lz, "#E8C37A", 0.55);
    });
  } else if (themeTag === "u8") {
    // 东侧开心笑脸拼豆雕塑 + 西侧音乐音箱柱
    pushBead(4.2, 0.18, 3.0, "#F2D180", 1.05);
    pushBead(4.2, 1.0, 3.0, "#F5DC9B", 1.0);
    pushBead(-4.2, 0.18, 3.0, "#9B8EC4", 1.15);
    pushBead(-4.2, 1.02, 3.0, "#B8AED8", 1.0);
  } else {
    // Bonus 彩虹拼豆双拱门 + 巨型中空彩豆塔
    const rb = ["#E39EB2", "#E8BE92", "#EDE0A6", "#9BCAB4", "#98BEDB"];
    for (let i = 0; i <= 10; i++) {
      const ang = Math.PI * (0.12 + (i / 10) * 0.76);
      pushBead(Math.cos(ang) * 4.4, Math.sin(ang) * 3.1 + 0.2, -3.4, rb[i % rb.length], 0.85);
    }
    [-4.2, 4.2].forEach((bx, bi) => {
      pushBead(bx, 0.14, 3.0, rb[bi * 2], 0.9);
      pushBead(bx, 0.92, 3.0, rb[bi * 2 + 1], 0.9);
      pushBead(bx, 1.7, 3.0, rb[bi * 2 + 2], 0.9);
    });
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

  // ========= 3. 通用动态氛围：路灯暖珠 + 棉花糖云朵 + 单元主题热气球 + 环岛海面涟漪 =========
  const bulbGeo = new THREE.SphereGeometry(0.24, 12, 12);
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#FFF3CE" });
  lampCoords.forEach(([lx, lz]) => {
    const b = new THREE.Mesh(bulbGeo, bulbMat);
    b.position.set(lx, 2.28, lz);
    scene.add(b);
  });

  const cloudGroups = [];
  const cloudMat = new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.6, clearcoat: 0.18 });
  [
    { x: -15, y: 9.2, z: -14.5, s: 1.2, speed: 0.24 },
    { x: 15, y: 9.6, z: -15.0, s: 1.3, speed: 0.18 },
    { x: -17, y: 8.0, z: 3.0, s: 1.0, speed: 0.21 },
    { x: 17, y: 8.2, z: 2.5, s: 1.05, speed: 0.19 }
  ].forEach((cfg) => {
    const cg = new THREE.Group();
    [[0, 0, 0, 0.9], [-0.8, -0.1, 0.1, 0.65], [0.8, -0.1, -0.05, 0.68], [0.15, 0.32, 0, 0.58]].forEach(
      ([cx, cy, cz, cr]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 12), cloudMat);
        puff.position.set(cx, cy, cz);
        cg.add(puff);
      }
    );
    cg.position.set(cfg.x, cfg.y, cfg.z);
    cg.scale.setScalar(cfg.s);
    scene.add(cg);
    cloudGroups.push({ grp: cg, baseX: cfg.x, baseY: cfg.y, speed: cfg.speed });
  });

  // 🎈 单元主题色漂浮热气球
  const unitBalloon = new THREE.Group();
  const ubBody = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 18, 16),
    new THREE.MeshPhysicalMaterial({ color: unitConfig.color || "#E7A5BC", roughness: 0.35, clearcoat: 0.45 })
  );
  ubBody.scale.set(1, 1.18, 1);
  const ubBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.07, 0.13, 10, 24),
    new THREE.MeshPhysicalMaterial({ color: "#FFF6EA", roughness: 0.35 })
  );
  ubBand.rotation.x = Math.PI / 2;
  const ubBasket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.26, 0.34, 12),
    new THREE.MeshPhysicalMaterial({ color: "#C9A179", roughness: 0.5 })
  );
  ubBasket.position.y = -1.68;
  unitBalloon.add(ubBody, ubBand, ubBasket);
  unitBalloon.position.set(-12.5, 7.6, -10.5);
  scene.add(unitBalloon);

  const seaRipple = new THREE.Mesh(
    new THREE.RingGeometry(half + 0.4, half + 0.8, 48),
    new THREE.MeshBasicMaterial({ color: "#B8D9EE", side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
  );
  seaRipple.rotation.x = -Math.PI / 2;
  seaRipple.position.y = -0.05;
  scene.add(seaRipple);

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

  // ========= 4. 主角拼豆小人 =========
  const player = buildBeadAvatar("#D995AA", "#8BB0D2");
  player.position.set(0, 0.08, 4.4);
  scene.add(player);

  // ========= 5. 丰富的 3D 英文元素（巨型英文横幅 + 3 块区域英文立牌 + 2 块核心句型牌 + 8 颗空中可点读英文词泡） =========
  const portalEntries = [];
  const interactables = [];
  const skyWordBubbles = [];

  // 5.1 北侧巨型英文主题牌楼横幅（置于拱梁正上方清晰居中）
  const firstPat = (unitConfig.focusPatterns || [])[0];
  const bannerSubEn = firstPat
    ? `${firstPat.pre} ${firstPat.key}`.slice(0, 56)
    : `Welcome to ${unitConfig.title}!`;
  const banner = createEnglishBannerSprite(
    `${unitConfig.emoji} ${unitConfig.number.toUpperCase()} · ${unitConfig.title}`,
    `🔊 ${bannerSubEn}`,
    unitConfig.color || "#CE849B",
    8.6
  );
  banner.sprite.position.set(0, 5.9, -13.8);
  scene.add(banner.sprite);

  const bannerHit = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.8, 1.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bannerHit.position.set(0, 5.9, -13.8);
  bannerHit.userData = {
    data: {
      type: "speak",
      id: "unit_banner",
      text: `${unitConfig.title}. ${bannerSubEn}`,
      label: `${unitConfig.title}`,
      pos: { x: 0, z: -13.8 }
    }
  };
  scene.add(bannerHit);
  interactables.push(bannerHit);

  // 5.2 单元主题区英文立牌（大岛版坐标更舒展，点击朗读整句！）
  const postMat = new THREE.MeshPhysicalMaterial({ color: "#C7A27E", roughness: 0.48 });
  const zonePlaques = UNIT_ZONE_PLAQUES[themeTag] || UNIT_ZONE_PLAQUES.u1;
  zonePlaques.forEach((zp, idx) => {
    const px = zp.pos.x * 1.45;
    const pz = zp.pos.z * 1.45;
    const zGrp = new THREE.Group();
    zGrp.position.set(px, 0.08, pz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 8), postMat);
    post.position.y = 0.68;
    zGrp.add(post);

    const zLabel = createStationLabel(zp.en, "🔊 点击听主题英文", zp.color, 2.8);
    zLabel.sprite.position.set(0, 1.78, 0);
    zGrp.add(zLabel.sprite);

    const zHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 2.1, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    zHit.position.y = 1.15;
    zHit.userData = {
      data: { type: "speak", id: `zone_${idx}`, text: zp.say, label: zp.say, pos: { x: px, z: pz } }
    };
    zGrp.add(zHit);
    interactables.push(zHit);
    scene.add(zGrp);
  });

  // 5.25 广场前侧 2 块课本核心句型英文路牌（点一下听整句核心句型！）
  const keySents = (unitConfig.keySentences || []).slice(0, 2);
  keySents.forEach((ks, idx) => {
    const sx = idx === 0 ? -3.8 : 3.8;
    const sz = 7.4;
    const kGrp = new THREE.Group();
    kGrp.position.set(sx, 0.08, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 8), postMat);
    post.position.y = 0.68;
    kGrp.add(post);
    const shortEn = ks.en.length > 32 ? ks.en.slice(0, 31) + "…" : ks.en;
    const kLabel = createStationLabel(`🔊 ${shortEn}`, ks.zh || "必背核心句型", unitConfig.color || "#CE849B", 3.1);
    kLabel.sprite.position.set(0, 1.78, 0);
    kGrp.add(kLabel.sprite);
    const kHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 2.1, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    kHit.position.y = 1.15;
    kHit.userData = {
      data: { type: "speak", id: `keysent_${idx}`, text: ks.en, label: `${ks.en}`, pos: { x: sx, z: sz } }
    };
    kGrp.add(kHit);
    interactables.push(kHit);
    scene.add(kGrp);
  });

  // 5.3 8 颗空中漂浮 3D 英文词汇云泡（覆盖本单元前 8 个核心单词，沿宽阔高空舒展排布！）
  const bubblePalette = [
    ["#FFF5F8", "#D98FA6"],
    ["#F2F8FC", "#769EC4"],
    ["#F2FAF6", "#79B89D"],
    ["#F6F3FC", "#9B8EC4"],
    ["#FFF9EE", "#D8A267"],
    ["#FDF4F7", "#C98A9E"]
  ];
  const bubbleWords = (unitConfig.words || []).slice(0, 8);
  const bubbleSpots = [
    { x: -11.8, y: 5.4, z: -7.5 },
    { x: -7.8, y: 7.4, z: -12.2 },
    { x: 7.8, y: 7.4, z: -12.2 },
    { x: 11.8, y: 5.4, z: -7.5 },
    { x: -12.6, y: 4.8, z: -0.5 },
    { x: 12.6, y: 4.8, z: -0.5 },
    { x: -10.8, y: 4.6, z: 5.2 },
    { x: 10.8, y: 4.6, z: 5.2 }
  ];
  bubbleWords.forEach((wObj, idx) => {
    const sp = bubbleSpots[idx];
    if (!sp) return;
    const [bgHex, borderHex] = bubblePalette[idx % bubblePalette.length];
    const bub = createSkyWordBubble(wObj.word, wObj.zh || "", bgHex, borderHex);
    bub.sprite.position.set(sp.x, sp.y, sp.z);
    scene.add(bub.sprite);

    const bHit = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    bHit.position.set(sp.x, sp.y, sp.z);
    bHit.userData = {
      data: {
        type: "speak",
        id: `skyword_${idx}`,
        text: wObj.word,
        label: `${wObj.word} — ${wObj.zh || ""}`,
        pos: { x: sp.x, z: sp.z }
      }
    };
    scene.add(bHit);
    interactables.push(bHit);
    skyWordBubbles.push({ sprite: bub.sprite, hit: bHit, baseY: sp.y, phase: idx * 1.1 });
  });

  // ========= 6. 单元专属动态 3D 标志物（小飞机、高铁、风车、瀑布水珠、蝴蝶、烟花、音符等！） =========
  const unitDynamicProps = [];
  const waterDrops = [];

  if (themeTag === "u1") {
    // 漂浮风筝 + 巡逻小扫地机器人
    const kite = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshPhysicalMaterial({ color: "#E598B0", roughness: 0.25, clearcoat: 0.65 })
    );
    kite.scale.set(0.9, 1.3, 0.25);
    kite.position.set(2.5, 4.9, -2.5);
    scene.add(kite);
    unitDynamicProps.push({ obj: kite, mode: "float", baseY: 4.9 });

    const robot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.48, 0.24, 16),
      new THREE.MeshPhysicalMaterial({ color: "#89B0C4", roughness: 0.25, clearcoat: 0.7 })
    );
    robot.position.set(-2.5, 0.24, 1.0);
    scene.add(robot);
    unitDynamicProps.push({ obj: robot, mode: "patrol", baseX: -2.2, baseZ: 1.0, radius: 1.4 });
  } else if (themeTag === "u2") {
    // 动态健康饮水喷泉水珠
    const dGeo = new THREE.SphereGeometry(0.1, 10, 10);
    const dMat = new THREE.MeshPhysicalMaterial({ color: "#A8D8F5", emissive: "#76B6E0", emissiveIntensity: 0.25 });
    for (let i = 0; i < 8; i++) {
      const drop = new THREE.Mesh(dGeo, dMat);
      scene.add(drop);
      waterDrops.push({ mesh: drop, cx: 0, cz: -2, angle: (i / 8) * Math.PI * 2, phase: (i % 4) * 0.25, style: "fountain" });
    }
  } else if (themeTag === "u3") {
    // 旋转 3D 地球仪 + 绕岛飞行的 3D 拼豆小飞机
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 18, 16),
      new THREE.MeshPhysicalMaterial({ color: "#7CB0D8", roughness: 0.28, clearcoat: 0.6 })
    );
    globe.position.set(0, 2.3, -2.2);
    scene.add(globe);
    unitDynamicProps.push({ obj: globe, mode: "spin", baseY: 2.3 });

    const plane = new THREE.Group();
    const pMat = new THREE.MeshPhysicalMaterial({ color: "#FFF8F4", roughness: 0.25, clearcoat: 0.7 });
    const wingMat = new THREE.MeshPhysicalMaterial({ color: "#D98FA6", roughness: 0.25 });
    const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.85, 6, 10), pMat);
    fuse.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.32), wingMat);
    plane.add(fuse, wings);
    scene.add(plane);
    unitDynamicProps.push({ obj: plane, mode: "orbit", radius: 6.2, baseY: 4.8, speed: 0.65 });
  } else if (themeTag === "u4") {
    // 瀑布动态下落水珠 + 绕岛行驶的迷你拼豆高铁
    const dGeo = new THREE.SphereGeometry(0.12, 10, 10);
    const dMat = new THREE.MeshBasicMaterial({ color: "#B8E0F8" });
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(dGeo, dMat);
      scene.add(drop);
      waterDrops.push({ mesh: drop, cx: (i % 3 - 1) * 0.26, cz: -6.7, phase: i * 0.18, style: "waterfall" });
    }
    const train = new THREE.Group();
    const tBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.55, 0.62),
      new THREE.MeshPhysicalMaterial({ color: "#FFFDFB", roughness: 0.25, clearcoat: 0.7 })
    );
    const tStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.84, 0.14, 0.65),
      new THREE.MeshBasicMaterial({ color: "#769EC4" })
    );
    train.add(tBody, tStripe);
    train.position.set(0, 0.45, -4.4);
    scene.add(train);
    unitDynamicProps.push({ obj: train, mode: "train", baseZ: -4.4 });
  } else if (themeTag === "u5") {
    // 闪耀 3D 太阳 + 3 只飞舞的 3D 小蝴蝶
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 16, 16),
      new THREE.MeshBasicMaterial({ color: "#F7D98C" })
    );
    sun.position.set(0, 5.4, -4.2);
    scene.add(sun);
    unitDynamicProps.push({ obj: sun, mode: "float", baseY: 5.4 });

    ["#E89CB4", "#B8A9DF", "#ECCB8E"].forEach((hex, idx) => {
      const bf = new THREE.Group();
      const wMat = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide });
      const wGeo = new THREE.CircleGeometry(0.22, 8);
      const l = new THREE.Mesh(wGeo, wMat);
      l.position.x = -0.16;
      const r = new THREE.Mesh(wGeo, wMat);
      r.position.x = 0.16;
      bf.add(l, r);
      scene.add(bf);
      unitDynamicProps.push({ obj: bf, mode: "butterfly", l, r, cx: idx * 2.2 - 2.2, cz: 1.5, phase: idx * 2 });
    });
  } else if (themeTag === "u6") {
    // 2 座旋转 3D 白色环保风力风车
    [-2.8, 2.8].forEach((wx) => {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, 3.3, 10),
        new THREE.MeshPhysicalMaterial({ color: "#F8F6F2", roughness: 0.3 })
      );
      tower.position.set(wx, 1.7, -4.4);
      scene.add(tower);
      const blades = new THREE.Group();
      blades.position.set(wx, 3.25, -4.22);
      const bMat = new THREE.MeshPhysicalMaterial({ color: "#9CC7B1", roughness: 0.25, clearcoat: 0.5 });
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.08), bMat);
        b.position.y = 0.65;
        const h = new THREE.Group();
        h.rotation.z = (i * Math.PI * 2) / 3;
        h.add(b);
        blades.add(h);
      }
      scene.add(blades);
      unitDynamicProps.push({ obj: blades, mode: "windmill", baseY: 3.25 });
    });
  } else if (themeTag === "u7") {
    // 漂浮明月 + 空中绽放的彩色拼豆烟火星
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 18, 16),
      new THREE.MeshBasicMaterial({ color: "#FCE8A8" })
    );
    moon.position.set(0, 5.6, -4.6);
    scene.add(moon);
    unitDynamicProps.push({ obj: moon, mode: "float", baseY: 5.6 });

    [[-3.2, 4.6, "#E38B9E"], [3.2, 4.8, "#F2C777"], [0, 3.8, "#B8A9DF"]].forEach(([fx, fy, fc]) => {
      const fw = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshBasicMaterial({ color: fc })
      );
      fw.position.set(fx, fy, -3.8);
      scene.add(fw);
      unitDynamicProps.push({ obj: fw, mode: "spin", baseY: fy });
    });
  } else if (themeTag === "u8") {
    // 5 颗悬浮旋转彩色 3D 音乐音符
    [[-3.2, "#E398AD"], [-1.6, "#E6B87A"], [0, "#9B8EC4"], [1.6, "#769EC4"], [3.2, "#79B89D"]].forEach(
      ([nx, nc], i) => {
        const note = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.3, 0.1, 32, 8),
          new THREE.MeshPhysicalMaterial({ color: nc, roughness: 0.22, clearcoat: 0.72 })
        );
        note.position.set(nx, 3.3 + (i % 2) * 0.65, -3.2);
        scene.add(note);
        unitDynamicProps.push({ obj: note, mode: "float", baseY: 3.3 + (i % 2) * 0.65 });
      }
    );
  } else {
    // Bonus 旋转彩虹星群
    [[-2.4, "#E398AD"], [0, "#F2D180"], [2.4, "#769EC4"]].forEach(([sx, sc]) => {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5, 0),
        new THREE.MeshPhysicalMaterial({ color: sc, roughness: 0.22, clearcoat: 0.75 })
      );
      star.position.set(sx, 4.3, -3.8);
      scene.add(star);
      unitDynamicProps.push({ obj: star, mode: "spin", baseY: 4.3 });
    });
  }

  // ========= 7. 6 座关卡站点（沿超大外环舒展排布） + 南侧返回 3D 首页传送门 =========
  const stationCoords = [
    { x: -10.8, z: 2.6 },  // 1. 单词豆豆卡
    { x: -9.6, z: -5.4 },  // 2. 短语与句型
    { x: -3.6, z: -10.2 }, // 3. 听音抓豆豆
    { x: 3.6, z: -10.2 },  // 4. 字母拼豆板
    { x: 9.6, z: -5.4 },   // 5. 对话与阅读
    { x: 10.8, z: 2.6 }    // 6. 3D拼豆台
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
      st.sub || (st.done ? "✅ 已通关" : "走近或点击开始"),
      colorHex,
      3.05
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

  // 南侧正中央：🏝️ 返回 3D 首页蓝色拱门
  {
    const homePos = { x: 0, z: 11.4 };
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

    const label = createStationLabel("🏝️ 传送回 3D 首页", "走入拱门自动返回主岛", "#769EC4", 2.95);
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

  // 如果本单元有 3D 探索公园（例如 Unit 1），放置一座探索晶石门
  if (has3dPark) {
    const parkPos = { x: 0, z: -0.8 };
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

    const label = createStationLabel("🌍 3D 阳光公园探索", "自由漫步收集词 & NPC 对话", "#D98FA6", 3.0);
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

  // ========= 8. 移动与交互 =========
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

  // ========= 9. 主渲染循环 =========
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
        const stopDist = pendingData ? 1.25 : 0.25;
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
        const speed = 7.6 * dt;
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

    // 空中漂浮英文词泡动画
    skyWordBubbles.forEach((b) => {
      const ny = b.baseY + Math.sin(t * 1.6 + b.phase) * 0.22;
      b.sprite.position.y = ny;
      b.hit.position.y = ny;
    });

    // 通用云朵、热气球与海面涟漪
    cloudGroups.forEach((c, idx) => {
      c.grp.position.x = c.baseX + Math.sin(t * c.speed + idx) * 1.3;
      c.grp.position.y = c.baseY + Math.cos(t * 0.5 + idx) * 0.2;
    });
    unitBalloon.position.y = 7.6 + Math.sin(t * 0.7) * 0.42;
    unitBalloon.rotation.y = t * 0.22;
    const rScale = 1 + Math.sin(t * 1.4) * 0.025;
    seaRipple.scale.set(rScale, rScale, 1);

    // 喷泉 / 瀑布动态水珠
    waterDrops.forEach((d) => {
      if (d.style === "fountain") {
        const p = (t * 0.9 + d.phase) % 1;
        const rad = p * 0.95;
        d.mesh.position.set(d.cx + Math.cos(d.angle) * rad, 0.95 + Math.sin(p * Math.PI) * 1.1 - p * 0.45, d.cz + Math.sin(d.angle) * rad);
      } else {
        const p = (t * 1.1 + d.phase) % 1;
        d.mesh.position.set(d.cx, 2.2 - p * 1.9, d.cz + p * 0.6);
      }
    });

    // 单元专属动态 3D 标志物动画
    unitDynamicProps.forEach((dp, idx) => {
      if (dp.mode === "windmill") {
        dp.obj.rotation.z = -t * 1.5;
      } else if (dp.mode === "orbit") {
        const a = t * dp.speed;
        dp.obj.position.set(Math.cos(a) * dp.radius, dp.baseY + Math.sin(t * 2) * 0.25, Math.sin(a) * dp.radius);
        dp.obj.rotation.y = -a;
      } else if (dp.mode === "train") {
        dp.obj.position.x = Math.sin(t * 0.75) * 4.2;
      } else if (dp.mode === "patrol") {
        dp.obj.position.x = dp.baseX + Math.cos(t * 0.9) * dp.radius;
        dp.obj.position.z = dp.baseZ + Math.sin(t * 0.9) * dp.radius;
      } else if (dp.mode === "butterfly") {
        const a = t * 1.3 + dp.phase;
        dp.obj.position.set(dp.cx + Math.cos(a) * 1.6, 1.8 + Math.sin(a * 3) * 0.25, dp.cz + Math.sin(a * 2) * 0.9);
        dp.obj.rotation.y = -a;
        const flap = Math.sin(t * 18 + dp.phase) * 0.75;
        dp.l.rotation.y = flap;
        dp.r.rotation.y = -flap;
      } else if (dp.mode === "spin") {
        dp.obj.rotation.y = t * 0.95;
        dp.obj.position.y = dp.baseY + Math.sin(t * 2 + idx) * 0.14;
      } else {
        dp.obj.rotation.y = t * 0.8 + idx;
        dp.obj.position.y = dp.baseY + Math.sin(t * 1.8 + idx) * 0.24;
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
      camera.position.set(player.position.x, 12.2, player.position.z + 20.1);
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
