/* Local browser speech synthesis. Voice availability depends on device. */
window.SELLNarration=(()=>{
 const ms={
 architecture:'Selamat datang ke Makmal Hidup Tenaga Lestari UniKL BMI. Model ini berdasarkan lukisan reka bentuk. Perhatikan bumbung fotovolta, fasad suria bercetak, menara tangga berkaca dan teres terbuka. Pilih sistem untuk meneroka cara bangunan menjimatkan tenaga.',
 solar:'Kanopi fotovolta terangkat menjana elektrik arus terus daripada cahaya matahari. Penyongsang menukar elektrik arus terus kepada arus ulang alik untuk beban bangunan. Kapasiti reka bentuk kanopi ialah 167.6 kilowatt puncak. Kanopi juga memberi teduhan. Gunakan pelaras sinaran suria untuk melihat anggaran kuasa ideal. Animasi bukan ukuran sebenar.',
 facade:'Fasad fotovolta bercetak berfungsi sebagai papan tanda dan penjana tenaga. Kapasiti reka bentuk ialah 4.5 kilowatt puncak, dengan luas reka bentuk 45 meter persegi. Sinaran, orientasi dan teduhan mempengaruhi pengeluaran kuasa. Gunakan pelaras sinaran untuk menganggarkan kuasa arus terus ideal.',
 daylight:'Cahaya siang memasuki ruang melalui tingkap. Rak cahaya membantu menghalakan cahaya ke siling dan lebih jauh ke ruang dalaman. Teduhan luar mengurangkan pancaran suria langsung, dan berpotensi mengurangkan beban penyejukan. Anak panah adalah ilustrasi, bukan simulasi pencahayaan atau haba.',
 xray:'Sistem penyejukan papak terma menggunakan air sejuk yang beredar melalui paip tertanam. Haba daripada ruang berpindah ke papak yang lebih sejuk melalui radiasi dan perolakan. Air balik yang lebih panas membawa haba ke loji penyejukan. Kedudukan paip dan aliran yang ditunjukkan hanyalah ilustrasi.',
 ventilation:'Kanopi tinggi melindungi teres atas daripada pancaran matahari langsung. Ruang udara di bawah kanopi membenarkan udara luar bergerak. Arah dan kelajuan aliran sebenar bergantung pada angin dan keadaan persekitaran. Anak panah menunjukkan konsep pengudaraan.',
 exploded:'Gunakan pelaras untuk memisahkan lapisan fungsi bangunan. Lihat kanopi fotovolta, kekuda keluli, loji penyejukan, teres, papak, makmal dan fasad. Putar model untuk melihat setiap lapisan. Tetapkan pelaras kepada sifar untuk memasang semula bangunan. Ini bukan urutan pembinaan.',
 performance:'Sasaran tenaga sifar bersih menggabungkan penjimatan tenaga dengan penjanaan tenaga boleh baharu. Jumlah kapasiti fotovolta reka bentuk ialah 181 kilowatt puncak. Anggaran penjanaan ialah 220 megawatt jam setahun dan penggunaan ialah 106 megawatt jam setahun. Perbezaan reka bentuk ialah 114 megawatt jam setahun. Angka ini bukan data meter sebenar atau eksport elektrik.'
 };
 let mode,english='',lang='en',speaking=false,token=0;
 const $=id=>document.getElementById(id);
 function stop(){token++;speaking=false;if(window.speechSynthesis)window.speechSynthesis.cancel();if($('listen')){$('listen').textContent='▶ Listen';$('listen').setAttribute('aria-pressed','false')}}
 function transcript(){return lang==='ms'?ms[mode]:english}
 function sync(){if($('narration-transcript'))$('narration-transcript').textContent=transcript()||''}
 function setMode(k,f){stop();mode=k;english=[f.description,...f.steps,f.evidence].join(' ');sync();if($('narration-status'))$('narration-status').textContent=''}
 function init(){if(!$('language'))return;try{lang=localStorage.getItem('sellLang')==='ms'?'ms':'en'}catch{}$('language').value=lang;
 $('language').onchange=()=>{stop();lang=$('language').value;try{localStorage.setItem('sellLang',lang)}catch{}sync();$('narration-status').textContent=''};
 $('listen').onclick=()=>{if(speaking){stop();return}const synth=window.speechSynthesis,utt=window.SpeechSynthesisUtterance;if(!synth||!utt){$('narration-status').textContent='Speech unavailable. Read the transcript.';$('voice-text').open=true;return}
 const voices=synth.getVoices().filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);const voice=voices.find(v=>v.localService)||voices[0];if(!voice){$('narration-status').textContent=lang==='ms'?'Suara Bahasa Melayu tidak tersedia. Baca transkrip atau pasang suara pada peranti.':'English voice unavailable. Read the transcript or enable a device voice.';$('voice-text').open=true;return}
 const u=new utt(transcript());u.lang=voice.lang;u.voice=voice;u.rate=.92;const t=++token;speaking=true;$('listen').textContent='■ Stop';$('listen').setAttribute('aria-pressed','true');$('narration-status').textContent='Playing narration…';u.onend=()=>{if(t===token){stop();$('narration-status').textContent=''}};u.onerror=()=>{if(t===token){stop();$('narration-status').textContent='Playback unavailable. Read the transcript.';$('voice-text').open=true}};synth.speak(u)};
 if(window.speechSynthesis)window.speechSynthesis.getVoices();window.addEventListener('pagehide',stop);sync()
 }
 document.addEventListener('DOMContentLoaded',init);return{setMode,stop}
})();
