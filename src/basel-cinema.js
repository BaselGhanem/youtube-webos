import './basel-cinema.css';
import { configRead, configAddChangeListener } from './config.js';
import { refreshCinemaProfile, cinemaProfile, profileRevision } from './basel-cinema-profile.js';

const html=document.documentElement;
const layout='areen-cinema-active';
let layer=null, prior=null, items=[], index=0, heroImage, heroTitle, heroHint, hint, marker, deck=[], buttons=[], busy=false;
let launchTimer=0, startupTries=0;
const cleanTitle=value=>String(value||'').replace(/\s+/g,' ').trim().slice(0,165);
function tileTitle(tile){
  const selectors=['#video-title','#title','[slot="title"]','[class*="video-title"]','[class*="tile-title"]','yt-formatted-string[is-title]','h3','h4'];
  const header=tile.querySelector('ytlr-tile-header-renderer');
  for(const root of [header,tile]){
    if(!root)continue;
    for(const scope of [root.shadowRoot,root]){
      if(!scope)continue;
      for(const selector of selectors){
        const node=scope.querySelector(selector);
        if(!node)continue;
        const result=cleanTitle(node.getAttribute('title')||node.getAttribute('aria-label')||node.textContent);
        if(result)return result;
      }
    }
  }
  return cleanTitle(header?.getAttribute('title')||header?.getAttribute('aria-label')||tile.getAttribute('title')||tile.getAttribute('aria-label')||header?.textContent);
}
const make=(tag,cls,label)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(label)node.textContent=label;
  return node;
};
const imageUrl=value=>{
  try{
    const u=new URL(value,location.href);
    if(u.protocol==='https:' && /^(?:i\d*\.ytimg\.com|img\.youtube\.com)$/.test(u.hostname) && /^\/vi(?:_webp)?\//.test(u.pathname))return u;
  }catch{}
  return null;
};
const isWatch=()=>/(?:^|[\/#])(?:watch|shorts)(?:[?\/#]|$)/i.test(location.hash) ||
  Array.from(document.querySelectorAll('ytlr-watch-default video')).some(video=>{
    const box=video.getBoundingClientRect();
    return box.width>0&&box.height>0&&getComputedStyle(video).visibility!=='hidden';
  });
const isHome=()=>/^#?(?:\/)?(?:\?.*)?$/.test(location.hash) || /^#\/(?:home|browse)(?:[?#]|$)/.test(location.hash) && !/[?&]browseId=(?!FEwhat_to_watch(?:&|$))/.test(location.hash);

function pullItems(){
  const output=[], seen=new Set();
  for(const tile of document.querySelectorAll('ytlr-tile-renderer')){
    if(output.length===9)break;
    const rect=tile.getBoundingClientRect();
    if(rect.width<30||rect.height<20||rect.bottom<=0||rect.right<=0||rect.top>=innerHeight*2||rect.left>=innerWidth*2)continue;
    const thumb=tile.querySelector('ytlr-thumbnail-details')||tile.querySelector('img');
    const raw=thumb&&(thumb.currentSrc||thumb.src||((thumb.style.backgroundImage||'').match(/^url\(["']?([^"')]+)["']?\)$/)||[])[1]);
    const image=imageUrl(raw);
    const match=image?.pathname.match(/^\/vi(?:_webp)?\/([A-Za-z0-9_-]{11})\//);
    if(!match||seen.has(match[1]))continue;
    const title=tileTitle(tile);
    if(!title)continue;
    seen.add(match[1]);
    output.push({id:match[1],image:image.href,title});
  }
  return output;
}

function positionDeck(selected){
  const visible=cinemaProfile().railVisible;
  const start=Math.max(0,Math.min(selected-Math.floor(visible/2),deck.length-visible));
  for(let i=0;i<deck.length;i++)deck[i].hidden=i<start||i>=start+visible;
}
function focusCard(target){
  index=Math.max(0,Math.min(target,deck.length-1));
  positionDeck(index);
  deck[index].focus();
  detail();
}
function detail(){
  const selected=items[index];
  if(!selected)return;
  if(heroImage.getAttribute('src')!==selected.image)heroImage.src=selected.image;
  heroTitle.textContent=selected.title;
  heroHint.textContent=cinemaProfile().showHint?'شغل المقطع بدون ما تضيع مكانك بالتصفح':'';
  heroHint.hidden=!cinemaProfile().showHint;
  marker.textContent=String(index+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
  for(let i=0;i<deck.length;i++)deck[i].setAttribute('aria-current',String(i===index));
}
function setHint(copy){if(hint)hint.textContent=copy;}
function close(){
  if(!layer)return false;
  layer.remove();layer=null;html.classList.remove(layout);
  if(prior&&document.body.contains(prior))prior.focus();
  prior=null;deck=[];buttons=[];busy=false;
  return true;
}
function play(item){
  if(!layer||!item)return;
  close();
  location.hash='/watch?v='+item.id;
}
function action(label,onClick,cls){
  const n=make('button',cls||'areen-c-action',label);
  n.type='button';n.addEventListener('click',onClick);return n;
}
function applyProfile(){
  if(!layer)return;
  const p=cinemaProfile();
  layer.style.setProperty('--areen-accent',p.accent);
  layer.style.setProperty('--areen-shell',p.shell);
  layer.style.setProperty('--areen-highlight',p.highlight);
  layer.style.setProperty('--areen-title-lines',p.titleLines);
  layer.querySelector('.areen-c-edition').textContent=p.edition+'  /  '+profileRevision();
  positionDeck(index);detail();
}
async function updateTheme(expected){
  if(busy||!layer)return;
  busy=true;setHint('عم نفحص تحديث العرض...');
  const state=await refreshCinemaProfile(true);
  if(layer!==expected)return;
  busy=false;applyProfile();
  setHint(state==='updated'?'تحدث عرض صالة باسل من دون تثبيت حزمة.':state==='current'?'عرض صالة باسل على اخر اصدار متاح.':'ما وصلنا للتحديث. النسخة الموجودة بتضل شغالة.');
}
function open(){
  if(layer||isWatch()||!document.body)return false;
  const result=pullItems();
  if(!result.length)return false;
  items=result;index=0;prior=document.activeElement;
  const pane=make('section','areen-cinema');
  pane.setAttribute('role','dialog');pane.setAttribute('aria-modal','true');pane.setAttribute('aria-label','ثيم باسل');
  pane.dir='rtl';
  const top=make('header','areen-c-top');
  const brand=make('div','areen-c-brand');
  brand.appendChild(make('span','areen-c-disc','▶'));
  brand.appendChild(make('strong','','AreenTube'));
  brand.appendChild(make('span','areen-c-edition'));
  const controls=make('div','areen-c-controls');
  const classic=action('الواجهة الكلاسيكية',close),
    update=action('تحديث من هون',()=>updateTheme(pane));
  controls.appendChild(update);controls.appendChild(classic);
  top.appendChild(brand);top.appendChild(controls);pane.appendChild(top);
  const feature=make('div','areen-c-feature');
  const poster=make('figure','areen-c-poster');
  heroImage=make('img');heroImage.decoding='async';heroImage.alt='';poster.appendChild(heroImage);
  const info=make('div','areen-c-copy');
  info.appendChild(make('div','areen-c-overline','صالة باسل  /  اختيار الليلة'));
  heroTitle=make('h1');heroTitle.dir='auto';info.appendChild(heroTitle);
  heroHint=make('p');info.appendChild(heroHint);
  const playBtn=action('▶  تشغيل',()=>play(items[index]),'areen-c-play');
  info.appendChild(playBtn);feature.appendChild(info);feature.appendChild(poster);pane.appendChild(feature);
  const collection=make('div','areen-c-collection');
  const railHead=make('div','areen-c-railhead');
  railHead.appendChild(make('h2','','قدامك هلق'));
  marker=make('span');marker.dir='ltr';railHead.appendChild(marker);collection.appendChild(railHead);
  const rail=make('div','areen-c-rail');
  deck=items.map((item,i)=>{
    const n=action(item.title,()=>play(item),'areen-c-tile');
    n.setAttribute('aria-label',item.title);
    const title=make('span','areen-c-tilelabel',item.title);title.dir='auto';
    n.textContent='';
    const im=make('img');im.alt='';im.decoding='async';im.src=item.image;
    n.appendChild(im);n.appendChild(title);rail.appendChild(n);
    n.addEventListener('focus',()=>{index=i;positionDeck(i);detail();});
    return n;
  });
  collection.appendChild(rail);pane.appendChild(collection);
  const foot=make('footer','areen-c-footer');
  hint=make('span');hint.setAttribute('role','status');foot.appendChild(hint);
  foot.appendChild(make('span','','▲ ▼  تنقل   ·   OK  تشغيل   ·   رجوع  كلاسيكي'));
  pane.appendChild(foot);
  layer=pane;buttons=[playBtn,update,classic];
  document.body.appendChild(pane);
  html.classList.add(layout);
  applyProfile();focusCard(0);
  setHint('الزر الاصفر بيفتح وبسكر صالة باسل');
  refreshCinemaProfile(false).then(()=>{if(layer===pane)applyProfile();});
  return true;
}

export function toggleCinema(){
  if(layer)return close();
  if(isWatch())return false;
  return open();
}

export function cinemaKey(evt){
  if(!layer)return false;
  const code=evt.keyCode||evt.which||evt.charCode;
  const key=evt.key||'';
  const cmd=({13:'enter',27:'back',8:'back',37:'left',38:'up',39:'right',40:'down',461:'back',405:'toggle',170:'toggle',9:'tab'})[code]||
    ({Enter:'enter',Escape:'back',Backspace:'back',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Tab:'tab',ColorF2Yellow:'toggle'})[key];
  if(!cmd)return false;
  evt.preventDefault();evt.stopImmediatePropagation();
  if(evt.type!=='keydown')return true;
  const focus=document.activeElement, card=deck.indexOf(focus);
  if((cmd==='enter'||cmd==='toggle')&&evt.repeat)return true;
  if(cmd==='back'||cmd==='toggle'){close();return true;}
  if(cmd==='enter'){if(layer.contains(focus)&&focus instanceof HTMLButtonElement)focus.click();else focusCard(index);return true;}
  if(cmd==='tab'){
    const sequence=buttons.concat(deck.filter(card=>!card.hidden));const x=sequence.indexOf(focus);
    sequence[(x+(evt.shiftKey?-1:1)+sequence.length)%sequence.length].focus();
  }else if(card>=0){
    if(cmd==='up')buttons[0].focus();
    else if(cmd==='left'||cmd==='right')focusCard(card+(cmd==='left'?-1:1));
  }else if(cmd==='down'){
    if(focus===buttons[0])focusCard(index);else buttons[0].focus();
  }else if(cmd==='up'&&focus===buttons[0])buttons[1].focus();
  else if(cmd==='left'||cmd==='right'){
    const head=buttons.slice(1);const here=head.indexOf(focus);
    if(here<0)head[0].focus();else {const hereX=focus.getBoundingClientRect().left;const other=head[1-here];const delta=other.getBoundingClientRect().left-hereX;if(cmd==='left'?delta<0:delta>0)other.focus();}
  }
  return true;
}

function stopSchedule(){
  clearTimeout(launchTimer);launchTimer=0;startupTries=0;
}
function autoHome(){
  stopSchedule();
  if(layer||!configRead('baselCinema')||!isHome()||isWatch())return;
  function poll(){
    if(!configRead('baselCinema')||!isHome()||isWatch())return;
    if(document.querySelector('.areen-intro,.areen-settings[style*="flex"]')){
      if(++startupTries<28)launchTimer=setTimeout(poll,350);
    }else if(!open()&&++startupTries<28)launchTimer=setTimeout(poll,350);
  }
  launchTimer=setTimeout(poll,400);
}
export function initCinema(){
  configAddChangeListener('baselCinema',(event)=>{
    if(event.detail.newValue)autoHome();else{stopSchedule();close();}
  });
  window.addEventListener('hashchange',()=>{close();autoHome();});
  autoHome();
}
