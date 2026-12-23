/* =====================================================================
   BIRTHDAY STORY — Interactive 9-Page Controller & FX Engine
   ===================================================================== */

(() => {
  const TOTAL_PAGES = 9;
  const STORAGE_NAME_KEY = "birthday_recipient_name_v1";
  const STORAGE_WISHES_KEY = "birthday_lantern_wishes_v1";
  const STORAGE_CHEERS_KEY = "birthday_cheers_count_v1";

  const PAGE_TITLES = [
    "Hurray!",
    "Birthday Wish",
    "Cut the Cake",
    "Notepaper",
    "Naruto Wish",
    "Balloons",
    "Memories",
    "Thank You",
    "Celebrate!"
  ];

  // State
  let currentPage = 1;
  let recipientName = localStorage.getItem(STORAGE_NAME_KEY) || "boruto";
  const visitedPages = new Set([1]);
  let cheersCount = parseInt(localStorage.getItem(STORAGE_CHEERS_KEY) || "0", 10) || 0;

  // DOM refs
  const body = document.body;
  const pages = Array.from(document.querySelectorAll(".page"));
  const pageCounter = document.getElementById("page-counter");
  const progressFill = document.getElementById("progress-rail-fill");
  const progressDots = document.getElementById("progress-dots");
  const prevBtn = document.getElementById("prev-page-btn");
  const nextBtn = document.getElementById("next-page-btn");
  const navCaption = document.getElementById("nav-caption");
  const musicToggle = document.getElementById("music-toggle");
  const lanternSky = document.getElementById("lantern-sky");

  // Audio shorthand
  const sfx = window.BirthdayAudio || {
    startMusic: () => false,
    stopMusic: () => false,
    toggleMusic: () => false,
    resumeIfEnabled: () => false,
    isPlaying: () => false,
    playSparkle: () => {},
    playBalloonPop: () => {},
    playBlowCandle: () => {},
    playFanfare: () => {},
    playEnvelope: () => {},
    playCheers: () => {},
    playPageTurn: () => {}
  };

  /* -------------------------------------------------------------------
     RECIPIENT NAME PERSONALIZATION
     ------------------------------------------------------------------- */
  function applyRecipientName(name) {
    recipientName = (name || "boruto").trim() || "boruto";
    localStorage.setItem(STORAGE_NAME_KEY, recipientName);
    document.title = `Hurray! It's Your Birthday, ${recipientName} ✨`;
    document.querySelectorAll("[data-recipient]").forEach((el) => {
      el.textContent = recipientName;
    });
    const headerLabel = document.getElementById("header-name-label");
    if (headerLabel) headerLabel.textContent = recipientName;

    // Refresh dynamic texts that embed recipient name
    renderNarutoWish(narutoIndex, false);
    if (currentPage === 4) {
      renderNote(currentNoteIndex, false);
    }
  }

  /* -------------------------------------------------------------------
     CONFETTI, SPARKLES, FIREWORKS CANVAS ENGINE
     ------------------------------------------------------------------- */
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");
  const ambientCanvas = document.getElementById("ambient-canvas");
  const ambCtx = ambientCanvas.getContext("2d");

  let fxParticles = [];
  let ambientParticles = [];
  let fireworksAutoTimer = null;

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    [fxCanvas, ambientCanvas].forEach((canvas) => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      const c = canvas.getContext("2d");
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    seedAmbientParticles();
  }

  function seedAmbientParticles() {
    const count = window.innerWidth < 640 ? 22 : 38;
    ambientParticles = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 3.2 + 1.2,
      vx: (Math.random() - 0.5) * 0.32,
      vy: -(Math.random() * 0.45 + 0.16),
      alpha: Math.random() * 0.55 + 0.2,
      hue: Math.random() > 0.5 ? 345 : 40
    }));
  }

  const CONFETTI_COLORS = [
    "#ff6b8b", "#ffb830", "#ff8c5a", "#7c6cf0", "#34c3a4", "#ffd166", "#56ccf2", "#ffffff"
  ];

  function burstConfetti(originX, originY, count = 65, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (Math.random() * 7 + 3) * power;
      fxParticles.push({
        type: "confetti",
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5 * power,
        size: Math.random() * 8 + 4,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        life: 1,
        decay: Math.random() * 0.008 + 0.008,
        gravity: 0.18
      });
    }
  }

  function burstColorSpark(originX, originY, color, count = 28) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const speed = Math.random() * 5.5 + 2.5;
      fxParticles.push({
        type: "spark",
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4.5 + 2.5,
        color,
        life: 1,
        decay: Math.random() * 0.018 + 0.016,
        gravity: 0.08
      });
    }
  }

  function launchFirework(targetX, targetY) {
    const x = targetX ?? window.innerWidth * (0.18 + Math.random() * 0.64);
    const y = targetY ?? window.innerHeight * (0.14 + Math.random() * 0.34);
    const hue = Math.floor(Math.random() * 360);
    const count = 48;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const speed = Math.random() * 4.8 + 1.8;
      fxParticles.push({
        type: "spark",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3.6 + 1.8,
        color: `hsl(${(hue + Math.random() * 35) % 360}, 95%, 68%)`,
        life: 1,
        decay: Math.random() * 0.014 + 0.01,
        gravity: 0.055
      });
    }
  }

  function launchShootingStar() {
    const startX = window.innerWidth * (0.1 + Math.random() * 0.45);
    const startY = window.innerHeight * (0.08 + Math.random() * 0.22);
    for (let i = 0; i < 24; i++) {
      fxParticles.push({
        type: "spark",
        x: startX + i * 10,
        y: startY + i * 3.6,
        vx: 5.2,
        vy: 1.9,
        size: Math.max(1.2, 4.5 - i * 0.14),
        color: i < 5 ? "#fff9e6" : "#ffd166",
        life: 1,
        decay: 0.02 + i * 0.0005,
        gravity: 0
      });
    }
  }

  function animationLoop() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Ambient canvas
    ambCtx.clearRect(0, 0, w, h);
    const isNight = currentPage === 9;
    for (const p of ambientParticles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      ambCtx.beginPath();
      ambCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ambCtx.fillStyle = isNight
        ? `rgba(255, 224, 150, ${p.alpha})`
        : `hsla(${p.hue}, 86%, 72%, ${p.alpha * 0.7})`;
      ambCtx.fill();
    }

    // FX canvas
    fxCtx.clearRect(0, 0, w, h);
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life -= p.decay;
      if (p.life <= 0) {
        fxParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      if (p.type === "confetti") {
        p.vx *= 0.985;
        p.rot += p.vRot;
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, p.life);
        fxCtx.translate(p.x, p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillStyle = p.color;
        fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
        fxCtx.restore();
      } else {
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, p.life);
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fxCtx.fillStyle = p.color;
        fxCtx.fill();
        fxCtx.restore();
      }
    }

    requestAnimationFrame(animationLoop);
  }

  resizeCanvases();
  window.addEventListener("resize", resizeCanvases);
  requestAnimationFrame(animationLoop);

  /* -------------------------------------------------------------------
     PROGRESS DOTS & PAGE NAVIGATION
     ------------------------------------------------------------------- */
  function buildProgressDots() {
    progressDots.innerHTML = "";
    for (let i = 1; i <= TOTAL_PAGES; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot-btn";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", `Go to page ${i}: ${PAGE_TITLES[i - 1]}`);
      dot.title = `${i}. ${PAGE_TITLES[i - 1]}`;
      dot.addEventListener("click", () => goToPage(i));
      progressDots.appendChild(dot);
    }
  }

  function goToPage(target, playSound = true) {
    const num = Math.max(1, Math.min(TOTAL_PAGES, target));
    currentPage = num;
    visitedPages.add(num);
    body.dataset.page = String(num);

    pages.forEach((p) => {
      const pNum = Number(p.dataset.page);
      p.classList.toggle("active", pNum === num);
    });

    const dots = progressDots.querySelectorAll(".dot-btn");
    dots.forEach((dot, idx) => {
      const pNum = idx + 1;
      dot.classList.toggle("active", pNum === num);
      dot.classList.toggle("visited", visitedPages.has(pNum));
      dot.setAttribute("aria-selected", String(pNum === num));
    });

    pageCounter.textContent = `${String(num).padStart(2, "0")} / 0${TOTAL_PAGES}`;
    progressFill.style.width = `${(num / TOTAL_PAGES) * 100}%`;
    prevBtn.disabled = num === 1;
    nextBtn.disabled = num === TOTAL_PAGES;
    nextBtn.querySelector("span").textContent = num === TOTAL_PAGES - 1 ? "Grand Finale" : num === TOTAL_PAGES ? "Done!" : "Next Page";
    navCaption.innerHTML = `<strong>${PAGE_TITLES[num - 1]}</strong> · Page ${num} of ${TOTAL_PAGES}`;

    window.scrollTo({ top: 0, behavior: "smooth" });
    if (history.replaceState) {
      history.replaceState(null, "", `#page-${num}`);
    }

    if (playSound) sfx.playPageTurn();

    // Stop auto fireworks & cake countdown when leaving their pages
    if (num !== 9 && fireworksAutoTimer) {
      clearInterval(fireworksAutoTimer);
      fireworksAutoTimer = null;
    }
    if (num !== 3) {
      clearCakeAutoAdvance();
    }

    // Per-page entry moments
    if (num === 1) {
      setTimeout(() => burstConfetti(window.innerWidth * 0.5, window.innerHeight * 0.3, 45, 0.9), 260);
    } else if (num === 4) {
      renderNote(currentNoteIndex, true);
    } else if (num === 9) {
      burstConfetti(window.innerWidth * 0.2, window.innerHeight * 0.35, 50, 1.05);
      burstConfetti(window.innerWidth * 0.8, window.innerHeight * 0.35, 50, 1.05);
      launchFirework();
      if (!fireworksAutoTimer) {
        fireworksAutoTimer = setInterval(() => {
          if (currentPage === 9) launchFirework();
        }, 2800);
      }
      spawnAmbientLanterns();
    }
  }

  prevBtn.addEventListener("click", () => goToPage(currentPage - 1));
  nextBtn.addEventListener("click", () => goToPage(currentPage + 1));

  // Keyboard navigation (ignore when typing in inputs)
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight") goToPage(currentPage + 1);
    if (e.key === "ArrowLeft") goToPage(currentPage - 1);
    if (e.key === "Escape") closeAllModals();
  });

  // Gentle mobile swipe support
  let touchStartX = null;
  document.getElementById("stage").addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
  }, { passive: true });
  document.getElementById("stage").addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 72) {
      if (dx < 0 && currentPage < TOTAL_PAGES) goToPage(currentPage + 1);
      if (dx > 0 && currentPage > 1) goToPage(currentPage - 1);
    }
  }, { passive: true });

  // Music toggle (always ON by default; unlocks automatically on first click/tap/key)
  function updateMusicButton(playing) {
    musicToggle.setAttribute("aria-pressed", String(playing));
    musicToggle.querySelector(".icon-label").textContent = playing ? "Playing" : "Muted";
  }

  let userManuallyMuted = false;

  musicToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const playing = sfx.toggleMusic();
    userManuallyMuted = !playing;
    updateMusicButton(playing);
  });

  function enableAlwaysOnMusic() {
    if (userManuallyMuted) return;
    sfx.startMusic();
    updateMusicButton(true);
  }

  function unlockAudioOnGesture(e) {
    if (userManuallyMuted) return;
    if (e.target && e.target.closest && e.target.closest("#music-toggle")) return;
    if (sfx.resumeIfEnabled()) {
      document.removeEventListener("pointerdown", unlockAudioOnGesture);
      document.removeEventListener("keydown", unlockAudioOnGesture);
      document.removeEventListener("touchstart", unlockAudioOnGesture);
    }
  }

  enableAlwaysOnMusic();
  document.addEventListener("pointerdown", unlockAudioOnGesture, { passive: true });
  document.addEventListener("keydown", unlockAudioOnGesture, { passive: true });
  document.addEventListener("touchstart", unlockAudioOnGesture, { passive: true });

  /* -------------------------------------------------------------------
     PAGE 1: HERO BUTTONS
     ------------------------------------------------------------------- */
  document.getElementById("start-journey-btn").addEventListener("click", () => {
    sfx.playSparkle();
    goToPage(2);
  });
  document.getElementById("hero-confetti-btn").addEventListener("click", () => {
    sfx.playFanfare();
    burstConfetti(window.innerWidth * 0.25, window.innerHeight * 0.45, 55, 1.1);
    burstConfetti(window.innerWidth * 0.75, window.innerHeight * 0.45, 55, 1.1);
  });

  /* -------------------------------------------------------------------
     PAGE 2: SHOOTING STAR WISH
     ------------------------------------------------------------------- */
  const starMessages = [
    "Your wish is flying straight to the stars! ✨",
    "May this dream bloom even brighter than you imagined! 🌟",
    "Star delivered! Good luck & warm smiles are on the way! 💛",
    "Close your eyes for a second—something wonderful is coming! 🌠"
  ];
  let starClicks = 0;
  document.getElementById("shooting-star-btn").addEventListener("click", () => {
    sfx.playSparkle();
    launchShootingStar();
    burstColorSpark(window.innerWidth * 0.5, window.innerHeight * 0.3, "#ffd166", 26);
    const toast = document.getElementById("star-wish-toast");
    toast.textContent = starMessages[starClicks % starMessages.length];
    starClicks += 1;
  });

  /* -------------------------------------------------------------------
     PAGE 3: INTERACTIVE 5-SLICE CAKE CUTTING
     ------------------------------------------------------------------- */
  const TOTAL_SLICES = 5;
  const candles = Array.from(document.querySelectorAll(".candle"));
  const cakePieces = Array.from(document.querySelectorAll(".cake-piece"));
  const cakeBannerText = document.getElementById("cake-banner-text");
  const cakeStage = document.getElementById("cake-stage");
  const cakeKnife = document.getElementById("cake-knife");
  const servedCountEl = document.getElementById("served-count");
  const blowBtn = document.getElementById("blow-candles-btn");
  const cutBtn = document.getElementById("cut-cake-btn");
  const cutLabel = document.getElementById("cut-cake-label");
  const resetCakeBtn = document.getElementById("reset-cake-btn");
  const cakeStatus = document.getElementById("cake-status-text");
  const cakeMsg = document.getElementById("cake-celebration-msg");

  let slicesCut = 0;
  let isSlicing = false;
  let cakeAdvanceInterval = null;
  let cakeAdvanceTimeout = null;

  function clearCakeAutoAdvance() {
    if (cakeAdvanceInterval) {
      clearInterval(cakeAdvanceInterval);
      cakeAdvanceInterval = null;
    }
    if (cakeAdvanceTimeout) {
      clearTimeout(cakeAdvanceTimeout);
      cakeAdvanceTimeout = null;
    }
  }

  function startCakeAutoAdvance() {
    clearCakeAutoAdvance();
    let secondsLeft = 5;
    cakeStatus.textContent = `All 5 slices enjoyed! Moving to your Notepaper in ${secondsLeft}s...`;

    // Extra joyful celebration bursts!
    sfx.playFanfare();
    launchFirework(window.innerWidth * 0.28, window.innerHeight * 0.26);
    setTimeout(() => launchFirework(window.innerWidth * 0.72, window.innerHeight * 0.24), 320);
    setTimeout(() => {
      if (currentPage === 3 && slicesCut === TOTAL_SLICES) {
        burstConfetti(window.innerWidth * 0.22, window.innerHeight * 0.42, 65, 1.1);
        burstConfetti(window.innerWidth * 0.78, window.innerHeight * 0.42, 65, 1.1);
        sfx.playSparkle();
      }
    }, 900);

    cakeAdvanceInterval = setInterval(() => {
      if (currentPage !== 3 || slicesCut < TOTAL_SLICES) {
        clearCakeAutoAdvance();
        return;
      }
      secondsLeft -= 1;
      if (secondsLeft > 0) {
        cakeStatus.textContent = `All 5 slices enjoyed! Moving to your Notepaper in ${secondsLeft}s...`;
      } else {
        clearInterval(cakeAdvanceInterval);
        cakeAdvanceInterval = null;
      }
    }, 1000);

    cakeAdvanceTimeout = setTimeout(() => {
      clearCakeAutoAdvance();
      if (currentPage === 3 && slicesCut === TOTAL_SLICES) {
        goToPage(4);
      }
    }, 5000);
  }

  const SLICE_MESSAGES = [
    (n) => `Slice 1 of 5 cut! First sweet bite goes to ${n}! 🍰`,
    (n) => `Slice 2 of 5 cut! Saving extra frosting for ${n}! ✨`,
    (n) => `Slice 3 of 5 cut! Halfway through the cake—yum! 🎂`,
    (n) => `Slice 4 of 5 cut! One last delicious slice left! 😋`,
    (n) => `All 5 slices are gone! Happy Birthday, ${n}—hope it was sweet! 🎉🍰`
  ];

  function blowCandle(candle) {
    if (!candle.classList.contains("lit")) return;
    candle.classList.remove("lit");
    candle.classList.remove("puff");
    void candle.offsetWidth;
    candle.classList.add("puff");
    sfx.playBlowCandle();
    checkCandlesOut();
  }

  function checkCandlesOut() {
    const remaining = candles.filter((c) => c.classList.contains("lit")).length;
    if (remaining === 0 && slicesCut === 0) {
      cakeStatus.textContent = "Yay! All candles are out—now cut all 5 slices one by one!";
      sfx.playSparkle();
    } else if (remaining > 0 && slicesCut === 0) {
      cakeStatus.textContent = `${remaining} glowing candle${remaining === 1 ? "" : "s"} left—make a silent wish and blow them out!`;
    }
  }

  function updateCakeControls() {
    if (slicesCut >= TOTAL_SLICES) {
      cutBtn.disabled = true;
      cutLabel.textContent = "All 5 Cut!";
    } else {
      cutBtn.disabled = false;
      cutLabel.textContent = slicesCut === TOTAL_SLICES - 1
        ? "Cut Last Slice (5 / 5)"
        : `Cut Slice (${slicesCut + 1} / ${TOTAL_SLICES})`;
    }
    servedCountEl.textContent = slicesCut > 0 ? `${slicesCut} / ${TOTAL_SLICES} served` : "";
  }

  candles.forEach((candle) => {
    candle.addEventListener("click", () => blowCandle(candle));
  });

  blowBtn.addEventListener("click", () => {
    candles.forEach((c, i) => setTimeout(() => blowCandle(c), i * 160));
  });

  cutBtn.addEventListener("click", () => {
    if (slicesCut >= TOTAL_SLICES || isSlicing) return;
    isSlicing = true;

    // Blow any remaining lit candles smoothly on the first cut
    candles.forEach((c) => {
      if (c.classList.contains("lit")) {
        c.classList.remove("lit");
        c.classList.add("puff");
      }
    });

    // Cut from right to left (index 4 -> 3 -> 2 -> 1 -> 0)
    const pieceIndex = TOTAL_SLICES - 1 - slicesCut;
    const targetPiece = cakePieces[pieceIndex];
    const stageRect = cakeStage.getBoundingClientRect();
    const pieceRect = targetPiece.getBoundingClientRect();

    // Align knife directly over the current cut seam (handles responsive scale)
    const scale = stageRect.width / (cakeStage.offsetWidth || stageRect.width) || 1;
    const knifeOffsetX = (pieceRect.left - stageRect.left) / scale - 34;
    cakeKnife.style.setProperty("--knife-x", `${knifeOffsetX}px`);
    cakeKnife.classList.remove("slicing");
    void cakeKnife.offsetWidth;
    cakeKnife.classList.add("slicing");
    sfx.playFanfare();

    setTimeout(() => {
      targetPiece.classList.add("cut-out");
      if (pieceIndex > 0) {
        cakePieces[pieceIndex - 1].classList.add("exposed-right");
      }

      // Hide "Happy B'Day" label once middle piece is cut so no floating text stays
      if (slicesCut >= 1) {
        cakeBannerText.classList.add("hidden-text");
      }

      // Remove candles cleanly as their supporting slices disappear
      if (pieceIndex === 3) candles[2]?.classList.add("removed");
      if (pieceIndex === 2) candles[1]?.classList.add("removed");
      if (pieceIndex === 1) candles[0]?.classList.add("removed");

      slicesCut += 1;
      cakeStage.classList.add("has-cuts");
      resetCakeBtn.classList.remove("hidden");
      updateCakeControls();

      const burstX = pieceRect.left + pieceRect.width / 2;
      const burstY = pieceRect.top + pieceRect.height * 0.45;
      if (slicesCut === TOTAL_SLICES) {
        burstConfetti(stageRect.left + stageRect.width * 0.5, stageRect.top + stageRect.height * 0.45, 90, 1.15);
        cakeMsg.textContent = SLICE_MESSAGES[slicesCut - 1](recipientName);
        startCakeAutoAdvance();
      } else {
        burstConfetti(burstX, burstY, 36, 0.85);
        const left = TOTAL_SLICES - slicesCut;
        cakeStatus.textContent = `${left} slice${left === 1 ? "" : "s"} remaining—keep cutting!`;
        cakeMsg.textContent = SLICE_MESSAGES[slicesCut - 1](recipientName);
      }
      isSlicing = false;
    }, 460);
  });

  resetCakeBtn.addEventListener("click", () => {
    clearCakeAutoAdvance();
    slicesCut = 0;
    isSlicing = false;
    cakeStage.classList.remove("has-cuts");
    cakeKnife.classList.remove("slicing");
    cakeBannerText.classList.remove("hidden-text");
    cakePieces.forEach((p) => {
      p.classList.remove("cut-out", "exposed-right");
    });
    candles.forEach((c) => {
      c.classList.add("lit");
      c.classList.remove("puff", "removed");
    });
    cakeStatus.textContent = "Tap the glowing candles (or use the button) to blow them out, then make the first birthday cut!";
    cakeMsg.textContent = "";
    resetCakeBtn.classList.add("hidden");
    updateCakeControls();
  });

  /* -------------------------------------------------------------------
     PAGE 4: NOTEPAPER HANDWRITTEN WISHES
     ------------------------------------------------------------------- */
  const noteDate = document.getElementById("note-date");
  const noteLinesEl = document.getElementById("handwritten-lines");
  const noteSignEl = document.getElementById("note-sign");
  let currentNoteIndex = 0;

  function getNotes() {
    return [
      {
        label: "Note 1 · For Today",
        lines: [
          "Pause for a tiny moment and soak it in—",
          "today belongs completely to you.",
          "May your smile come easy, your plate stay full,",
          "and every hour feel light, warm, and golden.",
          "You deserve a day as lovely as your heart."
        ],
        sign: "— Always cheering for you ✎"
      },
      {
        label: "Note 2 · For This Year",
        lines: [
          "Here is to new mornings that excite you,",
          "brave leaps that reward you with joy,",
          "quiet evenings that restore your peace,",
          "and surprises that make you whisper, “wow.”",
          "May every month treat you gently."
        ],
        sign: "— With warmest wishes 💛"
      },
      {
        label: "Note 3 · Always",
        lines: [
          "No matter how busy or loud life gets,",
          "never forget how much light you carry.",
          "Thank you for being kind, real, and steady.",
          "Stay wonderful, stay curious, stay you—",
          `happy birthday, ${recipientName}. Always.`
        ],
        sign: "— From someone truly grateful ♡"
      }
    ];
  }

  function renderNote(index, animate = true) {
    const notes = getNotes();
    const note = notes[(index + notes.length) % notes.length];
    currentNoteIndex = (index + notes.length) % notes.length;
    noteDate.textContent = note.label;
    noteSignEl.textContent = note.sign;
    noteLinesEl.innerHTML = "";
    note.lines.forEach((line, idx) => {
      const span = document.createElement("span");
      span.className = "handwritten-line";
      span.textContent = line;
      span.style.animationDelay = animate ? `${idx * 0.28}s` : "0s";
      if (!animate) {
        span.style.opacity = "1";
        span.style.transform = "none";
      }
      noteLinesEl.appendChild(span);
    });
  }

  document.getElementById("prev-note-btn").addEventListener("click", () => {
    sfx.playPageTurn();
    renderNote(currentNoteIndex - 1, true);
  });
  document.getElementById("next-note-btn").addEventListener("click", () => {
    sfx.playPageTurn();
    renderNote(currentNoteIndex + 1, true);
  });
  document.getElementById("replay-note-btn").addEventListener("click", () => {
    sfx.playSparkle();
    renderNote(currentNoteIndex, true);
  });

  /* -------------------------------------------------------------------
     PAGE 5: CUTE NARUTO WISHES
     ------------------------------------------------------------------- */
  let narutoIndex = 0;
  const narutoWishText = document.getElementById("naruto-wish-text");
  const narutoWishIdx = document.getElementById("naruto-wish-index");
  const narutoPortrait = document.getElementById("naruto-bounce-target");

  function getNarutoWishes() {
    return [
      `“Happy Birthday, ${recipientName}! Believe it! No matter how big your dream is, never ever give up on it—and today, extra ramen and cake are officially mandatory!”`,
      `“Hey ${recipientName}! That’s your ninja way: keep smiling bright, protect the people you care about, and turn every tough mission into a victory. Dattebayo!”`,
      `“Whoa, a whole new level unlocked! If anyone asks who’s the coolest hero celebrating today, I’ll shout ‘${recipientName}!’ all across the village!”`,
      `“Even a future Hokage needs a peaceful birthday break! Sit back, eat the biggest slice, make a giant wish, and celebrate like a champion!”`,
      `“Count on me to cheer for you every single day of this new year, ${recipientName}! You’ve got amazing things ahead—I can feel it in my chakra! 🍥”`
    ];
  }

  function renderNarutoWish(idx, hop = true) {
    const wishes = getNarutoWishes();
    narutoIndex = (idx + wishes.length) % wishes.length;
    narutoWishText.textContent = wishes[narutoIndex];
    narutoWishIdx.textContent = `${narutoIndex + 1} / ${wishes.length}`;
    if (hop) {
      narutoPortrait.classList.remove("cheer-hop");
      void narutoPortrait.offsetWidth;
      narutoPortrait.classList.add("cheer-hop");
      const rect = narutoPortrait.getBoundingClientRect();
      burstColorSpark(rect.left + rect.width / 2, rect.top + rect.height / 2, "#ff9e2c", 22);
    }
  }

  document.getElementById("next-naruto-btn").addEventListener("click", () => {
    sfx.playSparkle();
    renderNarutoWish(narutoIndex + 1, true);
  });

  function triggerNarutoCheer() {
    sfx.playFanfare();
    narutoPortrait.classList.remove("cheer-hop");
    void narutoPortrait.offsetWidth;
    narutoPortrait.classList.add("cheer-hop");
    const rect = narutoPortrait.getBoundingClientRect();
    burstColorSpark(rect.left + rect.width / 2, rect.top + rect.height / 2, "#ff7a18", 24);
    burstColorSpark(rect.left + rect.width / 2, rect.top + rect.height / 2, "#38bdf8", 18);
  }

  document.getElementById("naruto-cheer-btn").addEventListener("click", triggerNarutoCheer);
  narutoPortrait.addEventListener("click", triggerNarutoCheer);

  /* -------------------------------------------------------------------
     PAGE 6: POP THE BALLOONS
     ------------------------------------------------------------------- */
  const balloonSky = document.getElementById("balloon-sky");
  const poppedCountEl = document.getElementById("popped-count");
  const totalBalloonsEl = document.getElementById("total-balloons");
  const popNoteBanner = document.getElementById("pop-note-banner");
  const collectedNotesEl = document.getElementById("collected-notes");

  const BALLOON_DATA = [
    { color: "#ff5d8f", note: "You make ordinary days feel noticeably brighter. ✨" },
    { color: "#ffb703", note: "May your biggest silent wish quietly come true this year. 🌟" },
    { color: "#6c63ff", note: "Your kindness is rarer—and more loved—than you realize. 💜" },
    { color: "#2ec4b6", note: "Wishing you peaceful sleep, fun trips, and zero stress! 🌿" },
    { color: "#ff7f50", note: "Never stop chasing the things that make your eyes light up. 🔥" },
    { color: "#ec4899", note: "Sending you the biggest, warmest birthday hug today! 🤗" },
    { color: "#3b82f6", note: "More inside jokes, late-night snacks, and golden memories ahead! 💙" },
    { color: "#f59e0b", note: "You are genuinely worth celebrating—today and every day. 💛" }
  ];

  let poppedCount = 0;

  function renderBalloons() {
    balloonSky.innerHTML = "";
    collectedNotesEl.innerHTML = "";
    poppedCount = 0;
    poppedCountEl.textContent = "0";
    totalBalloonsEl.textContent = String(BALLOON_DATA.length);
    popNoteBanner.textContent = "Tap any balloon above to unlock your first note! ✨";

    BALLOON_DATA.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "balloon-btn";
      btn.style.animationDelay = `${(idx * 0.35).toFixed(2)}s`;
      btn.setAttribute("aria-label", `Pop balloon ${idx + 1}`);

      const bodyDiv = document.createElement("div");
      bodyDiv.className = "balloon-body";
      bodyDiv.style.background = `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.45) 0%, ${item.color} 58%, ${item.color} 100%)`;
      bodyDiv.textContent = String(idx + 1);

      const knot = document.createElement("div");
      knot.className = "balloon-knot";
      knot.style.background = item.color;

      const str = document.createElement("div");
      str.className = "balloon-string";

      btn.append(bodyDiv, knot, str);

      const popBalloon = () => {
        if (btn.classList.contains("popped")) return;
        const rect = bodyDiv.getBoundingClientRect();
        btn.classList.add("popped");
        sfx.playBalloonPop();
        burstColorSpark(rect.left + rect.width / 2, rect.top + rect.height / 2, item.color, 30);

        poppedCount += 1;
        poppedCountEl.textContent = String(poppedCount);

        popNoteBanner.textContent = `🎈 Note #${idx + 1}: ${item.note}`;
        popNoteBanner.classList.remove("flash");
        void popNoteBanner.offsetWidth;
        popNoteBanner.classList.add("flash");

        const chip = document.createElement("div");
        chip.className = "note-chip-card";
        chip.style.borderLeftColor = item.color;
        chip.innerHTML = `<strong>#${idx + 1}</strong> · ${item.note}`;
        collectedNotesEl.appendChild(chip);

        if (poppedCount === BALLOON_DATA.length) {
          setTimeout(() => {
            sfx.playFanfare();
            burstConfetti(window.innerWidth * 0.5, window.innerHeight * 0.35, 80, 1.1);
            popNoteBanner.textContent = `🎉 BOOM! All 8 notes unlocked—happy birthday, ${recipientName}!`;
          }, 120);
        }
      };

      // Instant millisecond pop on press (click fallback for keyboard Enter/Space)
      btn.addEventListener("pointerdown", (e) => {
        if (e.button === 0 || e.pointerType !== "mouse") {
          popBalloon();
        }
      });
      btn.addEventListener("click", popBalloon);

      balloonSky.appendChild(btn);
    });
  }

  document.getElementById("reset-balloons-btn").addEventListener("click", () => {
    sfx.playSparkle();
    renderBalloons();
  });

  /* -------------------------------------------------------------------
     PAGE 7: GALLERY LIGHTBOX (CLICK TO VIEW)
     ------------------------------------------------------------------- */
  const memoryModal = document.getElementById("memory-modal");
  const modalImg = document.getElementById("modal-img");
  const modalTag = document.getElementById("modal-tag");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-desc");

  document.querySelectorAll(".polaroid").forEach((card) => {
    const img = card.querySelector("img");
    const openPreview = () => {
      modalImg.src = img.src;
      modalImg.alt = img.alt;
      modalTag.textContent = card.querySelector(".memory-tag").textContent;
      modalTitle.textContent = card.querySelector("h3").textContent;
      modalDesc.textContent = card.querySelector("p").textContent;
      memoryModal.hidden = false;
    };

    card.querySelector(".view-memory-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      openPreview();
    });
    card.querySelector(".polaroid-img-wrap").addEventListener("click", openPreview);
  });

  document.getElementById("memory-modal-close").addEventListener("click", () => (memoryModal.hidden = true));
  document.getElementById("memory-modal-backdrop").addEventListener("click", () => (memoryModal.hidden = true));

  /* -------------------------------------------------------------------
     PAGE 8: WAX-SEALED THANK-YOU LETTER
     ------------------------------------------------------------------- */
  const envelope = document.getElementById("envelope");
  const toggleLetterBtn = document.getElementById("toggle-letter-btn");
  const letterHint = document.getElementById("letter-hint");

  function setEnvelopeOpen(open) {
    envelope.classList.toggle("open", open);
    toggleLetterBtn.querySelector("span:last-child").textContent = open ? "Fold Letter Back" : "Open the Letter";
    letterHint.textContent = open
      ? "Every single word here comes straight from the heart. 💛"
      : "Click the wax seal to open the envelope and read what’s inside.";
    if (open) {
      sfx.playEnvelope();
      const rect = envelope.getBoundingClientRect();
      burstColorSpark(rect.left + rect.width / 2, rect.top + rect.height * 0.4, "#ff8fa3", 22);
    }
  }

  document.getElementById("wax-seal-btn").addEventListener("click", () => setEnvelopeOpen(true));
  toggleLetterBtn.addEventListener("click", () => setEnvelopeOpen(!envelope.classList.contains("open")));

  /* -------------------------------------------------------------------
     PAGE 9: CELEBRATE WITH ME (FIREWORKS, CHEERS, LANTERNS)
     ------------------------------------------------------------------- */
  const cheersCountEl = document.getElementById("cheers-count");
  cheersCountEl.textContent = String(cheersCount);

  document.getElementById("launch-fireworks-btn").addEventListener("click", () => {
    sfx.playFanfare();
    launchFirework(window.innerWidth * 0.25, window.innerHeight * 0.24);
    setTimeout(() => launchFirework(window.innerWidth * 0.72, window.innerHeight * 0.22), 200);
    setTimeout(() => launchFirework(window.innerWidth * 0.5, window.innerHeight * 0.18), 420);
  });

  document.getElementById("cheers-btn").addEventListener("click", (e) => {
    cheersCount += 1;
    localStorage.setItem(STORAGE_CHEERS_KEY, String(cheersCount));
    cheersCountEl.textContent = String(cheersCount);
    sfx.playCheers();
    const r = e.currentTarget.getBoundingClientRect();
    burstColorSpark(r.left + r.width / 2, r.top, "#ffd166", 20);
  });

  document.getElementById("finale-confetti-btn").addEventListener("click", () => {
    sfx.playFanfare();
    burstConfetti(window.innerWidth * 0.15, window.innerHeight * 0.75, 65, 1.3);
    burstConfetti(window.innerWidth * 0.85, window.innerHeight * 0.75, 65, 1.3);
  });

  const savedLanternsEl = document.getElementById("saved-lanterns");
  let savedWishes = [];
  try {
    savedWishes = JSON.parse(localStorage.getItem(STORAGE_WISHES_KEY) || "[]");
    if (!Array.isArray(savedWishes)) savedWishes = [];
  } catch {
    savedWishes = [];
  }

  function renderSavedWishes() {
    savedLanternsEl.innerHTML = "";
    savedWishes.slice(-5).forEach((text) => {
      const pill = document.createElement("span");
      pill.className = "lantern-pill";
      pill.textContent = `🏮 ${text}`;
      savedLanternsEl.appendChild(pill);
    });
  }

  function spawnLanternElement(labelText = "", leftPct = null) {
    const el = document.createElement("div");
    el.className = "sky-lantern";
    el.style.left = `${leftPct ?? Math.round(12 + Math.random() * 76)}%`;
    el.style.animationDuration = `${(9.5 + Math.random() * 4).toFixed(1)}s`;
    if (labelText) {
      const cap = document.createElement("span");
      cap.textContent = labelText;
      el.appendChild(cap);
    }
    lanternSky.appendChild(el);
    setTimeout(() => el.remove(), 14000);
  }

  function spawnAmbientLanterns() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => spawnLanternElement("", 10 + i * 24 + Math.random() * 8), i * 650);
    }
  }

  document.getElementById("lantern-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("lantern-wish-input");
    const val = input.value.trim();
    if (!val) return;
    savedWishes.push(val);
    localStorage.setItem(STORAGE_WISHES_KEY, JSON.stringify(savedWishes));
    renderSavedWishes();
    spawnLanternElement(val, 22 + Math.random() * 56);
    sfx.playSparkle();
    input.value = "";
  });

  document.getElementById("replay-all-btn").addEventListener("click", () => goToPage(1));

  document.getElementById("share-wish-btn").addEventListener("click", async () => {
    const note = `Happy Birthday, ${recipientName}! Wishing you endless laughter, warm memories, big dreams, and the happiest year ahead! ✨🎂🎉`;
    const lbl = document.getElementById("share-wish-label");
    try {
      await navigator.clipboard.writeText(note);
      lbl.textContent = "Copied! 💛";
      sfx.playSparkle();
    } catch {
      lbl.textContent = "Ready to Share!";
    }
    setTimeout(() => {
      lbl.textContent = "Copy Birthday Note";
    }, 2400);
  });

  /* -------------------------------------------------------------------
     NAME CUSTOMIZER MODAL
     ------------------------------------------------------------------- */
  const nameModal = document.getElementById("name-modal");
  const nameInput = document.getElementById("name-input");

  function closeAllModals() {
    memoryModal.hidden = true;
    nameModal.hidden = true;
  }

  document.getElementById("name-edit-btn").addEventListener("click", () => {
    nameInput.value = recipientName;
    nameModal.hidden = false;
    setTimeout(() => nameInput.focus(), 60);
  });
  document.getElementById("name-modal-close").addEventListener("click", () => (nameModal.hidden = true));
  document.getElementById("name-modal-backdrop").addEventListener("click", () => (nameModal.hidden = true));
  document.getElementById("name-form").addEventListener("submit", (e) => {
    e.preventDefault();
    applyRecipientName(nameInput.value);
    nameModal.hidden = true;
    sfx.playSparkle();
  });

  /* -------------------------------------------------------------------
     INITIALIZE
     ------------------------------------------------------------------- */
  buildProgressDots();
  applyRecipientName(recipientName);
  renderBalloons();
  renderNote(0, false);
  renderSavedWishes();

  // Support deep link #page-N
  const hashMatch = window.location.hash.match(/^#page-(\d)$/);
  const startPage = hashMatch ? Number(hashMatch[1]) : 1;
  goToPage(startPage, false);
})();
