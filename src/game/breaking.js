// Ломание удержанием: пока кнопка зажата, кольцо вокруг прицела заполняется
const BREAK_TIME = 1.5; // секунды
const breakRing = document.getElementById('break-ring'),
  breaking = { held: new Set(), v: null, t: 0, done: false };

// source: 'mouse', 'key' или 'touch' (кнопки могут быть зажаты одновременно)
const startBreak = (source) => breaking.held.add(source);
function stopBreak(source) {
  breaking.held.delete(source);
  if (!breaking.held.size) cancelBreak();
}
function cancelBreak() {
  breaking.held.clear();
  breaking.done = false;
  resetBreak();
}
function resetBreak() {
  breaking.v = null;
  breaking.t = 0;
  breakRing.hidden = true;
}

function breakTick(dt) {
  // после поломки кнопку надо отпустить, чтобы не снести следующую вещь
  if (!breaking.held.size || breaking.done) return;
  // открыт каталог или мастерская
  if (!cata.hidden || !studioBox.hidden) return cancelBreak();
  const v = aimObject();
  if (!v) return resetBreak();
  // перевели прицел на другую вещь: отсчёт заново
  if (v !== breaking.v) {
    breaking.v = v;
    breaking.t = 0;
  }
  breaking.t += dt;
  breakRing.hidden = false;
  breakRing.style.setProperty('--p', Math.min(1, breaking.t / BREAK_TIME) * 100 + '%');
  if (breaking.t >= BREAK_TIME) {
    removeObject(v);
    breaking.done = true;
    resetBreak();
  }
}

addEventListener('blur', cancelBreak);
document.addEventListener('pointerlockchange', cancelBreak);