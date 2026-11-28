// Gobble Run — player input from keyboard and mouse/touch. The world polls intents
// (jump, duck) once per fixed step; edges (a fresh press) are queued so a tap between
// frames is never lost, and a held key never auto-repeats a jump.

export class Input {
  constructor(canvas) {
    this.jumpQueued = false;
    this.startQueued = false;
    this.duckHeld = false;
    this.keysDown = new Set();

    window.addEventListener('keydown', (event) => {
      if (event.repeat) {
        if (isDuckKey(event.code)) event.preventDefault();
        return;
      }
      this.keysDown.add(event.code);
      if (isJumpKey(event.code)) {
        this.jumpQueued = true;
        event.preventDefault();
      }
      if (isStartKey(event.code)) this.startQueued = true;
      if (isDuckKey(event.code)) {
        this.duckHeld = true;
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.code);
      if (isDuckKey(event.code)) {
        this.duckHeld = [...this.keysDown].some(isDuckKey);
      }
    });

    const press = (event) => {
      this.jumpQueued = true;
      this.startQueued = true;
      event.preventDefault();
    };
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('touchstart', press, { passive: false });
  }

  // True once per fresh jump press since the last step that consumed it.
  takeJump() {
    const pressed = this.jumpQueued;
    this.jumpQueued = false;
    return pressed;
  }

  // True once per fresh "start / restart" press (Enter, R, Space or a tap).
  takeStart() {
    const pressed = this.startQueued;
    this.startQueued = false;
    return pressed;
  }

  clearQueued() {
    this.jumpQueued = false;
    this.startQueued = false;
  }
}

function isJumpKey(code) {
  return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
}

function isDuckKey(code) {
  return code === 'ArrowDown' || code === 'KeyS';
}

function isStartKey(code) {
  return code === 'Enter' || code === 'KeyR' || code === 'Space';
}
