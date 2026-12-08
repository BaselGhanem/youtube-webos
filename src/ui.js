/*global __YTAF_VERSION__*/
import './spatial-navigation-polyfill.js';
import {
  configAddChangeListener,
  configRead,
  configWrite
} from './config.js';
import './ui.css';

import { requireElement } from './player_api/helpers';

// We handle key events ourselves.
window.__spatialNavigation__.keyMode = 'NONE';



const colorCodeMap = new Map([
  [403, 'red'],

  [404, 'green'],
  [172, 'green'],

  [405, 'yellow'],
  [170, 'yellow'],

  [406, 'blue'],
  [167, 'blue'],
  [191, 'blue']
]);

/**
 * Returns the name of the color button associated with a code or null if not a color button.
 * @param {number} charCode KeyboardEvent.charCode property from event
 * @returns {string | null} Color name or null
 */
function getKeyColor(charCode) {
  if (colorCodeMap.has(charCode)) {
    return colorCodeMap.get(charCode);
  }

  return null;
}

function createConfigCheckbox(key, title) {
  const elmInput = document.createElement('input');
  elmInput.type = 'checkbox';
  elmInput.checked = configRead(key);
  elmInput.tabIndex = -1;

  /** @type {(evt: Event) => void} */
  const changeHandler = (evt) => {
    configWrite(key, evt.target.checked);
  };

  elmInput.addEventListener('change', changeHandler);

  configAddChangeListener(key, (evt) => {
    elmInput.checked = evt.detail.newValue;
  });

  const elmLabel = document.createElement('label');
  elmLabel.appendChild(elmInput);
  const text = document.createElement('span');
  text.textContent = title;
  elmLabel.appendChild(text);

  return elmLabel;
}

const groups = [
  ['جودة المشاهدة', [['upgradeThumbnails','تحسين جودة الصور المصغرة'], ['forceHighResVideo','تشغيل الفيديو بأعلى دقة متاحة'], ['removeEndscreen','اخفاء بطاقات نهاية الفيديو']]],
  ['الواجهة والحساب', [['hideLogo','اخفاء الشعار'], ['showWatch','عرض الساعة'], ['removeShorts','اخفاء المقاطع القصيرة من الاشتراكات'], ['autoAccountSelect','الدخول للحساب تلقائيا']]],
  ['الاعلانات والمقاطع', [['enableAdBlock','حجب الاعلانات'], ['enableSponsorBlock','تخطي المقاطع غير المرغوبة'], ['enableSponsorBlockSponsor','تخطي الرعايات التجارية'], ['enableSponsorBlockSelfPromo','تخطي الترويج الذاتي']]],
  ['تفاصيل التخطي', [['enableSponsorBlockIntro','تخطي المقدمة'], ['enableSponsorBlockOutro','تخطي الخاتمة'], ['enableSponsorBlockInteraction','تخطي طلبات الاعجاب والاشتراك'], ['enableSponsorBlockMusicOfftopic','تخطي المقاطع خارج الموسيقى'], ['enableSponsorBlockPreview','تخطي الملخصات والمعاينات']]]
];
let category = 0, selected = 0;
const optionsPanel = document.createElement('div');
optionsPanel.className = 'ytaf-ui-container areen-settings';
optionsPanel.dir = 'rtl';
optionsPanel.style.display = 'none';
optionsPanel.tabIndex = -1;
optionsPanel.setAttribute('role','dialog');
optionsPanel.setAttribute('aria-modal','true');
optionsPanel.setAttribute('aria-label','اعدادات AreenTube');
const heading = document.createElement('header');
heading.innerHTML = '<div><small>AREENTUBE</small><h1>مركز الاعدادات</h1></div><span class="areen-version">v'+__YTAF_VERSION__+'</span>';
optionsPanel.appendChild(heading);
const tabs = document.createElement('nav');
optionsPanel.appendChild(tabs);
const groupPanels = [];
groups.forEach((group,i) => {
  const tab = document.createElement('button');
  tab.type = 'button'; tab.tabIndex = -1; tab.textContent = group[0];
  tab.addEventListener('click',()=>selectCategory(i));
  tabs.appendChild(tab);
  const panel = document.createElement('section');
  panel.className = 'areen-group';
  group[1].forEach((entry,j) => {
    const label = createConfigCheckbox(entry[0],entry[1]);
    label.addEventListener('click',()=>{selected=j; paintSelection();});
    panel.appendChild(label);
  });
  groupPanels.push(panel); optionsPanel.appendChild(panel);
});
const footer = document.createElement('footer');
footer.innerHTML = '<span>◀ ▶  المواضيع</span><span>▲ ▼  الخيارات</span><span>OK  تغيير</span><span>الزر الاخضر / رجوع  اغلاق</span>';
optionsPanel.appendChild(footer);
document.body.appendChild(optionsPanel);
let optionsPanelVisible = false;
let previousFocus = null;
let swallowed = {};
function rows() { return Array.from(groupPanels[category].querySelectorAll('input')); }
function paintSelection() {
  groupPanels.forEach((panel,i)=>{panel.style.display=i===category?'block':'none';});
  Array.from(tabs.children).forEach((tab,i)=>tab.classList.toggle('is-active',i===category));
  rows().forEach((row,i)=>row.parentNode.classList.toggle('is-selected',i===selected));
}
function selectCategory(index) { category=(index+groups.length)%groups.length; selected=0; paintSelection(); }
function focusRow(index) { selected=Math.max(0,Math.min(index,rows().length-1)); paintSelection(); }
function showOptionsPanel(visible) {
  visible ??= true;
  if (visible && !optionsPanelVisible) {
    previousFocus=document.activeElement;
    optionsPanelVisible=true;
    optionsPanel.style.display='flex';
    selectCategory(category);
    optionsPanel.focus();
  } else if (!visible && optionsPanelVisible) {
    optionsPanelVisible=false;
    optionsPanel.style.display='none';
    if(previousFocus && document.body.contains(previousFocus)) previousFocus.focus();
    previousFocus=null;
  }
}
window.ytaf_showOptionsPanel=showOptionsPanel;
window.addEventListener('focusin',evt=>{
  if(optionsPanelVisible && !optionsPanel.contains(evt.target)) {
    evt.stopImmediatePropagation(); optionsPanel.focus();
  }
},true);
window.addEventListener('click',evt=>{
  if(optionsPanelVisible && !optionsPanel.contains(evt.target)) {
    evt.preventDefault(); evt.stopImmediatePropagation();
  }
},true);
paintSelection();

