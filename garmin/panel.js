const $=id=>document.getElementById(id);
const fmt=(n,d=0)=>n==null?'—':new Intl.NumberFormat('es-ES',{maximumFractionDigits:d}).format(n);
const unit=(n,u,d=0)=>n==null?'—':fmt(n,d)+' '+u;
const time=n=>{if(n==null)return '—';const m=Math.round(n/60);return m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min'};
const exactTime=n=>{if(n==null)return '—';const s=Math.round(n);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map((x,i)=>i?String(x).padStart(2,'0'):x).join(':')};
const months=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const ORDER=['Carrera','Ciclismo','Natación','Fuerza','Multideporte','Transiciones','Otros'];
const stats=(records,skipLegs=false)=>{
 const a=skipLegs?records.filter(x=>x[7]===null):records;
 const sum=i=>{const values=a.map(x=>x[i]).filter(x=>x!==null);return values.length?values.reduce((p,c)=>p+c,0):null};
 const hr=a.filter(x=>x[6]>0&&x[3]>0);const denom=hr.reduce((p,x)=>p+x[3],0);
 return {count:a.length,km:sum(2),sec:sum(3),up:sum(4),kcal:sum(5),hr:denom?hr.reduce((p,x)=>p+x[6]*x[3],0)/denom:null};
};
const format={count:n=>fmt(n),km:n=>unit(n,'km',1),sec:time,up:n=>unit(n,'m'),kcal:n=>unit(n,'kcal'),hr:n=>unit(n,'ppm')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dist=(km,sport)=>sport==='Natación'?unit(km===null?null:km*1000,'m'):unit(km,'km',2);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let data,rows,years,page=0,expanded=null;
function renderRunning(){
 const byYear=new Map();
 for(const x of rows){
  if(x[1]!=='Carrera')continue;
  const y=Number(x[0][1].slice(0,4)), z=byYear.get(y)||{count:0,km:0,timedKm:0,sec:0};
  z.count++;if(x[2]>0){z.km+=x[2];if(x[3]>0){z.timedKm+=x[2];z.sec+=x[3]}}
  byYear.set(y,z);
 }
 const max=Math.max(1,...Array.from(byYear.values(),x=>x.km));
 $('runYears').innerHTML=years.map(y=>{
  const z=byYear.get(y),p=z?.timedKm?Math.round(z.sec/z.timedKm):null;
  const pace=p===null?'—':Math.floor(p/60)+':'+String(p%60).padStart(2,'0')+' min/km';
  const date=y===Number(data.asOf.slice(0,4))?' <small>Parcial</small>':'';
  return '<tr><th scope="row">'+y+date+'</th><td>'+fmt(z?.count||0)+'</td><td><span class="runBar" aria-hidden="true"><span style="width:'+(100*(z?.km||0)/max)+'%"></span></span><span>'+unit(z?.km||0,'km',1)+'</span></td><td>'+pace+'</td></tr>';
 }).join('');
}
function compute(){
 const y=$('year').value,s=$('sport').value;
 const allSport=rows.filter(x=>!s||x[1]===s);
 const filtered=allSport.filter(x=>!y||x[0][1].startsWith(y));
 return {y,s,allSport,filtered,avoid:!s};
}
const kpis=[['count','Actividades'],['km','Distancia'],['sec','Tiempo'],['up','Desnivel positivo'],['kcal','Calorías']];
function render(){
 const {y,s,allSport,filtered,avoid}=compute(),a=stats(filtered,avoid);
 $('status').textContent=(y||'Todos los años')+' · '+(s||'Todas las disciplinas')+(y===String(years[0])?' · hasta '+dateText(data.asOf):'');
 $('kpis').innerHTML=kpis.map(([k,label])=>'<div class="kpi"><strong>'+format[k](a[k])+'</strong><span>'+label+'</span></div>').join('');
 const metric=$('metric').value, labels=y?months:[...years].reverse();
 $('periodTitle').textContent=y?'Mes a mes en '+y:'Comparativa anual';
 const bars=labels.map((label,i)=>{
  const p=y?y+'-'+String(i+1).padStart(2,'0'):String(label);
  const x=stats(allSport.filter(r=>r[0][1].startsWith(p)),avoid);
  return [label,x[metric]];
 });
 const max=Math.max(1,...bars.map(x=>x[1]||0));
 $('plot').innerHTML=bars.map(([label,val])=>{
  const tag=y?'div':'button', attr=y?'':' type="button" data-year="'+label+'"';
  return '<'+tag+' class="bar" '+attr+'><span>'+label+'</span><span class="track" aria-hidden="true"><span class="fill" style="display:block;width:'+(100*(val||0)/max)+'%"></span></span><span class="value">'+format[metric](val)+'</span></'+tag+'>';
 }).join('');
 const byYear=rows.filter(x=>!y||x[0][1].startsWith(y));
 const mix=ORDER.map(label=>[label,byYear.filter(x=>x[1]===label).length]);
 const mixMax=Math.max(1,...mix.map(x=>x[1]));
 $('mix').innerHTML=mix.map(([label,val])=>'<button class="sport" type="button" data-sport="'+label+'" aria-pressed="'+(s===label)+'"><span>'+label+'</span><span>'+fmt(val)+'</span><span class="track" aria-hidden="true"><span class="fill" style="display:block;width:'+(100*val/mixMax)+'%"></span></span></button>').join('');
 $('yearRows').innerHTML=years.map(v=>{
  const x=stats(allSport.filter(r=>r[0][1].startsWith(String(v))),avoid);
  return '<tr class="'+(String(v)===y?'active':'')+'"><td><button class="yearButton" data-year="'+v+'" aria-pressed="'+(String(v)===y)+'">'+v+'</button></td>'+['count','km','sec','up','kcal','hr'].map(k=>'<td>'+format[k](x[k])+'</td>').join('')+'</tr>';
 }).join('');
 renderActivities();
}
function dateText(s){return s.slice(0,10).split('-').reverse().join('/')}
function renderActivities(){
 const {filtered}=compute(); const q=norm($('q').value.trim());
 const items=filtered.filter(x=>!q||norm([x[0][3],x[0][0],x[1]].join(' ')).includes(q));
 const size=20, np=Math.max(1,Math.ceil(items.length/size));page=Math.min(page,np-1);
 $('activities').innerHTML=items.slice(page*size,(page+1)*size).map((x,i)=>{
  const r=x[0], k=i+page*size, open=k===expanded;
  const detail=open?'<tr class="detailrow"><td colspan="6"><dl class="details">'+data.headers.map((h,j)=>r[j]&&r[j]!=='--'?'<div><dt>'+esc(h)+'</dt><dd>'+esc(r[j])+'</dd></div>':'').join('')+'</dl></td></tr>':'';
  return '<tr><td>'+dateText(r[1])+'</td><td><button class="detailButton" data-detail="'+k+'" aria-expanded="'+open+'">'+esc(r[3]||r[0])+'</button><small>'+esc(r[0])+(x[7]!==null?' · tramo':'')+'</small></td><td>'+dist(x[2],x[1])+'</td><td>'+exactTime(x[3])+'</td><td>'+format.up(x[4])+'</td><td>'+format.hr(x[6])+'</td></tr>'+detail;
 }).join('')||'<tr><td colspan="6">Sin actividades para estos filtros.</td></tr>';
 $('pages').innerHTML='<button data-page="-1" '+(page===0?'disabled':'')+'>Anterior</button><span>'+fmt(items.length)+' registros · '+(page+1)+' de '+np+'</span><button data-page="1" '+(page>=np-1?'disabled':'')+'>Siguiente</button>';
}
async function readArchive(path) {
 const response=await fetch(path);
 if(!response.ok)throw new Error('No se pudo descargar el archivo');
 const original=new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
 return original;
}
$('csvDownload').addEventListener('click',async e=>{
 if(!('DecompressionStream' in window))return;
 e.preventDefault();
 const link=e.currentTarget, label=link.textContent;
 if(link.dataset.loading==='true')return;
 link.dataset.loading='true';link.textContent='Preparando CSV…';
 try{
  const response=await readArchive(link.href);
  const bytes=await response.arrayBuffer();
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='garmin-actividades.csv';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
 }catch{window.location.assign(link.href)}
 finally{link.textContent=label;delete link.dataset.loading}
});
try{
 const response=await readArchive('./data.json.gz');
 data=await response.json();rows=data.rows;
 const available=rows.map(x=>Number(x[0][1].slice(0,4)));
 years=Array.from({length:Math.max(...available)-Math.min(...available)+1},(_,i)=>Math.max(...available)-i);
 $('coverage').textContent=fmt(rows.length)+' registros de Garmin · '+years.at(-1)+'–'+years[0]+' · corte '+dateText(data.asOf);
 $('method').textContent='Natación: Garmin exporta en metros; se convierten a kilómetros para los totales. Multideporte: '+fmt(rows.filter(x=>x[7]!==null).length)+' tramos asociados por sus horarios se excluyen del total general para evitar duplicados, pero se muestran en su disciplina y en el listado. La frecuencia cardiaca media anual se pondera por la duración con medición disponible.';
 $('year').insertAdjacentHTML('beforeend',years.map(y=>'<option>'+y+'</option>').join(''));
 $('sport').insertAdjacentHTML('beforeend',ORDER.map(s=>'<option>'+s+'</option>').join(''));
 for(const id of ['year','sport','metric'])$(id).addEventListener('change',()=>{page=0;expanded=null;render()});
 $('q').addEventListener('input',()=>{page=0;expanded=null;renderActivities()});
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.year||b.dataset.sport){
   const el=$(b.dataset.year?'year':'sport'),v=b.dataset.year||b.dataset.sport;
   el.value=el.value===v?'':v;page=0;expanded=null;render();
  } else if(b.dataset.detail!==undefined){
   expanded=expanded===Number(b.dataset.detail)?null:Number(b.dataset.detail);renderActivities();
   document.querySelector('[data-detail="'+b.dataset.detail+'"]')?.focus({preventScroll:true});
  } else if(b.dataset.page){page+=Number(b.dataset.page);expanded=null;renderActivities()}
 });
 renderRunning();render();
}catch(err){$('coverage').textContent='No se han podido cargar los datos. Vuelve a abrir la página.';console.error(err)}
