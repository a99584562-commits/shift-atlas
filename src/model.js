export const sites = [
  { title: 'ЖК «Речной парк»', client: 'ООО «Речной квартал»' },
  { title: 'БЦ «Горизонт»', client: 'ООО «Горизонт Девелопмент»' },
  { title: 'ЖК «Маяк»', client: 'ООО «Маяк Проект»' }
];
export const roles = ['Каменщик','Бетонщик','Монтажник КОК','Слесарь МК','Мастер СМР','Штукатур-маляр','Облицовщик-плиточник','Разнорабочий','Стропальщик','Производитель работ'];
export const fields = {staff:'По штатке', actual:'Кем работает', report:'В табеле заказчика'};
export const codes = {ДО:'Отпуск за свой счёт', БЛ:'Больничный', ПП:'Прогул', МВ:'Межвахтовый отдых', УВ:'Увольнение'};
const names = [
  'Алексей Воронов Сергеевич','Илья Лебедев Андреевич','Михаил Белов Павлович','Роман Егоров Иванович',
  'Антон Серов Денисович','Олег Миронов Юрьевич','Денис Климов Ильич','Евгений Зорин Алексеевич',
  'Сергей Кравцов Олегович','Игорь Матвеев Вадимович','Павел Соколов Олегович','Кирилл Одинцов Игоревич',
  'Артём Савин Романович','Руслан Ершов Михайлович','Андрей Грачёв Ильич','Пётр Куликов Сергеевич',
  'Дмитрий Волков Иванович','Александр Ларионов Петрович','Максим Власов Игоревич','Вадим Данилов Олегович',
  'Виталий Марков Ильич','Глеб Котов Львович','Антон Новиков Борисович','Тимур Орлов Тимурович',
  'Анатолий Сергеев Павлович','Кирилл Крылов Романович','Василий Чижов Николаевич','Руслан Яковлев Егорович',
  'Максим Петров Игоревич','Владислав Семёнов Ильич','Ярослав Веснин Олегович','Семён Фомин Вадимович',
  'Матвей Зубов Иванович','Павел Громов Михайлович','Егор Анисимов Петрович','Данил Потапов Иванович',
  'Владимир Ветров Олегович','Тимофей Нестеров Петрович','Антон Костин Игоревич','Юрий Рощин Иванович',
  'Александр Киселёв Андреевич','Никита Агапов Вадимович'
];
function position(index) {
  const title = roles[index];
  return {staff:title,actual:title,report:title};
}
export const staff = names.map((value,id) => {
  const [first,last,middle] = value.split(' ');
  const site = id < 18 ? 0 : id < 32 ? 1 : 2;
  const initial = position(id % 9);
  if (id % 8 === 4) initial.staff = roles[9];
  if (id % 7 === 5) initial.report = roles[6];
  return {id,site,name:first+' '+last,full:last+' '+first+' '+middle,initial,initials:first[0]+last[0]};
});
export const pad = n => String(n).padStart(2,'0');
export const monthName = month => {
  const label = new Date(month+'-01T12:00').toLocaleString('ru-RU',{month:'long',year:'numeric'});
  return label[0].toUpperCase()+label.slice(1).replace(/\s*г\.$/,'');
};
export const daysOf = month => {
  const [year,num] = month.split('-').map(Number);
  return Array.from({length:new Date(year,num,0).getDate()},(_,i)=>month+'-'+pad(i+1));
};
export const formatDate = date => date.split('-').reverse().join('.');
export const fmt = number => number.toLocaleString('ru-RU');
export const key = 'yarus.demo.1.';
const fallback = new Map();
export function read(k,initial) {
  if (fallback.has(k)) return fallback.get(k);
  try {return JSON.parse(localStorage.getItem(key+k)) ?? initial;}
  catch {return initial;}
}
export function write(k,value) {
  try {
    localStorage.setItem(key+k, JSON.stringify(value));
    fallback.delete(k);
    return true;
  } catch {
    fallback.set(k,value);
    return false;
  }
}

const examples = [[1,'2026-10-08',2],[4,'2026-10-13',1],[7,'2026-10-21',0],[10,'2026-10-17',4],
  [18,'2026-10-06',4],[27,'2026-10-20',1],[35,'2026-10-15',0],[1,'2026-09-10',7]];
export function transfers(person) {
  const defaults = examples.filter(([id])=>id===person.id).map(([,date,index])=>({date,...position(index)})).sort((a,b)=>a.date.localeCompare(b.date));
  return read('moves.'+person.id,defaults);
}
export function roleAt(person,date,events=transfers(person)) {
  return events.findLast(event=>event.date<=date) ?? person.initial;
}
export function sameRole(a,b) {
  return Object.keys(fields).every(k=>a[k]===b[k]);
}
export function periods(person,days) {
  const events = transfers(person);
  const rows = [];
  for (const date of days) {
    const {report} = roleAt(person,date,events);
    if (rows.at(-1)?.report!==report) rows.push({report,from:date});
    rows.at(-1).to = date;
  }
  return rows;
}
export function mark(person,date) {
  const d = Number(date.slice(-2)), id = person.id;
  const index = d + id*5 + Number(date.slice(5,7)) - 10;
  let value = index%7===0 ? 'МВ' : index%11===0 ? 8 : 11;
  if (index%31===3) value='ДО';
  if (index%41===13 || index%41===14) value='БЛ';
  if (index%53===25) value='ПП';
  if (id===16 && date>='2026-10-26' && date<'2026-11-01') value='УВ';
  return read('day.'+id+'.'+date,value);
}
export function parseMark(raw) {
  const value = raw.trim().toUpperCase().replace(',','.');
  if (value==='' || Object.hasOwn(codes,value)) return value;
  const n = Number(value);
  return /^\d+(\.\d{1,2})?$/.test(value) && n>=0 && n<=24 ? n : null;
}
export function totals(values) {
  const result = {hours:0,count:0,ДО:0,БЛ:0,ПП:0,МВ:0,УВ:0};
  for (const value of values) {
    if (typeof value==='number') {
      result.hours+=value;
      if (value>0) result.count++;
    } else if (value) result[value]++;
  }
  result.hours = Math.round(result.hours*100)/100;
  return result;
}
