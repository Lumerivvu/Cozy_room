// Рендерер, сцена и камера
const T = THREE,
  cv = document.getElementById('c');
const R = new T.WebGLRenderer({ canvas: cv });
const scene = new T.Scene();
scene.background = new T.Color('#1d1622');
const cam = new T.PerspectiveCamera(70, 1, 0.05, 100);
cam.rotation.order = 'YXZ';
let yaw = 0,
  pitch = -0.38;

R.outputEncoding = T.sRGBEncoding;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 0.85;
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;