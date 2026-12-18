(() => {
  'use strict';

  // =========================================================
  // Configuration & URL Customization (?to=Name)
  // =========================================================
  const params = new URLSearchParams(window.location.search);
  let recipientName = (params.get('to') || 'Quynh Anh').trim() || 'Quynh Anh';

  const canvas = document.getElementById('christmas-canvas');
  const ctx = canvas.getContext('2d', { alpha: true });

  const giftStage = document.getElementById('gift-stage');
  const giftBox = document.getElementById('gift-box');
  const ambientGlow = document.getElementById('ambient-glow') || document.querySelector('.ambient-glow');
  const codeLinesEl = document.getElementById('code-lines');
  const greetingPanel = document.getElementById('greeting-panel');
  const recipientSpan = document.getElementById('recipient-name');

  const btnMusic = document.getElementById('btn-music');
  const musicLabel = document.getElementById('music-label');
  const btnReplay = document.getElementById('btn-replay');
  const btnCustomize = document.getElementById('btn-customize');

  const modal = document.getElementById('customize-modal');
  const inputName = document.getElementById('input-name');
  const btnCancelModal = document.getElementById('btn-cancel-modal');
  const btnCopyLink = document.getElementById('btn-copy-link');
  const btnApplyName = document.getElementById('btn-apply-name');
  const copyFeedback = document.getElementById('copy-feedback');

  recipientSpan.textContent = recipientName;

  // =========================================================
  // Canvas Sizing & High-DPI Setup
  // =========================================================
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // =========================================================
  // Pre-rendered Glow Particle Sprites (Ultra-smooth 60fps)
  // =========================================================
  function createGlowSprite(innerColor, midColor, outerColor, size = 32) {
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    const c = size / 2;
    const grad = octx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.16, midColor);
    grad.addColorStop(0.45, outerColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
    return off;
  }

  const SPRITES = [
    createGlowSprite('rgba(255,255,255,1)', 'rgba(255,235,245,0.85)', 'rgba(255,180,215,0.18)'),
    createGlowSprite('rgba(255,245,250,1)', 'rgba(255,195,222,0.82)', 'rgba(255,130,185,0.18)'),
    createGlowSprite('rgba(255,235,245,1)', 'rgba(255,155,200,0.85)', 'rgba(240,85,155,0.2)'),
    createGlowSprite('rgba(255,250,252,1)', 'rgba(255,115,175,0.9)', 'rgba(255,70,150,0.24)'),
  ];

  // =========================================================
  // Code Editor Typing Script (synced to animation timeline)
  // =========================================================
  function buildCodeScript(name) {
    return [
      { num: 1, text: `Gửi ${name},`, comment: true, start: 3.8, speed: 28 },
      { num: 2, text: 'Chúc chị một mùa Giáng Sinh an lành ✨', start: 5.0, speed: 28 },
      { num: 3, text: '', start: 6.6, speed: 60 },
      { num: 4, text: 'Mong mọi điều dịu dàng và tốt đẹp nhất', start: 7.0, speed: 28 },
      { num: 5, text: 'sẽ luôn ở bên chị trong mùa đông này.', start: 8.8, speed: 28 },
      { num: 6, text: '', start: 10.6, speed: 60 },
      { num: 7, text: 'Merry Christmas ♥', comment: true, start: 11.2, speed: 28 },
    ];
  }

  let codeScript = buildCodeScript(recipientName);
  let codeRowRefs = [];

  function initCodeDOM() {
    codeScript = buildCodeScript(recipientName);
    codeLinesEl.innerHTML = '';
    codeRowRefs = codeScript.map((item) => {
      const row = document.createElement('div');
      row.className = 'code-line';
      row.style.opacity = '0';

      const numSpan = document.createElement('span');
      numSpan.className = 'line-num';
      numSpan.textContent = String(item.num);

      const contentSpan = document.createElement('span');
      contentSpan.className = 'line-content' + (item.comment ? ' is-comment' : '');

      row.appendChild(numSpan);
      row.appendChild(contentSpan);
      codeLinesEl.appendChild(row);

      return { row, contentSpan, item };
    });
  }

  const cursorEl = document.createElement('span');
  cursorEl.className = 'cursor';

  function updateCodeTyping(elapsed) {
    let activeRow = null;

    for (let i = 0; i < codeRowRefs.length; i++) {
      const ref = codeRowRefs[i];
      const { item, row, contentSpan } = ref;
      if (elapsed < item.start) {
        row.style.opacity = '0';
        contentSpan.textContent = '';
        continue;
      }

      row.style.opacity = '1';
      if (item.text.length === 0) {
        contentSpan.textContent = '';
        activeRow = contentSpan;
        continue;
      }

      const chars = Math.min(
        item.text.length,
        Math.floor((elapsed - item.start) * item.speed)
      );
      contentSpan.textContent = item.text.slice(0, chars);
      activeRow = contentSpan;
    }

    if (activeRow && cursorEl.parentNode !== activeRow) {
      activeRow.appendChild(cursorEl);
    } else if (activeRow && activeRow.lastChild !== cursorEl) {
      activeRow.appendChild(cursorEl);
    }
  }

  // =========================================================
  // Helper Math & Easing
  // =========================================================
  const TAU = Math.PI * 2;
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // Deterministic-feeling random helper
  const rand = (min, max) => min + Math.random() * (max - min);

  // =========================================================
  // 3D Scene Particle Data Structures
  // =========================================================
    const TREE_COUNT = 3000;
  const FLOOR_COUNT = 520;
  const RIBBON_COUNT = 460;
  const HEART_COUNT = 180;
  const HALO_COUNT = 75;
  const SNOW_COUNT = 180;

  let treeParticles = [];
  let floorParticles = [];
  let ribbonParticles = [];
  let heartParticles = [];
  let haloParticles = [];
  let snowParticles = [];
  let burstSparks = [];

  function generateParticles() {
    // 1. Tree Particles (phân bố đều theo diện tích hình nón để ngọn không bị dày chói)
    treeParticles = [];
    const tiers = 7.5;
    for (let i = 0; i < TREE_COUNT; i++) {
      const u = 1 - Math.pow(Math.random(), 0.58);
      const tierWave = Math.sin(u * Math.PI * tiers);
      const tierCone = 1 - u * 0.94;
      const boughFactor = 0.78 + 0.24 * Math.max(0, tierWave);

      const maxRadius = Math.max(0.025, tierCone * boughFactor);
      const isOuter = Math.random() < 0.74;
      const rNorm = isOuter ? rand(0.72, 1.04) : rand(0.1, 0.74);
      const radius = maxRadius * rNorm;
      const angle = Math.random() * TAU;

      const droop = isOuter ? -0.025 * (1 - u) * Math.max(0, tierWave) : 0;
      const treeX = Math.cos(angle) * radius;
      const treeZ = Math.sin(angle) * radius;
      const treeY = clamp(u + droop, 0.01, 1.0);

      const arm = i % 3;
      const galR = 0.12 + Math.pow(Math.random(), 0.65) * 1.45;
      const galAngle = arm * (TAU / 3) + galR * 3.1 + rand(-0.42, 0.42);
      const galX = Math.cos(galAngle) * galR;
      const galZ = Math.sin(galAngle) * galR;
      const galY = rand(-0.025, 0.045) + (1 / (1 + galR * 4)) * 0.04;

      const burstAngle = Math.random() * TAU;
      const burstDist = rand(0.01, 0.12);

      const spriteIdx =
        Math.random() < 0.3 ? 0 : Math.random() < 0.58 ? 1 : Math.random() < 0.85 ? 2 : 3;

      treeParticles.push({
        burstX: Math.cos(burstAngle) * burstDist,
        burstY: rand(0.02, 0.09),
        burstZ: Math.sin(burstAngle) * burstDist,
        galX,
        galY,
        galZ,
        galR,
        galAngle,
        treeX,
        treeY,
        treeZ,
        size: isOuter ? rand(2.2, 5.4) : rand(2.8, 6.2),
        alpha: (isOuter ? rand(0.42, 0.88) : rand(0.18, 0.45)) * (1 - u * 0.28),
        twinkleSpeed: rand(1.6, 4.4),
        twinklePhase: Math.random() * TAU,
        riseDelay: rand(0, 0.28) + u * 0.12,
        spriteIdx,
      });
    }

    // 2. Floor Stardust
    floorParticles = [];
    for (let i = 0; i < FLOOR_COUNT; i++) {
      const ringBias = Math.random() < 0.45;
      const r = ringBias
        ? rand(0.88, 1.08) * (Math.random() < 0.5 ? 0.82 : 1.18)
        : rand(0.15, 1.65);
      const angle = Math.random() * TAU;
      floorParticles.push({
        x: Math.cos(angle) * r,
        y: rand(-0.01, 0.02),
        z: Math.sin(angle) * r,
        size: rand(2.2, 5.2),
        alpha: rand(0.2, 0.62),
        twinkleSpeed: rand(1.4, 3.8),
        twinklePhase: Math.random() * TAU,
        spriteIdx: Math.random() < 0.5 ? 1 : 2,
      });
    }

    // 3. Spiral Ribbon (mảnh và sắc nét hơn)
    ribbonParticles = [];
    const turns = 4.6;
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const t = i / (RIBBON_COUNT - 1);
      const angle = t * turns * TAU;
      const r = (1 - t * 0.92) * 0.97 + 0.035;
      const jitterR = rand(-0.014, 0.014);
      const jitterY = rand(-0.01, 0.01);
      ribbonParticles.push({
        t,
        x: Math.cos(angle) * (r + jitterR),
        y: 0.03 + t * 0.95 + jitterY,
        z: Math.sin(angle) * (r + jitterR),
        size: rand(3.0, 6.2),
        alpha: rand(0.45, 0.85) * (1 - t * 0.25),
        twinklePhase: Math.random() * TAU,
        spriteIdx: Math.random() < 0.2 ? 0 : 3,
      });
    }

    // 4. Heart Tip (nâng cao hơn ngọn cây, ưu tiên viền rõ nét)
    heartParticles = [];
    for (let i = 0; i < HEART_COUNT; i++) {
      const t = (i / HEART_COUNT) * TAU;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy =
        13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const isOutline = Math.random() < 0.86;
      const fill = isOutline ? rand(0.95, 1.03) : rand(0.42, 0.88);
      heartParticles.push({
        x: (hx / 16) * 0.12 * fill,
        y: 1.135 + (hy / 16) * 0.12 * fill,
        z: rand(-0.014, 0.014),
        scatterX: rand(-0.35, 0.35),
        scatterY: rand(0.92, 1.38),
        scatterZ: rand(-0.35, 0.35),
        size: isOutline ? rand(2.4, 4.8) : rand(2.0, 3.8),
        alpha: isOutline ? rand(0.55, 0.92) : rand(0.22, 0.48),
        twinklePhase: Math.random() * TAU,
        spriteIdx: Math.random() < 0.25 ? 0 : 3,
      });
    }

    // 5. Halo Ring (vòng mảnh phía trên trái tim)
    haloParticles = [];
    for (let i = 0; i < HALO_COUNT; i++) {
      const a = (i / HALO_COUNT) * TAU;
      haloParticles.push({
        x: Math.cos(a) * 0.165,
        y: 1.18 + Math.sin(a) * 0.02,
        z: Math.sin(a) * 0.165,
        size: rand(1.8, 3.6),
        alpha: rand(0.3, 0.65),
        twinklePhase: Math.random() * TAU,
        spriteIdx: 1,
      });
    }

    // 6. Ambient Snow
    snowParticles = [];
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowParticles.push({
        x: rand(-0.1, 1.1),
        y: rand(0, 1),
        z: rand(0.3, 1.0),
        speedY: rand(0.012, 0.045),
        drift: rand(-0.012, 0.012),
        size: rand(2.0, 5.2),
        alpha: rand(0.2, 0.68),
        phase: Math.random() * TAU,
        spriteIdx: Math.random() < 0.65 ? 0 : 1,
      });
    }

    // 7. Opening Burst Sparks
    burstSparks = [];
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * TAU;
      const spd = rand(0.25, 1.25);
      burstSparks.push({
        vx: Math.cos(a) * spd,
        vy: rand(0.35, 1.4),
        vz: Math.sin(a) * spd,
        size: rand(2.5, 6.0),
        life: rand(0.6, 1.5),
        spriteIdx: Math.random() < 0.5 ? 0 : 3,
      });
    }
  }

  generateParticles();

  // =========================================================
  // 3D Camera Projection Helper
  // =========================================================
  function getLayoutMetrics() {
    const isMobile = width <= 900;
    const centerX = width * 0.5;
    const baseY = isMobile ? height * 0.66 : height * 0.81;
    const treeHeight = isMobile
      ? Math.min(height * 0.42, width * 0.78, 350)
      : Math.min(height * 0.58, 490);
    const treeRadius = treeHeight * 0.48;
    const fov = 920;
    const camDist = 960;
    return { centerX, baseY, treeHeight, treeRadius, fov, camDist, isMobile };
  }

  function project3D(nx, ny, nz, rotY, metrics) {
    const wx = nx * metrics.treeRadius;
    const wy = -ny * metrics.treeHeight;
    const wz = nz * metrics.treeRadius;

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const rx = wx * cosR - wz * sinR;
    const rz = wx * sinR + wz * cosR;

    // Slight downward tilt (12 deg) so spiral galaxy & rings look 3D
    const tilt = 0.21;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const ty = wy * cosT - rz * sinT;
    const tz = wy * sinT + rz * cosT;

    const depth = metrics.camDist + tz;
    if (depth <= 80) return null;
    const scale = metrics.fov / depth;

    return {
      sx: metrics.centerX + rx * scale,
      sy: metrics.baseY + ty * scale,
      scale,
      depth,
    };
  }

  // Draw tiny glowing gift box at the foot of the tree (seen in video 00:05+)
    // Draw gift box in the bottom-left corner
    // Draw colorful cluster of gift boxes in the bottom-left corner
  function drawMiniBaseGift(alpha, metrics) {
    if (alpha <= 0.01) return;

    const scale = metrics.isMobile ? 0.62 : 1;
    const baseX = metrics.isMobile ? 52 : Math.max(82, width * 0.075);
    const baseY = metrics.isMobile ? height - 42 : height - Math.max(58, height * 0.085);

    const gifts = [
      // Hộp sau trái: Đỏ + nơ vàng
      {
        dx: -30, dy: -10, w: 46, h: 40, rot: -0.06,
        bodyTop: '#ff6473', bodyBot: '#b31b31',
        lidTop: '#ff8591', lidBot: '#cf273f',
        ribbon: '#ffd978', bow: '#ffe699',
      },
      // Hộp sau giữa: Xanh lá + nơ đỏ
      {
        dx: 12, dy: -14, w: 40, h: 44, rot: 0.05,
        bodyTop: '#52d699', bodyBot: '#18784c',
        lidTop: '#75e8b2', lidBot: '#21945f',
        ribbon: '#ff6b84', bow: '#ff8ca0',
      },
      // Hộp sau phải: Xanh dương + nơ trắng bạc
      {
        dx: 52, dy: -4, w: 38, h: 32, rot: 0.08,
        bodyTop: '#61bcff', bodyBot: '#1d5ca6',
        lidTop: '#8ad0ff', lidBot: '#2c72c2',
        ribbon: '#f2f7ff', bow: '#ffffff',
      },
      // Hộp trước trái: Hồng phấn + nơ hồng đậm
      {
        dx: -8, dy: 8, w: 44, h: 34, rot: -0.03,
        bodyTop: '#fff5f8', bodyBot: '#e3b8cd',
        lidTop: '#ffffff', lidBot: '#f0cde0',
        ribbon: '#ff70a6', bow: '#ff8db8',
      },
      // Hộp trước phải: Vàng kem + nơ hồng
      {
        dx: 34, dy: 12, w: 32, h: 26, rot: 0.06,
        bodyTop: '#ffe38f', bodyBot: '#cf9627',
        lidTop: '#fff1bd', lidBot: '#e3aa3b',
        ribbon: '#ff6ea3', bow: '#ff8cb6',
      },
    ];

    ctx.save();
    ctx.globalAlpha = alpha;

    // Ánh sáng tỏa nhẹ phía sau cả cụm quà
    const clusterGlow = ctx.createRadialGradient(baseX + 10 * scale, baseY, 8, baseX + 10 * scale, baseY, 105 * scale);
    clusterGlow.addColorStop(0, 'rgba(255, 200, 228, 0.28)');
    clusterGlow.addColorStop(1, 'rgba(255, 130, 185, 0)');
    ctx.fillStyle = clusterGlow;
    ctx.beginPath();
    ctx.arc(baseX + 10 * scale, baseY, 105 * scale, 0, TAU);
    ctx.fill();

    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i];
      const w = g.w * scale;
      const h = g.h * scale;

      ctx.save();
      ctx.translate(baseX + g.dx * scale, baseY + g.dy * scale);
      ctx.rotate(g.rot);

      // Bóng đổ nhẹ để các hộp chồng lên nhau có chiều sâu
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(-w / 2 + 2 * scale, -h / 2 + 3 * scale, w, h);

      // Thân hộp
      const bodyGrad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      bodyGrad.addColorStop(0, g.bodyTop);
      bodyGrad.addColorStop(1, g.bodyBot);
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(-w / 2, -h / 2, w, h);

      // Ruy băng dọc & ngang
      ctx.fillStyle = g.ribbon;
      ctx.fillRect(-w * 0.11, -h / 2, w * 0.22, h);
      ctx.fillRect(-w / 2, -h * 0.04, w, h * 0.18);

      // Nắp hộp
      const lidW = w + 5 * scale;
      const lidH = h * 0.28;
      const lidY = -h / 2 - lidH * 0.45;
      const lidGrad = ctx.createLinearGradient(-lidW / 2, lidY, lidW / 2, lidY + lidH);
      lidGrad.addColorStop(0, g.lidTop);
      lidGrad.addColorStop(1, g.lidBot);
      ctx.fillStyle = lidGrad;
      ctx.fillRect(-lidW / 2, lidY, lidW, lidH);

      // Ruy băng trên nắp
      ctx.fillStyle = g.ribbon;
      ctx.fillRect(-w * 0.12, lidY, w * 0.24, lidH);

      // Nơ trên nắp hộp
      const bowY = lidY - 3.5 * scale;
      const bowRx = Math.max(4.5, w * 0.14);
      const bowRy = Math.max(3, h * 0.11);
      ctx.strokeStyle = g.bow;
      ctx.lineWidth = 2.2 * scale;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';

      ctx.beginPath();
      ctx.ellipse(-bowRx, bowY, bowRx, bowRy, -0.35, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(bowRx, bowY, bowRx, bowRy, 0.35, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = g.ribbon;
      ctx.beginPath();
      ctx.arc(0, bowY + 0.8 * scale, 3 * scale, 0, TAU);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================
  // Animation State & Timeline
  // =========================================================
    let hasStarted = false;
  let startTime = performance.now();
  let lastFrameTime = startTime;
  let greetingShown = false;
  let giftOpenedFlag = false;
  let giftHiddenFlag = false;

  function resetSequence() {
    hasStarted = false;
    startTime = performance.now();
    lastFrameTime = startTime;
    greetingShown = false;
    giftOpenedFlag = false;
    giftHiddenFlag = false;

    giftStage.classList.remove('hidden-stage', 'opened-hint');
    giftBox.classList.remove('opened', 'opening');
    ambientGlow.classList.remove('active');
    greetingPanel.classList.remove('visible');
    initCodeDOM();
    generateParticles();
  }

  initCodeDOM();

  function openGiftAndStart() {
    if (hasStarted) return;
    hasStarted = true;
    startTime = performance.now() - 1150;
    giftStage.classList.add('opened-hint');
    if (typeof startMusic === 'function') {
      startMusic();
    }
  }

  giftBox.addEventListener('click', openGiftAndStart);
  giftBox.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openGiftAndStart();
    }
  });

  // =========================================================
  // Main 60fps Render Loop
  // =========================================================
  function render(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    // Chưa bấm hộp quà -> chỉ giữ bầu trời sao nhẹ xung quanh hộp quà
    if (!hasStarted) {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < snowParticles.length; i++) {
        const s = snowParticles[i];
        s.y += s.speedY * dt;
        s.x += (s.drift + Math.sin(now * 0.0007 + s.phase) * 0.006) * dt;
        if (s.y > 1.05) { s.y = -0.05; s.x = Math.random(); }
        if (s.x < -0.05) s.x = 1.05;
        if (s.x > 1.05) s.x = -0.05;

        const twinkle = 0.55 + 0.45 * Math.sin(now * 0.0022 + s.phase);
        const sx = s.x * width;
        const sy = s.y * height;
        const sz = s.size * s.z;
        ctx.globalAlpha = s.alpha * twinkle * 0.65;
        ctx.drawImage(SPRITES[s.spriteIdx], sx - sz, sy - sz, sz * 2, sz * 2);
      }
      ctx.restore();
      requestAnimationFrame(render);
      return;
    }

    const elapsed = (now - startTime) / 1000;

    // Update code typing overlay
    updateCodeTyping(elapsed);

    // Trigger Gift Box DOM sequence
    if (elapsed >= 1.15 && !giftBox.classList.contains('opening')) {
      giftBox.classList.add('opening');
    }
    if (elapsed >= 1.55 && !giftOpenedFlag) {
      giftOpenedFlag = true;
      giftBox.classList.add('opened');
    }
    if (elapsed >= 2.25 && !giftHiddenFlag) {
      giftHiddenFlag = true;
      giftStage.classList.add('hidden-stage');
      ambientGlow.classList.add('active');
    }

    // Trigger Greeting Reveal
    if (elapsed >= 1.8 && !greetingShown) {
      greetingShown = true;
      greetingPanel.classList.add('visible');
    }

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    const metrics = getLayoutMetrics();
    // -----------------------------------------------------
    // 1. Background Twinkling Snow / Starfield
    // -----------------------------------------------------
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < snowParticles.length; i++) {
      const s = snowParticles[i];
      s.y += s.speedY * dt;
      s.x += (s.drift + Math.sin(elapsed * 0.7 + s.phase) * 0.006) * dt;
      if (s.y > 1.05) {
        s.y = -0.05;
        s.x = Math.random();
      }
      if (s.x < -0.05) s.x = 1.05;
      if (s.x > 1.05) s.x = -0.05;

      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 2.2 + s.phase);
      const sx = s.x * width;
      const sy = s.y * height;
      const sz = s.size * s.z;
      ctx.globalAlpha = s.alpha * twinkle * smoothstep(1.2, 3.2, elapsed);
      ctx.drawImage(SPRITES[s.spriteIdx], sx - sz, sy - sz, sz * 2, sz * 2);
    }

    // -----------------------------------------------------
    // 2. Opening Burst Sparks (1.55s -> 3.1s)
    // -----------------------------------------------------
    if (elapsed >= 1.55 && elapsed <= 3.3) {
      const bt = elapsed - 1.55;
      for (let i = 0; i < burstSparks.length; i++) {
        const sp = burstSparks[i];
        if (bt > sp.life) continue;
        const fade = 1 - bt / sp.life;
        const px = sp.vx * bt;
        const py = sp.vy * bt - 0.35 * bt * bt + 0.05;
        const pz = sp.vz * bt;
        const p = project3D(px, py, pz, elapsed * 0.5, metrics);
        if (!p) continue;
        const sz = sp.size * p.scale * fade;
        ctx.globalAlpha = fade * 0.9;
        ctx.drawImage(SPRITES[sp.spriteIdx], p.sx - sz, p.sy - sz, sz * 2, sz * 2);
      }
    }

    // -----------------------------------------------------
    // 3. Floor Stardust & Soft Glow Rings (appears 2.4s+)
    // -----------------------------------------------------
    const floorAlpha = smoothstep(2.3, 5.2, elapsed);
    const baseRot = elapsed * 0.36;
    if (floorAlpha > 0.01) {
      for (let i = 0; i < floorParticles.length; i++) {
        const fp = floorParticles[i];
        const p = project3D(fp.x, fp.y, fp.z, baseRot * 0.45, metrics);
        if (!p) continue;
        const tw = 0.6 + 0.4 * Math.sin(elapsed * fp.twinkleSpeed + fp.twinklePhase);
        const sz = fp.size * p.scale;
        ctx.globalAlpha = fp.alpha * floorAlpha * tw;
        ctx.drawImage(SPRITES[fp.spriteIdx], p.sx - sz, p.sy - sz, sz * 2, sz * 2);
      }
    }

    // -----------------------------------------------------
    // 4. Main Particles: Burst -> Spiral Galaxy -> Pine Tree
    // -----------------------------------------------------
    const galaxyAppear = smoothstep(1.65, 2.55, elapsed);
    const swirlAngle = (elapsed - 1.7) * 1.45;
    const gatherStart = 4.65;
    const gatherEnd = 7.45;

    if (galaxyAppear > 0.01) {
      for (let i = 0; i < treeParticles.length; i++) {
        const pt = treeParticles[i];

        // Phase A: Burst -> Galaxy Spiral
        const galMix = easeOutCubic((elapsed - 1.65) / 1.15);
        const gx = lerp(pt.burstX, pt.galX, galMix);
        const gy = lerp(pt.burstY, pt.galY, galMix);
        const gz = lerp(pt.burstZ, pt.galZ, galMix);

        // Spin galaxy smoothly
        const spin = swirlAngle * (1.25 - clamp(pt.galR * 0.4, 0, 0.8));
        const cosS = Math.cos(spin);
        const sinS = Math.sin(spin);
        const sgx = gx * cosS - gz * sinS;
        const sgz = gx * sinS + gz * cosS;

        // Phase B: Galaxy -> Tree Morph (with spiral lift!)
        const localT = clamp(
          (elapsed - (gatherStart + pt.riseDelay)) / (gatherEnd - gatherStart - 0.35),
          0,
          1
        );
        const formMix = easeInOutCubic(localT);

        // Add subtle tornado twist mid-flight
        const midTwist = Math.sin(formMix * Math.PI) * 1.65;
        const mx = lerp(sgx, pt.treeX, formMix);
        const my = lerp(gy, pt.treeY, formMix);
        const mz = lerp(sgz, pt.treeZ, formMix);

        const cosM = Math.cos(midTwist);
        const sinM = Math.sin(midTwist);
        const fx = mx * cosM - mz * sinM;
        const fz = mx * sinM + mz * cosM;

        const rot = formMix > 0.5 ? baseRot : baseRot * 0.3;
        const p = project3D(fx, my, fz, rot, metrics);
        if (!p) continue;

        const tw = 0.68 + 0.32 * Math.sin(elapsed * pt.twinkleSpeed + pt.twinklePhase);
        const sz = pt.size * p.scale * (0.85 + 0.25 * tw);
        ctx.globalAlpha = pt.alpha * galaxyAppear * tw;
        ctx.drawImage(SPRITES[pt.spriteIdx], p.sx - sz, p.sy - sz, sz * 2, sz * 2);
      }
    }

    // -----------------------------------------------------
    // 5. Spiral Ribbon Tracing Up the Tree (7.65s -> 9.8s+)
    // -----------------------------------------------------
    const ribbonProgress = smoothstep(7.65, 9.85, elapsed);
    if (ribbonProgress > 0.005) {
      for (let i = 0; i < ribbonParticles.length; i++) {
        const rb = ribbonParticles[i];
        if (rb.t > ribbonProgress) break;

        const headBoost = clamp(1 - Math.abs(ribbonProgress - rb.t) * 12, 0, 1);
        const p = project3D(rb.x, rb.y, rb.z, baseRot, metrics);
        if (!p) continue;

        const tw = 0.78 + 0.22 * Math.sin(elapsed * 4 + rb.twinklePhase);
        const sz = rb.size * p.scale * (1 + headBoost * 0.75);
        ctx.globalAlpha = clamp(rb.alpha * tw + headBoost * 0.3, 0, 1);
        ctx.drawImage(
          SPRITES[headBoost > 0.35 ? 0 : rb.spriteIdx],
          p.sx - sz,
          p.sy - sz,
          sz * 2,
          sz * 2
        );
      }
    }

    // -----------------------------------------------------
    // 6. Heart Tip & Halo Ring (9.8s+)
    // -----------------------------------------------------
    const heartMix = easeOutCubic((elapsed - 9.85) / 1.3);
    const heartAlpha = smoothstep(9.75, 10.6, elapsed);
    if (heartAlpha > 0.01) {
      const heartPulse = 1 + 0.055 * Math.sin(elapsed * 3.2);
      const heartRot = elapsed * 0.75;

      for (let i = 0; i < heartParticles.length; i++) {
        const hp = heartParticles[i];
        const hx = lerp(hp.scatterX, hp.x * heartPulse, heartMix);
        const hy = lerp(hp.scatterY, 1.135 + (hp.y - 1.135) * heartPulse, heartMix);
        const hz = lerp(hp.scatterZ, hp.z * heartPulse, heartMix);

        const p = project3D(hx, hy, hz, heartRot, metrics);
        if (!p) continue;
        const tw = 0.75 + 0.25 * Math.sin(elapsed * 3.6 + hp.twinklePhase);
        const sz = hp.size * p.scale;
        ctx.globalAlpha = hp.alpha * heartAlpha * tw;
        ctx.drawImage(SPRITES[hp.spriteIdx], p.sx - sz, p.sy - sz, sz * 2, sz * 2);
      }

      // Halo ring above heart
      const haloAlpha = smoothstep(10.4, 11.4, elapsed);
      if (haloAlpha > 0.01) {
        for (let i = 0; i < haloParticles.length; i++) {
          const hl = haloParticles[i];
          const p = project3D(hl.x, hl.y, hl.z, -elapsed * 0.9, metrics);
          if (!p) continue;
          const sz = hl.size * p.scale;
          ctx.globalAlpha = hl.alpha * haloAlpha * 0.75;
          ctx.drawImage(SPRITES[hl.spriteIdx], p.sx - sz, p.sy - sz, sz * 2, sz * 2);
        }
      }
    }

    ctx.restore();

    // Draw mini gift box under the formed tree
    const miniGiftAlpha = smoothstep(5.8, 7.2, elapsed);
    drawMiniBaseGift(miniGiftAlpha, metrics);

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);

  // =========================================================
  // =========================================================
  // Background Music (nhac.mp3 + Auto-play)
  // =========================================================
  const bgMusic = document.getElementById('bg-music');
  let isMusicPlaying = false;

  function removeUnlockListeners() {
    window.removeEventListener('pointerdown', unlockAudioOnFirstTouch);
    window.removeEventListener('keydown', unlockAudioOnFirstTouch);
  }

  function setMusicUI(playing) {
    isMusicPlaying = playing;
    if (playing) {
      btnMusic.classList.add('active');
      musicLabel.textContent = 'Tắt nhạc';
      removeUnlockListeners();
    } else {
      btnMusic.classList.remove('active');
      musicLabel.textContent = 'Bật nhạc';
    }
  }

  async function startMusic() {
    if (!bgMusic || isMusicPlaying) return;
    try {
      await bgMusic.play();
      setMusicUI(true);
    } catch {
      setMusicUI(false);
    }
  }

  function toggleMusic() {
    if (!bgMusic) return;
    removeUnlockListeners();
    if (isMusicPlaying) {
      bgMusic.pause();
      setMusicUI(false);
    } else {
      startMusic();
    }
  }

  function unlockAudioOnFirstTouch(e) {
    if (e.target && e.target.closest && e.target.closest('#btn-music')) return;
    if (!isMusicPlaying) {
      startMusic();
    }
  }

  btnMusic.addEventListener('click', toggleMusic);

  btnReplay.addEventListener('click', resetSequence);

  // =========================================================
  // Customize Name Modal & Share Link
  // =========================================================
  function openModal() {
    inputName.value = recipientName;
    copyFeedback.textContent = '';
    modal.classList.remove('hidden');
    setTimeout(() => inputName.focus(), 40);
  }

  function closeModal() {
    modal.classList.add('hidden');
  }

  function applyRecipientName(newName) {
    const clean = newName.trim();
    if (!clean) return;
    recipientName = clean;
    recipientSpan.textContent = recipientName;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('to', recipientName);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history errors when opened via file://
    }

    resetSequence();
  }

  btnCustomize.addEventListener('click', openModal);
  btnCancelModal.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  btnApplyName.addEventListener('click', () => {
    applyRecipientName(inputName.value || 'Quynh Anh');
    closeModal();
  });

  inputName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      applyRecipientName(inputName.value || 'Quynh Anh');
      closeModal();
    } else if (e.key === 'Escape') {
      closeModal();
    }
  });

  btnCopyLink.addEventListener('click', async () => {
    const clean = (inputName.value || recipientName).trim() || 'Quynh Anh';
    const url = new URL(window.location.href);
    url.searchParams.set('to', clean);
    try {
      await navigator.clipboard.writeText(url.toString());
      copyFeedback.textContent = 'Đã sao chép đường link!';
    } catch {
      copyFeedback.textContent = url.toString();
    }
  });
})();
