// Кооп на двоих: комната по коду, прямое соединение через PeerJS (нужен интернет).
// Хозяин комнаты хранит сохранение, гость видит его комнату и свою не теряет.
(() => {
  let peer = null, conn = null, role = null, ready = false, known = new Map(), lastEnv = '';
  const studioBefore = localStorage.getItem(STUDIO_KEY);
  const saveLocal = save;
  save = () => role !== 'guest' && saveLocal();

  const ui = document.createElement('div');
  ui.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:50;text-align:center;background:#2a2030dd;padding:6px 10px;border-radius:6px';
  ui.innerHTML = '<button id="co-open">👥 Вдвоём</button><div id="co-box" hidden><button id="co-host">Создать комнату</button> <input id="co-code" placeholder="код" maxlength="5" size="6"> <button id="co-join">Войти</button></div><div id="co-status"></div>';
  document.body.append(ui);
  const $ = (id) => document.getElementById(id);
  const status = (s) => ($('co-status').textContent = s);
  for (const e of ['keydown', 'mousedown', 'pointerdown', 'click', 'touchstart'])
    ui.addEventListener(e, (ev) => ev.stopPropagation());
  $('co-open').onclick = () => ($('co-box').hidden = !$('co-box').hidden);

  // второй игрок: низкополигональный кролик (лицом в сторону -z)
  const friend = new T.Group(), bunny = new T.Group(), goal = new T.Vector3();
  friend.add(bunny);
  const skin = (color) => new T.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.18, shininess: 0, flatShading: true });
  const white = skin('#f7efee'), pink = skin('#efc4c8'), dark = skin('#6a555c'), shine = new T.MeshBasicMaterial({ color: '#ffffff' });
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.rotation.z = rz;
    bunny.add(o);
  };
  const ball = (r, n = 1) => new T.IcosahedronGeometry(r, n);
    // голова: тот же гранёный шар, но книзу шире
    const headGeo = ball(0.42, 2), pos = headGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = pos.getY(i) / 0.42; // -1 низ, 1 верх
      pos.setX(i, pos.getX(i) * (1 + (k < 0 ? -0.34 * k : -0.16 * k)));
      if (k < 0) pos.setY(i, pos.getY(i) * 0.88);
    }
    add(headGeo, white, 0, 0.9, 0, 1.06, 0.9, 0.95);
  // гранёные фигуры вращения: ухо с широким верхом и рука, расширяющаяся к ладони
  const lathe = (pts) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 6);
  const ear = lathe([[0, 0], [0.11, 0], [0.138, 0.3], [0.13, 0.52], [0.085, 0.65], [0, 0.69]]);
  const arm = lathe([[0, -0.17], [0.052, -0.16], [0.076, -0.12], [0.08, 0.17], [0, 0.19]]);
  const leg = lathe([[0, 0], [0.082, 0], [0.095, 0.035], [0.085, 0.3], [0, 0.37]]);
  const body = new T.LatheGeometry([[0, 0.2], [0.18, 0.2], [0.21, 0.25], [0.212, 0.36], [0.152, 0.54], [0.105, 0.66], [0, 0.7]].map(([x, y]) => new T.Vector2(x, y)), 10);
  add(body, white, 0, 0, 0, 1, 1, 0.9); // тело: снизу узкое и ровное
  const wool = skin("#b9767c");
  add(new T.TorusGeometry(0.18, 0.062, 6, 14), wool, 0, 0.555, 0, 1, 0.92, 1); // шарф вокруг шеи
  bunny.children[bunny.children.length - 1].rotation.x = Math.PI / 2;
  add(new T.BoxGeometry(0.095, 0.21, 0.04), wool, 0.075, 0.43, -0.21, 1, 1, 1, 0.14); // свисающий конец
  for (const s of [-1, 1]) {
    add(ear, white, s * 0.126, 1.16, 0, 1, 1, 0.68, -s * 0.03); // ухо
    add(ear, pink, s * 0.127, 1.25, -0.05, 0.5, 0.72, 0.4, -s * 0.03);
    add(ball(0.058, 2), dark, s * 0.18, 0.88, -0.378, 1, 1.15, 0.55); // глаз
    add(ball(0.013), shine, s * 0.18 - 0.016, 0.905, -0.412);
    add(arm, white, s * 0.22, 0.42, -0.02, 1, 1.15, 1, s * 0.62); // рука: верх глубоко в теле
    add(leg, white, s * 0.095, 0, -0.02, 1, 1, 1.2); // ножка
    add(new T.TorusGeometry(0.021, 0.006, 4, 6, Math.PI), dark, s * 0.021, 0.79, -0.392, 1, 1, 1, Math.PI); // ротик «w»
  }
  add(ball(0.11), white, 0, 0.34, 0.26); // хвостик
  friend.visible = false;
  scene.add(friend);

  // плавное движение и прыжки на ходу
  let hop = 0;
  (function animate() {
    requestAnimationFrame(animate);
    const d = friend.position.distanceTo(goal);
    friend.position.lerp(goal, 0.2);
    if (d > 0.02 || Math.sin(hop) > 0.15) hop += 0.2;
    else hop = 0;
    bunny.position.y = Math.abs(Math.sin(hop)) * 0.12;
  })();

  const pack = ({ id, t, r, x, y, z, c, off }) => ({ id, t, r, x, y, z, c, off: !!off });
  const env = () => ({ l: lightOn, w: look_.wall, f: look_.floor });
  const send = (m) => conn && conn.open && conn.send(m);

  // сравниваем комнату с тем, что уже отправлено, и шлём только изменения
  function flush() {
    if (!ready) return;
    const put = [], now = new Set();
    for (const o of placed) {
      o.id = o.id || Math.random().toString(36).slice(2, 10);
      now.add(o.id);
      const s = JSON.stringify(pack(o));
      if (known.get(o.id) !== s) {
        known.set(o.id, s);
        put.push(pack(o));
      }
    }
    const del = [...known.keys()].filter((id) => !now.has(id));
    del.forEach((id) => known.delete(id));
    if (put.length || del.length) send({ k: 'ops', put, del });
    const e = JSON.stringify(env());
    if (e !== lastEnv) {
      lastEnv = e;
      send({ k: 'env', e: env() });
    }
  }

  function put(d, animate) {
    if (!items[d.t]) return;
    let o = placed.find((p) => p.id === d.id);
    if (o) {
      Object.assign(o, d);
      o.g.position.set(o.x, o.y, o.z);
      showPower(o);
    } else {
      o = { ...d };
      spawn(o);
      if (animate) animPlace(o);
    }
    known.set(o.id, JSON.stringify(pack(o)));
  }

  function setEnv(e) {
    lightOn = e.l;
    key.rotation.x = lightOn ? 0 : 0.35;
    look_.wall = e.w;
    look_.floor = e.f;
    decorate();
    lastEnv = JSON.stringify(env());
  }

  function receive(m) {
    if (m.k === 'pos') {
      goal.set(m.x, 0, m.z);
      if (!friend.visible) friend.position.copy(goal);
      friend.visible = true;
      friend.rotation.y = m.a;
      return;
    }
    if (m.k === 'hello' && role === 'host') {
      if (m.n !== items.length + ':6x5') return send({ k: 'bad' });
      known = new Map();
      placed.forEach((o) => (o.id = o.id || Math.random().toString(36).slice(2, 10)));
      placed.forEach((o) => known.set(o.id, JSON.stringify(pack(o))));
      lastEnv = JSON.stringify(env());
      ready = true;
      send({ k: 'full', all: placed.map(pack), e: env() });
      status('Второй игрок подключился');
    } else if (m.k === 'full' && role === 'guest') {
      standUp();
      placed.forEach((p) => scene.remove(p.g));
      placed = [];
      known = new Map();
      m.all.forEach((d) => put(d));
      setEnv(m.e);
      relight();
      ready = true;
      status('Подключено. Выйти: обновить страницу');
    } else if (m.k === 'bad') status('Разные версии игры: возьмите одинаковые файлы');
    else if (ready && m.k === 'env') setEnv(m.e);
    else if (ready && m.k === 'ops') {
      flush(); // сначала отдаём свои изменения
      for (const id of m.del) {
        const o = placed.find((p) => p.id === id);
        known.delete(id);
        if (!o) continue;
        animRemove(o);
        placed = placed.filter((p) => p !== o);
      }
      m.put.forEach((d) => put(d, true));
      relight();
      save();
    }
  }

  function wire(c) {
    conn = c;
    c.on('data', receive);
    c.on('open', () => role === 'guest' && send({ k: 'hello', n: items.length + ':6x5' }));
    c.on('close', () => {
      if (conn !== c) return;
      ready = false;
      friend.visible = false;
      status(role === 'host' ? 'Второй игрок вышел. Код ещё действует' : 'Связь потеряна: обновите страницу');
    });
  }

  function start(asRole, code) {
    if (peer) peer.destroy();
    role = asRole;
    ready = false;
    conn = null;
    status('Соединяюсь…');
    const p = (peer = role === 'host' ? new Peer('cozyroom-' + code) : new Peer());
    p.on('open', () => {
      if (role === 'host') status('Код комнаты: ' + code);
      else wire(p.connect('cozyroom-' + code, { reliable: true }));
    });
    p.on('connection', (c) => {
      if (role !== 'host' || (conn && conn.open)) return c.close();
      wire(c);
    });
    p.on('error', (e) =>
      status(e.type === 'peer-unavailable' ? 'Комната не найдена, проверьте код' : 'Ошибка связи: ' + e.type),
    );
  }

  $('co-host').onclick = () => {
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    start('host', Array.from({ length: 5 }, () => abc[Math.floor(Math.random() * abc.length)]).join(''));
  };
  $('co-join').onclick = () => {
    const code = $('co-code').value.trim().toUpperCase();
    if (code.length === 5) start('guest', code);
    else status('В коде 5 символов');
  };

  setInterval(() => {
    flush();
    if (ready) send({ k: 'pos', x: hero.position.x, z: hero.position.z, a: yaw });
  }, 100);

  // гостю возвращаем его обои и пол
  addEventListener('pagehide', () => {
    if (role !== 'guest') return;
    if (studioBefore === null) localStorage.removeItem(STUDIO_KEY);
    else localStorage.setItem(STUDIO_KEY, studioBefore);
  });
})();
