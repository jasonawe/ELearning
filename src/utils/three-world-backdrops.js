// 3D 场景主题专属动态远景：🌲 森林河流 & ✨ 元素世界（与 🪐 银河太阳系同规格）
import * as THREE from "three";
import { STAGE_3D_BACKGROUNDS } from "../data/progression.js";
import { createGalaxyBackdrop } from "./three-galaxy-bg.js";

/**
 * 🌲 森林河流主题：青翠层叠松树林 + 蜿蜒波光蓝绿河流 + 河岸鹅卵石 + 漂浮白云与林间萤火/花粉
 */
export function createForestRiverBackdrop(innerClearRadius = 18) {
  const group = new THREE.Group();
  const disposables = [];
  const track = (d) => {
    if (d) disposables.push(d);
    return d;
  };

  // 1. 远方起伏青翠草丘环带
  const hillMat1 = track(new THREE.MeshStandardMaterial({ color: 0x6ea87d, roughness: 0.85 }));
  const hillMat2 = track(new THREE.MeshStandardMaterial({ color: 0x558f69, roughness: 0.88 }));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = innerClearRadius + 14 + (i % 3) * 5;
    const hill = new THREE.Mesh(
      track(new THREE.SphereGeometry(7.5 + (i % 4) * 2.2, 18, 12)),
      i % 2 === 0 ? hillMat1 : hillMat2
    );
    hill.scale.set(1.5, 0.52, 1.3);
    hill.position.set(Math.cos(a) * dist, -1.6, Math.sin(a) * dist);
    group.add(hill);
  }

  // 2. 蜿蜒流淌的碧蓝森林河流（绕过展台外圈）
  const riverRadius = innerClearRadius + 5.2;
  const riverGeo = track(new THREE.RingGeometry(riverRadius - 2.2, riverRadius + 2.2, 72));
  riverGeo.rotateX(-Math.PI / 2);
  const riverMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x5ec6d4,
      emissive: 0x1b6c7a,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    })
  );
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = -0.58;
  group.add(riverMesh);

  // 河面漂浮的亮白水波光点 + 荷叶点缀
  const ripples = [];
  const rippleGeo = track(new THREE.RingGeometry(0.25, 0.42, 16));
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = track(
    new THREE.MeshBasicMaterial({ color: 0xe0fbff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  const lilyGeo = track(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 16));
  const lilyMat = track(new THREE.MeshStandardMaterial({ color: 0x76b888, roughness: 0.65 }));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.15;
    const r = riverRadius + (i % 3 - 1) * 1.1;
    const rip = new THREE.Mesh(rippleGeo, rippleMat);
    rip.position.set(Math.cos(a) * r, -0.54, Math.sin(a) * r);
    group.add(rip);
    ripples.push({ mesh: rip, angle: a, r, speed: 0.06 + (i % 3) * 0.015 });

    if (i % 3 === 0) {
      const lily = new THREE.Mesh(lilyGeo, lilyMat);
      lily.position.set(Math.cos(a + 0.2) * (r + 0.4), -0.52, Math.sin(a + 0.2) * (r + 0.4));
      group.add(lily);
    }
  }

  // 3. 32 棵低多边形森林松树（深浅莫兰迪绿层次）
  const trunkGeo = track(new THREE.CylinderGeometry(0.24, 0.34, 1.8, 8));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x8b674c, roughness: 0.85 }));
  const cone1Geo = track(new THREE.ConeGeometry(1.75, 3.0, 7));
  const cone2Geo = track(new THREE.ConeGeometry(1.32, 2.6, 7));
  const cone3Geo = track(new THREE.ConeGeometry(0.88, 2.1, 7));
  const pineMats = [
    track(new THREE.MeshStandardMaterial({ color: 0x4b8f68, roughness: 0.72 })),
    track(new THREE.MeshStandardMaterial({ color: 0x5fa67c, roughness: 0.72 })),
    track(new THREE.MeshStandardMaterial({ color: 0x3b7857, roughness: 0.76 }))
  ];

  const treeGroups = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + (i % 2) * 0.06;
    const dist = riverRadius + 3.8 + (i % 4) * 3.2;
    const tree = new THREE.Group();
    const scale = 0.85 + (i % 5) * 0.22;
    const mat = pineMats[i % pineMats.length];

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.6;
    const c1 = new THREE.Mesh(cone1Geo, mat);
    c1.position.y = 2.3;
    const c2 = new THREE.Mesh(cone2Geo, mat);
    c2.position.y = 3.8;
    const c3 = new THREE.Mesh(cone3Geo, mat);
    c3.position.y = 5.1;

    tree.add(trunk, c1, c2, c3);
    tree.scale.setScalar(scale);
    tree.position.set(Math.cos(a) * dist, -0.45, Math.sin(a) * dist);
    group.add(tree);
    treeGroups.push({ tree, phase: i * 0.7 });
  }

  // 4. 蓬松漂浮白云
  const clouds = [];
  const cloudMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }));
  const puffGeo = track(new THREE.SphereGeometry(1.5, 14, 12));
  for (let i = 0; i < 8; i++) {
    const cGroup = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(1.5, -0.2, 0.2);
    p2.scale.setScalar(0.8);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-1.4, -0.25, -0.1);
    p3.scale.setScalar(0.75);
    cGroup.add(p1, p2, p3);

    const a = (i / 8) * Math.PI * 2;
    const r = innerClearRadius + 16 + (i % 2) * 8;
    const baseY = 11.5 + (i % 3) * 2.4;
    cGroup.position.set(Math.cos(a) * r, baseY, Math.sin(a) * r);
    group.add(cGroup);
    clouds.push({ group: cGroup, angle: a, r, baseY, speed: 0.015 + (i % 3) * 0.005 });
  }

  // 5. 林间暖金萤火微光粒子
  const fCount = 80;
  const fPos = new Float32Array(fCount * 3);
  for (let i = 0; i < fCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = innerClearRadius + 2 + Math.random() * 18;
    fPos[i * 3] = Math.cos(a) * r;
    fPos[i * 3 + 1] = 0.8 + Math.random() * 7;
    fPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const fGeo = track(new THREE.BufferGeometry());
  fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  const fireflies = new THREE.Points(
    fGeo,
    track(new THREE.PointsMaterial({ color: 0xfef08a, size: 0.26, transparent: true, opacity: 0.82 }))
  );
  group.add(fireflies);

  return {
    group,
    update(dt, elapsed) {
      fireflies.rotation.y += dt * 0.03;
      for (const r of ripples) {
        r.angle += dt * r.speed;
        r.mesh.position.x = Math.cos(r.angle) * r.r;
        r.mesh.position.z = Math.sin(r.angle) * r.r;
        r.mesh.scale.setScalar(0.85 + Math.sin(elapsed * 2.4 + r.angle * 3) * 0.22);
      }
      for (const c of clouds) {
        c.angle += dt * c.speed;
        c.group.position.x = Math.cos(c.angle) * c.r;
        c.group.position.z = Math.sin(c.angle) * c.r;
        c.group.position.y = c.baseY + Math.sin(elapsed * 0.8 + c.angle) * 0.4;
      }
      for (const t of treeGroups) {
        t.tree.rotation.z = Math.sin(elapsed * 1.1 + t.phase) * 0.025;
      }
    },
    dispose() {
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
    }
  };
}

