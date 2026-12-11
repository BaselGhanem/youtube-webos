const url='https://raw.githubusercontent.com/BaselGhanem/youtube-webos/basel-lg-standalone-test/basel-cinema-profile.json';
const key='areentube-cinema-profile-v1';
const defaults={schema:1,revision:1,accent:'#a9f0d6',shell:'#0c1218',highlight:'#ccb482',edition:'BASEL EDITION',railVisible:6,titleLines:3,showHint:true};
function valid(v){
  return v&&v.schema===1&&Number.isInteger(v.revision)&&v.revision>=1&&v.revision<=1000000&&
    typeof v.edition==='string'&&/^[A-Z0-9 ]{3,26}$/.test(v.edition)&&
    ['accent','shell','highlight'].every(k=>typeof v[k]==='string'&&/^#[0-9a-f]{6}$/i.test(v[k]));
}
const bounded=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
const normalize=v=>({schema:1,revision:v.revision,accent:v.accent,shell:v.shell,highlight:v.highlight,edition:v.edition,railVisible:bounded(v.railVisible,4,7,6),titleLines:bounded(v.titleLines,2,3,3),showHint:typeof v.showHint==='boolean'?v.showHint:true});
let profile=defaults, checked=0, pending=null;
try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(valid(stored))profile=normalize(stored);}catch{}
export const cinemaProfile=()=>profile;
export const profileRevision=()=>'R'+profile.revision;
export function refreshCinemaProfile(force){
  if(pending)return pending;
  if(!force&&Date.now()-checked<900000)return Promise.resolve('current');
  checked=Date.now();
  let timer;
  const request=fetch(url+'?r='+Math.floor(Date.now()/30000),{credentials:'omit',redirect:'error'}).then(r=>{
    if(!r.ok)throw Error('Unavailable');
    return r.text();
  }).then(text=>{
    if(text.length>1500)throw Error('Too large');
    const value=JSON.parse(text);
    if(!valid(value))throw Error('Invalid profile');
    return value;
  });
  pending=Promise.race([request,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timed out')),4500);})]).then(value=>{
    if(value.revision<=profile.revision)return 'current';
    profile=normalize(value);
    try{localStorage.setItem(key,JSON.stringify(profile));}catch{}
    return 'updated';
  },()=> 'offline').then(state=>{clearTimeout(timer);pending=null;return state;});
  return pending;
}
