// UI only: the media engine keeps ownership of playback, loading and errors.
export function installPlaybackTransition(win) {
  const doc=win.document;
  const watchPath=()=>/^#\/?watch(?:\?|\/|$)/i.test(win.location.hash);
  const key=()=>watchPath()?(win.location.hash.match(/[?&]v=([\w-]{11})(?:[&#]|$)/)||[])[1]||'watch':'';
  let token=0,route='',settled='',active=null,matte=null,delay=0,timeout=0,grace=0,frame=null;
  function clear(){
    token++;win.clearTimeout(delay);win.clearTimeout(timeout);win.clearTimeout(grace);
    if(active&&frame!==null&&typeof active.cancelVideoFrameCallback==='function')active.cancelVideoFrameCallback(frame);
    if(matte)matte.remove();active=null;matte=null;frame=null;
  }
  function finish(){settled=route;clear();}
  function arm(next){
    clear();route=next;settled='';
    if(!route||doc.hidden||!doc.body)return;
    const generation=token;
    delay=win.setTimeout(()=>{
      if(token!==generation||doc.hidden||key()!==route)return;
      matte=doc.createElement('div');matte.setAttribute('role','status');matte.dir='rtl';
      matte.textContent='عم يفتح الفيديو';
      Object.assign(matte.style,{position:'fixed',top:'0',left:'0',right:'0',bottom:'0',
        zIndex:'2147481500',pointerEvents:'none',display:'flex',alignItems:'center',justifyContent:'center',
        color:'#f1f7f8',background:'#101b22 radial-gradient(ellipse at center,#253939,#101b22 70%)',font:'600 26px Arial, sans-serif'});
      doc.body.appendChild(matte);
    },125);
    timeout=win.setTimeout(()=>{if(token===generation)finish();},6000);
  }
  function onRoute(){
    const next=key();
    if(next!==route)arm(next);
  }
  function onMedia(e){
    const v=e.target;
    if(!(v instanceof win.HTMLVideoElement)||!key()||doc.hidden||
       !v.closest('ytlr-watch-default,ytlr-watch-default-renderer,.html5-video-player'))return;
    const player=v.closest('.html5-video-player');
    try{if(player&&typeof player.isInline==='function'&&player.isInline())return;}catch(_){}
    onRoute();
    if(e.type==='loadstart'||e.type==='emptied'){
      if(settled===route&&e.type==='loadstart')arm(route);
      if(!active)active=v;
      return;
    }
    if(settled===route||(active&&active!==v))return;
    if(e.type==='error'||e.type==='abort'||e.type==='ended'){finish();return;}
    if(e.type!=='playing'&&e.type!=='timeupdate')return;
    active=v;
    if(!grace){
      const generation=token, start=v.currentTime;
      if(typeof v.requestVideoFrameCallback==='function'){
        frame=v.requestVideoFrameCallback(()=>{if(generation===token&&active===v)finish();});
      }
      grace=win.setTimeout(()=>{if(generation===token&&active===v)finish();},350);
      if(typeof v.requestVideoFrameCallback!=='function'&&e.type==='timeupdate'&&start>0&&v.readyState>=2)finish();
    }
  }
  function hide(){if(doc.hidden){settled=route;clear();}}
  function leave(){route='';finish();}
  const events=['emptied','loadstart','playing','timeupdate','error','abort','ended'];
  for(const name of events)doc.addEventListener(name,onMedia,true);
  doc.addEventListener('visibilitychange',hide);
  win.addEventListener('hashchange',onRoute);
  win.addEventListener('pagehide',leave);
  onRoute();
  return ()=>{
    leave();
    for(const name of events)doc.removeEventListener(name,onMedia,true);
    doc.removeEventListener('visibilitychange',hide);win.removeEventListener('hashchange',onRoute);win.removeEventListener('pagehide',leave);
  };
}
