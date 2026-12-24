// Мышь, клавиатура, сенсорные кнопки
const look = (dx, dy, k) => {
  yaw -= dx * k;
  pitch = Math.max(-1.3, Math.min(1.2, pitch - dy * k));
};
let drag = null;
const locked = () => document.pointerLockElement === cv;
cv.onpointerdown = (e) => {
  if (locked()) {
    if (e.button === 0) act.put();
    return;
  }
  drag = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId, mouse: e.pointerType === 'mouse' };
};
// правая кнопка через mouse-события: они приходят и при зажатой левой
addEventListener('mousedown', (e) => {
  if (locked() && e.button === 2) startBreak('mouse');
});
addEventListener('mouseup', (e) => {
  if (e.button === 2) stopBreak('mouse');
});
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || locked()) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.m += Math.abs(dx) + Math.abs(dy);
  look(dx, dy, 0.005);
});
addEventListener('pointerup', (e) => {
  if (drag && e.pointerId === drag.id) {
    if (drag.mouse && drag.m < 6 && cv.requestPointerLock) {
      try {
        const r = cv.requestPointerLock();
        if (r) r.catch(() => {});
      } catch (_) {}
    }
    drag = null;
  }
});
addEventListener('mousemove', (e) => {
  if (locked()) look(e.movementX, e.movementY, 0.0025);
});
addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener(
  'wheel',
  (e) => {
    const a = ids(),
      n = a.indexOf(sel),
      d = e.deltaY > 0 ? 1 : -1;
    pick(a[n < 0 ? 0 : (n + d + a.length) % a.length]);
  },
  { passive: true },
);
const down = {};
addEventListener('keydown', (e) => {
  if (/^Arrow|Space/.test(e.code)) e.preventDefault();
  down[e.code] = 1;
  if (e.repeat) return;
  if (e.code === 'Space') act.put();
  if (e.code === 'KeyR') act.rot();
  if (e.code === 'KeyL') toggleLight();
  if (e.code === 'KeyE') act.use();
  if (e.code === 'KeyX') startBreak('key');
  if (e.code === 'KeyQ' || e.code === 'Escape') pick(-1);
  const m = e.code.match(/^Digit(\d)$/);
  if (m) {
    const i = ids()[(+m[1] + 9) % 10];
    if (i !== undefined) pick(i);
  }
});
addEventListener('keyup', (e) => {
  down[e.code] = 0;
  if (e.code === 'KeyX') stopBreak('key');
});
addEventListener('blur', () => {
  for (const k in down) down[k] = 0;
});
document.querySelectorAll('#pad button').forEach((b) => {
  const k = b.dataset.k;
  b.onpointerdown = () => {
    if (k) down[k] = 1;
    else if (b.dataset.a === 'del') startBreak('touch');
    else act[b.dataset.a]();
  };
  b.onpointerup =
    b.onpointerleave =
    b.onpointercancel =
      () => {
        if (k) down[k] = 0;
        if (b.dataset.a === 'del') stopBreak('touch');
      };
});