/**
 * ✨ 元素世界主题：四象浮空元素圣殿（🔥 烈焰晶峰 / 💧 碧水浮球 / 🍃 疾风浮岛 / ⚡ 雷电水晶塔）+ 元素魔力光环
 */
export function createElementsWorldBackdrop(innerClearRadius = 18) {
  const group = new THREE.Group();
  const disposables = [];
  const track = (d) => {
    if (d) disposables.push(d);
    return d;
  };

  const orbDist = innerClearRadius + 9.5;

  // 四大元素浮空晶塔配置（东西南北四象环绕）
  const elemSpecs = [
    {
      id: "fire",
      angle: -Math.PI * 0.72, // 左后：🔥 火焰元素
      color: 0xff6b4a,
      emissive: 0xd9381e,
      ringColor: 0xfdba74,
      baseY: 6.2
    },
    {
      id: "water",
      angle: -Math.PI * 0.28, // 右后：💧 水元素
      color: 0x38bdf8,
      emissive: 0x0284c7,
      ringColor: 0x7dd3fc,
      baseY: 6.8
    },
    {
      id: "wind",
      angle: Math.PI * 0.22, // 右前：🍃 风元素
      color: 0x34d399,
      emissive: 0x059669,
      ringColor: 0xa7f3d0,
      baseY: 5.8
    },
    {
      id: "thunder",
      angle: Math.PI * 0.78, // 左前：⚡ 雷晶元素
      color: 0xc084fc,
      emissive: 0x7e22ce,
      ringColor: 0xfde047,
      baseY: 6.5
    }
  ];

  const islandBaseGeo = track(new THREE.ConeGeometry(2.6, 3.2, 6));
  islandBaseGeo.rotateX(Math.PI);
  const crystalGeo = track(new THREE.OctahedronGeometry(1.55, 0));
  const miniCrystalGeo = track(new THREE.OctahedronGeometry(0.45, 0));

  const islands = [];
  elemSpecs.forEach((spec, idx) => {
    const island = new THREE.Group();
    island.position.set(Math.cos(spec.angle) * orbDist, spec.baseY, Math.sin(spec.angle) * orbDist);

    // 浮空岩台底座
    const rockMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2f2a4a,
        roughness: 0.72,
        metalness: 0.12
      })
    );
    const rock = new THREE.Mesh(islandBaseGeo, rockMat);
    rock.position.y = -2.2;
    island.add(rock);

    // 发光元素主晶核
    const cryMat = track(
      new THREE.MeshPhysicalMaterial({
        color: spec.color,
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: 0.52,
        roughness: 0.15,
        clearcoat: 0.95
      })
    );
    const core = new THREE.Mesh(crystalGeo, cryMat);
    core.scale.set(0.85, 1.45, 0.85);
    core.position.y = 0.8;
    island.add(core);

    // 双层倾斜魔法光环
    const ring1Geo = track(new THREE.TorusGeometry(2.45, 0.08, 10, 40));
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: spec.ringColor,
        transparent: true,
        opacity: 0.72
      })
    );
    const ring1 = new THREE.Mesh(ring1Geo, ringMat);
    ring1.position.y = 0.8;
    ring1.rotation.x = Math.PI / 2.4;

    const ring2 = new THREE.Mesh(ring1Geo, ringMat);
    ring2.position.y = 0.8;
    ring2.scale.setScalar(0.76);
    ring2.rotation.y = Math.PI / 3;
    ring2.rotation.x = -Math.PI / 3;
    island.add(ring1, ring2);

    // 3 颗绕晶核公转的小元素碎片
    const orbitPivot = new THREE.Group();
    orbitPivot.position.y = 0.8;
    for (let k = 0; k < 3; k++) {
      const ka = (k / 3) * Math.PI * 2;
      const mini = new THREE.Mesh(miniCrystalGeo, cryMat);
      mini.position.set(Math.cos(ka) * 2.8, Math.sin(ka) * 0.5, Math.sin(ka) * 2.8);
      orbitPivot.add(mini);
    }
    island.add(orbitPivot);

    group.add(island);
    islands.push({ island, core, ring1, ring2, orbitPivot, baseY: spec.baseY, phase: idx * 1.5 });
  });

  // 连接四大元素圣殿的巨型魔法星阵环
  const magicRingGeo = track(new THREE.RingGeometry(orbDist - 0.14, orbDist + 0.14, 96));
  magicRingGeo.rotateX(-Math.PI / 2);
  const magicRing = new THREE.Mesh(
    magicRingGeo,
    track(
      new THREE.MeshBasicMaterial({
        color: 0xe9d5ff,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      })
    )
  );
  magicRing.position.y = 3.2;
  group.add(magicRing);

  // 四色元素魔力粒子流（火橙 + 水蓝 + 风翠 + 雷紫）
  const pCount = 260;
  const pPos = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const elemColors = [
    new THREE.Color("#FF6B4A"),
    new THREE.Color("#38BDF8"),
    new THREE.Color("#34D399"),
    new THREE.Color("#C084FC"),
    new THREE.Color("#FDE047")
  ];
  for (let i = 0; i < pCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = innerClearRadius + 2 + Math.random() * 24;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = 0.6 + Math.random() * 14;
    pPos[i * 3 + 2] = Math.sin(a) * r;
    const c = elemColors[i % elemColors.length];
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const elemParticles = new THREE.Points(
    pGeo,
    track(
      new THREE.PointsMaterial({
        size: 0.36,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false
      })
    )
  );
  group.add(elemParticles);

  return {
    group,
    update(dt, elapsed) {
      elemParticles.rotation.y += dt * 0.04;
      magicRing.rotation.z += dt * 0.05;
      for (const item of islands) {
        item.island.position.y = item.baseY + Math.sin(elapsed * 1.4 + item.phase) * 0.55;
        item.core.rotation.y += dt * 0.75;
        item.ring1.rotation.z += dt * 0.45;
        item.ring2.rotation.z -= dt * 0.62;
        item.orbitPivot.rotation.y += dt * 0.9;
      }
    },
    dispose() {
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
    }
  };
}


