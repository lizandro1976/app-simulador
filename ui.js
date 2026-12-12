'use strict';
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=c=>'R$ '+fmt.format(c/100);
const key='app-simulador-v1';
const specs=[['Retirada mensal (R$)',0,20000,50],['Prazo (anos)',1,100,1],['Inflação anual (%)',0,20,.01],['Rendimento líquido mensal (%)',-1,3,.01]];
let values=[0,3000,15,4.75,.85],points=[],frame;
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved?.values?.length===5 && saved.values.every(Number.isFinite)){
  values=saved.values;
  $('adjust').checked=saved.adjust;
 }
}catch{$('local').textContent='Armazenamento indisponível'}
function parse(text){
 text=text.trim();
 if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text)) text=text.replaceAll('.','');
 return /^-?\d+([.,]\d{1,2})?$/.test(text)?Number(text.replace(',','.')):NaN;
}
function format(i){
 const el=i?$('v'+i):$('balance');
 el.value=i===2?values[i]:!i&&!values[i]?'':fmt.format(values[i]);
}
function bind(el,i){
 format(i);
 el.onfocus=()=>el.select();
 el.onkeydown=e=>{if(e.key==='Enter')el.blur()};
 el.oninput=()=>update();
 el.onblur=()=>{if(el.getAttribute('aria-invalid')!=='true')format(i)};
}
bind($('balance'),0);
specs.forEach(([label,min,max,step],j)=>{
 const i=j+1,block=document.createElement('div');
 block.innerHTML='<div class="row"><label for="v'+i+'">'+label+'</label><div class="controls"><button aria-label="Diminuir '+label+'">−</button><input autocomplete="off" inputmode="decimal" id="v'+i+'"><button aria-label="Aumentar '+label+'">+</button></div></div><input type="range" aria-label="'+label+'" id="r'+i+'" min="'+min+'" max="'+max+'" step="'+step+'">';
 $('fields').append(block);
 bind($('v'+i),i);
 const change=v=>{values[i]=Math.round(v*100)/100;format(i);update()};
 $('r'+i).oninput=e=>change(+e.target.value);
 block.querySelectorAll('button').forEach((btn,k)=>{
  const shift=()=>change(Math.min(+$('r'+i).max,Math.max(min,values[i]+(k?step:-step))));
  let timer,repeat;
  function stop(){clearTimeout(timer);clearInterval(repeat)}
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);shift();timer=setTimeout(()=>repeat=setInterval(shift,100),450)};
  btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=stop;
  btn.onclick=e=>{if(!e.detail)shift()};
 });
});
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const month=$('month');
function update(){
 let error='';
 const next=values.map((_,i)=>{
  const el=i?$('v'+i):$('balance'),n=parse(el.value);
  const valid=Number.isFinite(n)&&n>=[.01,0,1,0,-1][i]&&n<=[1e12,1e10,100,20,3][i]&&(i!==2||Number.isInteger(n));
  el.setAttribute('aria-invalid',String(!valid));
  if(!valid&&!error)error=i?['','Confira a retirada.','Prazo de 1 a 100 anos inteiros.','Inflação de 0 a 20%.','Rendimento de −1 a 3%.'][i]:'Informe um saldo positivo para simular.';
  return n;
 });
 for(let i=1;i<=4;i++){
  if(i===1)$('r1').max=Math.max(20000,Math.round((next[0]||0)/5000)*100,Math.ceil((next[1]||0)/50)*50);
  if(Number.isFinite(next[i])) $('r'+i).value=next[i];
 }
 $('error').textContent=error;
 $('results').hidden=!!error;
 if(error){$('goal').textContent='—';$('margin').textContent='';points=[];return}
 values=next;
 const adjust=$('adjust').checked;
 try{localStorage.setItem(key,JSON.stringify({values,adjust}))}catch{$('local').textContent='Não foi possível salvar neste aparelho'}
 const args=values.map((n,i)=>i<2?Math.round(n*100):n);
 const goal=target(args,adjust),diff=args[1]-goal;
 $('goal').textContent=goal===null?'Perda real mesmo sem retiradas':money(goal)+'/mês';
 $('margin').textContent=goal===null?'':diff===0?'Retirada na meta':money(Math.abs(diff))+(diff>0?' acima':' abaixo')+' da meta';
 const result=simulate(args,adjust);
 points=result.points;
 month.max=points.length-1;month.value=month.max;
 $('status').textContent=result.end===null?'Saldo positivo após '+args[2]+(args[2]===1?' ano':' anos'):'Saldo esgotado em '+duration(result.end);
 $('nom').textContent=money(points.at(-1)[0]);
 $('real').textContent=money(points.at(-1)[1]);
 redraw();
}
function duration(m){return Math.floor(m/12)+'a '+m%12+'m'}
function redraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
function draw(){
 if(!points.length)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio||1;
 canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);
 const idx=+month.value,last=points.length-1,peak=Math.max(...points.map(p=>p[0]));
 const x=i=>10+(w-20)*i/last,y=v=>14+(h-42)*(1-v/peak);
 ctx.lineCap='round';ctx.lineJoin='round';ctx.font='12px system-ui';
 for(let k=0;k<=4;k++){
  ctx.fillStyle='#e7efed';ctx.fillRect(10,y(peak*k/4),w-20,1)
 }
 const ticks=Math.min(4,last/12);
 for(let k=0;k<=ticks;k++){
  const year=Math.round(k*last/12/ticks);
  ctx.fillStyle='#526967';ctx.textAlign=k===0?'left':k===ticks?'right':'center';
  ctx.fillText(year+'a',x(year*12),h-6);
 }
 ctx.fillStyle='#8ca9a4';ctx.fillRect(x(idx),10,1,h-35);
 ['#3156c9','#00785c'].forEach((color,j)=>{
  ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=3;ctx.beginPath();
  points.forEach((p,i)=>ctx.lineTo(x(i),y(p[j])));ctx.stroke();
  ctx.beginPath();ctx.arc(x(idx),y(points[idx][j]),4.5,0,2*Math.PI);ctx.fill();
 });
 $('read').innerHTML='<b>'+duration(idx)+'</b>'+['Saldo nominal','Em reais de hoje','Retirada mensal'].map((label,i)=>'<div class="row"><span>'+label+'</span><b>'+money(points[idx][i])+'</b></div>').join('');
}
function inspect(e){
 const rect=canvas.getBoundingClientRect();
 month.value=Math.round((e.clientX-rect.left-10)/(rect.width-20)*(points.length-1));redraw();
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);inspect(e)};
canvas.onpointermove=e=>{if(e.buttons||e.pointerType==='mouse')inspect(e)};
month.oninput=redraw;
window.addEventListener('resize',redraw);
$('adjust').onchange=update;
update();
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='Disponível offline').catch(()=>$('offline').textContent='Offline indisponível');
}
