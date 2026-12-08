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
if (window.__spatialNavigation__) window.__spatialNavigation__.keyMode = 'NONE';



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
heading.innerHTML = '<div><h1>مركز الاعدادات</h1></div><span class="areen-version">v'+__YTAF_VERSION__+'</span>';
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
let greenPressed = false;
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
    if (!document.body.contains(optionsPanel)) document.body.appendChild(optionsPanel);
    optionsPanel.style.setProperty('display','flex','important');
    optionsPanel.style.setProperty('z-index','2147483000','important');
    selectCategory(category);
    optionsPanel.focus();
  } else if (!visible && optionsPanelVisible) {
    optionsPanelVisible=false;
    optionsPanel.style.setProperty('display','none','important');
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
  const color = getKeyColor(code) || getKeyColor(evt.charCode) || (/green/i.test(evt.key || '') ? 'green' : null);
  if (color === 'green') {
    evt.preventDefault(); evt.stopImmediatePropagation();
    if (evt.type==='keydown' && !greenPressed) { greenPressed=true; setTimeout(()=>{greenPressed=false;},1200); showOptionsPanel(!optionsPanelVisible); }
    else if(evt.type==='keyup') { if(!greenPressed) showOptionsPanel(!optionsPanelVisible); greenPressed=false; }
    return false;
  }
  if (evt.type !== 'keydown' && swallowed[code]) { evt.preventDefault(); evt.stopImmediatePropagation(); if(evt.type === 'keyup') delete swallowed[code]; return false; }
  if (optionsPanelVisible) {
    if(evt.type === 'keydown') swallowed[code] = true;
    evt.preventDefault(); evt.stopImmediatePropagation();
    if (evt.type === 'keydown') {
      if (color === 'green' || code === 27 || code === 461) showOptionsPanel(false);
      else if (code === 38 || code === 40 || code === 9) focusRow(selected + (code === 38 || (code === 9 && evt.shiftKey) ? -1 : 1));
      else if (code === 13) { const active=rows()[selected]; if(active && evt instanceof KeyboardEvent) active.click(); }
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
document.addEventListener('keydown', eventHandler, true);
document.addEventListener('keypress', eventHandler, true);
document.addEventListener('keyup', eventHandler, true);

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
function showAreenIntro() {
  const intro=document.createElement('div');
  intro.className='areen-intro';
  intro.innerHTML="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"300\" height=\"64\" viewBox=\"0 0 300 64\"><rect x=\"2\" y=\"8\" width=\"76\" height=\"48\" rx=\"13\" fill=\"#ff0033\"/><path d=\"M32 19L32 45L54 32Z\" fill=\"white\"/><g fill=\"white\" transform=\"translate(88 47) scale(0.01753576372865713 -0.01753576372865713)\"><path transform=\"translate(0 0)\" d=\"M985 272H443L357 0H9L507 1493H920L1418 0H1069ZM529 549H897L714 1143Z\"/><path transform=\"translate(1376 0)\" d=\"M904 815Q861 837 819.5 847.5Q778 858 735 858Q611 858 544.0 769.5Q477 681 477 516V0H155V1120H477V936Q539 1046 619.5 1096.5Q700 1147 813 1147Q829 1147 848.0 1145.5Q867 1144 903 1139Z\"/><path transform=\"translate(2235 0)\" d=\"M1161 563V461H408Q419 335 489.5 272.0Q560 209 686 209Q788 209 894.5 242.5Q1001 276 1113 344V68Q999 20 884.5 -4.5Q770 -29 656 -29Q382 -29 230.5 125.5Q79 280 79 559Q79 833 228.0 990.0Q377 1147 638 1147Q876 1147 1018.5 988.0Q1161 829 1161 563ZM830 682Q830 784 776.5 846.5Q723 909 636 909Q543 909 484.5 850.5Q426 792 411 682Z\"/><path transform=\"translate(3435 0)\" d=\"M1161 563V461H408Q419 335 489.5 272.0Q560 209 686 209Q788 209 894.5 242.5Q1001 276 1113 344V68Q999 20 884.5 -4.5Q770 -29 656 -29Q382 -29 230.5 125.5Q79 280 79 559Q79 833 228.0 990.0Q377 1147 638 1147Q876 1147 1018.5 988.0Q1161 829 1161 563ZM830 682Q830 784 776.5 846.5Q723 909 636 909Q543 909 484.5 850.5Q426 792 411 682Z\"/><path transform=\"translate(4635 0)\" d=\"M1168 682V0H844V111V522Q844 667 838.0 722.0Q832 777 818 803Q799 838 766.5 857.5Q734 877 693 877Q592 877 534.5 790.5Q477 704 477 551V0H155V1120H477V956Q550 1054 632.0 1100.5Q714 1147 813 1147Q987 1147 1077.5 1028.0Q1168 909 1168 682Z\"/><path transform=\"translate(5897 0)\" d=\"M9 1493H1247V1202H802V0H455V1202H9Z\"/><path transform=\"translate(7104 0)\" d=\"M144 436V1120H468V1008Q468 917 467.0 779.5Q466 642 466 596Q466 461 472.5 401.5Q479 342 494 315Q514 280 546.0 261.0Q578 242 619 242Q720 242 777.5 328.0Q835 414 835 567V1120H1157V0H835V162Q762 64 680.5 17.5Q599 -29 501 -29Q327 -29 235.5 90.0Q144 209 144 436Z\"/><path transform=\"translate(8366 0)\" d=\"M691 231Q795 231 849.5 315.0Q904 399 904 559Q904 719 849.5 803.0Q795 887 691 887Q588 887 532.5 802.5Q477 718 477 559Q477 400 532.5 315.5Q588 231 691 231ZM477 956Q544 1054 625.0 1100.5Q706 1147 811 1147Q997 1147 1117.0 982.5Q1237 818 1237 559Q1237 300 1117.0 135.5Q997 -29 811 -29Q706 -29 625.0 17.5Q544 64 477 162V0H155V1556H477Z\"/><path transform=\"translate(9635 0)\" d=\"M1161 563V461H408Q419 335 489.5 272.0Q560 209 686 209Q788 209 894.5 242.5Q1001 276 1113 344V68Q999 20 884.5 -4.5Q770 -29 656 -29Q382 -29 230.5 125.5Q79 280 79 559Q79 833 228.0 990.0Q377 1147 638 1147Q876 1147 1018.5 988.0Q1161 829 1161 563ZM830 682Q830 784 776.5 846.5Q723 909 636 909Q543 909 484.5 850.5Q426 792 411 682Z\"/></g></svg>"+ '<div class="areen-intro-line"></div>';
  document.body.appendChild(intro);
  const start=Date.now();
  const timer=setInterval(()=>{
    const ready=Array.from(document.querySelectorAll('ytlr-tile-renderer, ytlr-guide-entry-renderer, ytlr-account-picker, ytlr-watch-default')).some(el=>{const r=el.getBoundingClientRect();return r.width>0 && r.height>0;});
    if ((ready && Date.now()-start>700) || Date.now()-start>6500 || optionsPanelVisible) {
      clearInterval(timer);intro.classList.add('is-done');setTimeout(()=>intro.remove(),250);
    }
  },120);
}

function initHideLogo() {
  // Use real DOM nodes, not an upstream custom-element pseudo-element or data URI.
  const brand = document.createElement('div');
  brand.className = 'areen-brand';
  brand.setAttribute('aria-label','AreenTube');
  brand.innerHTML = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"300\" height=\"64\" viewBox=\"0 0 300 64\"><rect x=\"2\" y=\"8\" width=\"76\" height=\"48\" rx=\"13\" fill=\"#ff0033\"/><path d=\"M32 19L32 45L54 32Z\" fill=\"white\"/><g fill=\"white\" transform=\"translate(88 47) scale(0.01753576372865713 -0.01753576372865713)\"><path transform=\"translate(0 0)\" d=\"M985 272H443L357 0H9L507 1493H920L1418 0H1069ZM529 549H897L714 1143Z\"/><path transform=\"translate(1376 0)\" d=\"M904 815Q861 837 819.5 847.5Q778 858 735 858Q611 858 544.0 769.5Q477 681 477 516V0H155V1120H477V936Q539 1046 619.5 1096.5Q700 1147 813 1147Q829 1147 848.0 1145.5Q867 1144 903 1139Z\"/><path transform=\"translate(2235 0)\" d=\"M1161 563V461H408Q419 335 489.5 272.0Q560 209 686 209Q788 209 894.5 242.5Q1001 276 1113 344V68Q999 20 884.5 -4.5Q770 -29 656 -29Q382 -29 230.5 125.5Q79 280 79 559Q79 833 228.0 990.0Q377 1147 638 1147Q876 1147 1018.5 988.0Q1161 829 1161 563ZM830 682Q830 784 776.5 846.5Q723 909 636 909Q543 909 484.5 850.5Q426 792 411 682Z\"/><path transform=\"translate(3435 0)\" d=\"M1161 563V461H408Q419 335 489.5 272.0Q560 209 686 209Q788 209 894.5 242.5Q1001 276 1113 344V68Q999 20 884.5 -4.5Q770 -29 656 -29Q382 -29 230.5 125.5Q79 280 79 559Q79 833 228.0 990.0Q377 1147 638 1147Q876 1147 1018.5 988.0Q1161 829 1161 563ZM830 682Q830 784 776.5 846.5Q723 909 636 909Q543 909 484.5 850.5Q426 792 411 682Z\"/><path transform=\"translate(4635 0)\" d=\"M1168 682V0H844V111V522Q844 667 838.0 722.0Q832 777 818 803Q799 838 766.5 857.5Q734 877 693 877Q592 877 534.5 790.5Q477 704 477 551V0H155V1120H477V956Q550 1054 632.0 1100.5Q714 1147 813 1147Q987 1147 1077.5 1028.0Q1168 909 1168 682Z\"/><path transform=\"translate(5897 0)\" d=\"M9 1493H1247V1202H802V0H455V1202H9Z\"/><path transform=\"translate(7104 0)\" d=\"M144 436V1120H468V1008Q468 917 467.0 779.5Q466 642 466 596Q466 461 472.5 401.5Q479 342 494 315Q514 280 546.0 261.0Q578 242 619 242Q720 242 777.5 328.0Q835 414 835 567V1120H1157V0H835V162Q762 64 680.5 17.5Q599 -29 501 -29Q327 -29 235.5 90.0Q144 209 144 436Z\"/><path transform=\"translate(8366 0)\" d=\"M691 231Q795 231 849.5 315.0Q904 399 904 559Q904 719 849.5 803.0Q795 887 691 887Q588 887 532.5 802.5Q477 718 477 559Q477 400 532.5 315.5Q588 231 691 231ZM477 956Q544 1054 625.0 1100.5Q706 1147 811 1147Q997 1147 1117.0 982.5Q1237 818 1237 559Q1237 300 1117.0 135.5Q997 -29 811 -29Q706 -29 625.0 17.5Q544 64 477 162V0H155V1556H477Z\"/><path transform=\"translate(9635 0)\" d=\"M1161 563V461H408Q419 335 489.5 272.0Q560 209 686 209Q788 209 894.5 242.5Q1001 276 1113 344V68Q999 20 884.5 -4.5Q770 -29 656 -29Q382 -29 230.5 125.5Q79 280 79 559Q79 833 228.0 990.0Q377 1147 638 1147Q876 1147 1018.5 988.0Q1161 829 1161 563ZM830 682Q830 784 776.5 846.5Q723 909 636 909Q543 909 484.5 850.5Q426 792 411 682Z\"/></g></svg>";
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
showAreenIntro();

setTimeout(() => {
  showNotification(
    'AreenTube v'+__YTAF_VERSION__+' | اضغط الزر الاخضر لفتح الاعدادات',
    2000,
    'green'
  );
});

