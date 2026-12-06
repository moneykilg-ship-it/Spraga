const faces = 40;

export function canViewer(photo, label, flavor) {
  return `<figure class="can-viewer" data-flavor="${flavor}">
    <div class="can-stage" id="can-stage" data-can hidden tabindex="0" role="group" aria-describedby="can-instructions" aria-label="3D-модель банки. ${label}">
      <div class="can-shadow" aria-hidden="true"></div>
      <div class="can-mesh" aria-hidden="true"></div>
    </div>
    <img class="can-photo" src="${photo}" alt="${label}">
    <figcaption>
      <span id="can-instructions" hidden>Перетягни банку або скористайся стрілками</span>
      <button class="can-mode" type="button" aria-controls="can-stage" aria-pressed="false">3D-модель</button>
    </figcaption>
  </figure>`;
}

export function mountCan(viewer) {
  const stage = viewer.querySelector('[data-can]');
  const mode = viewer.querySelector('.can-mode');
  const image = viewer.querySelector('.can-photo');
  const instructions = viewer.querySelector('#can-instructions');
  const flavor = Number(viewer.dataset.flavor);
  const name = ['чорниця та ожина', 'вишня', 'кола'][flavor - 1];
  let ready = false;
  mode.addEventListener('click', () => {
    const showModel = stage.hidden;
    if (showModel && !ready) {
      buildCan(stage, name, flavor);
      ready = true;
    }
    stage.hidden = !showModel;
    image.hidden = showModel;
    instructions.hidden = !showModel;
    mode.setAttribute('aria-pressed', String(showModel));
    mode.textContent = showModel ? 'Повернути фото' : '3D-модель';
    if (showModel) stage.focus({preventScroll: true});
  });
}

function buildCan(stage, name, flavor) {
  const mesh = stage.querySelector('.can-mesh');
  const swatch = ['#644197', '#b22255', '#80511b'][flavor - 1];
  const texture = document.createElement('canvas');
  texture.width = 1600;
  texture.height = 640;
  const pen = texture.getContext('2d');
  pen.fillStyle = '#eeece5';
  pen.fillRect(0, 0, texture.width, texture.height);
  pen.fillStyle = swatch;
  pen.fillRect(0, 518, texture.width, 56);
  pen.fillStyle = '#19121e';
  pen.textAlign = 'center';
  pen.font = '106px Georgia';
  pen.fillText('spraga', 820, 185);
  pen.font = 'bold 24px Arial';
  pen.fillText(name.toLocaleUpperCase('uk-UA'), 820, 229);
  pen.fillStyle = swatch;
  pen.beginPath();
  pen.arc(820, 369, 103, 0, 2 * Math.PI);
  pen.fill();
  pen.strokeStyle = '#ffffffad';
  pen.lineWidth = 2.5;
  for (let index = 0; index < 7; index++) {
    pen.beginPath();
    pen.ellipse(820, 369, 79, 23 + index * 4, index * Math.PI / 7, 0, 2 * Math.PI);
    pen.stroke();
  }
  pen.fillStyle = '#fff';
  pen.font = 'bold 24px Arial';
  pen.fillText('КОМБУЧА', 820, 555);
  pen.fillStyle = '#19121e';
  pen.font = '22px Arial';
  pen.fillText('330 мл', 820, 607);
  pen.textAlign = 'left';
  pen.font = '24px Arial';
  pen.fillText('SPRAGA  /  КОМБУЧА', 25, 275);
  pen.font = '18px Arial';
  pen.fillText('Живий ферментований чай', 25, 315);
  for (let line = 0; line < 32; line++) {
    pen.fillRect(28 + line * 5, 350, line % 3 ? 2 : 4, 74);
  }
  mesh.style.setProperty('--label-texture', `url("${texture.toDataURL()}")`);

  const panels = Array.from({length: faces}, (_, index) => {
    const panel = document.createElement('span');
    const angle = (index - faces / 2) * (360 / faces);
    panel.className = 'can-panel';
    panel.style.setProperty('--panel', index);
    panel.style.setProperty('--angle', `${angle}deg`);
    return panel;
  });
  mesh.append(...panels);
  mesh.insertAdjacentHTML('beforeend', '<span class="can-cap can-top"><i></i></span><span class="can-cap can-bottom"></span>');

  let yaw = -12;
  let tilt = -13;
  let pointer = null;
  let lastX;
  let lastY;
  let pending = false;

  function render() {
    pending = false;
    mesh.style.transform = `rotateX(${tilt}deg) rotateY(${yaw}deg)`;
    panels.forEach((panel, index) => {
      const angle = ((index - faces / 2) * 360 / faces + yaw + 32) * Math.PI / 180;
      panel.style.setProperty('--shade', Math.max(0, 0.39 - 0.41 * Math.cos(angle)));
    });
  }

  function rotate(horizontal, vertical) {
    yaw = (yaw + horizontal) % 360;
    tilt = Math.max(-68, Math.min(68, tilt + vertical));
    if (!pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  }

  render();
  stage.addEventListener('pointerdown', event => {
    if (pointer !== null || !event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    stage.focus({preventScroll: true});
    stage.setPointerCapture(pointer);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    rotate((event.clientX - lastX) * 0.85, (lastY - event.clientY) * 0.55);
    lastX = event.clientX;
    lastY = event.clientY;
  });
  stage.addEventListener('lostpointercapture', event => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    stage.classList.remove('dragging');
  });
  stage.addEventListener('keydown', event => {
    const directions = {ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -10], ArrowDown: [0, 10]};
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    rotate(...directions[event.key]);
  });
}
