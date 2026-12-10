/* The packaging channel is informational on stock webOS. Cinema profiles update separately. */
import { showNotification } from './ui.js';
const root='https://raw.githubusercontent.com/BaselGhanem/youtube-webos/basel-lg-standalone-test/';
const installed=__YTAF_VERSION__;
let pending=false, announced='';
const newer=(v)=>{
  if(typeof v!=='string'||!/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(v))return false;
  const a=v.split('.').map(Number),b=installed.split('.').map(Number);
  for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];
  return false;
};
function check(){
  if(pending)return;
  pending=true;
  let deadline;
  const lookup=fetch(root+'basel-updates.json?r='+Math.floor(Date.now()/300000),{credentials:'omit'}).then(r=>{
    if(!r.ok)throw Error('Manifest unavailable');
    return r.json();
  });
  Promise.race([lookup,new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('Timed out')),6500);})]).then(m=>{
    if(!m||m.app!=='com.baselghanem.youtube.test'||!newer(m.version)||m.version===announced)return;
    if(m.download!==root+'downloads/com.baselghanem.youtube.test_'+m.version+'_all.ipk')return;
    announced=m.version;
    showNotification('AreenTube '+m.version+' متاح. حزمة التطبيق تتثبت من خلال وضع المطور على LG.',5500,'green');
  }).catch(()=>{}).then(()=>{clearTimeout(deadline);pending=false;});
}
check();
setInterval(check,300000);
