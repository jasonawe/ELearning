// 3D 银河系 & 完整八大行星太阳系动态宇宙背景（太阳日冕 + 八大行星纹理与光环 + 3D 小行星带 + 彩色星云 + 流星彗星 + 星座连线 + 迷你飞船）
import * as THREE from "three";

/**
 * 程序化绘制行星表面条纹/陆地贴图（零外部资源依赖，清晰美观）
 */
function makePlanetTexture(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  if (type === "jupiter") {
    const bands = ["#E8C39E", "#C97E56", "#F3DEC4", "#B86646", "#EAD0B3", "#D68E64", "#F2DEC6", "#B37453"];
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, (i / bands.length) * 128, 256, 128 / bands.length + 1);
    });
    // 大红斑
    ctx.fillStyle = "#D95D48";
    ctx.beginPath();
    ctx.ellipse(164, 78, 22, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "earth") {
    ctx.fillStyle = "#2989D8";
    ctx.fillRect(0, 0, 256, 128);
    // 绿色陆地
    ctx.fillStyle = "#52B788";
    const blobs = [
      [52, 54, 28, 18],
      [118, 44, 34, 20],
      [188, 66, 30, 22],
      [215, 36, 20, 12],
      [78, 86, 22, 14]
    ];
    blobs.forEach(([x, y, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
    // 极地白冰与薄云
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 116, 256, 12);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.beginPath();
    ctx.ellipse(90, 62, 40, 7, 0.1, 0, Math.PI * 2);
    ctx.ellipse(190, 46, 32, 6, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "saturn") {
    const bands = ["#F7E3A8", "#DFC27D", "#FBEAC0", "#CFAF68", "#F4DD9E", "#D6B773"];
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, (i / bands.length) * 128, 256, 128 / bands.length + 1);
    });
  } else if (type === "mars") {
    ctx.fillStyle = "#E06D53";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#B84A39";
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 41) % 256, (i * 29) % 100 + 14, 14, 8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,245,240,0.75)";
    ctx.fillRect(0, 0, 256, 8);
  } else {
    // 海王星/天王星冰巨星条纹
    const isUranus = type === "uranus";
    ctx.fillStyle = isUranus ? "#7DD3FC" : "#4F6DF5";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = isUranus ? "rgba(224,242,254,0.45)" : "rgba(147,197,253,0.38)";
    ctx.fillRect(0, 28, 256, 16);
    ctx.fillRect(0, 74, 256, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 柔和星云光晕贴图（Canvas 径向渐变）
 */
function makeNebulaSprite(colorHex, size = 18, opacity = 0.24) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, colorHex);
  grad.addColorStop(0.45, colorHex + "66");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size * 0.72, 1);
  return { sprite, tex, mat };
}

