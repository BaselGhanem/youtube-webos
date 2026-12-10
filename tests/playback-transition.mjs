import assert from 'node:assert/strict';
import { installPlaybackTransition } from '../src/playback-transition-core.js';

class Video {
  readyState = 0;
  error = null;
  visible = true;
  attached = true;
  preview = false;
  shorts = false;
  getBoundingClientRect() {
    const w = this.visible ? 1280 : 250;
    return {width:w,height:720,bottom:720,right:w,left:0,top:0};
  }
  closest(selector) {
    if (!this.attached) return null;
    if (selector === '.html5-video-player') return {isInline:()=>this.preview,getVideoStats:()=>({el:this.shorts?'shortspage':'leanback'})};
    return {getAttribute:()=>null};
  }
}
const sent = new Map();
const obs = new Set();
const listeners = new Map();
const badges = [];
let taskId = 0;
const doc = {
  hidden:false,
  addEventListener:(name, fn)=>listeners.set(name,fn),
  removeEventListener:(name)=>listeners.delete(name),
  createElement:()=>({style:{},setAttribute(){},remove(){badges.splice(badges.indexOf(this),1)}}),
  body:{appendChild:(badge)=>badges.push(badge)}
};
const win = {
  document:doc, HTMLVideoElement:Video, innerWidth:1280, innerHeight:720,
  getComputedStyle:()=>({visibility:'visible'}),
  setTimeout:(fn, ms)=>{ const id = ++taskId; sent.set(id,{fn,ms});return id; },
  clearTimeout:(id)=>sent.delete(id),
  addEventListener(){},removeEventListener(){},
  MutationObserver:class{
    constructor(fn){this.fn=fn;}
    observe(){obs.add(this.fn);}
    disconnect(){obs.delete(this.fn);}
  }
};
const stop = installPlaybackTransition(win);
const media = (type,target) => listeners.get(type)({type,target});
function tick(ms){for(const [id,t] of [...sent])if(t.ms===ms&&sent.delete(id))t.fn();}
const video = new Video();
media('loadstart', video); media('playing',video); tick(350);
assert.equal(badges.length,0,'fast switch does not flash');
media('emptied', video); media('loadstart',video); tick(350);
assert.equal(badges.length,1,'one status for a slow load');
assert.equal(badges[0].style.pointerEvents,'none');
media('playing',video); assert.equal(badges.length,0);
media('loadstart',video); tick(350); media('error',video); assert.equal(badges.length,0);
media('loadstart',video); tick(350); tick(7000); assert.equal(badges.length,0);
const preview = new Video(); preview.preview=true;
media('loadstart',preview); tick(350); assert.equal(badges.length,0);
preview.preview=false; preview.shorts=true;
media('loadstart',preview); tick(350); assert.equal(badges.length,0);
video.readyState=2; media('loadstart',video); tick(350); assert.equal(badges.length,0);
video.readyState=0; media('loadstart',video);tick(350);
video.attached=false; for(const fn of [...obs])fn(); assert.equal(badges.length,0);
video.attached=true; media('loadstart',video);tick(350);
listeners.get('visibilitychange')(); assert.equal(badges.length,0);
stop(); assert.equal(listeners.size,0);
console.log('PASS: fast/slow switching, duplicate events, preview/Shorts excluded, ready frame, error, deadline, page leave and cleanup');