const eventHandler = (evt) => {
  console.debug(
    'Key event:',
    evt.type,
    evt.charCode,
    evt.keyCode,
    evt.defaultPrevented
  );

  if (document.documentElement.classList.contains('basel-update-required')) { evt.preventDefault(); evt.stopImmediatePropagation(); return false; }
  const code = evt.keyCode || evt.which || evt.charCode;
  const color = getKeyColor(code) || getKeyColor(evt.charCode);
  if (evt.type !== 'keydown' && swallowed[code]) { evt.preventDefault(); evt.stopImmediatePropagation(); if(evt.type === 'keyup') delete swallowed[code]; return false; }
  if (optionsPanelVisible) {
    if(evt.type === 'keydown') swallowed[code] = true;
    evt.preventDefault(); evt.stopImmediatePropagation();
    if (evt.type === 'keydown') {
      if (color === 'green' || code === 27 || code === 461) showOptionsPanel(false);
      else if (code === 38 || code === 40 || code === 9) focusRow(selected + (code === 38 || (code === 9 && evt.shiftKey) ? -1 : 1));
      else if (code === 13) { const active=rows()[selected]; if(evt instanceof KeyboardEvent && active) active.click(); }
      else if (code === 37 || code === 39) { selectCategory(category+(code===37?1:-1)); }
    }
    return false;
  }
  if (color === 'green') {
    console.debug('Taking over!');

    evt.preventDefault();
    evt.stopImmediatePropagation();

    if (evt.type === 'keydown') {
      // Toggle visibility.
      swallowed[code] = true;
      showOptionsPanel(!optionsPanelVisible);
    }
    return false;
  } else if (getKeyColor(evt.charCode) === 'blue') {
    evt.preventDefault();
    evt.stopPropagation();

    if (evt.type === 'keydown') {
      // Toggle Audio-Only mode.
      initAudioOnlyToggle();
    }
    return false;
  }
  return true;
};

window.addEventListener('keydown', eventHandler, true);
window.addEventListener('keypress', eventHandler, true);
window.addEventListener('keyup', eventHandler, true);

const COLOR_MAP = {
  red: 'rgba(255, 0, 0, 0.9)',
  green: 'rgba(0, 162, 0, 0.9)',
  yellow: 'rgba(255, 255, 0, 0.9)',
  blue: 'rgba(0, 128, 255, 0.9)',
  grey: 'rgba(255, 255, 255, 0.5)',
  none: 'rgba(0, 0, 0, 0)'
};

export function showNotification(text, time = 3000, color = 'grey') {
  if (!document.querySelector('.ytaf-notification-container')) {
    console.debug('Adding notification container');
    const c = document.createElement('div');
    c.classList.add('ytaf-notification-container');
    document.body.appendChild(c);
  }

  const elm = document.createElement('div');
  const elmInner = document.createElement('div');
  elmInner.innerText = text;
  elmInner.classList.add('message');
  elmInner.classList.add('message-hidden');
  elm.appendChild(elmInner);
  document.querySelector('.ytaf-notification-container').appendChild(elm);
  elmInner.style.borderColor = COLOR_MAP[color] || color;

  setTimeout(() => {
    elmInner.classList.remove('message-hidden');
  }, 100);
  setTimeout(() => {
    elmInner.classList.add('message-hidden');
    setTimeout(() => {
      elm.remove();
    }, 1000);
  }, time);
}

