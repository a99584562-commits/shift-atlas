import {setLighting,selectPanorama,followSelection,updateNumber,trackGrid} from './motion.js';
import {createIcons, CalendarDays, Users, History, Building2, ChevronDown, ChevronLeft, ChevronRight,
  ArrowRightLeft, Download, Search, CheckCheck, X, ArrowRight, Clock3, CalendarCheck, MoveRight, LoaderCircle, Check, ChevronsUp} from 'lucide';
import {sites,roles,fields,staff,codes,monthName,daysOf,formatDate,fmt,pad,transfers,roleAt,sameRole,mark,parseMark,totals,write,key} from './model.js';

const $=id=>document.getElementById(id);
const icons={CalendarDays,Users,History,Building2,ChevronDown,ChevronLeft,ChevronRight,ArrowRightLeft,
  Download,Search,CheckCheck,X,ArrowRight,Clock3,CalendarCheck,MoveRight,LoaderCircle,Check,ChevronsUp};
const decorate=()=>createIcons({icons});
const glyph=name=>'<i data-lucide="'+name+'"></i>';
const tabs={sheet:'Табель рабочего времени',staff:'Сотрудники',history:'История переводов'};
let month='2026-10',site=0,part=1,tab='sheet';
let timer;
const roster=()=>staff.filter(person=>person.site===site);
const days=()=>daysOf(month);
const inMonth=event=>event.date.startsWith(month);
const visibleDays=()=>part===0?days():part===1?days().slice(0,15):days().slice(15);
const summary=person=>totals(days().map(date=>mark(person,date)));
// Centers of the portraits on the generated 6 × 7 contact sheet.
function avatar(person) {
  const x = [51,151,248,345,444,542][person.id%6];
  const y = [49,153,257,361,464,561,649][Math.floor(person.id/6)];
  return `<span aria-hidden="true" class="avatar" style="background-position:${(x-40)/511*100}% ${(y-40)/610*100}%"></span>`;
}
const peopleLabel=person=>avatar(person)+'<span><strong>'+person.name+'</strong><small>'+person.full+'</small></span>';
const option=(value,label)=>'<option value="'+value+'">'+label+'</option>';
function notify(message) {
  clearTimeout(timer);
  const host=$('drawer').open ? $('drawer') : document.body;
  host.append($('toast'));
  $('toast').textContent=message;
  $('toast').classList.add('show');
  timer=setTimeout(()=>$('toast').classList.remove('show'),3500);
}
function reportSave(saved) {
  if (!saved) {
    $('storage').textContent='Данные до закрытия страницы';
    notify('Хранилище браузера недоступно. Изменения действуют до закрытия страницы.');
  }
}
let unit='hours';
let daily=[];
function renderChart() {
  const values=daily.map(day=>day[unit]);
  const max=Math.max(1,...values);
  const title=(unit==='hours'?'Часы':'Смены')+' за '+monthName(month).toLowerCase();
  $('chart-title').textContent=title;
  updateNumber($('chart-value'),Math.round(values.reduce((sum,n)=>sum+n,0)*100)/100);
  const dates=days();
  $('bars').setAttribute('aria-label',title+' по дням');
  $('bars').innerHTML=values.map((value,i)=>{
    const day=new Date(dates[i]+'T12:00').getDay();
    return `<span class="${day===0||day===6?'rest':''}" data-index="${i}" style="--height:${value/max*100}%"></span>`;
  }).join('');
  $('ticks').innerHTML=[1,Math.ceil(values.length/2),values.length].map(n=>'<span>'+pad(n)+'</span>').join('');
  $('reading').hidden=true;
  renderTotals();
  for(const button of $('units').children) button.setAttribute('aria-pressed',String(button.dataset.unit===unit));
}
$('units').onclick=event=>{
  if(!event.target.dataset.unit) return;
  unit=event.target.dataset.unit;
  renderChart();
};
$('bars').onpointerover=event=>{
  const i=Number(event.target.dataset.index);
  if(!Number.isInteger(i)) return;
  const reading=$('reading');
  reading.textContent=formatDate(days()[i]).slice(0,5)+' · '+fmt(daily[i].hours)+' ч · смен '+daily[i].count;
  reading.hidden=false;
  const center=event.target.offsetLeft+event.target.offsetWidth/2;
  const edge=reading.offsetWidth/2;
  reading.style.left=Math.max(edge,Math.min(center,$('bars').clientWidth-edge))+'px';
};
$('bars').onpointerleave=()=>{ $('reading').hidden=true; };

