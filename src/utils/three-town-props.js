// 3D 拼豆小镇可自由建造的 8 款预制建筑/家具 + 玩家 3D 熨烫作品雕塑渲染器
import * as THREE from "three";
import { createBeadGeometryByShape } from "./bead-geometry.js";
import { getVoxelGridStats, parseBeadKey } from "./bead-voxel.js";
import { getBeadInfo } from "./image-to-bead.js";

function makeMat(hex, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.34,
    metalness: opts.metalness ?? 0.04,
    clearcoat: opts.clearcoat ?? 0.45,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0
  });
}

/**
 * 构建 8 款 3D 拼豆小镇预制建筑与家具（莫兰迪马卡龙风格）
 */
export function buildTownPrefabMesh(type) {
  const grp = new THREE.Group();

  if (type === "house") {
    // 🏠 温馨莫兰迪拼豆小屋（奶油墙 + 樱花粉尖顶 + 小门窗 + 烟囱）
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 2.0), makeMat("#FFF5EB"));
    base.position.y = 0.75;
    base.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.25, 4), makeMat("#D98FA6"));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.1;
    roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.12), makeMat("#9C735B"));
    door.position.set(0, 0.42, 1.0);
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.12), makeMat("#9BC5E2", { emissive: "#FFE8A3", emissiveIntensity: 0.35 }));
    winL.position.set(-0.66, 0.88, 1.0);
    const winR = winL.clone();
    winR.position.x = 0.66;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.32), makeMat("#C89B8C"));
    chimney.position.set(0.58, 2.15, -0.35);
    grp.add(base, roof, door, winL, winR, chimney);
  } else if (type === "sakura_tree" || type === "mint_tree") {
    // 🌸 樱花拼豆树 / 🌲 薄荷松树
    const isSakura = type === "sakura_tree";
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.45, 10), makeMat("#A87F60"));
    trunk.position.y = 0.72;
    trunk.castShadow = true;
    grp.add(trunk);

    const colA = isSakura ? "#EBB6C8" : "#8CC4A4";
    const colB = isSakura ? "#F4CBD8" : "#A6D6B8";
    const crownPositions = [
      [0, 1.9, 0, 0.92],
      [-0.55, 1.65, 0.25, 0.65],
      [0.55, 1.68, -0.2, 0.65],
      [0.15, 1.7, 0.55, 0.6],
      [-0.2, 2.25, -0.2, 0.62]
    ];
    crownPositions.forEach(([x, y, z, r], i) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), makeMat(i % 2 === 0 ? colA : colB));
      puff.position.set(x, y, z);
      puff.castShadow = true;
      grp.add(puff);
    });
  } else if (type === "lamp") {
    // 💡 暖光街角路灯
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 12), makeMat("#7B768B"));
    foot.position.y = 0.11;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 10), makeMat("#8B869C"));
    pole.position.y = 1.28;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 14),
      makeMat("#FFF5CC", { emissive: "#FFD66B", emissiveIntensity: 0.75, roughness: 0.18 })
    );
    globe.position.y = 2.52;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 12), makeMat("#D98FA6"));
    cap.position.y = 2.86;
    grp.add(foot, pole, globe, cap);
  } else if (type === "bench") {
    // 🪑 公园原木长椅
    const wood = makeMat("#CFA27E");
    const legMat = makeMat("#767285");
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.62), wood);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 0.12), wood);
    back.position.set(0, 0.78, -0.26);
    back.rotation.x = -0.14;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.56), legMat);
    legL.position.set(-0.68, 0.22, 0);
    const legR = legL.clone();
    legR.position.x = 0.68;
    grp.add(seat, back, legL, legR);
  } else if (type === "flowerbed") {
    // 🌷 彩虹拼豆花坛
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, 1.2), makeMat("#EFE4D4"));
    rim.position.y = 0.18;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.32, 0.96), makeMat("#9C7B63"));
    soil.position.y = 0.24;
    grp.add(rim, soil);
    const flowerCols = ["#F28BA8", "#F7C978", "#9B8EC4", "#7DD3FC", "#FB923C"];
    for (let i = 0; i < 5; i++) {
      const fx = -0.58 + i * 0.29;
      const fz = (i % 2 === 0 ? -1 : 1) * 0.16;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 6), makeMat("#6FB388"));
      stem.position.set(fx, 0.52, fz);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), makeMat(flowerCols[i]));
      bloom.position.set(fx, 0.72, fz);
      grp.add(stem, bloom);
    }
  } else if (type === "fountain") {
    // ⛲ 迷你蓝水喷泉
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.38, 0.45, 22), makeMat("#F5EFE8"));
    basin.position.y = 0.22;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.12, 20), makeMat("#7BC6E8", { emissive: "#38BDF8", emissiveIntensity: 0.2, roughness: 0.15 }));
    water.position.y = 0.44;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.05, 14), makeMat("#EFE4D4"));
    pillar.position.y = 0.92;
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.28, 0.24, 16), makeMat("#F5EFE8"));
    topBowl.position.y = 1.48;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), makeMat("#9BE2FA", { emissive: "#38BDF8", emissiveIntensity: 0.35 }));
    orb.position.y = 1.84;
    grp.add(basin, water, pillar, topBowl, orb);
  } else if (type === "arch") {
    // 🌈 彩虹拼豆小拱门
    const cols = ["#F28BA8", "#F7B267", "#F7D978", "#88C9A1", "#8BB8E8", "#B39CD8"];
    for (let i = 0; i < cols.length; i++) {
      const a = (i / (cols.length - 1)) * Math.PI;
      const bead = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.12, 10, 18), makeMat(cols[i]));
      bead.position.set(Math.cos(a) * 1.45, 0.45 + Math.sin(a) * 1.65, 0);
      grp.add(bead);
    }
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.55, 12), makeMat("#FFF5EB"));
    postL.position.set(-1.45, 0.27, 0);
    const postR = postL.clone();
    postR.position.x = 1.45;
    grp.add(postL, postR);
  }

  return grp;
}

