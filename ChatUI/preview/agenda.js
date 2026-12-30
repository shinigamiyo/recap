// Web counterpart of Sources/Shini/UI/AgendaPanel.swift. Only the demo's
// in-memory rows enter this sheet. It never requests EventKit or opens a call.
function calendarPanel(){
  const s=nativeSheet("Календарь");
  const box=s.dialog;
  box.classList.add("ag");
  const today=new Date(demoTime);
  let date=today, managing=false;
  const same=(ms,d)=>new Date(ms).toDateString()===d.toDateString();
  const cap=word=>word[0].toLocaleUpperCase("ru")+word.slice(1);
  const fmt=(d,options)=>d.toLocaleDateString("ru-RU",options);
  const glyph=(key)=>{
    const icon=node("i","ag-icon");
    // All geometry is static, names and recording data are assigned as text.
    const paths={
      month:'<rect x="2" y="4" width="20" height="17" rx="3"/><path d="M3 9h18M7 3v3m10-3v3M7 13h.1m5 0h.1m5 0h.1M7 17h.1m5 0h.1m5 0h.1"/>',
      file:'<path d="M6 2h8l5 5v13c0 1-1 2-2 2H6c-1 0-2-1-2-2V4c0-1 1-2 2-2ZM13 2v6h6M8 13h7M8 17h5"/>',
      meet:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
      join:'<path d="M5 19 18 6M6 6h12v12"/>',
      next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
      sliders:'<path d="M2 5h11m4 0h5M2 12h5m5 0h10M2 19h12m4 0h4"/><circle cx="15" cy="5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="16" cy="19" r="2"/>'
    };
    icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[key]+'</svg>';
    return icon;
  };
  function pick(d,focus){
    date=d;managing=false;paint();
    box.querySelector(focus||".ag-day[aria-pressed=true]")?.focus({preventScroll:true});
  }
  function arrow(delta){
    const key=delta<0?"prev":"next";
    const b=button("",()=>{
      const next=new Date(date.getFullYear(),date.getMonth()+delta,1);
      const last=new Date(next.getFullYear(),next.getMonth()+1,0).getDate();
      next.setDate(Math.min(last,date.getDate()));
      pick(next,".ag-"+key);
    },"ag-"+key);
    b.append(glyph(key));b.setAttribute("aria-label",delta<0?"Предыдущий месяц":"Следующий месяц");
    return b;
  }
  function sidebar(){
    const left=node("div","ag-left");
    const top=node("div","ag-top");
    top.append(glyph("month"),node("b","","Календарь"),button("Сегодня",()=>pick(today),"ag-today"));
    const year=date.getFullYear(),month=date.getMonth();
    const label=node("div","ag-month");
    label.append(node("b","",cap(fmt(date,{month:"long"}))+" "+year),arrow(-1),arrow(1));
    const days=node("div","ag-grid");
    for(const text of ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"])days.append(node("span","",text));
    const offset=(new Date(year,month,1).getDay()+6)%7;
    const count=new Date(year,month+1,0).getDate()+offset>35?42:35;
    for(let i=0;i<count;i++){
      const d=new Date(year,month,1-offset+i);
      const b=button(String(d.getDate()),()=>pick(d),"ag-day");
      const marked=library.some(m=>same(m.created,d));
      b.classList.toggle("marked",marked);
      b.classList.toggle("outside",d.getMonth()!==month);
      b.setAttribute("aria-label",fmt(d,{day:"numeric",month:"long",year:"numeric"})+(marked?", есть записи":""));
      b.setAttribute("aria-pressed",same(date,d));
      if(same(today,d))b.setAttribute("aria-current","date");
      days.append(b);
    }
    const settingsButton=button("",()=>{
      managing=!managing;paint();box.querySelector(".ag-manage").focus({preventScroll:true});
    },"ag-manage");
    settingsButton.setAttribute("aria-expanded",managing);
    const title=node("span","","Мои календари");
    title.append(node("small","",calendars.size?"Выбрано "+calendars.size+" из "+events.length:"Не подключены"));
    settingsButton.append(glyph("sliders"),title,glyph(managing?"prev":"next"));
    left.append(top,label,days,node("div","ag-key","Есть записи"),settingsButton);
    return left;
  }
  function group(label,rows,scheduled){
    const group=node("div","ag-group");
    const h=node("h3","",label);h.append(node("small","",String(rows.length)));group.append(h);
    for(const item of rows){
      const recorded=scheduled && library.find(m=>m.eventId===item.id);
      const b=button("",()=>{
        s.close();
        if(scheduled&&!recorded) setupRecording(item);
        else openMeeting(recorded?.id||item.id);
      },"ag-row");
      const title=node("span","ag-title",item.title);
      title.append(node("small","",scheduled?item.service+"  ·  "+Math.round((item.to-item.from)/60000)+" мин":item.duration+"  ·  "+asItem(item).status));
      b.append(node("time","",timeOf(scheduled?item.from:item.created)),glyph(scheduled?"meet":"file"),title);
      if(scheduled)b.append(node("span","ag-action",recorded?"К записи":"К звонку"));
      else b.append(glyph("next"));
      const row=node("div","ag-entry");
      row.append(b);
      if(scheduled){
        const link=button("",()=>notice("Это пример встречи. Ссылки на реальный звонок нет."),"ag-join");
        link.title="Открыть ссылку без записи";
        link.setAttribute("aria-label",link.title+" · "+item.title);
        link.append(glyph("join"));
        row.append(link);
      }
      group.append(row);
    }
    return group;
  }
  function paint(){
    const right=node("div","ag-right"),header=node("div","ag-header");
    const title=node("h2","",managing?"Мои календари":fmt(date,{day:"numeric",month:"long"}));
    const weekday=fmt(date,{weekday:"long"});
    if(!managing)title.append(node("small","",same(today,date)?"Сегодня, "+weekday:cap(weekday)));
    else {
      const back=button("←",()=>pick(date),"ag-back");
      back.setAttribute("aria-label","К расписанию");
      header.append(back);
    }
    header.append(title,button("Готово",s.close,"ag-close"));
    const list=node("div","ag-list");
    if(managing){
      list.append(node("p","sampleLead","Выберите календари для примера. Расписание на вашем устройстве не изменится."));
      for(const event of events){
        const row=node("label","sampleCalendar"),check=node("input");
        check.type="checkbox";check.checked=calendars.has(event.calendar);
        check.onchange=()=>{
          if(check.checked)calendars.add(event.calendar);else calendars.delete(event.calendar);
          calendarReady=!!calendars.size;renderDesk();
          box.querySelector(".ag-left").replaceWith(sidebar());
        };
        row.append(check,node("span","",event.calendar));list.append(row);
      }
    }else{
      const appointments=events.filter(e=>same(e.from,date)&&calendars.has(e.calendar));
      const saved=library.filter(m=>same(m.created,date)).sort((a,b)=>a.created-b.created);
      if(appointments.length)list.append(group("По расписанию",appointments,true));
      if(saved.length)list.append(group("Мои записи",saved,false));
      if(!appointments.length&&!saved.length){
        const empty=node("div","ag-empty");
        empty.append(glyph("month"),node("b","",calendars.size?"Свободный день":"За этот день нет записей"),node("small","",calendars.size?"Встреч и записей на эту дату нет.":"Выберите дату с синей точкой."));
        list.append(empty);
      }
      if(!calendars.size) list.append(button("Выбрать календари в демо",()=>{managing=true;paint()},"samplePrimary"));
    }
    right.append(header,list);
    box.replaceChildren(sidebar(),right);
  }
  paint();box.querySelector(".ag-close").focus({preventScroll:true});
}
