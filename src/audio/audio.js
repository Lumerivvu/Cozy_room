// Все звуки: ветер, щелчки, перезвон (M выключает)
let ac;
// ветер за окном
let muted = false,
  windy = false;
function startWind() {
  if (windy) return;
  try {
    ac = ac || new AudioContext();
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      g = ac.createGain(),
      lfo = ac.createOscillator(),
      depth = ac.createGain();
    src.buffer = b;
    src.loop = true;
    fl.type = 'bandpass';
    fl.frequency.value = 330;
    fl.Q.value = 1.4;
    g.gain.value = 0.09;
    lfo.frequency.value = 0.11;
    depth.gain.value = 140;
    lfo.connect(depth).connect(fl.frequency);
    src.connect(fl).connect(g).connect(ac.destination);
    src.start();
    lfo.start();
    windy = true;
  } catch (e) {}
}
addEventListener('pointerdown', startWind);
addEventListener('keydown', (e) => {
  startWind();
  if (e.code === 'KeyM' && ac) {
    muted = !muted;
    muted ? ac.suspend() : ac.resume();
  }
});
function noise(len, freq, vol, type = 'bandpass') {
  if (!ac || ac.state !== 'running') return;
  const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = b;
  f.type = type;
  f.frequency.value = freq;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination);
  s.start();
}
function chime(f) {
  try {
    ac = ac || new AudioContext();
    [f, f * 1.5].forEach((v, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        s = ac.currentTime + i * 0.09;
      o.type = 'triangle';
      o.frequency.value = v;
      g.gain.setValueAtTime(0.08, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.5);
      o.connect(g).connect(ac.destination);
      o.start(s);
      o.stop(s + 0.5);
    });
  } catch (e) {}
}