/**
 * Initialize ability to hide YouTube logo in top right corner.
 */
function initHideLogo() {
  // Use real DOM nodes, not an upstream custom-element pseudo-element or data URI.
  const brand = document.createElement('div');
  brand.className = 'areen-brand';
  brand.setAttribute('aria-label','AreenTube');
  const play = document.createElement('span');
  play.className = 'areen-brand-play';
  const text = document.createElement('span');
  text.textContent = 'AreenTube';
  brand.appendChild(play); brand.appendChild(text);
  document.body.appendChild(brand);
  const original = 'ytlr-redux-connect-ytlr-logo-entity, ytlr-logo-entity';
  const style = document.createElement('style');
  style.textContent = original + '{opacity:0!important;}';
  document.head.appendChild(style);
  function refresh() {
    if (!document.body.contains(brand)) document.body.appendChild(brand);
    const watching = /(?:^|[\/#])watch(?:[?\/#]|$)/i.test(location.hash) ||
      Array.from(document.querySelectorAll('ytlr-watch-default')).some(node => {
        const r=node.getBoundingClientRect();
        return r.width>0 && r.height>0 && getComputedStyle(node).visibility!=='hidden' && getComputedStyle(node).display!=='none';
      });
    brand.style.display = configRead('hideLogo') || watching ? 'none' : 'flex';
  }
  configAddChangeListener('hideLogo',refresh);
  window.addEventListener('hashchange',refresh);
  refresh();
  setInterval(refresh,750);
}

function applyUIFixes() {
  try {
    const bodyClasses = document.body.classList;

    const observer = new MutationObserver(function bodyClassCallback(
      _records,
      _observer
    ) {
      try {
        if (bodyClasses.contains('app-quality-root')) {
          bodyClasses.remove('app-quality-root');
        }
      } catch (e) {
        console.error('error in <body> class observer callback:', e);
      }
    });

    observer.observe(document.body, {
      subtree: false,
      childList: false,
      attributes: true,
      attributeFilter: ['class'],
      characterData: false
    });
  } catch (e) {
    console.error('error setting up <body> class observer:', e);
  }
}

let audioOnlyEnabled = false;
let overlayObserver = null;

async function initAudioOnlyToggle() {
  const elVideo = await requireElement('video', HTMLVideoElement);

  audioOnlyEnabled = !audioOnlyEnabled;
  elVideo.style.visibility = audioOnlyEnabled ? 'hidden' : '';

  const AUDIO_OVERLAY_SELECTOR = '.ytLrAudioPlayerOverlayAudioMode';
  const YTAF_OVERLAY_CLASS = 'ytaf-ui-watchControl-overlayMessage';

  const applyAudioOverlayFilter = () => {
    const node = document.querySelector(AUDIO_OVERLAY_SELECTOR);
    if (!node) return;
    if (audioOnlyEnabled) {
      node.style.setProperty('filter', 'brightness(0)', 'important');
    } else {
      node.style.removeProperty('filter');
    }
  };
  applyAudioOverlayFilter();

  showNotification(
    `Audio-Only mode: ${audioOnlyEnabled ? 'Enabled' : 'Disabled'}`,
    2000,
    'blue'
  );

  const controlsContainer = await requireElement(
    '[idomkey="controls"]',
    HTMLElement
  );

  const updateOverlay = (root = controlsContainer) => {
    let overlay = root.querySelector(`.${YTAF_OVERLAY_CLASS}`);

    if (!audioOnlyEnabled) {
      overlay?.remove();
      return;
    }

    if (overlay) return;

    overlay = Object.assign(document.createElement('div'), {
      textContent: 'Audio-Only Mode Enabled - Press [BLUE] to toggle',
      className: YTAF_OVERLAY_CLASS
    });
    root.prepend(overlay);
  };
  updateOverlay();

  if (overlayObserver) overlayObserver.disconnect();
  overlayObserver = new MutationObserver(() => {
    updateOverlay();
    applyAudioOverlayFilter();
  });

  overlayObserver.observe(controlsContainer, {
    childList: true,
    subtree: true
  });
}

document.documentElement.classList.remove('basel-theme');
applyUIFixes();
initHideLogo();

setTimeout(() => {
  showNotification(
    'اضغط الزر الاخضر لفتح الاعدادات',
    2000,
    'green'
  );
});

