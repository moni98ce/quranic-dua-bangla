const LearningCore=(()=>{
 const C=PrayerCore;
 const masses={hanafi:{gold:87.48,silver:612.36},alternate:{gold:85,silver:595}};
 function money(values,metal,standard,rate,hawl){
  if(!masses[standard]||!['gold','silver'].includes(metal)||!Number.isFinite(rate)||rate<=0||!Array.isArray(values)||values.length!==7||values.some(x=>!Number.isFinite(x)||x<0))return null;
  const assets=values.slice(0,6).reduce((a,b)=>a+b,0), net=Math.max(0,assets-values[6]),nisab=masses[standard][metal]*rate;
  if(![assets,net,nisab].every(Number.isFinite))return null;
  return {assets,net,nisab,eligible:net>=nisab,amount:hawl&&net>=nisab?net*.025:0,hawl};
 }
 function ramadanStart(year,offset=0){
  if(!Number.isInteger(year)||year<1400||year>1600)return null;
  const estimate=new Date(Date.UTC(622,6,19)+Math.round((year-1)*354.367+236)*86400000);
  const start={y:estimate.getUTCFullYear(),m:estimate.getUTCMonth()+1,d:estimate.getUTCDate()};
  for(let i=-30;i<=30;i++){let d=C.add(start,i),h=C.hijri(d,offset);if(h.y===year&&h.m===9&&h.d===1)return d;}return null;
 }
 function ramadanRows(start,length,loc,prefs){
  if(!start||![29,30].includes(length))return [];
  return Array.from({length},(_,i)=>{const date=C.add(start,i),t=C.validLoc(loc)?C.times(date,loc,prefs):null;return {day:i+1,date,fajr:t?.fajr||null,maghrib:t?.maghrib||null}});
 }
 return {money,masses,ramadanStart,ramadanRows};
})();
