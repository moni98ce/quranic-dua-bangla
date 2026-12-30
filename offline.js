(() => {
  const label = document.getElementById('offline-label');
  const info = document.getElementById('offline-info');
  const retry = document.getElementById('offline-retry');
  const box = document.getElementById('offline-status');
  let ready = false, busy = false, failure = false, registration;
  function draw() {
    box.dataset.state = ready ? 'ready' : failure ? 'error' : 'waiting';
    label.textContent = ready ? (navigator.onLine ? 'অফলাইনে ব্যবহারের জন্য প্রস্তুত' : 'অফলাইন মোড চালু') : failure ? 'অফলাইন সুবিধা এখনও প্রস্তুত নয়' : 'অফলাইনের জন্য সংরক্ষণ করা হচ্ছে…';
    info.textContent = ready ? 'পূর্ণ কুরআন, বাংলা উচ্চারণ ও অর্থ, দোয়া, জিকির, ৯৯ নাম, ফন্ট, নামাজের গণনা, কিবলা, নামাজ শিক্ষা, জানাজা, রমজান, যাকাতের হিসাব, হজ-ওমরাহ ও শিশুদের শিক্ষা সংরক্ষিত। অডিও আলাদাভাবে সংরক্ষণ করুন।' : failure ? 'Chrome বা Safari-তে ইন্টারনেট দিয়ে খুলে আবার চেষ্টা করুন।' : 'প্রথমবার ইন্টারনেট সংযোগ রাখুন।';
    retry.hidden = busy || ready || !failure || !('serviceWorker' in navigator) || !navigator.onLine;
  }
  function ask(worker, type) {
    return new Promise((resolve,reject) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => {channel.port1.close(); reject(new Error('timeout'));}, 20000);
      channel.port1.onmessage = e => {clearTimeout(timer);channel.port1.close();resolve(e.data?.ready === true)};
      worker.postMessage({type}, [channel.port2]);
    });
  }
  async function prepare(repair=false) {
    if (busy) return;
    busy = true; failure = false; draw();
    try {
      if (!('serviceWorker' in navigator)) throw new Error('unsupported');
      registration = await navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'});
      const active = await Promise.race([navigator.serviceWorker.ready,new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 30000))]);
      ready = await ask(active.active, repair ? 'REPAIR_OFFLINE' : 'CHECK_OFFLINE');
      if (!ready && navigator.onLine && !repair) ready = await ask(active.active,'REPAIR_OFFLINE');
      failure = !ready;
    } catch {ready = false; failure = true;}
    finally {busy = false; draw();}
  }
  retry.addEventListener('click',() => prepare(true));
  window.addEventListener('online',() => {draw();if(!ready) prepare(true);});
  window.addEventListener('offline',draw);
  if ('serviceWorker' in navigator) { let hadController=!!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange',() => { if(hadController&&navigator.onLine){location.reload();return} hadController=true;if(!busy)prepare();}); }
  document.addEventListener('visibilitychange',() => {if(document.visibilityState === 'visible' && !busy) prepare();});
  prepare();
})();
