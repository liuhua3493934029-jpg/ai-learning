const cloth = {
  wide: [575, 60, 232, 435],
  portrait: [192, 202, 115, 561],
};

export function createRoom() {
  const room = document.querySelector('#room-art');
  const curtain = document.querySelector('#curtain');
  const context = curtain.getContext('2d', { alpha: false });
  const dust = document.querySelector('#dust');
  let region;
  let lastDraw = -Infinity;

  for (let index = 0; index < 17; index++) {
    const speck = document.createElement('i');
    speck.style.cssText = `--x:${4 + (index * 19.17) % 69}%;--y:${17 + (index * 31.23) % 61}%;` +
      `--period:${10 + index % 8}s;--delay:-${(index * 2.34) % 12}s;--size:${index % 5 ? 2 : 3}px;` +
      `--shine:${0.26 + (index % 7) * 0.056};--drift:${17 + index % 4 * 11}px;`;
    dust.append(speck);
  }

  function alignCurtain() {
    if (!room.naturalWidth || !context) return;
    const portrait = room.naturalWidth < room.naturalHeight;
    region = portrait ? cloth.portrait : cloth.wide;
    const [x, y, width, height] = region;
    const scale = Math.max(room.clientWidth / room.naturalWidth, room.clientHeight / room.naturalHeight);
    const left = room.clientWidth - room.naturalWidth * scale;
    const top = (room.clientHeight - room.naturalHeight * scale) * (portrait ? 0.47 : 0.46);
    Object.assign(curtain.style, {
      left: `${left + x * scale}px`,
      top: `${top + y * scale}px`,
      width: `${width * scale}px`,
      height: `${height * scale}px`,
    });
    curtain.width = width;
    curtain.height = height;
    lastDraw = -Infinity;
    curtain.hidden = true;
  }

  new ResizeObserver(alignCurtain).observe(room);
  room.addEventListener('load', alignCurtain);
  alignCurtain();

  return function draw(now, reduced) {
    if (!region || reduced) {
      curtain.hidden = true;
      return;
    }
    if (now - lastDraw < 47) return;
    lastDraw = now;
    const [x, y, width, height] = region;
    // Keep the header and surrounding window frame still while the backlit folds sway.
    for (let row = 0; row < height; row += 7) {
      const length = Math.min(7, height - row);
      const swing = Math.sin(now / 785 - row / 60) * Math.sin(Math.PI * row / height) * 7.5;
      context.drawImage(room, x + swing, y + row, width, length, 0, row, width, length);
    }
    curtain.hidden = false;
  };
}
