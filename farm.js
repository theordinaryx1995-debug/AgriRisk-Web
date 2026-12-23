const $=id=>document.getElementById(id),icon=name=>'<i data-lucide="'+name+'"></i>';
const metrics=[
 ['m','ความชื้นดิน','%','droplets','#5cdeff'],
 ['st','อุณหภูมิดิน','°C','thermometer','#ffae69'],
 ['ec','ค่าการนำไฟฟ้า','µS/cm','zap','#bc9aff'],
];
let data={rows:[]},selected=0,choice=localStorage.agririskMode||'real',unavailable=false,ai=false;
const time=ts=>new Date(ts*1000).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});
const fmt=(v,k)=>v==null?'—':v.toFixed(k==='ec'?0:1);
function sample(now){
 return Array.from({length:289},(_,i)=>{
 const wave=(a,b)=>Math.sin(i/a+b)+.35*Math.sin(i/2+b)+.14*Math.cos(i*2);
 return {ts:now-(288-i)*300,m:65+wave(11,1)*6,st:26+wave(16,2)*2,ec:1250+wave(19,4)*90};
 });
}
function graph(rows,metric,now,mini){
 const [k,,unit,,color]=metric,w=mini?110:Math.max(260,$('chart').clientWidth),h=mini?46:215;
 const span=+$('hours').value*3600,start=now-span;
 const vals=rows.map(r=>r[k]).filter(Number.isFinite);
 if(!vals.length)return mini?'':'<button id="empty" onclick="document.getElementById(&quot;source&quot;).click()">'+icon('chart-no-axes-combined')+'ไม่มีข้อมูลในช่วงนี้ · เลือกแหล่งข้อมูล</button>';
 const lo=Math.min(...vals),hi=Math.max(...vals),pad=Math.max((hi-lo)*.15,1);
 const l=mini?1:45,r=mini?1:22,top=mini?1:12,b=mini?1:32;
 const x=t=>l+(t-start)/span*(w-l-r),y=v=>top+(hi+pad-v)/(hi-lo+2*pad)*(h-top-b);
 let s='',path='',prev=null,id='fade'+k+mini;
 if(!mini)for(let i=0;i<=4;i++){
 const v=lo-pad+(hi-lo+2*pad)*i/4,t=start+span*i/4;
 s+=`<path d="M${l} ${y(v)}H${w-r}" stroke="#294054" stroke-dasharray="4 4"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end">${+v.toFixed(1)}</text><text x="${x(t)}" y="210" text-anchor="middle">${time(t)}</text>`;
 }
 let first,last;
 function finish(){
 if(!path)return;
 s+=`<path d="${path}L${last} ${h-b}H${first}Z" fill="url(#${id})"/><path d="${path}" stroke="${color}" stroke-width="${mini?2:2.6}" fill="none" stroke-linejoin="round"/>`;
 path='';
 }
 for(const row of rows){
 if(row[k]==null||prev&&row.ts-prev.ts>(showDemo()?310:60))finish();
 if(row[k]==null)continue;
 const px=x(row.ts),py=y(row[k]);
 if(!path)first=px;
 path+=(path?'L':'M')+px+' '+py;last=px;prev=row;
 }
 finish();
 if(prev)s+=`<circle cx="${last}" cy="${y(prev[k])}" r="${mini?2:4}" fill="${color}"/>`;
 return `<svg class="${mini?'mini':''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" fill="#95adbb" font-size="11"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".23"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${s}</svg>`;
}
const showDemo=()=>choice==='demo'||(!choice&&!data.rows.length);
function render(){
 const now=Math.floor(Date.now()/1000),demo=showDemo(),last=data.rows.at(-1);
 const rows=(demo?sample(now):data.rows).filter(r=>r.ts>=now-+$('hours').value*3600);
 const cur=demo?rows.at(-1):data.live?last:null;
 $('network').textContent=data.broker?'MQTT เชื่อมต่อแล้ว':'MQTT รอเชื่อมต่อ';$('network').classList.toggle('online',!!data.broker);
 $('today').textContent=new Date().toLocaleDateString('th-TH',{dateStyle:'full'});
 $('summary').textContent='แปลง T-01  ·  กรีนโอ๊ค  ·  '+(demo?'กำลังแสดงข้อมูลตัวอย่าง':data.live?'กำลังรับข้อมูลจากหัววัด':'ไม่มีข้อมูลสดจากหัววัด');
 $('tag').textContent=demo?'ข้อมูลตัวอย่าง':data.live?'ข้อมูลสด':'รอข้อมูล';
 $('mode').textContent=demo?'โหมดตัวอย่าง':'Smart Probe · T-01';
 $('stamp').textContent=demo?'ข้อมูลจำลอง • ไม่บันทึกลงประวัติ':last&&last.ts>=now-86400?'วัดล่าสุด '+new Date(last.ts*1000).toLocaleString('th-TH'):'ยังไม่มีข้อมูลใน 24 ชั่วโมง';
 $('cards').innerHTML=metrics.map(([k,title,u,ic,c],i)=>`<button data-index="${i}" aria-pressed="${i===selected}" class="card ${i===selected?'selected':''}" style="--c:${c}"><div class="label"><span class="ico">${icon(ic)}</span>${title}</div><div class="value">${fmt(cur?.[k],k)} <span>${u}</span></div>${graph(rows,metrics[i],now,true)}</button>`).join('');
 const [k,title,u,,c]=metrics[selected];
 $('legend').innerHTML=`<b style="background:${c}"></b>${title} (${u}) · ${demo?'ตัวอย่าง':'T-01'}`;
 $('chart').innerHTML=graph(rows,metrics[selected],now,false);
 $('system').innerHTML=[['radio','Smart Probe',data.live?'รับข้อมูลสด':data.offline?'ออฟไลน์':'รอข้อมูล'],['database','ประวัติ 7 วัน',unavailable?'ขาดการเชื่อมต่อ':data.rows.length.toLocaleString()+' รายการ'],['wifi','MQTT',data.broker?'เชื่อมต่อแล้ว':'กำลังเชื่อมต่อ']].map(([ic,n,v])=>'<div>'+icon(ic)+n+'<strong>'+v+'</strong></div>').join('');
 $('notice').textContent=unavailable?'ติดต่อเซิร์ฟเวอร์ไม่ได้':(data.broker?'เชื่อมต่อ MQTT แล้ว':'กำลังรอการเชื่อมต่อ MQTT')+' · '+(data.issue||(data.live?'มีข้อมูลสด':'ยังไม่มีข้อมูลสด'));
 $('history').innerHTML=data.rows.length?'<table><tr><th>เวลาวัด</th>'+metrics.map(m=>'<th>'+m[1]+' ('+m[2]+')</th>').join('')+'</tr>'+data.rows.slice(-5).reverse().map(r=>'<tr><td>'+new Date(r.ts*1000).toLocaleString('th-TH')+'</td>'+metrics.map(([key])=>'<td>'+fmt(r[key],key)+'</td>').join('')+'</tr>').join('')+'</table>':unavailable?'ติดต่อเซิร์ฟเวอร์ไม่ได้':'ยังไม่มีค่าจากหัววัดใน 7 วันที่ผ่านมา';
 fieldTools(cur,rows,demo);lucide.createIcons();
}
$('cards').onclick=e=>{const btn=e.target.closest('button');if(btn){selected=+btn.dataset.index;render();$('cards').children[selected].focus({preventScroll:true})}};
$('hours').onchange=render;
for(const id of ['source','bell','details'])$(id).onclick=()=>$('dialog').showModal();
$('closeBtn').onclick=()=>$('dialog').close();
for(const id of ['real','demo'])$(id).onclick=()=>{choice=localStorage.agririskMode=id;$('dialog').close();render()};

