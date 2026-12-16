import ExcelJS from 'exceljs';
import {monthName,mark,totals,periods,codes} from './model.js';

export async function downloadSheet(site,people,month,days) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet('Табель', {
    views:[{state:'frozen',xSplit:5,ySplit:6,showGridLines:false}],
    pageSetup:{orientation:'landscape',paperSize:8,fitToPage:true,fitToWidth:1,fitToHeight:0,
      horizontalCentered:true,printTitlesRow:'1:6',
      margins:{left:.25,right:.25,top:.25,bottom:.25,header:.1,footer:.1}}
  });
  const hourCol = 6+days.length, shiftCol=hourCol+1;
  const col = index=>sheet.getColumn(index).letter;
  const widths=[2.83,5,39,29,12,...days.map(()=>5.4),10,10];
  sheet.columns=widths.map(width=>({width}));
  const font={name:'Helvetica Neue',size:10,color:{argb:'FF193746'}};
  const line={style:'thin',color:{argb:'FFCCDBE1'}};
  const fill = hex=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+hex}});
  function caption(row,first,last,text) {
    sheet.mergeCells(row,first,row,last);
    const cell=sheet.getCell(row,first);
    cell.value=text;
    cell.font=font;
    cell.alignment={vertical:'middle',horizontal:'left'};
    return cell;
  }
  const title=caption(2,2,shiftCol,'Табель учёта рабочего времени за '+monthName(month).toLowerCase()+' г.');
  title.font={...font,size:14,bold:true};
  title.border={bottom:line};
  sheet.getRow(2).height=25;
  caption(3,2,shiftCol,'Объект    '+site.title+'          Заказчик    '+site.client+'          Исполнитель    ООО «Ярус Строй»');
  sheet.getRow(3).height=19;
  sheet.getRow(4).height=7;
  const labels=['№','Фамилия, имя, отчество','Должность в табеле','Период'];
  for (const [i,label] of [...labels,...days,'Часы','Смены'].entries()) {
    const n=i+2;
    const day=n>5 && n<hourCol;
    if (!day) sheet.mergeCells(5,n,6,n);
    const cell=sheet.getCell(5,n);
    cell.value=day ? new Date(label+'T00:00:00Z') : label;
    if (day) {
      cell.numFmt='dd';
      sheet.getCell(6,n).value=['вс','пн','вт','ср','чт','пт','сб'][cell.value.getUTCDay()];
    }
    for (const row of [5,6]) {
      const header=sheet.getCell(row,n);
      header.fill=fill('E3EDF0');
      header.font={...font,bold:true};
      header.alignment={horizontal:'center',vertical:'middle'};
      header.border={bottom:line};
    }
  }
  let row=7;
  const results=[];
  people.forEach((person,index)=>{
    const entries=days.map(date=>mark(person,date));
    for (const period of periods(person,days)) {
      const values=days.map((date,i)=>date>=period.from && date<=period.to ? entries[i] : '');
      const sum=totals(values);
      results.push(sum);
      const interval=period.from.slice(-2)+'–'+period.to.slice(-2);
      const range='F'+row+':'+col(hourCol-1)+row;
      const details=[index+1,person.full,period.report,interval,...values.map(v=>v===''?null:v),
        {formula:'SUM('+range+')',result:sum.hours},
        {formula:'COUNTIF('+range+',">0")',result:sum.count}];
      const lineRow=sheet.getRow(row);
      lineRow.height=18;
      details.forEach((value,i)=>{
        const cell=lineRow.getCell(i+2);
        cell.value=value;
        cell.font={...font,bold:i+2>=hourCol};
        cell.alignment={vertical:'middle',horizontal:i===1||i===2?'left':'center',shrinkToFit:true};
        cell.border={bottom:line};
        if (index%2) cell.fill=fill('F3F7F9');
      });
      row++;
    }
  });
  const label=caption(row,2,5,'Итого за месяц');
  label.font={...font,bold:true};
  sheet.getRow(row).height=21;
  for(let n=6;n<=shiftCol;n++){
    const cell=sheet.getCell(row,n);
    const sum=n===hourCol ? results.reduce((s,v)=>s+v.hours,0) :
      n===shiftCol ? results.reduce((s,v)=>s+v.count,0) : totals(people.map(person=>mark(person,days[n-6]))).hours;
    cell.value={formula:'SUM('+col(n)+'7:'+col(n)+(row-1)+')',result:Math.round(sum*100)/100};
    cell.font={...font,bold:true};
    cell.fill=fill('D7E9ED');
    cell.alignment={vertical:'middle',horizontal:'center',shrinkToFit:true};
  }
  caption(row+2,2,shiftCol,Object.entries(codes).map(([code,text])=>code+' — '+text.toLowerCase()).join('       '));
  caption(row+4,2,16,'Исполнитель   _____________________  / __________________________ /     Дата ______________');
  caption(row+4,17,shiftCol,'Заказчик   _____________________  / __________________________ /     Дата ______________');
  sheet.getRow(row+4).height=26;
  sheet.pageSetup.printArea='B2:'+col(shiftCol)+(row+4);
  const bytes=await book.xlsx.writeBuffer();
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  link.download='Табель '+site.title+' '+monthName(month)+'.xlsx';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
