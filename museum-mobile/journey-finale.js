
(() => {
  const start = document.getElementById('finaleStart');
  if (!start) return;
  const overlay = document.createElement('section');
  overlay.className = 'journey-finale';
  overlay.hidden = true;
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','长卷结尾');
  overlay.innerHTML = `
    <div class="finale-film"><video playsinline muted preload="none" poster="./media/journey-finale-first.jpg" data-src="./media/journey-finale.mp4?v=compact30"></video><img class="finale-first-frame" src="./media/journey-finale-first.jpg" alt="" aria-hidden="true">
    <button class="finale-play" type="button" hidden>播放视频</button></div>
    <div class="finale-paper" hidden>
      <div class="finale-composition">
        <div class="finale-verses"></div>
        <div class="finale-red" aria-label="红军不怕远征难"></div>
        <div class="finale-echo" aria-hidden="true"></div>
      </div>
    </div>
    <button class="finale-review" type="button" hidden>回顾物语</button>`;
  document.body.append(overlay);
  const film = overlay.querySelector('.finale-film');
  const video = overlay.querySelector('video');
  const firstFrame = overlay.querySelector('.finale-first-frame');
  const frameImage = new Image();
  frameImage.src = './media/journey-finale-first.jpg';
  const frameReady = frameImage.decode ? frameImage.decode().catch(() => {}) : Promise.resolve();
  video.muted = true;
  video.defaultMuted = true;
  const endingMusic = new Audio('./media/journey-ending-music.mp3');
  endingMusic.loop = true;
  endingMusic.preload = 'auto';
  function stopEndingMusic() {
    window.journeyMusic?.stopMusic(endingMusic);
    endingMusic.pause();
    endingMusic.currentTime = 0;
  }
  window.addEventListener('pagehide', stopEndingMusic);

  const play = overlay.querySelector('.finale-play');
  const paper = overlay.querySelector('.finale-paper');
  const verses = overlay.querySelector('.finale-verses');
  const red = overlay.querySelector('.finale-red');
  const review = overlay.querySelector('.finale-review');
  const columns = [[210, 790, "六盘山上高峰，", 1350, "旗漫卷西风"], [355, 670, "更喜岷山千里雪，三", 1410, "过后尽开颜"], [480, 0, "", 1360, "到长城非好汉，屈指行程二万"], [610, 530, "独有英雄驱虎豹，更无豪杰", 1350, "熊罴"], [755, 1020, "山高路", 1350, "坑深，大军纵横驰奔"], [895, 865, "朝雾弥琼宇，", 1350, "马嘶北风"], [1030, 900, "人生易老天", 1360, "老，岁岁重阳"]];
  columns.forEach(([x, topY, topText, bottomY, bottomText], i) => {
    const column = document.createElement('div');
    column.className = 'reference-text-column';
    column.style.left = ((x - 95) / 1040 * 100) + '%';
    const addPart = (value, y, offset) => {
      if (!value) return;
      const part = document.createElement('div');
      part.className = 'reference-text-part';
      part.style.top = ((y - 500) / 1610 * 100) + '%';
      Array.from(value).forEach((char, j) => {
        const glyph = document.createElement('span');
        glyph.textContent = char;
        glyph.style.setProperty('--delay', (i * .65 + (offset + j) * .07) + 's');
        part.append(glyph);
      });
      column.append(part);
    };
    addPart(topText, topY, 0);
    addPart(bottomText, bottomY, Array.from(topText).length);
    verses.append(column);
  });
  Array.from('红军不怕远征难').forEach((char,i) => {
    const glyph = document.createElement('span');
    glyph.textContent = char;
    glyph.style.backgroundImage = `url(./finale-lettering/${i}.webp)`;
    glyph.style.setProperty('--red-order', i);
    red.append(glyph);
  });
  overlay.querySelector('.finale-echo').replaceChildren(...Array.from(red.children, node => node.cloneNode(true)));
  let started = false;
  let finished = false;
  let timers = [];
  const later = (fn,ms) => timers.push(setTimeout(fn,ms));
  function showPoem() {
    if (finished) return;
    finished = true;
    video.pause();
    film.hidden = true;
    paper.hidden = false;
    overlay.classList.add('poem-start');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    later(() => overlay.classList.add('red-start'), reduced ? 300 : 6200);
    later(() => overlay.classList.add('paper-light'), reduced ? 700 : 10000);
    later(() => { review.hidden = false; review.classList.add('review-ready'); }, reduced ? 1700 : 16500);
  }
  function playFilm() {
    play.hidden = true;
    if (!video.getAttribute("src")) video.src = video.dataset.src;
    video.play().catch(() => { play.hidden = false; video.controls = true; });
  }
  // Keep the matching first frame above the decoder until a frame is painted.
  video.addEventListener('playing', () => {
    const uncover = () => firstFrame.classList.add('is-playing');
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(uncover);
    else requestAnimationFrame(() => requestAnimationFrame(uncover));
  }, { once: true });
  start.addEventListener('pointerdown', e => e.stopPropagation());
  start.addEventListener('click', e => {
    e.stopPropagation();
    if (started) return;
    started = true;
    window.journeyMusic?.stopForEnding();
    document.querySelectorAll('audio, video').forEach(media => {
      if (media !== video) media.pause();
    });
    window.journeyMusic?.playMusic(endingMusic);
    // Viewport-sized overlay avoids the browser fullscreen resize on entry.
    frameReady.then(() => {
      overlay.hidden = false;
      document.body.classList.add('finale-active');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        overlay.classList.add('is-visible');
        later(playFilm, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420);
      }));
    });
  });
  play.addEventListener('click', () => {
    if (video.error) showPoem();
    else playFilm();
  });
  video.addEventListener('ended', showPoem);
  video.addEventListener('error', () => { play.hidden = false; play.textContent = '视频无法播放，继续观看诗句';  });
  review.addEventListener('click', () => {
    stopEndingMusic();
    timers.forEach(clearTimeout);
    location.href = './index.html';
  });
})();