function metrics() {
  const people=roster();
  daily=days().map(date=>totals(people.map(person=>mark(person,date))));
  renderChart();
}
function renderTotals() {
  const people=roster();
  const items=[
    ['users',people.length,'Сотрудники'],
    unit==='hours'
      ? ['calendar-check',daily.reduce((sum,day)=>sum+day.count,0),'Смены']
      : ['clock-3',daily.reduce((sum,day)=>sum+day.hours,0),'Часы'],
    ['arrow-right-left',people.flatMap(transfers).filter(inMonth).length,'Переводы']
  ];
  const container=$('totals');
  if (container.dataset.unit!==unit) {
    container.dataset.unit=unit;
    container.innerHTML=items.map(([icon,,title])=>
      `<div>${glyph(icon)}<span><small>${title}</small><strong></strong></span></div>`
    ).join('');
    decorate();
  }
  items.forEach(([,value],i)=>updateNumber(container.children[i].querySelector('strong'),Math.round(value*100)/100));
}
function cellClass(value) {
  return typeof value==='string' && value ? 'code c'+value : '';
}
function employee(person,last) {
  const events=transfers(person);
  const pos=roleAt(person,last,events);
  const moved=events.some(inMonth);
  return `<button class="person" data-person="${person.id}">${avatar(person)}<span><strong>${person.name}</strong><small>${pos.report}${moved?glyph('arrow-right-left'):''}</small></span></button>`;
}
function timesheet(people) {
  const dates=visibleDays();
  const weekdays=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
  const weekStart=date=>date!==dates[0] && new Date(date+'T12:00').getDay()===1 ? 'week-start' : '';
  const dayHeaders=dates.map(date=>{
    const d=new Date(date+'T12:00').getDay();
    return `<th data-column class="${weekStart(date)} ${d===6||d===0?'weekend':''}"><small>${weekdays[d]}</small>${date.slice(-2)}</th>`;
  }).join('');
  const lines=people.map(person=>{
    const events=transfers(person);
    const sum=summary(person);
    const cells=dates.map(date=>{
      const value=mark(person,date);
      const event=events.find(move=>move.date===date);
      const role=roleAt(person,date,events);
      const title=formatDate(date)+' · '+role.report+(event?' · Перевод':'');
      return `<td data-column class="${weekStart(date)} ${event?'moved':''}" title="${title}"><input type="text" class="entry ${cellClass(value)}" value="${typeof value==='number'?fmt(value):value}" placeholder="–" data-id="${person.id}" data-date="${date}" aria-label="${person.name}, ${title}" autocomplete="off" spellcheck="false"></td>`;
    }).join('');
    return `<tr><th scope="row">${employee(person,dates.at(-1))}</th>${cells}<td class="hours" data-hours="${person.id}">${fmt(sum.hours)}</td><td data-count="${person.id}">${sum.count}</td></tr>`;
  }).join('');
  return `<table class="times"><thead><tr><th>Сотрудник<small>Должность на ${dates.at(-1).slice(-2)}.${month.slice(-2)}</small></th>${dayHeaders}<th class="hours">Часы<small>месяц</small></th><th>Смены<small>месяц</small></th></tr></thead><tbody>${lines}</tbody></table>`;
}
function directory(people) {
  return '<div class="directory">'+people.map(person=>{
    const role=roleAt(person,days().at(-1));
    return `<article><button class="person" data-person="${person.id}">${peopleLabel(person)}</button>
      ${Object.entries(fields).map(([field,label])=>`<div><small>${label}</small>${role[field]}</div>`).join('')}
      <button class="link" data-move="${person.id}">Перевести ${glyph('arrow-right')}</button></article>`;
  }).join('')+'</div>';
}
function changeLine(person,event,prior,showName) {
  const changes=Object.entries(fields).filter(([field])=>prior[field]!==event[field]);
  return `<article class="change"><time datetime="${event.date}">${formatDate(event.date)}</time>
    ${showName?`<button class="person" data-person="${person.id}">${avatar(person)}<strong>${person.name}</strong></button>`:''}
    <div>${changes.map(([field,label])=>`<div><small>${label}</small><span><span class="before">${prior[field]}</span> ${glyph('move-right')} <b>${event[field]}</b></span></div>`).join('')}</div></article>`;
}
function history(people,all=false) {
  const rows=people.flatMap(person=>{
    const events=transfers(person);
    return events.map((event,i)=>({event,person,prior:events[i-1]??person.initial}));
  }).filter(({event})=>all||inMonth(event)).sort((a,b)=>b.event.date.localeCompare(a.event.date));
  return rows.length ? '<div class="timeline">'+rows.map(({event,person,prior})=>changeLine(person,event,prior,!all)).join('')+'</div>' :
    '<p class="empty">'+(all?'У сотрудника пока нет переводов.':'За этот месяц переводов нет.')+'</p>';
}
const resetGrid=trackGrid($('grid'));
function grid() {
  resetGrid();
  const query=$('q').value.trim().toLowerCase().replaceAll('ё','е');
  const people=roster().filter(p=>[p.full,p.name].some(name=>name.toLowerCase().replaceAll('ё','е').includes(query)));
  const display={sheet:timesheet,staff:directory,history};
  $('grid').innerHTML=people.length?display[tab](people):'<p class="empty">Сотрудники не найдены. <button class="link" id="clear">Сбросить поиск</button></p>';
  $('grid').scrollTo(0,0);
  $('note').textContent=tab==='sheet'?'Часы или код в ячейке. Tab — дальше, Esc — отмена.':
    tab==='staff'?'Должности на '+formatDate(days().at(-1)):'В карточке сотрудника доступна история за все месяцы.';
  decorate();
}
function render() {
  selectPanorama(site);
  $('site-name').textContent=sites[site].title;
  $('client').textContent=sites[site].client;
  for(const button of $('projects').children) button.setAttribute('aria-pressed',String(+button.dataset.project===site));
  $('month').textContent=monthName(month);
  $('page-title').textContent=tabs[tab];
  $('second').textContent='16–'+days().length;
  $('range').hidden=$('key').hidden=tab!=='sheet';
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
  document.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.part===part)));
  metrics();
  grid();
}
function shiftMonth(delta) {
  const [year,index]=month.split('-').map(Number);
  const date=new Date(year,index-1+delta,1);
  month=date.getFullYear()+'-'+pad(date.getMonth()+1);
  render();
}
function show(title,html) {
  $('modal-title').textContent=title;
  $('content').innerHTML=html;
  decorate();
  if (!$('drawer').open) $('drawer').showModal();
  $('drawer').scrollTop=0;
  $('close').focus({preventScroll:true});
}
function profile(person) {
  const events=transfers(person);
  const active=roleAt(person,days().at(-1),events);
  const sum=summary(person);
  show('Карточка сотрудника',`<div class="identity">${avatar(person)}<div><strong>${person.full}</strong><small>${sites[site].title}</small></div></div>
    <h3>Должности на ${formatDate(days().at(-1))}</h3>
    ${Object.entries(fields).map(([field,label])=>`<p class="pair"><span>${label}</span><b>${active[field]}</b></p>`).join('')}
    <button class="btn primary wide" data-move="${person.id}">${glyph('arrow-right-left')} Перевести сотрудника</button>
    <h3>${monthName(month)}</h3><div class="counts">${Object.entries(sum).map(([field,value])=>`<span>${({hours:'Часы',count:'Смены'})[field]||field}<b>${fmt(value)}</b></span>`).join('')}</div>
    <h3>История переводов</h3>${history([person],true)}`);
}
function transfer(id) {
  show('Перевести сотрудника',`<form id="form">
    <label>Сотрудник<select id="who">${roster().map(p=>option(p.id,p.full)).join('')}</select></label>
    <label>Дата перевода<input type="date" id="when" required min="2000-01-01" max="2099-12-31" value="${month}-${part===2?'16':'01'}"></label>
    <p class="helper">Новые должности действуют с выбранной даты до следующего перевода.</p>
    <div id="positions"></div>
    <p id="issue" role="alert"></p>
    <button class="btn primary wide" type="submit">Сохранить перевод</button>
  </form>`);
  $('who').value=String(id);
  function refresh(keepEdits=false) {
    const person=staff[+$('who').value];
    const current=roleAt(person,$('when').value);
    const edited={};
    if (keepEdits) {
      for (const field of Object.keys(fields)) {
        if ($(field).value!==$(field).dataset.original) edited[field]=$(field).value;
      }
    }
    $('issue').textContent='';
    $('positions').innerHTML=Object.entries(fields).map(([field,label])=>
      `<label>${label}<small>Сейчас — ${current[field]}</small><select id="${field}">${roles.map(role=>option(role,role)).join('')}</select></label>`
    ).join('');
    for (const field of Object.keys(fields)) {
      $(field).dataset.original=current[field];
      $(field).value=edited[field]??current[field];
    }
    const match=document.createElement('button');
    match.type='button';
    match.className='link copy';
    match.textContent='Подставить во все три поля';
    $('staff').parentElement.after(match);
    match.onclick=()=>{ $('actual').value=$('report').value=$('staff').value; };
  }
  $('who').onchange=()=>refresh();
  $('when').onchange=()=>refresh(true);
  refresh();
  $('form').onsubmit=event=>{
    event.preventDefault();
    const person=staff[+$('who').value];
    const date=$('when').value;
    const change={date};
    for (const field of Object.keys(fields)) change[field]=$(field).value;
    const events=transfers(person);
    const previous=roleAt(person,date,events);
    const next=events.find(item=>item.date>date);
    if (events.some(item=>item.date===date)) return $('issue').textContent='На эту дату уже есть перевод. Выберите другую дату.';
    if (sameRole(change,previous)) return $('issue').textContent='Выберите новую должность хотя бы в одном поле.';
    if (next && sameRole(change,next)) return $('issue').textContent='Такой перевод уже назначен на '+formatDate(next.date)+'.';
    events.push(change);
    events.sort((a,b)=>a.date.localeCompare(b.date));
    const saved=write('moves.'+person.id,events);
    month=date.slice(0,7);
    if (part!==0) part=Number(date.slice(-2))>15?2:1;
    $('q').value='';
    render();
    profile(person);
    if (saved) notify('Перевод сохранён с '+formatDate(date));
    reportSave(saved);
  };
}
function commit(input,stay=false) {
  if (input.value===input.defaultValue) return true;
  const value=parseMark(input.value);
  if (value===null) {
    notify('Введите от 0 до 24 часов или код ДО, БЛ, ПП, МВ, УВ.');
    if (stay) input.select();
    else input.value=input.defaultValue;
    return false;
  }
  const {id,date}=input.dataset;
  reportSave(write('day.'+id+'.'+date,value));
  input.defaultValue=input.value=typeof value==='number'?fmt(value):value;
  input.className='entry saved '+cellClass(value);
  const sum=summary(staff[id]);
  document.querySelector('[data-hours="'+id+'"]').textContent=fmt(sum.hours);
  document.querySelector('[data-count="'+id+'"]').textContent=sum.count;
  metrics();
  return true;
}
$('grid').addEventListener('focusin',e=>{if(e.target.matches('.entry')) e.target.select();});
$('grid').addEventListener('focusout',e=>{if(e.target.matches('.entry')) commit(e.target);});
$('grid').addEventListener('keydown',e=>{
  if(!e.target.matches('.entry') || e.isComposing) return;
  if(e.key==='Escape') {
    e.target.value=e.target.defaultValue;
    e.target.blur();
  } else if (['Tab','Enter'].includes(e.key)) {
    if (!commit(e.target,true)) e.preventDefault();
    else if(e.key==='Enter') e.target.blur();
  }
});
$('grid').addEventListener('animationend',e=>e.target.classList.remove('saved'));
window.addEventListener('pagehide',()=>{if(document.activeElement?.matches('.entry')) commit(document.activeElement);});
$('site').innerHTML=sites.map((s,i)=>option(i,s.title)).join('');
const panoramas=document.querySelectorAll('#landscape img');
$('projects').innerHTML=sites.map((project,i)=>
  `<button data-project="${i}"><img alt="" src="${panoramas[i].getAttribute('src')}">${project.title}</button>`
).join('');
$('projects').onclick=event=>{
  const button=event.target.closest('button');
  if(!button) return;
  $('site').value=button.dataset.project;
  $('site').onchange();
};
$('site').onchange=()=>{site=+$('site').value;$('q').value='';render();};
$('key').innerHTML=Object.entries(codes).map(([code,text])=>`<span><b class="c${code}">${code}</b>${text}</span>`).join('')+'<span><i class="dot"></i>Перевод</span>';
$('q').oninput=grid;
$('compact').onclick=()=>{
  const collapsed=$('overview').classList.toggle('collapsed');
  const label=collapsed?'Развернуть сводку':'Свернуть сводку';
  $('compact').setAttribute('aria-expanded',String(!collapsed));
  $('compact').setAttribute('aria-label',label);
  $('compact').title=label;
};
$('prev').onclick=()=>shiftMonth(-1);
$('next').onclick=()=>shiftMonth(1);
$('transfer').onclick=()=>transfer(roster()[0].id);
$('close').onclick=()=>$('drawer').close();
$('drawer').addEventListener('click',e=>{if(e.target===$('drawer') && e.clientX<$('drawer').getBoundingClientRect().left) $('drawer').close();});
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button) return;
  const data=button.dataset;
  if(data.tab){tab=data.tab;$('q').value='';render();}
  if(data.part){part=+data.part;render();}
  if(data.person) profile(staff[+data.person]);
  if(data.move) transfer(+data.move);
  if(button.id==='clear'){$('q').value='';grid();$('q').focus();}
});
let exportTimer;
function resetExport(){
  $('excel').dataset.state='';
  $('excel').innerHTML=glyph('download')+'Excel на подпись';
  decorate();
}
$('excel').onclick=async()=>{
  const button=$('excel');
  const snapshot=[sites[site],roster(),month,days()];
  clearTimeout(exportTimer);
  button.disabled=true;
  button.dataset.state='working';
  button.innerHTML=glyph('loader-circle')+'Готовим Excel…';
  decorate();
  try {
    const {downloadSheet}=await import('./export.js');
    await downloadSheet(...snapshot);
    button.dataset.state='done';
    button.innerHTML=glyph('check')+'Excel готов';
    decorate();
    exportTimer=setTimeout(resetExport,2200);
    notify('Табель за весь месяц готов к подписанию');
  } catch(error) {
    resetExport();
    console.error(error);
    notify('Ошибка выгрузки. Проверьте подключение и повторите.');
  } finally {
    button.disabled=false;
  }
};
window.addEventListener('storage',event=>{
  if(event.key?.startsWith(key) && !document.activeElement?.matches('.entry') && !$('drawer').open) render();
});
setLighting();
setInterval(setLighting,60000);
render();
followSelection($('sections'));
followSelection($('range'));
followSelection($('units'));
import('./scene.js').then(({landscape})=>landscape($('scene'))).catch(()=>$('scene').hidden=true);
