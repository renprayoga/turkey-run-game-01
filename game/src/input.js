// Keyboard + mouse input. The game is played with keyboard and mouse:
// arrows / WASD / Space to jump, Down / S to slide, Shift / Right to dash,
// P or Esc to pause, Enter to start / restart. Mouse clicks do the same
// jobs on the buttons the screens draw, and clicking the play field jumps.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: cleared each step
  let mouse = { x: 0, y: 0, clicked: false, down: false };

  function code(e) {
    return e.code;
  }

  function onKeyDown(e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function toLocal(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 800,
    };
  }

  function onMouseMove(e) {
    const p = toLocal(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(e) {
    const p = toLocal(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    held(...codes) {
      return codes.some((c) => keys.has(c));
    },
    // Inject a synthetic press (a mouse click on the play field jumps).
    inject(code) {
      pressed.add(code);
    },
    // True once, on the step the key went down.
    wasPressed(...codes) {
      return codes.some((c) => pressed.has(c));
    },
    get mouse() {
      return mouse;
    },
    // Consume the click edge (buttons read it once per step).
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.x, y: mouse.y };
    },
    // Call at the end of every fixed step.
    endStep() {
      pressed.clear();
      mouse.clicked = false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    },
  };
}
