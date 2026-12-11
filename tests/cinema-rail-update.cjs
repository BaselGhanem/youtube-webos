const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const art=fs.readFileSync('src/basel-cinema.js','utf8');
const scope={Math, String, deck:Array.from({length:9},(_,i)=>({hidden:false,focus(){assert(!this.hidden);scope.focus=i;}})),index:0,cinemaProfile:()=>({railVisible:6}),detail(){}};
vm.createContext(scope);
vm.runInContext(art.slice(art.indexOf('function positionDeck'),art.indexOf('function detail')),scope);
for(let i=0;i<9;i++){vm.runInContext('focusCard('+i+')',scope);assert.equal(scope.focus,i);assert.equal(scope.deck.filter(c=>!c.hidden).length,6);}
for(let i=8;i>=0;i--){vm.runInContext('focusCard('+i+')',scope);assert.equal(scope.focus,i);}
vm.runInContext(art.slice(art.indexOf('const cleanTitle'),art.indexOf('const make')),scope);
const titled={getAttribute:()=>null,textContent:' عنوان   فيديو '};
const shadow={querySelector:k=>k==='#title'?titled:null};
const empty={querySelector:()=>null,getAttribute:()=>null,shadowRoot:shadow};
assert.equal(scope.tileTitle({querySelector:()=>empty,getAttribute:()=>null}),'عنوان فيديو');
const profile=fs.readFileSync('src/basel-cinema-profile.js','utf8').replace(/export (const|function) /g,'$1 ');
const stored={};
let remote={schema:1,revision:3,accent:'#abcdef',shell:'#000000',highlight:'#ffffff',edition:'BASEL EDITION',railVisible:5,titleLines:2,showHint:false};
const ctx=vm.createContext({setTimeout,clearTimeout,localStorage:{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v},fetch:async()=>({ok:true,text:async()=>JSON.stringify(remote)})});
vm.runInContext(profile,ctx);
(async()=>{
 assert.equal(await vm.runInContext('refreshCinemaProfile(true)',ctx),'updated');
 let p=vm.runInContext('cinemaProfile()',ctx);assert.equal(p.railVisible,5);assert.equal(p.titleLines,2);assert.equal(p.showHint,false);
 assert.equal(await vm.runInContext('refreshCinemaProfile(true)',ctx),'current');
 remote={...remote,revision:4,accent:'url(https://example.org)'};
 assert.equal(await vm.runInContext('refreshCinemaProfile(true)',ctx),'offline');
 assert.equal(vm.runInContext('cinemaProfile().revision',ctx),3);
 console.log('PASS all Cinema cards both directions, title shadow fallback, validated live updates and rejection');
})().catch(err=>{console.error(err);process.exitCode=1});
