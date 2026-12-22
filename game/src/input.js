// input.js — keyboard and mouse. WASD/arrows drive, SPACE drifts, E or a
// click spends the item; holding the mouse button and pointing steers the
// kart toward the cursor for mouse-only drivers.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 640, y: 360, down: false, clicked: false };
    this.pressed = new Set();
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    const toGame = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) / rect.width * 1280;
      this.mouse.y = (e.clientY - rect.top) / rect.height * 720;
    };
    canvas.addEventListener('mousemove', toGame);
    canvas.addEventListener('mousedown', (e) => {
      toGame(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }

  // Driving input for the player kart this frame. mouseSteer needs the
  // kart's screen position and heading to turn pointing into steering.
  drive(kartScreen, kartHeading) {
    const k = this.keys;
    let throttle = 0;
    if (k.has('w') || k.has('arrowup')) throttle += 1;
    if (k.has('s') || k.has('arrowdown')) throttle -= 1;
    let steer = 0;
    if (k.has('a') || k.has('arrowleft')) steer -= 1;
    if (k.has('d') || k.has('arrowright')) steer += 1;
    if (this.mouse.down && kartScreen && steer === 0) {
      const want = Math.atan2(this.mouse.y - kartScreen.y, this.mouse.x - kartScreen.x);
      let diff = (want - kartHeading) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, diff * 2.2));
      if (throttle === 0) throttle = 1;
    }
    return {
      throttle,
      steer,
      drift: k.has(' ') || k.has('shift'),
      useItem: this.wasPressed('e') || this.mouse.clicked,
    };
  }
}
