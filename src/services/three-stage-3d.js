import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

function createHollowBeadGeo(outerR = 0.36, innerR = 0.14, height = 0.32) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 16
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function makeCardTexture({ badge = "", emoji = "", title = "", sub = "", footer = "", accent = "#CE849B", bg = "#FFFDFC" }) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 460;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 14, 740, 432, 42);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.stroke();

  // 顶部装饰拼豆点阵
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 === 0 ? accent : "#E7DCE6";
    ctx.beginPath();
    ctx.arc(164 + i * 55, 48, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (badge) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(244, 68, 280, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 22px 'PingFang SC', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badge, 384, 89, 250);
  }

  if (emoji) {
    ctx.font = "76px 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(emoji, 384, 168);
  }

  ctx.fillStyle = "#34323D";
  ctx.font = "900 54px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 384, emoji ? 258 : 206, 660);

  if (sub) {
    ctx.fillStyle = "#6F647E";
    ctx.font = "700 30px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText(sub, 384, emoji ? 322 : 284, 660);
  }

  if (footer) {
    ctx.fillStyle = "#9A5B74";
    ctx.font = "700 24px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText(footer, 384, 388, 660);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapLines(ctx, text, maxWidth) {
  const str = String(text || "").trim();
  if (!str) return [];
  const hasSpace = /\s/.test(str);
  const tokens = hasSpace ? str.split(/\s+/) : Array.from(str);
  const lines = [];
  let cur = "";
  for (const tk of tokens) {
    const next = cur ? (hasSpace ? `${cur} ${tk}` : `${cur}${tk}`) : tk;
    if (ctx.measureText(next).width <= maxWidth) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = tk;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function makeWrappedDialogueSprite(speaker, lineEn, lineZh, accent = "#9B8EC4", scaleW = 6.2) {
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  const ctx = canvas.getContext("2d");

  const padX = 48;
  const maxW = canvas.width - padX * 2;
  ctx.font = "900 34px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  const enLines = wrapLines(ctx, `${speaker}: ${lineEn}`, maxW);
  ctx.font = "700 26px 'PingFang SC', system-ui, sans-serif";
  const zhLines = wrapLines(ctx, lineZh, maxW);

  const enLineH = 44;
  const zhLineH = 36;
  const totalH = Math.max(170, 56 + enLines.length * enLineH + (zhLines.length ? 16 + zhLines.length * zhLineH : 0) + 34);
  canvas.height = totalH;

  // 重新设置 canvas.height 会清空 context 状态
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.beginPath();
  ctx.roundRect(12, 12, canvas.width - 24, totalH - 24, 38);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let y = 52;
  ctx.fillStyle = "#34323D";
  ctx.font = "900 34px 'Rounded Mplus 1c', 'PingFang SC', system-ui, sans-serif";
  enLines.forEach((ln) => {
    ctx.fillText(ln, canvas.width / 2, y);
    y += enLineH;
  });

  if (zhLines.length) {
    y += 10;
    ctx.fillStyle = "#766B85";
    ctx.font = "700 26px 'PingFang SC', system-ui, sans-serif";
    zhLines.forEach((ln) => {
      ctx.fillText(ln, canvas.width / 2, y);
      y += zhLineH;
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (totalH / canvas.width), 1);
  return sprite;
}

function makeMiniSprite(text, sub = "", accent = "#CE849B", scaleW = 2.6) {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = sub ? 148 : 110;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.beginPath();
  ctx.roundRect(10, 10, 460, canvas.height - 20, 32);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#34323D";
  ctx.font = "900 34px 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 240, sub ? 54 : canvas.height / 2, 412);

  if (sub) {
    ctx.fillStyle = "#766B85";
    ctx.font = "700 24px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText(sub, 240, 102, 412);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (canvas.height / canvas.width), 1);
  return sprite;
}

function makeLetterBeadTexture(letter, bgHex = "#D995AA") {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 160, 160);
  ctx.strokeStyle = "rgba(255,255,255,0.72)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(80, 80, 68, 0, Math.PI * 2);
  ctx.stroke();

  // CylinderGeometry 顶盖 UV 在绕 X 轴旋转 +90° 后，画布左侧对应屏幕上方；逆时针旋转 90° 让字母正立朝向屏幕上方
  ctx.save();
  ctx.translate(80, 80);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 84px 'Rounded Mplus 1c', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 0, 4);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMiniCharacter(bodyHex, accentHex) {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: 0.34, clearcoat: 0.45 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: accentHex, roughness: 0.3, clearcoat: 0.5 });
  const skinMat = new THREE.MeshPhysicalMaterial({ color: "#FBE5D8", roughness: 0.42 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#342E3D" });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.85, 16), bodyMat);
  torso.position.y = 0.55;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 18), skinMat);
  head.position.y = 1.28;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), eyeMat);
  eyeL.position.set(-0.14, 1.32, 0.39);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), eyeMat);
  eyeR.position.set(0.14, 1.32, 0.39);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.06, 8, 14), accentMat);
  bow.position.set(0, 1.65, 0.05);
  grp.add(torso, head, eyeL, eyeR, bow);
  return grp;
}

