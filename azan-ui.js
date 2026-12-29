const AzanAlarm=(()=>{
 const C=PrayerCore,A=AzanCore, E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const key='dua-azan-prefs',seenKey='dua-azan-seen';
 const defaults={enabled:false,volume:0.8,prayers:Object.fromEntries(C.prayers.map(k=>[k,true]))};
 let saved=read(key,{}),p={...defaults,...saved,prayers:{...defaults.prayers,...saved.prayers}};
 p.volume=Number.isFinite(+p.volume)?Math.min(1,Math.max(0,+p.volume)):0.8;
 let armedAt=Infinity,player=null,active='',pending='',message='',token=0,cacheKey='',rows=[],lastTick=0;
 function save(){write(key,p)}
 function loc(){return read('dua-worship-location',null)}
 function getRows(now){
   const l=loc();if(!C.validLoc(l))return [];
   const pref={method:'NorthAmerica',madhab:'Hanafi',high:'auto',...read('dua-worship-prefs',{})};
   const key=JSON.stringify([l,pref,C.dateKey(C.civil(new Date(now),l.zone))]);
   if(key!==cacheKey){rows=A.candidates(new Date(now),l,pref);cacheKey=key}
   return rows;
 }
 function ensure(){
   if(player)return player;
   player=document.createElement('audio');player.preload='auto';player.setAttribute('playsinline','');player.hidden=true;player.id='azan-player';document.body.appendChild(player);
   player.addEventListener('ended',()=>{active='';message='আজান শেষ হয়েছে।';sync()});
   player.addEventListener('error',()=>{if(active){pending=active;active='';message='আজান বাজানো যায়নি। আবার শুনুন।';sync()}});
   return player;
 }
 function stop(){token++;if(player){player.pause();try{player.currentTime=0}catch{}}active='';pending='';sync()}
 async function play(k,scheduled=false){
   stop();const n=++token;active=k;message=scheduled?C.names[k]+' নামাজের সময় হয়েছে।':'আজান বাজছে।';
   // Do not mix recitation and call to prayer. Preserve the existing players.
   document.querySelectorAll('audio').forEach(a=>{if(a!==player&&!a.paused)a.pause()});
   const a=ensure();a.volume=p.volume;a.src=A.file(k);sync();
   try{await a.play();if(n!==token)return;message=scheduled?C.names[k]+' নামাজের আজান বাজছে।':'আজান বাজছে।';sync()}
   catch{if(n!==token)return;active='';pending=k;message='ব্রাউজার স্বয়ংক্রিয় শব্দ আটকে দিতে পারে। শুনতে নিচের বাটন চাপুন।';sync()}
 }
 function sync(){
   let l=loc(),now=Date.now(),next=getRows(now).find(x=>x.at>now&&p.prayers[x.k]);
   let state=!p.enabled?'স্বয়ংক্রিয় আজান বন্ধ':!C.validLoc(l)?'প্রথমে অবস্থান নির্বাচন করুন':!Number.isFinite(armedAt)?'এই সেশনে আজান সক্রিয় করুন':'অ্যাপ খোলা থাকলে আজান সক্রিয়';
   for(const e of document.querySelectorAll('[data-azan-state]'))e.textContent=state;
   for(const e of document.querySelectorAll('[data-azan-next]'))e.textContent=next&&l?C.names[next.k]+' · '+C.fmt(new Date(next.at),l.zone):'—';
   for(const e of document.querySelectorAll('[data-azan-message]'))e.textContent=message;
   const b=document.getElementById('azan-banner');if(b){b.hidden=!(active||pending);b.querySelector('strong').textContent=active?'আজান বাজছে':'আজান শুনুন';b.querySelector('[data-azan-banner-msg]').textContent=message;b.querySelector('[data-azan="retry"]').hidden=!pending}
 }
 function tick(){
   let now=Date.now();
   if(lastTick&&now-lastTick>15000&&Number.isFinite(armedAt))armedAt=now; // never replay a missed alarm after sleep
   lastTick=now;
   if(p.enabled&&Number.isFinite(armedAt)&&!document.hidden&&document.visibilityState!=='hidden'){
     const seen=read(seenKey,[]);const d=A.due(now,getRows(now),Array.isArray(seen)?seen:[],p.prayers,armedAt);
     if(d){write(seenKey,[...(Array.isArray(seen)?seen:[]),d.id].slice(-35));void play(d.k,true)}
   }
   sync();
 }
 function home(){return '<section class="azan-home"><div><strong>আজান</strong><small data-azan-state></small></div><button data-go="azan">আজান ও সেটিংস</button></section>'}
 function page(){
   const l=loc(),checked=x=>x?'checked':'';
   return '<button class="back" data-go="home">← হোম</button><h2>আজান ও নামাজের স্মরণ</h2><section class="worship-card azan-card"><h3>স্বয়ংক্রিয় আজান</h3><p>অবস্থান: '+E(C.validLoc(l)?l.label||l.zone:'নির্বাচন করা হয়নি')+'</p><div class="worship-buttons"><button data-go="location">অবস্থান পরিবর্তন</button><button data-go="prayer">নামাজের সময়</button></div><label class="azan-row">সময় অনুযায়ী আজান চালু <input type="checkbox" data-azan-enable '+checked(p.enabled)+'></label>'+C.prayers.map(k=>'<label class="azan-row">'+C.names[k]+' <input type="checkbox" data-azan-prayer="'+k+'" '+checked(p.prayers[k])+'></label>').join('')+'<p><strong data-azan-state></strong></p><p>পরবর্তী নির্বাচিত ওয়াক্ত: <strong data-azan-next></strong></p><div class="worship-buttons"><button class="primary" data-azan="arm">এই সেশনে সক্রিয় করুন ও পরীক্ষা শুনুন</button></div><p class="meta">স্বয়ংক্রিয় আজান চালু করে এই বাটন চাপুন। অ্যাপ নতুন করে খুললে আবার সক্রিয় করুন। ফোন লক, অ্যাপ বন্ধ, বা অন্য অ্যাপে গেলে সময়মতো আজান নিশ্চিত নয়। স্থানীয় মসজিদের সময়সূচি যাচাই করুন।</p></section><section class="worship-card azan-card"><h3>আজান শুনুন (অফলাইনেও)</h3><div class="worship-buttons"><button data-azan="regular">▶ সাধারণ আজান</button><button data-azan="fajr">▶ ফজরের আজান</button><button data-azan="stop">■ বন্ধ করুন</button></div><label class="azan-row">শব্দের মাত্রা <input type="range" min="0.1" max="1" step="0.1" data-azan-volume value="'+p.volume+'"></label><p class="meta">কিছু ফোনে মিডিয়া ভলিউম ফোনের ভলিউম বাটন দিয়েই নিয়ন্ত্রণ করতে হয়।</p><p data-azan-message role="status"></p><p class="meta">মদিনার মসজিদে নববির আজান (রেকর্ডিং: ejaz215); ফজর: Islamic Center Malmö। উভয় অডিও CC BY 3.0। প্রথমবার অফলাইন প্রস্তুত হলে অডিওও সংরক্ষিত হয়। <a href="credits.html#azan">উৎস ও লাইসেন্স</a></p></section>';
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-azan]');if(!b)return;
   const x=b.dataset.azan;
   if(x==='arm'){if(!p.enabled){p.enabled=true;save();const f=document.querySelector('[data-azan-enable]');if(f)f.checked=true}armedAt=Date.now();void play('dhuhr')}
   else if(x==='regular')void play('dhuhr');
   else if(x==='fajr')void play('fajr');
   else if(x==='stop'){stop();message='আজান বন্ধ করা হয়েছে।';sync()}
   else if(x==='retry'&&pending)void play(pending);
 });
 document.addEventListener('change',e=>{const t=e.target;if(t.hasAttribute('data-azan-enable')){p.enabled=t.checked;armedAt=Infinity;if(!p.enabled)stop();save();sync()}else if(t.hasAttribute('data-azan-prayer')){p.prayers[t.dataset.azanPrayer]=t.checked;save();sync()}});
 document.addEventListener('input',e=>{if(e.target.hasAttribute('data-azan-volume')){p.volume=+e.target.value;if(player)player.volume=p.volume;save()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Number.isFinite(armedAt))armedAt=Date.now();tick()});
 // When a recitation starts, stop azan, rather than mixing audio.
 document.addEventListener('play',e=>{if(e.target.tagName==='AUDIO'&&e.target!==player&&active)stop()},true);
 setInterval(tick,1000);
 return {home,page,entered:sync};
})();
