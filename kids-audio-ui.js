/* Independent offline audio module: no TTS, network, microphone, or tracking. */
const KidAudio=(()=>{
 const marks={single:'',fatha:'َ',kasra:'ِ',damma:'ُ'}, modes={single:'হরফের নাম',fatha:'জবর',kasra:'যের',damma:'পেশ'};
 const bn=x=>String(x).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
 const examples=[
 ['তানবীন','জোড়া হরকত: শব্দের শেষে ন-ধ্বনি যোগ হয়।',[['tanween-a','بًا'],['tanween-i','بٍ'],['tanween-u','بٌ']]],
 ['সাকিন / জযম','স্বরবিহীন হরফ আগের স্বরের সঙ্গে যুক্ত করে পড়ো।',[['sukun-a','اَبْ'],['sukun-i','اِبْ'],['sukun-u','اُبْ']]],
 ['তাশদীদ','একই হরফ দ্বিত্ব করে পড়া হয়।',[['shadda-a','اَبَّ'],['shadda-i','اَبِّ'],['shadda-u','اَبُّ']]],
 ['মাদ্দ','এই উদাহরণে ছোট স্বরের তুলনায় দীর্ঘ স্বর পড়ো।',[['madd-a','بَا'],['madd-i','بِيْ'],['madd-u','بُوْ']]]
 ];
 let player=null,blob='',timer=null,generation=0,queue=[],position=0,status='',rate=1,quizMode='single',questions=[],answers=[],qi=0,heard=false,finished=false;
 const has=id=>Object.hasOwn(KIDS_AUDIO,id);
 function announce(s){status=s;document.querySelectorAll('[data-kid-audio-status]').forEach(x=>x.textContent=s)}
 function stop(clear=true){generation++;if(timer!==null){clearTimeout(timer);timer=null}queue=[];position=0;if(player){try{player.pause();player.removeAttribute('src');player.load();player.remove()}catch{}player=null}if(blob){URL.revokeObjectURL(blob);blob=''}if(clear)announce('')}
 function makeURL(id){const bytes=Uint8Array.from(atob(KIDS_AUDIO[id]),c=>c.charCodeAt(0));return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}))}
 function label(id){const m=/^(single|fatha|kasra|damma)-(\d+)$/.exec(id);if(m)return KID_LETTERS[+m[2]][0]+marks[m[1]];for(let group of examples){const a=group[2].find(x=>x[0]===id);if(a)return a[1]}return id==='hamza'?'ء':''}
 function current(){
   const token=generation,id=queue[position];if(!id||!has(id)){stop(false);announce('অডিও পাওয়া যায়নি।');return}
   if(player){try{player.pause();player.removeAttribute('src');player.load()}catch{}}
   if(blob){URL.revokeObjectURL(blob);blob=''}
   try{
    if(!player){player=document.createElement('audio');player.hidden=true;player.id='kid-audio-player';player.setAttribute('playsinline','');document.body.appendChild(player)}
    blob=makeURL(id);player.src=blob;player.playbackRate=rate;player.preservesPitch=true;player.webkitPreservesPitch=true;
    player.onended=()=>{if(token!==generation)return;if(++position<queue.length){timer=setTimeout(()=>{if(token===generation)current()},450)}else{stop(false);announce('শোনা শেষ। আবার অনুশীলন করো।')}};
    player.onerror=()=>{if(token===generation){stop(false);announce('অডিও বাজানো যায়নি। অফলাইন প্রস্তুত অবস্থাটি পরীক্ষা করো।')}};
    // Synchronize the flashcard at the beginning of each letter's playback.
    // Never show the answer while the listening quiz is active.
    const letter=/^(single|fatha|kasra|damma)-(\d+)$/.exec(id);
    if(letter&&!quizActive())Pilgrim.syncLetterAudio(Number(letter[2]),letter[1]);
    // During quiz, do not reveal the answer in status.
    announce(quizActive()?'মন দিয়ে শোনো…':'শোনো: '+label(id)+(queue.length>1?' · '+bn(position+1)+' / '+bn(queue.length):''));
    const a=player.play();if(a?.catch)a.catch(()=>{if(token===generation){stop(false);announce('শুনতে আবার বাটন চাপো।')}});
   }catch{stop(false);announce('এই ব্রাউজারে অডিও চালানো যায়নি।')}
 }
 function start(ids,speed=1){stop();if(!ids.length||ids.some(id=>!has(id))){announce('অডিও পাওয়া যায়নি।');return}document.querySelectorAll('audio').forEach(a=>{try{if(!a.paused)a.pause()}catch{}});queue=ids.slice();position=0;rate=speed;current()}
 function playLetter(i,m){if(Number.isInteger(i)&&i>=0&&i<28&&Object.hasOwn(marks,m))start([m+'-'+i])}
 function controls(i,m){const id=m+'-'+i;return '<div class="ka-controls"><button class="ka-main" data-ka="play" data-id="'+id+'">▶ উচ্চারণ শোনো</button><button data-ka="repeat" data-id="'+id+'">↻ ৩ বার</button><button data-ka="slow" data-id="'+id+'">ধীরে শোনো</button><button data-ka="all" data-mode="'+m+'">▶ সব হরফ</button><button data-ka="stop">■ বন্ধ</button></div><p class="ka-status" data-kid-audio-status role="status" aria-live="polite"></p>'}
 function extra(){return '<section class="pg-card ka-extra"><h2>আরও উচ্চারণ শেখো</h2><p class="pg-note">হামজা ও হরকতের উচ্চারণ যোগ্য শিক্ষকের সঙ্গে অনুশীলন করো। হরকতযুক্ত আলিফে আসলে হামজার স্বর শোনা যায়।</p><button class="ka-example" data-ka="play" data-id="hamza" aria-label="হামজা শুনুন"><span lang="ar">ء</span> ▶ হামজা</button>'+examples.map(g=>'<div class="ka-group"><h3>'+g[0]+'</h3><p>'+g[1]+'</p><div class="ka-example-grid">'+g[2].map(x=>'<button class="ka-example" data-ka="play" data-id="'+x[0]+'"><span lang="ar" dir="rtl">'+x[1]+'</span><small>▶ শোনো</small></button>').join('')+'</div></div>').join('')+'<p class="pg-note">কণ্ঠ: মুফতি মোহাম্মদ গিয়াস মহিউদ্দিন। CC BY-SA 4.0 · <a href="credits.html#kids-audio">উৎস ও লাইসেন্স</a>। বাংলা ব্যাখ্যা সহায়ক, কারির তত্ত্বাবধানের বিকল্প নয়।</p></section>'}
 function surahs(){return '<section class="pg-card"><h2>ছোট সূরা শুনে শেখো</h2><p class="pg-note">সূরা খুলে পছন্দের কারি নির্বাচন করো। আগে অনলাইনে অডিও সংরক্ষণ করলে পরে অফলাইনে শুনতে পারবে।</p><div class="ka-surahs">'+[[1,'ফাতিহা'],[103,'আসর'],[108,'কাউসার'],[109,'কাফিরুন'],[112,'ইখলাস'],[113,'ফালাক'],[114,'নাস']].map(([s,n])=>'<button data-ka="surah" data-s="'+s+'">'+n+' · '+bn(s)+'</button>').join('')+'</div></section>'}
 function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
 function newQuiz(){stop();questions=shuffle(Array.from({length:28},(_,i)=>i)).slice(0,10).map(i=>({correct:i,opts:shuffle([i,...shuffle(Array.from({length:28},(_,j)=>j).filter(j=>j!==i)).slice(0,3)])}));answers=[];qi=0;heard=false;finished=false}
 function quizActive(){return !!document.querySelector('#ka-quiz')}
 function quizMarkup(){
  if(!questions.length)newQuiz();
  if(finished)return '<section class="pg-card" id="ka-quiz"><h2>খুব ভালো চেষ্টা!</h2><div class="kid-score">'+bn(answers.filter((x,j)=>x===questions[j].correct).length)+' / ১০</div><button data-ka="restart" class="ka-main">আবার অনুশীলন</button></section>';
  let q=questions[qi],done=answers.length>qi;
  return '<section class="pg-card" id="ka-quiz"><h2>শুনে সঠিক হরফ চেনো</h2><div class="ka-modes">'+Object.keys(marks).map(m=>'<button data-ka="quiz-mode" data-mode="'+m+'" class="'+(m===quizMode?'active':'')+'" aria-pressed="'+(m===quizMode)+'">'+modes[m]+'</button>').join('')+'</div><p>প্রশ্ন '+bn(qi+1)+' / ১০</p><progress value="'+answers.length+'" max="10"></progress><div class="ka-controls"><button data-ka="quiz-listen" class="ka-main">▶ শুনে উত্তর দাও</button><button data-ka="stop">■ বন্ধ</button></div><p data-kid-audio-status class="ka-status" role="status" aria-live="polite"></p><div class="ka-quiz-choices" dir="rtl">'+q.opts.map(i=>'<button lang="ar" data-ka="quiz-answer" data-i="'+i+'" '+(!heard||done?'disabled':'')+' class="'+(done?(i===q.correct?'correct':i===answers[qi]?'incorrect':''):'')+'">'+KID_LETTERS[i][0]+marks[quizMode]+'</button>').join('')+'</div>'+(done?'<p role="status">'+(answers[qi]===q.correct?'ঠিক বলেছ!':'ভালো চেষ্টা! সঠিক উত্তরটি সবুজ রঙে দেখানো হয়েছে।')+'</p>':'<p class="pg-note">প্রথমে শোনো, তারপর চারটি হরফ থেকে বেছে নাও।</p>')+'<button data-ka="next" '+(done?'':'disabled')+'>'+(qi===9?'ফলাফল':'পরের প্রশ্ন')+'</button></section>'
 }
 function refreshQuiz(){const e=document.getElementById('ka-quiz');if(e)e.outerHTML=quizMarkup()}
 document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ka]');if(!b||b.disabled)return;const a=b.dataset.ka,id=b.dataset.id,m=b.dataset.mode;
  if(a==='play')start([id]);else if(a==='repeat')start([id,id,id]);else if(a==='slow')start([id],.75);else if(a==='all'&&Object.hasOwn(marks,m))start(Array.from({length:28},(_,i)=>m+'-'+i));else if(a==='stop')stop();
  else if(a==='surah'){stop();go('quran');Quran.open(+b.dataset.s)}
  else if(a==='quiz-mode'&&Object.hasOwn(marks,m)){quizMode=m;newQuiz();refreshQuiz()}
  else if(a==='quiz-listen'&&questions[qi]){heard=true;refreshQuiz();start([quizMode+'-'+questions[qi].correct])}
  else if(a==='quiz-answer'&&heard&&answers.length===qi&&questions[qi].opts.includes(+b.dataset.i)){stop();answers.push(+b.dataset.i);refreshQuiz()}
  else if(a==='next'&&answers.length>qi){stop();if(qi===9)finished=true;else{qi++;heard=false}refreshQuiz()}
  else if(a==='restart'){newQuiz();refreshQuiz()}
 });
 document.addEventListener('play',e=>{if(e.target.tagName==='AUDIO'&&e.target!==player&&player)stop()},true);
 return {controls,extra,surahs,quizMarkup,playLetter,stop};
})();
