/* Foreground-only prayer reminders. No background-alarm claims. */
const AzanCore=(()=>{
 const C=PrayerCore;
 function candidates(t,l,p){
   if(!C.validLoc(l))return [];
   const day=C.civil(t,l.zone);
   return [-1,0,1].flatMap(n=>{const d=C.add(day,n),v=C.times(d,l,p);return v?C.prayers.map(k=>({k,at:+v[k],id:C.dateKey(d)+':'+k})):[]}).filter(x=>Number.isFinite(x.at)).sort((a,b)=>a.at-b.at);
 }
 function due(now,rows,seen,enabled,armedAt,grace=60000){
   if(!Number.isFinite(armedAt)||now<armedAt)return null;
   return rows.find(x=>enabled[x.k]===true&&x.at>=armedAt&&x.at<=now&&now-x.at<grace&&!seen.includes(x.id))||null;
 }
 return {candidates,due,file:k=>k==='fajr'?'azan-fajr.mp3':'azan-regular.mp3'};
})();
