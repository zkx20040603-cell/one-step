/* Scenic shots use the painting's coordinates so mist and steam stay in place
   as the camera moves or the mobile viewport crops the frame. */
const scenicShot = (() => {
  const canvas = document.querySelector('#scenic-motion');
  const ctx = canvas.getContext('2d');
  const plates = {};
  let previous = null;
  function getPlate(mode, light) {
    const key = mode + '-' + light;
    if (!plates[key]) {
      const file = mode === 'rest' ? (light === 'night' ? 'summit-snow-night' : 'summit-tea') : key;
      plates[key] = new Image();
      plates[key].src = 'assets/' + file + '.webp';
    }
    return plates[key];
  }
  const faces = {
    setback: [[.65,.17],[.65,.2]],
    intro: [[.76,.13],[.74,.15]], walk: [[.76,.15],[.74,.2]],
    climb: [[.72,.14],[.75,.22]], rest: [[.72,.26],[.73,.255]]
  };
  function mist(x, y, rx, ry, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, 'rgba(217,225,239,' + opacity + ')');
    fade.addColorStop(1, 'rgba(217,225,239,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function teaSteam(seconds, cupX, cupY) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const phase = (seconds / 3.8 + i / 4) % 1;
      const y = cupY - 53 * phase;
      const x = cupX + 8 * phase + 3.8 * Math.sin(7 * phase + seconds * .6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 4, y - 6, x - 7, y - 11, x + 1, y - 18);
      ctx.strokeStyle = 'rgba(255,241,217,' + .30 * Math.sin(Math.PI * phase) + ')';
      ctx.lineWidth = 1.9 + phase * 1.4;
      ctx.stroke();
    }
  }
  function draw(mode, progress, seconds = 0) {
    const night = document.body.dataset.light === 'night';
    const image = getPlate(mode, night ? 'night' : 'day');
    if (!image.naturalWidth) {
      canvas.style.visibility = 'hidden';
      document.querySelector('#note').textContent = image.complete ? '插画加载失败，请刷新后重试。' : '正在载入插画…';
      previous = null;
      return false;
    }
    canvas.style.visibility = 'visible';
    const note = document.querySelector('#note');
    if (note.textContent) note.textContent = '';
    const steamFrame = mode === 'rest' ? Math.floor(seconds * 15) : 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (previous && previous.image === image && previous.steamFrame === steamFrame && previous.progress === progress &&
        previous.w === w && previous.h === h && previous.dpr === dpr) return true;
    previous = {image, steamFrame, progress, w, h, dpr};
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const eased = progress * progress * (3 - 2 * progress);
    const zoom = {setback:1, intro:1.07 - .07 * eased, walk:1.048, climb:1.055, rest:1.025 - .025 * eased}[mode];
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * zoom;
    const focusX = mode === 'walk' ? .72 + .10 * eased : .77;
    const focusY = mode === 'climb' ? .88 - .78 * eased : .42;
    const ox = (w - image.naturalWidth * scale) * focusX;
    const oy = (h - image.naturalHeight * scale) * focusY;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    ctx.drawImage(image, 0, 0);
    if (mode === 'intro') mist(410 + 90 * eased, 510 - 10 * eased, 360, 43, night ? .04 : .1);
    if (mode === 'rest') teaSteam(steamFrame / 15, night ? 1144 : 1101, night ? 324 : 355);
    const [fx, fy] = faces[mode][Number(night)];
    const style = canvas.parentElement.style;
    style.setProperty('--face-x', (ox + fx * image.naturalWidth * scale) + 'px');
    style.setProperty('--face-y', (oy + fy * image.naturalHeight * scale) + 'px');
    style.setProperty('--face-clear', (75 * scale) + 'px');
    return true;
  }
  return {draw};
})();
