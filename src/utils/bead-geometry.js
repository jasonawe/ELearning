import * as THREE from "three";

function buildRoundedSquareShape(r, cr) {
  const shape = new THREE.Shape();
  shape.moveTo(-r + cr, -r);
  shape.lineTo(r - cr, -r);
  shape.quadraticCurveTo(r, -r, r, -r + cr);
  shape.lineTo(r, r - cr);
  shape.quadraticCurveTo(r, r, r - cr, r);
  shape.lineTo(-r + cr, r);
  shape.quadraticCurveTo(-r, r, -r, r - cr);
  shape.lineTo(-r, -r + cr);
  shape.quadraticCurveTo(-r, -r, -r + cr, -r);
  return shape;
}

function buildStarShape(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = Math.PI / 2 + i * step;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildHeartShape(scale) {
  const shape = new THREE.Shape();
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = ((16 * Math.pow(Math.sin(t), 3)) / 18) * scale;
    const y =
      ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18) * scale;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * 构建 4 种经典 3D 中空拼豆几何体（圆豆 / 方豆 / 星豆 / 甜心豆）
 * - upright=true：圆柱轴向朝 +Y（用于 3D 小岛/地形体素）
 * - upright=false：中心对齐、轴向朝 +Z（用于 3D 拼豆工坊/挂件预览）
 */
export function createBeadGeometryByShape(
  beadShape = "round",
  {
    outerR = 0.45,
    innerR = 0.16,
    height = 0.48,
    bevelThickness = 0.055,
    bevelSize = 0.038,
    isIroned = false,
    upright = false
  } = {}
) {
  let shape;
  if (beadShape === "square") {
    shape = buildRoundedSquareShape(outerR * 0.98, isIroned ? outerR * 0.28 : outerR * 0.22);
  } else if (beadShape === "star") {
    shape = buildStarShape(outerR * 1.12, outerR * 0.54, 5);
  } else if (beadShape === "heart") {
    shape = buildHeartShape(outerR * 1.06);
  } else if (isIroned) {
    shape = buildRoundedSquareShape(outerR * 1.05, outerR * 0.45);
  } else {
    shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  }

  const hole = new THREE.Path();
  const holeR = beadShape === "star" || beadShape === "heart" ? Math.min(innerR, outerR * 0.26) : innerR;
  hole.absarc(0, 0, isIroned ? holeR * 0.5 : holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: beadShape === "round" ? 16 : 10
  });

  if (upright) {
    geom.rotateX(-Math.PI / 2);
    geom.translate(0, bevelThickness, 0);
  } else {
    geom.center();
  }
  return geom;
}
