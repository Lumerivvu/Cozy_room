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

  // фигурка второго игрока
  const friend = new T.Group();
  const part = (w, h, d, color, y, z = 0) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color }));
    m.position.set(0, y, z);
    friend.add(m);
  };
  part(0.45, 0.8, 0.28, '#c25b6a', 0.85);
  part(0.34, 0.45, 0.22, '#3d3550', 0.23);
  part(0.34, 0.34, 0.34, '#f0c3a0', 1.45);
  part(0.38, 0.12, 0.38, '#5a3826', 1.65);
  part(0.06, 0.05, 0.02, '#222', 1.47, -0.18);
  friend.children[4].position.x = -0.08;
  part(0.06, 0.05, 0.02, '#222', 1.47, -0.18);
  friend.children[5].position.x = 0.08;
  friend.visible = false;
  scene.add(friend);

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
      friend.visible = true;
      friend.position.set(m.x, 0, m.z);
      friend.rotation.y = m.a;
      return;
    }
    if (m.k === 'hello' && role === 'host') {
      if (m.n !== items.length) return send({ k: 'bad' });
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
    c.on('open', () => role === 'guest' && send({ k: 'hello', n: items.length }));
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