/**
 * 🏰 天空之城（拉普达）主题：
 * - 拼豆盘/小岛正下方挂载标志性的「拉普达浮空石穹顶 + 发光飞行石核心 + 旋转古文明光环 + 垂坠古树藤蔓」
 * - 周围环绕翻涌的白云海、带瀑布的浮空小岛与巡航飞艇
 */
export function createSkyCastleBackdrop(innerClearRadius = 18, undersideRadius = 11, undersideTopY = -0.35) {
  const group = new THREE.Group();
  const disposables = [];
  const track = (d) => {
    if (d) disposables.push(d);
    return d;
  };

  // ===== 1. 拼豆盘 / 浮空岛正下方的「天空之城拉普达穹顶底部」 =====
  const laputaBase = new THREE.Group();
  laputaBase.position.y = undersideTopY;
  group.add(laputaBase);

  const r = Math.max(5.5, undersideRadius);
  const stoneMainMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb9b1a5, roughness: 0.78, metalness: 0.08 })
  );
  const stoneDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8d857b, roughness: 0.82, metalness: 0.1 })
  );
  const goldTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe9c46a,
      emissive: 0xc9963b,
      emissiveIntensity: 0.25,
      metalness: 0.6,
      roughness: 0.3
    })
  );
  const crystalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x5eead4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      clearcoat: 1.0
    })
  );

  // 三层阶梯式浮空石环基座（托住拼豆盘底部）
  const tier1H = r * 0.14;
  const tier1 = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 1.02, r * 0.94, tier1H, 40)), stoneMainMat);
  tier1.position.y = -tier1H * 0.5;
  laputaBase.add(tier1);

  const tier2H = r * 0.16;
  const tier2 = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 0.9, r * 0.76, tier2H, 36)), stoneDarkMat);
  tier2.position.y = -tier1H - tier2H * 0.5;
  laputaBase.add(tier2);

  // 经典拉普达倒扣半球形石穹顶
  const domeGeo = track(new THREE.SphereGeometry(r * 0.76, 36, 18, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5));
  const domeMesh = new THREE.Mesh(domeGeo, stoneMainMat);
  domeMesh.scale.set(1, 0.72, 1);
  domeMesh.position.y = -tier1H - tier2H;
  laputaBase.add(domeMesh);

  // 穹顶外壁环绕的古文明金色能量纹路环
  const ring1Geo = track(new THREE.TorusGeometry(r * 0.86, Math.max(0.08, r * 0.014), 10, 48));
  ring1Geo.rotateX(Math.PI / 2);
  const ring1 = new THREE.Mesh(ring1Geo, goldTrimMat);
  ring1.position.y = -tier1H - tier2H * 0.5;
  laputaBase.add(ring1);

  const ring2Geo = track(new THREE.TorusGeometry(r * 0.56, Math.max(0.09, r * 0.015), 10, 48));
  ring2Geo.rotateX(Math.PI / 2);
  const ring2 = new THREE.Mesh(
    ring2Geo,
    track(
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.72
      })
    )
  );
  ring2.position.y = -tier1H - tier2H - r * 0.4;
  laputaBase.add(ring2);

  // 最底部的「飞行石」发光八面体晶核 + 反向旋转能量光环
  const coreY = -tier1H - tier2H - r * 0.62;
  const crystalCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(Math.max(0.9, r * 0.16), 0)), crystalMat);
  crystalCore.scale.set(0.85, 1.45, 0.85);
  crystalCore.position.y = coreY;
  laputaBase.add(crystalCore);

  const coreHaloGeo = track(new THREE.TorusGeometry(Math.max(1.4, r * 0.28), Math.max(0.07, r * 0.012), 10, 40));
  const coreHalo = new THREE.Mesh(coreHaloGeo, goldTrimMat);
  coreHalo.position.y = coreY;
  coreHalo.rotation.x = Math.PI / 2.2;
  laputaBase.add(coreHalo);

  // 垂坠在穹顶外缘的青翠古树藤蔓与苔藓枝条
  const vineMat = track(new THREE.MeshStandardMaterial({ color: 0x4f9468, roughness: 0.75 }));
  const mossMat = track(new THREE.MeshStandardMaterial({ color: 0x74b786, roughness: 0.8 }));
  const vineGroups = [];
  const vineCount = 18;
  for (let i = 0; i < vineCount; i++) {
    const a = (i / vineCount) * Math.PI * 2;
    const vLen = r * (0.34 + (i % 4) * 0.11);
    const vGrp = new THREE.Group();
    const vr = r * (0.86 + (i % 2) * 0.1);
    vGrp.position.set(Math.cos(a) * vr, -tier1H * 0.6, Math.sin(a) * vr);

    const stem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.04, vLen, 6)),
      vineMat
    );
    stem.position.y = -vLen * 0.5;
    vGrp.add(stem);

    // 藤蔓上的小绿叶球
    const leafCount = 3;
    for (let k = 0; k < leafCount; k++) {
      const leaf = new THREE.Mesh(track(new THREE.SphereGeometry(0.22 - k * 0.04, 8, 8)), mossMat);
      leaf.position.set((k % 2 === 0 ? 1 : -1) * 0.18, -vLen * (0.25 + k * 0.28), 0.1);
      vGrp.add(leaf);
    }
    laputaBase.add(vGrp);
    vineGroups.push({ grp: vGrp, phase: i * 0.65 });
  }

  // ===== 2. 翻涌的吉卜力风层叠白云海 =====
  const clouds = [];
  const cloudMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }));
  const puffGeo = track(new THREE.SphereGeometry(2.6, 14, 12));
  for (let i = 0; i < 20; i++) {
    const cGrp = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(2.4, -0.35, 0.5);
    p2.scale.setScalar(0.82);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-2.3, -0.45, -0.3);
    p3.scale.setScalar(0.76);
    cGrp.add(p1, p2, p3);

    const a = (i / 20) * Math.PI * 2 + (i % 3) * 0.12;
    const dist = innerClearRadius + 10 + (i % 4) * 9;
    const isHigh = i >= 12;
    const baseY = isHigh ? 10 + (i % 3) * 3.5 : -r * 0.55 - (i % 3) * 3.0;
    cGrp.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
    cGrp.scale.setScalar(isHigh ? 0.9 : 1.35);
    group.add(cGrp);
    clouds.push({ grp: cGrp, angle: a, dist, baseY, speed: (isHigh ? 0.016 : 0.01) + (i % 3) * 0.004 });
  }

  // ===== 3. 远处带瀑布的浮空小石岛（4 座） =====
  const islets = [];
  const isletRockGeo = track(new THREE.ConeGeometry(3.2, 4.4, 7));
  isletRockGeo.rotateX(Math.PI);
  const isletGrassGeo = track(new THREE.CylinderGeometry(3.25, 3.0, 0.65, 14));
  const grassMat = track(new THREE.MeshStandardMaterial({ color: 0x73b986, roughness: 0.78 }));
  const waterfallMat = track(
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.55;
    const dist = innerClearRadius + 17 + (i % 2) * 6;
    const baseY = 3.2 + (i % 2) * 3.6;
    const iso = new THREE.Group();
    const rock = new THREE.Mesh(isletRockGeo, stoneDarkMat);
    rock.position.y = -2.2;
    const grass = new THREE.Mesh(isletGrassGeo, grassMat);
    grass.position.y = 0.25;
    // 迷你拱门遗迹
    const arch = new THREE.Mesh(track(new THREE.TorusGeometry(1.1, 0.24, 8, 16, Math.PI)), stoneMainMat);
    arch.position.set(0, 0.55, 0);
    // 倾泻而下的空中瀑布丝带
    const wf = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, 7.5)), waterfallMat);
    wf.position.set(2.4, -3.5, 0);
    wf.rotation.y = Math.PI / 2;

    iso.add(rock, grass, arch, wf);
    iso.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
    group.add(iso);
    islets.push({ grp: iso, baseY, phase: i * 1.4 });
  }

  // ===== 4. 巡航的吉卜力风奶油粉飞艇 =====
  const airshipOrbit = new THREE.Group();
  airshipOrbit.position.y = 10.5;
  group.add(airshipOrbit);
  const ship = new THREE.Group();
  ship.position.set(innerClearRadius + 11, 0, 0);
  const hull = new THREE.Mesh(
    track(new THREE.SphereGeometry(1.3, 18, 14)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xfef3e2, roughness: 0.38, clearcoat: 0.4 }))
  );
  hull.scale.set(0.9, 0.85, 2.15);
  const stripe = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.12, 0.14, 10, 24)),
    track(new THREE.MeshStandardMaterial({ color: 0xd98fa6, roughness: 0.4 }))
  );
  const cabin = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.75, 0.55, 1.5)),
    track(new THREE.MeshStandardMaterial({ color: 0x9c7258, roughness: 0.7 }))
  );
  cabin.position.y = -1.3;
  ship.add(hull, stripe, cabin);
  airshipOrbit.add(ship);

  return {
    group,
    update(dt, elapsed) {
      crystalCore.rotation.y += dt * 0.9;
      crystalCore.position.y = coreY + Math.sin(elapsed * 2.2) * 0.22;
      coreHalo.rotation.z += dt * 0.55;
      ring2.rotation.z -= dt * 0.3;
      airshipOrbit.rotation.y += dt * 0.085;
      ship.position.y = Math.sin(elapsed * 1.4) * 0.45;

      for (const v of vineGroups) {
        v.grp.rotation.z = Math.sin(elapsed * 1.4 + v.phase) * 0.07;
      }
      for (const c of clouds) {
        c.angle += dt * c.speed;
        c.grp.position.x = Math.cos(c.angle) * c.dist;
        c.grp.position.z = Math.sin(c.angle) * c.dist;
      }
      for (const iso of islets) {
        iso.grp.position.y = iso.baseY + Math.sin(elapsed * 0.9 + iso.phase) * 0.45;
      }
    },
    dispose() {
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
    }
  };
}