/**
 * 通用 Three.js 3D 拼豆关卡舞台渲染器（支持 1~5 关全部互动 3D 模式！）
 */
export function mountStage3dScene(container, config) {
  const { mode, accent = "#CE849B", onClickItem = () => {} } = config;
  const width = Math.max(320, container.clientWidth || 760);
  const height = Math.max(260, container.clientHeight || 340);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#F6F2F8");

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
  if (mode === "spell") {
    // 字母拼豆板正面朝向屏幕，方便直视每个 3D 字母拼豆
    camera.position.set(0, 0.9, 7.4);
  } else {
    camera.position.set(0, 3.2, 8.8);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.target.set(0, mode === "spell" ? 0.9 : 0.8, 0);
  controls.minDistance = 5.2;
  controls.maxDistance = 14;
  controls.maxPolarAngle = mode === "spell" ? Math.PI * 0.62 : Math.PI * 0.48;
  controls.minPolarAngle = 0.25;
  controls.update();

  scene.add(new THREE.HemisphereLight("#FFFFFF", "#DDD4E6", 1.25));
  const dirLight = new THREE.DirectionalLight("#FFF8EE", 1.25);
  dirLight.position.set(6, 11, 8);
  scene.add(dirLight);

  // 保持清爽干净的 3D 展示空间（全部模块均去掉底部旋转圆盘与绕圈彩豆）
  const ringColors = ["#E39EB2", "#8BB0D2", "#82C2A8", "#E6B87A", "#B2A4D4"];

  const clickables = [];
  let updateDynamic = () => {};

  if (mode === "cards") {
    // ===== 1. 单词豆豆卡：真实 3D 翻转拼豆大卡片 =====
    const { front, back, flipped = false } = config;
    const frontTex = makeCardTexture({ ...front, accent });
    const backTex = makeCardTexture({ ...back, accent, bg: "#FFF9FB" });

    const sideMat = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.3, clearcoat: 0.5 });
    const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.15, 0.16), [
      sideMat,
      sideMat,
      sideMat,
      sideMat,
      new THREE.MeshBasicMaterial({ map: frontTex }),
      new THREE.MeshBasicMaterial({ map: backTex })
    ]);
    cardMesh.position.set(0, 1.05, 0);
    cardMesh.rotation.y = flipped ? Math.PI : 0;
    cardMesh.userData = { clickId: "flip" };
    scene.add(cardMesh);
    clickables.push(cardMesh);

    let targetRotY = flipped ? Math.PI : 0;
    updateDynamic = (t, dt) => {
      cardMesh.rotation.y += (targetRotY - cardMesh.rotation.y) * Math.min(1, dt * 8);
      cardMesh.position.y = 1.05 + Math.sin(t * 2.2) * 0.08;
    };
    config._setFlipped = (f) => {
      targetRotY = f ? Math.PI : 0;
    };
  } else if (mode === "phrases") {
    // ===== 2. 短语与句型：3D 拼豆展台主卡片 + 左右装饰彩豆柱 =====
    const { card } = config;
    const tex = makeCardTexture({ ...card, accent });
    const sideMat = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.3, clearcoat: 0.5 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 0.16), [
      sideMat,
      sideMat,
      sideMat,
      sideMat,
      new THREE.MeshBasicMaterial({ map: tex }),
      sideMat
    ]);
    mesh.position.set(0, 1.08, 0);
    mesh.userData = { clickId: "speak" };
    scene.add(mesh);
    clickables.push(mesh);

    updateDynamic = (t) => {
      mesh.position.y = 1.08 + Math.sin(t * 2.1) * 0.08;
      mesh.rotation.y = Math.sin(t * 0.9) * 0.08;
    };
  } else if (mode === "listen") {
    // ===== 3. 听音抓豆豆：中央金色大喇叭 + 4 颗可点击 3D 拼豆选项柱 =====
    const { options: opts = [], pickedWord = null, correctWord = null } = config;

    // 中央 3D 发光音箱球
    const spk = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 20, 20),
      new THREE.MeshPhysicalMaterial({
        color: "#E8B978",
        emissive: "#E0A458",
        emissiveIntensity: 0.25,
        roughness: 0.22,
        clearcoat: 0.8
      })
    );
    spk.position.set(0, 2.05, -1.6);
    spk.userData = { clickId: "replay" };
    scene.add(spk);
    clickables.push(spk);
    const spkLbl = makeMiniSprite("🔊 点我听英文发音", "", "#D8A267", 2.4);
    spkLbl.position.set(0, 2.95, -1.6);
    scene.add(spkLbl);

    const optBeads = [];
    const xs = [-3.1, -1.05, 1.05, 3.1];
    opts.forEach((opt, i) => {
      const col =
        pickedWord && opt.word === correctWord
          ? "#6FB397"
          : pickedWord === opt.word && opt.word !== correctWord
            ? "#D97586"
            : ringColors[i % ringColors.length];
      const grp = new THREE.Group();
      grp.position.set(xs[i] || 0, 0.2, 0.85);

      const bead = new THREE.Mesh(
        createHollowBeadGeo(0.64, 0.22, 0.56),
        new THREE.MeshPhysicalMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: pickedWord && opt.word === correctWord ? 0.35 : 0.14,
          roughness: 0.25,
          clearcoat: 0.72
        })
      );
      bead.userData = { clickId: "option", value: opt.word };
      grp.add(bead);
      clickables.push(bead);

      const lbl = makeMiniSprite(`${opt.emoji} ${opt.zh}`, "", col, 2.1);
      lbl.position.set(0, 1.18, 0);
      grp.add(lbl);

      scene.add(grp);
      optBeads.push({ grp, bead, idx: i });
    });

    updateDynamic = (t) => {
      const pulse = 1 + Math.sin(t * 4) * 0.06;
      spk.scale.setScalar(pulse);
      optBeads.forEach((o) => {
        o.bead.rotation.y = t * 1.1 + o.idx;
        o.grp.position.y = 0.2 + Math.sin(t * 2.4 + o.idx) * 0.1;
      });
    };
  } else if (mode === "spell") {
    // ===== 4. 字母拼豆板：正面朝向屏幕的 3D 立体钉板 + 静止彩色立体字母拼豆 =====
    const { slots = [], tiles = [] } = config;
    const boardW = Math.max(5.6, slots.length * 0.92 + 1.0);
    const pegboard = new THREE.Mesh(
      new THREE.BoxGeometry(boardW, 1.55, 0.22),
      new THREE.MeshPhysicalMaterial({ color: "#FAF6F0", roughness: 0.34, clearcoat: 0.45 })
    );
    pegboard.position.set(0, 1.72, -0.15);
    scene.add(pegboard);

    const slotSpacing = Math.min(0.92, 7.0 / Math.max(1, slots.length));
    const slotStartX = -((slots.length - 1) * slotSpacing) / 2;

    slots.forEach((s, idx) => {
      const sx = slotStartX + idx * slotSpacing;
      if (s && s.fixed) return;
      if (s && s.char) {
        const tex = makeLetterBeadTexture(s.char, s.color || "#D995AA");
        const bm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.38, 0.28, 20),
          [
            new THREE.MeshPhysicalMaterial({ color: s.color || "#D995AA", roughness: 0.3 }),
            new THREE.MeshBasicMaterial({ map: tex }),
            new THREE.MeshPhysicalMaterial({ color: s.color || "#D995AA", roughness: 0.3 })
          ]
        );
        bm.position.set(sx, 1.72, 0.12);
        bm.rotation.x = Math.PI / 2;
        bm.userData = { clickId: "remove", value: idx };
        scene.add(bm);
        clickables.push(bm);
      } else {
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.15, 0.18, 14),
          new THREE.MeshStandardMaterial({ color: "#D6CEE0", roughness: 0.5 })
        );
        pin.position.set(sx, 1.72, 0.04);
        pin.rotation.x = Math.PI / 2;
        scene.add(pin);
      }
    });

    // 下排正面朝向屏幕的可选 3D 字母拼豆（完全静止、整齐排开）
    const avail = tiles.filter((t) => !t.used);
    const traySpacing = Math.min(0.94, 7.4 / Math.max(1, avail.length));
    const trayStartX = -((avail.length - 1) * traySpacing) / 2;
    avail.forEach((tile, i) => {
      const tx = trayStartX + i * traySpacing;
      const tex = makeLetterBeadTexture(tile.char, tile.color || "#8BB0D2");
      const bm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.4, 0.3, 20),
        [
          new THREE.MeshPhysicalMaterial({ color: tile.color || "#8BB0D2", roughness: 0.28, clearcoat: 0.5 }),
          new THREE.MeshBasicMaterial({ map: tex }),
          new THREE.MeshPhysicalMaterial({ color: tile.color || "#8BB0D2", roughness: 0.28 })
        ]
      );
      bm.position.set(tx, 0.05, 0.35);
      bm.rotation.x = Math.PI / 2;
      bm.userData = { clickId: "pick", value: tile.id };
      scene.add(bm);
      clickables.push(bm);
    });

    // 字母拼豆保持完全静止，方便孩子清晰看清字母并精准点击拼词
    updateDynamic = () => {};
  } else if (mode === "theatre") {
    // ===== 5. 对话与阅读：3D 拼豆双人小剧场舞台 =====
    const { activeSide = 0, speaker = "", lineEn = "", lineZh = "" } = config;
    const charL = buildMiniCharacter("#D995AA", "#8BB0D2");
    charL.position.set(-2.1, -0.38, 0.4);
    charL.rotation.y = 0.45;
    charL.userData = { clickId: "speak" };
    scene.add(charL);
    clickables.push(charL);

    const charR = buildMiniCharacter("#8BB0D2", "#E6B87A");
    charR.position.set(2.1, -0.38, 0.4);
    charR.rotation.y = -0.45;
    charR.userData = { clickId: "speak" };
    scene.add(charR);
    clickables.push(charR);

    const bubble = makeWrappedDialogueSprite(speaker, lineEn, lineZh, accent, 6.2);
    bubble.position.set(0, 2.75, -0.35);
    scene.add(bubble);

    updateDynamic = (t) => {
      charL.position.y = -0.38 + (activeSide === 0 ? Math.abs(Math.sin(t * 5)) * 0.22 : Math.sin(t * 2) * 0.03);
      charR.position.y = -0.38 + (activeSide === 1 ? Math.abs(Math.sin(t * 5)) * 0.22 : Math.sin(t * 2) * 0.03);
    };
  }

  // 点击交互射线检测（区分拖拽旋转视角与点击）
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;
  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 7) {
      downPos = null;
      return;
    }
    downPos = null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickables, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj && !obj.userData?.clickId && obj.parent) obj = obj.parent;
      if (obj && obj.userData?.clickId) {
        onClickItem(obj.userData.clickId, obj.userData.value);
      }
    }
  };
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointerup", onPointerUp);

  let rafId = 0;
  let disposed = false;
  let prev = performance.now();
  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const t = now * 0.001;

    updateDynamic(t, dt);
    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(animate);

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(320, container.clientWidth || 760);
    const h = Math.max(260, container.clientHeight || 340);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener("resize", onResize);

  return {
    setFlipped(f) {
      if (config._setFlipped) config._setFlipped(f);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
    }
  };
}
