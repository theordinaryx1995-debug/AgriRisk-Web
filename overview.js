(()=>{
const el=id=>document.getElementById(id);
const nav=document.querySelector('.jump'),hero=el('overview'),grid=document.querySelector('.grid'),tools=document.querySelector('.tools');
nav.firstElementChild.insertAdjacentHTML('afterend','<a href="#sensors"><i data-lucide="activity"></i>เซนเซอร์</a>');
const links=[...nav.querySelectorAll('a')];
hero.insertAdjacentHTML('afterend',`<div id="panorama">
<section class="box plot"><div class="row"><h2>ผังฟาร์ม <small>มุมสูง · แผนผังจำลอง</small></h2><button id="moveNode">ย้ายจุด</button></div>
<div id="field" aria-label="แผนผังตำแหน่งโหนด"><span class="north">↑ N</span></div>
<div class="row nodeInfo"><div><b id="nodeName"></b><small id="nodeState"></small></div><a href="#sensors" id="nodeDetail">ดูเซนเซอร์ →</a></div></section>
<section class="box weather"><div class="row"><h2>อากาศวันนี้</h2><button id="choosePlace" aria-label="ตั้งพิกัดอากาศ"><i data-lucide="map-pin"></i><span id="place"></span></button></div>
<div id="weatherBody" aria-live="polite"></div><div class="row"><small><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo ↗</a> · <span id="observed"></span></small><button id="reloadWx" aria-label="โหลดอากาศใหม่"><i data-lucide="refresh-cw"></i></button></div></section></div>
<dialog id="placeDialog"><form id="placeForm"><h2>พิกัดสำหรับพยากรณ์อากาศ</h2><p>ค่าเริ่มต้นเป็นจุดตัวอย่างในชลบุรี พิกัดที่เลือกจะส่งให้ Open-Meteo เพื่อโหลดอากาศ และบันทึกไว้ในเบราว์เซอร์นี้</p><label>ละติจูด<input id="lat" type="number" step="any" min="-90" max="90" required></label><label>ลองจิจูด<input id="lon" type="number" step="any" min="-180" max="180" required></label><p id="geoHint"></p><button type="button" id="locate">ใช้ตำแหน่งของฉัน</button><button type="button" id="resetPlace">จุดตัวอย่าง</button><div class="row"><button id="cancelPlace" type="button">ยกเลิก</button><button class="primary">บันทึก</button></div></form></dialog>`);
const soilTitle=el('cards').previousElementSibling;
function route(){
 const key=links.some(a=>a.hash===location.hash)?location.hash.slice(1):'overview';
 const home=key==='overview',sensor=key==='sensors';
 document.body.dataset.page=key;
 for(const link of links)if(link.hash==='#'+key)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 const toggle=(item,on)=>item.classList.toggle('offpage',!on);
 toggle(hero,home||sensor);toggle(el('panorama'),home);toggle(soilTitle,home||sensor);toggle(el('cards'),home||sensor);
 toggle(el('nutrientPanel'),sensor);toggle(grid,sensor);toggle(tools,key==='analysis');
 for(const id of ['risk','doctor','passport','records'])toggle(el(id),key===id);
 hero.querySelector('h1').textContent=home?'ภาพรวมฟาร์ม':'ข้อมูลเซนเซอร์';
 const current=nav.querySelector('[aria-current]');nav.scrollLeft=current.offsetLeft-nav.offsetLeft-14;requestAnimationFrame(()=>window.scrollTo(0,0))
}
window.addEventListener('hashchange',route);route();
el('cards').addEventListener('click',e=>{if(e.target.closest('button')&&document.body.dataset.page==='overview')location.hash='sensors'});
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{alert('ไม่สามารถบันทึกบนอุปกรณ์นี้ได้')}};
const field=el('field'),names=['กรีนโอ๊ค','เรดโอ๊ค','คอส','โรงเรือนเพาะกล้า'];
const points=read('farmMapV1',[[24,32],[64,32],[28,76],[70,74]]);
let active=0,moving=false;
const pins=names.map((name,i)=>{
 const b=document.createElement('button');b.className='pin';b.textContent='T-0'+(i+1);b.title=name;b.setAttribute('aria-label',b.textContent+' '+name);
 b.onclick=e=>{e.stopPropagation();active=i;moving=false;paint()};field.append(b);return b
});
function paint(){
 pins.forEach((b,i)=>{b.style.left=points[i][0]+'%';b.style.top=points[i][1]+'%';b.setAttribute('aria-pressed',active===i)});
 field.classList.toggle('moving',moving);el('moveNode').textContent=moving?'ยกเลิก':'ย้ายจุด';
 el('nodeName').textContent=pins[active].textContent+'  ·  '+names[active];el('nodeDetail').hidden=active!==0;
 el('nodeState').textContent=moving?'แตะตำแหน่งใหม่บนผังเพื่อบันทึก':active?'จุดวางแผน · ยังไม่มีหัววัด':'Smart Probe · '+el('tag').textContent
}
new MutationObserver(paint).observe(el('tag'),{childList:true});
el('moveNode').onclick=()=>{moving=!moving;paint()};
field.onclick=e=>{if(!moving)return;let r=field.getBoundingClientRect(),x=Math.min(89,Math.max(11,(e.clientX-r.left)*100/r.width)),y=Math.min(90,Math.max(10,(e.clientY-r.top)*100/r.height));
 if(points.some(([a,b],i)=>i!==active&&Math.abs(x-a)<21&&Math.abs(y-b)<17)){el('nodeState').textContent='ใกล้จุดอื่นเกินไป กรุณาเลือกใหม่';return}
 points[active]=[x,y];save('farmMapV1',points);moving=false;paint()};paint();
const defaultPos=[13.36,100.98],dlg=el('placeDialog');
let pos=read('farmWeatherV1',defaultPos),controller;
function fill([a,b]){el('lat').value=a;el('lon').value=b}
el('choosePlace').onclick=()=>{fill(pos);el('geoHint').textContent='';dlg.showModal()};
el('cancelPlace').onclick=()=>dlg.close();
el('resetPlace').onclick=()=>fill(defaultPos);
el('locate').onclick=()=>{if(!navigator.geolocation){el('geoHint').textContent='กรุณากรอกพิกัดเอง';return}el('geoHint').textContent='กำลังระบุตำแหน่ง…';navigator.geolocation.getCurrentPosition(r=>{fill([r.coords.latitude.toFixed(4),r.coords.longitude.toFixed(4)]);el('geoHint').textContent='ตรวจพิกัดก่อนบันทึก'},()=>el('geoHint').textContent='หาตำแหน่งไม่ได้ กรุณากรอกพิกัดเอง',{timeout:10000})};
el('placeForm').onsubmit=e=>{e.preventDefault();pos=[+el('lat').value,+el('lon').value];save('farmWeatherV1',pos);dlg.close();weather()};
const num=(v,u)=>Number.isFinite(v)?v.toFixed(1).replace(/\.0$/,'')+u:'—';
async function weather(){
 controller?.abort();const ctl=controller=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 el('place').textContent=String(pos)===String(defaultPos)?'ชลบุรี · ตัวอย่าง':pos.map(x=>x.toFixed(3)).join(', ');
 const box=el('weatherBody');box.textContent='กำลังโหลดพยากรณ์…';el('observed').textContent='รอข้อมูล';
 const q=new URLSearchParams({latitude:pos[0],longitude:pos[1],timezone:'Asia/Bangkok',forecast_days:1,current:'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day',daily:'rain_sum,precipitation_probability_max,et0_fao_evapotranspiration,temperature_2m_max,temperature_2m_min'});
 try{
 const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:ctl.signal});if(!r.ok)throw Error();
 const {current:c,daily:d}=await r.json();if(controller!==ctl)return;
 const code=c.weather_code,ic=code>=95?'cloud-lightning':code>=51?'cloud-rain':code>=45?'cloud-fog':code>1?'cloud':c.is_day?'sun':'moon';
 const vals=[['droplets','ความชื้นอากาศ',num(c.relative_humidity_2m,'%')],['wind','ลม',num(c.wind_speed_10m,' กม./ชม.')],['cloud-rain','ฝนคาดการณ์วันนี้',num(d.rain_sum[0],' มม.')],['umbrella','โอกาสฝนสูงสุด',num(d.precipitation_probability_max[0],'%')],['waves','การคายระเหยอ้างอิง ET₀',num(d.et0_fao_evapotranspiration[0],' มม./วัน')]];
 box.innerHTML='<div class="wxBig">'+icon(ic)+num(c.temperature_2m,'°C')+'<small>ต่ำ '+num(d.temperature_2m_min[0],'°')+' / สูง '+num(d.temperature_2m_max[0],'°')+'</small></div>'+vals.map(([i,k,v])=>'<div class="wxLine">'+icon(i)+k+'<b>'+v+'</b></div>').join('');
 el('observed').textContent=c.time.slice(8,10)+'/'+c.time.slice(5,7)+' '+c.time.slice(11)+' น. ไทย';lucide.createIcons()
 }catch{if(controller===ctl){box.textContent='โหลดอากาศไม่ได้ ตรวจเครือข่ายแล้วกดรีเฟรช';el('observed').textContent='ไม่มีข้อมูล'}}finally{clearTimeout(timer)}
}
el('reloadWx').onclick=weather;weather();setInterval(()=>{if(!document.hidden)weather()},900000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)weather()});lucide.createIcons()
})();
