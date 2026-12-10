// Handles the empty interval between sources, never seeks, reloads, or
// intercepts a control. The real player still owns playback and errors.
export function installPlaybackTransition(win) {
  const doc = win.document;
  const events = ['emptied', 'loadstart', 'playing', 'error', 'abort', 'ended'];
  let active = null;
  let delayed = 0;
  let deadline = 0;
  let badge = null;
  let observer = null;

  function clear() {
    active = null;
    win.clearTimeout(delayed);
    win.clearTimeout(deadline);
    if (badge) badge.remove();
    if (observer) observer.disconnect();
    badge = null;
    observer = null;
  }

  function isWatchVideo(video) {
    if (!(video instanceof win.HTMLVideoElement) || !doc.body || doc.hidden) return false;
    const root = video.closest('ytlr-watch-default,ytlr-watch-default-renderer');
    const player = video.closest('.html5-video-player');
    if (!root || !player || root.getAttribute('aria-hidden') === 'true') return false;
    if (typeof player.isInline !== 'function') return false;
    try {
      if (player.isInline() || player.getVideoStats?.()?.el === 'shortspage') return false;
    } catch (_) { return false; }
    const frame = video.getBoundingClientRect();
    return frame.width >= win.innerWidth * .65 && frame.height >= win.innerHeight * .52 &&
      frame.bottom >= win.innerHeight * .52 && frame.right >= win.innerWidth * .65 &&
      frame.top < win.innerHeight * .35 && frame.left < win.innerWidth * .35 &&
      win.getComputedStyle(video).visibility === 'visible';
  }

  function reveal(source) {
    if (active !== source) return;
    if (!isWatchVideo(source) || source.error || source.readyState >= 2) {
      clear();
      return;
    }
    badge = doc.createElement('div');
    badge.setAttribute('role', 'status');
    badge.dir = 'rtl';
    badge.textContent = 'لحظة، عم نجهز الفيديو…';
    Object.assign(badge.style, {
      position: 'fixed', left: '50%', bottom: '16%', transform: 'translateX(-50%)',
      zIndex: '2147481500', pointerEvents: 'none', padding: '12px 22px',
      color: '#f1f7f8', backgroundColor: '#172530', border: '1px solid #547478',
      borderRadius: '12px', font: '600 22px/1.4 Arial, sans-serif'
    });
    doc.body.appendChild(badge);
    // Observe only while displayed, so leaving/replacing the watch view clears
    // the badge even without a final event from the old media.
    if (win.MutationObserver) {
      observer = new win.MutationObserver(() => {
        if (!isWatchVideo(source)) clear();
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    }
    deadline = win.setTimeout(clear, 7000);
  }

  function onMedia(event) {
    const video = event.target;
    if (event.type !== 'emptied' && event.type !== 'loadstart') {
      if (video === active) clear();
      return;
    }
    if (!isWatchVideo(video)) return;
    if (video === active) return; // browsers may emit both signals for one source
    clear();
    active = video;
    delayed = win.setTimeout(() => reveal(video), 350);
  }

  for (const name of events) doc.addEventListener(name, onMedia, true);
  doc.addEventListener('visibilitychange', clear);
  win.addEventListener('pagehide', clear);
  return () => {
    clear();
    for (const name of events) doc.removeEventListener(name, onMedia, true);
    doc.removeEventListener('visibilitychange', clear);
    win.removeEventListener('pagehide', clear);
  };
}
