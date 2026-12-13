/* The 3D view reads the simulator state. Its animation never writes to the controller. */
(() => {
  const crowdControls = document.createElement('div');
  crowdControls.className = 'crowd-controls';
  crowdControls.innerHTML = `
    <label for="crowdCount">عدد المشاة في التجربة
      <select id="crowdCount" aria-describedby="crowdHelp">
        ${Array.from({ length: 12 }, (_, index) => `<option value="${index + 1}" ${index === 4 ? 'selected' : ''}>${index + 1}</option>`).join('')}
      </select>
    </label>
    <p id="crowdHelp">اختار شخصًا واحدًا أو مجموعة. طلب العبور يخدم المجموعة معًا.</p>`;
  document.querySelector('.scene-panel .section-title').after(crowdControls);
  const T = window.TrafficThree;
  if (!T) return;

  const flatScene = document.getElementById('scene');
  const stage = document.createElement('div');
  stage.className = 'scene3d';
  stage.hidden = true;
  stage.innerHTML = `
    <div class="scene3d-tools" role="group" aria-label="التحكم في الكاميرا">
      <button type="button" data-camera="street" aria-pressed="true">منظور</button>
      <button type="button" data-camera="top" aria-pressed="false">من أعلى</button>
      <button type="button" data-camera="close" aria-pressed="false">قريب</button>
      <button type="button" data-fullscreen>تكبير</button>
    </div>
    <div class="scene3d-hud"><small>إشارة السيارات</small><strong></strong></div>
    <div class="scene3d-help"><span dir="rtl">اسحب لتدوير الكاميرا · مرّر للتقريب</span><span class="control-hint"></span></div>`;
  flatScene.after(stage);

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    stage.remove();
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-label', 'مشهد ثلاثي الأبعاد لمعبر المشاة');
  stage.prepend(renderer.domElement);

  const world = new T.Scene();
  world.fog = new T.FogExp2(0x34425a, 0.011);
  const environmentRoom = new T.RoomEnvironment();
  const environmentGenerator = new T.PMREMGenerator(renderer);
  world.environment = environmentGenerator.fromScene(environmentRoom, 0.04).texture;
  world.environmentIntensity = 0.48;
  environmentRoom.dispose();
  environmentGenerator.dispose();
  const camera = new T.PerspectiveCamera(41, 1, 0.1, 125);
  const orbit = new T.OrbitControls(camera, renderer.domElement);
  orbit.enablePan = false;
  orbit.minDistance = 10;
  orbit.maxDistance = 45;
  orbit.minPolarAngle = 0.16;
  orbit.maxPolarAngle = 1.32;
  const cameraAngles = { street: [14, 12.5, 20.5], top: [0, 29, 5.3], close: [10, 6.5, 13] };
  let selectedCamera = 'street';
  let dirty = true;
  function setCamera(view) {
    selectedCamera = view;
    camera.position.set(...cameraAngles[view]);
    orbit.target.set(0, 0.6, 0);
    orbit.update();
    stage.querySelectorAll('[data-camera]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.camera === view));
    });
    dirty = true;
  }
  setCamera(selectedCamera);
  orbit.addEventListener('change', () => { dirty = true; });
  stage.querySelectorAll('[data-camera]').forEach(button => {
    button.onclick = () => setCamera(button.dataset.camera);
  });
  const fullscreen = stage.querySelector('[data-fullscreen]');
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.onclick = async () => {
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      toast('تعذر فتح العرض بملء الشاشة في هذا المتصفح.');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement === stage ? 'خروج' : 'تكبير';
  });

  const matte = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.86, ...extra });
  const bright = color => new T.MeshBasicMaterial({ color });
  const cube = new T.BoxGeometry(1, 1, 1);
  const sphere = new T.SphereGeometry(1, 24, 16);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
  const crownGeometry = new T.IcosahedronGeometry(1, 1);
  const carGeometry = new T.RoundedBoxGeometry(1, 1, 1, 5, 0.13);
  function object(geometry, material, size, position, parent = world, shadows = false) {
    const mesh = new T.Mesh(geometry, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function box(material, size, position, parent, shadows) {
    return object(cube, material, size, position, parent, shadows);
  }

  const ambient = new T.HemisphereLight(0x9baeff, 0x514639, 1.4);
  const mainLight = new T.DirectionalLight(0xffc891, 3.3);
  mainLight.position.set(-17, 17, 9);
  mainLight.castShadow = true;
  mainLight.shadow.mapSize.set(1024, 1024);
  Object.assign(mainLight.shadow.camera, { left: -22, right: 22, top: 21, bottom: -21, far: 55 });
  mainLight.shadow.normalBias = 0.04;
  mainLight.shadow.bias = -0.00025;
  const rimLight = new T.DirectionalLight(0x779cff, 1.6);
  rimLight.position.set(11, 9, -15);
  world.add(ambient, mainLight, rimLight);

  let composer = null;
  function createEffects() {
    if (composer) return;
    const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
    composer = new T.EffectComposer(renderer, target);
    composer.addPass(new T.RenderPass(world, camera));
    composer.addPass(new T.UnrealBloomPass(new T.Vector2(256, 256), 0.2, 0.5, 1.1));
    composer.addPass(new T.OutputPass());
  }
  let resolutionScale = 1;
  let useEffects = false;
  const graphicsLabel = document.createElement('label');
  graphicsLabel.className = 'graphics-quality';
  graphicsLabel.innerHTML = 'الجودة <select aria-label="جودة الرسوم"><option value="auto">تلقائي · 40+ FPS</option><option value="high">سينمائي</option><option value="balanced">أداء سريع</option></select>';
  stage.querySelector('.scene3d-tools').append(graphicsLabel);
  const qualityInput = graphicsLabel.querySelector('select');
  qualityInput.onchange = () => {
    resolutionScale = qualityInput.value === 'balanced' ? 0.8 : 1;
    useEffects = qualityInput.value === 'high';
    if (useEffects) createEffects();
    viewWidth = 0;
    resizeStage();
    resetPerformanceSample();
  };
  const fpsLabel = document.createElement('span');
  fpsLabel.className = 'fps-label';
  fpsLabel.textContent = 'FPS —';
  fpsLabel.title = 'معدل الفريمات الفعلي أثناء حركة المشهد';
  stage.querySelector('.scene3d-tools').append(fpsLabel);

  // Small deterministic canvas textures give the ground and buildings detail without external assets.
  let seed = 381;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function texture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'));
    const result = new T.CanvasTexture(canvas);
    result.colorSpace = T.SRGBColorSpace;
    result.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return result;
  }
  world.background = texture(512, 256, ctx => {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#101d39');
    sky.addColorStop(0.45, '#505c7b');
    sky.addColorStop(0.65, '#b88b79');
    sky.addColorStop(1, '#453e50');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 512, 256);
  });
  world.background.mapping = T.EquirectangularReflectionMapping;
  const asphalt = texture(512, 512, ctx => {
    ctx.fillStyle = '#30343d';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 80000; i++) {
      const value = Math.floor(20 + random() * 75);
      ctx.fillStyle = `rgba(${value},${value + 5},${value + 10},0.49)`;
      ctx.fillRect(random() * 512, random() * 512, 0.6 + random() * 1.7, 0.6 + random() * 1.8);
    }
  });
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping;
  asphalt.repeat.set(12, 2);
  const paving = texture(128, 128, ctx => {
    ctx.fillStyle = '#667477';
    ctx.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 4; row++) {
      for (let column = -1; column < 3; column++) {
        const value = 130 + Math.floor(random() * 28);
        ctx.fillStyle = `rgb(${value},${value + 10},${value + 11})`;
        ctx.fillRect(column * 64 + (row % 2) * 32 + 1, row * 32 + 1, 62, 30);
      }
    }
  });
  paving.wrapS = paving.wrapT = T.RepeatWrapping;
  const roadMaterial = new T.MeshPhysicalMaterial({ color: 0xbac5d1, map: asphalt, roughness: 0.48, metalness: 0.13, bumpMap: asphalt, bumpScale: 0.025, clearcoat: 0.32, clearcoatRoughness: 0.39 });
  const curb = matte(0xa1b4b7);
  const lawn = matte(0x294437);
  const roadPaint = matte(0xdbe5d9);
  const amberPaint = matte(0xf5bc61);
  const metal = matte(0x32434b, { metalness: 0.42, roughness: 0.46 });
  const dark = matte(0x17242e);
  function surface(material, width, depth, x, y, z) {
    const mesh = new T.Mesh(new T.PlaneGeometry(width, depth), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    world.add(mesh);
    return mesh;
  }
  surface(lawn, 150, 120, 0, -0.15, 0);
  surface(roadMaterial, 94, 10.8, 0, 0, 0);
  for (const sign of [-1, 1]) {
    const paver = paving.clone();
    paver.repeat.set(27, 2);
    box(curb, [77, 0.2, 2.85], [0, 0.015, 6.82 * sign]);
    surface(matte(0xd2dbde, { map: paver }), 77, 2.8, 0, 0.119, 6.82 * sign);
    const lineX = sign * -2.6;
    box(roadPaint, [0.16, 0.012, 4.94], [lineX, 0.011, sign * 2.72]);
    box(amberPaint, [2.32, 0.02, 0.44], [0, 0.13, 5.87 * sign]);
    for (let i = -5; i <= 5; i++) {
      for (let j = -1; j <= 1; j++) {
        object(sphere, curb, [0.036, 0.014, 0.036], [i * 0.2, 0.147, 5.87 * sign + j * 0.14]);
      }
    }
  }
  // The lanes approach from opposite directions, with one stop line per lane.
  for (let z = -4.86; z < 5; z += 0.73) {
    box(roadPaint, [3.45, 0.012, 0.38], [0, 0.01, z]);
  }
  for (let x = -43; x <= 43; x += 3.35) {
    if (Math.abs(x) > 3) box(amberPaint, [1.5, 0.012, 0.08], [x, 0.009, 0]);
  }

  const foliage = [0x396d58, 0x4b8366, 0x589275].map(color => matte(color));
  const bark = matte(0x635248);
  function tree(x, z, scale = 1) {
    object(cylinder, bark, [0.115 * scale, 2.5 * scale, 0.115 * scale], [x, 1.25 * scale, z], world, true);
    for (let i = 0; i < 6; i++) {
      const angle = i * 2.399;
      const branch = object(cylinder, bark, [0.047 * scale, 1.3 * scale, 0.047 * scale], [x + Math.cos(angle) * 0.35 * scale, 2.1 * scale, z + Math.sin(angle) * 0.35 * scale], world, true);
      branch.rotation.z = Math.cos(angle) * 0.7;
      branch.rotation.x = Math.sin(angle) * 0.7;
    }
    for (let i = 0; i < 46; i++) {
      const angle = i * 2.399;
      const radius = Math.sqrt(random()) * 1.3 * scale;
      const dx = Math.cos(angle) * radius, dz = Math.sin(angle) * radius;
      const y = (2.15 + random() * 1.4) * scale - radius * 0.24;
      const size = (0.29 + random() * 0.24) * scale;
      const leaf = object(crownGeometry, foliage[i % 3], [size * 1.3, size, size * 1.2], [x + dx, y, z + dz], world, true);
      leaf.rotation.set(random() * 3, random() * 3, random() * 3);
    }
  }
  [[-15, -9, 1.1], [-10, -9, 0.87], [5, -9, 0.88], [14, -9, 1.13], [21, -9, 1.15], [-10, 9.8, 0.78], [12, 11, 0.9], [17, 10, 1.2]].forEach(args => tree(...args));
  const wood = matte(0x986d53);
  for (const x of [-5.8, 8.9]) {
    box(wood, [2.15, 0.13, 0.58], [x, 0.52, -7.55], world, true);
    box(wood, [2.15, 0.31, 0.1], [x, 0.82, -7.81], world, true);
    for (const side of [-0.82, 0.82]) box(metal, [0.13, 0.48, 0.44], [x + side, 0.28, -7.55]);
  }

  const litPane = bright(0xffdb9a);
  const coolPane = bright(0x97dbf2);
  const unlitPane = matte(0x243745, { roughness: 0.3, metalness: 0.45 });
  const stone = [0x536678, 0x666879, 0x596f72, 0x645c68].map(color => matte(color));
  function building(x, z, width, height, floors, index) {
    const facade = stone[index % stone.length];
    box(facade, [width, height, 5.6], [x, height / 2 - 0.12, z], world, true);
    box(dark, [width + 0.28, 0.23, 5.81], [x, height - 0.12, z]);
    box(facade, [width * 0.34, 0.46, 2.3], [x - width * 0.18, height + 0.16, z]);
    box(metal, [width * 0.26, 0.51, 1.15], [x + width * 0.22, height + 0.2, z + 1.2], world, true);
    for (let floor = 0; floor <= floors; floor++) {
      box(metal, [width + 0.14, 0.065, 0.18], [x, 0.6 + floor * ((height - 0.8) / floors), z + 2.86]);
    }
    for (const side of [-1, 1]) box(curb, [0.11, height, 0.12], [x + side * width * 0.47, height / 2 - 0.12, z + 2.88]);
    const columns = Math.max(2, Math.floor(width / 1.45));
    const windowWidth = width / columns;
    for (let row = 0; row < floors; row++) {
      const y = 1.25 + row * ((height - 1.8) / floors);
      for (let column = 0; column < columns; column++) {
        const wx = x - width / 2 + (column + 0.5) * windowWidth;
        const pane = random() > 0.57 ? (random() > 0.27 ? litPane : coolPane) : unlitPane;
        box(dark, [windowWidth * 0.73, 0.88, 0.1], [wx, y, z + 2.83]);
        box(pane, [windowWidth * 0.61, 0.73, 0.04], [wx, y, z + 2.9]);
        box(facade, [windowWidth * 0.8, 0.06, 0.27], [wx, y - 0.47, z + 2.94]);
        box(metal, [0.035, 0.76, 0.06], [wx, y, z + 2.93]);
      }
    }
    box(dark, [width * 0.8, 0.12, 0.7], [x, 0.68, z + 3.05]);
  }
  [[-23, -16, 6.5, 7.8, 5], [-15, -17, 7.1, 10.8, 7], [-7, -15.8, 6.5, 7.3, 4], [0.3, -18, 6.7, 11.4, 7], [8, -16, 7.4, 8.8, 5], [16.7, -17.4, 7.5, 12.5, 8], [25, -16.8, 6.6, 9.5, 6]].forEach((args, index) => building(...args, index));
  for (let x = -33; x < 35; x += 6.7) {
    const height = 9 + random() * 15;
    box(stone[0], [4.3, height, 4], [x, height / 2, -30 - random() * 4]);
  }

  function storefront(x, z, title, accent, width) {
    const fascia = matte(accent);
    const glass = matte(0x30576a, { metalness: 0.4, roughness: 0.32, emissive: 0x126382, emissiveIntensity: 0.22 });
    box(dark, [width, 2.43, 0.38], [x, 1.21, z], world, true);
    for (let i = -1; i <= 1; i++) {
      box(glass, [width * 0.28, 1.53, 0.08], [x + i * width / 3.12, 0.92, z + 0.21]);
    }
    box(fascia, [width + 0.12, 0.16, 0.95], [x, 1.91, z + 0.4], world, true);
    const lettering = texture(512, 80, ctx => {
      ctx.fillStyle = '#1e3038';
      ctx.fillRect(0, 0, 512, 80);
      ctx.fillStyle = '#fce7b2';
      ctx.font = 'bold 43px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 256, 42);
    });
    const sign = new T.Mesh(new T.PlaneGeometry(width * 0.83, 0.46), new T.MeshBasicMaterial({ map: lettering }));
    sign.position.set(x, 2.2, z + 0.213);
    world.add(sign);
  }
  storefront(-7, -12.73, 'CROSSING CAFÉ', 0xa96042, 4.9);
  storefront(8, -12.93, 'MARKET', 0x436b75, 5.1);
  const planter = matte(0x536b6c);
  const shrubs = matte(0x426d58);
  for (const [x, z, width] of [[-8.9, -10.65, 2.9], [3.9, -10.43, 2.7], [12.1, -11, 2.4], [-8.1, 11, 3.2], [6.7, 10.1, 3.5]]) {
    box(planter, [width, 0.41, 1.36], [x, 0.13, z], world, true);
    for (let j = -1; j <= 1; j++) {
      object(crownGeometry, shrubs, [0.64, 0.48, 0.63], [x + j * width * 0.29, 0.52, z], world, true);
    }
  }

  const warmLamp = bright(0xffe2a4);
  warmLamp.color.multiplyScalar(2.8);
  litPane.color.multiplyScalar(1.4);
  coolPane.color.multiplyScalar(1.3);
  const lightPool = texture(128, 128, ctx => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,201,128,0.43)');
    glow.addColorStop(0.37, 'rgba(255,194,120,0.19)');
    glow.addColorStop(1, 'rgba(255,194,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
  });
  const pool = new T.MeshBasicMaterial({ map: lightPool, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  for (const x of [-12.7, -2.7, 10.2, 19.4]) {
    object(cylinder, metal, [0.06, 3.65, 0.06], [x, 1.95, -7.9], world, true);
    box(metal, [0.17, 0.09, 1.22], [x, 3.73, -7.37], world, true);
    box(warmLamp, [0.29, 0.06, 0.39], [x, 3.66, -6.85]);
    surface(pool, 5.5, 5.5, x, 0.127, -7.05);
  }

  // Street furniture, worn markings, drain slots and metal details at real world scale.
  const iron = matte(0x20262b, { metalness: 0.7, roughness: 0.49 });
  for (const x of [-18, -7.1, 5.4, 17]) {
    for (const side of [-1, 1]) {
      box(iron, [0.78, 0.025, 0.39], [x, 0.021, side * 5.11]);
      for (let slot = 0; slot < 8; slot++) box(metal, [0.026, 0.032, 0.36], [x - 0.32 + slot * 0.09, 0.031, side * 5.11]);
    }
  }
  for (const [x, z] of [[-8.5, 1.2], [9.5, -3.8]]) {
    object(cylinder, iron, [0.4, 0.024, 0.4], [x, 0.019, z]);
    const ring = new T.Mesh(new T.TorusGeometry(0.32, 0.016, 6, 32), matte(0x67737b));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.034, z); world.add(ring);
    for (let stripe = -2; stripe <= 2; stripe++) box(metal, [0.41, 0.012, 0.022], [x, 0.038, z + stripe * 0.095]);
  }
  for (const side of [-1, 1]) {
    for (const x of [-15, -11.8, -7.9, 5, 8, 15, 18.2]) {
      object(cylinder, metal, [0.052, 0.85, 0.052], [x, 0.55, side * 6.02], world, true);
      object(sphere, curb, [0.069, 0.068, 0.069], [x, 1.01, side * 6.02]);
    }
  }
  const roadWear = texture(512, 256, ctx => {
    for (let i = 0; i < 160; i++) {
      ctx.strokeStyle = `rgba(10,14,22,${0.02 + random() * 0.08})`;
      ctx.lineWidth = random() * 4 + 1;
      ctx.beginPath(); const y = random() * 256;
      ctx.moveTo(0, y); ctx.lineTo(512, y + random() * 3); ctx.stroke();
    }
  });
  const tyreMarks = new T.MeshBasicMaterial({ map: roadWear, transparent: true, depthWrite: false, opacity: 0.8 });
  surface(tyreMarks, 75, 9, 0, 0.016, 0);
  const arrowShape = new T.Shape();
  arrowShape.moveTo(-0.72, -0.19); arrowShape.lineTo(0.1, -0.19); arrowShape.lineTo(0.1, -0.51);
  arrowShape.lineTo(0.9, 0); arrowShape.lineTo(0.1, 0.51); arrowShape.lineTo(0.1, 0.19); arrowShape.lineTo(-0.72, 0.19);
  arrowShape.closePath();
  for (const sign of [-1, 1]) {
    for (const distance of [8, 18]) {
      const arrow = new T.Mesh(new T.ShapeGeometry(arrowShape), roadPaint);
      arrow.rotation.set(-Math.PI / 2, 0, sign === 1 ? 0 : Math.PI);
      arrow.position.set(-distance * sign, 0.02, 2.72 * sign); world.add(arrow);
    }
  }

  const phases = [
    { name: 'red', color: 0xff3141, label: 'أحمر', ui: '#ff6576' },
    { name: 'yellow', color: 0xffbd32, label: 'أصفر', ui: '#ffd271' },
    { name: 'green', color: 0x38f296, label: 'أخضر', ui: '#67efab' },
  ];
  const lenses = phases.map(() => []);
  const signalGlow = texture(64, 64, ctx => {
    const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    gradient.addColorStop(0, '#ffffffb0');
    gradient.addColorStop(0.24, '#ffffff56');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
  const signalMat = matte(0x151c24, { metalness: 0.36, roughness: 0.44 });
  for (const side of [-1, 1]) {
    const light = new T.Group();
    light.position.set(side * 2.55, 0.12, side * 6.04);
    light.rotation.y = side === 1 ? 0.7 : Math.PI + 0.7;
    world.add(light);
    object(cylinder, metal, [0.083, 3.22, 0.083], [0, 1.61, 0], light, true);
    object(cylinder, dark, [0.18, 0.12, 0.18], [0, 0.06, 0], light);
    object(carGeometry, signalMat, [0.55, 1.4, 0.37], [0, 3.23, 0], light, true);
    phases.forEach(({ color }, index) => {
      const y = 3.65 - index * 0.42;
      object(sphere, dark, [0.213, 0.202, 0.11], [0, y, 0.19], light);
      const material = matte(color, { emissive: color, emissiveIntensity: 0 });
      const lens = object(sphere, material, [0.164, 0.166, 0.073], [0, y - 0.006, 0.267], light);
      const glow = new T.Sprite(new T.SpriteMaterial({ color, map: signalGlow, blending: T.AdditiveBlending, depthWrite: false }));
      glow.position.set(0, y - 0.006, 0.35);
      glow.scale.set(0.79, 0.79, 1);
      glow.visible = false;
      light.add(glow);
      lens.userData.glow = glow;
      lenses[index].push(lens);
    });
  }

  // Instance repeated static pieces to keep window, curb and foliage draw calls low.
  function batchCityMeshes() {
    const buckets = new Map();
    for (const mesh of world.children) {
      if (!mesh.isMesh || mesh.material.transparent) continue;
      const key = `${mesh.geometry.id}/${mesh.material.id}/${mesh.castShadow}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(mesh);
    }
    for (const meshes of buckets.values()) {
      if (meshes.length < 3) continue;
      const first = meshes[0];
      const batch = new T.InstancedMesh(first.geometry, first.material, meshes.length);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = first.receiveShadow;
      meshes.forEach((mesh, index) => {
        mesh.updateMatrix();
        batch.setMatrixAt(index, mesh.matrix);
        world.remove(mesh);
      });
      batch.computeBoundingSphere();
      world.add(batch);
    }
  }
  batchCityMeshes();

  const wheel = matte(0x141923);
  const rim = matte(0x98a9b3, { metalness: 0.55, roughness: 0.39 });
  const carGlass = matte(0x2a5266, { metalness: 0.43, roughness: 0.29 });
  const headlights = bright(0xfff0d2);
  const tailLights = bright(0xff3949);
  const carShadows = texture(64, 64, ctx => {
    const gradient = ctx.createRadialGradient(32, 32, 7, 32, 32, 32);
    gradient.addColorStop(0, '#101626dd');
    gradient.addColorStop(1, '#10162600');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
  const shadowMat = new T.MeshBasicMaterial({ map: carShadows, transparent: true, depthWrite: false });
  function cabinGeometry(tall) {
    const front = tall ? 0.67 : 0.54;
    const rear = tall ? -0.89 : -0.73;
    const top = tall ? 1.39 : 1.22;
    const vertices = [
      -1.26, 0.78, -0.69, 1.01, 0.78, -0.69, 1.01, 0.78, 0.69, -1.26, 0.78, 0.69,
      rear, top, -0.56, front, top, -0.56, front, top, 0.56, rear, top, 0.56,
    ];
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setIndex([0,4,5,0,5,1, 1,5,6,1,6,2, 2,6,7,2,7,3, 3,7,4,3,4,0, 4,7,6,4,6,5, 0,1,2,0,2,3]);
    geometry.computeVertexNormals();
    return geometry;
  }
  const sedanCabin = cabinGeometry(false);
  const suvCabin = cabinGeometry(true);
  function mergeVehicleParts(group) {
    const parts = new Map();
    group.updateMatrixWorld(true);
    const inverse = group.matrixWorld.clone().invert();
    for (const child of [...group.children]) {
      if (!child.isMesh || child.material.transparent) continue;
      const key = child.material;
      if (!parts.has(key)) parts.set(key, []);
      const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      if (!geometry.hasAttribute('uv')) {
        geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2));
      }
      geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, child.matrixWorld));
      parts.get(key).push(geometry);
      group.remove(child);
    }
    for (const [material, geometries] of parts) {
      const mesh = new T.Mesh(T.mergeGeometries(geometries), material);
      // Cached city shadows and contact blobs avoid redrawing the city for moving cars.
      mesh.receiveShadow = true;
      group.add(mesh);
      geometries.forEach(geometry => geometry.dispose());
    }
  }
  function vehicle(color, direction, origin, tall = false) {
    const group = new T.Group();
    const paint = new T.MeshPhysicalMaterial({ color, metalness: 0.57, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.95 });
    group.rotation.y = direction === 1 ? 0 : Math.PI;
    const shadow = new T.Mesh(new T.PlaneGeometry(4.7, 2.45), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.024;
    group.add(shadow);
    object(carGeometry, paint, [3.58, 0.49, 1.64], [0, 0.57, 0], group, true);
    object(carGeometry, dark, [3.52, 0.16, 1.61], [0, 0.32, 0], group);
    const roof = tall ? 1.39 : 1.22;
    object(tall ? suvCabin : sedanCabin, carGlass, [1, 1, 1], [0, 0, 0], group, true);
    object(carGeometry, paint, [tall ? 1.61 : 1.35, 0.055, 1.16], [-0.1, roof, 0], group);
    box(carGlass, [tall ? 0.95 : 0.68, 0.018, 0.83], [-0.1, roof + 0.032, 0], group);
    box(dark, [0.035, 0.2, 1.08], [1.79, 0.49, 0], group);
    for (const height of [0.43, 0.49, 0.55]) box(rim, [0.04, 0.021, 0.86], [1.817, height, 0], group);
    box(headlights, [0.04, 0.09, 0.34], [1.822, 0.31, 0], group);
    box(headlights, [0.04, 0.08, 0.32], [-1.811, 0.38, 0], group);
    for (const side of [-1, 1]) {
      for (const x of [-1.13, 1.1]) {
        const tire = object(cylinder, wheel, [0.35, 0.26, 0.35], [x, 0.35, side * 0.78], group, true);
        tire.rotation.x = Math.PI / 2;
        object(cylinder, rim, [0.21, 0.04, 0.21], [x, 0.35, side * 0.923], group).rotation.x = Math.PI / 2;
        object(cylinder, dark, [0.15, 0.047, 0.15], [x, 0.35, side * 0.949], group).rotation.x = Math.PI / 2;
        for (let spoke = 0; spoke < 5; spoke++) {
          const bar = box(rim, [0.032, 0.32, 0.026], [x, 0.35, side * 0.977], group);
          bar.rotation.z = spoke * Math.PI / 5;
        }
        object(sphere, rim, [0.069, 0.069, 0.029], [x, 0.35, side * 0.985], group);
      }
      object(carGeometry, headlights, [0.12, 0.16, 0.38], [1.755, 0.65, side * 0.56], group);
      object(carGeometry, tailLights, [0.11, 0.15, 0.32], [-1.755, 0.62, side * 0.57], group);
      object(carGeometry, paint, [0.24, 0.15, 0.22], [0.51, 0.87, side * 0.81], group);
      box(dark, [0.075, 0.27, 0.031], [-0.28, roof - 0.17, side * 0.68], group);
      box(rim, [0.19, 0.035, 0.035], [-0.44, 0.69, side * 0.831], group);
      box(dark, [0.012, 0.35, 0.015], [-0.58, 0.58, side * 0.829], group);
      box(rim, [1.84, 0.022, 0.025], [-0.18, 0.86, side * 0.69], group);
    }
    mergeVehicleParts(group);
    world.add(group);
    return { group, direction, origin, distance: origin, velocity: 0 };
  }
  const traffic = [vehicle(0xd98942, 1, -5.6), vehicle(0x589abe, 1, -11.2, true), vehicle(0x81b9a7, -1, -6.6), vehicle(0x865fc2, -1, -15.5)];
  function positionTraffic() {
    for (const car of traffic) car.group.position.set(car.direction * car.distance, 0, car.direction * 2.72);
  }
  function moveTraffic(dt, state, speed) {
    const passing = state === 'green' || state === 'pending';
    const targets = traffic.map(car => car.distance);
    traffic.forEach((car, index) => {
      const ahead = targets.filter((distance, i) => traffic[i].direction === car.direction && distance > car.distance);
      const front = Math.min(...ahead);
      const stop = !passing && car.distance <= -4.57 ? -4.57 : Infinity;
      const limit = Math.min(stop, front - 4.7);
      const maxSpeed = 4.3 * Math.sqrt(speed);
      const goal = Math.min(maxSpeed, Math.sqrt(Math.max(0, limit - car.distance) * 12));
      car.velocity = T.MathUtils.lerp(car.velocity, goal, Math.min(1, dt * 7));
      car.distance = Math.max(car.distance, Math.min(limit, car.distance + car.velocity * dt));
      if (car.distance > 28) {
        car.distance = Math.min(-27, ...targets.filter((_, i) => traffic[i].direction === car.direction)) - 5;
      }
    });
    positionTraffic();
  }
  positionTraffic();

  const pedestrian = new T.Group();
  world.add(pedestrian);
  const coat = matte(0xdeb062);
  const denim = matte(0x395779);
  const skin = matte(0xe4a07d);
  const shoes = matte(0xdbe5df);
  object(carGeometry, coat, [0.42, 0.55, 0.26], [0, 1.15, 0], pedestrian, true);
  object(sphere, skin, [0.158, 0.185, 0.151], [0, 1.63, -0.018], pedestrian, true);
  object(sphere, dark, [0.16, 0.108, 0.154], [0, 1.728, 0.005], pedestrian);
  object(carGeometry, matte(0x5a313b), [0.32, 0.4, 0.19], [0, 1.13, 0.16], pedestrian, true);
  const arms = [], legs = [];
  for (const sign of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(sign * 0.249, 1.35, 0);
    pedestrian.add(arm);
    object(carGeometry, coat, [0.133, 0.44, 0.143], [0, -0.20, 0], arm, true);
    object(sphere, skin, [0.067, 0.083, 0.069], [0, -0.45, 0], arm);
    arms.push(arm);
    arm.name = sign === -1 ? 'leftArm' : 'rightArm';
    const leg = new T.Group();
    leg.position.set(sign * 0.113, 0.91, 0);
    pedestrian.add(leg);
    object(carGeometry, denim, [0.17, 0.74, 0.17], [0, -0.38, 0], leg, true);
    object(carGeometry, shoes, [0.18, 0.115, 0.29], [0, -0.84, -0.056], leg, true);
    legs.push(leg);
    leg.name = sign === -1 ? 'leftLeg' : 'rightLeg';
  }

  // Clone the rig while sharing geometry. Each walker gets a coat and a phase of its own.
  world.remove(pedestrian);
  const coatColors = [0xdeb062, 0x79afc2, 0xb687b7, 0x90ad78, 0xcc7c67, 0xc2b7a0];
  const walkers = Array.from({ length: 12 }, (_, index) => {
    const group = pedestrian.clone(true);
    const personalCoat = coat.clone();
    personalCoat.color.setHex(coatColors[index % coatColors.length]);
    group.traverse(child => {
      if (child.isMesh && child.material === coat) child.material = personalCoat;
      if (child.isMesh) child.castShadow = false;
    });
    group.scale.setScalar(0.92 + (index % 4) * 0.047);
    world.add(group);
    return {
      group,
      legs: [group.getObjectByName('leftLeg'), group.getObjectByName('rightLeg')],
      arms: [group.getObjectByName('leftArm'), group.getObjectByName('rightArm')],
    };
  });
  const countInput = document.getElementById('crowdCount');
  let crowdCount = Number(countInput.value);
  function updateCrowd() {
    crowdCount = Number(countInput.value);
    walkers.forEach(({ group }, index) => { group.visible = index < crowdCount; });
    stage.dataset.crowdCount = String(crowdCount);
    lastPosition = undefined;
    dirty = true;
  }
  countInput.addEventListener('change', updateCrowd);

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const hud = stage.querySelector('.scene3d-hud strong');
  const pedestrianHint = stage.querySelector('.control-hint');
  let lastState, lastShownModel, lastTime, lastPosition, lastWalking, previousFrame = 0;
  let crossings = 0;
  let onscreen = true;
  const visibility = new IntersectionObserver(([entry]) => { onscreen = entry.isIntersecting; });
  visibility.observe(stage);
  let viewWidth = 0, viewHeight = 0;
  let sampleStarted = 0, sampleFrames = 0, frameTimeSum = 0;
  let lastRenderedAt = 0, slowWindows = 0, fastWindows = 0;
  function resetPerformanceSample() {
    sampleStarted = 0;
    sampleFrames = 0;
    frameTimeSum = 0;
    lastRenderedAt = 0;
    slowWindows = 0;
    fastWindows = 0;
  }
  function recordFrame(now) {
    if (!lastRenderedAt || now - lastRenderedAt > 500) {
      sampleStarted = now;
      sampleFrames = 0;
      frameTimeSum = 0;
      lastRenderedAt = now;
      return;
    }
    frameTimeSum += now - lastRenderedAt;
    lastRenderedAt = now;
    sampleFrames++;
    if (now - sampleStarted < 1200 || sampleFrames < 8) return;
    const fps = 1000 * sampleFrames / frameTimeSum;
    stage.dataset.fps = fps.toFixed(1);
    stage.dataset.drawCalls = String(renderer.info.render.calls);
    fpsLabel.textContent = `${Math.round(fps)} FPS`;
    fpsLabel.dataset.level = fps >= 40 ? 'good' : 'low';
    slowWindows = fps < 43 ? slowWindows + 1 : 0;
    fastWindows = fps > 56 ? fastWindows + 1 : 0;
    if (slowWindows >= 2) {
      if (useEffects) useEffects = false;
      else if (resolutionScale > 0.55) resolutionScale = Math.max(0.55, resolutionScale - 0.15);
      viewWidth = 0;
      resizeStage();
      slowWindows = 0;
    } else if (fastWindows >= 6 && resolutionScale < 1 && qualityInput.value === 'auto') {
      resolutionScale = Math.min(1, resolutionScale + 0.05);
      viewWidth = 0;
      resizeStage();
      fastWindows = 0;
    }
    sampleStarted = now;
    sampleFrames = 0;
    frameTimeSum = 0;
  }
  function resizeStage() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height || (width === viewWidth && height === viewHeight)) return;
    viewWidth = width;
    viewHeight = height;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.25) * resolutionScale;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    if (composer) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
    }
    stage.dataset.renderScale = resolutionScale.toFixed(2);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 0.95 ? 51 : 41;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const resize = new ResizeObserver(resizeStage);
  resize.observe(stage);

  function showState(state) {
    const lamp = state === 'pending' ? 'green' : state;
    phases.forEach(({ name, color }, index) => {
      for (const lens of lenses[index]) {
        lens.material.color.setHex(name === lamp ? color : 0x33414b);
        lens.material.emissiveIntensity = name === lamp ? 3.1 : 0;
        lens.userData.glow.visible = name === lamp;
      }
    });
    const current = phases.find(phase => phase.name === lamp);
    hud.textContent = state === 'pending' ? 'أخضر · طلب محفوظ' : current.label;
    hud.style.setProperty('--lamp', current.ui);
    stage.dataset.light = lamp;
    dirty = true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.06, (now - previousFrame) / 1000);
    previousFrame = now;
    if (document.hidden || !onscreen || !stage.offsetWidth || !viewWidth) {
      lastRenderedAt = 0;
      return;
    }
    if (model !== lastShownModel || (!running && model.t - lastTime > 1) || model.t < lastTime) {
      for (const car of traffic) { car.distance = car.origin; car.velocity = 0; }
      positionTraffic();
      lastShownModel = model;
      crossings = model.walkCycle;
      dirty = true;
    } else {
      crossings = model.walkCycle;
    }
    lastTime = model.t;
    crossings = model.walkCycle;
    if (model.state !== lastState) {
      showState(model.state);
      lastState = model.state;
    }
    const progress = Number(document.getElementById('person').dataset.progress) || 0;
    const crossingProgress = model.state === 'red' ? progress : 1;
    const position = crossings === 0 ? 0 : crossings % 2 ? crossingProgress : 1 - crossingProgress;
    const walking = running && progress > 0 && progress < 1 && !motionPreference.matches;
    if (position !== lastPosition || walking !== lastWalking) {
      const columns = Math.min(4, crowdCount);
      const returning = crossings % 2 === 0 && crossings > 0;
      const direction = returning ? -1 : 1;
      const rows = Math.ceil(crowdCount / columns);
      walkers.forEach((walker, index) => {
        if (!walker.group.visible) return;
        const row = Math.floor(index / columns);
        const inRow = Math.min(columns, crowdCount - row * columns);
        const x = (index % columns - (inRow - 1) / 2) * 0.69;
        const delay = Math.min(0.22,row * 0.054 + (index % columns) * 0.01);
        const localProgress = T.MathUtils.clamp((crossingProgress - delay) / (1 - delay), 0, 1);
        const localPosition = crossings === 0 ? 0 : returning ? 1 - localProgress : localProgress;
        const moving = walking && localProgress > 0 && localProgress < 1;
        const stride = moving ? Math.sin(localProgress * Math.PI * 18 + index * 0.4) * 0.63 : 0;
        const queueOffset = direction * (row * 0.62 * (1 - localProgress) - (rows - 1 - row) * 0.62 * localProgress);
        walker.group.position.set(x, 0.12 + Math.abs(stride) * 0.095, 6.6 - localPosition * 13.25 + queueOffset);
        walker.group.rotation.y = returning ? Math.PI : 0;
        walker.legs.forEach((leg, limbIndex) => { leg.rotation.x = stride * (limbIndex ? 1 : -1); });
        walker.arms.forEach((arm, limbIndex) => { arm.rotation.x = stride * (limbIndex ? -0.7 : 0.7); });
      });
      lastPosition = position;
      lastWalking = walking;
      stage.dataset.walk = progress.toFixed(3);
      stage.dataset.pedestrianPosition = position.toFixed(3);
      dirty = true;
    }
    const message = `${crowdCount} مشاة · ` + (progress >= 1 ? 'اكتمل العبور' : progress > 0 ? 'يعبرون الآن' : 'على الرصيف');
    if (pedestrianHint.textContent !== message) pedestrianHint.textContent = message;
    if (running) {
      moveTraffic(dt, model.state, Number(document.getElementById('speed').value));
      dirty = true;
    }
    if (dirty && onscreen) {
      if (useEffects) composer.render();
      else renderer.render(world, camera);
      if (running || walking) recordFrame(now);
      else {
        lastRenderedAt = 0;
        fpsLabel.textContent = 'متوقف';
      }
      dirty = false;
    }
  }

  stage.hidden = false;
  updateCrowd();
  flatScene.hidden = true;
  document.body.classList.add('scene-success');
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    stage.hidden = true;
    flatScene.hidden = false;
    document.body.classList.remove('scene-success');
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    stage.hidden = false;
    flatScene.hidden = true;
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
    document.body.classList.add('scene-success');
  });
  requestAnimationFrame(frame);
})();
