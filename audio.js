/* Version 1.4: Arabic human recitation only. The CDN files are not rehosted. */
const DuaAudio=(()=>{
  const BASE='https://cdn.islamic.network/quran/audio/64/ar.alafasy/';
  const scope=new URL('./',location.href).pathname;
  const CACHE='dua-audio-alafasy-v1:'+scope;
  const allKeys=Object.keys(AYAH_AUDIO_IDS);
  const link=k=>BASE+AYAH_AUDIO_IDS[k]+'.mp3';
  const escA=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let audio, queue=[], pos=0, repeat=false, generation=0, busy=false, canceled=false;
  let currentStatus='', currentEntry=null;
  const num=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
  const cache=()=>caches.open(CACHE);
  const textStatus=s=>{currentStatus=s;document.querySelectorAll('[data-audio-status]').forEach(e=>e.textContent=s)};
  const setProgress=(n,total)=>document.querySelectorAll('[data-audio-progress]').forEach(e=>{e.hidden=false;e.max=total;e.value=n});
  const updateButtons=()=>document.querySelectorAll('[data-audio-save],[data-audio-clear]').forEach(e=>e.disabled=busy);
  const saved=async k=>Boolean(await (await cache()).match(link(k)));
  const unique=d=>Array.from(new Set(d.segments.map(s=>s.key)));
  const known=d=>unique(d).every(k=>Number.isInteger(AYAH_AUDIO_IDS[k]));
  async function counts(){try{const c=await cache();return (await Promise.all(allKeys.map(k=>c.match(link(k))))).filter(Boolean).length}catch{return 0}}
  async function showCount(){const n=await counts();document.querySelectorAll('[data-audio-count]').forEach(e=>e.textContent=num(n)+' / '+num(allKeys.length)+' আয়াতের অডিও ক্যাশে আছে (প্লেব্যাক পরীক্ষা করুন)।')}
  function detail(d){
    const partial=d.segments.some(s=>!s.full);
    currentEntry=d;
    return '<section class="audio-card" aria-label="অডিও"><h3>শুনুন</h3><p class="audio-help">কারি: মিশারি রাশিদ আল-আফাসি · হাফস, মুরাত্তাল। '+(partial?'এই এন্ট্রির আয়াতাংশের জন্য সম্পূর্ণ সংশ্লিষ্ট আয়াত শোনানো হয়; শুধু উদ্ধৃত অংশের অডিও নয়।':'সংশ্লিষ্ট পূর্ণ আয়াত শোনানো হয়।')+'</p><div class="audio-actions"><button data-audio-play="ar" '+(!known(d)?'disabled':'')+'>▶ আরবি তিলাওয়াত</button></div>'+'<div data-audio-player></div><div class="audio-actions"><button data-audio-repeat aria-pressed="false">পুনরাবৃত্তি: বন্ধ</button><button data-audio-save="entry">↓ এই এন্ট্রির আরবি অডিও সংরক্ষণ</button></div><progress data-audio-progress hidden></progress><div class="audio-status" data-audio-status role="status" aria-live="polite"></div><a href="credits.html">অডিওর উৎস ও ব্যবহারের শর্ত</a></section>';
  }
  function settings(){return '<section class="audio-card"><h3>অফলাইন আরবি অডিও</h3><p class="audio-help">প্রথমে ইন্টারনেট দিয়ে অডিও সংরক্ষণ করুন। এটি পূর্ণ ২১৩টি স্বতন্ত্র আয়াতের রেকর্ডিং, ১৬৫টি এন্ট্রির জন্য। স্টোরেজ ও ব্রাউজারের সীমার কারণে সম্পূর্ণ সংরক্ষণ নাও হতে পারে; প্রয়োজনে একটি এন্ট্রি করে ডাউনলোড করুন।</p><p data-audio-count></p><div class="audio-actions"><button data-audio-save="all">↓ সব আরবি অডিও সংরক্ষণ</button><button data-audio-cancel>বন্ধ করুন</button><button data-audio-clear>সংরক্ষিত আরবি অডিও মুছুন</button></div><progress data-audio-progress hidden></progress><div class="audio-status" data-audio-status role="status" aria-live="polite"></div><a href="credits.html">অডিওর উৎস ও ব্যবহারের শর্ত</a></section>'}
  function stop(){generation++;if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio.remove();audio=null}queue=[];pos=0;repeat=false;}
  function reset(){stop();currentStatus='';currentEntry=null}
  function afterRender(){document.querySelectorAll('[data-audio-status]').forEach(e=>e.textContent=currentStatus);updateButtons();if(document.querySelector('[data-audio-count]'))showCount()}
  function makePlayer(){
    if(audio)return audio;
    const place=document.querySelector('[data-audio-player]');if(!place)return null;
    audio=document.createElement('audio');audio.controls=true;audio.preload='none';audio.setAttribute('playsinline','');audio.setAttribute('aria-label','অডিও প্লেয়ার');
    audio.addEventListener('ended',()=>{if(++pos<queue.length){void playItem()}else if(repeat){pos=0;void playItem()}else textStatus('শোনা সম্পন্ন।')});
    audio.addEventListener('error',()=>{
      const item=queue[pos];
      if(item&&navigator.onLine&&audio.src.includes('?dua_audio_cache=1')){
        textStatus('সংরক্ষিত অডিও চালানো যায়নি; অনলাইনে চেষ্টা করা হচ্ছে।');
        audio.src=item.url;audio.play().catch(()=>textStatus('শুনতে প্লেয়ারের ▶ বাটনে চাপুন।'));return;
      }
      textStatus('অডিও চালানো যায়নি। ইন্টারনেট বা সংরক্ষিত অডিও পরীক্ষা করুন; প্রয়োজনে পুনরায় সংরক্ষণ করুন।');
    });
    place.appendChild(audio);return audio;
  }
  async function playItem(){
    const token=generation, item=queue[pos], a=makePlayer();if(!item||!a)return;
    let src=item.url;
    if(item.key){let isSaved=false;try{isSaved=await saved(item.key)}catch{}
      if(token!==generation)return;
      if(isSaved&&navigator.serviceWorker?.controller)src=item.url+'?dua_audio_cache=1';
      else if(!navigator.onLine){textStatus('এই আয়াতের অডিও অফলাইনে সংরক্ষিত নেই।');return}
      textStatus((src.includes('?dua_audio_cache=1')?'সংরক্ষিত অডিও: ':'অনলাইন অডিও: ')+item.key+' · '+num(pos+1)+'/'+num(queue.length));
    }else textStatus('বাংলা রেকর্ডিং');
    a.src=src;try{await a.play()}catch(e){if(token===generation)textStatus('শুনতে প্লেয়ারের ▶ বাটনে চাপুন।')}
  }
  async function play(kind){
    const d=currentEntry;if(!d)return;const loop=repeat;stop();repeat=loop;
    queue=unique(d).map(k=>({key:k,url:link(k)}));
    pos=0;void playItem();
  }
  async function download(which){
    if(busy)return; if(!navigator.onLine){textStatus('অডিও সংরক্ষণের জন্য ইন্টারনেট প্রয়োজন।');return}
    if(!('caches' in window)||!navigator.serviceWorker?.controller){textStatus('অফলাইন সেবা প্রস্তুত হওয়ার পর অ্যাপটি আবার খুলুন।');return}
    const keys=which==='all'?allKeys:(currentEntry?unique(currentEntry):[]);
    if(!keys.length)return;
    busy=true;canceled=false;updateButtons();let done=0,failed=0,attempted=0;
    setProgress(0,keys.length);
    try{
      const store=await cache();
      for(const k of keys){
        if(canceled)break;
        try{
          if(!await store.match(link(k))){
            // CDN does not expose CORS on all variants. Store original opaque no-cors
            // response; status is not inspectable, so presence does not prove playback.
            const ac=new AbortController();const tid=setTimeout(()=>ac.abort(),25000);
            let res;try{res=await fetch(link(k),{mode:'no-cors',credentials:'omit',cache:'no-cache',redirect:'follow',signal:ac.signal})}finally{clearTimeout(tid)}
            if(!res.ok&&res.type!=='opaque')throw Error('download failed');
            await store.put(link(k),res);
            await new Promise(r=>setTimeout(r,160));
          }
          done++;
        }catch{failed++}
        attempted++;setProgress(attempted,keys.length);
        textStatus(num(done)+'/'+num(keys.length)+' ক্যাশে · '+num(failed)+' ব্যর্থ।');
      }
      textStatus((canceled?'সংরক্ষণ থামানো হয়েছে। ':failed?'কিছু ফাইল সংরক্ষণ করা যায়নি। ':'সংরক্ষণ অনুরোধ সম্পন্ন। ')+num(done)+'/'+num(keys.length)+' ক্যাশে। ইন্টারনেট বন্ধ করে অডিও চালিয়ে পরীক্ষা করুন।');
    }catch{textStatus('অডিও সংরক্ষণ করা যায়নি। ব্রাউজারের স্টোরেজ পরীক্ষা করুন।')}
    finally{busy=false;updateButtons();showCount()}
  }
  async function clear(){
    if(busy||!confirm('এই ফোনে সংরক্ষিত আরবি অডিও মুছে ফেলবেন? লিখিত দোয়া অক্ষত থাকবে।'))return;
    stop();try{await caches.delete(CACHE);textStatus('সংরক্ষিত আরবি অডিও মুছে ফেলা হয়েছে।');showCount()}catch{textStatus('মুছে ফেলা যায়নি।')}
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-audio-play],[data-audio-save],[data-audio-repeat],[data-audio-clear],[data-audio-cancel]');if(!b)return;
    if(b.hasAttribute('data-audio-play'))void play(b.dataset.audioPlay);
    else if(b.hasAttribute('data-audio-save'))void download(b.dataset.audioSave);
    else if(b.hasAttribute('data-audio-repeat')){repeat=!repeat;b.setAttribute('aria-pressed',String(repeat));b.textContent='পুনরাবৃত্তি: '+(repeat?'চালু':'বন্ধ')}
    else if(b.hasAttribute('data-audio-clear'))void clear();
    else if(b.hasAttribute('data-audio-cancel')){canceled=true;textStatus('বর্তমান ফাইল শেষে সংরক্ষণ থামবে…')}
  });
  return {detail,settings,afterRender,reset};
})();
