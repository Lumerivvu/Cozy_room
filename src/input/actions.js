// Действия игрока: поставить, повернуть, убрать
const act = {
  put() {
    if (aimSwitch()) {
      toggleLight();
      return;
    }
    if (sel < 0) return;
    const o = target();
    if (!free(o)) {
      chime(140);
      return;
    }
    o.c = tone;
    spawn(o);
    animPlace(o);
    chime(440 + Math.random() * 200);
    save();
  },
  rot() {
    rot = (rot + (freeMode ? 0.5 : 1)) % 4;
  },
  // E: выключатель на стене или источник света под прицелом
  use() {
    if (interact()) return true;
    if (aimSwitch()) {
      toggleLight();
      return true;
    }
    const v = aimObject();
    if (!isSource(v)) return false;
    v.off = !v.off;
    showPower(v);
    relight();
    noise(0.03, 2200, 0.35);
    save();
    return true;
  },
  // кнопка «Свет» на экране: если прицел ни на чём, гасит комнату
  light() {
    if (aimSwitch() || isSource(aimObject())) act.use();
    else toggleLight();
  },
};

// вещь под прицелом (или undefined)
function aimObject() {
  const ray = new T.Raycaster();
  ray.setFromCamera({ x: 0, y: 0 }, cam);
  ray.far = 5;
  // невидимое (пустой корпус, закрытое содержимое) прицел пропускает
  const h = ray
    .intersectObjects([...placed.map((p) => p.g), ...[...rigs.values()].map((r) => r.extra)], true)
    .find((x) => x.object.visible && x.object.parent.visible);
  if (!h) return h;
  return placed.find((p) => p.g === h.object.parent) || h.object.parent.userData.o;
}

// убрать вещь вместе с тем, что на ней стоит
function removeObject(v) {
  const mine = surfaces().filter((f) => f.host === v),
    gone = [
      v,
      ...placed.filter(
        (p) =>
          p !== v &&
          !isWall(p) &&
          mine.some((f) => Math.abs(p.y - f.y) < 0.05 && inside(f, p.x, p.z)),
      ),
    ];
  gone.forEach(animRemove);
  placed = placed.filter((p) => !gone.includes(p));
  relight();
  chime(260);
  save();
}