/**
 * 为任意 3D 小岛/世界场景统一应用 6 套全局背景主题（🪐 银河太阳系 / 🌲 森林河流 / ✨ 元素世界 / 🏰 天空之城 / 🌸 莫兰迪玫 / 🍦 奶油画室）
 */
export function applyWorldBgTheme({
  scene,
  renderer,
  container,
  controls = null,
  bgId = "cream",
  clearRadius = 24,
  undersideRadius = 15,
  undersideTopY = -0.35,
  disposables = []
}) {
  const preset = STAGE_3D_BACKGROUNDS.find((b) => b.id === bgId) || STAGE_3D_BACKGROUNDS[0];
  if (container) {
    container.style.background = preset.cssBg;
  }
  if (scene) {
    scene.background = null;
    scene.fog = null;
  }
  if (renderer) {
    renderer.setClearColor(0x000000, 0);
  }

  let backdrop = null;
  if (preset.id === "galaxy") {
    backdrop = createGalaxyBackdrop(clearRadius);
  } else if (preset.id === "forest") {
    backdrop = createForestRiverBackdrop(clearRadius);
  } else if (preset.id === "elements") {
    backdrop = createElementsWorldBackdrop(clearRadius);
  } else if (preset.id === "skycastle") {
    backdrop = createSkyCastleBackdrop(clearRadius, undersideRadius, undersideTopY);
    // 天空之城允许镜头往下翻转仰望拼豆盘底部的拉普达浮空石穹顶与飞行石！
    if (controls) {
      controls.maxPolarAngle = Math.PI * 0.78;
    }
  }

  if (backdrop && scene) {
    scene.add(backdrop.group);
    if (Array.isArray(disposables)) disposables.push(backdrop);
  }

  return {
    preset,
    isDark: Boolean(preset.isDark),
    update(dt, elapsed) {
      if (backdrop) backdrop.update(dt, elapsed);
    }
  };
}
