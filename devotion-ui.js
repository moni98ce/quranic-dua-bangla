const Devotion=(()=>{
const cats={all:'সব বিষয়',daily:'দৈনন্দিন জীবন',sleep:'ঘুম',prayer:'নামাজ ও মসজিদ',travel:'সফর',health:'অসুস্থতা ও বিপদ',general:'সাধারণ দোয়া ও জিকির',both:'সকাল-সন্ধ্যা',morning:'সকাল',evening:'সন্ধ্যা'};
let filter='all',session='morning',mode='salah',phrase=0;
const phrases=[
['سُبْحَانَ اللَّهِ','সুবহানাল্লাহ','আল্লাহ পবিত্র।','muslim:597a'],
['الْحَمْدُ لِلَّهِ','আলহামদুলিল্লাহ','সব প্রশংসা আল্লাহর।','muslim:597a'],
['اللَّهُ أَكْبَرُ','আল্লাহু আকবার','আল্লাহ সর্বশ্রেষ্ঠ।','muslim:597a'],
['لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ','লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, লাহুল মুলকু ওয়ালাহুল হামদু ওয়াহুয়া ‘আলা কুল্লি শাইয়িন কাদীর।','আল্লাহ ছাড়া সত্য উপাস্য নেই। তিনি এক, তাঁর কোনো শরিক নেই। রাজত্ব ও প্রশংসা তাঁরই; তিনি সবকিছুর ওপর ক্ষমতাবান।','muslim:597a'],
['أَسْتَغْفِرُ اللَّهَ','আস্তাগফিরুল্লাহ','আমি আল্লাহর কাছে ক্ষমা চাই।','muslim:591'],
['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ','সুবহানাল্লাহি ওয়াবিহামদিহি','আল্লাহর পবিত্রতা ও তাঁর প্রশংসা ঘোষণা করছি।','muslim:2692']];
const url=r=>'https://sunnah.com/'+r;
const link=(u,t)=>'<a class="dev-ref" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(t)+'</a>';
const arab=(a,q=false)=>'<div class="'+(q?'arabic':'dev-ar')+'" lang="ar" dir="rtl">'+esc(a)+'</div>';
const back=()=>'<button class="plain dev-back" data-go="home">‹ হোমে ফিরুন</button>';
const title=(h,p)=>back()+'<header class="dev-heading"><h1>'+h+'</h1><p>'+p+'</p></header>';
const home=()=>'<section class="dev-home"><div class="sectionhead"><h2>দৈনন্দিন আমল</h2></div><div class="grid">'+[['masnun','মাসনুন দোয়া','۞','হাদিসের সূত্রসহ'],['azkar','সকাল-সন্ধ্যার জিকির','☀','পাঠ ও গণনা'],['tasbih','ডিজিটাল তসবিহ','◉','নামাজের পর ও সাধারণ'],['names','আল্লাহর ৯৯ নাম','✦','উচ্চারণ, অর্থ ও সূত্র']].map(([v,t,i,s])=>'<button class="cat" data-go="'+v+'"><span class="symbol" aria-hidden="true">'+i+'</span><strong>'+t+'</strong><small>'+s+'</small></button>').join('')+'</div></section>';
const dateKey=()=>{let d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const azKey=()=> 'dua-devotion-az-'+dateKey()+'-'+session;
const azList=()=>SUNNAH_DUAS.filter(d=>d.cat==='both'||d.cat===session);
const counts=()=>load(azKey(),{});
const curCount=(d,c)=>Math.max(0,Math.min(d.count||1,Number(c[d.id])||0));
function duaCard(d,tracked=false){
let c=tracked?curCount(d,counts()):0, total=d.count||1;
return '<article class="dev-card" data-dev-card="'+d.id+'"><div class="dev-meta"><span>'+esc(cats[d.cat])+'</span><span class="dev-grade">'+esc(d.grade)+'</span></div><h2>'+esc(d.title)+'</h2>'+arab(d.ar,d.variant==='quran')+(prefs.pron?'<p><strong>উচ্চারণ:</strong> '+esc(d.pron)+'</p>':'')+(prefs.meaning?'<p><strong>অর্থ:</strong> '+esc(d.meaning)+'</p>':'')+(prefs.context?'<p class="dev-context">'+esc(d.context)+'</p>':'')+'<div class="dev-links">'+link(d.url,d.ref)+(d.qurl?link(d.qurl,'কুরআনের মূলপাঠ'):'')+'</div>'+(d.variant==='excerpt'?'<small>হাদিসের অংশ</small>':'')+(d.count?'<p class="dev-countnote">বর্ণিত পাঠসংখ্যা: '+bn(d.count)+'</p>':'')+(tracked?'<div class="dev-track"><button data-dev="az-minus" data-id="'+d.id+'" aria-label="এক ধাপ কমান" '+(!c?'disabled':'')+'>−</button><span data-az-count="'+d.id+'">'+(d.count?bn(c)+' / '+bn(total):c?'পড়া হয়েছে':'পড়া বাকি')+'</span><button data-dev="az-plus" data-id="'+d.id+'" '+(c>=total?'disabled':'')+'>'+(c>=total?'✓ সম্পন্ন':d.count?'+ ১':'পড়া হয়েছে')+'</button></div>':'')+'</article>';
}
const searchInput=(label)=>'<label class="dev-label" for="dev-search">'+label+'</label><input id="dev-search" type="search" autocomplete="off" placeholder="আরবি, বাংলা বা সূত্র লিখুন">';
function match(d,q){return !q||norm([d.ar,d.pron,d.meaning,d.ref,d.title||''].join(' ')).includes(norm(q))}
const masResults=q=>SUNNAH_DUAS.filter(d=>(filter==='all'||filter===d.cat||filter==='both'&&['morning','evening'].includes(d.cat))&&match(d,q)).map(d=>duaCard(d)).join('')||'<p class="dev-empty">কোনো দোয়া পাওয়া যায়নি।</p>';
const masnun=()=>title('মাসনুন দোয়া','সহিহ সূত্রের ৩৩টি দোয়া ও জিকির; তিনটি সূরা আলাদা সহায়ক পাঠ।')+'<div class="dev-controls">'+searchInput('দোয়া খুঁজুন')+'<label class="dev-label" for="dev-category">বিষয়</label><select id="dev-category">'+Object.entries(cats).filter(([k])=>!['morning','evening'].includes(k)).map(([k,t])=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div id="dev-results">'+masResults('')+'</div>';
const namesResults=q=>DIVINE_NAMES.filter(d=>match(d,q)).map(d=>'<article class="dev-card name-card"><div class="dev-meta"><span>'+bn(d.id)+'</span><span>'+ (d.kind==='quran'?'কুরআন':'হাদিস')+'</span></div>'+arab(d.ar)+'<h2>'+esc(d.pron)+'</h2><p>'+esc(d.meaning)+'</p>'+link(d.url,d.ref)+(d.evidence?'<details><summary>সূত্রের আরবি পাঠ</summary>'+arab(d.evidence)+'</details>':'')+'</article>').join('')||'<p class="dev-empty">কোনো নাম পাওয়া যায়নি।</p>';
const names=()=>title('আল্লাহর ৯৯টি নাম','আসমাউল হুসনা · আরবি, বাংলা উচ্চারণ, অর্থ ও সূত্র')+'<div class="dev-note">সহিহ বুখারি ৭৩৯২ ও মুসলিম ২৬৭৭a-তে ৯৯টি নামের উল্লেখ আছে; নির্দিষ্ট ক্রমিক তালিকা নেই। এখানে শাইখ মুহাম্মদ ইবন সালিহ আল-উসাইমীনের সংকলন অনুসারে কুরআন থেকে ৮১টি ও সুন্নাহ থেকে ১৮টি নাম দেওয়া হয়েছে। এটি একমাত্র স্বীকৃত তালিকা নয়; সূত্রে কোনো নাম ভিন্ন ব্যাকরণিক রূপে থাকতে পারে। '+link('https://sunnah.com/bukhari:7392','বুখারি ৭৩৯২')+' · '+link('https://sunnah.com/muslim:2677a','মুসলিম ২৬৭৭a')+' · '+link('https://www.islamweb.net/en/fatwa/94453/names-of-allaah-mentioned-in-the-quran','সংকলনের সূত্র')+'</div><div class="dev-controls">'+searchInput('নাম খুঁজুন')+'</div><div id="dev-results" class="dev-name-grid">'+namesResults('')+'</div>';
function azStatus(){let c=counts(),ds=azList();return bn(ds.filter(d=>curCount(d,c)===(d.count||1)).length)+' / '+bn(ds.length)+'টি পাঠ সম্পন্ন'}
const azkar=()=>title('সকাল-সন্ধ্যার জিকির','প্রতিদিনের আলাদা তালিকা ও পাঠের হিসাব।')+'<div class="dev-tabs"><button data-dev="morning" class="'+(session==='morning'?'selected':'')+'">☀ সকাল</button><button data-dev="evening" class="'+(session==='evening'?'selected':'')+'">☾ সন্ধ্যা</button></div><div class="dev-note">নির্দিষ্ট পাঠসংখ্যা থাকলে হাদিস অনুযায়ী দেখানো হয়েছে; অন্য ক্ষেত্রে টিক শুধু ব্যক্তিগত তালিকার জন্য। ইখলাস, ফালাক ও নাসের পাঠের বর্ণনার গ্রেড আলাদা করে দেখানো হয়েছে।</div><div class="dev-progress"><strong id="az-status">'+azStatus()+'</strong><button class="plain" data-dev="az-reset">আজকের হিসাব মুছুন</button></div>'+azList().map(d=>duaCard(d,true)).join('');
const tk=()=> 'dua-devotion-tasbih-'+(mode==='salah'?'salah':'free-'+phrase);
const tasCount=()=>Math.max(0,Math.min(mode==='salah'?100:999999,Number(load(tk(),0))||0));
function tasInner(){let c=tasCount(),stage=mode==='salah'?(c<33?0:c<66?1:c<99?2:3):phrase;
let p=phrases[stage],base=[0,33,66,99][stage]||0,goal=stage===3?1:33;
return '<div class="dev-meta"><span>'+(mode==='salah'?c===100?'সম্পন্ন':'ধাপ '+bn(stage+1)+' / ৪':'নিজস্ব গণনা')+'</span><span>'+(mode==='salah'?bn(c)+' / ১০০':'')+'</span></div>'+arab(p[0])+'<h2>'+esc(p[1])+'</h2><p>'+esc(p[2])+'</p>'+link(url(p[3]),'সহিহ মুসলিম '+p[3].split(':')[1])+'<button class="dev-tap" data-dev="tas-plus" '+(mode==='salah'&&c===100?'disabled':'')+'><strong>'+bn(mode==='salah'?c-base:c)+'</strong><span>'+(mode==='salah'?c===100?'✓ সম্পন্ন':'/ '+bn(goal)+' · গণনা করুন':'চাপ দিয়ে গণনা করুন')+'</span></button><div class="dev-tas-controls"><button data-dev="tas-minus" '+(!c?'disabled':'')+'>− ১</button><button data-dev="tas-reset">শূন্য করুন</button></div>'}
const tasbih=()=>title('ডিজিটাল তসবিহ','সংখ্যা ফোনেই সংরক্ষিত থাকবে।')+'<div class="dev-tabs"><button data-dev="salah" class="'+(mode==='salah'?'selected':'')+'">নামাজের পরে</button><button data-dev="free" class="'+(mode==='free'?'selected':'')+'">সাধারণ গণনা</button></div><div class="dev-note">'+(mode==='salah'?'ফরজ নামাজের পর ৩৩ বার সুবহানাল্লাহ, ৩৩ বার আলহামদুলিল্লাহ, ৩৩ বার আল্লাহু আকবার এবং শেষে ১ বার পূর্ণ তাওহিদের বাক্য — সহিহ মুসলিম ৫৯৭a।':'সাধারণ কাউন্টারে কোনো বাধ্যতামূলক সংখ্যা নির্ধারণ করা হয়নি।')+'</div>'+(mode==='free'?'<div class="dev-controls"><label for="dev-phrase">জিকির নির্বাচন</label><select id="dev-phrase">'+phrases.map((p,i)=>'<option value="'+i+'" '+(i===phrase?'selected':'')+'>'+esc(p[1])+'</option>').join('')+'</select></div>':'')+'<section id="dev-tas" class="dev-card dev-tas">'+tasInner()+'</section>';
const page=v=>({masnun,names,azkar,tasbih}[v])();
function replaceTas(){document.getElementById('dev-tas').innerHTML=tasInner()}
document.addEventListener('input',e=>{if(e.target.id==='dev-search'){document.getElementById('dev-results').innerHTML=view==='names'?namesResults(e.target.value):masResults(e.target.value)}});
document.addEventListener('change',e=>{if(e.target.id==='dev-category'){filter=e.target.value;document.getElementById('dev-results').innerHTML=masResults(document.getElementById('dev-search').value)}else if(e.target.id==='dev-phrase'){phrase=Number(e.target.value);replaceTas()}});
document.addEventListener('click',e=>{let b=e.target.closest('[data-dev]');if(!b||b.disabled)return;let a=b.dataset.dev;
if(['morning','evening'].includes(a)){session=a;render();return}
if(['salah','free'].includes(a)){mode=a;render();return}
if(a==='az-reset'){if(confirm('আজকের এই তালিকার গণনা মুছে ফেলবেন?')){save(azKey(),{});render()}return}
if(a==='az-plus'||a==='az-minus'){let d=azList().find(x=>x.id===b.dataset.id);if(!d)return;let c=counts();c[d.id]=Math.max(0,Math.min(d.count||1,curCount(d,c)+(a==='az-plus'?1:-1)));save(azKey(),c);let card=b.closest('[data-dev-card]');let tmp=document.createElement('div');tmp.innerHTML=duaCard(d,true);card.querySelector('.dev-track').innerHTML=tmp.querySelector('.dev-track').innerHTML;document.getElementById('az-status').textContent=azStatus();return}
if(a.startsWith('tas-')){let c=tasCount();if(a==='tas-reset'&&!confirm('এই গণনা শূন্য করবেন?'))return;save(tk(),a==='tas-reset'?0:Math.max(0,Math.min(mode==='salah'?100:999999,c+(a==='tas-plus'?1:-1))));replaceTas()}
});
return {home,page};
})();
