
(() => {
  const fps = 15, count = 253, perSheet = 16;
  window.startPanoramaFrames = function(canvas, progress, done, failed) {
    const ctx = canvas.getContext('2d');
    const sheets = new Map();
    let stopped = false, frameId = 0, start = 0, waitingAt = 0, last = -1;
    function load(n) {
      if (!sheets.has(n)) {
        const image = new Image();
        const ready = new Promise((resolve,reject) => {
          image.onload = () => resolve(image);
          image.onerror = reject;
        });
        sheets.set(n, {image,ready});
        image.src = window.panoramaFrameSheets?.[n] || './media/intro-frames/sheet-' + n + '.webp';
      }
      return sheets.get(n);
    }
    function draw(image, index) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width*dpr));
      const h = Math.max(1, Math.round(rect.height*dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width=w; canvas.height=h; }
      const scale = Math.max(w/960,h/540);
      const sw = w/scale, sh = h/scale;
      const sx = (index%4)*960 + (960-sw)/2;
      const sy = Math.floor(index/4)*540 + (540-sh)/2;
      ctx.drawImage(image,sx,sy,sw,sh,0,0,w,h);
    }
    function step() {
      const now=performance.now();
      if (stopped) return;
      if (!start) start=now;
      const frame=Math.floor((now-start)*fps/1000);
      if (frame >= count) { progress.value=1; stop(); done(); return; }
      const n=Math.floor(frame/perSheet);
      const sheet=load(n);
      if (!sheet.image.complete || !sheet.image.naturalWidth) {
        if (!waitingAt) waitingAt=now;
        sheet.ready.then(() => {
          if (stopped) return;
          start += performance.now()-waitingAt;
          waitingAt=0;
          frameId=setTimeout(step, 16);
        }).catch(() => { stop(); failed(); });
        return;
      }
      if (frame !== last) { draw(sheet.image,frame%perSheet); last=frame; }
      progress.value=frame/count;
      if (frame%perSheet >= 7 && n < Math.floor((count-1)/perSheet)) {
        load(n+1).ready.catch(() => {});
        if (n > 0) sheets.delete(n-1);
      }
      frameId=setTimeout(step, 16);
    }
    function stop() { stopped=true; clearTimeout(frameId); }
    load(0).ready.then(() => { if (!stopped) frameId=setTimeout(step, 16); }).catch(() => { stop(); failed(); });
    return stop;
  };
})();
