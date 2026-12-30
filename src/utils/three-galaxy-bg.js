// 3D 银河系 & 太阳系动态宇宙背景组件（螺旋星河 + 发光太阳 + 带轨道环的公转行星，含土星光环）
import * as THREE from "three";

export function createGalaxyBackdrop(innerClearRadius = 18) {
  const group = new THREE.Group();
  const disposables = [];
  const track = (d) => {
    if (d) disposables.push(d);
    return d;
  };

  // 1. 3D 螺旋银河星带（720 颗多色恒星 + 星云点）
  const starCount = 720;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color("#FFFFFF"),
    new THREE.Color("#BAE6FD"),
    new THREE.Color("#E9D5FF"),
    new THREE.Color("#FDE68A"),
    new THREE.Color("#FBCFE8")
  ];

  for (let i = 0; i < starCount; i++) {
    const isSpiral = i < 480;
    let x, y, z;
    if (isSpiral) {
      const arm = i % 3;
      const dist = innerClearRadius + 6 + Math.random() * 44;
      const angle = (arm * Math.PI * 2) / 3 + dist * 0.12 + (Math.random() - 0.5) * 0.7;
      x = Math.cos(angle) * dist;
      z = Math.sin(angle) * dist;
      y = 4 + (Math.random() - 0.5) * 14 + Math.sin(angle * 2) * 3.5;
    } else {
      // 外围深空背景星穹
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = innerClearRadius + 30 + Math.random() * 35;
      x = r * Math.sin(phi) * Math.cos(theta);
      y = Math.abs(r * Math.cos(phi)) * 0.75 + 2;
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
  const starMat = track(
    new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    })
  );
  const starField = new THREE.Points(starGeo, starMat);
  starField.rotation.z = 0.18;
  group.add(starField);

  // 2. 迷你太阳系中心（悬浮在远方后上方，既壮观又绝不遮挡前景拼豆）
  const solarCenter = new THREE.Group();
  solarCenter.position.set(-innerClearRadius * 0.45, 9.5, -innerClearRadius * 1.15);
  solarCenter.rotation.x = 0.28;
  solarCenter.rotation.z = -0.14;
  group.add(solarCenter);

  // 发光太阳 + 日冕光环
  const sunMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.15, 28, 28)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xffd166
      })
    )
  );
  const sunHalo = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.85, 24, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xff9f43,
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      })
    )
  );
  solarCenter.add(sunMesh, sunHalo);

  // 5 颗经典公转行星（水星/地球+月球/火星/土星+光环/海王星）
  const planetSpecs = [
    { name: "mercury", r: 4.2, size: 0.42, color: 0xf4a261, speed: 0.58, phase: 0.4 },
    { name: "earth", r: 6.4, size: 0.68, color: 0x38bdf8, speed: 0.36, phase: 2.1, hasMoon: true },
    { name: "mars", r: 8.5, size: 0.55, color: 0xf87171, speed: 0.26, phase: 4.0 },
    { name: "saturn", r: 11.4, size: 1.05, color: 0xfde68a, speed: 0.17, phase: 0.9, hasRing: true },
    { name: "neptune", r: 14.2, size: 0.82, color: 0x818cf8, speed: 0.11, phase: 3.3 }
  ];

  const orbitMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    })
  );

  const planetPivots = [];
  planetSpecs.forEach((spec) => {
    // 细亮轨道环
    const ringGeo = track(new THREE.RingGeometry(spec.r - 0.04, spec.r + 0.04, 64));
    ringGeo.rotateX(-Math.PI / 2);
    const orbitRing = new THREE.Mesh(ringGeo, orbitMat);
    solarCenter.add(orbitRing);

    const pivot = new THREE.Group();
    pivot.rotation.y = spec.phase;
    solarCenter.add(pivot);

    const planetGroup = new THREE.Group();
    planetGroup.position.set(spec.r, 0, 0);

    const pMesh = new THREE.Mesh(
      track(new THREE.SphereGeometry(spec.size, 22, 22)),
      track(
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: new THREE.Color(spec.color),
          emissiveIntensity: 0.28,
          roughness: 0.42
        })
      )
    );
    planetGroup.add(pMesh);

    if (spec.hasRing) {
      const satRingGeo = track(new THREE.RingGeometry(spec.size * 1.38, spec.size * 2.15, 40));
      satRingGeo.rotateX(-Math.PI / 2 + 0.32);
      const satRing = new THREE.Mesh(
        satRingGeo,
        track(
          new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide
          })
        )
      );
      planetGroup.add(satRing);
    }

    let moonPivot = null;
    if (spec.hasMoon) {
      moonPivot = new THREE.Group();
      const moonMesh = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.18, 12, 12)),
        track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x94a3b8, emissiveIntensity: 0.3 }))
      );
      moonMesh.position.set(1.25, 0.15, 0);
      moonPivot.add(moonMesh);
      planetGroup.add(moonPivot);
    }

    pivot.add(planetGroup);
    planetPivots.push({ pivot, planetGroup, moonPivot, speed: spec.speed });
  });

  // 3. 右前方远处再点缀一颗带光环的梦幻粉紫星云球，让 360° 旋转都有惊喜
  const nebulaPlanet = new THREE.Group();
  nebulaPlanet.position.set(innerClearRadius * 1.05, 6.2, -innerClearRadius * 0.55);
  const npSphere = new THREE.Mesh(
    track(new THREE.SphereGeometry(1.15, 24, 24)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.35,
        roughness: 0.38
      })
    )
  );
  const npRingGeo = track(new THREE.RingGeometry(1.55, 2.25, 40));
  npRingGeo.rotateX(-Math.PI / 2 + 0.45);
  const npRing = new THREE.Mesh(
    npRingGeo,
    track(
      new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide
      })
    )
  );
  nebulaPlanet.add(npSphere, npRing);
  group.add(nebulaPlanet);

  return {
    group,
    update(dt, elapsed) {
      starField.rotation.y += dt * 0.018;
      sunHalo.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.045);
      nebulaPlanet.rotation.y += dt * 0.22;
      for (const item of planetPivots) {
        item.pivot.rotation.y += dt * item.speed;
        item.planetGroup.rotation.y += dt * 0.5;
        if (item.moonPivot) item.moonPivot.rotation.y += dt * 1.6;
      }
    },
    dispose() {
      disposables.forEach((d) => {
        if (typeof d.dispose === "function") d.dispose();
      });
    }
  };
}
