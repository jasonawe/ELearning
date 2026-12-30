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
 * 挂载「3D 拼豆单元专属岛」（6 座立体关卡站点 + 南侧返回首页传送门 + 可选 3D 公园门）
 */
export function mountUnitIslandScene(container, unitConfig, options = {}) {
  const {
    stations = [],
    has3dPark = false,
    onProximityChange = () => {},
    onSelectStation = () => {},
    onTeleportHome = () => {},
    onEnterPark = () => {}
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
