export function createInput(canvas) {
  const state = {
    pointerDown: false,
    pointerX: 0,
    pointerY: 0,
    pointerAngle: 0,
    dragRing: -1,
    selectedRing: 0,
    actions: {
      select1: false,
      select2: false,
      select3: false,
      cycleSelect: false,
      begin: false,
      restart: false,
      mute: false,
      esc: false,
      nudgeLeft: false,
      nudgeRight: false,
    },
    keysHeld: {
      left: false,
      right: false,
    },
  };

  function getCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function updateAngle(x, y) {
    const dx = x - 640;
    const dy = y - 380;
    state.pointerAngle = Math.atan2(dy, dx) * (180 / Math.PI);
  }

  canvas.addEventListener('pointerdown', (e) => {
    const c = getCoords(e);
    state.pointerDown = true;
    state.pointerX = c.x;
    state.pointerY = c.y;
    updateAngle(c.x, c.y);
  });

  window.addEventListener('pointermove', (e) => {
    const c = getCoords(e);
    state.pointerX = c.x;
    state.pointerY = c.y;
    updateAngle(c.x, c.y);
  });

  window.addEventListener('pointerup', () => {
    state.pointerDown = false;
    state.dragRing = -1;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) {
      if (e.key === 'ArrowLeft') state.keysHeld.left = true;
      if (e.key === 'ArrowRight') state.keysHeld.right = true;
      return;
    }

    if (e.key === '1') { state.actions.select1 = true; state.selectedRing = 0; }
    if (e.key === '2') { state.actions.select2 = true; state.selectedRing = 1; }
    if (e.key === '3') { state.actions.select3 = true; state.selectedRing = 2; }
    if (e.key === 'Tab') {
      e.preventDefault();
      state.actions.cycleSelect = true;
      state.selectedRing = (state.selectedRing + 1) % 3;
    }
    if (e.key === 'Enter') state.actions.begin = true;
    if (e.key === 'r' || e.key === 'R') state.actions.restart = true;
    if (e.key === 'm' || e.key === 'M') state.actions.mute = true;
    if (e.key === 'Escape') state.actions.esc = true;
    if (e.key === 'ArrowLeft') {
      state.keysHeld.left = true;
      state.actions.nudgeLeft = true;
    }
    if (e.key === 'ArrowRight') {
      state.keysHeld.right = true;
      state.actions.nudgeRight = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') state.keysHeld.left = false;
    if (e.key === 'ArrowRight') state.keysHeld.right = false;
  });

  return {
    getState() {
      return state;
    },
    clearActions() {
      state.actions.select1 = false;
      state.actions.select2 = false;
      state.actions.select3 = false;
      state.actions.cycleSelect = false;
      state.actions.begin = false;
      state.actions.restart = false;
      state.actions.mute = false;
      state.actions.esc = false;
      state.actions.nudgeLeft = false;
      state.actions.nudgeRight = false;
    },
  };
}
