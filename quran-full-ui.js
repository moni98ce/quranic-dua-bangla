/* Full Quran reader. Only the text is bundled. Recitations are retrieved by a user action. */
const Quran=(()=>{
const reciters=[
{id:'alafasy',name:'মিশারি রাশিদ আল-আফাসি',surah:'ar.alafasy',ayah:'ar.alafasy',kb:128},
{id:'abdulbasit',name:'আবদুল বাসিত আবদুস সামাদ (মুরাত্তাল)',surah:'ar.abdulbasitmurattal',ayah:'ar.abdulbasitmurattal',kb:192},
{id:'huthaify',name:'আলী আবদুর রহমান আল-হুযাইফি',surah:'ar.aliabdurrahmanalhuthaify',ayah:'ar.hudhaify',kb:128},
{id:'ayyub',name:'মুহাম্মদ আইয়ুব',surah:'ar.muhammadayyub',ayah:'ar.muhammadayyoub',kb:128}
];
const all=FULL_QURAN.surahs, PAGE=25, BASE='https://cdn.islamic.network/quran/', scope=new URL('./',location.href).pathname, cacheName='quran-surah-personal-audio-v1:'+scope;
const starts=[];let n=0;all.forEach(s=>{starts.push(n);n+=s.verses.length});
let screen='index',chapter=1,pageStart=1,query='',searchMode='surah',showSaved=false,audio=null,blobURL=null,generation=0,reciter='alafasy',busy=false,initialized=false;
const source='https://quranenc.com/en/browse/bengali_rwwad',terms='https://quranenc.com/en/home/about/conditions';
const getRec=()=>reciters.find(r=>r.id===reciter)||reciters[0];
const surahURL=(s,r)=>BASE+'audio-surah/128/'+r.surah+'/'+s+'.mp3';
const ayahURL=(s,a,r)=>BASE+'audio/'+r.kb+'/'+r.ayah+'/'+(starts[s-1]+a)+'.mp3';
const localKey=(s,r)=>new URL('./__quran_audio__/'+r.id+'/'+s+'.mp3',location.href).href;
const getCache=()=>caches.open(cacheName);
const syncCache=()=>caches.open('quran-ayah-personal-audio-v1:'+scope);
let playingAyah=0, queuedAyah=0, follow=true, syncEnd=0, downloadToken=0, syncBusy=false, isSync=false, resolvingClip=false;
const el=id=>document.getElementById(id);
let showPronunciation=true;
function pronunciationText(t){return '<div class="qr-pronunciation"><span class="qr-reading-label">বাংলা উচ্চারণ</span><p>'+esc(t)+'</p></div>'}
function pronunciationSettings(){return '<div class="qr-controls qr-pron-controls"><label for="qr-pron-toggle"><input id="qr-pron-toggle" type="checkbox" '+(showPronunciation?'checked':'')+'> বাংলা উচ্চারণ দেখান</label><p class="qr-note">বাংলা উচ্চারণ সহায়ক প্রতিবর্ণান; সম্পূর্ণ কারি-যাচাই হয়নি। মাখরাজ, তাজবিদ ও শুদ্ধ তিলাওয়াত শিখতে যোগ্য কারির কাছে শিখুন। '+link('credits.html','উৎস ও সীমাবদ্ধতা')+'</p></div>'}

function setup(){if(initialized)return;initialized=true;showPronunciation=load('dua-quran-show-pronunciation',true)!==false;reciter=load('dua-quran-reciter','alafasy');if(!reciters.some(r=>r.id===reciter))reciter='alafasy'}
function home(){return '<section class="qr-home"><button class="qr-main-card" data-go="quran"><span class="qr-main-ar" lang="ar" dir="rtl">الْقُرْآنُ الْكَرِيْمُ</span><strong>পূর্ণ কুরআন শরিফ</strong><small>১১৪ সূরা · ৬,২৩৬ আয়াত · বাংলা উচ্চারণ, অর্থ ও তিলাওয়াত</small><span class="qr-arrow" aria-hidden="true">›</span></button></section>'}
function clearHighlight(){document.querySelectorAll('.qr-verse[aria-current="true"]').forEach(e=>{e.classList.remove('qr-playing');e.removeAttribute('aria-current')})}
function playerStatus(){const d=el('qr-follow-dock');if(!d)return;d.hidden=!isSync;const a=el('qr-current-ayah');if(a)a.textContent=bn(chapter)+':'+bn(queuedAyah||playingAyah||1);const b=el('qr-dock-toggle');if(b){b.textContent=resolvingClip?'লোড…':audio&&!audio.paused?'বিরতি':'চালু';b.disabled=resolvingClip;}}
function reset(){generation++;isSync=false;resolvingClip=false;playingAyah=0;queuedAyah=0;syncEnd=0;clearHighlight();if(audio){const old=audio;audio=null;try{old.pause();old.removeAttribute('src');old.load();old.remove()}catch{}}if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null}playerStatus()}
function cancelDownload(){downloadToken++;syncBusy=false}

function ar(t){return '<div dir="rtl" lang="ar" class="qr-ar">'+esc(t)+'</div>'}
function saved(){return load('dua-quran-bookmarks',[])}
function last(){return load('dua-quran-last',null)}
function link(u,label){return '<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'}
function index(){let l=last();return '<div class="qr-heading"><h1>পূর্ণ কুরআন শরিফ</h1><p>ইন্দো-পাক লিপি · বাংলা উচ্চারণ ও অর্থ · হাফস</p></div>'+(l&&all[l.s-1]&&all[l.s-1].verses[l.a-1]?'<button class="qr-resume" data-qr="resume">যেখান থেকে পড়ছিলেন <strong>'+esc(all[l.s-1].name)+' '+bn(l.s)+':'+bn(l.a)+'</strong></button>':'')+'<div class="qr-options"><button data-qr="index" '+(!showSaved?'class="qr-active"':'')+'>সব সূরা</button><button data-qr="saved" '+(showSaved?'class="qr-active"':'')+'>বুকমার্ক ('+bn(saved().length)+') </button></div><div class="qr-controls"><label for="qr-search">অনুসন্ধান</label><input id="qr-search" type="search" autocomplete="off" value="'+esc(query)+'" placeholder="সূরার নাম, নম্বর বা ২:২৫৫"><div class="qr-options"><button data-qr="search-surah" '+(searchMode==='surah'?'class="qr-active"':'')+'>সূরা / আয়াত নম্বর</button><button data-qr="search-text" '+(searchMode==='text'?'class="qr-active"':'')+'>আরবি বা বাংলা শব্দ</button></div></div><div id="qr-results">'+results()+'</div><p class="qr-source">বাংলা অর্থ: Rowwad Translation Center · QuranEnc v1.1.4 · '+link(source,'মূল উৎস')+' · '+link(terms,'ব্যবহারের শর্ত')+'</p>'}
function resultRow(s,a=0,preview=''){return '<button class="qr-result" data-qr="open" data-s="'+s.id+'" data-a="'+(a||1)+'"><span class="qr-n">'+bn(s.id)+(a?':'+bn(a):'')+'</span><span class="qr-result-info"><strong>'+esc(s.name)+'</strong><small>'+ (a?esc(preview):bn(s.verses.length)+' আয়াত')+'</small></span>'+(a?'':'<span lang="ar" dir="rtl" class="qr-title-ar">'+esc(s.ar)+'</span>')+'<span aria-hidden="true">›</span></button>'}
function results(){const q=norm(query);if(showSaved){return saved().map(x=>{const [s,a]=x.split(':').map(Number);return all[s-1]?.verses[a-1]?resultRow(all[s-1],a,all[s-1].verses[a-1][1]):''}).join('')||'<p class="qr-empty">বুকমার্ক নেই। আয়াতের বুকমার্ক বোতামে চাপ দিন।</p>'}
let m=en(query).trim().match(/^(\d+)\s*:\s*(\d+)$/);if(m){let s=all[+m[1]-1],a=+m[2];return s?.verses[a-1]?resultRow(s,a,s.verses[a-1][1]):'<p class="qr-empty">এই সূরা ও আয়াত পাওয়া যায়নি।</p>'}
if(searchMode==='text'&&q){let out=[],total=0;all.forEach(s=>s.verses.forEach((v,i)=>{if(norm(v[0]+' '+v[1]).includes(q)){total++;if(out.length<150)out.push(resultRow(s,i+1,v[1]))}}));return '<p class="qr-source">'+bn(total)+' ফলাফল'+(total>150?' · প্রথম ১৫০টি দেখানো হচ্ছে':'')+'</p>'+ (out.join('')||'<p class="qr-empty">কোনো ফলাফল নেই।</p>')}
return all.filter(s=>!q||norm(s.name+' '+s.ar+' '+s.id).includes(q)).map(s=>resultRow(s)).join('')||'<p class="qr-empty">কোনো সূরা পাওয়া যায়নি।</p>'}
function audioControls(){const r=getRec();return '<section class="qr-audio"><h2>সূরার তিলাওয়াত</h2><label for="qr-reciter">কারি নির্বাচন করুন</label><select id="qr-reciter">'+reciters.map(v=>'<option value="'+v.id+'" '+(v.id===reciter?'selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select><div class="qr-options"><button data-qr="play-surah" class="qr-active">▶ পুরো সূরা শুনুন · আয়াত ধরে</button><button data-qr="stop">বন্ধ করুন</button></div><p class="qr-note">প্রতিটি আয়াতের আলাদা রেকর্ডিং অনুসারে হাইলাইট ও স্ক্রল। আয়াতের রেকর্ডিংয়ে শুরুতে বিসমিল্লাহ থাকলে সেটিও ওই ক্লিপের অংশ।</p><label class="qr-follow-option"><input id="qr-follow" type="checkbox" '+(follow?'checked':'')+'> স্বয়ংক্রিয় স্ক্রল</label><div id="qr-player"></div><div id="qr-follow-dock" class="qr-follow-dock" hidden><div><small>বর্তমান আয়াত</small><strong id="qr-current-ayah">—</strong></div><button data-qr="sync-toggle" id="qr-dock-toggle">বিরতি</button><button data-qr="sync-follow" id="qr-dock-follow">স্ক্রল '+(follow?'চালু':'বন্ধ')+'</button><button data-qr="stop">বন্ধ</button></div><p id="qr-audio-status" role="status">অডিও ইন্টারনেট থেকে সরাসরি বাজবে।</p><div class="qr-options"><button data-qr="save-audio">আসল MP3 সংরক্ষণ</button><button data-qr="remove-audio">আসল MP3 মুছুন</button></div><div class="qr-options"><button data-qr="save-sync">আয়াত ধরে অফলাইনে সংরক্ষণ</button><button data-qr="cancel-sync">ডাউনলোড বন্ধ</button><button data-qr="remove-sync">আয়াত অডিও মুছুন</button></div><p id="qr-sync-status" role="status">আয়াত ধরে অফলাইনে শুনতে আলাদাভাবে সংরক্ষণ করুন।</p><details><summary>পুরোনো পূর্ণ সূরার MP3 / একটানা তিলাওয়াত</summary><div class="qr-options"><button data-qr="play-continuous">▶ একটানা MP3 (হাইলাইট ছাড়া)</button></div><p>একটানা MP3-তে নির্ভরযোগ্য আয়াত-সময় নেই, তাই হাইলাইট হয় না। যদি সরাসরি সংরক্ষণ সম্ভব না হয়, মূল উৎসে MP3 খুলে ফোনে ডাউনলোড করুন। এরপর একই সূরা ও কারি নির্বাচন করে ফাইলটি যোগ করুন। ফাইলটি সঠিক সূরা ও কারির কিনা নিজে নিশ্চিত করুন।</p><p id="qr-direct">'+link(surahURL(chapter,r),'মূল MP3 খুলুন / ডাউনলোড')+'</p><label for="qr-import">ফোন থেকে MP3 যোগ করুন</label><input type="file" id="qr-import" accept="audio/mpeg,.mp3"></details><p class="qr-source">মানুষের কণ্ঠে তিলাওয়াত · Al Quran Cloud / Islamic Network · '+link('https://alquran.cloud/terms-and-conditions','ব্যবহারের শর্ত')+'</p></section>'}
function verses(){const s=all[chapter-1],end=Math.min(pageStart+PAGE-1,s.verses.length);let bookmarks=new Set(saved());return (pageStart===1&&chapter!==1&&chapter!==9?'<div class="qr-basmalah">'+ar(FULL_QURAN.bismillah)+pronunciationText(QURAN_PRONUNCIATION_BN[0][0])+'</div>':'')+s.verses.slice(pageStart-1,end).map((v,i)=>{const a=pageStart+i,k=chapter+':'+a;return '<article class="qr-verse" id="qr-verse-'+a+'"><div class="qr-verse-top"><span>'+bn(chapter)+':'+bn(a)+'</span><button data-qr="mark" data-a="'+a+'">পড়া মনে রাখুন</button><button data-qr="bookmark" data-a="'+a+'" aria-label="আয়াত বুকমার্ক" aria-pressed="'+bookmarks.has(k)+'">'+(bookmarks.has(k)?'★':'☆')+'</button><button data-qr="play-ayah" data-a="'+a+'" aria-label="আয়াত শুনুন">▶</button></div>'+ar(v[0])+pronunciationText(QURAN_PRONUNCIATION_BN[chapter-1][a-1])+'<p class="qr-bangla"><span class="qr-reading-label">বাংলা অর্থ</span>'+esc(v[1])+'</p>'+(v[2]?'<details class="qr-foot"><summary>অনুবাদকের টীকা</summary><p>'+esc(v[2])+'</p></details>':'')+'</article>'}).join('')+'<div class="qr-options qr-pages"><button data-qr="prev" '+(pageStart===1?'disabled':'')+'>‹ আগের আয়াত</button><button data-qr="next" '+(end===s.verses.length?'disabled':'')+'>পরের আয়াত ›</button></div>'}
function reader(){let s=all[chapter-1];return '<div class="qr-heading"><button data-qr="index" class="qr-back">‹ সূরার তালিকা</button><h1>'+esc(s.name)+'</h1><div class="qr-title-ar" lang="ar" dir="rtl">'+esc(s.ar)+'</div><p>সূরা '+bn(chapter)+' · '+bn(s.verses.length)+' আয়াত</p></div>'+audioControls()+pronunciationSettings()+(chapter===1?'<p class="qr-note">ফাতিহার আয়াত নম্বর বাংলা অনুবাদের মাদানি রীতির সঙ্গে মেলানো হয়েছে; ইন্দো-পাক মুসহাফে শেষ দুই অংশের নম্বর আলাদা হতে পারে।</p>':'')+'<div class="qr-controls qr-jump"><label for="qr-jump">আয়াত নম্বরে যান</label><div><input id="qr-jump" inputmode="numeric" value="'+bn(pageStart)+'" aria-label="আয়াত নম্বর"><button data-qr="jump">যান</button></div><small id="qr-range"></small></div><div id="qr-verses" class="'+(showPronunciation?'':'qr-hide-pron')+'">'+verses()+'</div><div class="qr-options"><button data-qr="previous-surah" '+(chapter===1?'disabled':'')+'>‹ আগের সূরা</button><button data-qr="next-surah" '+(chapter===114?'disabled':'')+'>পরের সূরা ›</button></div><p class="qr-source">বাংলা অর্থ: Rowwad Translation Center, QuranEnc v1.1.4 (২৩ নভেম্বর ২০২৬)। '+link(source,'মূল অনুবাদ')+' · '+link('credits.html','আরবি, অডিও ও লাইসেন্স')+'</p>'}
function page(){setup();return '<div id="qr-root">'+(screen==='reader'?reader():index())+'</div>'}
function setStatus(s){let e=el('qr-audio-status');if(e)e.textContent=s}
function range(){let e=el('qr-range');if(e)e.textContent=bn(pageStart)+'–'+bn(Math.min(pageStart+PAGE-1,all[chapter-1].verses.length))+' / '+bn(all[chapter-1].verses.length)}
async function storageStatus(){let s=chapter,r=getRec();try{let c=await getCache(),has=await c.match(localKey(s,r));if(view==='quran'&&screen==='reader'&&chapter===s&&getRec().id===r.id&&!audio)setStatus(has?'এই কারির এই সূরার অডিও অফলাইনে সংরক্ষিত।':'অডিও অনলাইনে বাজবে; অফলাইনের জন্য আলাদা করে সংরক্ষণ করুন।')}catch{}}
function redraw(){cancelDownload();reset();let e=el('qr-root');if(e)e.innerHTML=screen==='reader'?reader():index();if(screen==='reader'){range();storageStatus()}window.scrollTo(0,0)}
function entered(){if(screen==='reader'){range();storageStatus()}}
function remember(a){save('dua-quran-last',{s:chapter,a});}
function open(s,a=1){if(!all[s-1]?.verses[a-1])return;chapter=s;pageStart=1+Math.floor((a-1)/PAGE)*PAGE;screen='reader';remember(a);redraw();if(a!==pageStart)document.getElementById('qr-verse-'+a)?.scrollIntoView?.({block:'start'})}
function turnPage(a,scroll=true){let s=all[chapter-1];if(a<1||a>s.verses.length)return;pageStart=1+Math.floor((a-1)/PAGE)*PAGE;el('qr-verses').innerHTML=verses();el('qr-jump').value=bn(a);range();if(!isSync)remember(a);if(playingAyah)paintAyah(playingAyah,false);if(scroll)document.getElementById('qr-verse-'+a)?.scrollIntoView?.({block:'start'})}
async function playContinuous(a=0){reset();const token=generation,s=chapter,r=getRec();let place=el('qr-player');if(!place)return;let url=a?ayahURL(s,a,r):surahURL(s,r);if(!a){try{let c=await getCache(),resp=await c.match(localKey(s,r));if(resp){let blob=await resp.blob();if(token!==generation)return;blobURL=URL.createObjectURL(blob);url=blobURL}}catch{}}if(token!==generation||view!=='quran')return;if(navigator.onLine===false&&!url.startsWith('blob:')){setStatus('অডিও সংরক্ষিত নেই; অনলাইনে খুলুন বা সূরার MP3 যোগ করুন।');return}place.innerHTML='';audio=document.createElement('audio');audio.controls=true;audio.preload='none';audio.setAttribute('playsinline','');audio.setAttribute('aria-label',a?'আয়াতের তিলাওয়াত':'সূরার তিলাওয়াত');audio.src=url;place.appendChild(audio);audio.addEventListener('error',()=>{if(token===generation)setStatus('অডিও চালানো যায়নি। সংযোগ বা MP3 উৎস পরীক্ষা করুন।')});setStatus((url.startsWith('blob:')?'সংরক্ষিত ':'অনলাইন ')+r.name+' · '+all[s-1].name+(a?' '+bn(s)+':'+bn(a):''));try{await audio.play()}catch{if(token===generation)setStatus('প্লেয়ারের ▶ বোতামে চাপ দিয়ে শুনুন।')}}
function paintAyah(a,scroll=true){
 clearHighlight();
 if(!a)return;
 if(scroll&&follow&&!el('qr-verse-'+a)){
   pageStart=1+Math.floor((a-1)/PAGE)*PAGE;el('qr-verses').innerHTML=verses();el('qr-jump').value=bn(a);range();
 }
 const row=el('qr-verse-'+a);if(row){row.classList.add('qr-playing');row.setAttribute('aria-current','true');if(scroll&&follow){const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;row.scrollIntoView?.({block:'start',behavior:reduced?'auto':'smooth'})}}
}
function setFollow(v){follow=!!v;const t=el('qr-follow');if(t)t.checked=follow;const b=el('qr-dock-follow');if(b)b.textContent='স্ক্রল '+(follow?'চালু':'বন্ধ');if(follow&&playingAyah)paintAyah(playingAyah,true)}
function syncStatus(t){const e=el('qr-sync-status');if(e)e.textContent=t}
async function resolveAyah(s,a,r){
 const url=ayahURL(s,a,r);let cached=null;try{cached=await (await syncCache()).match(url)}catch{}
 if(cached){if(cached.type==='opaque')return {url:url+'?quran_ayah_cache=1',cached:true,opaque:true};return {url:URL.createObjectURL(await cached.blob()),cached:true,blob:true}}
 return {url,cached:false}
}
function startSync(a=1,end=all[chapter-1].verses.length){
 if(!Number.isInteger(a)||a<1||a>end||end>all[chapter-1].verses.length)return;
 reset();const place=el('qr-player');if(!place)return;
 place.innerHTML='';audio=document.createElement('audio');audio.controls=true;audio.preload='auto';audio.setAttribute('playsinline','');audio.setAttribute('aria-label','আয়াত ধরে তিলাওয়াত');place.appendChild(audio);
 isSync=true;syncEnd=end;queuedAyah=a;playerStatus();void playSyncClip(a,generation);
}
async function playSyncClip(a,token){
 if(token!==generation||!isSync||view!=='quran'||screen!=='reader'||!audio)return;
 const s=chapter,r=getRec(),node=audio;queuedAyah=a;playingAyah=0;resolvingClip=true;clearHighlight();playerStatus();
 try{
  const src=await resolveAyah(s,a,r);
  if(token!==generation||node!==audio){if(src.blob)URL.revokeObjectURL(src.url);return}
  if(!src.cached&&navigator.onLine===false){reset();setStatus('আয়াত '+bn(s)+':'+bn(a)+' অফলাইনে সংরক্ষিত নেই। আয়াত ধরে সংরক্ষণ করুন বা পুরোনো MP3 শুনুন।');return}
  if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null}
  if(src.blob)blobURL=src.url;
  let fallback=false;
  node.onplaying=()=>{if(token!==generation||audio!==node||queuedAyah!==a)return;playingAyah=a;paintAyah(a,true);remember(a);setStatus(r.name+' · আয়াত '+bn(s)+':'+bn(a)+(src.cached&&!fallback?' · সংরক্ষিত':' · অনলাইন'));playerStatus()};
  node.onpause=()=>{if(token===generation&&node===audio)playerStatus()};
  node.onended=()=>{if(token!==generation||node!==audio||queuedAyah!==a)return;if(a<syncEnd)void playSyncClip(a+1,token);else{reset();setStatus('তিলাওয়াত শেষ হয়েছে।')}};
  node.onerror=()=>{if(token!==generation||node!==audio||queuedAyah!==a)return;if(src.opaque&&!fallback&&navigator.onLine!==false){fallback=true;node.src=ayahURL(s,a,r);node.play()?.catch(()=>{if(token===generation)setStatus('প্লেয়ারের ▶ বোতাম বা চালু বোতাম চাপুন।')});return}reset();setStatus('আয়াত '+bn(s)+':'+bn(a)+' চালানো যায়নি। সংযোগ বা সংরক্ষণ পরীক্ষা করুন।')};
  resolvingClip=false;node.src=src.url;playerStatus();setStatus('আয়াত '+bn(s)+':'+bn(a)+' প্রস্তুত হচ্ছে…');
  try{await node.play()}catch{if(token===generation&&node===audio)setStatus('চালু বোতাম বা প্লেয়ারের ▶ চাপুন।')}
  playerStatus();
 }catch{if(token===generation){reset();setStatus('আয়াতের অডিও প্রস্তুত করা যায়নি।')}}
}
async function saveSyncAudio(){
 if(syncBusy)return;
 const s=chapter,r=getRec(),total=all[s-1].verses.length;
 if(!confirm(bn(total)+' আয়াতের অডিও এই কারির জন্য আলাদাভাবে সংরক্ষণ করবেন? ইন্টারনেট ও খালি জায়গা প্রয়োজন।'))return;
 const token=++downloadToken;syncBusy=true;let completed=0,opaque=0;
 const valid=()=>token===downloadToken&&view==='quran'&&screen==='reader'&&chapter===s&&getRec().id===r.id;
 try{
   const cache=await syncCache();
   for(let a=1;a<=total;a++){
    if(!valid())return;
    const url=ayahURL(s,a,r);let res=await cache.match(url);
    if(!res){try{res=await fetch(url,{mode:'cors',credentials:'omit'});if(!res.ok||!/^audio\//i.test(res.headers.get('content-type')||''))throw Error('Invalid audio')}catch{res=await fetch(url,{mode:'no-cors',credentials:'omit'});if(res.type!=='opaque'&&(!res.ok||!/^audio\//i.test(res.headers.get('content-type')||'')))throw Error('Invalid audio')};if(!valid())return;await cache.put(url,res.clone())}
    if(res.type==='opaque')opaque++;
    completed++;if(valid())syncStatus('সংরক্ষণ '+bn(completed)+' / '+bn(total));
   }
   if(valid())syncStatus(bn(total)+' / '+bn(total)+' আয়াত ক্যাশ হয়েছে। '+(opaque?'ব্রাউজারের সীমায় কিছু ফাইল সরাসরি যাচাই হয়নি; ইন্টারনেট বন্ধ করে পরীক্ষা করুন।':'ইন্টারনেট বন্ধ করে শুনে পরীক্ষা করুন।'));
 }catch{if(valid())syncStatus(bn(completed)+' / '+bn(total)+' সংরক্ষিত। সংযোগ/স্টোরেজ পরীক্ষা করে পুনরায় চেষ্টা করুন।')}
 finally{if(token===downloadToken)syncBusy=false}
}
async function removeSyncAudio(){
 if(!confirm('নির্বাচিত সূরা ও কারির আয়াতভিত্তিক অডিও মুছবেন? আসল MP3 অক্ষত থাকবে।'))return;
 cancelDownload();reset();const s=chapter,r=getRec();try{const c=await syncCache();for(let a=1;a<=all[s-1].verses.length;a++)await c.delete(ayahURL(s,a,r));if(chapter===s&&getRec().id===r.id)syncStatus('আয়াতভিত্তিক অডিও মুছে ফেলা হয়েছে।')}catch{syncStatus('অডিও মুছে ফেলা যায়নি।')}
}
async function saveAudio(){if(busy)return;let s=chapter,r=getRec();busy=true;setStatus('MP3 সংরক্ষণ করা হচ্ছে… বড় সূরায় সময় লাগতে পারে।');try{let resp=await fetch(surahURL(s,r),{mode:'cors',credentials:'omit'});if(!resp.ok||resp.type==='opaque')throw Error('Download not readable');let blob=await resp.blob();if(!blob.size||!/^audio\//.test(blob.type))throw Error('Invalid audio');await (await getCache()).put(localKey(s,r),new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));if(s===chapter&&r.id===reciter)await storageStatus()}catch{setStatus('সরাসরি সংরক্ষণ সম্ভব নয়। নিচের বিকল্প পদ্ধতিতে মূল MP3 ডাউনলোড করে ফোন থেকে যোগ করুন।');el('qr-import')?.closest('details')?.setAttribute('open','')}finally{busy=false}}
async function importAudio(file){if(!file||!file.size||(!/\.mp3$/i.test(file.name)&&file.type!=='audio/mpeg')){setStatus('সঠিক MP3 ফাইল নির্বাচন করুন।');return}let s=chapter,r=getRec();if(!confirm(all[s-1].name+' — '+r.name+'। ফাইলটি এই সূরা ও কারির সঠিক MP3 কিনা নিশ্চিত করুন।'))return;try{await (await getCache()).put(localKey(s,r),new Response(file,{headers:{'Content-Type':'audio/mpeg'}}));if(s===chapter&&r.id===reciter)await storageStatus()}catch{setStatus('সংরক্ষণ করা যায়নি। ফোনের খালি জায়গা বা ব্রাউজার স্টোরেজ পরীক্ষা করুন।')}}
document.addEventListener('input',e=>{if(view==='quran'&&e.target.id==='qr-search'){query=e.target.value;el('qr-results').innerHTML=results()}});
document.addEventListener('change',e=>{if(view!=='quran')return;if(e.target.id==='qr-pron-toggle'){showPronunciation=e.target.checked;save('dua-quran-show-pronunciation',showPronunciation);el('qr-verses')?.classList.toggle('qr-hide-pron',!showPronunciation);return}if(e.target.id==='qr-follow'){setFollow(e.target.checked);return}if(e.target.id==='qr-reciter'){cancelDownload();reciter=e.target.value;save('dua-quran-reciter',reciter);reset();el('qr-player').innerHTML='';el('qr-direct').innerHTML=link(surahURL(chapter,getRec()),'মূল MP3 খুলুন / ডাউনলোড');storageStatus()}else if(e.target.id==='qr-import')importAudio(e.target.files?.[0])});
document.addEventListener('click',async e=>{if(view!=='quran')return;let b=e.target.closest('[data-qr]');if(!b||b.disabled)return;let a=b.dataset.qr,v=+b.dataset.a;switch(a){case'index':screen='index';showSaved=false;query='';redraw();break;case'saved':showSaved=true;query='';redraw();break;case'search-text':case'search-surah':searchMode=a==='search-text'?'text':'surah';showSaved=false;redraw();el('qr-search')?.focus();break;case'open':open(+b.dataset.s,v);break;case'resume':{let l=last();if(l)open(l.s,l.a);break}case'prev':turnPage(pageStart-PAGE);break;case'next':turnPage(pageStart+PAGE);break;case'jump':{let j=Number(en(el('qr-jump').value));if(Number.isInteger(j)&&j>=1&&j<=all[chapter-1].verses.length)turnPage(j);else toast('সঠিক আয়াত নম্বর লিখুন।');break}case'next-surah':open(chapter+1);break;case'previous-surah':open(chapter-1);break;case'mark':remember(v);toast('পড়ার অবস্থান সংরক্ষিত');break;case'bookmark':{let k=chapter+':'+v,arr=saved();if(arr.includes(k))arr=arr.filter(x=>x!==k);else arr.push(k);save('dua-quran-bookmarks',arr);b.textContent=arr.includes(k)?'★':'☆';b.setAttribute('aria-pressed',String(arr.includes(k)));break}case'play-surah':startSync();break;case'play-ayah':startSync(v,v);break;case'play-continuous':playContinuous();break;case'sync-toggle':if(audio&&isSync){if(audio.paused)audio.play()?.catch(()=>setStatus('প্লেয়ারের ▶ চাপুন।'));else audio.pause()}break;case'sync-follow':setFollow(!follow);break;case'save-sync':saveSyncAudio();break;case'cancel-sync':cancelDownload();syncStatus('ডাউনলোড বন্ধ। ইতিমধ্যে সংরক্ষিত আয়াত রেখে দেওয়া হয়েছে।');break;case'remove-sync':removeSyncAudio();break;case'stop':reset();el('qr-player').innerHTML='';setStatus('বন্ধ হয়েছে।');break;case'save-audio':saveAudio();break;case'remove-audio':if(confirm('এই কারির এই সূরার সংরক্ষিত MP3 মুছবেন?')){await (await getCache()).delete(localKey(chapter,getRec()));reset();el('qr-player').innerHTML='';storageStatus()}break}});
return {home,page,reset:()=>{cancelDownload();reset()},entered,open};
})();
