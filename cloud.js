(()=>{
 const base='https://agririsk-doctor.martin-shabu-halal.workers.dev';
 const status=$('cloudState'),out=$('cloudReply'),button=$('cloudAsk'),password=$('farmPass');
 const messages={access:'รหัสฟาร์มไม่ถูกต้อง',setup:'ยังไม่ได้ตั้งค่าคีย์และรหัสฟาร์มบน Cloudflare',rate:'ถึงอัตราคำขอที่กำหนด กรุณารอสักครู่',quota:'ตรวจเครดิต API และวงเงินโปรเจกต์',key:'ตรวจคีย์ที่ตั้งไว้ใน Cloudflare',size:'ภาพใหญ่เกินไป ลองเลือกภาพใหม่',provider:'AI ยังไม่ส่งผลที่อ่านได้ ลองใหม่ภายหลัง'};
 let ready=false,busy=false;
 function sync(){button.disabled=!ready||!snapshot||busy}
 async function check(){
 try{
 const r=await fetch(base+'/status',{cache:'no-store',signal:AbortSignal.timeout(9000)});
 ready=r.ok&&(await r.json()).ready===true;
 status.textContent=ready?'เชื่อมต่อ Cloudflare แล้ว · ตรวจใบก่อน แล้วกรอกรหัสฟาร์มเพื่อส่งภาพและข้อมูลประกอบให้ AI':'เชื่อมต่อ Cloudflare แล้ว · รอเจ้าของฟาร์มตั้งค่าคีย์และรหัสเข้าใช้';
 }catch{ready=false;status.textContent='ยังติดต่อ Cloudflare ไม่ได้ ใช้การตรวจบนอุปกรณ์ได้ตามปกติ'}
 sync()
 }
 new MutationObserver(sync).observe($('guide'),{childList:true});
 window.addEventListener('focus',()=>{if(!ready&&!busy)check()});
 check();
 button.onclick=async()=>{
 if(!snapshot||busy)return;
 const pass=password.value.trim();
 if(!/^[!-~]{24,100}$/.test(pass)||pass.startsWith('sk-')){password.value='';out.textContent='ใช้รหัสฟาร์มที่ตั้งไว้เท่านั้น ห้ามกรอก API Key';return}
 const img=$('preview'),c=document.createElement('canvas'),s=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
 c.width=Math.max(1,Math.round(img.naturalWidth*s));c.height=Math.max(1,Math.round(img.naturalHeight*s));
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const context=[snapshot,$('focus').value,$('boxes').textContent,$('finding').textContent].join('\n').slice(0,1800);
 if(!confirm('ส่งภาพใบที่ย่อแล้วและข้อมูลด้านล่างผ่าน Cloudflare ไปยัง OpenAI API หรือไม่ มีค่าใช้จ่ายตามการใช้งาน\n\n'+context))return;
 let succeeded=false;busy=true;sync();password.value='';
 const lock=['photo','inspect','plant','focus','describe','attach','saveReport'].map($);
 const states=lock.map(el=>el.disabled);lock.forEach(el=>el.disabled=true);
 out.textContent='กำลังตรวจภาพและข้อมูลที่เลือก…';
 try{
 const r=await fetch(base+'/doctor',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pass},body:JSON.stringify({image:c.toDataURL('image/jpeg',.84),context}),signal:AbortSignal.timeout(55000)});
 const result=await r.json();
 if(!r.ok){out.textContent=messages[result.error]||'ไม่สามารถประมวลผลคำขอนี้ได้';return}
 const labels={observed:'สิ่งที่เห็น',cause:'สาเหตุที่ควรตรวจ',sensor:'ข้อมูลแปลง',now:'ตอนนี้',day:'ภายใน 24 ชั่วโมง',follow:'ติดตาม 48–72 ชั่วโมง',confirm:'ตรวจยืนยัน'};
 succeeded=true;out.textContent='AI Module · ผลคัดกรองเบื้องต้น\n\n'+Object.entries(labels).map(([k,v])=>v+'\n'+result[k]).join('\n\n')
 }catch{out.textContent='การเชื่อมต่อขัดข้องหรือหมดเวลา ยังไม่ทราบผลการวิเคราะห์'}
 finally{showResult("cloudReply",!succeeded);busy=false;lock.forEach((el,i)=>el.disabled=states[i]);sync()}
 }
})();