export function createGalaxyBackdrop(innerClearRadius = 18) {
  const group = new THREE.Group();
  const disposables = [];
  const track = (d) => {
    if (d) disposables.push(d);
    return d;
  };

  // 1. 绚丽 4 旋臂螺旋银河星带 + 深空繁星（1,400 颗彩色恒星）
  const starCount = 1400;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color("#FFFFFF"),
    new THREE.Color("#BAE6FD"),
    new THREE.Color("#E9D5FF"),
    new THREE.Color("#FDE68A"),
    new THREE.Color("#FBCFE8"),
    new THREE.Color("#99F6E4")
  ];

  for (let i = 0; i < starCount; i++) {
    let x, y, z;
    if (i < 920) {
      // 4 旋臂倾斜银河光带
      const arm = i % 4;
      const dist = innerClearRadius + 8 + Math.random() * 58;
      const angle = (arm * Math.PI * 2) / 4 + dist * 0.11 + (Math.random() - 0.5) * 0.58;
      x = Math.cos(angle) * dist;
      z = Math.sin(angle) * dist;
      y = 5 + (Math.random() - 0.5) * 16 + Math.sin(angle * 2) * 5.2;
    } else {
      // 外围 360° 深空星穹
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = innerClearRadius + 36 + Math.random() * 42;
      x = r * Math.sin(phi) * Math.cos(theta);
      y = Math.abs(r * Math.cos(phi)) * 0.8 + 1.5;
      z = r * Math.sin(phi) * Math.sin(theta);
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const starField = new THREE.Points(
    starGeo,
    track(
      new THREE.PointsMaterial({
        size: 0.44,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      })
    )
  );
  starField.rotation.z = 0.22;
  group.add(starField);

  // 2. 梦幻彩色星云云团（紫罗兰 / 极光青 / 玫瑰金星云漂浮在 360° 远空）
  const nebulaConfigs = [
    { color: "#A855F7", angle: -2.2, dist: innerClearRadius + 34, y: 15, size: 32, op: 0.22 },
    { color: "#38BDF8", angle: -0.7, dist: innerClearRadius + 38, y: 13, size: 30, op: 0.2 },
    { color: "#F472B6", angle: 0.8, dist: innerClearRadius + 36, y: 16, size: 28, op: 0.18 },
    { color: "#FBBF24", angle: 2.3, dist: innerClearRadius + 35, y: 12, size: 26, op: 0.16 },
    { color: "#6366F1", angle: -1.45, dist: innerClearRadius + 42, y: 20, size: 36, op: 0.22 }
  ];
  nebulaConfigs.forEach((cfg) => {
    const neb = makeNebulaSprite(cfg.color, cfg.size, cfg.op);
    disposables.push(neb.tex, neb.mat);
    neb.sprite.position.set(Math.cos(cfg.angle) * cfg.dist, cfg.y, Math.sin(cfg.angle) * cfg.dist);
    group.add(neb.sprite);
  });

  // 3. 完整八大行星太阳系（悬浮在远方后上方，360° 旋转均可仰望）
  const solarCenter = new THREE.Group();
  solarCenter.position.set(-innerClearRadius * 0.35, 11.5, -innerClearRadius * 1.25);
  solarCenter.rotation.x = 0.26;
  solarCenter.rotation.z = -0.14;
  group.add(solarCenter);

  // 发光太阳 + 双层日冕 + 太阳耀斑光环
  const sunMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.35, 28, 28)),
    track(new THREE.MeshBasicMaterial({ color: 0xffe082 }))
  );
  const sunCoronaInner = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.95, 24, 24)),
    track(new THREE.MeshBasicMaterial({ color: 0xffa726, transparent: true, opacity: 0.28, depthWrite: false }))
  );
  const sunCoronaOuter = makeNebulaSprite("#FBBF24", 11.5, 0.52);
  disposables.push(sunCoronaOuter.tex, sunCoronaOuter.mat);
  const sunRingGeo = track(new THREE.TorusGeometry(3.25, 0.05, 8, 48));
  sunRingGeo.rotateX(Math.PI / 2.2);
  const sunFlareRing = new THREE.Mesh(
    sunRingGeo,
    track(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.45 }))
  );
  solarCenter.add(sunMesh, sunCoronaInner, sunCoronaOuter.sprite, sunFlareRing);

  // 八大行星参数（水、金、地+月、火、[小行星带]、木、土+双环、天+竖环、海）
  const planetSpecs = [
    { name: "mercury", r: 4.1, size: 0.36, color: 0xd4a373, speed: 0.62, phase: 0.4 },
    { name: "venus", r: 5.5, size: 0.52, color: 0xf6c28b, speed: 0.46, phase: 2.8 },
    { name: "earth", r: 7.2, size: 0.66, tex: "earth", speed: 0.35, phase: 1.8, hasMoon: true },
    { name: "mars", r: 8.9, size: 0.52, tex: "mars", speed: 0.28, phase: 4.4 },
    { name: "jupiter", r: 12.2, size: 1.28, tex: "jupiter", speed: 0.18, phase: 0.2 },
    { name: "saturn", r: 15.6, size: 1.06, tex: "saturn", speed: 0.13, phase: 2.4, hasSaturnRing: true },
    { name: "uranus", r: 18.6, size: 0.82, tex: "uranus", speed: 0.095, phase: 4.9, hasUranusRing: true },
    { name: "neptune", r: 21.2, size: 0.8, tex: "neptune", speed: 0.072, phase: 1.1 }
  ];

  const orbitMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide
    })
  );

  const planetPivots = [];
  planetSpecs.forEach((spec) => {
    const ringGeo = track(new THREE.RingGeometry(spec.r - 0.04, spec.r + 0.04, 72));
    ringGeo.rotateX(-Math.PI / 2);
    solarCenter.add(new THREE.Mesh(ringGeo, orbitMat));

    const pivot = new THREE.Group();
    pivot.rotation.y = spec.phase;
    solarCenter.add(pivot);

    const planetGroup = new THREE.Group();
    planetGroup.position.set(spec.r, 0, 0);

    const tex = spec.tex ? track(makePlanetTexture(spec.tex)) : null;
    const pMat = track(
      new THREE.MeshStandardMaterial({
        map: tex || undefined,
        color: tex ? 0xffffff : spec.color,
        emissive: new THREE.Color(tex ? 0x22263e : spec.color),
        emissiveIntensity: tex ? 0.35 : 0.25,
        roughness: 0.48
      })
    );
    planetGroup.add(new THREE.Mesh(track(new THREE.SphereGeometry(spec.size, 24, 24)), pMat));

    if (spec.hasSaturnRing) {
      // 土星双层渐变光环
      const r1 = track(new THREE.RingGeometry(spec.size * 1.32, spec.size * 1.78, 48));
      r1.rotateX(-Math.PI / 2 + 0.32);
      const r2 = track(new THREE.RingGeometry(spec.size * 1.86, spec.size * 2.28, 48));
      r2.rotateX(-Math.PI / 2 + 0.32);
      planetGroup.add(
        new THREE.Mesh(
          r1,
          track(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72, side: THREE.DoubleSide }))
        ),
        new THREE.Mesh(
          r2,
          track(new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.46, side: THREE.DoubleSide }))
        )
      );
    }

    if (spec.hasUranusRing) {
      // 天王星竖向冰蓝光环
      const ur = track(new THREE.RingGeometry(spec.size * 1.35, spec.size * 1.65, 36));
      ur.rotateY(0.4);
      planetGroup.add(
        new THREE.Mesh(
          ur,
          track(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, side: THREE.DoubleSide }))
        )
      );
    }

    let moonPivot = null;
    if (spec.hasMoon) {
      moonPivot = new THREE.Group();
      const mOrbit = track(new THREE.RingGeometry(1.18, 1.22, 32));
      mOrbit.rotateX(-Math.PI / 2);
      planetGroup.add(
        new THREE.Mesh(
          mOrbit,
          track(new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.25, side: THREE.DoubleSide }))
        )
      );
      const moon = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.18, 12, 12)),
        track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0x94a3b8, emissiveIntensity: 0.32 }))
      );
      moon.position.set(1.2, 0.12, 0);
      moonPivot.add(moon);
      planetGroup.add(moonPivot);
    }

    pivot.add(planetGroup);
    planetPivots.push({ pivot, planetGroup, moonPivot, speed: spec.speed });
  });

  // 4. 火星与木星之间的 3D 小行星带（180 颗立体多面体陨石）
  const astCount = 180;
  const astGeo = track(new THREE.DodecahedronGeometry(0.14, 0));
  const astMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, emissive: 0x475569, emissiveIntensity: 0.25, roughness: 0.8 })
  );
  const astInst = new THREE.InstancedMesh(astGeo, astMat, astCount);
  const astDummy = new THREE.Object3D();
  for (let i = 0; i < astCount; i++) {
    const a = (i / astCount) * Math.PI * 2 + Math.random() * 0.2;
    const r = 10.1 + Math.random() * 1.15;
    astDummy.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.6, Math.sin(a) * r);
    astDummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    astDummy.scale.setScalar(0.65 + Math.random() * 1.1);
    astDummy.updateMatrix();
    astInst.setMatrixAt(i, astDummy.matrix);
  }
  astInst.instanceMatrix.needsUpdate = true;
  solarCenter.add(astInst);

  // 5. 璀璨星座连线（北斗七星 + 仙后座 W 造型高悬天际）
  const constellationMat = track(
    new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.52 })
  );
  const addConstellation = (pts, offsetX, offsetY, offsetZ, rotY = 0) => {
    const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const lineGeo = track(new THREE.BufferGeometry().setFromPoints(vecs));
    const cGroup = new THREE.Group();
    cGroup.add(new THREE.Line(lineGeo, constellationMat));
    const starDotGeo = track(new THREE.SphereGeometry(0.18, 10, 10));
    const starDotMat = track(new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
    vecs.forEach((v) => {
      const m = new THREE.Mesh(starDotGeo, starDotMat);
      m.position.copy(v);
      cGroup.add(m);
    });
    cGroup.position.set(offsetX, offsetY, offsetZ);
    cGroup.rotation.y = rotY;
    group.add(cGroup);
  };
  // 北斗七星
  addConstellation(
    [
      [-6, 3, 0],
      [-3.8, 2.5, 0],
      [-1.8, 1.5, 0],
      [0.2, 0.2, 0],
      [0.8, -2.0, 0],
      [3.4, -2.2, 0],
      [3.8, 0.4, 0]
    ],
    innerClearRadius * 0.95,
    14.5,
    -innerClearRadius * 0.9,
    -0.55
  );
  // 仙后座 W
  addConstellation(
    [
      [-5, 1.5, 0],
      [-2.5, -1.2, 0],
      [0, 0.8, 0],
      [2.6, -1.4, 0],
      [5.2, 1.2, 0]
    ],
    -innerClearRadius * 1.1,
    15.5,
    innerClearRadius * 0.65,
    0.9
  );

  // 6. 3 颗周期划过深空的发光拖尾流星 / 彗星
  const meteors = [];
  const meteorHeadGeo = track(new THREE.SphereGeometry(0.22, 10, 10));
  const meteorTailGeo = track(new THREE.ConeGeometry(0.16, 4.2, 8));
  meteorTailGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const mGroup = new THREE.Group();
    const head = new THREE.Mesh(meteorHeadGeo, track(new THREE.MeshBasicMaterial({ color: 0xffffff })));
    const tail = new THREE.Mesh(
      meteorTailGeo,
      track(
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0xfbcfe8 : 0x7dd3fc,
          transparent: true,
          opacity: 0.65,
          depthWrite: false
        })
      )
    );
    tail.position.x = -2.1;
    mGroup.add(head, tail);
    group.add(mGroup);
    meteors.push({
      group: mGroup,
      phase: i * 3.1,
      period: 8.5 + i * 2.4,
      y: 13 + i * 3.5,
      z: -(innerClearRadius + 16 + i * 7),
      span: innerClearRadius * 2.8 + 26
    });
  }

  // 7. 彩蛋：一颗萌系 3D 迷你空间探测卫星绕空缓缓巡航
  const satOrbit = new THREE.Group();
  satOrbit.position.y = 7.5;
  group.add(satOrbit);
  const satGroup = new THREE.Group();
  satGroup.position.set(innerClearRadius + 9, 0, 0);
  const satBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.3 }))
  );
  satBody.rotation.z = Math.PI / 2;
  const wingGeo = track(new THREE.BoxGeometry(0.08, 0.65, 2.2));
  const wingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, metalness: 0.4 })
  );
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.z = -1.35;
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.z = 1.35;
  const dish = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.38, 0.35, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.7, roughness: 0.25 }))
  );
  dish.position.set(0.7, 0, 0);
  dish.rotation.z = -Math.PI / 2;
  satGroup.add(satBody, leftWing, rightWing, dish);
  satOrbit.add(satGroup);

  return {
    group,
    update(dt, elapsed) {
      starField.rotation.y += dt * 0.015;
      sunCoronaInner.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.05);
      sunFlareRing.rotation.z += dt * 0.35;
      astInst.rotation.y += dt * 0.09;
      satOrbit.rotation.y += dt * 0.14;
      satGroup.rotation.x = Math.sin(elapsed * 1.2) * 0.25;

      for (const item of planetPivots) {
        item.pivot.rotation.y += dt * item.speed;
        item.planetGroup.rotation.y += dt * 0.48;
        if (item.moonPivot) item.moonPivot.rotation.y += dt * 1.6;
      }

      for (const m of meteors) {
        const localT = (elapsed + m.phase) % m.period;
        const activeDur = 1.6;
        if (localT < activeDur) {
          const p = localT / activeDur;
          m.group.visible = true;
          m.group.position.set(-m.span * 0.5 + p * m.span, m.y - p * 5.2, m.z);
          m.group.rotation.z = -0.22;
        } else {
          m.group.visible = false;
        }
      }
    },
    dispose() {
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
    }
  };
}