/**
 * 将玩家在工坊/单元里熨烫的 2D 或 3D 多层拼豆作品渲染为小镇广场雕塑！
 */
export function buildTownArtworkMesh(prop, beadShape = "round") {
  const grp = new THREE.Group();

  // 小巧的莫兰迪展台底座
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.55, 22), makeMat("#FFF7F0"));
  ped.position.y = 0.275;
  ped.castShadow = true;
  ped.receiveShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.14, 0.06, 10, 32),
    makeMat("#E9C46A", { emissive: "#E9C46A", emissiveIntensity: 0.28 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.56;
  grp.add(ped, ring);

  const grid = prop.artworkGrid || {};
  const size = Math.max(9, Number(prop.artworkSize) || 9);
  const half = (size - 1) / 2;
  const stats = getVoxelGridStats(grid);
  const isMultiLayer = stats.is3dStacked;
  const scale = Math.min(1.9 / size, 0.2);

  const beadGeo = createBeadGeometryByShape(beadShape, {
    outerR: 0.45,
    innerR: 0.16,
    height: isMultiLayer ? 0.58 : 0.38,
    bevelThickness: 0.07,
    bevelSize: 0.045,
    isIroned: true,
    upright: isMultiLayer
  });
  const beadMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.18,
    clearcoat: 0.9
  });

  const entries = Object.entries(grid).filter(([, code]) => code && code !== ".");
  const inst = new THREE.InstancedMesh(beadGeo, beadMat, Math.max(entries.length, 1));
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let count = 0;
  let maxRow = 0;

  for (const [key, code] of entries) {
    const pos = parseBeadKey(key);
    if (!pos) continue;
    const info = getBeadInfo(code);
    if (!info) continue;
    if (pos.r > maxRow) maxRow = pos.r;
    if (isMultiLayer) {
      dummy.position.set((pos.c - half) * scale, pos.y * 0.73 * scale, (pos.r - half) * scale);
    } else {
      dummy.position.set((pos.c - half) * scale, (half - pos.r) * scale, 0);
    }
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    inst.setMatrixAt(count, dummy.matrix);
    color.set(info.hex);
    inst.setColorAt(count, color);
    count++;
  }
  inst.count = count;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

  const artHolder = new THREE.Group();
  artHolder.add(inst);
  if (isMultiLayer) {
    artHolder.position.y = 0.62;
  } else {
    const bottomY = (half - maxRow) * scale;
    artHolder.position.y = Math.max(0.75, 0.68 - bottomY);
  }
  grp.add(artHolder);

  return grp;
}
