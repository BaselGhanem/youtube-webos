import assert from 'node:assert/strict';
import {installPlaybackTransition} from '../src/playback-transition-core.js';
const handlers={}, timers=new Map();let id=0, now=0, visible=0;
const wait=ms=>{const target=now+ms;while(true){const t=[...timers.entries()].sort((a,b)=>a[1].due-b[1].due)[0];if(!t||t[1].due>target)break;timers.delete(t[0]);now=t[1].due;t[1].fn();}now=target;};
class Video{closest(){return this;}requestVideoFrameCallback(cb){this.cb=cb;return 1;}cancelVideoFrameCallback(){}}
const win={location:{hash:'#/'},document:{body:{appendChild(){visible++;}},createElement:()=>({setAttribute(){},style:{},remove(){visible--;}}),addEventListener(n,f){handlers[n]=f;},removeEventListener(){}},HTMLVideoElement:Video,clearTimeout:n=>timers.delete(n),setTimeout:(fn,ms)=>(timers.set(++id,{fn,due:now+ms}),id),addEventListener(n,f){handlers[n]=f;},removeEventListener(){}};
installPlaybackTransition(win);
const route=hash=>{win.location.hash=hash;handlers.hashchange();};
const emit=(type,target)=>handlers[type]({type,target});
const v=new Video();route('#/watch?v=abcdefghijk');wait(124);assert.equal(visible,0);wait(1);assert.equal(visible,1);
emit('playing',v);assert.equal(visible,1);v.cb();assert.equal(visible,0);
route('#/watch?v=abcdefghijl');wait(125);assert.equal(visible,1);route('#/');assert.equal(visible,0);
route('#/watch?v=abcdefghilm');wait(125);emit('error',v);assert.equal(visible,0);
route('#/shorts?v=abcdefghilm');wait(200);assert.equal(visible,0);
route('#/watch?v=abcdefghiln');wait(6000);assert.equal(visible,0);
console.log('PASS pre-mount matte, first presented frame, Back, errors, Shorts and timeout');
