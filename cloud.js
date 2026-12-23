(()=>{
 const base='https://agririsk-doctor.martin-shabu-halal.workers.dev';
 const status=$('cloudState'),out=$('cloudReply'),button=$('cloudAsk');
 const messages={budget:'ตรวจสอบโควตาไม่ได้ กรุณาลองใหม่',daily:"ครบโควตาวันนี้แล้ว ยังตรวจภาพบนอุปกรณ์ได้",access:'เครื่องนี้ยังไม่ได้รับสิทธิ์ใช้งาน AI ออนไลน์',setup:'ยังไม่ได้ตั้งค่าสิทธิ์ใช้งาน AIบน Cloudflare',rate:'ถึงอัตราคำขอที่กำหนด กรุณารอสักครู่',quota:'ตรวจเครดิต API และวงเงินโปรเจกต์',key:'ตรวจคีย์ที่ตั้งไว้ใน Cloudflare',size:'ภาพใหญ่เกินไป ลองเลือกภาพใหม่',provider:'AI ยังไม่ส่งผลที่อ่านได้ ลองใหม่ภายหลัง'};
 let resetTimer;
 let ready=false,busy=false;
 function sync(){button.disabled=!ready||$('preview').hidden||$('inspect').disabled||busy}
 async function check(){
 try{
 const r=await fetch(base+'/status',{cache:'no-store',signal:AbortSignal.timeout(9000)});
 const state=await r.json();
 ready=r.ok&&state.ready===true&&state.publicAccess===true&&state.remaining>0;
 status.textContent=ready?'เลือกภาพแล้วกดยืนยันก่อนส่ง · วันนี้เหลือ '+state.remaining+' จาก '+state.limit+' ครั้งสำหรับทุกคน ใช้ได้เพิ่มตอนเที่ยงคืนเวลาไทย':state.remaining===0?'ครบโควตารวมวันนี้แล้ว ใช้ได้อีกครั้งตอนเที่ยงคืนเวลาไทย ยังตรวจภาพบนเครื่องได้':'AI ออนไลน์ยังไม่พร้อม ตรวจภาพบนเครื่องได้ตามปกติ';
 clearTimeout(resetTimer);
 if(state.resetAt)resetTimer=setTimeout(check,Math.max(60000,state.resetAt-Date.now()+1500));
 }catch{ready=false;status.textContent='ยังติดต่อ Cloudflare ไม่ได้ ใช้การตรวจบนอุปกรณ์ได้ตามปกติ'}
 sync()
 }
 new MutationObserver(sync).observe($('inspect'),{attributes:true,attributeFilter:['disabled']});
 window.addEventListener('focus',()=>{if(!busy)check()});
 check();
 button.onclick=async()=>{
 if(!ready||$('preview').hidden||busy)return;
 busy=true;sync();button.textContent='กำลังตรวจโรคจากภาพ…';
 try{await screenLeaf(true)}finally{busy=false;button.textContent='ตรวจโรคและถาม AI';sync()}
 if(!snapshot)return;
 const img=$('preview'),c=document.createElement('canvas'),s=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
 c.width=Math.max(1,Math.round(img.naturalWidth*s));c.height=Math.max(1,Math.round(img.naturalHeight*s));
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const context=['คำถามหลัก: ผักในภาพน่าจะเป็นโรคอะไร หรือเป็นอาการที่ไม่ใช่โรคติดเชื้อ?',snapshot,'เน้น: '+$('focus').value,detectionContext,$('finding').textContent].join('\n').slice(0,1800);
 if(!confirm('ส่งภาพใบที่ย่อแล้วและข้อมูลด้านล่างผ่าน Cloudflare ไปยัง OpenAI API หรือไม่ ใช้โควตารวม 1 ครั้ง เจ้าของระบบรับผิดชอบค่าใช้จ่าย\n\n'+context))return;
 let succeeded=false;busy=true;sync();
 const lock=['photo','inspect','plant','focus','describe','attach','saveReport'].map($);
 const states=lock.map(el=>el.disabled);lock.forEach(el=>el.disabled=true);
 out.textContent='กำลังตรวจภาพและข้อมูลที่เลือก…';
 try{
 const r=await fetch(base+'/doctor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:c.toDataURL('image/jpeg',.84),context}),signal:AbortSignal.timeout(55000)});
 const result=await r.json();
 if(!r.ok){out.textContent=messages[result.error]||'ไม่สามารถประมวลผลคำขอนี้ได้';return}
 const labels={cause:'สงสัยโรคอะไร',observed:'อาการและหลักฐานจากภาพ',sensor:'ข้อมูลแปลง',now:'ตอนนี้',day:'ภายใน 24 ชั่วโมง',follow:'ติดตาม 48–72 ชั่วโมง',confirm:'ตรวจยืนยัน'};
 succeeded=true;out.textContent='AI Module · ผลคัดกรองเบื้องต้น\n\n'+Object.entries(labels).map(([k,v])=>v+'\n'+result[k]).join('\n\n')
 }catch{out.textContent='การเชื่อมต่อขัดข้องหรือหมดเวลา ยังไม่ทราบผลการวิเคราะห์'}
 finally{showResult("cloudReply",!succeeded);busy=false;lock.forEach((el,i)=>el.disabled=states[i]);sync();check()}
 }
})();
