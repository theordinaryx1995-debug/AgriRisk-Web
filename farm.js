const $=id=>document.getElementById(id),icon=name=>'<i data-lucide="'+name+'"></i>';
const metrics=[
 ['m','ความชื้นดิน','%','droplets','#5cdeff'],
 ['st','อุณหภูมิดิน','°C','thermometer','#ffae69'],
 ['h','ความชื้นอากาศ','%','cloud-rain','#6fe3ad'],
 ['ec','ค่าการนำไฟฟ้า','µS/cm','zap','#bc9aff'],
 ['t','อุณหภูมิอากาศ','°C','sun','#dc7836']
];
let data={rows:[]},selected=0,choice=localStorage.agririskMode||'real',unavailable=false,ai=false;
const time=ts=>new Date(ts*1000).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});
const fmt=(v,k)=>v==null?'—':v.toFixed(k==='ec'?0:1);
function sample(now){
 return Array.from({length:289},(_,i)=>{
 const wave=(a,b)=>Math.sin(i/a+b)+.35*Math.sin(i/2+b)+.14*Math.cos(i*2);
 return {ts:now-(288-i)*300,m:65+wave(11,1)*6,st:26+wave(16,2)*2,h:73+wave(13,3)*7,ec:1250+wave(19,4)*90,t:30+wave(20,2)*3};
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
 $('stamp').textContent=demo?'ข้อมูลจำลอง • ไม่บันทึกลงประวัติ':last?'วัดล่าสุด '+new Date(last.ts*1000).toLocaleString('th-TH'):'ยังไม่มีข้อมูลใน 24 ชั่วโมง';
 $('cards').innerHTML=metrics.slice(0,4).map(([k,title,u,ic,c],i)=>`<button data-index="${i}" aria-pressed="${i===selected}" class="card ${i===selected?'selected':''}" style="--c:${c}"><div class="label"><span class="ico">${icon(ic)}</span>${title}</div><div class="value">${fmt(cur?.[k],k)} <span>${u}</span></div>${graph(rows,metrics[i],now,true)}</button>`).join('');
 const [k,title,u,,c]=metrics[selected];
 $('legend').innerHTML=`<b style="background:${c}"></b>${title} (${u}) · ${demo?'ตัวอย่าง':'T-01'}`;
 $('chart').innerHTML=graph(rows,metrics[selected],now,false);
 $('system').innerHTML=[['radio','Smart Probe',data.live?'รับข้อมูลสด':data.offline?'ออฟไลน์':'รอข้อมูล'],['database','ประวัติ 24 ชม.',unavailable?'ขาดการเชื่อมต่อ':data.rows.length.toLocaleString()+' รายการ'],['wifi','MQTT',data.broker?'เชื่อมต่อแล้ว':'กำลังเชื่อมต่อ'],['thermometer','อุณหภูมิอากาศ'+(demo?' (ตัวอย่าง)':''),fmt(cur?.t,'t')+' °C']].map(([ic,n,v])=>'<div>'+icon(ic)+n+'<strong>'+v+'</strong></div>').join('');
 $('notice').textContent=unavailable?'ติดต่อเซิร์ฟเวอร์ไม่ได้':(data.broker?'เชื่อมต่อ MQTT แล้ว':'กำลังรอการเชื่อมต่อ MQTT')+' · '+(data.issue||(data.live?'มีข้อมูลสด':'ยังไม่มีข้อมูลสด'));
 $('history').innerHTML=data.rows.length?'<table><tr><th>เวลาวัด</th>'+metrics.map(m=>'<th>'+m[1]+' ('+m[2]+')</th>').join('')+'</tr>'+data.rows.slice(-5).reverse().map(r=>'<tr><td>'+new Date(r.ts*1000).toLocaleString('th-TH')+'</td>'+metrics.map(([key])=>'<td>'+fmt(r[key],key)+'</td>').join('')+'</tr>').join('')+'</table>':unavailable?'ติดต่อเซิร์ฟเวอร์ไม่ได้':'ยังไม่มีค่าจากหัววัดใน 24 ชั่วโมงที่ผ่านมา';
 lucide.createIcons();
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
 data.rows=data.rows.filter(r=>r.ts>=now()-86400&&r.ts<=now()+10);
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
 const r={ts:v.ts,m:soil?range(v.m,0,100):null,st:soil?range(v.st,-40,100):null,ec:soil?range(v.ec,0,65535):null,t:range(v.t,-40,85),h:range(v.h,0,100)};
 if([r.m,r.st,r.ec,r.t,r.h].every(x=>x===null))return;
 if(!packet.retain)data.offline=false;
 data.rows.push(r);data.rows.sort((a,b)=>a.ts-b.ts);update();
 try{localStorage.setItem(cache,JSON.stringify(data.rows))}catch{data.issue='พื้นที่บันทึกในเบราว์เซอร์เต็ม'}
});
$('csv').onclick=e=>{
 e.preventDefault();
 const content=['unix_seconds,soil_percent,soil_C,EC_uS_cm,air_C,humidity_percent',...data.rows.map(r=>[r.ts,r.m,r.st,r.ec,r.t,r.h].join(','))].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/csv'}));a.download='Smart-Probe.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
update();setInterval(update,5000);window.onresize=update;