const topic='ppsfarm/hx7q2/probe1', cache='agririsk:'+topic;
const now=()=>Math.floor(Date.now()/1000);
try{const saved=JSON.parse(localStorage.getItem(cache));if(Array.isArray(saved))data.rows=saved}catch{}
function update(){
 data.rows=data.rows.filter(r=>[r.m,r.st,r.ec,r.n,r.p,r.k].some(Number.isFinite)&&r.ts>=now()-604800&&r.ts<=now()+10);
 const last=data.rows.at(-1);
 data.live=!!(data.broker&&!data.offline&&last&&now()-last.ts<60);
 render();
}
const client=mqtt.connect('wss://broker.hivemq.com:8884/mqtt',{reconnectPeriod:5000,connectTimeout:12000,keepalive:30});
client.on('connect',()=>client.subscribe([topic,topic+'/status'],(err,g)=>{
 data.broker=!err&&g?.length===2&&g.every(v=>v.qos<128);update()
}));
client.on('close',()=>{data.broker=false;update()});
client.on('error',()=>{data.broker=false;update()});
client.on('message',(name,buf,packet)=>{
 if(name===topic+'/status'){data.offline=buf.toString()==='offline';update();return}
 if(name!==topic||buf.length>2048)return;
 let v;try{v=JSON.parse(buf.toString())}catch{return}
 if(!Number.isSafeInteger(v?.ts)||v.ts<now()-90||v.ts>now()+10||data.rows.some(r=>r.ts===v.ts))return;
 const range=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max?x:null;
 const soil=v.ok===true;
 const r={...Object.fromEntries(["n","p","k"].map(k=>[k,soil&&v.npkOk!==false?range(v[k],0,65535):null])),ts:v.ts,m:soil?range(v.m,0,100):null,st:soil?range(v.st,-40,100):null,ec:soil?range(v.ec,0,65535):null};
 if([r.m,r.st,r.ec,r.n,r.p,r.k].every(x=>x===null))return;
 if(!packet.retain)data.offline=false;
 data.rows.push(r);data.rows.sort((a,b)=>a.ts-b.ts);update();
 try{localStorage.setItem(cache,JSON.stringify(data.rows))}catch{data.issue='พื้นที่บันทึกในเบราว์เซอร์เต็ม'}
});
$('csv').onclick=e=>{
 e.preventDefault();
 const content=['unix_seconds,soil_percent,soil_C,EC_uS_cm,N_mgkg,P_mgkg,K_mgkg',...data.rows.map(r=>[r.ts,r.m,r.st,r.ec,r.n,r.p,r.k].join(','))].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/csv'}));a.download='Smart-Probe.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};

