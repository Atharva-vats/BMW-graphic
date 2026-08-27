/* ==========================================================================
   BMW M4 DRIFT DYNAMICS - JAVASCRIPT ENGINE
   Creator: Atharva Vats (atharvavats16@gmail.com)
   Features:
   1. 176-Frame Image Preloader & Memory Cache
   2. Full-Page Ultra-Smooth Frame Scrubber (No Bounciness)
   3. HiDPI Canvas Object-Fit Cover Renderer
   4. Live Telemetry HUD & Dynamic G-Force Vectoring
   5. Interactive Frame Slider & Section Navigation
   6. Web Audio API Synthetic Twin-Turbo & Drift Sound FX
   7. BMW Individual Color Studio
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Configuration
  const TOTAL_FRAMES = 176;
  const FRAME_DIR = './bmw frames/';
  const FRAME_PREFIX = 'ezgif-frame-';
  const FRAME_EXT = '.jpg';

  // DOM Elements
  const canvas = document.getElementById('bmw-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const preloader = document.getElementById('preloader');
  const loadingBar = document.getElementById('loading-bar');
  const loadingPercent = document.getElementById('loading-percent');
  const loadingText = document.getElementById('loading-text');

  // Telemetry HUD Elements
  const hudElement = document.getElementById('telemetry-hud');
  const hudToggleBtn = document.getElementById('hud-toggle-btn');
  const hudDriftAngle = document.getElementById('hud-drift-angle');
  const hudDriftBar = document.getElementById('hud-drift-bar');
  const hudGForce = document.getElementById('hud-gforce');
  const hudGForceBar = document.getElementById('hud-gforce-bar');
  const hudSpeed = document.getElementById('hud-speed');
  const hudSpeedBar = document.getElementById('hud-speed-bar');
  const hudFrame = document.getElementById('hud-frame');
  const hudFrameBar = document.getElementById('hud-frame-bar');
  const hudStatusBadge = document.getElementById('hud-status-badge');
  const gDot = document.getElementById('g-dot');

  // Scrub Controller Elements
  const frameSlider = document.getElementById('frame-slider');
  const sliderProgressBar = document.getElementById('slider-progress-bar');
  const bottomFrameCount = document.getElementById('bottom-frame-count');
  const scrubPrevBtn = document.getElementById('scrub-prev');
  const scrubNextBtn = document.getElementById('scrub-next');

  // Navigation & Sections
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.content-section');

  // Sound Elements
  const soundBtn = document.getElementById('sound-btn');
  const soundIcon = document.getElementById('sound-icon');
  const soundText = document.getElementById('sound-text');
  const btnPlayRev = document.getElementById('btn-play-rev');
  const btnPlayDrift = document.getElementById('btn-play-drift');
  const audioWave = document.getElementById('audio-wave');

  // Color Studio Elements
  const swatches = document.querySelectorAll('.swatch');
  const currentColorName = document.getElementById('current-color-name');

  // State Management
  const images = [];
  let loadedCount = 0;
  let currentFrameIndex = 0;
  let targetScrollY = 0;
  let currentScrollY = 0;
  let isDraggingSlider = false;
  let soundEnabled = false;
  let activeColorTint = null;

  // Ultra-Smooth Lerp Factor (Zero bounce/jitter, buttery smooth)
  const LERP_FACTOR = 0.085;

  // --------------------------------------------------------------------------
  // 1. FRAME PRELOADER
  // --------------------------------------------------------------------------
  function getFramePath(index) {
    const paddedIndex = String(index).padStart(3, '0');
    return `${FRAME_DIR}${FRAME_PREFIX}${paddedIndex}${FRAME_EXT}`;
  }

  function preloadImages() {
    return new Promise((resolve) => {
      let resolved = false;

      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        const frameIdx = i - 1;

        img.onload = () => {
          images[frameIdx] = img;
          loadedCount++;
          const progress = Math.round((loadedCount / TOTAL_FRAMES) * 100);

          loadingBar.style.width = `${progress}%`;
          loadingPercent.textContent = `${progress}%`;

          if (progress < 40) {
            loadingText.textContent = 'Buffering M TwinPower Drift Telemetry...';
          } else if (progress < 80) {
            loadingText.textContent = 'Loading High-Resolution Frames...';
          } else {
            loadingText.textContent = 'Calibrating Full-Scroll Engine...';
          }

          if (loadedCount === TOTAL_FRAMES && !resolved) {
            resolved = true;
            setTimeout(() => {
              finishLoading();
              resolve();
            }, 300);
          }
        };

        img.onerror = () => {
          console.warn(`Frame ${i} failed to load.`);
          loadedCount++;
          if (loadedCount === TOTAL_FRAMES && !resolved) {
            resolved = true;
            finishLoading();
            resolve();
          }
        };

        img.src = getFramePath(i);
      }
    });
  }

  function finishLoading() {
    preloader.classList.add('fade-out');
    resizeCanvas();
    renderFrame(0);
    startAnimationLoop();
  }

  // --------------------------------------------------------------------------
  // 2. CANVAS RESIZING & HIGH-DPI OBJECT-FIT COVER
  // --------------------------------------------------------------------------
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.scale(dpr, dpr);
    renderFrame(currentFrameIndex);
  }

  window.addEventListener('resize', resizeCanvas);

  function renderFrame(index) {
    if (!images[index] || !images[index].complete) return;

    const img = images[index];
    const width = window.innerWidth;
    const height = window.innerHeight;

    ctx.clearRect(0, 0, width, height);

    // Calculate Aspect Ratio (Cover)
    const imgRatio = img.width / img.height;
    const canvasRatio = width / height;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
      drawWidth = width;
      drawHeight = width / imgRatio;
      offsetX = 0;
      offsetY = (height - drawHeight) / 2;
    } else {
      drawWidth = height * imgRatio;
      drawHeight = height;
      offsetX = (width - drawWidth) / 2;
      offsetY = 0;
    }

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

    // Dynamic Color Tint if customized in Studio
    if (activeColorTint) {
      ctx.save();
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = activeColorTint;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // 3. ULTRA-SMOOTH FULL-PAGE SCROLL INTERPOLATION
  // --------------------------------------------------------------------------
  function updateScroll() {
    if (!isDraggingSlider) {
      targetScrollY = window.scrollY;
    }

    // Smooth linear interpolation without bouncy overshoot
    const diff = targetScrollY - currentScrollY;
    if (Math.abs(diff) > 0.05) {
      currentScrollY += diff * LERP_FACTOR;
    } else {
      currentScrollY = targetScrollY;
    }

    // Compute progress over the entire document height
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollProgress = Math.max(0, Math.min(1, currentScrollY / maxScroll));

    // Map to 176 frames (0 to 175)
    const frameIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.floor(scrollProgress * (TOTAL_FRAMES - 1))));

    if (frameIndex !== currentFrameIndex) {
      currentFrameIndex = frameIndex;
      renderFrame(currentFrameIndex);
      updateTelemetry(currentFrameIndex, scrollProgress);
      updateScrubBar(currentFrameIndex, scrollProgress);
    }

    updateNavHighlight(currentScrollY);
  }

  function startAnimationLoop() {
    function tick() {
      updateScroll();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // --------------------------------------------------------------------------
  // 4. NAVIGATION ACTIVE HIGHLIGHT
  // --------------------------------------------------------------------------
  function updateNavHighlight(scrollY) {
    const scrollPos = scrollY + window.innerHeight * 0.35;

    sections.forEach((sec) => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      const id = sec.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navItems.forEach((item) => {
          if (item.getAttribute('href') === `#${id}`) {
            item.classList.add('active');
          } else {
            item.classList.remove('active');
          }
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 5. DYNAMIC TELEMETRY HUD & G-FORCE VECTORING
  // --------------------------------------------------------------------------
  function updateTelemetry(frameIdx, progress) {
    const frameNum = frameIdx + 1;

    let driftAngle = 0;
    let gForce = 1.0;
    let speed = 120;
    let statusText = 'TRACK READY';
    let gX = 0;
    let gY = 0;

    if (frameIdx < 35) {
      // Entry Phase
      const norm = frameIdx / 35;
      driftAngle = norm * 18.5;
      speed = Math.round(125 - norm * 15);
      gForce = (1.0 + norm * 0.25).toFixed(2);
      gX = norm * 15;
      gY = -norm * 8;
      statusText = 'INITIATING OVERSTEER';
    } else if (frameIdx < 115) {
      // Full Drift Peak
      const norm = (frameIdx - 35) / 80;
      const wave = Math.sin(norm * Math.PI);
      driftAngle = (18.5 + wave * 30.1).toFixed(1);
      speed = Math.round(110 + (Math.sin(norm * 4) * 8));
      gForce = (1.25 + wave * 0.28).toFixed(2);
      gX = 20 + Math.sin(norm * Math.PI) * 16;
      gY = Math.cos(norm * Math.PI) * 12;
      statusText = 'MAX DRIFT ANGLE (48.6°)';
    } else if (frameIdx < 155) {
      // Transition / Recovery
      const norm = (frameIdx - 115) / 40;
      driftAngle = ((1 - norm) * 24.0).toFixed(1);
      speed = Math.round(115 + norm * 20);
      gForce = (1.30 - norm * 0.28).toFixed(2);
      gX = (1 - norm) * 12;
      gY = (1 - norm) * 6;
      statusText = 'COUNTERSTEER RECOVERY';
    } else {
      // Apex Exit
      const norm = (frameIdx - 155) / 21;
      driftAngle = ((1 - norm) * 4.0).toFixed(1);
      speed = Math.round(135 + norm * 30);
      gForce = (1.02 + norm * 0.05).toFixed(2);
      gX = 0;
      gY = 0;
      statusText = 'FULL BOOST // 503 HP';
    }

    // Update DOM HUD values
    hudDriftAngle.textContent = driftAngle;
    hudDriftBar.style.width = `${Math.min(100, (driftAngle / 50) * 100)}%`;

    hudGForce.textContent = gForce;
    hudGForceBar.style.width = `${Math.min(100, ((gForce - 0.8) / 0.8) * 100)}%`;

    hudSpeed.textContent = speed;
    hudSpeedBar.style.width = `${Math.min(100, (speed / 200) * 100)}%`;

    hudFrame.textContent = String(frameNum).padStart(3, '0');
    hudFrameBar.style.width = `${(frameNum / TOTAL_FRAMES) * 100}%`;

    hudStatusBadge.textContent = statusText;
    gDot.style.transform = `translate(${gX}px, ${gY}px)`;
  }

  // --------------------------------------------------------------------------
  // 6. BOTTOM FRAME SCRUB CONTROLLER
  // --------------------------------------------------------------------------
  function updateScrubBar(frameIdx, progress) {
    if (!isDraggingSlider) {
      frameSlider.value = frameIdx + 1;
    }
    const percent = ((frameIdx + 1) / TOTAL_FRAMES) * 100;
    sliderProgressBar.style.width = `${percent}%`;
    bottomFrameCount.textContent = `${String(frameIdx + 1).padStart(3, '0')} / ${TOTAL_FRAMES}`;
  }

  frameSlider.addEventListener('input', (e) => {
    isDraggingSlider = true;
    const frameVal = parseInt(e.target.value, 10) - 1;
    const progress = frameVal / (TOTAL_FRAMES - 1);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    
    targetScrollY = progress * maxScroll;
    currentScrollY = targetScrollY;
    window.scrollTo({ top: targetScrollY, behavior: 'auto' });
  });

  frameSlider.addEventListener('change', () => {
    isDraggingSlider = false;
  });

  scrubPrevBtn.addEventListener('click', () => {
    const nextFrame = Math.max(0, currentFrameIndex - 12);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: (nextFrame / (TOTAL_FRAMES - 1)) * maxScroll, behavior: 'smooth' });
  });

  scrubNextBtn.addEventListener('click', () => {
    const nextFrame = Math.min(TOTAL_FRAMES - 1, currentFrameIndex + 12);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: (nextFrame / (TOTAL_FRAMES - 1)) * maxScroll, behavior: 'smooth' });
  });

  // HUD Toggle
  hudToggleBtn.addEventListener('click', () => {
    hudElement.classList.toggle('hidden');
    hudToggleBtn.classList.toggle('active');
  });

  // --------------------------------------------------------------------------
  // 7. WEB AUDIO API SYNTHETIC SOUND ENGINE
  // --------------------------------------------------------------------------
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playEngineRevSound() {
    initAudio();
    if (!audioCtx) return;

    audioWave.classList.add('playing');
    setTimeout(() => audioWave.classList.remove('playing'), 2200);

    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const subOsc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    subOsc.type = 'triangle';

    osc1.frequency.setValueAtTime(110, now);
    osc1.frequency.exponentialRampToValueAtTime(460, now + 0.9);
    osc1.frequency.exponentialRampToValueAtTime(180, now + 1.8);
    osc1.frequency.exponentialRampToValueAtTime(90, now + 2.2);

    osc2.frequency.setValueAtTime(112, now);
    osc2.frequency.exponentialRampToValueAtTime(464, now + 0.9);
    osc2.frequency.exponentialRampToValueAtTime(182, now + 1.8);

    subOsc.frequency.setValueAtTime(55, now);
    subOsc.frequency.exponentialRampToValueAtTime(230, now + 0.9);
    subOsc.frequency.exponentialRampToValueAtTime(90, now + 1.8);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + 0.9);
    filter.frequency.exponentialRampToValueAtTime(600, now + 2.0);
    filter.Q.setValueAtTime(4, now);

    gainNode.gain.setValueAtTime(0.01, now);
    gainNode.gain.linearRampToValueAtTime(0.35, now + 0.2);
    gainNode.gain.linearRampToValueAtTime(0.45, now + 0.9);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

    osc1.connect(filter);
    osc2.connect(filter);
    subOsc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    subOsc.start(now);

    osc1.stop(now + 2.2);
    osc2.stop(now + 2.2);
    subOsc.stop(now + 2.2);

    playTurboSpool(now + 0.85);
  }

  function playTurboSpool(startTime) {
    if (!audioCtx) return;
    const bufferSize = audioCtx.sampleRate * 0.8;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, startTime);
    filter.frequency.exponentialRampToValueAtTime(3600, startTime + 0.3);
    filter.frequency.exponentialRampToValueAtTime(800, startTime + 0.7);
    filter.Q.value = 8.0;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.01, startTime);
    gain.gain.linearRampToValueAtTime(0.25, startTime + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.75);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(startTime);
    noise.stop(startTime + 0.8);
  }

  function playDriftSound() {
    initAudio();
    if (!audioCtx) return;

    audioWave.classList.add('playing');
    setTimeout(() => audioWave.classList.remove('playing'), 2000);

    const now = audioCtx.currentTime;
    const bufferSize = audioCtx.sampleRate * 1.8;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.linearRampToValueAtTime(3200, now + 0.8);
    filter.frequency.linearRampToValueAtTime(1600, now + 1.8);
    filter.Q.value = 6.0;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.4);
    gain.gain.linearRampToValueAtTime(0.28, now + 1.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + 1.8);
  }

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.classList.toggle('active', soundEnabled);
    if (soundEnabled) {
      soundIcon.className = 'fa-solid fa-volume-high';
      soundText.textContent = 'SOUND ON';
      playEngineRevSound();
    } else {
      soundIcon.className = 'fa-solid fa-volume-xmark';
      soundText.textContent = 'SOUND FX';
    }
  });

  btnPlayRev.addEventListener('click', playEngineRevSound);
  btnPlayDrift.addEventListener('click', playDriftSound);

  // --------------------------------------------------------------------------
  // 8. BMW INDIVIDUAL COLOR STUDIO
  // --------------------------------------------------------------------------
  swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      swatches.forEach((s) => s.classList.remove('active'));
      swatch.classList.add('active');

      const colorName = swatch.getAttribute('data-color');
      const hex = swatch.getAttribute('data-hex');

      currentColorName.textContent = colorName;
      activeColorTint = hex;
      renderFrame(currentFrameIndex);
    });
  });

  // --------------------------------------------------------------------------
  // 9. START PRELOAD
  // --------------------------------------------------------------------------
  preloadImages();
});
