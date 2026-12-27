/* Offline calculations: Adhan JS 4.4.6 (MIT), plus local-date and Hijri helpers. */
const PrayerCore=(()=>{
 const methods={NorthAmerica:'ISNA / উত্তর আমেরিকা',Karachi:'Karachi / বাংলাদেশে প্রচলিত একটি পদ্ধতি',MuslimWorldLeague:'Muslim World League',Egyptian:'Egyptian Survey',UmmAlQura:'Umm al-Qura (মক্কা)',MoonsightingCommittee:'Moonsighting Committee',Dubai:'Dubai',Turkey:'Turkey',Singapore:'Singapore'};
 const cities=[
 ['Toronto, Canada',43.6532,-79.3832,'America/Toronto','NorthAmerica'],['Scarborough, Canada',43.773,-79.257,'America/Toronto','NorthAmerica'],['Ottawa, Canada',45.4215,-75.6972,'America/Toronto','NorthAmerica'],['Montréal, Canada',45.5019,-73.5674,'America/Toronto','NorthAmerica'],['Calgary, Canada',51.0447,-114.0719,'America/Edmonton','NorthAmerica'],['Vancouver, Canada',49.2827,-123.1207,'America/Vancouver','NorthAmerica'],['Edmonton, Canada',53.5461,-113.4938,'America/Edmonton','NorthAmerica'],['Winnipeg, Canada',49.8951,-97.1384,'America/Winnipeg','NorthAmerica'],['Halifax, Canada',44.6488,-63.5752,'America/Halifax','NorthAmerica'],['Dhaka, Bangladesh',23.8103,90.4125,'Asia/Dhaka','Karachi'],['Chattogram, Bangladesh',22.3569,91.7832,'Asia/Dhaka','Karachi'],['Sylhet, Bangladesh',24.8949,91.8687,'Asia/Dhaka','Karachi'],['Munshiganj, Bangladesh',23.5422,90.5305,'Asia/Dhaka','Karachi'],['Rajshahi, Bangladesh',24.3745,88.6042,'Asia/Dhaka','Karachi'],['Khulna, Bangladesh',22.8456,89.5403,'Asia/Dhaka','Karachi'],['Barishal, Bangladesh',22.701,90.3535,'Asia/Dhaka','Karachi'],['Rangpur, Bangladesh',25.7439,89.2752,'Asia/Dhaka','Karachi'],['New York, USA',40.7128,-74.006,'America/New_York','NorthAmerica'],['Chicago, USA',41.8781,-87.6298,'America/Chicago','NorthAmerica'],['Los Angeles, USA',34.0522,-118.2437,'America/Los_Angeles','NorthAmerica'],['London, UK',51.5072,-0.1276,'Europe/London','MuslimWorldLeague'],['Paris, France',48.8566,2.3522,'Europe/Paris','MuslimWorldLeague'],['Makkah, Saudi Arabia',21.4225,39.8262,'Asia/Riyadh','UmmAlQura'],['Madinah, Saudi Arabia',24.4672,39.6024,'Asia/Riyadh','UmmAlQura'],['Dubai, UAE',25.2048,55.2708,'Asia/Dubai','Dubai'],['Doha, Qatar',25.2854,51.531,'Asia/Qatar','MuslimWorldLeague'],['Istanbul, Türkiye',41.0082,28.9784,'Europe/Istanbul','Turkey'],['Karachi, Pakistan',24.8607,67.0011,'Asia/Karachi','Karachi'],['Kolkata, India',22.5726,88.3639,'Asia/Kolkata','Karachi'],['Delhi, India',28.6139,77.209,'Asia/Kolkata','Karachi'],['Singapore',1.3521,103.8198,'Asia/Singapore','Singapore'],['Kuala Lumpur, Malaysia',3.139,101.6869,'Asia/Kuala_Lumpur','MuslimWorldLeague'],['Sydney, Australia',-33.8688,151.2093,'Australia/Sydney','MuslimWorldLeague'],['Auckland, New Zealand',-36.8509,174.7645,'Pacific/Auckland','MuslimWorldLeague']];
 const names={fajr:'ফজর',sunrise:'সূর্যোদয়',dhuhr:'যোহর',asr:'আসর',maghrib:'মাগরিব',isha:'ইশা'};
 const prayers=['fajr','dhuhr','asr','maghrib','isha'], rows=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
 const dnum=x=>String(x).padStart(2,'0'), dateKey=d=>d.y+'-'+dnum(d.m)+'-'+dnum(d.d);
 const validZone=z=>{try{new Intl.DateTimeFormat('en',{timeZone:z}).format();return true}catch{return false}};
 const deviceZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 const validLoc=l=>!!l&&Number.isFinite(l.lat)&&Math.abs(l.lat)<90&&Number.isFinite(l.lon)&&Math.abs(l.lon)<=180&&typeof l.zone==='string'&&validZone(l.zone);
 const city=i=>{const [label,lat,lon,zone,method]=cities[i];return {label,lat,lon,zone,method}};
 const civil=(t,z)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:z,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(t).map(x=>[x.type,x.value]));return {y:+p.year,m:+p.month,d:+p.day}};
 const dateUTC=d=>new Date(Date.UTC(d.y,d.m-1,d.d,12));
 const add=(d,n)=>{const t=dateUTC(d);t.setUTCDate(t.getUTCDate()+n);return {y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate()}};
 const fmt=(t,z)=>Number.isFinite(+t)?new Intl.DateTimeFormat('bn-BD',{timeZone:z,hour:'numeric',minute:'2-digit',hour12:true}).format(t):'—';
 const hijriFmt=new Intl.DateTimeFormat('en-US-u-ca-islamic-civil-nu-latn',{timeZone:'UTC',day:'numeric',month:'numeric',year:'numeric'});
 const hMonths=['মুহাররম','সফর','রবিউল আউয়াল','রবিউস সানি','জুমাদাল উলা','জুমাদাস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলকদ','জিলহজ'];
 function hijri(d,offset=0){const p=Object.fromEntries(hijriFmt.formatToParts(dateUTC(add(d,offset))).map(x=>[x.type,x.value]));return {y:+p.year,m:+p.month,d:+p.day}}
 function month(d,offset=0){const h=hijri(d,offset),start=add(d,1-h.d);let days=[];for(let i=0;i<30;i++){const g=add(start,i),v=hijri(g,offset);if(v.m!==h.m||v.y!==h.y)break;days.push({g,h:v})}return {start,h,days}}
 function times(d,l,p){
  if(!validLoc(l))return null;
  const c=new adhan.Coordinates(l.lat,l.lon), par=(adhan.CalculationMethod[p.method]||adhan.CalculationMethod.NorthAmerica)();par.madhab=p.madhab==='Shafi'?adhan.Madhab.Shafi:adhan.Madhab.Hanafi;
  par.highLatitudeRule=({middle:adhan.HighLatitudeRule.MiddleOfTheNight,seventh:adhan.HighLatitudeRule.SeventhOfTheNight,angle:adhan.HighLatitudeRule.TwilightAngle})[p.high]||adhan.HighLatitudeRule.recommended(c);
  par.polarCircleResolution=adhan.PolarCircleResolution.Unresolved;
  // Adhan 4.4.x date constructor uses local date components. Verify solar noon falls on selected location date (including date-line zones).
  for(const n of [0,-1,1]){const x=add(d,n),t=new adhan.PrayerTimes(c,new Date(x.y,x.m-1,x.d,12),par);if(rows.every(k=>Number.isFinite(+t[k]))&&dateKey(civil(t.dhuhr,l.zone))===dateKey(d))return t}return null;
 }
 function schedule(now,l,p){if(!validLoc(l))return null;const d=civil(now,l.zone),today=times(d,l,p),tomorrow=times(add(d,1),l,p);let next=null;for(const t of [today,tomorrow])if(t)for(const k of prayers)if(+t[k]>+now&&(!next||+t[k]<+next.at))next={k,at:t[k]};return {d,today,tomorrow,next}}
 const bearing=l=>validLoc(l)?adhan.Qibla(new adhan.Coordinates(l.lat,l.lon)):null;
 return {methods,cities,city,names,prayers,rows,validZone,deviceZone,validLoc,civil,add,dateUTC,dateKey,fmt,hijri,hMonths,month,times,schedule,bearing};
})();
