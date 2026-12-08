/* A read-only version check. Installation is performed through the official LG CLI. */
const manifest = 'https://raw.githubusercontent.com/BaselGhanem/youtube-webos/basel-lg-standalone-test/basel-updates.json';
const installed = __YTAF_VERSION__;
let blocking = false;
let checking = false;
const newer = (v) => {
  if (!/^\d+\.\d+\.\d+$/.test(v)) return false;
  const a = v.split('.').map(Number), b = installed.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
};
function showUpdate(v) {
  if (blocking) return;
  blocking = true;
  if (typeof window.ytaf_showOptionsPanel === 'function') window.ytaf_showOptionsPanel(false);
  const pane = document.createElement('div');
  pane.className = 'basel-update-screen';
  document.documentElement.classList.add('basel-update-required');
  pane.dir = 'rtl';
  const title = document.createElement('h1');
  title.textContent = 'يا باسل، استنى شوي! 😄';
  const sub = document.createElement('p');
  sub.textContent = 'التحديث الجديد نازل، ومش رح نخليك تتفرج بالنسخة القديمة.';
  const info = document.createElement('div');
  info.className = 'basel-version';
  info.textContent = 'AreenTube   •   ' + installed + '  →  ' + v;
  const help = document.createElement('p');
  help.textContent = 'افتح رابط التحديث على اللابتوب وثبت الحزمة فوق النسخة الحالية باستخدام PowerShell. يوتيوب الرسمي ما بنقرب عليه.';
  const url = document.createElement('p');
  url.dir = 'ltr';
  url.textContent = 'github.com/BaselGhanem/youtube-webos';
  pane.appendChild(info); pane.appendChild(title); pane.appendChild(sub); pane.appendChild(help); pane.appendChild(url);
  document.body.appendChild(pane);
  pane.setAttribute('tabindex','0'); pane.focus();
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  ['keydown','keyup','keypress','click','touchstart'].forEach((type) => window.addEventListener(type,stop,true));
  document.querySelectorAll('video').forEach((video) => video.pause());
}
function checkUpdate(){
  if (blocking || checking) return;
  checking = true;
  fetch(manifest + '?t=' + Date.now()).then((r) => {
    if (!r.ok) throw Error('manifest unavailable');
    return r.json();
  }).then((m) => {
    if (m && m.app === 'com.baselghanem.youtube.test' && m.required === true && newer(m.version) && typeof m.download === 'string' && m.download === 'https://raw.githubusercontent.com/BaselGhanem/youtube-webos/basel-lg-standalone-test/downloads/com.baselghanem.youtube.test_' + m.version + '_all.ipk') showUpdate(m.version);
  }).catch(() => {}).then(() => { checking = false; });
}
checkUpdate();
setInterval(checkUpdate, 300000);
