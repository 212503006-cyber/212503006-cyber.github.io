
(() => {
  const music = new Audio('./media/opening-theme-2.mp3');
  music.loop = true;
  music.preload = 'auto';
  let started = false, videoActive = false, ending = false;
  function play() {
    if (!started || videoActive || ending || document.hidden || !music.paused) return;
    music.play().catch(() => {});
  }
  function begin() { started = true; play(); }
  window.journeyMusic = {
    setVideoActive(active) {
      videoActive = active;
      if (active) music.pause();
      else play();
    },
    stopForEnding() {
      ending = true;
      music.pause();
      music.currentTime = 0;
    }
  };
  // Start the replacement music as soon as the opening loads.
  begin();
  // Some browsers require a gesture before audible playback.
  document.addEventListener('pointerdown', play, true);
  document.addEventListener('keydown', play, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) music.pause();
    else play();
  });
  window.addEventListener('pagehide', () => music.pause());
})();