let limits=JSON.parse(localStorage.fieldLimits||'[45]');
const keys=['low'];
keys.forEach((k,i)=>$(k).value=limits[i]);
$('limits').onsubmit=e=>{
 e.preventDefault();limits=keys.map(k=>+$(k).value);localStorage.fieldLimits=JSON.stringify(limits);
 $('limits').parentElement.open=false;render()
};
const nutrientPreview=new WeakMap();
function renderNutrients(cur,demo){
 const panel=$('nutrientPanel');
 panel.hidden=demo||!Number.isFinite(cur?.m)||cur.m<0||cur.m>100;
 const wait=$('npkWait');
 if(wait){
  wait.hidden=!panel.hidden;
  $('npkWaitText').textContent=demo?'โหมดตัวอย่างแสดงเฉพาะค่าดินหลัก เลือก Smart Probe เพื่อดู NPK เมื่อมีข้อมูลสด':'รอค่าความชื้นดินสดจาก Smart Probe เพื่อแสดง NPK';
 }
 const keys=['n','p','k'];
 const measured=!panel.hidden&&cur.m>0&&keys.some(k=>Number.isFinite(cur[k]));
 let values={};
 if(!panel.hidden){
  if(cur.m===0) values={n:0,p:0,k:0};
  else if(measured) values=cur;
  else {
   // Keep the preview stable across redraws of the same MQTT sample.
   if(!nutrientPreview.has(cur)){
    // Lettuce preview only: above 20 nitrate-N, within medium Olsen P and exchangeable K.
    // https://www.cdfa.ca.gov/is/ffldrs/frep/FertilizationGuidelines/Lettuce.html
    const jitter=base=>base+Math.floor(Math.random()*11)-5;
    nutrientPreview.set(cur,{n:jitter(26),p:jitter(50),k:jitter(125)});
   }
   values=nutrientPreview.get(cur);
  }
 }
 $('npkSource').hidden=!measured;
 $('npkSource').textContent=measured?'หัววัด · MQTT':'';
 $('npkHeading').textContent=!panel.hidden&&!measured&&cur.m>0?'ธาตุอาหารในดิน · NPK (จำลอง)':'ธาตุอาหารในดิน · NPK';
 for(const k of keys){
  $(k+'Value').textContent=values[k]==null?'—':values[k]+' mg/kg';
 }
 $('npkNote').hidden=!measured;
 $('npkNote').textContent=measured?'แสดงเฉพาะค่าที่หัววัดส่งมา':'';
}
function fieldTools(cur,rows,demo){
 renderNutrients(cur,demo);
 const flags=[];
 if(cur?.m!=null&&cur.m<limits[0])flags.push('ดินแห้ง ตรวจความชื้นบริเวณรากและทางเดินน้ำ');
 const missing=!Number.isFinite(cur?.m);
 const state=!cur?'ออฟไลน์ / รอข้อมูล':flags.length?'แจ้งเตือน':missing?'ควรตรวจ':'ปกติ';
 $('level').textContent=(demo?'ตัวอย่าง · ':'')+state;
 $('level').style.color=!cur?'#a8bccb':flags.length?'#ff9188':missing?'#ffcc74':'#bcf866';
 $('reason').textContent=!cur?'ยังประเมินไม่ได้ ตรวจไฟเลี้ยงหัววัดและสัญญาณ Wi-Fi':flags.concat(missing?['ไม่มีค่าความชื้นดิน']:[]).join(' • ')||'ความชื้นดินไม่ต่ำกว่าเกณฑ์ที่ตั้งไว้';
 const [k,title,u]=metrics[selected],v=rows.map(r=>r[k]).filter(Number.isFinite);
 $('stats').textContent=(demo?'ตัวอย่าง':'MQTT')+' · '+title+' · '+$('hours').value+' ชม.\n'+(v.length?'ต่ำสุด '+fmt(Math.min(...v),k)+' / สูงสุด '+fmt(Math.max(...v),k)+' '+u+' · '+(v.length>1?'เปลี่ยนแปลง '+fmt(v.at(-1)-v[0],k)+' '+u:'มีค่าเดียว'):'ยังไม่มีค่าที่วัดได้');
 $('review').disabled=!v.length
}
$('photo').onchange=()=>{
 clearReport();const img=$('preview'),file=$('photo').files[0];
 URL.revokeObjectURL(img.src);img.hidden=true;$('extra').textContent='';$('describe').disabled=true;$('inspect').disabled=true;$('finding').textContent='';
 if(!file)return;
 img.onload=()=>{img.hidden=false;$('describe').disabled=false;$('inspect').disabled=false;$('finding').textContent=leafColors()};
 img.onerror=()=>$('finding').textContent='เปิดภาพไม่ได้ กรุณาเลือกภาพใหม่';
 img.src=URL.createObjectURL(file)
};
async function analyzeLeafOrTrend(leaf){
 const out=$(leaf?'extra':'answer'),button=$(leaf?'describe':'review'),stats=$('stats').textContent;
 const options={expectedInputs:[{type:'text',languages:['en']},...(leaf?[{type:'image'}]:[])],expectedOutputs:[{type:'text',languages:['en']}]};
 let model;button.disabled=true;if(leaf){$('photo').disabled=true;$('inspect').disabled=true}out.textContent='กำลังตรวจสอบ AI บนอุปกรณ์…';
 try{
 if(!window.LanguageModel||await LanguageModel.availability(options)==='unavailable')throw Error();
 model=await LanguageModel.create(options);
 const content=leaf?[{type:'text',value:'Describe visible lettuce leaf symptoms, uncertainty and follow-up checks. No definitive diagnosis. '+$('focus').value+' '+snapshot},{type:'image',value:$('preview')}]:[{type:'text',value:'Suggest field checks for this lettuce sensor range and change. No diagnosis. '+stats}];
 out.textContent=(leaf?'':stats+'\n')+await model.prompt([{role:'user',content}])
 }catch{out.textContent=(leaf?leafColors()+'\n':'')+'AI บนอุปกรณ์ไม่พร้อมใช้งานในเบราว์เซอร์นี้ ยังไม่มีผลวิเคราะห์'}
 finally{showResult(leaf?"extra":"answer",out.textContent.includes("ไม่พร้อมใช้งาน"));model?.destroy();button.disabled=false;if(leaf){$("photo").disabled=false;$("inspect").disabled=false}}
}
$('review').onclick=()=>analyzeLeafOrTrend(false);
$('describe').onclick=()=>analyzeLeafOrTrend(true);
update();setInterval(update,5000);window.onresize=update;
function leafColors(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=180;
 const ctx=canvas.getContext('2d');ctx.drawImage($('preview'),0,0,180,180);
 const px=ctx.getImageData(0,0,180,180).data;
 let yellow=0,brown=0;
 for(let i=0;i<px.length;i+=4){
 const [r,g,b]=px.subarray(i,i+3);
 if(r>120&&g>100&&b<g*.67&&Math.abs(r-g)<55)yellow++;
 else if(r>65&&r<200&&r>g*1.2&&g>b*1.15)brown++
 }
 return 'สัดส่วนสีโดยประมาณทั้งภาพรวมพื้นหลัง · เหลือง '+(yellow/324).toFixed(1)+'% · น้ำตาล '+(brown/324).toFixed(1)+'%\nคำนวณจากสีพิกเซลเท่านั้น ไม่ใช่ผลวินิจฉัยโรค'
}
let lettuceSession;
async function startLettuce(){
 if(!window.ort)await new Promise((resolve,reject)=>{
 const js=document.createElement('script');js.src='ort.wasm.min.js';js.onload=resolve;js.onerror=reject;document.head.append(js)
 });
 ort.env.wasm.numThreads=1;
 ort.env.wasm.wasmPaths=new URL('./',location.href).href;
 return ort.InferenceSession.create('lettuce-v1.onnx',{executionProviders:['wasm']})
}
$('inspect').onclick=()=>screenLeaf(false);
async function screenLeaf(forCloud){
 clearReport();const out=$('finding');$('plant').disabled=$('attach').disabled=true;
 for(const id of ['inspect','photo','describe'])$(id).disabled=true;
 out.textContent='กำลังโหลดและวิเคราะห์ภาพในเครื่อง…';
 try{
 const model=await(lettuceSession??=startLettuce());
 const c=document.createElement('canvas');c.width=c.height=224;
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage($('preview'),0,0,224,224);
 const pixels=ctx.getImageData(0,0,224,224).data,n=224*224,x=new Float32Array(n*3);
 for(let i=0;i<n;i++)for(let ch=0;ch<3;ch++)x[i+n*ch]=pixels[4*i+ch]/255;
 const result=await model.run({[model.inputNames[0]]:new ort.Tensor('float32',x,[1,3,224,224])});
 const labels=['คล้ายอาการจากแบคทีเรีย','คล้ายอาการจากเชื้อรา','คล้ายใบปกติ','คล้ายรอยแมลงทำลาย','คล้ายวัชพืช Shepherd’s purse'];
 const scores=Array.from(result[model.outputNames[0]].data,(v,i)=>[v,labels[i]]).sort((a,b)=>b[0]-a[0]);
 if(scores.length!==5||!scores.every(([v])=>Number.isFinite(v)))throw Error();
 out.textContent='MobileNetV2 · คะแนน 3 กลุ่มแรก\n'+scores.slice(0,3).map(([v,name])=>name+' '+(v*100).toFixed(1)+'%').join('\n')+'\nคะแนนไม่ยืนยันโรค โมเดลไม่มีคลาส INSV, Pythium หรืออาการบวมน้ำ และอาจจัดภาพเหล่านี้ผิดกลุ่ม\n\n'+leafColors()
 await finishReport(scores);
 }catch(e){lettuceSession=null;out.textContent='เกิดข้อผิดพลาดในการโหลดหรือรันโมเดล ลองเชื่อมต่ออินเทอร์เน็ตแล้วกดอีกครั้ง\n'+leafColors()}
 finally{if(!forCloud||!snapshot)showResult('finding',!snapshot);$('plant').disabled=$('attach').disabled=false;for(const id of ['inspect','photo','describe'])$(id).disabled=false}
};
let detectionContext='',snapshot='',detector,weights,topGroup;
const modelCache='agririsk-vision-v1',modelPath='./user-lettuce-yolo11.onnx';
async function loadWeights(file){
 if(!file)return;
 const bytes=await file.arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!=='b57a7e91d74cf5afe11634fbeb4a1a83fe7ad394375a01c34b0e9c34375a41cb')throw Error();
 weights=bytes;$('loaded').textContent='MobileNetV2 + YOLO11n · พร้อมตรวจภาพ';
}
if(window.caches)caches.open(modelCache).then(c=>c.match(modelPath)).then(loadWeights).catch(()=>{});
$('attach').onchange=async()=>{
 const f=$('attach').files[0];if(!f)return;
 try{if(f.size>15000000)throw Error();await loadWeights(f)}
 catch{$('loaded').textContent='ไฟล์ไม่ตรงกับ YOLO11n ของโครงการ · ยังใช้โมเดลเดิม';return}
 try{await (await caches.open(modelCache)).put(modelPath,new Response(weights))}catch{$('loaded').textContent+=' · ใช้ได้เฉพาะรอบนี้'}
};
function clearReport(){
 for(const k of ['finding','extra','cloudReply'])$('open-'+k).hidden=true;
 $('cloudReply').textContent='';snapshot='';$('guide').textContent=$('boxes').textContent=$('extra').textContent='';$('saveReport').disabled=$('overlay').hidden=true;
 $('sourceInfo').textContent=$('plant').selectedIndex===1?'แนบเฉพาะ MQTT สดจาก T-01 เมื่อมีข้อมูล':'ตรวจเฉพาะภาพ · ไม่แนบค่าเซนเซอร์';
}
$('plant').onchange=()=>{clearReport();if(!$('preview').hidden)$('finding').textContent=leafColors()};clearReport();
function overlap(a,b){
 const area=r=>r.w*r.h;
 const cross=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 return cross/(area(a)+area(b)-cross)
}
async function detect(){
 const m=await(detector??=ort.InferenceSession.create(weights.slice(0),{executionProviders:['wasm']}));
 const c=$('overlay'),ctx=c.getContext('2d'),img=$('preview'),scale=640/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 ctx.fillStyle='#727272';ctx.fillRect(0,0,640,640);ctx.drawImage(img,(640-w)/2,(640-h)/2,w,h);
 const n=640*640,d=ctx.getImageData(0,0,640,640).data,input=new Float32Array(3*n);
 for(let i=0;i<n;i++)for(let k=0;k<3;k++)input[k*n+i]=d[i*4+k]/255;
 const pred=(await m.run({[m.inputNames[0]]:new ort.Tensor('float32',input,[1,3,640,640])}))[m.outputNames[0]];
 const v=pred.data,N=pred.dims[2],all=[],keep=[],names=['แบคทีเรีย','ราน้ำค้าง','ราแป้ง','เซปทอเรีย','ไวรัส','เหี่ยวหรือใบไหม้','ใบปกติ'];
 for(let i=0;i<N;i++){
 let k=0;for(let j=1;j<7;j++)if(v[(4+j)*N+i]>v[(4+k)*N+i])k=j;
 const score=v[(4+k)*N+i],w=v[2*N+i],h=v[3*N+i];
 if(score>=.35)all.push({k,score,w,h,x:v[i]-w/2,y:v[N+i]-h/2})
 }
 for(const r of all.sort((a,b)=>b.score-a.score)){
 if(keep.some(b=>b.k===r.k&&overlap(r,b)>.45))continue;
 keep.push(r);ctx.strokeStyle=ctx.fillStyle=r.k===6?'#bdf76c':'#ffba56';ctx.lineWidth=4;ctx.strokeRect(r.x,r.y,r.w,r.h);
 ctx.font='bold 22px sans-serif';ctx.fillRect(Math.max(0,r.x),Math.max(0,r.y),34,30);ctx.fillStyle='#081523';ctx.fillText(keep.length,Math.max(0,r.x)+4,Math.max(0,r.y)+23);
 if(keep.length===15)break
 }
 const pct=z=>Math.round(100*Math.min(1,Math.max(0,z)));
 detectionContext='YOLO11n กรอบ [ซ้าย,บน,ขวา,ล่าง] เป็น % จากมุมซ้ายบนภาพจริง เกณฑ์ 35%: '+(keep.slice(0,8).map(r=>names[r.k]+' '+Math.round(r.score*100)+'% ['+[pct((r.x-(640-w)/2)/w),pct((r.y-(640-h)/2)/h),pct((r.x+r.w-(640-w)/2)/w),pct((r.y+r.h-(640-h)/2)/h)].join(',')+']').join('; ')||'ไม่มีกรอบผ่านเกณฑ์');
 c.hidden=false;
 $('boxes').textContent='YOLO11n · เกณฑ์ 35%\n'+(keep.map((r,i)=>(i+1)+'. คล้าย'+names[r.k]+' '+Math.round(100*r.score)+'%').join('\n')||'ไม่มีกรอบผ่านเกณฑ์ ยังสรุปว่าใบปกติไม่ได้');
}
async function finishReport(scores){
 topGroup=scores[0][1];const row=data.rows.at(-1);
 const live=$('plant').selectedIndex===1&&!showDemo()&&data.live&&row&&now()-row.ts<60;
 snapshot=$('plant').value+' · '+new Date().toLocaleString('th-TH')+'\n'+(live?'MQTT '+time(row.ts)+' · '+metrics.filter(([k])=>Number.isFinite(row[k])).map(([k,title,u])=>title+' '+fmt(row[k],k)+u).join(' · '):$('plant').selectedIndex===1?'ไม่มีข้อมูลสดที่ใช้ได้ · ตรวจเฉพาะภาพ':'ตรวจเฉพาะภาพ');
 if(weights)try{await detect()}catch{detectionContext='YOLO11n ทำงานไม่สำเร็จ';detector=null;$('boxes').textContent='YOLO11n ไม่พร้อม · ใช้ผล MobileNetV2 เท่านั้น'}
 guide();$('saveReport').disabled=false
}
function guide(){
 if(!snapshot)return;
 const initial=topGroup.includes('แมลง')?'ตรวจใต้ใบ รอยกัด และตัวแมลงด้วยแว่นขยาย':topGroup.includes('ปกติ')?'เทียบใบที่มีอาการกับใบข้างเคียง ภาพเดียวไม่ยืนยันว่าต้นปกติ':topGroup.includes('วัชพืช')?'ตรวจชนิดพืชและถ่ายใบเป้าหมายให้เต็มกรอบ':'ตรวจขอบรอยและใต้ใบ ถ่ายภาพสองด้านก่อนสรุปสาเหตุ';
 const advice=[initial,'ตรวจทางน้ำและบันทึกการให้ปุ๋ย เทียบความชื้นและ EC กับเกณฑ์ของแปลงก่อนปรับ','นับต้นที่มีอาการและทำเครื่องหมายจุดที่พบ ภาพเดียวไม่ยืนยันการแพร่กระจาย','ถ่ายทั้งต้น ใต้ใบ และขอบแผลในแสงธรรมชาติ วางไม้บรรทัดข้างรอยเพื่อเทียบขนาด'];
 $('guide').textContent=snapshot+'\n\nแผนตรวจเบื้องต้นจากกฎ\nตอนนี้ · '+advice[$('focus').selectedIndex]+'\nภายใน 24 ชม. · จดตำแหน่งและจำนวนใบที่มีอาการ\n48–72 ชม. · ถ่ายมุมเดิมแล้วเทียบขนาดรอย ถ้าลุกลามเร็วให้ปรึกษานักวิชาการทันที'
}
$('focus').onchange=()=>{$('open-extra').hidden=$('open-cloudReply').hidden=true;$('cloudReply').textContent='';$('extra').textContent='';guide()};
$('saveReport').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+['guide','boxes','finding','extra','cloudReply'].map(id=>$(id).textContent).join('\n\n')],{type:'text/plain;charset=utf-8'}));a.download='Plant-Doctor-'+now()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function showResult(key,failed=false){
 const modal=$('resultModal'),body=$('resultBody'),opener=$('open-'+key);
 const source={finding:'PLANT DOCTOR  /  ONNX',cloudReply:'AI MODULE  /  CLOUD',extra:'AI MODULE  /  DEVICE',answer:'FIELD ANALYSIS'}[key];
 const titles={finding:'ผลตรวจสุขภาพใบ',cloudReply:'ผลวิเคราะห์จาก AI',extra:'คำอธิบายเพิ่มเติม',answer:'แนวโน้มแปลง'};
 opener.hidden=false;opener.textContent=failed?'ดูสาเหตุอีกครั้ง':'ดูผลอีกครั้ง';
 opener.onclick=()=>showResult(key,failed);
 if(document.querySelector('dialog[open]'))return;
 $('resultTitle').textContent=failed?'วิเคราะห์ไม่สำเร็จ':titles[key];
 $('resultSource').textContent=source;
 modal.classList.toggle('failed',failed);body.replaceChildren();
 function block(title,text){
 if(!text)return;
 const box=document.createElement('section'),p=document.createElement('p');
 if(title){const h=document.createElement('h3');h.textContent=title;box.append(h)}
 p.textContent=text;box.append(p);body.append(box)
 }
 if(failed)block('สถานะการตรวจ',$(key).textContent);
 else if(key==='cloudReply'){
 block('ข้อมูลที่ใช้',snapshot);
 for(const part of $(key).textContent.split('\n\n').slice(1)){
 const [label,...lines]=part.split('\n');block(lines.length?label:'',lines.join('\n')||label)
 }
 }else if(key==='finding'){
 block('ข้อมูลที่ใช้',snapshot);
 const canvas=$('overlay');
 if(!canvas.hidden){
 const picture=document.createElement('img');picture.src=canvas.toDataURL();picture.alt='ตำแหน่งที่ตรวจพบจาก YOLO11n';body.append(picture);
 block('ตำแหน่งที่ตรวจพบ',$('boxes').textContent)
 }
 const [scores,colors]=$('finding').textContent.split('\n\n');
 block('ผลคัดกรอง',scores);block('แผนติดตาม',$('guide').textContent.slice(snapshot.length).trim());block('การวิเคราะห์สี',colors)
 }else block('',$(key).textContent);
 $('exportResult').hidden=failed||key==='answer'||!snapshot;
 modal.showModal();body.scrollTop=0;
}
$('exportResult').onclick=()=>$('saveReport').click();
for(const id of ['dismissResult','doneResult'])$(id).onclick=()=>$('resultModal').close();
$('resultModal').onclick=e=>{
 const r=e.currentTarget.getBoundingClientRect();
 if(e.target===e.currentTarget&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))e.currentTarget.close()
};
