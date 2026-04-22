/* ============================================================
   HYDRO WATCH — Application Logic
   3D Globe, Charts, Data Simulation, Animations
   ============================================================ */

(function () {
  'use strict';

  // ─── Utility Helpers ───
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => Math.random() * (max - min) + min;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // ─── Live Clock ───
  function updateClock() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    $('#liveTime').textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    $('#liveDate').textContent = now.toISOString().split('T')[0];
    const offset = -now.getTimezoneOffset();
    const sign = offset >= 0 ? '+' : '-';
    const hrs = pad(Math.floor(Math.abs(offset) / 60));
    const mins = pad(Math.abs(offset) % 60);
    $('#liveUTC').textContent = `UTC${sign}${hrs}:${mins}`;
  }
  setInterval(updateClock, 1000);
  updateClock();

  // ─── Ambient Particles ───
  function initParticles() {
    const container = $('#particleField');
    if (!container) return;
    for (let i = 0; i < 50; i++) {
      const p = document.createElement('div');
      p.style.cssText = `
        position:absolute;
        width:${rand(1, 3)}px;
        height:${rand(1, 3)}px;
        background:rgba(0,240,255,${rand(0.05, 0.2)});
        border-radius:50%;
        left:${rand(0, 100)}%;
        top:${rand(0, 100)}%;
        animation: particleFloat ${rand(15, 40)}s linear infinite;
        animation-delay: -${rand(0, 20)}s;
      `;
      container.appendChild(p);
    }
    // Inject keyframes
    const style = document.createElement('style');
    style.textContent = `
      @keyframes particleFloat {
        0% { transform: translateY(0) translateX(0); opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { transform: translateY(-100vh) translateX(${rand(-100, 100)}px); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
  initParticles();

  // ─── Sparkline Mini Charts (Metric Cards) ───
  function drawSparkline(containerId, color, data) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let canvas = container.querySelector('canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      container.appendChild(canvas);
    }
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    ctx.clearRect(0, 0, w, h);

    // Gradient fill
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, color + '33');
    grad.addColorStop(1, 'transparent');

    ctx.beginPath();
    ctx.moveTo(0, h);
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * h * 0.85 - 2;
      if (i === 0) ctx.lineTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * h * 0.85 - 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Generate random sparkline data
  function genSparkData(len, base, variance) {
    const data = [];
    let v = base;
    for (let i = 0; i < len; i++) {
      v += rand(-variance, variance);
      data.push(v);
    }
    return data;
  }

  function updateSparklines() {
    drawSparkline('sparkSST', '#00f0ff', genSparkData(20, 24, 0.3));
    drawSparkline('sparkSalinity', '#0affb0', genSparkData(20, 35, 0.1));
    drawSparkline('sparkWave', '#00f0ff', genSparkData(20, 2.4, 0.2));
    drawSparkline('sparkCurrent', '#0affb0', genSparkData(20, 1.8, 0.3));
  }
  updateSparklines();

  // ─── Chlorophyll Time-Series Chart ───
  function drawChlorophyllChart() {
    const canvas = document.getElementById('canvasChlorophyll');
    if (!canvas) return;
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    // Generate data
    const points = 48;
    const chloroData = [];
    const oxygenData = [];
    let cv = 2.5, ov = 7.2;
    for (let i = 0; i < points; i++) {
      cv = clamp(cv + rand(-0.3, 0.3), 0.5, 5);
      ov = clamp(ov + rand(-0.2, 0.2), 5, 9);
      chloroData.push(cv);
      oxygenData.push(ov);
    }

    // Grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const y = (i / 5) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 8; i++) {
      const x = (i / 8) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Time labels
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(74, 106, 128, 0.8)';
    const timeLabels = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00', '24:00'];
    timeLabels.forEach((label, i) => {
      const x = (i / 8) * w;
      ctx.fillText(label, x - 12, h - 4);
    });

    function drawLine(data, color, maxVal) {
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, color + '22');
      gradient.addColorStop(1, 'transparent');

      // Fill area
      ctx.beginPath();
      ctx.moveTo(0, h);
      data.forEach((v, i) => {
        const x = (i / (data.length - 1)) * w;
        const y = h - (v / maxVal) * h * 0.85 - 10;
        ctx.lineTo(x, y);
      });
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // Stroke
      ctx.beginPath();
      data.forEach((v, i) => {
        const x = (i / (data.length - 1)) * w;
        const y = h - (v / maxVal) * h * 0.85 - 10;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Dots on last 3 points
      for (let i = data.length - 3; i < data.length; i++) {
        const x = (i / (data.length - 1)) * w;
        const y = h - (data[i] / maxVal) * h * 0.85 - 10;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    drawLine(chloroData, '#0affb0', 6);
    drawLine(oxygenData, '#00f0ff', 10);
  }

  // ─── Pressure Chart ───
  function drawPressureChart() {
    const canvas = document.getElementById('canvasPressure');
    if (!canvas) return;
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    const points = 40;
    const data = [];
    let pv = 1013;
    for (let i = 0; i < points; i++) {
      pv = clamp(pv + rand(-2, 2), 995, 1030);
      data.push(pv);
    }

    // Grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = (i / 4) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Bar chart style
    const barW = w / points - 2;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    data.forEach((v, i) => {
      const x = (i / points) * w + 1;
      const barH = ((v - min) / range) * h * 0.75 + 4;
      const y = h - barH;

      const grad = ctx.createLinearGradient(x, y, x, h);
      grad.addColorStop(0, '#00f0ff44');
      grad.addColorStop(1, '#00f0ff08');

      ctx.fillStyle = grad;
      ctx.fillRect(x, y, barW, barH);

      // Top glow
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 4;
      ctx.fillRect(x, y, barW, 1.5);
      ctx.shadowBlur = 0;
    });
  }

  // ─── Cyclone Tracker Map ───
  function drawCycloneMap() {
    const canvas = document.getElementById('canvasCyclone');
    if (!canvas) return;
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    // Background land masses (simplified)
    ctx.fillStyle = 'rgba(10, 26, 46, 0.8)';
    ctx.fillRect(0, 0, w, h);

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.04)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 12; i++) {
      const x = (i / 12) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const y = (i / 8) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Simplified coastline (India western coast)
    ctx.beginPath();
    ctx.moveTo(w * 0.75, 0);
    ctx.lineTo(w * 0.72, h * 0.15);
    ctx.lineTo(w * 0.78, h * 0.25);
    ctx.lineTo(w * 0.74, h * 0.35);
    ctx.lineTo(w * 0.7, h * 0.5);
    ctx.lineTo(w * 0.65, h * 0.65);
    ctx.lineTo(w * 0.68, h * 0.75);
    ctx.lineTo(w * 0.72, h * 0.85);
    ctx.lineTo(w * 0.78, h * 0.95);
    ctx.lineTo(w, h);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 40, 65, 0.6)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cyclone path — historical (solid)
    const pathPoints = [
      { x: w * 0.15, y: h * 0.8 },
      { x: w * 0.22, y: h * 0.72 },
      { x: w * 0.28, y: h * 0.63 },
      { x: w * 0.33, y: h * 0.55 },
      { x: w * 0.38, y: h * 0.48 },
      { x: w * 0.42, y: h * 0.42 },
    ];

    // Historical path
    ctx.beginPath();
    pathPoints.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ff6b6b';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Historical dots
    pathPoints.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b6b';
      ctx.fill();
    });

    // Current position (larger pulsing dot)
    const cur = pathPoints[pathPoints.length - 1];

    // Danger radius
    ctx.beginPath();
    ctx.arc(cur.x, cur.y, 30, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 107, 107, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cur.x, cur.y, 50, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 107, 107, 0.03)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.1)';
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // AI Predicted path (dashed)
    const predictedPoints = [
      { x: w * 0.42, y: h * 0.42 },
      { x: w * 0.48, y: h * 0.35 },
      { x: w * 0.54, y: h * 0.28 },
      { x: w * 0.58, y: h * 0.22 },
      { x: w * 0.63, y: h * 0.18 },
    ];

    ctx.beginPath();
    predictedPoints.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#ff9f43';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.shadowColor = '#ff9f43';
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);

    // Predicted uncertainty cone
    ctx.beginPath();
    ctx.moveTo(cur.x, cur.y);
    const lastPred = predictedPoints[predictedPoints.length - 1];
    const spread = 40;
    ctx.lineTo(lastPred.x - spread, lastPred.y - spread * 0.3);
    ctx.lineTo(lastPred.x + spread * 0.5, lastPred.y + spread * 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 159, 67, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 159, 67, 0.12)';
    ctx.lineWidth = 0.5;
    ctx.setLineDash([2, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Predicted dots
    predictedPoints.forEach((p, i) => {
      if (i === 0) return;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9f43';
      ctx.fill();
    });

    // Current position big dot
    ctx.beginPath();
    ctx.arc(cur.x, cur.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ff6b6b';
    ctx.shadowColor = '#ff6b6b';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(cur.x, cur.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Labels
    ctx.font = '8px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(255, 159, 67, 0.7)';
    ctx.fillText('AI PREDICTED', predictedPoints[2].x + 8, predictedPoints[2].y - 4);
    ctx.fillStyle = 'rgba(255, 107, 107, 0.7)';
    ctx.fillText('OBSERVED', pathPoints[1].x + 8, pathPoints[1].y - 6);

    // Coordinate labels
    ctx.font = '7px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(74, 106, 128, 0.5)';
    ctx.fillText('10°N', 4, h * 0.8);
    ctx.fillText('15°N', 4, h * 0.5);
    ctx.fillText('20°N', 4, h * 0.2);
    ctx.fillText('65°E', w * 0.2, h - 4);
    ctx.fillText('70°E', w * 0.5, h - 4);
    ctx.fillText('75°E', w * 0.75, h - 4);
  }

  // ─── Ocean Health Gauge ───
  function drawHealthGauge() {
    const canvas = document.getElementById('canvasHealth');
    if (!canvas) return;
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    const cx = w / 2;
    const cy = h * 0.6;
    const r = Math.min(w, h) * 0.4;
    const startAngle = Math.PI * 0.8;
    const endAngle = Math.PI * 2.2;
    const value = 0.78;

    // Background arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Value arc
    const valueAngle = startAngle + (endAngle - startAngle) * value;
    const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    grad.addColorStop(0, '#ff6b6b');
    grad.addColorStop(0.3, '#ff9f43');
    grad.addColorStop(0.6, '#ffd93d');
    grad.addColorStop(0.8, '#0affb0');
    grad.addColorStop(1, '#00f0ff');

    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, valueAngle);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#0affb0';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Tick marks
    for (let i = 0; i <= 10; i++) {
      const angle = startAngle + (endAngle - startAngle) * (i / 10);
      const innerR = r - 12;
      const outerR = r + 8;
      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * outerR;
      const y2 = cy + Math.sin(angle) * outerR;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = i <= value * 10 ? 'rgba(10, 255, 176, 0.3)' : 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = i % 5 === 0 ? 2 : 0.5;
      ctx.stroke();
    }
  }

  // ─── 3D Globe (Three.js) ───
  let globe = null;
  function initGlobe() {
    const canvas = document.getElementById('globeCanvas');
    if (!canvas || typeof THREE === 'undefined') return;

    const wrapper = canvas.parentElement;
    const wrapRect = wrapper.getBoundingClientRect();
    const width = wrapRect.width;
    const height = wrapRect.height;

    // Scene
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 3.2;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    // Earth sphere
    const earthGeometry = new THREE.SphereGeometry(1, 64, 64);

    // Create procedural earth texture
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 1024;
    texCanvas.height = 512;
    const texCtx = texCanvas.getContext('2d');
    createEarthTexture(texCtx, 1024, 512);
    const earthTexture = new THREE.CanvasTexture(texCanvas);

    const earthMaterial = new THREE.MeshPhongMaterial({
      map: earthTexture,
      transparent: false,
      shininess: 15,
    });
    const earth = new THREE.Mesh(earthGeometry, earthMaterial);
    scene.add(earth);

    // SST Heatmap overlay
    const heatCanvas = document.createElement('canvas');
    heatCanvas.width = 512;
    heatCanvas.height = 256;
    const heatCtx = heatCanvas.getContext('2d');
    createSSTHeatmap(heatCtx, 512, 256);
    const heatTexture = new THREE.CanvasTexture(heatCanvas);

    const heatGeo = new THREE.SphereGeometry(1.005, 64, 64);
    const heatMat = new THREE.MeshBasicMaterial({
      map: heatTexture,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });
    const heatSphere = new THREE.Mesh(heatGeo, heatMat);
    scene.add(heatSphere);

    // Atmosphere glow
    const atmosGeo = new THREE.SphereGeometry(1.12, 64, 64);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5);
          gl_FragColor = vec4(0.0, 0.94, 1.0, intensity * 0.4);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
    });
    const atmosphere = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosphere);

    // Grid lines (latitude/longitude)
    const gridMaterial = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.06 });
    for (let lat = -60; lat <= 60; lat += 30) {
      const phi = (90 - lat) * (Math.PI / 180);
      const points = [];
      for (let lon = 0; lon <= 360; lon += 5) {
        const theta = lon * (Math.PI / 180);
        points.push(new THREE.Vector3(
          1.008 * Math.sin(phi) * Math.cos(theta),
          1.008 * Math.cos(phi),
          1.008 * Math.sin(phi) * Math.sin(theta)
        ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const line = new THREE.Line(geo, gridMaterial);
      scene.add(line);
    }
    for (let lon = 0; lon < 360; lon += 30) {
      const theta = lon * (Math.PI / 180);
      const points = [];
      for (let lat = -90; lat <= 90; lat += 5) {
        const phi = (90 - lat) * (Math.PI / 180);
        points.push(new THREE.Vector3(
          1.008 * Math.sin(phi) * Math.cos(theta),
          1.008 * Math.cos(phi),
          1.008 * Math.sin(phi) * Math.sin(theta)
        ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const line = new THREE.Line(geo, gridMaterial);
      scene.add(line);
    }

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x334455, 0.8);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffeedd, 1.2);
    sunLight.position.set(5, 3, 5);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x00f0ff, 0.3);
    rimLight.position.set(-3, 0, -3);
    scene.add(rimLight);

    // Orbital points (satellite dots)
    const satDots = [];
    for (let i = 0; i < 5; i++) {
      const dotGeo = new THREE.SphereGeometry(0.015, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0x0affb0 });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.userData = {
        angle: rand(0, Math.PI * 2),
        speed: rand(0.003, 0.008),
        inclination: rand(0.3, 1.2),
        radius: rand(1.3, 1.5),
      };
      scene.add(dot);
      satDots.push(dot);
    }

    // Mouse interaction
    let mouseX = 0, mouseY = 0;
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotVel = { x: 0, y: 0 };

    wrapper.addEventListener('mousedown', (e) => {
      isDragging = true;
      prevMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (isDragging) {
        const dx = e.clientX - prevMouse.x;
        const dy = e.clientY - prevMouse.y;
        rotVel.x += dy * 0.002;
        rotVel.y += dx * 0.002;
        prevMouse = { x: e.clientX, y: e.clientY };
      }
    });

    // Animation
    function animate() {
      requestAnimationFrame(animate);

      // Auto-rotate + user input
      if (!isDragging) {
        earth.rotation.y += 0.002;
      }
      earth.rotation.x += rotVel.x;
      earth.rotation.y += rotVel.y;
      rotVel.x *= 0.95;
      rotVel.y *= 0.95;

      heatSphere.rotation.copy(earth.rotation);

      // Satellite orbit dots
      satDots.forEach((dot) => {
        const d = dot.userData;
        d.angle += d.speed;
        dot.position.x = Math.cos(d.angle) * d.radius;
        dot.position.y = Math.sin(d.angle * 0.7) * d.radius * 0.3 * Math.sin(d.inclination);
        dot.position.z = Math.sin(d.angle) * d.radius;
      });

      renderer.render(scene, camera);
    }
    animate();

    // Resize
    window.addEventListener('resize', () => {
      const r = wrapper.getBoundingClientRect();
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
      renderer.setSize(r.width, r.height);
    });

    globe = { scene, camera, renderer, earth };
  }

  // ─── Procedural Earth Texture ───
  function createEarthTexture(ctx, w, h) {
    // Ocean base
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
    oceanGrad.addColorStop(0, '#061830');
    oceanGrad.addColorStop(0.3, '#0a2040');
    oceanGrad.addColorStop(0.5, '#0c2545');
    oceanGrad.addColorStop(0.7, '#0a2040');
    oceanGrad.addColorStop(1, '#061830');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, w, h);

    // Simplified continents
    ctx.fillStyle = '#0d3a2a';
    ctx.strokeStyle = '#1a6040';
    ctx.lineWidth = 1;

    // North America
    drawContinent(ctx, [
      [0.12*w, 0.15*h], [0.18*w, 0.12*h], [0.22*w, 0.14*h],
      [0.24*w, 0.2*h], [0.22*w, 0.28*h], [0.2*w, 0.32*h],
      [0.18*w, 0.38*h], [0.14*w, 0.4*h], [0.1*w, 0.38*h],
      [0.08*w, 0.3*h], [0.1*w, 0.2*h]
    ]);

    // South America
    drawContinent(ctx, [
      [0.2*w, 0.48*h], [0.24*w, 0.5*h], [0.26*w, 0.55*h],
      [0.25*w, 0.65*h], [0.22*w, 0.75*h], [0.2*w, 0.8*h],
      [0.18*w, 0.7*h], [0.19*w, 0.58*h], [0.18*w, 0.5*h]
    ]);

    // Europe
    drawContinent(ctx, [
      [0.46*w, 0.15*h], [0.52*w, 0.13*h], [0.54*w, 0.18*h],
      [0.5*w, 0.22*h], [0.48*w, 0.28*h], [0.44*w, 0.3*h],
      [0.42*w, 0.25*h], [0.44*w, 0.18*h]
    ]);

    // Africa
    drawContinent(ctx, [
      [0.46*w, 0.32*h], [0.52*w, 0.3*h], [0.56*w, 0.35*h],
      [0.58*w, 0.42*h], [0.56*w, 0.55*h], [0.52*w, 0.65*h],
      [0.48*w, 0.7*h], [0.46*w, 0.6*h], [0.44*w, 0.48*h],
      [0.42*w, 0.38*h]
    ]);

    // Asia
    drawContinent(ctx, [
      [0.56*w, 0.12*h], [0.65*w, 0.1*h], [0.75*w, 0.12*h],
      [0.8*w, 0.18*h], [0.82*w, 0.25*h], [0.78*w, 0.35*h],
      [0.72*w, 0.38*h], [0.68*w, 0.35*h], [0.65*w, 0.4*h],
      [0.6*w, 0.38*h], [0.58*w, 0.3*h], [0.55*w, 0.22*h]
    ]);

    // India
    drawContinent(ctx, [
      [0.65*w, 0.35*h], [0.68*w, 0.36*h], [0.7*w, 0.4*h],
      [0.68*w, 0.48*h], [0.66*w, 0.45*h], [0.64*w, 0.4*h]
    ]);

    // Australia
    drawContinent(ctx, [
      [0.8*w, 0.58*h], [0.86*w, 0.56*h], [0.9*w, 0.6*h],
      [0.88*w, 0.68*h], [0.82*w, 0.7*h], [0.78*w, 0.64*h]
    ]);

    // Add ocean detail / noise
    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = Math.random() * 2;
      ctx.fillStyle = `rgba(0, ${Math.floor(100 + Math.random() * 100)}, ${Math.floor(150 + Math.random() * 100)}, ${Math.random() * 0.05})`;
      ctx.fillRect(x, y, s, s);
    }
  }

  function drawContinent(ctx, points) {
    if (points.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // ─── SST Heatmap Texture ───
  // Simple hash-based noise for smooth temperature patterns
  function pseudoNoise(x, y) {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return n - Math.floor(n);
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = pseudoNoise(ix, iy), b = pseudoNoise(ix + 1, iy);
    const c = pseudoNoise(ix, iy + 1), d = pseudoNoise(ix + 1, iy + 1);
    return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
  }

  function fbmNoise(x, y, octaves) {
    let val = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
      val += amp * smoothNoise(x * freq, y * freq);
      amp *= 0.5; freq *= 2;
    }
    return val;
  }

  function sstColor(t) {
    // Scientific SST colormap: deep blue → cyan → green → yellow → orange → red
    t = clamp(t, 0, 1);
    let r, g, b;
    if (t < 0.2) { // Very cold — deep blue
      const s = t / 0.2;
      r = Math.floor(lerp(10, 0, s)); g = Math.floor(lerp(10, 60, s)); b = Math.floor(lerp(80, 180, s));
    } else if (t < 0.4) { // Cool — cyan
      const s = (t - 0.2) / 0.2;
      r = 0; g = Math.floor(lerp(60, 180, s)); b = Math.floor(lerp(180, 200, s));
    } else if (t < 0.55) { // Moderate — teal/green
      const s = (t - 0.4) / 0.15;
      r = Math.floor(lerp(0, 80, s)); g = Math.floor(lerp(180, 220, s)); b = Math.floor(lerp(200, 80, s));
    } else if (t < 0.7) { // Warm — yellow
      const s = (t - 0.55) / 0.15;
      r = Math.floor(lerp(80, 240, s)); g = Math.floor(lerp(220, 200, s)); b = Math.floor(lerp(80, 20, s));
    } else if (t < 0.85) { // Hot — orange
      const s = (t - 0.7) / 0.15;
      r = Math.floor(lerp(240, 255, s)); g = Math.floor(lerp(200, 100, s)); b = Math.floor(lerp(20, 10, s));
    } else { // Very hot — deep red
      const s = (t - 0.85) / 0.15;
      r = Math.floor(lerp(255, 200, s)); g = Math.floor(lerp(100, 30, s)); b = Math.floor(lerp(10, 30, s));
    }
    return { r, g, b };
  }

  function createSSTHeatmap(ctx, w, h) {
    const imgData = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const lat = (y / h) * Math.PI; // 0 at north pole, PI at south
        const lon = (x / w) * Math.PI * 2;

        // Base: warm at equator, cold at poles
        let temp = Math.pow(Math.sin(lat), 0.8) * 0.75;

        // Ocean currents & gyres
        temp += Math.sin(lon * 2.5 + 0.8) * Math.sin(lat * 1.3) * 0.08;
        temp += Math.cos(lon * 4 - lat * 2) * 0.04;

        // Detailed noise (upwelling, eddies)
        temp += fbmNoise(x * 0.015, y * 0.02, 4) * 0.18 - 0.09;
        temp += fbmNoise(x * 0.04, y * 0.05, 3) * 0.06 - 0.03;

        temp = clamp(temp, 0, 1);

        const c = sstColor(temp);
        const alpha = 0.25 + temp * 0.45;

        const idx = (y * w + x) * 4;
        imgData.data[idx]     = c.r;
        imgData.data[idx + 1] = c.g;
        imgData.data[idx + 2] = c.b;
        imgData.data[idx + 3] = Math.floor(alpha * 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // Smooth with slight blur
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = w; tmpCanvas.height = h;
    const tmpCtx = tmpCanvas.getContext('2d');
    tmpCtx.filter = 'blur(3px)';
    tmpCtx.drawImage(ctx.canvas, 0, 0);
    ctx.drawImage(tmpCanvas, 0, 0);
  }

  // ─── Dynamic Data Updates ───
  function updateMetrics() {
    const sst = (24 + rand(-0.5, 0.5)).toFixed(1);
    const sal = (35 + rand(-0.2, 0.2)).toFixed(1);
    const wave = (2 + rand(-0.3, 0.3)).toFixed(1);
    const cur = (1.5 + rand(-0.4, 0.4)).toFixed(1);

    animateValue('valSST', `${sst}°C`);
    animateValue('valSalinity', `${sal} PSU`);
    animateValue('valWaveHeight', `${wave} m`);
    animateValue('valCurrentSpeed', `${cur} kn`);

    // HUD values
    const lat = (14 + rand(-2, 2)).toFixed(1);
    const lon = (72 + rand(-3, 3)).toFixed(1);
    $('#hudLat').textContent = `${lat}°N`;
    $('#hudLon').textContent = `${lon}°E`;
    $('#hudSST').textContent = `${(26 + rand(-2, 2)).toFixed(1)}°C`;

    // Cyclone data
    animateValue('cycloneWind', `${Math.floor(175 + rand(-10, 10))} km/h`);
    animateValue('cyclonePressure', `${Math.floor(950 + rand(-5, 5))} hPa`);

    // System stats
    $('#cpuUsage').textContent = `${Math.floor(20 + rand(-5, 10))}%`;
    $('#memUsage').textContent = `${(4 + rand(-0.5, 0.5)).toFixed(1)} GB`;
    $('#netBandwidth').textContent = `${Math.floor(130 + rand(-20, 20))} Mbps`;
  }

  function animateValue(id, newVal) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.opacity = '0.5';
    setTimeout(() => {
      el.textContent = newVal;
      el.style.opacity = '1';
      el.style.transition = 'opacity 0.3s ease';
    }, 150);
  }

  // ─── Sync Timer ───
  let syncCounter = 0;
  function updateSync() {
    syncCounter++;
    if (syncCounter > 10) syncCounter = 0;
    const el = $('#lastSync');
    if (el) el.textContent = syncCounter === 0 ? 'just now' : `${syncCounter} sec ago`;
  }

  // ─── Range Button Interactions ───
  function initControls() {
    $$('.ctrl-btn').forEach((btn) => {
      btn.addEventListener('click', function () {
        this.parentElement.querySelectorAll('.ctrl-btn').forEach((b) => b.classList.remove('active'));
        this.classList.add('active');
        // Redraw chart with "new" data
        drawChlorophyllChart();
      });
    });
  }

  // ─── Initialization ───
  function init() {
    // Wait for fonts
    document.fonts.ready.then(() => {
      drawChlorophyllChart();
      drawPressureChart();
      drawCycloneMap();
      drawHealthGauge();
      initGlobe();
      initControls();

      // Periodic updates
      setInterval(updateMetrics, 3000);
      setInterval(updateSparklines, 4000);
      setInterval(updateSync, 1000);

      // Redraw charts with fresh data
      setInterval(drawChlorophyllChart, 8000);
      setInterval(drawPressureChart, 6000);

      // Entrance animation
      document.querySelectorAll('.metric-card, .panel-card').forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        setTimeout(() => {
          card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, 100 + i * 80);
      });
    });
  }

  // Handle resize for charts
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      drawChlorophyllChart();
      drawPressureChart();
      drawCycloneMap();
      drawHealthGauge();
      updateSparklines();
    }, 200);
  });

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
