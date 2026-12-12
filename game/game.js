/* My Journey game: created by Seljan with Google Gemini (Canvas).
   Split out of the single-file original; see README for the changes made while integrating. */
(function () {
  "use strict";

  /* Integration: ctx.roundRect() is missing in older browsers (Safari < 16,
     Firefox < 112) and would throw on every frame. Fall back to a plain path. */
  if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.max(0, Math.min(typeof r === "number" ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
    };
  }

  /* ========================================================================
     1. STORY DATA (EXACT CAPTIONS & SCENE DEFINITIONS)
     ======================================================================== */
  const SCENES = [
    {
      id: 1,
      title: "Childhood",
      memoryType: "star",
      memoryLabel: "A glowing star",
      caption:
        "Since childhood, I have been fascinated by space, planets, and the universe. One of my dreams was to become an astronaut."
    },
    {
      id: 2,
      title: "Growing Up",
      memoryType: "brush_mic",
      memoryLabel: "Paintbrush & microphone",
      caption:
        "I have always enjoyed creative activities such as singing, dancing, drawing, and acting."
    },
    {
      id: 3,
      title: "ADA School",
      memoryType: "notebook",
      memoryLabel: "A notebook",
      caption:
        "My school years at ADA School (2024–2026): I sang and danced at school events and took part in acting and art festivals."
    },
    {
      id: 4,
      title: "Graduation",
      memoryType: "diploma",
      memoryLabel: "A diploma with a ribbon",
      caption:
        "I graduated from ADA School — the first big milestone of my education."
    },
    {
      id: 5,
      title: "ADA University",
      memoryType: "laptop",
      memoryLabel: "A laptop showing </>",
      caption:
        "I continued my academic journey at ADA University, where I study Computer Science."
    },
    {
      id: 6,
      title: "Robotics Lab",
      memoryType: "sensor",
      memoryLabel: "A colour-sensor chip",
      caption:
        "For my SITE 1101 Robotics project, my team and I designed and programmed a LEGO EV3 robot that follows a black line using a color sensor."
    }
  ];

  /* ========================================================================
     2. DOM REFERENCES & REDUCED MOTION DETECTION
     ======================================================================== */
  const gameContainer = document.getElementById("gameContainer");
  const viewportStage = document.getElementById("viewportStage");
  const canvas = document.getElementById("storyCanvas");
  const ctx = canvas.getContext("2d");

  const sceneTitleEl = document.getElementById("sceneTitle");
  const memoryCounterText = document.getElementById("memoryCounterText");
  const hudStarsEl = document.getElementById("hudStars");

  const memoryOverlay = document.getElementById("memoryOverlay");
  const cardIconBox = document.getElementById("cardIconBox");
  const cardHeading = document.getElementById("cardHeading");
  const cardCaption = document.getElementById("cardCaption");
  const continueBtn = document.getElementById("continueBtn");

  const endOverlay = document.getElementById("endOverlay");
  const restartBtn = document.getElementById("restartBtn");

  const btnLeft = document.getElementById("btnLeft");
  const btnRight = document.getElementById("btnRight");
  const btnCollect = document.getElementById("btnCollect");
  const controlsBar = document.getElementById("controlsBar");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionQuery.matches;
  reducedMotionQuery.addEventListener("change", (e) => {
    prefersReducedMotion = e.matches;
  });

  /* ========================================================================
     3. GAME STATE & WORLD METRICS
     ======================================================================== */
  const SCENE_SPAN = 960; // Virtual world distance per scene
  const WORLD_WIDTH = SCENE_SPAN * SCENES.length;
  const MEMORY_OFFSET_X = 630; // Position of collectible inside each scene

  const state = {
    playerX: 150,
    facing: 1, // 1 = right, -1 = left
    walkCycle: 0,
    isWalking: false,
    collected: [false, false, false, false, false, false],
    activeModal: null, // "memory" | "end" | null
    currentSceneIndex: 0,
    time: 0,
    keys: { left: false, right: false },
    touch: { left: false, right: false },
    sparkles: []
  };

  /* ========================================================================
     4. HUD STARS & SVG ICON HELPERS
     ======================================================================== */
  function renderHudStars() {
    const count = state.collected.filter(Boolean).length;
    memoryCounterText.textContent = `Memories: ${count} / 6`;
    hudStarsEl.innerHTML = "";
    for (let i = 0; i < 6; i++) {
      const isCollected = state.collected[i];
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("class", `hud-star ${isCollected ? "collected" : ""}`);
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute(
        "d",
        "M12 2.5L14.9 8.6L21.6 9.5L16.7 14.2L17.9 20.8L12 17.6L6.1 20.8L7.3 14.2L2.4 9.5L9.1 8.6L12 2.5Z"
      );
      path.setAttribute("fill", isCollected ? "#f4b41a" : "#ede3fa");
      path.setAttribute("stroke", isCollected ? "#6b4c8c" : "#b89fd6");
      path.setAttribute("stroke-width", "1.8");
      path.setAttribute("stroke-linejoin", "round");
      svg.appendChild(path);
      hudStarsEl.appendChild(svg);
    }
  }

  function getMemorySvgMarkup(type) {
    switch (type) {
      case "star":
        return `<svg width="42" height="42" viewBox="0 0 42 42" fill="none">
          <path d="M21 4L25.8 14.5L37.2 15.9L28.8 23.7L31 35L21 29.4L11 35L13.2 23.7L4.8 15.9L16.2 14.5L21 4Z" fill="#f4b41a" stroke="#5a3a82" stroke-width="2.2" stroke-linejoin="round"/>
        </svg>`;
      case "brush_mic":
        return `<svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M10 34L22 22" stroke="#8b5a2b" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M22 22C24 18 29 17 31 19C33 21 31 26 27 27L22 22Z" fill="#f472b6" stroke="#5a3a82" stroke-width="2"/>
          <circle cx="15" cy="14" r="5" fill="#cbb0f5" stroke="#5a3a82" stroke-width="2"/>
          <path d="M18.5 17.5L29 28" stroke="#5a3a82" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
      case "notebook":
        return `<svg width="42" height="42" viewBox="0 0 42 42" fill="none">
          <rect x="10" y="6" width="22" height="30" rx="3" fill="#e2ccff" stroke="#5a3a82" stroke-width="2.2"/>
          <line x1="15" y1="6" x2="15" y2="36" stroke="#5a3a82" stroke-width="2"/>
          <line x1="19" y1="14" x2="28" y2="14" stroke="#5a3a82" stroke-width="2" stroke-linecap="round"/>
          <line x1="19" y1="20" x2="28" y2="20" stroke="#5a3a82" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      case "diploma":
        return `<svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M9 28L28 9C30 7 34 11 32 13L13 32C11 34 7 30 9 28Z" fill="#fffdf9" stroke="#5a3a82" stroke-width="2.2"/>
          <circle cx="21" cy="21" r="4" fill="#e11d48" stroke="#5a3a82" stroke-width="1.8"/>
          <path d="M19 24L16 32M23 24L26 32" stroke="#e11d48" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`;
      case "laptop":
        return `<svg width="46" height="42" viewBox="0 0 46 42" fill="none">
          <rect x="9" y="8" width="28" height="19" rx="2.5" fill="#3b2654" stroke="#5a3a82" stroke-width="2.2"/>
          <path d="M5 27H41L38 32H8L5 27Z" fill="#cbb0f5" stroke="#5a3a82" stroke-width="2"/>
          <text x="23" y="21" text-anchor="middle" fill="#a5f3fc" font-family="monospace" font-weight="bold" font-size="10">&lt;/&gt;</text>
        </svg>`;
      case "sensor":
      default:
        return `<svg width="42" height="42" viewBox="0 0 42 42" fill="none">
          <rect x="11" y="11" width="20" height="20" rx="3" fill="#4c1d95" stroke="#2f1b47" stroke-width="2.2"/>
          <circle cx="21" cy="21" r="5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.6"/>
          <path d="M15 7V11M21 7V11M27 7V11M15 31V35M21 31V35M27 31V35M7 15H11M7 21H11M7 27H11M31 15H35M31 21H35M31 27H35" stroke="#5a3a82" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
    }
  }

  /* ========================================================================
     5. RESPONSIVE CANVAS SIZING
     ======================================================================== */
  let viewW = 800;
  let viewH = 400;

  function resizeCanvas() {
    const rect = viewportStage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(200, Math.floor(rect.width)); // integration: was 300, which squashed the art on 320px phones
    viewH = Math.max(260, Math.floor(rect.height));
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeCanvas);

  /* ========================================================================
     6. FOCUS MANAGEMENT & KEYBOARD / TOUCH INPUTS
     ======================================================================== */
  gameContainer.addEventListener("focus", () => {
    gameContainer.classList.add("is-focused");
  });

  gameContainer.addEventListener("blur", () => {
    gameContainer.classList.remove("is-focused");
    state.keys.left = false;
    state.keys.right = false;
  });

  // Clicking inside the scrapbook focuses it for keyboard play
  gameContainer.addEventListener("pointerdown", (e) => {
    if (document.activeElement !== gameContainer && e.target.tagName !== "BUTTON") {
      gameContainer.focus({ preventScroll: true });
    }
  });

  // Capture arrow/A/D/Space/Enter ONLY when the game container has focus
  gameContainer.addEventListener("keydown", (e) => {
    if (state.activeModal) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (state.activeModal === "memory") {
          closeMemoryCard();
        } else if (state.activeModal === "end") {
          restartGame();
        }
      }
      return;
    }

    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      e.preventDefault();
      state.keys.left = true;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      e.preventDefault();
      state.keys.right = true;
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      tryCollectNearbyMemory();
    }
  });

  gameContainer.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      state.keys.left = false;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      state.keys.right = false;
    }
  });

  // Touch & pointer hold bindings for on-screen buttons
  function bindHoldButton(btn, dirKey) {
    const startHold = (e) => {
      e.preventDefault();
      gameContainer.focus({ preventScroll: true });
      state.touch[dirKey] = true;
      btn.classList.add("pressed");
    };
    const endHold = (e) => {
      if (e) e.preventDefault();
      state.touch[dirKey] = false;
      btn.classList.remove("pressed");
    };
    btn.addEventListener("pointerdown", startHold);
    btn.addEventListener("pointerup", endHold);
    btn.addEventListener("pointerleave", endHold);
    btn.addEventListener("pointercancel", endHold);
  }

  bindHoldButton(btnLeft, "left");
  bindHoldButton(btnRight, "right");

  btnCollect.addEventListener("click", () => {
    gameContainer.focus({ preventScroll: true });
    tryCollectNearbyMemory();
  });

  // Tap directly on the memory item on canvas to collect if close
  canvas.addEventListener("click", (e) => {
    if (state.activeModal) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const cameraX = getCameraX();
    const worldClickX = clickX + cameraX;
    const memX = getMemoryWorldX(state.currentSceneIndex);
    if (Math.abs(worldClickX - memX) < 70 && Math.abs(state.playerX - memX) < 130) {
      tryCollectNearbyMemory();
    }
  });

  /* ========================================================================
     7. MEMORY COLLECTION & MODAL FLOW
     ======================================================================== */
  function getMemoryWorldX(sceneIdx) {
    return sceneIdx * SCENE_SPAN + MEMORY_OFFSET_X;
  }

  function isPlayerNearUncollectedMemory() {
    const idx = state.currentSceneIndex;
    if (state.collected[idx]) return false;
    const memX = getMemoryWorldX(idx);
    return Math.abs(state.playerX - memX) <= 88;
  }

  function spawnSparkles(x, y) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16;
      const speed = 1.2 + Math.random() * 2.4;
      state.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        life: 1.0,
        color: i % 2 === 0 ? "#f4b41a" : "#e879f9"
      });
    }
  }

  function tryCollectNearbyMemory() {
    if (state.activeModal) return;
    const idx = state.currentSceneIndex;
    if (!state.collected[idx] && isPlayerNearUncollectedMemory()) {
      state.collected[idx] = true;
      state.keys.left = false;
      state.keys.right = false;
      state.touch.left = false;
      state.touch.right = false;

      renderHudStars();
      spawnSparkles(getMemoryWorldX(idx), viewH - 135);

      const scene = SCENES[idx];
      cardIconBox.innerHTML = getMemorySvgMarkup(scene.memoryType);
      cardHeading.textContent = `${scene.id}. ${scene.title}`;
      cardCaption.textContent = scene.caption;

      state.activeModal = "memory";
      memoryOverlay.classList.add("active");
      controlsBar.inert = true; // integration: Tab stays on the card
      setTimeout(() => continueBtn.focus(), 40);
    }
  }

  function closeMemoryCard() {
    memoryOverlay.classList.remove("active");
    state.activeModal = null;

    // Check if all 6 memories have been collected
    if (state.collected.every(Boolean)) {
      state.activeModal = "end";
      endOverlay.classList.add("active");
      controlsBar.inert = true;
      setTimeout(() => restartBtn.focus(), 40);
    } else {
      controlsBar.inert = false;
      gameContainer.focus({ preventScroll: true });
    }
  }

  function restartGame() {
    endOverlay.classList.remove("active");
    memoryOverlay.classList.remove("active");
    state.activeModal = null;
    controlsBar.inert = false;
    state.playerX = 150;
    state.facing = 1;
    state.walkCycle = 0;
    state.collected = [false, false, false, false, false, false];
    state.currentSceneIndex = 0;
    state.sparkles = [];
    renderHudStars();
    sceneTitleEl.textContent = `1. ${SCENES[0].title}`;
    gameContainer.focus({ preventScroll: true });
  }

  continueBtn.addEventListener("click", closeMemoryCard);
  restartBtn.addEventListener("click", restartGame);

  /* ========================================================================
     8. HAND-DRAWN STORYBOOK ILLUSTRATION RENDERERS (CANVAS)
     ======================================================================== */
  function drawSketchRect(x, y, w, h, fill, stroke = "#5a3a82", lw = 2, r = 8) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCloud(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.strokeStyle = "#cdb4eb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(20, -8, 22, Math.PI * 1.0, Math.PI * 1.95);
    ctx.arc(42, 0, 17, Math.PI * 1.45, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPaperHills(baseX, groundY, color1, color2) {
    ctx.save();
    // Back hill
    ctx.fillStyle = color1;
    ctx.beginPath();
    ctx.moveTo(baseX, groundY);
    ctx.quadraticCurveTo(baseX + 240, groundY - 95, baseX + 520, groundY);
    ctx.quadraticCurveTo(baseX + 760, groundY - 85, baseX + SCENE_SPAN, groundY);
    ctx.closePath();
    ctx.fill();

    // Front hill
    ctx.fillStyle = color2;
    ctx.beginPath();
    ctx.moveTo(baseX, groundY);
    ctx.quadraticCurveTo(baseX + 360, groundY - 62, baseX + 680, groundY);
    ctx.quadraticCurveTo(baseX + 840, groundY - 50, baseX + SCENE_SPAN, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- SCENE 1: CHILDHOOD (Sunny park with trees and flowers) ---
  function drawScene1(baseX, groundY) {
    // Soft pastel sky
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, "#f5ebff");
    grad.addColorStop(1, "#fff6fb");
    ctx.fillStyle = grad;
    ctx.fillRect(baseX, 0, SCENE_SPAN, groundY);

    // Warm sun
    ctx.save();
    ctx.fillStyle = "#fde68a";
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(baseX + 160, 72, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawPaperHills(baseX, groundY, "#e9d8fd", "#d8f3dc");

    // Storybook trees
    const treePositions = [110, 390, 820];
    treePositions.forEach((tx, idx) => {
      const x = baseX + tx;
      const h = idx === 1 ? 115 : 98;
      // Trunk
      drawSketchRect(x - 8, groundY - h, 16, h, "#a47551", "#5a3a82", 2, 4);
      // Canopy puffs
      ctx.fillStyle = idx % 2 === 0 ? "#b7e4c7" : "#c7f9cc";
      ctx.strokeStyle = "#5a3a82";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, groundY - h - 18, 34, 0, Math.PI * 2);
      ctx.arc(x - 24, groundY - h + 2, 24, 0, Math.PI * 2);
      ctx.arc(x + 24, groundY - h + 2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Pastel flowers along the grass
    const flowerColors = ["#f472b6", "#c084fc", "#facc15", "#fb7185"];
    for (let i = 0; i < 11; i++) {
      const fx = baseX + 75 + i * 80;
      const fy = groundY - 12 - (i % 3) * 6;
      ctx.strokeStyle = "#4d7c0f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, groundY);
      ctx.lineTo(fx, fy);
      ctx.stroke();

      ctx.fillStyle = flowerColors[i % flowerColors.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- SCENE 2: GROWING UP (Cosy room with books, drawings, microphone, small telescope) ---
  function drawScene2(baseX, groundY) {
    // Wallpaper with vertical lilac stripes
    ctx.fillStyle = "#fbf5ff";
    ctx.fillRect(baseX, 0, SCENE_SPAN, groundY);
    ctx.fillStyle = "#f3e6ff";
    for (let sx = baseX; sx < baseX + SCENE_SPAN; sx += 44) {
      ctx.fillRect(sx, 0, 18, groundY);
    }
    // Wainscoting
    drawSketchRect(baseX, groundY - 68, SCENE_SPAN, 68, "#ede0fc", "#8963ba", 2, 0);

    // Starry Window
    const winX = baseX + 180;
    const winY = 48;
    drawSketchRect(winX, winY, 120, 105, "#311d4f", "#5a3a82", 2.5, 10);
    // Moon & stars inside window
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(winX + 35, winY + 32, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(winX + 82, winY + 28, 2, 0, Math.PI * 2);
    ctx.arc(winX + 95, winY + 55, 2.5, 0, Math.PI * 2);
    ctx.arc(winX + 65, winY + 72, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Window crossbars
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(winX + 60, winY);
    ctx.lineTo(winX + 60, winY + 105);
    ctx.moveTo(winX, winY + 52);
    ctx.lineTo(winX + 120, winY + 52);
    ctx.stroke();

    // Small Telescope on tripod by window
    const telX = baseX + 265;
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(telX, groundY - 58);
    ctx.lineTo(telX - 18, groundY);
    ctx.moveTo(telX, groundY - 58);
    ctx.lineTo(telX + 18, groundY);
    ctx.stroke();
    ctx.save();
    ctx.translate(telX, groundY - 62);
    ctx.rotate(-0.45);
    drawSketchRect(-26, -7, 54, 14, "#e2ccff", "#5a3a82", 2, 5);
    drawSketchRect(24, -9, 10, 18, "#f472b6", "#5a3a82", 2, 3);
    ctx.restore();

    // Framed Drawings pinned on wall
    const frames = [
      { x: baseX + 355, y: 55, bg: "#ffe4f0" },
      { x: baseX + 435, y: 72, bg: "#e0f2fe" }
    ];
    frames.forEach((f, idx) => {
      drawSketchRect(f.x, f.y, 58, 68, "#ffffff", "#5a3a82", 2, 4);
      drawSketchRect(f.x + 6, f.y + 6, 46, 56, f.bg, null, 0, 2);
      ctx.fillStyle = idx === 0 ? "#c084fc" : "#f472b6";
      ctx.beginPath();
      ctx.arc(f.x + 29, f.y + 34, 12, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cosy Bookshelf filled with colorful books
    const shelfX = baseX + 515;
    drawSketchRect(shelfX, groundY - 145, 92, 145, "#e9d5ff", "#5a3a82", 2.2, 6);
    const bookColors = ["#f472b6", "#a78bfa", "#60a5fa", "#fbbf24", "#34d399"];
    for (let row = 0; row < 3; row++) {
      const sy = groundY - 145 + (row + 1) * 45;
      ctx.strokeStyle = "#5a3a82";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shelfX, sy);
      ctx.lineTo(shelfX + 92, sy);
      ctx.stroke();
      for (let b = 0; b < 5; b++) {
        drawSketchRect(
          shelfX + 8 + b * 15,
          sy - 32 + (b % 2) * 4,
          12,
          32 - (b % 2) * 4,
          bookColors[(row + b) % bookColors.length],
          "#5a3a82",
          1.5,
          2
        );
      }
    }

    // Standing Microphone on floor
    const micX = baseX + 785;
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(micX - 16, groundY);
    ctx.lineTo(micX + 16, groundY);
    ctx.moveTo(micX, groundY);
    ctx.lineTo(micX, groundY - 92);
    ctx.stroke();
    drawSketchRect(micX - 8, groundY - 108, 16, 22, "#cbb0f5", "#5a3a82", 2, 8);
  }

  // --- SCENE 3: ADA SCHOOL (School building with a festival stage) ---
  function drawScene3(baseX, groundY) {
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, "#ede4ff");
    grad.addColorStop(1, "#fff5fa");
    ctx.fillStyle = grad;
    ctx.fillRect(baseX, 0, SCENE_SPAN, groundY);

    drawPaperHills(baseX, groundY, "#e2ccff", "#ede9fe");

    // ADA School Building
    const bX = baseX + 110;
    const bW = 290;
    const bH = 165;
    drawSketchRect(bX, groundY - bH, bW, bH, "#fffdf9", "#5a3a82", 2.5, 6);
    // Roof pediment
    ctx.fillStyle = "#cbb0f5";
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bX - 12, groundY - bH);
    ctx.lineTo(bX + bW / 2, groundY - bH - 42);
    ctx.lineTo(bX + bW + 12, groundY - bH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Banner sign "ADA SCHOOL"
    drawSketchRect(bX + 65, groundY - bH + 14, 160, 28, "#f3e8ff", "#5a3a82", 2, 6);
    ctx.fillStyle = "#2f1b47";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ADA SCHOOL", bX + 145, groundY - bH + 33);

    // School Windows
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        drawSketchRect(
          bX + 26 + c * 64,
          groundY - bH + 54 + r * 48,
          42,
          32,
          "#dbeafe",
          "#5a3a82",
          1.8,
          4
        );
      }
    }

    // Art & Music Festival Stage next to school
    const stX = baseX + 440;
    const stW = 310;
    // Stage platform
    drawSketchRect(stX, groundY - 34, stW, 34, "#d8b4fe", "#5a3a82", 2.2, 4);
    // Stage poles & bunting
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(stX + 14, groundY - 34);
    ctx.lineTo(stX + 14, groundY - 155);
    ctx.moveTo(stX + stW - 14, groundY - 34);
    ctx.lineTo(stX + stW - 14, groundY - 155);
    ctx.stroke();

    // Festival arch & pastel triangle flags
    ctx.beginPath();
    ctx.quadraticCurveTo(stX + stW / 2, groundY - 120, stX + stW - 14, groundY - 155);
    ctx.moveTo(stX + 14, groundY - 155);
    ctx.quadraticCurveTo(stX + stW / 2, groundY - 122, stX + stW - 14, groundY - 155);
    ctx.stroke();

    const flagColors = ["#f472b6", "#facc15", "#a78bfa", "#34d399", "#fb7185"];
    for (let i = 0; i < 9; i++) {
      const fx = stX + 28 + i * 29;
      const fy = groundY - 147 + Math.sin((i / 8) * Math.PI) * 14;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 18, fy);
      ctx.lineTo(fx + 9, fy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Musical notes floating gently
    ctx.fillStyle = "#8963ba";
    ctx.font = "bold 20px serif";
    ctx.fillText("♪", stX + 85, groundY - 75);
    ctx.fillText("♫", stX + 225, groundY - 90);
  }

  // --- SCENE 4: GRADUATION (Outdoor ceremony at sunset, girl in green graduation gown holding a diploma) ---
  function drawScene4(baseX, groundY) {
    // Warm Sunset Sky (Lilac + Peach + Soft Gold)
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, "#d8b4fe");
    grad.addColorStop(0.55, "#fbcfe8");
    grad.addColorStop(1, "#fde68a");
    ctx.fillStyle = grad;
    ctx.fillRect(baseX, 0, SCENE_SPAN, groundY);

    // Glowing setting sun
    ctx.fillStyle = "rgba(255, 251, 235, 0.92)";
    ctx.beginPath();
    ctx.arc(baseX + 480, groundY - 55, 58, 0, Math.PI * 2);
    ctx.fill();

    drawPaperHills(baseX, groundY, "#e9d5ff", "#d9f99d");

    // Floral Ceremony Arch
    const archX = baseX + 240;
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(archX, groundY - 95, 78, Math.PI, 0);
    ctx.moveTo(archX - 78, groundY - 95);
    ctx.lineTo(archX - 78, groundY);
    ctx.moveTo(archX + 78, groundY - 95);
    ctx.lineTo(archX + 78, groundY);
    ctx.stroke();

    // Decorative flowers on arch
    for (let a = 0; a <= 8; a++) {
      const ang = Math.PI + (a / 8) * Math.PI;
      const fx = archX + Math.cos(ang) * 78;
      const fy = groundY - 95 + Math.sin(ang) * 78;
      ctx.fillStyle = a % 2 === 0 ? "#f472b6" : "#fffdf9";
      ctx.beginPath();
      ctx.arc(fx, fy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ceremonial Portrait / Standee of the Girl in a Green Graduation Gown holding a diploma
    const gx = baseX + 445;
    const gy = groundY;
    // Portrait frame / podium backdrop
    drawSketchRect(gx - 42, gy - 148, 84, 148, "rgba(255, 253, 249, 0.85)", "#5a3a82", 2, 12);

    // Long dark curly hair (back)
    ctx.fillStyle = "#241734";
    const curls = [
      [-18, -108, 12], [18, -108, 12], [-22, -92, 13], [22, -92, 13],
      [-20, -76, 12], [20, -76, 12], [0, -118, 16]
    ];
    curls.forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(gx + cx, gy + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    });

    // Green Graduation Gown
    ctx.fillStyle = "#15803d";
    ctx.strokeStyle = "#14532d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 15, gy - 84);
    ctx.lineTo(gx + 15, gy - 84);
    ctx.lineTo(gx + 26, gy - 14);
    ctx.lineTo(gx - 26, gy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold graduation stole
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx - 7, gy - 84);
    ctx.lineTo(gx - 9, gy - 38);
    ctx.moveTo(gx + 7, gy - 84);
    ctx.lineTo(gx + 9, gy - 38);
    ctx.stroke();

    // Face
    ctx.fillStyle = "#fde2d2";
    ctx.beginPath();
    ctx.arc(gx, gy - 102, 14, 0, Math.PI * 2);
    ctx.fill();
    // Happy eyes & smile
    ctx.fillStyle = "#241734";
    ctx.beginPath();
    ctx.arc(gx - 5, gy - 103, 1.8, 0, Math.PI * 2);
    ctx.arc(gx + 5, gy - 103, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#9d174d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(gx, gy - 99, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Graduation Mortarboard Cap
    ctx.fillStyle = "#14532d";
    ctx.beginPath();
    ctx.moveTo(gx, gy - 125);
    ctx.lineTo(gx + 22, gy - 117);
    ctx.lineTo(gx, gy - 110);
    ctx.lineTo(gx - 22, gy - 117);
    ctx.closePath();
    ctx.fill();
    // Tassel
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 117);
    ctx.lineTo(gx + 18, gy - 104);
    ctx.stroke();

    // Diploma held in hand
    ctx.save();
    ctx.translate(gx + 14, gy - 58);
    ctx.rotate(-0.4);
    drawSketchRect(-14, -4, 28, 8, "#ffffff", "#5a3a82", 1.6, 3);
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(-2, -4, 4, 8);
    ctx.restore();

    // Tossed graduation caps in the sky
    [140, 770].forEach((cx, idx) => {
      const cy = 68 + idx * 24;
      ctx.fillStyle = "#2f1b47";
      ctx.beginPath();
      ctx.moveTo(baseX + cx, cy - 8);
      ctx.lineTo(baseX + cx + 18, cy);
      ctx.lineTo(baseX + cx, cy + 8);
      ctx.lineTo(baseX + cx - 18, cy);
      ctx.closePath();
      ctx.fill();
    });
  }

  // --- SCENE 5: ADA UNIVERSITY (Modern campus building) ---
  function drawScene5(baseX, groundY) {
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, "#e9d5ff");
    grad.addColorStop(1, "#f8fafc");
    ctx.fillStyle = grad;
    ctx.fillRect(baseX, 0, SCENE_SPAN, groundY);

    drawPaperHills(baseX, groundY, "#ddd6fe", "#e2e8f0");

    // Modern ADA University Campus Building (Glass & Architectural Wings)
    const uX = baseX + 130;
    // Left modern wing
    drawSketchRect(uX, groundY - 150, 175, 150, "#f1f5f9", "#5a3a82", 2.2, 6);
    // Center glass atrium
    drawSketchRect(uX + 165, groundY - 195, 160, 195, "#e0f2fe", "#5a3a82", 2.5, 8);
    // Right modern wing
    drawSketchRect(uX + 315, groundY - 135, 145, 135, "#f3e8ff", "#5a3a82", 2.2, 6);

    // Glass atrium grid lines
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 1.6;
    for (let gx = uX + 190; gx < uX + 315; gx += 26) {
      ctx.beginPath();
      ctx.moveTo(gx, groundY - 190);
      ctx.lineTo(gx, groundY);
      ctx.stroke();
    }
    for (let gy = groundY - 165; gy < groundY; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(uX + 168, gy);
      ctx.lineTo(uX + 322, gy);
      ctx.stroke();
    }

    // Campus Sign "ADA UNIVERSITY"
    drawSketchRect(uX + 175, groundY - 184, 140, 26, "#2f1b47", "#5a3a82", 1.8, 6);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ADA UNIVERSITY", uX + 245, groundY - 167);

    // Campus trees & courtyard bench
    drawSketchRect(baseX + 760, groundY - 26, 56, 8, "#cbb0f5", "#5a3a82", 1.8, 3);
    ctx.fillStyle = "#5a3a82";
    ctx.fillRect(baseX + 768, groundY - 18, 4, 18);
    ctx.fillRect(baseX + 804, groundY - 18, 4, 18);
  }

  // --- SCENE 6: ROBOTICS LAB (Computers and a small educational robot following a black line) ---
  function drawScene6(baseX, groundY) {
    // Tech Lab Backdrop
    ctx.fillStyle = "#f5f0ff";
    ctx.fillRect(baseX, 0, SCENE_SPAN, groundY);

    // Subtle engineering grid
    ctx.strokeStyle = "#e6d8fa";
    ctx.lineWidth = 1;
    for (let x = baseX; x < baseX + SCENE_SPAN; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, groundY);
      ctx.stroke();
    }
    for (let y = 0; y < groundY; y += 36) {
      ctx.beginPath();
      ctx.moveTo(baseX, y);
      ctx.lineTo(baseX + SCENE_SPAN, y);
      ctx.stroke();
    }

    // Whiteboard with line-following algorithm diagram
    const wbX = baseX + 115;
    drawSketchRect(wbX, 42, 185, 105, "#ffffff", "#5a3a82", 2.5, 8);
    ctx.fillStyle = "#5a3a82";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "left";
    ctx.fillText("SITE 1101: LINE FOLLOWER", wbX + 14, 65);
    // Loop diagram on whiteboard
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(wbX + 92, 104, 52, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Lab Desk with Dual Computer Monitors
    const deskX = baseX + 335;
    drawSketchRect(deskX, groundY - 72, 210, 12, "#d8b4fe", "#5a3a82", 2, 4);
    ctx.fillStyle = "#5a3a82";
    ctx.fillRect(deskX + 16, groundY - 60, 8, 60);
    ctx.fillRect(deskX + 186, groundY - 60, 8, 60);

    // Monitor 1
    drawSketchRect(deskX + 24, groundY - 126, 72, 46, "#2f1b47", "#5a3a82", 2, 5);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(deskX + 32, groundY - 116, 38, 4);
    ctx.fillStyle = "#93c5fd";
    ctx.fillRect(deskX + 32, groundY - 106, 48, 4);
    ctx.fillRect(deskX + 64, groundY - 80, 10, 8);

    // Monitor 2
    drawSketchRect(deskX + 114, groundY - 126, 72, 46, "#2f1b47", "#5a3a82", 2, 5);
    ctx.fillStyle = "#f9a8d4";
    ctx.fillRect(deskX + 122, groundY - 116, 44, 4);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(deskX + 122, groundY - 106, 30, 4);
    ctx.fillRect(deskX + 145, groundY - 80, 10, 8);

    // Line-Following Track Mat & Animated Small Educational Robot (EV3 style)
    const trackX = baseX + 690;
    const trackW = 210;
    // White test mat on floor
    drawSketchRect(trackX, groundY - 8, trackW, 12, "#ffffff", "#5a3a82", 1.8, 4);
    // Thick black line on mat
    ctx.fillStyle = "#18181b";
    ctx.fillRect(trackX + 16, groundY - 5, trackW - 32, 6);

    // Robot glides back & forth along the black line (or stays steady if reduced motion)
    const patrolOffset = prefersReducedMotion
      ? 85
      : 85 + Math.sin(state.time * 2.2) * 58;
    const rx = trackX + 24 + patrolOffset;
    const ry = groundY - 8;

    // Robot body (white & lilac bricks)
    drawSketchRect(rx - 22, ry - 32, 44, 22, "#f8fafc", "#334155", 2, 4);
    drawSketchRect(rx - 14, ry - 42, 28, 12, "#cbb0f5", "#334155", 1.8, 3);
    // Wheels
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(rx - 13, ry - 8, 8, 0, Math.PI * 2);
    ctx.arc(rx + 13, ry - 8, 8, 0, Math.PI * 2);
    ctx.fill();
    // Downward color sensor beam
    ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
    ctx.beginPath();
    ctx.moveTo(rx + 14, ry - 14);
    ctx.lineTo(rx + 8, ry);
    ctx.lineTo(rx + 20, ry);
    ctx.closePath();
    ctx.fill();
  }

  /* ========================================================================
     9. COLLECTIBLE MEMORY ITEMS ON STAGE
     ======================================================================== */
  function drawCollectibleOnStage(sceneIdx, worldX, groundY) {
    if (state.collected[sceneIdx]) return;

    const bob = prefersReducedMotion ? 0 : Math.sin(state.time * 3.4 + sceneIdx) * 6;
    const itemY = groundY - 54 + bob;
    const isNear = Math.abs(state.playerX - worldX) <= 88;

    ctx.save();
    ctx.translate(worldX, itemY);

    // Dreamy aura ring
    const glowRadius = isNear ? 34 : 26;
    const radial = ctx.createRadialGradient(0, 0, 4, 0, 0, glowRadius);
    radial.addColorStop(0, "rgba(244, 180, 26, 0.55)");
    radial.addColorStop(1, "rgba(244, 180, 26, 0)");
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    const type = SCENES[sceneIdx].memoryType;
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 2;

    if (type === "star") {
      ctx.fillStyle = "#f4b41a";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 18 : 8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === "brush_mic") {
      // Paintbrush + Microphone crossed
      ctx.strokeStyle = "#8b5a2b";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-13, 13);
      ctx.lineTo(6, -6);
      ctx.stroke();
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(10, -10, 6, 0, Math.PI * 2);
      ctx.fill();
      // Microphone
      ctx.strokeStyle = "#5a3a82";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(12, 12);
      ctx.stroke();
      ctx.fillStyle = "#cbb0f5";
      ctx.beginPath();
      ctx.arc(-8, -8, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === "notebook") {
      drawSketchRect(-13, -16, 26, 32, "#e2ccff", "#5a3a82", 2, 4);
      ctx.beginPath();
      ctx.moveTo(-7, -16);
      ctx.lineTo(-7, 16);
      ctx.stroke();
    } else if (type === "diploma") {
      ctx.save();
      ctx.rotate(-0.6);
      drawSketchRect(-16, -5, 32, 10, "#fffdf9", "#5a3a82", 2, 4);
      ctx.fillStyle = "#e11d48";
      ctx.fillRect(-3, -5, 6, 10);
      ctx.restore();
    } else if (type === "laptop") {
      drawSketchRect(-16, -13, 32, 20, "#2f1b47", "#5a3a82", 2, 3);
      drawSketchRect(-20, 7, 40, 5, "#cbb0f5", "#5a3a82", 1.8, 2);
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("</>", 0, 1);
    } else if (type === "sensor") {
      drawSketchRect(-13, -13, 26, 26, "#4c1d95", "#2f1b47", 2, 4);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Prompt badge when player is within collect range
    if (isNear) {
      ctx.translate(0, -34);
      drawSketchRect(-42, -12, 84, 22, "#2f1b47", "#ffffff", 1.5, 11);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Collect ✦", 0, 3);
    }

    ctx.restore();
  }

  /* ========================================================================
     10. MAIN CHARACTER: GIRL WITH LONG DARK CURLY HAIR, LILAC SWEATER, WHITE SNEAKERS
     ======================================================================== */
  function drawMainCharacter(x, groundY) {
    const walking = state.isWalking && !prefersReducedMotion;
    const swing = walking ? Math.sin(state.walkCycle * 10) : 0;
    const bobY = walking ? Math.abs(Math.sin(state.walkCycle * 10)) * -3.5 : 0;

    ctx.save();
    ctx.translate(x, groundY + bobY);

    // Ground shadow
    ctx.fillStyle = "rgba(47, 27, 71, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, -bobY, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(state.facing, 1);

    // 1. Back layer of signature long dark curly hair
    ctx.fillStyle = "#231533";
    ctx.strokeStyle = "#160c21";
    ctx.lineWidth = 1.6;
    const backCurls = [
      [-14, -76, 12], [-18, -62, 13], [-19, -46, 13],
      [-16, -32, 11], [12, -74, 11], [14, -58, 11]
    ];
    backCurls.forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Legs & White Sneakers (animated stride)
    const leftLegAngle = swing * 0.42;
    const rightLegAngle = -swing * 0.42;

    function drawLeg(angle, offsetX) {
      ctx.save();
      ctx.translate(offsetX, -32);
      ctx.rotate(angle);
      // Dark lilac/indigo leggings
      ctx.fillStyle = "#3b2854";
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 9, 24, 4);
      ctx.fill();
      // White sneaker
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#5a3a82";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-5, 22, 15, 9, 4);
      ctx.fill();
      ctx.stroke();
      // Lilac sneaker stripe
      ctx.fillStyle = "#c084fc";
      ctx.fillRect(-1, 25, 7, 2.5);
      ctx.restore();
    }

    drawLeg(leftLegAngle, -4);
    drawLeg(rightLegAngle, 4);

    // 3. Back Arm (lilac sweater sleeve)
    ctx.save();
    ctx.translate(4, -58);
    ctx.rotate(swing * 0.35);
    drawSketchRect(-4, 0, 8, 22, "#c49df2", "#5a3a82", 1.8, 4);
    ctx.restore();

    // 4. Cozy Lilac Sweater Torso
    ctx.fillStyle = "#d4b5fa";
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13, -63, 26, 33, 9);
    ctx.fill();
    ctx.stroke();

    // Sweater ribbed hem & collar
    ctx.fillStyle = "#b98ef2";
    ctx.fillRect(-11, -35, 22, 5);
    ctx.beginPath();
    ctx.arc(2, -62, 6, 0, Math.PI);
    ctx.stroke();

    // 5. Head & Expressive Face
    ctx.fillStyle = "#fde2d2";
    ctx.strokeStyle = "#5a3a82";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(2, -77, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft rosy cheek
    ctx.fillStyle = "rgba(244, 114, 182, 0.38)";
    ctx.beginPath();
    ctx.arc(7, -74, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye & gentle smile (facing right in local space)
    ctx.fillStyle = "#231533";
    ctx.beginPath();
    ctx.arc(8, -78, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#831843";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(8, -73, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 6. Front signature curly hair crown & cascading curls
    ctx.fillStyle = "#231533";
    const frontCurls = [
      [-2, -91, 10], [8, -89, 8], [-11, -84, 10],
      [-13, -70, 10], [-14, -55, 10], [-12, -41, 9]
    ];
    frontCurls.forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cute lilac hair clip
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.arc(3, -86, 3, 0, Math.PI * 2);
    ctx.fill();

    // 7. Front Arm (lilac sweater sleeve)
    ctx.save();
    ctx.translate(-3, -58);
    ctx.rotate(-swing * 0.35);
    drawSketchRect(-4, 0, 8, 22, "#d4b5fa", "#5a3a82", 1.8, 4);
    // Hand
    ctx.fillStyle = "#fde2d2";
    ctx.beginPath();
    ctx.arc(0, 23, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  /* ========================================================================
     11. CAMERA, UPDATE LOOP & RENDER PIPELINE
     ======================================================================== */
  function getCameraX() {
    const target = state.playerX - viewW * 0.38;
    return Math.max(0, Math.min(WORLD_WIDTH - viewW, target));
  }

  function update(dt) {
    state.time += dt;

    // Update sparkles
    for (let i = state.sparkles.length - 1; i >= 0; i--) {
      const sp = state.sparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= dt * 1.4;
      if (sp.life <= 0) state.sparkles.splice(i, 1);
    }

    if (state.activeModal) {
      state.isWalking = false;
      return;
    }

    const moveLeft = state.keys.left || state.touch.left;
    const moveRight = state.keys.right || state.touch.right;
    const speed = 250; // px per second

    let dir = 0;
    if (moveLeft && !moveRight) dir = -1;
    else if (moveRight && !moveLeft) dir = 1;

    if (dir !== 0) {
      state.isWalking = true;
      state.facing = dir;
      state.playerX += dir * speed * dt;
      state.playerX = Math.max(44, Math.min(WORLD_WIDTH - 44, state.playerX));
      state.walkCycle += dt;
    } else {
      state.isWalking = false;
    }

    // Determine current scene index (0..5)
    const newSceneIndex = Math.max(
      0,
      Math.min(SCENES.length - 1, Math.floor(state.playerX / SCENE_SPAN))
    );
    if (newSceneIndex !== state.currentSceneIndex) {
      state.currentSceneIndex = newSceneIndex;
      const sc = SCENES[newSceneIndex];
      sceneTitleEl.textContent = `${sc.id}. ${sc.title}`;
    }

    // Highlight Collect button when player stands near an uncollected memory
    if (isPlayerNearUncollectedMemory()) {
      btnCollect.classList.add("ready");
    } else {
      btnCollect.classList.remove("ready");
    }
  }

  function render() {
    ctx.clearRect(0, 0, viewW, viewH);

    const groundY = viewH - 48;
    const cameraX = getCameraX();

    ctx.save();
    ctx.translate(-cameraX, 0);

    // Render visible scenes
    const firstVisible = Math.max(0, Math.floor(cameraX / SCENE_SPAN));
    const lastVisible = Math.min(
      SCENES.length - 1,
      Math.floor((cameraX + viewW) / SCENE_SPAN)
    );

    for (let i = firstVisible; i <= lastVisible; i++) {
      const baseX = i * SCENE_SPAN;
      if (i === 0) drawScene1(baseX, groundY);
      else if (i === 1) drawScene2(baseX, groundY);
      else if (i === 2) drawScene3(baseX, groundY);
      else if (i === 3) drawScene4(baseX, groundY);
      else if (i === 4) drawScene5(baseX, groundY);
      else if (i === 5) drawScene6(baseX, groundY);

      // Decorative drifting clouds in outdoor scenes (0, 2, 3, 4)
      if (i !== 1 && i !== 5) {
        const drift = prefersReducedMotion ? 0 : Math.sin(state.time * 0.4 + i) * 14;
        drawCloud(baseX + 260 + drift, 54, 0.85);
        drawCloud(baseX + 680 - drift, 42, 0.72);
      }

      // Scrapbook page divider stitched line between scenes
      if (i > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(107, 76, 140, 0.35)";
        ctx.setLineDash([7, 7]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(baseX, 14);
        ctx.lineTo(baseX, groundY);
        ctx.stroke();
        ctx.restore();
      }

      // Draw collectible memory item
      drawCollectibleOnStage(i, getMemoryWorldX(i), groundY);
    }

    // Continuous Scrapbook Ground Path
    ctx.fillStyle = "#f3e8ff";
    ctx.fillRect(0, groundY, WORLD_WIDTH, viewH - groundY);
    ctx.strokeStyle = "#6b4c8c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(WORLD_WIDTH, groundY);
    ctx.stroke();

    // Stitched dashed path line
    ctx.save();
    ctx.strokeStyle = "#b794f4";
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 14);
    ctx.lineTo(WORLD_WIDTH, groundY + 14);
    ctx.stroke();
    ctx.restore();

    // Draw Main Character
    drawMainCharacter(state.playerX, groundY);

    // Draw Sparkle Particles
    state.sparkles.forEach((sp) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }

  /* ========================================================================
     12. INITIALIZATION & ANIMATION LOOP
     ======================================================================== */
  let lastTimestamp = 0;
  let frameId = 0;
  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;

    update(dt);
    render();
    frameId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (frameId) return;
    lastTimestamp = 0;
    frameId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    state.keys.left = state.keys.right = false;
    state.touch.left = state.touch.right = false;
  }

  // Integration: the script is deferred, so the page is ready here.
  renderHudStars();
  resizeCanvas();
  startLoop();

  // Integration: stop drawing while the game is scrolled out of view
  // (inside an iframe the observer watches the visitor's real viewport).
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) startLoop();
      else stopLoop();
    }).observe(gameContainer);
  }
})();
