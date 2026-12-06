const cloth = {
  wide: [610, 145, 150, 350],
  portrait: [306, 456, 94, 294],
};

export function createRoom() {
  const room = document.querySelector('#room-art');
  const curtain = document.querySelector('#curtain');
  const context = curtain.getContext('2d', { alpha: false });
  const dust = document.querySelector('#dust');
  const petals = document.querySelector('#petals');
  let region;
  let lastDraw = -Infinity;

  for (let index = 0; index < 20; index++) {
    const speck = document.createElement('i');
    speck.style.cssText = `--x:${3 + (index * 19.17) % 66}%;--y:${13 + (index * 31.23) % 68}%;` +
      `--period:${10 + index % 9}s;--delay:-${(index * 2.34) % 13}s;--size:${index % 5 ? 2 : 3}px;` +
      `--shine:${0.22 + (index % 7) * 0.052};--drift:${17 + index % 4 * 11}px;`;
    dust.append(speck);
  }

  for (let index = 0; index < 7; index++) {
    const petal = document.createElement('i');
    petal.style.cssText = `--x:${2 + (index * 8.3) % 38}%;--y:${11 + (index * 6.7) % 37}%;` +
      `--period:${11 + index * 1.8}s;--delay:-${(index * 4.9) % 16}s;--size:${7 + index % 4 * 2}px;` +
      `--drift:${28 + index % 4 * 17}px;--turn:${index % 2 ? -96 : 84}deg;--shine:${0.5 + index % 4 * .11};`;
    petals.append(petal);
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
