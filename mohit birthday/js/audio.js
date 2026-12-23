/* ==========================================================
   Gentle Web Audio Synthesizer — Zero External Dependencies
   Provides soft music-box "Happy Birthday", balloon pops,
   candle puff, cake-cut sparkle, envelope chime & cheers.
   ========================================================== */

window.BirthdayAudio = (() => {
  let ctx = null;
  let musicTimer = null;
  let isMusicPlaying = false;
  let noteStep = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.28, volume = 0.08, type = "sine", delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  // Soft music-box "Happy Birthday" melody [freq, beats]
  const melody = [
    [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
    [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [392.00, 1], [349.23, 2],
    [261.63, 0.75], [261.63, 0.25], [523.25, 1], [440.00, 1], [349.23, 1], [329.63, 1], [293.66, 1.5],
    [466.16, 0.75], [466.16, 0.25], [440.00, 1], [349.23, 1], [392.00, 1], [349.23, 2.2]
  ];

  function scheduleNextNote() {
    if (!isMusicPlaying) return;
    if (ctx && ctx.state !== "running") {
      // Wait quietly until browser unlocks audio, so melody starts from note 1
      musicTimer = window.setTimeout(scheduleNextNote, 200);
      return;
    }
    const [freq, beats] = melody[noteStep % melody.length];
    const ms = beats * 420;
    // Soft bell overtone pair
    playTone(freq, (ms / 1000) * 1.45, 0.045, "triangle");
    playTone(freq * 2, (ms / 1000) * 0.9, 0.015, "sine");
    noteStep += 1;
    musicTimer = window.setTimeout(scheduleNextNote, ms);
  }

  function startMusic() {
    isMusicPlaying = true;
    ensureContext();
    if (!musicTimer) {
      scheduleNextNote();
    }
    return isMusicPlaying;
  }

  function stopMusic() {
    isMusicPlaying = false;
    if (musicTimer) {
      window.clearTimeout(musicTimer);
      musicTimer = null;
    }
    return isMusicPlaying;
  }

  function toggleMusic() {
    return isMusicPlaying ? stopMusic() : startMusic();
  }

  function resumeIfEnabled() {
    if (!isMusicPlaying) return false;
    const audio = ensureContext();
    if (audio && audio.state === "running" && !musicTimer) {
      scheduleNextNote();
    }
    return audio ? audio.state === "running" : false;
  }

  function isPlaying() {
    return isMusicPlaying;
  }

  function playSparkle() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => playTone(n, 0.26, 0.05, "sine", idx * 0.055));
  }

  function playBalloonPop() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;

    // Short pitch-drop pop
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.09);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Filtered noise burst snap
    const bufSize = Math.floor(audio.sampleRate * 0.06);
    const buffer = audio.createBuffer(1, bufSize, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noise = audio.createBufferSource();
    noise.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1400;
    const nGain = audio.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(audio.destination);
    noise.start(now);

    // Cute chime right after pop
    playTone(783.99, 0.22, 0.04, "sine", 0.05);
    playTone(1046.5, 0.28, 0.035, "sine", 0.11);
  }

  function playBlowCandle() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const bufSize = Math.floor(audio.sampleRate * 0.32);
    const buffer = audio.createBuffer(1, bufSize, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.32);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(now);
  }

  function playFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => playTone(f, 0.65, 0.055, "triangle", i * 0.08));
  }

  function playEnvelope() {
    playTone(392.0, 0.25, 0.05, "sine", 0);
    playTone(493.88, 0.3, 0.05, "sine", 0.08);
    playTone(587.33, 0.45, 0.055, "triangle", 0.16);
  }

  function playCheers() {
    playTone(1318.5, 0.25, 0.055, "sine", 0);
    playTone(1760.0, 0.35, 0.045, "sine", 0.04);
    playTone(2093.0, 0.42, 0.03, "sine", 0.09);
  }

  function playPageTurn() {
    playTone(440, 0.08, 0.02, "sine", 0);
    playTone(554.37, 0.09, 0.016, "sine", 0.03);
  }

  return {
    startMusic,
    stopMusic,
    toggleMusic,
    resumeIfEnabled,
    isPlaying,
    playSparkle,
    playBalloonPop,
    playBlowCandle,
    playFanfare,
    playEnvelope,
    playCheers,
    playPageTurn
  };
})();
