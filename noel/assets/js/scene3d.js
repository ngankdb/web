(() => {
  const _ns = (window.__x9 = window.__x9 || {});

  const reducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer = null;
  let scene = null;
  let camera = null;
  let rafId = 0;
  let running = false;
  let lastTime = 0;
  let elapsed = 0;

  let giftRoot = null;
  let giftMotion = null;
  let lidPivot = null;
  let cardMesh = null;
  let interiorLight = null;
  let glowPlane = null;
  let snowSystem = null;
  let snowVelocities = null;
  let starField = null;
  let burstPoints = null;
  let burstData = [];
  let cabinWindowLight = null;

  let activeTimelines = [];
  let tapState = 0;
  let isHovering = false;

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const DEFAULT_CAM = { x: 0, y: 1.72, z: 6.95, lookX: 0, lookY: 0.72, lookZ: 0 };
  const camRig = { ...DEFAULT_CAM };

  const raycaster = typeof THREE !== 'undefined' ? new THREE.Raycaster() : null;
  const ndc = typeof THREE !== 'undefined' ? new THREE.Vector2() : null;
  let giftHitMeshes = [];

  function createVelvetTextures() {
    const size = 256;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 112 + Math.floor(Math.random() * 32);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, y, 1.5, 1.5);
    }

    bctx.strokeStyle = 'rgba(255,255,255,0.035)';
    bctx.lineWidth = 1;
    for (let y = 0; y < size; y += 6) {
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(size, y);
      bctx.stroke();
    }

    const tex = new THREE.CanvasTexture(bumpCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function createSatinTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, '#b58636');
    grad.addColorStop(0.28, '#eccd82');
    grad.addColorStop(0.5, '#cc9c46');
    grad.addColorStop(0.75, '#f0d48d');
    grad.addColorStop(1, '#a97b2f');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);

    g.fillStyle = 'rgba(255,255,255,0.07)';
    for (let x = 0; x < size; x += 3) {
      g.fillRect(x, 0, 1, size);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createSoftGlowSprite(innerColor, outerColor) {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const mid = size / 2;
    const grad = g.createRadialGradient(mid, mid, 0, mid, mid, mid);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.35, outerColor);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  function createGreetingCardTexture() {
    const w = 640;
    const h = 420;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#fcf7ec');
    bg.addColorStop(1, '#efe2ca');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    for (let i = 0; i < 1800; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(130,98,60,0.035)' : 'rgba(255,255,255,0.08)';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    g.strokeStyle = '#b98f46';
    g.lineWidth = 2.5;
    g.strokeRect(22, 22, w - 44, h - 44);
    g.strokeStyle = 'rgba(185, 143, 70, 0.45)';
    g.lineWidth = 1;
    g.strokeRect(30, 30, w - 60, h - 60);

    g.save();
    g.translate(w / 2, 74);
    g.strokeStyle = '#b3863a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(3.5, -3.5);
    g.lineTo(14, 0);
    g.lineTo(3.5, 3.5);
    g.lineTo(0, 14);
    g.lineTo(-3.5, 3.5);
    g.lineTo(-14, 0);
    g.lineTo(-3.5, -3.5);
    g.closePath();
    g.stroke();
    g.restore();

    g.fillStyle = '#7c1222';
    g.textAlign = 'center';
    g.font = '600 40px "Cormorant Garamond", Georgia, serif';
    g.fillText('Chúc bạn Giáng Sinh', w / 2, 168);
    g.fillText('thật an lành', w / 2, 218);

    g.strokeStyle = 'rgba(124, 18, 34, 0.25)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(w / 2 - 70, 256);
    g.lineTo(w / 2 + 70, 256);
    g.stroke();

    g.fillStyle = 'rgba(110, 22, 34, 0.72)';
    g.font = '500 17px "Be Vietnam Pro", system-ui, sans-serif';
    g.fillText('Nhìn thật kỹ dòng bí mật nhỏ ở dưới này nhé...', w / 2, 304);

    g.fillStyle = 'rgba(110, 22, 34, 0.46)';
    g.font = 'italic 500 13px "Cormorant Garamond", Georgia, serif';
    g.fillText('đừng chớp mắt · hãy ghé lại gần thêm chút nữa', w / 2, 336);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createRoundedRectShape(width, height, radius) {
    const s = new THREE.Shape();
    const x = -width / 2;
    const y = -height / 2;
    s.moveTo(x + radius, y);
    s.lineTo(x + width - radius, y);
    s.quadraticCurveTo(x + width, y, x + width, y + radius);
    s.lineTo(x + width, y + height - radius);
    s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    s.lineTo(x + radius, y + height);
    s.quadraticCurveTo(x, y + height, x, y + height - radius);
    s.lineTo(x, y + radius);
    s.quadraticCurveTo(x, y, x + radius, y);
    return s;
  }

  function createBeveledBoxMesh(width, height, depth, radius, bevel, material) {
    const shape = createRoundedRectShape(width - bevel * 2, depth - bevel * 2, radius);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: height - bevel * 2,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 8
    });
    geom.rotateX(-Math.PI / 2);
    geom.center();
    const mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildGiftBox() {
    giftRoot = new THREE.Group();
    giftMotion = new THREE.Group();
    giftRoot.add(giftMotion);
    scene.add(giftRoot);

    const velvetBump = createVelvetTextures();
    const satinMap = createSatinTexture();

    const velvetMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c0714,
      roughness: 0.78,
      metalness: 0.04,
      clearcoat: 0.14,
      clearcoatRoughness: 0.58,
      bumpMap: velvetBump,
      bumpScale: 0.016
    });

    const lidVelvetMat = new THREE.MeshPhysicalMaterial({
      color: 0x6f0a19,
      roughness: 0.72,
      metalness: 0.05,
      clearcoat: 0.18,
      clearcoatRoughness: 0.5,
      bumpMap: velvetBump,
      bumpScale: 0.014
    });

    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x1e0509,
      roughness: 0.9,
      metalness: 0.08
    });

    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9a84e,
      map: satinMap,
      metalness: 0.8,
      roughness: 0.24,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2
    });

    const bodyW = 1.68;
    const bodyH = 1.28;
    const bodyD = 1.68;
    const bodyMesh = createBeveledBoxMesh(bodyW, bodyH, bodyD, 0.1, 0.048, velvetMat);
    bodyMesh.position.y = bodyH / 2;
    giftMotion.add(bodyMesh);
    giftHitMeshes.push(bodyMesh);

    const cavity = new THREE.Mesh(
      new THREE.PlaneGeometry(bodyW - 0.18, bodyD - 0.18),
      innerMat
    );
    cavity.rotation.x = -Math.PI / 2;
    cavity.position.y = bodyH + 0.002;
    giftMotion.add(cavity);

    const glowTex = createSoftGlowSprite('rgba(255,232,168,1)', 'rgba(244,166,64,0.45)');
    glowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 1.48),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glowPlane.rotation.x = -Math.PI / 2;
    glowPlane.position.y = bodyH + 0.02;
    giftMotion.add(glowPlane);

    const ribW = 0.26;
    const ribX = createBeveledBoxMesh(bodyW + 0.04, bodyH + 0.01, ribW, 0.02, 0.012, ribbonMat);
    ribX.position.y = bodyH / 2;
    giftMotion.add(ribX);

    const ribZ = createBeveledBoxMesh(ribW, bodyH + 0.01, bodyD + 0.04, 0.02, 0.012, ribbonMat);
    ribZ.position.y = bodyH / 2;
    giftMotion.add(ribZ);

    interiorLight = new THREE.PointLight(0xffb854, 0.0, 5.5, 2);
    interiorLight.position.set(0, bodyH + 0.14, 0);
    giftMotion.add(interiorLight);

    const cardTex = createGreetingCardTexture();
    const cardGeom = new THREE.BoxGeometry(1.18, 0.78, 0.025);
    const cardBackMat = new THREE.MeshStandardMaterial({ color: 0xeadbc0, roughness: 0.7 });
    const cardFrontMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      roughness: 0.55,
      metalness: 0.04
    });
    cardMesh = new THREE.Mesh(cardGeom, [
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardFrontMat,
      cardBackMat
    ]);
    cardMesh.position.set(0, 0.76, 0);
    cardMesh.scale.set(0.68, 0.68, 0.68);
    cardMesh.visible = false;
    giftMotion.add(cardMesh);

    const lidW = 1.8;
    const lidH = 0.32;
    const lidD = 1.8;
    lidPivot = new THREE.Group();
    lidPivot.position.set(0, bodyH - 0.04, -lidD / 2);
    giftMotion.add(lidPivot);

    const lidHolder = new THREE.Group();
    lidHolder.position.set(0, lidH / 2, lidD / 2);
    lidPivot.add(lidHolder);

    const lidMesh = createBeveledBoxMesh(lidW, lidH, lidD, 0.1, 0.042, lidVelvetMat);
    lidHolder.add(lidMesh);
    giftHitMeshes.push(lidMesh);

    const lidRibX = createBeveledBoxMesh(lidW + 0.035, lidH + 0.015, ribW + 0.02, 0.02, 0.012, ribbonMat);
    lidHolder.add(lidRibX);

    const lidRibZ = createBeveledBoxMesh(ribW + 0.02, lidH + 0.015, lidD + 0.035, 0.02, 0.012, ribbonMat);
    lidHolder.add(lidRibZ);

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, lidH / 2 + 0.015, 0);
    lidHolder.add(bowGroup);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), ribbonMat);
    knot.scale.set(1.15, 0.82, 0.95);
    knot.position.y = 0.06;
    knot.castShadow = true;
    bowGroup.add(knot);

    function createBowLoop(side) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.045, 0),
        new THREE.Vector3(side * 0.24, 0.31, -0.04),
        new THREE.Vector3(side * 0.52, 0.25, 0.02),
        new THREE.Vector3(side * 0.4, 0.06, 0.05),
        new THREE.Vector3(0, 0.045, 0)
      ]);
      const tubeGeom = new THREE.TubeGeometry(curve, 28, 0.068, 12, false);
      tubeGeom.scale(1, 1, 0.36);
      const loopMesh = new THREE.Mesh(tubeGeom, ribbonMat);
      loopMesh.castShadow = true;
      return loopMesh;
    }

    const leftLoop = createBowLoop(-1);
    leftLoop.rotation.y = 0.2;
    bowGroup.add(leftLoop);

    const rightLoop = createBowLoop(1);
    rightLoop.rotation.y = -0.2;
    bowGroup.add(rightLoop);

    const backLeftLoop = createBowLoop(-1);
    backLeftLoop.scale.set(0.76, 0.78, 0.78);
    backLeftLoop.rotation.y = -0.44;
    bowGroup.add(backLeftLoop);

    const backRightLoop = createBowLoop(1);
    backRightLoop.scale.set(0.76, 0.78, 0.78);
    backRightLoop.rotation.y = 0.44;
    bowGroup.add(backRightLoop);

    function createTail(side) {
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.04, 0.05, 0.04),
        new THREE.Vector3(side * 0.22, 0.035, 0.24),
        new THREE.Vector3(side * 0.38, 0.01, 0.48)
      ]);
      const g = new THREE.TubeGeometry(tailCurve, 16, 0.048, 8, false);
      g.scale(1, 0.24, 1);
      const m = new THREE.Mesh(g, ribbonMat);
      m.castShadow = true;
      return m;
    }

    bowGroup.add(createTail(-1));
    bowGroup.add(createTail(1));

    giftRoot.position.set(0, -0.78, 0);
    giftRoot.rotation.y = -0.26;
  }

  function buildEnvironment() {
    const groundGeom = new THREE.CircleGeometry(26, 64);
    groundGeom.rotateX(-Math.PI / 2);
    const pos = groundGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const mound = Math.exp(-dist * dist * 0.075) * 0.24;
      const undulation = Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.22 * Math.min(1, dist / 6);
      pos.setY(i, mound + undulation - 1.02);
    }
    groundGeom.computeVertexNormals();

    const snowMat = new THREE.MeshStandardMaterial({
      color: 0x7c97b8,
      roughness: 0.9,
      metalness: 0.04
    });
    const ground = new THREE.Mesh(groundGeom, snowMat);
    ground.receiveShadow = true;
    scene.add(ground);

    const pineMat = new THREE.MeshStandardMaterial({
      color: 0x0a1c1b,
      roughness: 0.94,
      metalness: 0.02
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0x8ea8c6,
      roughness: 0.88
    });
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x1b100d,
      roughness: 0.95
    });

    function createPine(x, z, scale) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.8, 7), trunkMat);
      trunk.position.y = 0.4;
      g.add(trunk);

      const tiers = [
        { r: 1.05, h: 1.55, y: 1.35 },
        { r: 0.82, h: 1.35, y: 2.18 },
        { r: 0.56, h: 1.1, y: 2.9 }
      ];
      tiers.forEach((t) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), pineMat);
        cone.position.y = t.y;
        g.add(cone);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.68, t.h * 0.42, 8), snowCapMat);
        cap.position.y = t.y + t.h * 0.3;
        g.add(cap);
      });

      g.position.set(x, -1.04, z);
      g.scale.setScalar(scale);
      g.rotation.y = Math.random() * Math.PI * 2;
      scene.add(g);
    }

    const treeCoords = [
      [-4.9, -5.2, 1.12],
      [-7.2, -6.8, 1.4],
      [-3.1, -7.8, 1.05],
      [5.2, -5.8, 1.18],
      [7.4, -7.6, 1.45],
      [2.5, -9.2, 1.25],
      [-8.8, -4.4, 1.2],
      [8.6, -4.6, 1.1]
    ];
    treeCoords.forEach(([x, z, s]) => createPine(x, z, s));

    // Distant Alpine cabin with warm amber window glow
    const cabin = new THREE.Group();
    const cabinBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.9, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x1b100e, roughness: 0.92 })
    );
    cabinBody.position.y = 0.45;
    cabin.add(cabinBody);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.22, 0.72, 4),
      new THREE.MeshStandardMaterial({ color: 0x8ea8c6, roughness: 0.86 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.24;
    cabin.add(roof);

    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false });
    const winL = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.28), winMat);
    winL.position.set(-0.34, 0.5, 0.56);
    cabin.add(winL);

    const winR = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.28), winMat);
    winR.position.set(0.34, 0.5, 0.56);
    cabin.add(winR);

    const winHaloTex = createSoftGlowSprite('rgba(255,204,110,0.68)', 'rgba(245,148,46,0.18)');
    const winHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: winHaloTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      })
    );
    winHalo.position.set(0, 0.5, 0.72);
    winHalo.scale.set(2.4, 1.5, 1);
    cabin.add(winHalo);

    cabin.position.set(3.9, -0.92, -7.8);
    cabin.rotation.y = -0.38;
    scene.add(cabin);

    cabinWindowLight = new THREE.PointLight(0xffb454, 2.4, 12, 2);
    cabinWindowLight.position.set(3.7, -0.1, -6.8);
    scene.add(cabinWindowLight);

    // Distant Moon & soft lunar halo
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.92, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff3d4, fog: false })
    );
    moonDisc.position.set(6.2, 4.4, -17.5);
    scene.add(moonDisc);

    const moonHaloTex = createSoftGlowSprite('rgba(220,235,255,0.42)', 'rgba(110,164,225,0.12)');
    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: moonHaloTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      })
    );
    moonHalo.position.set(6.2, 4.4, -17.8);
    moonHalo.scale.set(8.2, 8.2, 1);
    scene.add(moonHalo);

    // Subtle 3D starfield
    const starCount = 240;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 40;
      starPos[i * 3 + 1] = 1.6 + Math.random() * 14;
      starPos[i * 3 + 2] = -14 - Math.random() * 12;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe6effc,
      size: 0.085,
      transparent: true,
      opacity: 0.72,
      fog: false
    });
    starField = new THREE.Points(starGeom, starMat);
    scene.add(starField);
  }

  function buildLighting() {
    const hemi = new THREE.HemisphereLight(0x3a6499, 0x0c1524, 0.48);
    scene.add(hemi);

    // Warm Amber Key Light
    const keyLight = new THREE.DirectionalLight(0xffcb82, 1.55);
    keyLight.position.set(4.5, 6.2, 4.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Cool Moonlight Rim Light from rear-left
    const rimLight = new THREE.DirectionalLight(0x7cbcff, 1.65);
    rimLight.position.set(-5.4, 4.8, -5.2);
    scene.add(rimLight);

    // Delicate warm front kiss light
    const fillLight = new THREE.PointLight(0xffd7a8, 0.32, 11);
    fillLight.position.set(-2.0, 1.4, 4.2);
    scene.add(fillLight);
  }

  function buildSnow() {
    const count = reducedMotion ? 120 : 420;
    const positions = new Float32Array(count * 3);
    snowVelocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = Math.random() * 10 - 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16 - 1;

      snowVelocities[i * 3] = (Math.random() - 0.5) * 0.25;
      snowVelocities[i * 3 + 1] = -(0.42 + Math.random() * 0.62);
      snowVelocities[i * 3 + 2] = Math.random() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const flakeTex = createSoftGlowSprite('rgba(255,255,255,0.95)', 'rgba(218,236,255,0.38)');
    const mat = new THREE.PointsMaterial({
      map: flakeTex,
      color: 0xf0f7ff,
      size: 0.16,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    snowSystem = new THREE.Points(geom, mat);
    scene.add(snowSystem);
  }

  function buildBurstPool() {
    const maxParticles = 90;
    const positions = new Float32Array(maxParticles * 3);
    for (let i = 0; i < maxParticles; i++) {
      positions[i * 3 + 1] = -999;
      burstData.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1
      });
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sparkTex = createSoftGlowSprite('rgba(255,244,200,1)', 'rgba(242,188,88,0.45)');
    const mat = new THREE.PointsMaterial({
      map: sparkTex,
      color: 0xffdf99,
      size: 0.24,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    burstPoints = new THREE.Points(geom, mat);
    scene.add(burstPoints);
  }

  function emitBurst(count, intensity) {
    let spawned = 0;
    for (let i = 0; i < burstData.length && spawned < count; i++) {
      const p = burstData[i];
      if (!p.active) {
        const theta = Math.random() * Math.PI * 2;
        const speed = (1.1 + Math.random() * 2.1) * intensity;
        p.active = true;
        p.x = (Math.random() - 0.5) * 0.65;
        p.y = 0.52 + Math.random() * 0.22;
        p.z = (Math.random() - 0.5) * 0.65;
        p.vx = Math.cos(theta) * speed;
        p.vy = (1.8 + Math.random() * 2.4) * intensity;
        p.vz = Math.sin(theta) * speed;
        p.life = 0;
        p.maxLife = 0.85 + Math.random() * 0.65;
        spawned++;
      }
    }
  }

  function updateBurst(dt) {
    if (!burstPoints) return;
    const pos = burstPoints.geometry.attributes.position;
    let anyActive = false;
    for (let i = 0; i < burstData.length; i++) {
      const p = burstData[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        pos.setXYZ(i, 0, -999, 0);
        continue;
      }
      anyActive = true;
      p.vy -= 4.2 * dt;
      p.vx *= 1 - 1.4 * dt;
      p.vz *= 1 - 1.4 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    if (anyActive) pos.needsUpdate = true;
  }

  function updateSnow(dt) {
    if (!snowSystem) return;
    const pos = snowSystem.geometry.attributes.position;
    const speedMul = reducedMotion ? 0.25 : 1;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      const z = pos.getZ(i);
      const phase = snowVelocities[i * 3 + 2];

      y += snowVelocities[i * 3 + 1] * dt * speedMul;
      x += (snowVelocities[i * 3] + Math.sin(elapsed * 0.65 + phase) * 0.24) * dt * speedMul;

      if (y < -1.4) {
        y = 8.8;
        x = (Math.random() - 0.5) * 18;
      }
      if (x > 9.2) x = -9.2;
      if (x < -9.2) x = 9.2;

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }

  function killTimelines() {
    activeTimelines.forEach((tl) => {
      try {
        tl.kill();
      } catch (_) {}
    });
    activeTimelines = [];
  }

  function trackTimeline(tl) {
    activeTimelines.push(tl);
    return tl;
  }

  function handleResize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    const portraitBoost = w < 560 ? (560 - w) * 0.005 : 0;
    if (tapState === 0) {
      camRig.z = DEFAULT_CAM.z + portraitBoost;
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  }

  function bindInput() {
    window.addEventListener(
      'pointermove',
      (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = -(e.clientY / window.innerHeight) * 2 + 1;
        pointer.tx = Math.max(-1, Math.min(1, nx));
        pointer.ty = Math.max(-1, Math.min(1, ny));

        if (raycaster && camera && giftHitMeshes.length && tapState < 3) {
          ndc.set(nx, ny);
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(giftHitMeshes, false);
          const nowHover = hits.length > 0;
          if (nowHover !== isHovering) {
            isHovering = nowHover;
            if (typeof gsap !== 'undefined' && giftRoot) {
              gsap.to(giftRoot.scale, {
                x: isHovering ? 1.035 : 1,
                y: isHovering ? 1.035 : 1,
                z: isHovering ? 1.035 : 1,
                duration: 0.35,
                ease: 'power3.out'
              });
            }
          }
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'deviceorientation',
      (e) => {
        if (e.gamma == null || e.beta == null) return;
        pointer.tx = Math.max(-1, Math.min(1, e.gamma / 32));
        pointer.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 36));
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        _ns.scene3d.pause();
      } else if (tapState < 4) {
        _ns.scene3d.resume();
      }
    });

    window.addEventListener('resize', handleResize, { passive: true });
  }

  function tick(ts) {
    if (!running) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    elapsed += dt;

    const smooth = 1 - Math.exp(-5.2 * dt);
    pointer.x += (pointer.tx - pointer.x) * smooth;
    pointer.y += (pointer.ty - pointer.y) * smooth;

    const parallaxStrength = tapState >= 3 ? 0.14 : reducedMotion ? 0.18 : 1.0;
    camera.position.x = camRig.x + pointer.x * 0.58 * parallaxStrength;
    camera.position.y = camRig.y + pointer.y * 0.28 * parallaxStrength;
    camera.position.z = camRig.z;
    camera.lookAt(camRig.lookX, camRig.lookY, camRig.lookZ);

    if (giftRoot && tapState < 3 && !reducedMotion) {
      const idleFloat = Math.sin(elapsed * 1.45) * 0.04;
      giftRoot.position.y = -0.78 + idleFloat;
      giftRoot.rotation.y = -0.26 + pointer.x * 0.16 + Math.sin(elapsed * 0.55) * 0.04;
      giftRoot.rotation.x = -pointer.y * 0.06;
    }

    if (cabinWindowLight) {
      cabinWindowLight.intensity = 2.2 + Math.sin(elapsed * 3.1) * 0.28;
    }

    if (starField && !reducedMotion) {
      starField.rotation.y = elapsed * 0.006;
    }

    updateSnow(dt);
    updateBurst(dt);

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }

  _ns.scene3d = {
    init() {
      const canvas = document.getElementById('scene-canvas');
      if (!canvas || typeof THREE === 'undefined') return false;

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.outputEncoding = THREE.sRGBEncoding;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x040914);
      scene.fog = new THREE.FogExp2(0x050c19, 0.072);

      camera = new THREE.PerspectiveCamera(
        38,
        window.innerWidth / window.innerHeight,
        0.1,
        60
      );

      buildLighting();
      buildEnvironment();
      buildGiftBox();
      buildSnow();
      buildBurstPool();
      handleResize();
      bindInput();

      if (typeof gsap !== 'undefined' && giftMotion) {
        giftMotion.scale.set(0.86, 0.86, 0.86);
        trackTimeline(
          gsap.to(giftMotion.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: 1.05,
            ease: 'power3.out'
          })
        );
      }

      this.resume();
      return true;
    },

    triggerTap1() {
      tapState = 1;
      if (!giftMotion || typeof gsap === 'undefined') return;
      killTimelines();
      emitBurst(28, 0.95);

      const tl = gsap.timeline();
      tl.to(giftMotion.scale, {
        x: 1.08,
        y: 0.88,
        z: 1.08,
        duration: 0.11,
        ease: 'power2.in'
      })
        .to(giftMotion.scale, {
          x: 0.96,
          y: 1.07,
          z: 0.96,
          duration: 0.16,
          ease: 'power3.out'
        })
        .to(
          lidPivot.rotation,
          { x: -0.18, duration: 0.2, ease: 'back.out(2.2)' },
          '-=0.14'
        )
        .to(interiorLight, { intensity: 1.8, duration: 0.18 }, '-=0.18')
        .to(glowPlane.material, { opacity: 0.5, duration: 0.18 }, '-=0.18')
        .to(giftMotion.rotation, { z: -0.09, duration: 0.11, ease: 'power2.out' }, '-=0.16')
        .to(giftMotion.rotation, { z: 0.07, duration: 0.12, ease: 'power2.inOut' })
        .to(giftMotion.rotation, { z: -0.03, duration: 0.11, ease: 'power2.inOut' })
        .to(giftMotion.rotation, { z: 0, duration: 0.14, ease: 'power3.out' })
        .to(
          giftMotion.scale,
          { x: 1, y: 1, z: 1, duration: 0.28, ease: 'elastic.out(1, 0.55)' },
          '-=0.35'
        )
        .to(
          lidPivot.rotation,
          { x: -0.05, duration: 0.32, ease: 'power3.out' },
          '-=0.22'
        )
        .to(interiorLight, { intensity: 0.75, duration: 0.35 }, '-=0.3')
        .to(glowPlane.material, { opacity: 0.24, duration: 0.35 }, '-=0.3');

      trackTimeline(tl);
    },

    triggerTap2() {
      tapState = 2;
      if (!giftMotion || typeof gsap === 'undefined') return;
      killTimelines();
      emitBurst(44, 1.15);

      const portraitBoost =
        window.innerWidth < 560 ? (560 - window.innerWidth) * 0.005 : 0;

      const tl = gsap.timeline();
      tl.to(giftMotion.scale, {
        x: 1.11,
        y: 0.85,
        z: 1.11,
        duration: 0.1,
        ease: 'power2.in'
      })
        .to(giftMotion.scale, {
          x: 0.94,
          y: 1.1,
          z: 0.94,
          duration: 0.15,
          ease: 'power3.out'
        })
        .to(
          lidPivot.rotation,
          { x: -0.32, duration: 0.18, ease: 'back.out(2.5)' },
          '-=0.13'
        )
        .to(interiorLight, { intensity: 3.1, duration: 0.24 }, '-=0.16')
        .to(glowPlane.material, { opacity: 0.78, duration: 0.24 }, '-=0.16')
        .to(
          camRig,
          {
            z: (DEFAULT_CAM.z + portraitBoost) * 0.88,
            y: 1.56,
            duration: 0.75,
            ease: 'power3.out'
          },
          '-=0.2'
        )
        .to(giftMotion.rotation, { z: 0.11, y: 0.08, duration: 0.09 }, '-=0.72')
        .to(giftMotion.rotation, { z: -0.1, y: -0.07, duration: 0.09 })
        .to(giftMotion.rotation, { z: 0.07, y: 0.05, duration: 0.09 })
        .to(giftMotion.rotation, { z: -0.04, y: 0, duration: 0.1 })
        .to(giftMotion.rotation, { z: 0, duration: 0.14, ease: 'power3.out' })
        .to(
          giftMotion.scale,
          { x: 1.02, y: 1.02, z: 1.02, duration: 0.34, ease: 'elastic.out(1, 0.5)' },
          '-=0.35'
        )
        .to(lidPivot.rotation, { x: -0.16, duration: 0.3, ease: 'power2.out' }, '-=0.28');

      const pulse = gsap.to(lidPivot.rotation, {
        x: -0.22,
        duration: 0.42,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.65
      });

      trackTimeline(tl);
      trackTimeline(pulse);
    },

    triggerTap3() {
      tapState = 3;
      if (!giftMotion || typeof gsap === 'undefined') return;
      killTimelines();
      emitBurst(72, 1.4);

      cardMesh.visible = true;
      cardMesh.position.set(0, 0.8, 0);
      cardMesh.rotation.set(-0.35, 0.25, 0);
      cardMesh.scale.set(0.65, 0.65, 0.65);

      const tl = gsap.timeline();
      tl.to(giftMotion.scale, {
        x: 1.12,
        y: 0.84,
        z: 1.12,
        duration: 0.11,
        ease: 'power2.in'
      })
        .to(giftMotion.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: 0.36,
          ease: 'back.out(1.7)'
        })
        .to(
          giftRoot.rotation,
          { y: 0, x: 0, duration: 0.55, ease: 'power3.out' },
          '-=0.36'
        )
        .to(
          lidPivot.rotation,
          { x: -1.78, duration: 0.52, ease: 'back.out(1.45)' },
          '-=0.36'
        )
        .to(interiorLight, { intensity: 5.2, duration: 0.32, ease: 'power2.out' }, '-=0.45')
        .to(glowPlane.material, { opacity: 1.0, duration: 0.3 }, '-=0.45')
        .to(
          cardMesh.position,
          { y: 2.02, z: 0.45, duration: 0.68, ease: 'power3.out' },
          '-=0.32'
        )
        .to(
          cardMesh.rotation,
          { x: -0.06, y: 0, z: 0, duration: 0.68, ease: 'power3.out' },
          '-=0.68'
        )
        .to(
          cardMesh.scale,
          { x: 1.16, y: 1.16, z: 1.16, duration: 0.68, ease: 'power3.out' },
          '-=0.68'
        )
        .to(
          camRig,
          {
            x: 0,
            y: 1.28,
            z: 2.75,
            lookX: 0,
            lookY: 1.2,
            lookZ: 0.45,
            duration: 1.08,
            ease: 'power2.inOut'
          },
          '-=0.62'
        );

      trackTimeline(tl);
    },

    pause() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },

    resume() {
      if (running || !renderer) return;
      running = true;
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    },

    reset() {
      killTimelines();
      tapState = 0;
      isHovering = false;

      const portraitBoost =
        window.innerWidth < 560 ? (560 - window.innerWidth) * 0.005 : 0;
      camRig.x = DEFAULT_CAM.x;
      camRig.y = DEFAULT_CAM.y;
      camRig.z = DEFAULT_CAM.z + portraitBoost;
      camRig.lookX = DEFAULT_CAM.lookX;
      camRig.lookY = DEFAULT_CAM.lookY;
      camRig.lookZ = DEFAULT_CAM.lookZ;

      if (giftRoot) {
        giftRoot.position.set(0, -0.78, 0);
        giftRoot.rotation.set(0, -0.26, 0);
        giftRoot.scale.set(1, 1, 1);
      }
      if (giftMotion) {
        giftMotion.position.set(0, 0, 0);
        giftMotion.rotation.set(0, 0, 0);
        giftMotion.scale.set(1, 1, 1);
      }
      if (lidPivot) {
        lidPivot.rotation.set(0, 0, 0);
      }
      if (cardMesh) {
        cardMesh.visible = false;
        cardMesh.position.set(0, 0.76, 0);
        cardMesh.rotation.set(0, 0, 0);
        cardMesh.scale.set(0.68, 0.68, 0.68);
      }
      if (interiorLight) {
        interiorLight.intensity = 0;
      }
      if (glowPlane) {
        glowPlane.material.opacity = 0;
      }
      if (burstPoints) {
        const pos = burstPoints.geometry.attributes.position;
        for (let i = 0; i < burstData.length; i++) {
          burstData[i].active = false;
          pos.setXYZ(i, 0, -999, 0);
        }
        pos.needsUpdate = true;
      }

      this.resume();
    }
  };
})();
