// 3D 拼豆世界公共基础组件（统一标签牌、拼豆小人模型、GPU 资源彻底释放）
import * as THREE from "three";

/**
 * 生成双行莫兰迪圆角悬浮标签牌（用于 3D 首页、单元岛、我的世界 3D）
 */
export function createWorldLabelSprite(line1, line2 = "", accent = "#CE849B", scaleW = 3.1) {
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
  ctx.font = "900 34px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line1, canvas.width / 2, line2 ? 60 : canvas.height / 2, w - 44);

  if (line2) {
    ctx.fillStyle = "#767282";
    ctx.font = "700 25px 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif";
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

/**
 * 拼装经典 3D 拼豆小人（支持主角 / NPC / 兔耳造型）
 */
export function buildBeadAvatar(bodyHex, accentHex, isBunny = false) {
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

  const armGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.44, 10);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.44, 0.62, 0);
  leftArm.rotation.z = 0.32;
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.44, 0.62, 0);
  rightArm.rotation.z = -0.32;
  group.add(leftArm, rightArm);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.5, 18), skinMat);
  head.position.y = 1.18;
  head.castShadow = true;
  group.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.052, 10, 10);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.13, 1.2, 0.36);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.13, 1.2, 0.36);
  group.add(leftEye, rightEye);

  const blushMat = new THREE.MeshBasicMaterial({ color: "#E6A2B5" });
  const blushGeo = new THREE.CircleGeometry(0.065, 10);
  const lb = new THREE.Mesh(blushGeo, blushMat);
  lb.position.set(-0.22, 1.12, 0.375);
  const rb = new THREE.Mesh(blushGeo, blushMat);
  rb.position.set(0.22, 1.12, 0.375);
  group.add(lb, rb);

  if (isBunny) {
    const earGeo = new THREE.CapsuleGeometry(0.09, 0.34, 6, 10);
    const e1 = new THREE.Mesh(earGeo, skinMat);
    e1.position.set(-0.17, 1.66, 0);
    e1.rotation.z = 0.14;
    const e2 = new THREE.Mesh(earGeo, skinMat);
    e2.position.set(0.17, 1.66, 0);
    e2.rotation.z = -0.14;
    group.add(e1, e2);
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
 * 彻底释放 Three.js 场景中的所有几何体、材质、贴图与额外可释放资源，杜绝切换场景显存泄漏
 */
export function disposeSceneResources(scene, extraDisposables = []) {
  if (Array.isArray(extraDisposables)) {
    for (const item of extraDisposables) {
      if (item && typeof item.dispose === "function") {
        item.dispose();
      }
    }
    extraDisposables.length = 0;
  }

  if (!scene) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  const disposedTexs = new Set();

  scene.traverse((obj) => {
    if (obj.geometry && !disposedGeos.has(obj.geometry)) {
      disposedGeos.add(obj.geometry);
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat || disposedMats.has(mat)) continue;
        disposedMats.add(mat);
        if (mat.map && !disposedTexs.has(mat.map)) {
          disposedTexs.add(mat.map);
          mat.map.dispose();
        }
        mat.dispose();
      }
    }
  });
}
