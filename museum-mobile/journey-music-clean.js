(() => {
  const music = document.getElementById('journeyOpeningMusic');
  if (!music) return;
  const BASE_VOLUME = 0.15;
  music.volume = BASE_VOLUME;
  let enabled = true, videoActive = false, ending = false, phase = 'opening', fadeFrame = 0, button = null;
  const backgroundVolume = 0.15;
  music.volume = backgroundVolume;
  const mediaSeen = new Set(), savedMute = new WeakMap(), gains = new WeakMap();
  function applyMedia(audio) {
    mediaSeen.add(audio);
    if (!enabled) {
      if (!savedMute.has(audio)) savedMute.set(audio, audio.muted);
      audio.muted = true;
    } else if (savedMute.has(audio)) {
      audio.muted = savedMute.get(audio);
      savedMute.delete(audio);
    }
  }
  const nativePlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(...args) {
    applyMedia(this);
    return nativePlay.apply(this, args);
  };
  function audioDestination(ctx) {
    if (!gains.has(ctx)) {
      const gain = ctx.createGain();
      gain.gain.value = enabled ? 1 : 0;
      gain.connect(ctx.destination);
      gains.set(ctx, gain);
      audioGains.add(gain);
    }
    return gains.get(ctx);
  }
  const audioGains = new Set();
  function setMasterSound() {
    document.querySelectorAll('audio, video').forEach(applyMedia);
    mediaSeen.forEach(applyMedia);
    audioGains.forEach(gain => { gain.gain.value = enabled ? 1 : 0; });
  }
  applyMedia(music);
  const wanted = new Set([music]);
  function attempt(audio) {
    if (!enabled || document.hidden || !wanted.has(audio) || !audio.paused) return;
    audio.play().catch(() => {});
  }
  function playMusic(audio) { wanted.add(audio); attempt(audio); updateButton(); }
  function stopMusic(audio, reset = false) {
    wanted.delete(audio);
    audio.pause();
    updateButton();
    if (reset) { try { audio.currentTime = 0; } catch {} }
  }
  function resumeAll() { wanted.forEach(attempt); }
  function cancelFade() { cancelAnimationFrame(fadeFrame); fadeFrame = 0; }
  function fadeOpening() {
    if (phase !== 'opening') return;
    phase = 'fading';
    cancelFade();
    const start = performance.now(), volume = music.volume;
    function step(now) {
      if (phase !== 'fading') return;
      const progress = Math.min(1, (now - start) / 5000);
      music.volume = Math.max(0, volume * (1 - progress));
      if (progress < 1) fadeFrame = requestAnimationFrame(step);
      else { stopMusic(music); phase = 'quiet'; fadeFrame = 0; }
    }
    fadeFrame = requestAnimationFrame(step);
  }
  function resumeLoading() {
    if (ending) return;
    phase = 'journey';
    cancelFade();
    music.volume = BASE_VOLUME;
    try { music.currentTime = 0; } catch {}
    if (!videoActive) playMusic(music);
  }
  window.journeyMusic = {
    playMusic, stopMusic, fadeOpening, resumeLoading, audioDestination,
    setVideoActive(active) {
      videoActive = active;
      if (active) stopMusic(music);
      else if (!ending && phase === 'journey') playMusic(music);
    },
    stopForEnding() {
      ending = true;
      cancelFade();
      [...wanted].forEach(audio => stopMusic(audio, true));
    }
  };
  const style = document.createElement('style');
  style.textContent = `
    .journey-music-toggle {
      position:fixed; top:max(12px, env(safe-area-inset-top)); left:max(12px, env(safe-area-inset-left));
      z-index:2147483647; width:42px; height:42px; padding:0; border:1px solid #ffffff80;
      border-radius:50%; background:#302116a8; color:#fff0d0; display:grid; place-items:center;
      cursor:pointer; touch-action:manipulation; box-shadow:0 2px 8px #0004;
    }
    .journey-music-toggle svg { width:22px; height:22px; pointer-events:none; }
    .journey-music-toggle:focus-visible { outline:2px solid #fff0d0; outline-offset:3px; }
  `;
  document.head.append(style);
  button = document.createElement('button');
  button.type = 'button';
  button.className = 'journey-music-toggle';
  function updateButton() {
    if (!button) return;
    const playing = enabled;
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? '关闭声音' : '开启声音');
    button.title = playing ? '关闭声音' : '开启声音';
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/>${playing ? '<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>' : '<path d="m16 9 6 6m0-6-6 6"/>'}</svg>`;
  }
  button.addEventListener('pointerdown', e => e.stopPropagation());
  button.addEventListener('click', e => {
    e.stopPropagation();
    enabled = !enabled;
    setMasterSound();
    if (enabled) resumeAll();
    updateButton();
  });
  updateButton();
  document.body.append(button);
  // Keep the control accessible above native modal dialogs as well.
  const placeButton = () => {
    const parent = document.querySelector('dialog[open]') || document.body;
    if (button.parentElement !== parent) parent.append(button);
  };
  new MutationObserver(placeButton).observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
  music.addEventListener('canplay', () => {
    if (phase === 'journey') attempt(music);
  });
  const startOpeningMusic = () => {
    requestAnimationFrame(() => setTimeout(resumeAll, 500));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startOpeningMusic, {once:true});
  else startOpeningMusic();
  for (const event of ['pointerdown','pointerup','click','touchend','keydown'])
    document.addEventListener(event, resumeAll, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) wanted.forEach(audio => audio.pause());
    else resumeAll();
  });
  window.addEventListener('pagehide', () => wanted.forEach(audio => audio.pause()));
})();
